// Точка входа: сессия, навигация, вкладки, WebSocket.
// Стек страниц поверх вкладок. Назад = кнопка Telegram / кнопка браузера / стрелка.
const Nav = {
  stack: [],
  open(id, onClose) {
    $(id).style.zIndex = 21 + Nav.stack.length;        // каждая следующая страница — строго выше предыдущей
    $(id).classList.add("open"); $(id).setAttribute("aria-hidden", "false");
    Nav.stack.push({ id, onClose }); Nav._hist(); Nav.sync();
  },
  // новая запись истории под страницу/слой. Если стоим на сторожевой записи (идёт окно «нажмите ещё раз») — сначала возвращаем основную,
  // иначе «назад» из этой страницы привёл бы на сторожевую и сработал бы как «выход»
  _hist() {
    try {
      if (Exit.on && history.state && history.state.g) history.pushState({ b: 1 }, "");
      history.pushState({ n: Nav.stack.length }, "");
    } catch (e) {}
    Exit.off();
  },
  // Слой без страницы (меню сообщения, просмотр фото, камера…): «назад» закрывает его, а не весь чат.
  // Возвращает функцию, которой слой закрывают сами (она же вызывает onClose через историю).
  layer(onClose) {
    const t = { id: null, onClose };
    Nav.stack.push(t); Nav._hist(); Nav.sync();
    return () => {
      if (Nav.stack[Nav.stack.length - 1] === t) Nav.back();
      else { const i = Nav.stack.indexOf(t); if (i >= 0) Nav.stack.splice(i, 1); if (onClose) onClose(); }
    };
  },
  pop() {
    const t = Nav.stack.pop(); if (!t) return;
    if (t.id) { $(t.id).classList.remove("open"); $(t.id).setAttribute("aria-hidden", "true"); }
    if (t.onClose) t.onClose(); Nav.sync();
  },
  back() { if (Nav.stack.length) history.back(); },
  // закрыть подряд все верхние страницы, подходящие под условие (например, «Новое сообщение» и «Создать группу»)
  async unwindWhile(pred) {
    for (let i = 0; i < 8; i++) {
      const top = Nav.stack[Nav.stack.length - 1];
      if (!top || !pred(top)) return;
      const n = Nav.stack.length;
      Nav.back();
      for (let t = 0; t < 40 && Nav.stack.length === n; t++) await new Promise((r) => setTimeout(r, 20));
    }
  },
  sync() { try { Nav.stack.length ? TGW.BackButton.show() : TGW.BackButton.hide(); } catch (e) {} },
};

// «Назад» на главном экране не выходит из приложения сразу: первое нажатие — подсказка «Нажмите ещё раз, чтобы выйти»,
// второе в течение 2,5 с — выход. Внизу истории лежат две служебные записи: сторожевая {g} (с неё «назад» уже выходит из приложения —
// это делает сама оболочка/браузер) и основная {b} (сам экран приложения). Страницы поверх них — {n}.
const Exit = {
  on: false, t: 0, until: 0,
  init() {
    if (INIT) return;                                           // в Telegram у мини-приложения своя кнопка «назад»/закрытия
    try {
      const s = history.state || {};
      if (s.g) history.pushState({ b: 1 }, "");                  // страницу обновили, пока стояли на сторожевой записи
      else if (s.n) setTimeout(() => history.back(), 0);         // обновили с открытой страницей: лишние записи доматываются обработчиком popstate
      else if (!s.b) { history.replaceState({ g: 1 }, ""); history.pushState({ b: 1 }, ""); }   // обычный запуск
      Exit.on = true;
    } catch (e) {}
  },
  hint() {
    clearTimeout(Exit.t); Exit.until = Date.now() + 2500;
    try { toast(T("Нажмите ещё раз, чтобы выйти")); } catch (e) {}
    Exit.t = setTimeout(Exit.rearm, 2500);
  },
  // время вышло (или приложение сворачивали): снова встаём на основную запись — следующее «назад» опять только подсказка
  rearm() {
    clearTimeout(Exit.t); Exit.t = 0; Exit.until = 0;
    try { if (Exit.on && history.state && history.state.g) history.pushState({ b: 1 }, ""); } catch (e) {}
  },
  off() { clearTimeout(Exit.t); Exit.t = 0; Exit.until = 0; },
  // страницы под сторожевой записью «съелись» (браузер пропускает записи без касания) — восстанавливаем историю под стек
  rebuild() { try { history.pushState({ b: 1 }, ""); for (let i = 1; i <= Nav.stack.length; i++) history.pushState({ n: i }, ""); } catch (e) {} },
};
addEventListener("popstate", () => {
  const s = history.state || {};
  if (Exit.on && s.g) {                                          // дошли до сторожевой записи
    if (Nav.stack.length) { Nav.pop(); Exit.rebuild(); return; }   // страницы ещё были открыты — это «назад» закрыло верхнюю, а не выход
    return Exit.hint();
  }
  Nav.pop();
  if (Exit.on && !Nav.stack.length && s.n) history.back();       // страницу закрыли без истории — лишние записи доматываем до основной
});
const _exitCheck = () => { if (Exit.on && Exit.until && Date.now() >= Exit.until) Exit.rearm(); };
document.addEventListener("visibilitychange", () => { if (!document.hidden) _exitCheck(); });
addEventListener("pageshow", _exitCheck);
Exit.init();

// Встроенный браузер: страница открывается поверх приложения. Часть сайтов запрещает показ внутри чужих страниц —
// поэтому сверху всегда есть кнопка «открыть в браузере». Карточку можно свернуть в плавающий пилл (как у звонка)
// и продолжить читать чаты, не закрывая страницу — она остаётся загруженной, пока её не закроют явно.
const Browser = {
  cur: null, pill: null,
  external(url) { try { TGW.openLink(url); } catch (_) { window.open(url, "_blank", "noopener"); } },
  open(url) {
    if (!/^https?:/i.test(url) || !Prefs.get("browser", false)) return Browser.external(url);
    if (Browser._popping) { Browser._q = url; return; }         // прошлое окно ещё закрывается в истории — откроем эту ссылку сразу после, иначе «назад» закроет новое окно
    if (Browser.cur) { if (Browser.cur.url === url) return Browser.restore(); return Browser._replace(url); }
    Browser._create(url);
  },
  _create(url) {
    let host = url; try { host = new URL(url).hostname.replace(/^www\./, ""); } catch (e) {}
    const el = document.createElement("div");
    el.className = "ibr loading";
    el.innerHTML = `<div class="ibr-top">
        <button class="ibr-x" aria-label="${esc(T("Закрыть"))}">${SI.x}</button>
        <div class="ibr-t"><span class="ibr-fav" aria-hidden="true"></span><span class="ibr-tt"><b>${esc(host)}</b><small><i class="ibr-lk">${SI.lock}</i><span class="ibr-sub">${esc(T("Загрузка…"))}</span></small></span></div>
        <button class="ibr-m" aria-label="${esc(T("Ещё"))}" aria-haspopup="menu">${SI.dots}</button></div>
      <div class="ibr-pr"><i></i></div>
      <div class="ibr-body">
        <iframe class="ibr-f" title="${esc(host)}" referrerpolicy="no-referrer" loading="eager" allow="fullscreen" sandbox="allow-scripts allow-forms allow-same-origin"></iframe>
        <div class="ibr-sk" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="ibr-slow hidden"><span>${esc(T("Страница долго загружается"))}</span><button data-ext>${esc(T("Открыть в браузере"))}</button></div>
        <div class="ibr-card hidden"></div>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    const b = { el, url, host, min: false, loaded: false, fr: el.querySelector(".ibr-f"), timers: [] };
    // закрытие истории (жест «назад» или наш же pop() из minimize/_dismiss) асинхронно для верхнего слоя —
    // onClose привязан к ЭТОЙ конкретной карточке (b), а не к Browser.cur, чтобы не снести следующую,
    // если к моменту срабатывания пользователь уже открыл другую ссылку
    b.pop = Browser._layer(b);
    Browser.cur = b;
    el.querySelector(".ibr-x").onclick = () => Browser._dismiss();
    el.querySelector(".ibr-m").onclick = (e) => { e.stopPropagation(); Browser.menu(b); };
    el.querySelector("[data-ext]").onclick = () => Browser.external(b.url);
    Browser._go(b);
  },
  // загрузка страницы: параллельно узнаём у сервера, разрешает ли сайт показ внутри приложения (иначе — карточка с кнопкой «Открыть в браузере»)
  _go(b) {
    b.loaded = false; b.noframe = false;
    const el = b.el;
    el.classList.add("loading"); el.classList.remove("blocked", "slow");
    el.querySelector(".ibr-card").classList.add("hidden");
    el.querySelector(".ibr-slow").classList.add("hidden");
    el.querySelector(".ibr-sub").textContent = T("Загрузка…");
    const pr = el.querySelector(".ibr-pr > i"); pr.style.transition = "none"; pr.style.width = "0"; void pr.offsetWidth;
    pr.style.transition = "width 6s cubic-bezier(.1,.7,.2,1)"; pr.style.width = "82%";
    b.timers.forEach(clearTimeout); b.timers = [];
    Browser._frame(b, b.url);
    b.timers.push(setTimeout(() => { if (!b.loaded && Browser.cur === b) { el.classList.add("slow"); el.querySelector(".ibr-slow").classList.remove("hidden"); } }, 9000));
    api("/api/linkinfo?url=" + encodeURIComponent(b.url), { timeout: 5500 }).then((d) => {
      if (Browser.cur !== b || !b.el.isConnected) return;
      const i = d.info || {};
      b.info = i;
      if (i.title) { b.title = i.title; el.querySelector(".ibr-tt b").textContent = i.title; }
      if (i.frame === false) Browser._blocked(b, i);
    }).catch(() => {});
  },
  // Каждая загрузка — НОВЫЙ iframe. Смена src у живого iframe добавляет запись в общую историю окна, и тогда «назад» (жест или
  // кнопка) сначала листает историю внутри страницы, а не закрывает окно. У только что вставленного iframe первая загрузка
  // записи не добавляет; заодно старая страница выгружается сразу и не держит память.
  // слой истории окна: «назад» сворачивает/закрывает именно ЭТО окно (b), даже если к этому моменту уже открыто другое
  _layer(b) { return Nav.layer(() => { if (!b.min) Browser._wipe(b); if (b.done) b.done(); }); },
  _frame(b, url) {
    const f = document.createElement("iframe");
    f.className = "ibr-f"; f.title = b.host;
    f.setAttribute("referrerpolicy", "no-referrer"); f.setAttribute("loading", "eager"); f.setAttribute("allow", "fullscreen");
    f.setAttribute("sandbox", "allow-scripts allow-forms allow-same-origin");
    f.addEventListener("load", () => { if (b.fr === f && f.hasAttribute("src")) Browser._loaded(b); });
    const old = b.fr;
    if (old && old.parentNode) old.parentNode.replaceChild(f, old); else b.el.querySelector(".ibr-body").prepend(f);
    b.fr = f;
    if (url) f.src = url;
    return f;
  },
  _loaded(b) {
    if (b.noframe || b.loaded) return;
    b.loaded = true;
    b.timers.forEach(clearTimeout);
    const pr = b.el.querySelector(".ibr-pr > i"); pr.style.transition = "width .2s ease"; pr.style.width = "100%";
    setTimeout(() => { b.el.classList.remove("loading", "slow"); b.el.querySelector(".ibr-slow").classList.add("hidden"); }, 220);
    b.el.querySelector(".ibr-sub").textContent = b.host;
  },
  // сайт запрещает показ внутри чужих приложений: вместо пустой страницы — аккуратная карточка
  _blocked(b, i) {
    b.noframe = true; b.timers.forEach(clearTimeout);
    Browser._frame(b, "");
    const el = b.el, card = el.querySelector(".ibr-card");
    el.classList.remove("loading", "slow"); el.classList.add("blocked");
    el.querySelector(".ibr-slow").classList.add("hidden");
    el.querySelector(".ibr-sub").textContent = b.host;
    el.querySelector(".ibr-pr > i").style.width = "0";
    const letter = esc((b.host[0] || "?").toUpperCase());
    card.innerHTML = `${i.image ? `<img class="ibc-img" alt="" referrerpolicy="no-referrer" src="${esc(i.image)}" onerror="this.remove()">` : `<div class="ibc-ic">${letter}</div>`}
      <h3>${esc(i.title || b.host)}</h3>
      ${i.desc ? `<p class="ibc-d">${esc(i.desc)}</p>` : ""}
      <p class="ibc-s">${esc(i.site || b.host)}</p>
      <button class="ibc-go" data-ext>${SI.compass}<span>${esc(T("Открыть в браузере"))}</span></button>
      <button class="ibc-cp" data-cp>${esc(T("Копировать ссылку"))}</button>
      <p class="ibc-n">${esc(T("Этот сайт не разрешает показ внутри приложений — страница откроется в вашем браузере."))}</p>`;
    card.classList.remove("hidden");
    card.querySelector("[data-ext]").onclick = () => Browser.external(b.url);
    card.querySelector("[data-cp]").onclick = () => { copyText(b.url); toast(T("Ссылка скопирована")); haptic(); };
  },
  // меню «⋮»: открыть во внешнем браузере, скопировать ссылку, обновить, свернуть
  menu(b) {
    const el = b.el;
    const old = el.querySelector(".ibr-menu"); if (old) { old.remove(); return; }
    const m = document.createElement("div");
    m.className = "ibr-menu"; m.setAttribute("role", "menu");
    m.innerHTML = `<button data-k="ext" role="menuitem">${SI.compass}<span>${esc(T("Открыть в браузере"))}</span></button>
      <button data-k="copy" role="menuitem">${SI.link}<span>${esc(T("Копировать ссылку"))}</span></button>
      <button data-k="reload" role="menuitem">${SI.reload || SI.compass}<span>${esc(T("Обновить"))}</span></button>
      <button data-k="min" role="menuitem">${SI.down}<span>${esc(T("Свернуть"))}</span></button>`;
    // прозрачная плёнка поверх страницы: касание внутри iframe не доходит до нашего документа, поэтому без неё меню не закрывалось бы тапом по сайту
    const sc = document.createElement("div"); sc.className = "ibr-scrim";
    el.querySelector(".ibr-body").appendChild(sc);
    el.appendChild(m);
    requestAnimationFrame(() => m.classList.add("show"));
    const close = () => { m.classList.remove("show"); sc.remove(); setTimeout(() => m.remove(), 150); document.removeEventListener("pointerdown", off, true); };
    sc.addEventListener("pointerdown", (e) => { e.preventDefault(); close(); });
    const off = (e) => { if (!m.contains(e.target)) { close(); if (e.target.closest(".ibr-m")) e.stopPropagation(); } };
    setTimeout(() => document.addEventListener("pointerdown", off, true), 0);
    m.addEventListener("click", (e) => {
      const k = e.target.closest("button[data-k]"); if (!k) return;
      close(); haptic();
      if (k.dataset.k === "ext") Browser.external(b.url);
      else if (k.dataset.k === "copy") { copyText(b.url); toast(T("Ссылка скопирована")); }
      else if (k.dataset.k === "reload") Browser._go(b);
      else if (k.dataset.k === "min") Browser.minimize();
    });
  },
  // открыли другую ссылку, пока текущая (не свёрнутая) ещё видна: закрываем старую и создаём новую одним
  // прыжком истории — не back()+pushState() по отдельности (между ними возможна гонка, см. _wipe)
  _replace(url) {
    const old = Browser.cur;
    if (old.min) { Browser._wipe(old); return Browser._create(url); }
    Browser._wipe(old);
    if (Nav.stack.length && Nav.stack[Nav.stack.length - 1] && !Nav.stack[Nav.stack.length - 1].id) Nav.stack.pop();
    Browser._create(url);
  },
  _wipe(b) {
    if (Browser.cur === b) { Browser.cur = null; Browser.hidePill(); }
    (b.timers || []).forEach(clearTimeout);
    b.el.classList.remove("show");
    setTimeout(() => b.el.remove(), 220);
  },
  _dismiss() {
    const b = Browser.cur; if (!b) return;
    if (b.min) return Browser._wipe(b);
    // окно исчезает сразу, а слой истории закрывается асинхронно; пока он не закрыт, новые ссылки ждут (см. open)
    Browser._popping = true; clearTimeout(Browser._pt);
    const tok = (Browser._tok = (Browser._tok || 0) + 1);      // у каждого закрытия свой номер: запоздавший таймер прежнего закрытия ничего не сделает
    b.done = () => {
      if (Browser._tok !== tok || !Browser._popping) return;
      Browser._popping = false; clearTimeout(Browser._pt);
      const q = Browser._q; Browser._q = null;
      if (q) Browser.open(q);
    };
    Browser._pt = setTimeout(b.done, 700);
    Browser._wipe(b);
    b.pop();
  },
  minimize() {
    const b = Browser.cur; if (!b) return;
    b.min = true;
    const mn = b.el.querySelector(".ibr-menu"); if (mn) mn.remove();
    const sk = b.el.querySelector(".ibr-scrim"); if (sk) sk.remove();
    b.el.classList.remove("show");
    Browser.showPill();
    b.pop();                               // снимаем экран из истории; карточка остаётся плавающим пиллом
  },
  restore() {
    const b = Browser.cur; if (!b) return;
    b.min = false;
    b.pop = Browser._layer(b);
    requestAnimationFrame(() => b.el.classList.add("show"));
    Browser.hidePill();
  },
  destroy() { const b = Browser.cur; if (b) Browser._wipe(b); },
  showPill() {
    if (!Browser.pill) {
      Browser.pill = document.createElement("button");
      Browser.pill.className = "ibrpill";
      Browser.pill.addEventListener("click", (e) => {
        if (e.target.closest("[data-x]")) { e.stopPropagation(); Browser.destroy(); } else Browser.restore();
      });
      document.body.appendChild(Browser.pill);
    }
    const b = Browser.cur;
    Browser.pill.innerHTML = `<i class="ibp-dot"></i><span class="ibp-t">${esc(b.host)}</span><span class="ibp-x" data-x aria-label="${esc(T("Закрыть"))}">${SI.x}</span>`;
    Browser.pill.classList.remove("hidden");
  },
  hidePill() { if (Browser.pill) Browser.pill.classList.add("hidden"); },
};

// сбой одного шага не должен ронять остальные; ошибка попадает в «страховку запуска» (см. index.html)
function guardLog(name, e) {
  try { if (window.__boot) window.__boot.errs.push(name + ": " + ((e && e.message) || e)); } catch (_) {}
  try { console.error(name, e); } catch (_) {}
}
function guard(name, fn) { try { return fn(); } catch (e) { guardLog(name, e); } }

// браузер предлагает установить сайт как приложение — запоминаем, чтобы показать свою кнопку в настройках
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); try { App.installEv = e; } catch (_) {} });
addEventListener("appinstalled", () => { try { App.installEv = null; } catch (_) {} });

// Высота экрана с учётом клавиатуры. В браузере и в Telegram окно само сжимается (visualViewport),
// а в APK (AppMint WebView, edge-to-edge на новых Android) окно часто НЕ сжимается: клавиатура просто
// перекрывает низ, и поле ввода с сообщениями прячется под ней до её закрытия. Поэтому в приложении
// узнаём высоту клавиатуры сами (VirtualKeyboard API, события Capacitor Keyboard) и вычитаем её,
// только если система не сделала этого сама — иначе высота уменьшилась бы дважды.
const Kbd = {
  h: 0, full: 0,
  isApp: !!(window.WebToApk || window.appmintNative || window.AppMint),
  init() {
    Kbd.full = innerHeight;
    const vv = window.visualViewport;
    if (vv) { vv.addEventListener("resize", Kbd.apply); vv.addEventListener("scroll", Kbd.apply); }
    addEventListener("resize", Kbd.apply);
    if (Kbd.isApp && navigator.virtualKeyboard) {
      try {
        navigator.virtualKeyboard.overlaysContent = true;
        navigator.virtualKeyboard.addEventListener("geometrychange", (e) => Kbd.set(e.target.boundingRect.height));
      } catch (e) {}
    }
    const fromEv = (e) => {
      Kbd.evSeen = true;
      const d = (e && e.detail) || {};
      Kbd.set(Kbd.norm(e && (e.keyboardHeight != null ? e.keyboardHeight : d.keyboardHeight != null ? d.keyboardHeight : d.height)));
    };
    ["keyboardWillShow", "keyboardDidShow", "appmint:keyboard"].forEach((n) => addEventListener(n, fromEv));
    ["keyboardWillHide", "keyboardDidHide"].forEach((n) => addEventListener(n, () => Kbd.set(0)));
    try {
      const K = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Keyboard;
      if (K && K.addListener) {
        K.addListener("keyboardWillShow", (i) => { Kbd.evSeen = true; Kbd.set(Kbd.norm(i && i.keyboardHeight)); });
        K.addListener("keyboardWillHide", () => Kbd.set(0));
      }
    } catch (e) {}
    // поле потеряло фокус — клавиатура закрыта, даже если событие скрытия не пришло
    document.addEventListener("focusout", () => setTimeout(() => { if (!Kbd.typing()) Kbd.set(0); }, 70));
    // запасной вариант для APK без событий клавиатуры: окно не сжалось и высоту никто не сообщил —
    // считаем клавиатуру типичной высоты (~40% экрана), чтобы поле ввода точно было видно
    if (Kbd.isApp && !navigator.virtualKeyboard) {
      document.addEventListener("focusin", () => setTimeout(() => {
        const vv = window.visualViewport, cur = vv ? vv.height : innerHeight;
        if (Kbd.typing() && !Kbd.evSeen && Kbd.h === 0 && Kbd.full - cur < 100) Kbd.set(Math.round(Kbd.full * 0.4));
      }, 450));
    }
    Kbd.apply();
  },
  evSeen: false,
  typing() {
    const a = document.activeElement;
    return !!(a && (/INPUT|TEXTAREA/.test(a.tagName) || a.isContentEditable));
  },
  // на некоторых сборках высоту отдают в физических пикселях — переводим в CSS-пиксели
  norm(v) {
    v = +v || 0;
    if (v > innerHeight * 0.85 && devicePixelRatio > 1) v /= devicePixelRatio;
    return Math.max(0, Math.round(v));
  },
  set(h) {
    h = Math.max(0, Math.round(+h || 0));
    if (h === Kbd.h) return;
    Kbd.h = h;
    Kbd.apply();
  },
  apply() {
    const vv = window.visualViewport;
    const cur = vv ? vv.height : innerHeight;
    if (!Kbd.typing() || cur > Kbd.full) Kbd.full = Math.max(innerHeight, cur);
    const shrunk = Math.max(0, Kbd.full - cur);                          // насколько система уже сжала экран
    const extra = Kbd.h > 0 && shrunk < Kbd.h * 0.5 ? Kbd.h : 0;         // перекрыто, но не сжато — вычитаем сами
    const h = Math.max(220, Math.round(cur - extra));
    const st = document.documentElement.style;
    st.setProperty("--vh", h + "px");
    const kb = extra || (shrunk > 120 ? shrunk : 0);
    st.setProperty("--kb", kb + "px");
    document.body && document.body.classList.toggle("kb-open", kb > 0);
    try { if (typeof Panel !== "undefined" && Panel.pend) Panel.kbEvent(kb); } catch (e) {}
    if (kb > 150) { try { Chat.kb = kb; } catch (e) {} }
    if (extra && window.scrollY) window.scrollTo(0, 0);   // WebView иногда сдвигает страницу вверх — возвращаем
    try { if (typeof Chat !== "undefined" && Chat.onViewport) Chat.onViewport(); } catch (e) {}
  },
};

const App = {
  user: null, ws: null, pingT: null, retry: 0, retryT: null,

  async start() {
    // каждый шаг запуска — отдельно: сбой в одном (например, не загрузился какой-то файл) не должен вешать приложение на заставке
    guard("tg", () => {
      if (TGW) {
        try { TGW.ready(); TGW.expand(); TGW.disableVerticalSwipes(); TGW.BackButton.onClick(() => Nav.back()); } catch (e) {}
        Theme.tg();
      }
    });
    guard("ui", () => {
      Kbd.init();
      document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => { haptic(); App.go(b.dataset.tab); }));
      ["chat-back", "up-back", "ed-back"].forEach((id) => { const b = $(id); if (b) b.onclick = () => Nav.back(); });
      // никаких системных меню
      document.addEventListener("contextmenu", (e) => { if (!/INPUT|TEXTAREA/.test(e.target.tagName) || e.target.closest("#panel")) e.preventDefault(); });
      document.addEventListener("click", (e) => {
        const mn = e.target.closest(".mention");
        if (mn) { e.preventDefault(); haptic(); return Links.mention(mn.dataset.mention); }
        const a = e.target.closest("a"); if (!a || a.dataset.dl) return;
        e.preventDefault(); Links.open(a.href);
      });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") Nav.back(); });
    });
    guard("chats", () => Chats.bind());
    guard("chat", () => Chat.bind());
    guard("contacts", () => Contacts.bind());
    guard("uprofile", () => UserProfile.bind());
    guard("groups", () => Groups.init());
    guard("calls", () => Calls.init());
    guard("lock", () => Lock.init());
    guard("notif", () => Notif.register());
    guard("pushcall", () => App.bindPushCall());
    guard("sharein", () => ShareIn.init());
    guard("downloads", () => DL.init());                                 // кнопка «Загрузки» вверху списка чатов
    guard("music", () => Music.init());
    guard("media", () => Media.trim());
    guard("anim", () => Settings.applyAnim());
    guard("energy", () => Energy.update());
    guard("theme", () => Theme.apply(false));
    guard("health", () => App.health());
    App.boot();
  },

  // Запуск сессии. Нет связи или сервер недоступен — НЕ выбрасываем на экран входа
  // (это создавало бы лишние сессии), а ждём и пробуем снова. На вход отправляет только 401.
  async boot() {
    if (!Store.token) {                            // гость: если идут техработы — сразу их экран, без приветствия и формы регистрации
      let on = false;
      try { on = await Promise.race([Maint.check(), new Promise((r) => setTimeout(() => r(false), 1500))]); } catch (e) {}
      return App.showAuth(on);
    }
    let d;
    // Нет интернета или сервер выключен, но мы уже входили: открываем приложение из сохранённого
    // на устройстве (как Telegram) и подключаемся в фоне. Без сохранённого — ждём связь, как раньше.
    const cachedMe = App.user ? null : await tmoC(OC.get("me"), 1200, null);
    // 2026.12: быстрый старт, как в Telegram — если аккаунт уже открывался на этом устройстве, чаты показываются СРАЗУ из кэша
    // (сверху «Соединение…»), а свежие данные приходят следом и тихо подменяют старые. Ждать ответа сервера перед первым экраном не нужно.
    if (cachedMe && !App.user) { try { App.enter(cachedMe, true); } catch (er) { guardLog("enter", er); } }
    try { d = await api("/api/me", { timeout: cachedMe ? 6000 : 15000 }); }
    catch (e) {
      if (!Store.token) return App.showAuth();   // 401: api() уже сбросил токен и перезагружает страницу
      if (e && e.maint) return setTimeout(() => App.boot(), 8000);   // техработы: экран уже показан (сам закроется), без всплывающих сообщений
      if (/заблокирован/i.test((e && e.message) || "")) return App.banned();
      if (App.user) return setTimeout(() => App.boot(), 5000);   // уже работаем из кэша — тихо пробуем дальше
      const m = (e && e.message) || "Нет связи с сервером";
      if (window.__boot) window.__boot.net = m;
      toast(m);
      return setTimeout(() => App.boot(), 3000);
    }
    if (window.__boot) window.__boot.net = "";
    OC.saveMe(d.user);
    if (App.user) {                                // приложение уже открыто из кэша — просто обновляем данные
      Object.assign(App.user, d.user);
      guard("profile", () => Profile.render()); guard("tabav", () => App.tabAvatar());
      guard("ws", () => App.connect()); Chats.load({ age: 15000 });
      return;
    }
    try { App.enter(d.user); }
    catch (e) {                                   // ошибка внутри приложения — это не «нет связи», повторять запуск бессмысленно
      guardLog("enter", e);
      const b = $("boot"); if (b) b.classList.add("hidden");
    }
  },

  showAuth(maint) {
    const b = $("boot"); if (b) b.classList.add("hidden");
    const go = () => Auth.init((u) => App.enter(u));
    // вводный экран — один раз и только когда нет сохранённых аккаунтов
    let first = false;
    try { first = !maint && !Maint.shown && typeof Intro !== "undefined" && !Intro.seen() && !Accounts.list().length; } catch (e) {}
    if (first) { go(); Intro.show(() => {}); } else go();
  },

  enter(user, fromCache) {
    App.user = user;
    try { TZ.apply((user.prefs || {}).tz); } catch (e) {}                    // время аккаунта (по умолчанию — телефона)
    guard("winter", () => Winter.sync(user));                                // зимнее обновление: включено ли у этого аккаунта
    const b = $("boot"); if (b) b.classList.add("hidden");
    $("auth").classList.add("hidden"); $("app").classList.remove("hidden");
    if (fromCache) { App.setOnline(false); guard("cache", () => Chats.fromCache()); }
    guard("profile", () => Profile.render());               // внутри обновляет и вкладку «Настройки»
    guard("tabav", () => App.tabAvatar());
    guard("lists", () => { Chats.load(); Stories.load(true); Profile.loadStories(); });
    guard("secret", () => { if (!App.secretInit) { App.secretInit = true; Secret.init(); } Secret.load(); });
    guard("space", () => { Space.init(); Space.load(); });
    guard("outbox", () => Outbox.restore());
    guard("ws", () => App.connect());
    guard("go", () => App.go("chats"));
    guard("hash", () => { App.openHash(); Chat.loadQuick(); });
    // разрешение на уведомления могли дать раньше — подписку на Web Push (звонки в фоне) проверяем/обновляем каждый запуск
    guard("push", () => { if (Notif.perm() === "granted") Notif.subscribePush(); });
    guard("appicon", () => AppIcon.guard());                             // Premium закончился — возвращаем стандартный значок
    guard("apppush", () => { AppPush.init(); Notif.syncCloud(); });     // APK: уведомления через Firebase (AppMint Push)
    guard("sharein", () => ShareIn.ready());                            // прислали что-то из другого приложения — «Отправить в…»
    guard("deeplink", () => { if (!App.dlBound) { App.dlBound = true; DeepLink.init(); } else { if (DeepLink.wait) DeepLink.openChat(DeepLink.wait); if (DeepLink.waitS) DeepLink.openSecret(DeepLink.waitS); if (DeepLink.waitSp) DeepLink.openSpace(DeepLink.waitSp); } });
    App.bindLife();
  },

  // Жизненный цикл приложения: сворачивание, возврат, пропажа и появление сети. Вешается один раз за запуск
  // (enter() вызывается снова при входе в другой аккаунт — иначе обработчики множились бы).
  bindLife() {
    if (App.lifeBound) return;
    App.lifeBound = true;
    setInterval(() => { try { if (document.visibilityState === "visible") Chat.updateHeader(); } catch (e) {} }, 30000);
    document.addEventListener("visibilitychange", () => {
      App.sendVis();
      if (document.visibilityState === "visible") App.resume("show");
    });
    addEventListener("pageshow", (e) => { if (e.persisted) App.resume("pageshow"); });      // страница вернулась из «быстрого» кэша браузера
    addEventListener("online", () => {
      try { Net2.paint(); } catch (e) {}
      // сеть появилась или сменилась (Wi-Fi ↔ мобильная): старое соединение могло «зависнуть» — не ждём, пока система это заметит
      App.retry = 0;
      if (App.ws && App.ws.readyState === 1) App.probe(); else if (App.ws && App.ws.readyState === 0) App.reconnectNow(); else App.connect();
      setTimeout(() => guard("outbox", () => Outbox.flush()), 1500);        // написанное без сети уходит, как только связь вернулась
    });
    addEventListener("offline", () => { try { App.setOnline(false); } catch (e) {} });
    try { if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener("change", () => { if (document.visibilityState === "visible" && App.ws && App.ws.readyState === 1) App.probe(); }); } catch (e) {}
  },
  // вернулись в приложение: проверяем, что соединение живо, и дозагружаем всё, что пропустили
  resume(why) {
    const t = Date.now();
    if (App._resumeAt && t - App._resumeAt < 400) return;                   // visibilitychange и pageshow приходят парой
    App._resumeAt = t;
    guard("resume", () => {
      if (App.ws && App.ws.readyState === 1) App.probe(); else App.connect();
      Chats.load({ age: 30000, delay: 300 });
      Chat.sync();
      try { Notif.onResume(); } catch (e) {}
    });
  },
  // проверка «жив ли сокет»: пинг, и если за 3,5 с ничего не пришло — соединение мёртвое, переподключаемся сразу
  probe() {
    const ws = App.ws;
    if (!ws || ws.readyState !== 1) return App.connect();
    if (Date.now() - App.lastRx < 4000) return;                              // только что что-то слышали — жив
    const t = App.lastRx;
    try { ws.send("ping"); } catch (e) { return App.drop(ws); }
    clearTimeout(App.probeT);
    App.probeT = setTimeout(() => { if (App.ws === ws && App.lastRx === t) App.drop(ws); }, 3500);
  },
  // соединение признано мёртвым: закрываем и подключаемся заново без пауз
  drop(ws) {
    if (App.ws !== ws) return;
    try { ws.onclose = null; ws.onmessage = null; ws.onerror = null; ws.close(); } catch (e) {}
    clearInterval(App.pingT); clearTimeout(App.probeT); clearTimeout(App.openT);
    App.ws = null; App.retry = 0;
    try { App.setOnline(false); } catch (e) {}
    App.connect();
  },
  reconnectNow() { if (App.ws) App.drop(App.ws); else App.connect(); },

  // ссылки:  …/#c=адрес — чат с владельцем ссылки;  #j=код — приглашение;  #p=адрес — публичная группа/канал;
  // #e=код — набор эмодзи;  #u=имя — профиль  (в Telegram те же коды приходят в start_param: c_…, j_…, p_…, e_…, u_…)
  async openHash() {
    let code = "";
    try { code = (TGW && TGW.initDataUnsafe && TGW.initDataUnsafe.start_param) || ""; } catch (e) {}
    const bang = /^#!(\/[^#]*)$/.exec(location.hash || "");            // dicegram.dpdns.org/имя/123 → перенесено в #!/имя/123
    if (bang) {
      const q = bang[1].split("?"), r = Links.fromPath(q[0], q[1] ? "?" + q[1] : "");
      try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
      return r ? Links.go(r.k, r.v) : undefined;
    }
    const h = /[#&]([cjpeuk])=([A-Za-z0-9_-]{1,60})/.exec(location.hash || "");
    let kind = "", val = "";
    if (h) { kind = h[1]; val = h[2]; }
    else { const m = /^([cjpeuk])_([A-Za-z0-9_-]{1,60})$/.exec(code); if (m) { kind = m[1]; val = m[2]; } }
    if (!kind) return;
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
    return Links.go(kind, val);
  },

  // Звонок принят/отклонён из системного push-уведомления (вкладка была свёрнута или полностью закрыта).
  // Если страница уже была открыта — sw.js шлёт сообщение; если её пришлось открывать заново — данные в адресе.
  bindPushCall() {
    try {
      if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (e) => {
        const m = e.data;
        if (m && m.type === "open-link" && m.link) return guard("deeplink", () => DeepLink.go(m.link));
        if (m && m.type === "resub") return guard("push", () => { if (Notif.perm() === "granted") Notif.subscribePush(); });
        if (!m || m.type !== "push-call" || !m.data || !m.data.call) return;
        App.pendingCall = { action: m.action, data: m.data };
        if (Calls.online()) App.resolvePendingCall();
      });
    } catch (e) {}
    try {
      const u = new URL(location.href);
      const ans = u.searchParams.get("call_answer"), dec = u.searchParams.get("call_decline");
      if (ans || dec) {
        let data = null; try { data = JSON.parse(ans || dec); } catch (e) {}
        u.searchParams.delete("call_answer"); u.searchParams.delete("call_decline");
        try { history.replaceState(history.state, "", u.pathname + u.search + u.hash); } catch (e) {}
        if (data && data.call) App.pendingCall = { action: ans ? "answer" : "decline", data };
      }
    } catch (e) {}
  },
  resolvePendingCall() {
    const p = App.pendingCall; App.pendingCall = null;
    if (!p || !Calls.online()) return;
    guard("calls", () => Calls.fromPush(p.action, p.data));
  },

  // маленькая аватарка на четвёртой вкладке
  tabAvatar() {
    const b = $("tab-av"); if (!b || !App.user) return;
    b.innerHTML = avatar(App.user);
  },

  go(tab) {
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "v-" + tab));
    if (tab !== "contacts") { try { Contacts.leave(); } catch (e) {} }          // поиск каждого раздела живёт только в нём
    if (tab !== "settings") { try { if (Settings.q) Settings.search(false); } catch (e) {} }
    if (tab === "chats") Chats.load({ age: 20000 });
    if (tab === "contacts") Contacts.load();
    if (tab === "profile") { Profile.loadStories(); Stories.load(); }
    if (tab === "settings") { Settings.fetchUnread(); }
    try { DX.onTab(tab); } catch (e) {}
  },

  // серверу важно знать, смотрит ли человек в приложение: свёрнутое приложение держит соединение,
  // но уведомление о сообщении/звонке ему всё равно нужно
  sendVis() { try { if (App.ws && App.ws.readyState === 1) App.ws.send(JSON.stringify({ type: "vis", on: document.visibilityState === "visible" })); } catch (e) {} },
  setOnline(v) { $("app").classList.toggle("offline", !v); if (!v) guard("net", () => Net2.paint()); },
  // аккаунт заблокирован администрацией: сеансы уже завершены сервером
  banned(deleted) {
    if (App.bannedShown) return;
    App.bannedShown = true;
    try { OC.wipe(); } catch (e) {}
    try { AppPush.logout(); } catch (e) {}
    try { if (App.ws) App.ws.onclose = null; } catch (e) {}
    Accounts.remove(Store.token); Store.token = "";
    const b = $("boot"); if (b) b.classList.add("hidden");
    App.banSheet(deleted).then(() => location.reload());
  },
  // «Ваш аккаунт был заблокирован»: ОК и «Помощь (скоро)»
  async banSheet(deleted) {
    for (;;) {
      const v = await UI.sheet({ title: T(deleted ? "Аккаунт удалён" : "Аккаунт заблокирован"),
        text: T(deleted ? "Ваш аккаунт Dicegram был удалён администрацией." : "Ваш аккаунт был заблокирован администрацией Dicegram за нарушение правил."),
        actions: [{ label: T("Помощь (скоро)"), value: "help" }], cancel: T("ОК") });
      if (v !== "help") return;
      toast(T("Раздел помощи скоро появится"));
    }
  },

  // WebSocket: токен уходит первым сообщением, а не в адресе (адреса попадают в логи прокси).
  connect() {
    if (!Store.token || (App.ws && App.ws.readyState <= 1)) return;
    clearTimeout(App.retryT);
    const again = () => { if (Store.token) { clearTimeout(App.retryT); App.retryT = setTimeout(() => App.connect(), Math.min(1000 * 2 ** App.retry++, 15000) * (0.7 + Math.random() * 0.6)); } };
    let ws;
    try { ws = new WebSocket(CONFIG.WS); } catch (e) { return again(); }
    App.ws = ws; App.lastRx = Date.now();
    // подключение без ответа дольше 12 с (мёртвая сеть, зависший прокси) — бросаем и пробуем снова: сам браузер ждёт минуты
    clearTimeout(App.openT);
    App.openT = setTimeout(() => {
      if (App.ws !== ws || ws.readyState === 1) return;
      try { ws.onclose = null; ws.onopen = null; ws.onmessage = null; ws.onerror = null; ws.close(); } catch (e) {}
      App.ws = null; try { App.setOnline(false); } catch (e) {}
      again();
    }, 12000);
    ws.onopen = () => { try { ws.send(JSON.stringify({ type: "auth", token: Store.token, init: INIT })); } catch (e) {} };
    ws.onmessage = (ev) => {
      App.lastRx = Date.now();
      if (ev.data === '{"type":"pong"}') return;                              // ответ на ping: нужен только как признак жизни
      let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
      guard("rx", () => Net.add("rx", "msg", (ev.data || "").length));
      if (d.type === "ready") {   // сервер принял токен
        clearTimeout(App.openT);
        // после переподключения все клиенты возвращаются одновременно (перезапуск сервера, пропал интернет) — разводим запросы по времени
        { const first = !App.wsOnce; App.wsOnce = true; Chats.load(first ? { age: 15000 } : { delay: 200 + Math.random() * 2500 }); }
        App.retry = 0; App.setOnline(true); Chat.sync(); App.sendVis();
        guard("outbox", () => Outbox.flush());       // сообщения, написанные без сети, уходят сами
        // пинг раз в 20 с; если сервер молчит больше полутора минут при открытом приложении — соединение мёртвое
        clearInterval(App.pingT);
        App.pingT = setInterval(() => {
          if (App.ws !== ws || ws.readyState !== 1) return;
          if (Date.now() - App.lastRx > 90000 && document.visibilityState === "visible") return App.drop(ws);
          try { ws.send("ping"); } catch (e) { App.drop(ws); }
        }, 20000);
        if (App.pendingCall) guard("pushcall", () => App.resolvePendingCall());
      }
      else if (d.type === "message") { Chat.onMessage(d.message); Chats.onMessage(d.message); guard("notify", () => Notif.onMessage(d.message)); }
      else if (d.type === "read") Chat.onRead(d.by);
      else if (d.type === "edit") { Chat.onEdit(d.message); Chats.onEdit(d.message); }
      else if (d.type === "del") { Chat.onDel(d.ids); Chats.load({ delay: 600 }); }
      else if (d.type === "react") { Chat.onReact(d); guard("notify", () => Notif.onReact(d)); }
      else if (d.type === "secret") guard("secret", () => Secret.onEvent(d));
      else if (d.type === "sp") guard("space", () => Space.onWS(d));
      else if (d.type === "pr") guard("pr", () => Stars2.onPr(d));
      else if (d.type === "stars") guard("stars", () => Stars2.onStars(d));
      else if (d.type === "pin") Chat.onPin(d);
      else if (d.type === "poll") guard("poll", () => Poll.onEvent(d));
      else if (d.type === "cc") Chat.onCC(d);
      else if (d.type === "presence") App.presence(d);
      else if (d.type === "typing") guard("typing", () => Typing.on(d));
      else if (d.type === "cbans") guard("botcb", () => BotUI.onCbAns(d));
      else if (d.type === "chat") guard("groups", () => Groups.onChat(d));
      else if (d.type === "chat_gone") guard("groups", () => Groups.onGone(d.id));
      else if (d.type === "staff" || d.type === "staff_msg") guard("ac", () => AC.onWS(d));
      else if (d.type === "winter" || d.type === "wf") guard("winter", () => Winter.onWS(d));
      else if (d.type === "joinreq") guard("groups", () => Groups.onReq(d));
      else if (d.type === "joinok") guard("groups", () => Groups.onJoinOk(d));
      else if (d.type === "vc") guard("calls", () => Calls.onVC(d));
      else if (d.type === "rtc") guard("calls", () => Calls.onRTC(d));
      else if (d.type === "maint") guard("maint", () => Maint.show(d));
      else if (d.type === "profile") App.profile(d.user);
      else if (d.type === "banned") return App.banned(d.deleted);
      else if (d.type === "block") guard("block", () => App.onBlock(d));
      else if (d.type === "story") { guard("notify", () => Notif.onStory(d.user)); Stories.load(true); if (d.user === App.user.id) Profile.loadStories(); if (UserProfile.cur && UserProfile.cur.id === d.user) UserProfile.loadStories(d.user); }
    };
    ws.onclose = () => {
      if (App.ws !== ws) return;
      clearInterval(App.pingT); clearTimeout(App.openT); App.setOnline(false); again();
      // сеанс могли завершить на другом устройстве: запрос вернёт 401, и api() сам выведет на экран входа
      if (App.retry >= 2) api("/api/me").catch(() => {});
    };
    ws.onerror = () => { try { ws.close(); } catch (e) {} };
  },

  // обновляем данные человека везде, где он показан
  patchUser(id, patch) {
    Chats.list.forEach((c) => { if (c.peer.id === id) Object.assign(c.peer, patch); });
    if (Chat.peer && Chat.peer.id === id) { Object.assign(Chat.peer, patch); Chat.updateHeader(); }
    if (App.user && App.user.id === id && !("online" in patch)) Object.assign(App.user, patch);
  },
  presence(d) { App.patchUser(d.user, { online: d.online, last_seen: d.last_seen }); },
  // нас заблокировали / разблокировали (by) или мы сами с другого устройства (peer)
  onBlock(d) {
    const id = d.peer || d.by;
    if (d.peer) App.patchUser(id, { blocked: !!d.on }); else App.patchUser(id, { blocked_me: !!d.on });
    if (Chat.peer && Chat.peer.id === id) Chat.applyAccess();
    try { UserProfile.onBlock(d); } catch (e) {}
  },
  profile(u) {
    // сменился чей-то стиль пузыря — обновляем уже загруженные сообщения и перерисовываем открытый чат
    let bsChanged = false;
    if (typeof Bubbles !== "undefined" && Chat.peer) {
      const nb = u.bubble || "", mm = (Chat.msgs || []).find((m) => m.sender === u.id && m.from);
      const old = App.user && u.id === App.user.id ? (App.user.bubble || "") : Chat.peer.id === u.id ? (Chat.peer.bubble || "") : mm ? (mm.from.bubble || "") : nb;
      bsChanged = old !== nb;
      (Chat.msgs || []).forEach((m) => { if (m.sender === u.id && m.from) m.from.bubble = nb; });
    }
    App.patchUser(u.id, { name: u.name, surname: u.surname, username: u.username, bio: u.bio, bio_ents: u.bio_ents || null, avatar: u.avatar, premium: u.premium ? 1 : 0, estatus: u.estatus || null, nft: u.nft || null, verified: u.verified ? 1 : 0, vtier: u.vtier || "", pbg: u.pbg || "", wf: u.wf || null, bubble: u.bubble || "", deleted: u.deleted ? 1 : 0, no_voice: u.no_voice, no_msg: u.no_msg, pay: u.pay, gift_ok: u.gift_ok, ...(u.unames ? { unames: u.unames } : {}) });
    Chats.render(); if (u.id === App.user.id) { Profile.render(); guard("tabav", () => App.tabAvatar()); }
    if (bsChanged) Bubbles.refresh();
    // открыт профиль этого человека — обновляем и его (значок, статус)
    guard("uprofile", () => { if (UserProfile.cur && UserProfile.cur.id === u.id) { UserProfile.cur = Object.assign({}, UserProfile.cur, u); UserProfile.render(UserProfile.cur); } });
  },

  // Проверка, что на сайте лежат все файлы нужной версии: если нет, показываем, каких именно (а не молча «не работает»).
  health() {
    const has = (f) => { try { return !!f(); } catch (e) { return false; } };
    const chk = {
      "set_misc.js": () => Notif && Folders && Media && AppPush && DeepLink && typeof Settings.notif === "function" && typeof Settings.data === "function" && typeof Settings.folders === "function",
      "offline.js": () => OC && Net2 && typeof OC.get === "function" && typeof tmoC === "function",
      "set_prem.js": () => typeof Settings.premium === "function" && typeof Settings.stars === "function",
      "tips.js": () => typeof Settings.tips === "function",
      "chstars.js": () => typeof ChStars !== "undefined" && typeof ChStars.open === "function",
      "charts.js": () => typeof Charts !== "undefined" && typeof Charts.mount === "function",
      "chstats.js": () => typeof ChStats !== "undefined" && typeof ChStats.open === "function",
      "winter.js": () => typeof Winter === "object" && typeof Winter.open === "function" && typeof Winter.sync === "function" && typeof Winter.badge === "function",
      "gift3d_winter.js": () => typeof Gift3D !== "undefined" && Gift3D.hasDesign("reg", "wf_snowflake") && Gift3D.hasDesign("nft", "scarf"),
      "admin_center.js": () => typeof AC !== "undefined" && typeof AC.open === "function" && typeof AC.onWS === "function",
      "set_safe.js": () => typeof Settings.privacy === "function" && Lock,
      "set_look.js": () => typeof Settings.chats === "function" && typeof Settings.energy === "function",
      "premium.js": () => PB && ES && StatusPicker && EmojiSets && PremiumPromo,
      "pg.js": () => Pg && SI && R && typeof starFancy === "function",
      "maint.js": () => typeof Maint === "object" && typeof Maint.show === "function",
      "tz.js": () => typeof TZ === "object" && typeof TZ.apply === "function",
      "fx.js": () => Fx && typeof Fx.play === "function",
      "intro.js": () => Intro && typeof Intro.show === "function",
      "gift3d.js": () => Gift3D && typeof Gift3D.live === "function" && typeof Gift3D.thumb === "function" && Gift3D.hasDesign("nft", "dragon") && Gift3D.hasDesign("reg", "heart"),
      "gifts.js": () => Gifts && GiftArt && typeof Gifts.shop === "function" && typeof Gifts.reveal === "function" && typeof Gifts.grid === "function",
      "cemoji.js": () => CE && React && EmojiPack,
      "emojipick.js": () => EmojiSearch && RClip && EmojiPick && BioEd && typeof Rich.splice === "function",
      "links.js": () => Links && typeof Links.go === "function",
      "fileview.js": () => FV && typeof FV.open === "function",
      "avview.js": () => typeof PHV === "object" && typeof PHV.open === "function" && typeof PHV.avatar === "function",
      "poll.js": () => typeof Poll === "object" && typeof Poll.create === "function" && typeof Poll.html === "function",
      "music.js": () => Music && typeof Music.play === "function" && typeof Music.mountView === "function",
      "downloads.js": () => DL && typeof DL.get === "function" && typeof DL.openPage === "function" && typeof DL.parallel === "function",
      "appicon.js": () => AppIcon && AppIcon.LIST.length === 5 && typeof AppIcon.open === "function",
      "voice.js": () => Stt && typeof Stt.press === "function" && Player && Rec,
      "dicebot.js": () => Dicebot && typeof Dicebot.open === "function" && typeof Dicebot.panel === "function",
      "botui.js": () => BotUI && typeof BotUI.kbHTML === "function" && typeof BotUI.sync === "function",
      "lite.js": () => window.LITE && typeof LITE.measure === "function",
      "gallery.js": () => Gallery && typeof Gallery.open === "function" && typeof Gallery.send === "function",
      "qr.js": () => QR && QRCard && typeof QR.matrix === "function" && typeof QRCard.open === "function",
      "admin.js": () => HCReport && typeof HCReport.open === "function",
      "sharein.js": () => ShareIn && typeof ShareIn.init === "function",
      "secret.js": () => typeof Secret === "object" && typeof Secret.start === "function" && typeof Secret.mix === "function" && typeof Secret.onEvent === "function",
      "space.js": () => typeof Space === "object" && typeof Space.create === "function" && typeof Space.rail === "function" && typeof SPI === "object" && typeof Space.onWS === "function",
      "space_room.js": () => typeof SpaceRoom === "object" && typeof SpaceRoom.open === "function" && typeof SpaceRoom.onWS === "function",
      "space_extra.js": () => typeof SpaceExtra === "object" && typeof SpVoice === "object" && typeof SpaceExtra.info === "function" && typeof SpPeer === "function",
      "space_more.js": () => typeof SpaceMore === "object" && typeof SpaceMore.tickPoll === "function",
      "space_ui.js": () => typeof SpaceUI === "object" && typeof SpaceUI.menu === "function",
      "space_games.js": () => typeof SpGames === "object" && typeof SpGames.tick === "function" && typeof SpGames.T === "object",
      "space_games_a.js": () => typeof SpGames === "object" && SpGames.T && !!SpGames.T.mafia && !!SpGames.T.sea,
      "desktop.js": () => typeof Desk === "object" && typeof Desk.init === "function",
      "space_games_b.js": () => typeof SpGames === "object" && SpGames.T && !!SpGames.T.gartic && !!SpGames.T.uno,
      "mentions.js": () => typeof Mentions === "object" && typeof Mentions.init === "function" && typeof Mentions.sync === "function",
      "games.js": () => Games && GameSession && GameClicker && typeof Games.open === "function" && typeof GameClicker.open === "function",
      "game2048.js": () => G2048 && Game2048 && typeof Game2048.open === "function",
      "gameblocks.js": () => GBlocks && GameBlocks && typeof GameBlocks.open === "function",
      "gamesand.js": () => GSand && GameSand && typeof GameSand.open === "function",
      "userprofile.js": () => UserProfile && typeof UserProfile.open === "function",
      "gifmaker.js": () => GifMaker && GifEnc,
      "chats.js": () => Chats && ChatPeek && ILL && CI,
      "search.js": () => Search && typeof Search.open === "function",
      "contacts.js": () => Contacts && NewMsg && CreateChat && ContactList && AddContact,
      "groups.js": () => Groups && Svc && Topics && Picker,
      "grp_edit.js": () => GroupEdit && typeof GroupEdit.profile === "function",
      "voicefx.js": () => VoiceFX && typeof VoiceFX.process === "function",
      "call.js": () => Calls && typeof Calls.start === "function",
      "settings.js": () => Settings && Accounts,
      "rd.js": () => typeof DX !== "undefined" && DX.I && typeof DX.profile === "function",
      "index.html": () => $("ftabs") && $("chat-fab") && $("tab-av") && $("profile-box") && $("settings-box") && $("up-body") && $("chat-list") && /20261203b/.test([...document.scripts].map((x) => x.src).join(" ")),
    };
    const bad = Object.keys(chk).filter((k) => !has(chk[k]));
    const miss = (window.__boot && window.__boot.miss || []).filter((x, i, a) => a.indexOf(x) === i && /\.(js|css)$/.test(x));
    miss.forEach((x) => { if (!bad.includes(x)) bad.push(x); });
    App.broken = bad;
    if (!bad.length) return;
    try { console.warn("не загружены:", bad.join(", ")); } catch (e) {}
    const el = document.createElement("div");
    el.className = "health";
    el.innerHTML = `<b>${esc(T("Часть файлов не обновлена"))}</b><span>${esc(bad.join(", "))}</span><small>${esc(T("Загрузите их на GitHub рядом с index.html и обновите страницу."))}</small><button>${esc(T("Скрыть"))}</button>`;
    el.querySelector("button").onclick = () => el.remove();
    document.body.appendChild(el);
  },
  // открыть раздел настроек так, чтобы ошибка не терялась: вместо «ничего не происходит» — понятное сообщение
  safe(name, fn) {
    const fail = (e) => {
      guardLog(name, e);
      const miss = App.broken && App.broken.length ? ` (${App.broken.join(", ")})` : "";
      toast(T("Не удалось открыть") + miss + ": " + ((e && e.message) || e));
    };
    try { const r = fn(); if (r && typeof r.catch === "function") r.catch(fail); return r; } catch (e) { fail(e); }
  },
};
App.start();
