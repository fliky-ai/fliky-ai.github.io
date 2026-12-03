// winter.js — зимнее оформление Dicegram и событие WINTER FEST 2026 (клиентская часть).
// Зима видна только тем, кому её включил сервер (user.winter.on): сначала основателю, позже всем — переключателем в Admin Center.
// Состав: тема (класс html.winter, палитра, обои, значок), снег на canvas (0–100, можно выключить), плашка в «Настройках»,
// страница события (задания, награды, подарки, рейтинг, календарь), раздел «Оформление» (рамки, значки, фоны, эффекты).
// Значки, рамки, фоны и эффекты других людей рисуются у всех — это награды, их видно в профилях.

const Winter = (() => {
  const FP = '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/><path d="m9.5 3.6 2.5 2.4 2.5-2.4M9.5 20.4l2.5-2.4 2.5 2.4M3.6 9.6l3.2 1M3.6 9.6l1.4 3.2M20.4 14.4l-3.2-1M20.4 14.4l-1.4-3.2M3.6 14.4l3.2-1M3.6 14.4l1.4-3.2M20.4 9.6l-3.2 1M20.4 9.6l-1.4 3.2"/>';
  const FL = (s = 18, c = "currentColor", sw = 1.8) => `<svg class="wf-fl" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${FP}</svg>`;
  const num = (n) => (+n || 0).toLocaleString(I18N.lang === "en" ? "en-US" : "ru-RU");
  const CHK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.500 4.500L19 7.500"/></svg>';

  // ── предметы оформления (названия те же, что на сервере) ──
  const DECOR = [
    ["bd_fest", "badge", "Участник Winter Fest 2026"], ["bd_snowman", "badge", "Зимний статус «Снеговик»"], ["bd_deer", "badge", "Северный олень"],
    ["bd_keeper", "badge", "Хранитель подарков"], ["bd_star", "badge", "Звезда фестиваля"], ["bd_queen", "badge", "Снежная королева"],
    ["fr_snow", "frame", "Снежный ободок"], ["fr_frost", "frame", "Иней"], ["fr_candy", "frame", "Леденцовая"], ["fr_garland", "frame", "Гирлянда"],
    ["fr_gold", "frame", "Золотое сияние"], ["fr_crystal", "frame", "Кристалл"], ["fr_queen", "frame", "Корона холода"],
    ["bg_frost", "bg", "Морозное стекло"], ["bg_aurora", "bg", "Северное сияние"], ["bg_candy", "bg", "Леденец"], ["bg_cabin", "bg", "Уютный домик"], ["bg_night", "bg", "Зимняя ночь"],
    ["fx_flakes", "fx", "Кружащиеся снежинки"], ["fx_snow", "fx", "Снегопад"], ["fx_glow", "fx", "Морозное сияние"], ["fx_sparkle", "fx", "Искры"], ["fx_aurora", "fx", "Полярное сияние"],
  ];
  const DN = Object.fromEntries(DECOR.map((d) => [d[0], d[2]]));
  const KINDS = [["frame", "Рамки"], ["badge", "Значки"], ["bg", "Фоны"], ["fx", "Эффекты"]];

  // ── значки: круглая «печать» 24×24 без градиентов с id, чтобы их можно было повторять в списках сотни раз ──
  const BD_WRAP = (bg, inner) => `<circle cx="12" cy="12" r="11" fill="${bg}"/><circle cx="12" cy="12" r="10.2" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width=".7"/><ellipse cx="9.5" cy="6.6" rx="6" ry="3" fill="#fff" fill-opacity=".2" transform="rotate(-24 9.5 6.6)"/>${inner}`;
  const BD = {
    bd_fest: BD_WRAP("#2F86FF", '<g stroke="#fff" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5.900 8.500l12.200 7M5.900 15.500l12.200-7"/><path d="m10.200 6.300 1.800 1.700 1.800-1.700M10.200 17.700 12 16l1.800 1.700"/></g>'),
    bd_snowman: BD_WRAP("#4FA9FF", '<circle cx="12" cy="16.200" r="4.200" fill="#fff"/><circle cx="12" cy="10.200" r="3" fill="#fff"/><path d="M9.600 7.600h4.800l-.7-3h-3.400z" fill="#27406E"/><path d="M12 10.400l3.200.8-3.200.5z" fill="#FF8A3D"/><circle cx="10.900" cy="9.600" r=".5" fill="#27406E"/><circle cx="13.100" cy="9.600" r=".5" fill="#27406E"/><circle cx="12" cy="15.300" r=".5" fill="#8CB4E6"/><circle cx="12" cy="17.200" r=".5" fill="#8CB4E6"/>'),
    bd_deer: BD_WRAP("#9B6A3C", '<ellipse cx="12" cy="14" rx="4.200" ry="4.800" fill="#E3B27A"/><path d="M9.200 10.600 7 6.500M7 6.500 5.200 7M7 6.500l.2-2.200M14.800 10.600 17 6.500M17 6.500l1.800.5M17 6.500l-.2-2.200" stroke="#F6E7C8" stroke-width="1.400" stroke-linecap="round" fill="none"/><circle cx="10.400" cy="13" r=".7" fill="#3A2412"/><circle cx="13.600" cy="13" r=".7" fill="#3A2412"/><ellipse cx="12" cy="16.300" rx="1.400" ry="1.100" fill="#E5484D"/>'),
    bd_keeper: BD_WRAP("#E24B5A", '<rect x="6" y="10.200" width="12" height="8.200" rx="1.400" fill="#fff"/><rect x="5.200" y="8" width="13.600" height="3.200" rx="1" fill="#FFE08A"/><path d="M12 8v10.400" stroke="#E24B5A" stroke-width="1.800"/><path d="M12 8C10.500 5 7.500 5.200 8 6.800 8.400 8 10.800 8 12 8zm0 0c1.500-3 4.500-2.800 4-1.200C15.600 8 13.200 8 12 8z" fill="none" stroke="#FFE08A" stroke-width="1.300" stroke-linejoin="round"/>'),
    bd_star: BD_WRAP("#F59A12", '<path d="M12 4.800l2.200 4.600 5 .7-3.700 3.500.9 5L12 16.200 7.600 18.600l.9-5L4.800 10.100l5-.7z" fill="#FFF3C4" stroke="#fff" stroke-width=".6" stroke-linejoin="round"/>'),
    bd_queen: BD_WRAP("#7C6AF0", '<path d="M5.200 17.400 4.400 8.800l4 3.400L12 6l3.600 6.200 4-3.400-.8 8.600z" fill="#FFD25E" stroke="#B8780C" stroke-width=".8" stroke-linejoin="round"/><path d="M5.200 17.400h13.600v1.800H5.200z" fill="#E9A82A"/><circle cx="12" cy="5.800" r="1.200" fill="#BFE6FF"/><circle cx="12" cy="14" r="1.300" fill="#58B4FF"/>'),
  };
  // ── фоны профиля: палитры в формате PBG (4 цвета + узор из winter.css) ──
  const BGP = {
    bg_frost: { id: "bg_frost", n: "Морозное стекло", p: ["#0b3566", "#2672c4", "#a9dcff", "#4aa4f0"], pat: "snow" },
    bg_aurora: { id: "bg_aurora", n: "Северное сияние", p: ["#04141f", "#0b4a54", "#4be0b0", "#6a5cf0"], pat: "aurora" },
    bg_candy: { id: "bg_candy", n: "Леденец", p: ["#3a0a1c", "#a8234a", "#ff8fa8", "#e0456c"], pat: "candy" },
    bg_cabin: { id: "bg_cabin", n: "Уютный домик", p: ["#2a1608", "#7a4318", "#ffb86a", "#c4672a"], pat: "cabin" },
    bg_night: { id: "bg_night", n: "Зимняя ночь", p: ["#030816", "#0d1f4a", "#5b7cff", "#2a3f9e"], pat: "wnight" },
  };
  // ── обои чатов ──
  const WWALLS = [
    { k: "wf_frost", n: "Иней", l: ["#CFE8FF", "#E4F2FF", "#F6FBFF"], d: ["#0C2442", "#14386A", "#0B2A4E"], a: 165 },
    { k: "wf_night", n: "Зимняя ночь", l: ["#BFD0F2", "#D5E0F8", "#EAF0FC"], d: ["#050B1E", "#0B1A40", "#08112B"], a: 170 },
    { k: "wf_aurora", n: "Северное сияние", l: ["#CDEBEF", "#DDEBFF", "#EBE3FF"], d: ["#06222B", "#0B3A48", "#1B2A5C"], a: 150 },
    { k: "wf_pine", n: "Заснеженный лес", l: ["#D5E8E4", "#E4F0F2", "#F3F8FA"], d: ["#0A2430", "#123844", "#0C2B36"], a: 160 },
    { k: "wf_cozy", n: "Уютный вечер", l: ["#FBE3C8", "#FFD8D0", "#EBD9F7"], d: ["#2E1B24", "#40253A", "#25203F"], a: 155 },
    { k: "wf_ice", n: "Лёд", l: ["#BEEAF8", "#DDF4FC", "#F2FBFE"], d: ["#082A3A", "#0F4458", "#0B3446"], a: 175 },
  ];
  const AV_WINTER = [["#8FD0FF", "#4D86FF"], ["#7CE0F0", "#2AA5D8"], ["#B7B8FF", "#6D6CF0"], ["#9FE3D6", "#33B5A5"], ["#C6D8FF", "#7C9CF5"], ["#A8E6FF", "#3F93E6"], ["#D6C8FF", "#8F7BF0"]];
  let avOrig = null;

  // ── подарки Winter Fest: описания (карточки, окна, магазин) ──
  const GD = {
    wf_snowflake: "Хрупкая снежинка ручной огранки. Каждая — единственная в своём роде.",
    wf_mitten: "Тёплые варежки с узором. Согреют даже в самый крепкий мороз.",
    wf_snowman: "Весёлый снеговик с морковным носом. Любит обнимашки и холодный чай.",
    wf_bear: "Мягкий зимний мишка в шарфике — лучший друг долгих вечеров.",
    wf_penguin: "Деловой пингвин в шапке. Скользит по льду и дарит хорошее настроение.",
    wf_bell: "Золотой колокольчик: звенит так, что зима начинается раньше.",
    wf_aurora: "Северное сияние в подарок: переливается зелёным, синим и фиолетовым.",
    "c:scarf": "Коллекционный шарф с зимним узором. NFT-подарок Winter Fest.",
    "c:wtree": "Мини-ёлка с гирляндой и звездой. NFT-подарок Winter Fest.",
    "c:frost": "Ледяной кристалл — редкий NFT-подарок Winter Fest.",
    "c:castle": "Снежный замок на вершине горы. NFT-подарок Winter Fest.",
    "c:snowqueen": "Корона Снежной Королевы — единственная в мире. Легендарный подарок Winter Fest.",
  };
  const NFT_SPEC = {
    scarf: ["#8fd0ff", "#2a6fe0", "snow"], wtree: ["#8fe9b5", "#139255", "star"], frost: ["#bfe6ff", "#3f7bff", "spark"],
    castle: ["#b8a8ff", "#4a35c8", "snow"], snowqueen: ["#e8f6ff", "#6a5cf0", "crown"],
  };
  const GNAME = { wf_snowflake: "Снежинка", wf_mitten: "Зимние варежки", wf_snowman: "Снеговик", wf_bear: "Зимний мишка", wf_penguin: "Пингвин", wf_bell: "Золотой колокольчик", wf_aurora: "Северное сияние", rand: "Случайный обычный подарок" };
  const NNAME = { scarf: "Шарф", wtree: "Мини-ёлка", frost: "Ледяной кристалл", castle: "Снежный замок", snowqueen: "Корона Снежной Королевы" };
  const TASK_I = { d_login: "👋", d_msgs: "💬", d_people: "🤝", d_react: "💙", d_space: "🎙️", d_gift: "🎁", d_all: "🎯", w_people: "🫂", w_msgs: "✉️", w_gifts: "🎅", w_days: "📆", s_gift: "💝", s_msgs: "📝", s_react: "✨", s_people: "👥", s_streak7: "🔥", s_streak14: "🔥", s_level10: "🏔️" };

  const rnd = (seed) => () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  const W = {
    on: false, look: true, snowDef: 70, st: null, b: null, bAt: 0, loading: null,
    DECOR, DN, BD, FL, GD,

    // ───────── включение зимы ─────────
    sync(u) {
      const w = (u && u.winter) || {};
      const on = !!w.on;
      W.snowDef = typeof w.snow === "number" ? w.snow : 70;
      if (on !== W.on) { W.on = on; if (!on) { W.st = null; W.b = null; } }
      W.apply();
      if (on) W.loadBrief();
    },
    looks() { return W.on && Prefs.get("wf_look", true) !== false; },
    apply() {
      const h = document.documentElement, l = W.looks();
      h.classList.toggle("winter", l);
      try { localStorage.setItem("wf_on", l ? "1" : ""); } catch (e) {}
      // обои
      const had = WALLS.some((x) => x.k === "wf_frost");
      if (l && !had) WWALLS.forEach((w) => WALLS.splice(WALLS.length - 1, 0, w));       // перед «Однотонный»
      if (!l && had) { for (let i = WALLS.length - 1; i >= 0; i--) if (/^wf_/.test(WALLS[i].k)) WALLS.splice(i, 1); }
      // цвета аватарок по умолчанию
      if (l) { if (!avOrig) avOrig = AV_COLORS.map((x) => x.slice()); AV_COLORS.splice(0, AV_COLORS.length, ...AV_WINTER); }
      else if (avOrig) { AV_COLORS.splice(0, AV_COLORS.length, ...avOrig); avOrig = null; }
      // значок вкладки и иконка приложения на сайте
      try {
        const ic = document.querySelector('link[rel="icon"]'), ap = document.querySelector('link[rel="apple-touch-icon"]');
        if (ic) { if (!ic.dataset.o) ic.dataset.o = ic.getAttribute("href"); ic.setAttribute("href", l ? "winter_icon_64.png" : ic.dataset.o); }
        if (ap) { if (!ap.dataset.o) ap.dataset.o = ap.getAttribute("href"); ap.setAttribute("href", l ? "winter_icon_192.png" : ap.dataset.o); }
      } catch (e) {}
      try { Wall.apply(); } catch (e) {}
      W.snowStart();
    },
    refreshUI() {
      try { Chats.render(); } catch (e) {}
      try { Profile.render(); } catch (e) {}
      try { Settings.render(); } catch (e) {}
    },

    // ───────── снег ─────────
    // сила снега: своя из настроек (0–100) или та, что задал администратор для всех; 0 — снега нет
    snowLevel() {
      if (!W.on) return 0;
      if (Prefs.get("wf_snow_on", true) === false) return 0;
      const own = Prefs.get("wf_snow", null);
      return Math.max(0, Math.min(100, own === null ? W.snowDef : +own));
    },
    snowBlocked() {
      const h = document.documentElement;
      return h.classList.contains("eco-anim") || h.classList.contains("lite") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    },
    snowStart() {
      const lvl = W.snowLevel();
      if (!lvl || W.snowBlocked()) { W.snowStop(); return; }
      if (W.sn && W.sn.run) { W.sn.lvl = lvl; W.snowFit(); return; }
      const cv = document.createElement("canvas");
      cv.id = "wf-snow"; cv.setAttribute("aria-hidden", "true");
      document.body.appendChild(cv);
      const s = W.sn = { cv, cx: cv.getContext("2d"), p: [], run: true, lvl, w: 0, h: 0, last: 0, hide: false, tick: 0 };
      if (!s.cx) { W.snowStop(); return; }
      W.snowFit();
      const loop = (t) => {
        if (!s.run) return;
        s.raf = requestAnimationFrame(loop);
        if (document.hidden) return;
        if (t - s.last < 32) return;                               // не чаще ~30 кадров/с: хватает для мягкого снега и бережёт батарею
        const dt = Math.min(2.5, (t - s.last) / 16.7 || 1); s.last = t;
        if (++s.tick % 20 === 0) {                                  // в открытом чате снег не мешает читать
          const chat = document.getElementById("chat"), hide = !!(chat && chat.classList.contains("open")) || !!document.querySelector(".gd-ov,.fv-ov,.callbar,#call.open");
          if (hide !== s.hide) { s.hide = hide; cv.style.transition = "opacity .4s"; cv.style.opacity = hide ? "0" : "1"; }
          if (W.snowBlocked()) return W.snowStop();
        }
        if (s.hide && s.cv.style.opacity === "0") return;
        const c = s.cx; c.clearRect(0, 0, s.w, s.h);
        c.fillStyle = "#fff";
        for (const q of s.p) {
          q.y += q.vy * dt; q.ph += q.sp * dt; q.x += Math.sin(q.ph) * q.dr * dt + q.wind * dt;
          if (q.y > s.h + 8) { q.y = -8; q.x = Math.random() * s.w; }
          if (q.x < -8) q.x = s.w + 8; else if (q.x > s.w + 8) q.x = -8;
          c.globalAlpha = q.o;
          c.beginPath(); c.arc(q.x, q.y, q.r, 0, 6.2832); c.fill();
        }
        c.globalAlpha = 1;
      };
      s.raf = requestAnimationFrame(loop);
      if (!W.snowBound) { W.snowBound = true; addEventListener("resize", () => W.sn && W.sn.run && W.snowFit()); }
    },
    snowFit() {
      const s = W.sn; if (!s) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1) > 1.5 ? 1.5 : 1;
      s.w = innerWidth; s.h = innerHeight;
      s.cv.width = Math.round(s.w * dpr); s.cv.height = Math.round(s.h * dpr);
      s.cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(140, (s.w * s.h) / 9000) * (s.lvl / 100));
      while (s.p.length < n) {
        const z = Math.random();                                    // «глубина»: мелкие — далеко и медленно, крупные — близко
        s.p.push({ x: Math.random() * s.w, y: Math.random() * s.h, r: 0.9 + z * 2.2, vy: 0.45 + z * 1.1, o: 0.35 + z * 0.5, ph: Math.random() * 6.28, sp: 0.01 + Math.random() * 0.02, dr: 0.18 + z * 0.35, wind: 0.05 + Math.random() * 0.12 });
      }
      s.p.length = n;
    },
    snowStop() {
      const s = W.sn; if (!s) return;
      s.run = false; try { cancelAnimationFrame(s.raf); } catch (e) {}
      try { s.cv.remove(); } catch (e) {}
      W.sn = null;
    },

    // ───────── значки, рамки, фоны, эффекты (видны у всех) ─────────
    frameCls(u) { const f = u && u.wf && u.wf.frame; return f && /^fr_/.test(f) && !u.saved && !u.is_system ? " wf-f wf-" + f : ""; },
    badgeId(u) { const b = u && u.wf && u.wf.badge; return b && BD[b] && !u.saved && !u.is_system && !u.deleted ? b : ""; },
    badge(u, cls = "") {
      const id = W.badgeId(u); if (!id) return "";
      const tip = T(id === "bd_fest" ? "Участник Winter Fest 2026" : DN[id]);
      return `<svg class="wf-bd${cls ? " " + cls : ""}" viewBox="0 0 24 24" title="${esc(tip)}" aria-label="${esc(tip)}">${BD[id]}</svg>`;
    },
    // подпись под карточкой данных в профиле — вместо «Аккаунт верифицирован…» (значок Winter Fest заменяет галочку)
    note(u) {
      const id = W.badgeId(u); if (!id) return "";
      const lv = u.wf && u.wf.lvl;
      const t1 = id === "bd_fest" ? "Участник Winter Fest 2026" : DN[id];
      const t2 = id === "bd_fest" ? "Зимнее событие Dicegram" : "Награда события Winter Fest 2026";
      return `<div class="wf-note">${W.badge(u, "md")}<div><b>${esc(T(t1))}</b>${esc(T(t2))}${lv ? " · " + esc(T("уровень {0}", lv)) : ""}</div></div>`;
    },
    bgOf(u) {
      const id = u && u.wf && u.wf.bg, b = id && BGP[id];
      if (!b || u.is_system || u.deleted) return null;
      return { key: id, light: false, style: PBG.style(b.p), pat: b.pat, wf: true };
    },
    fxHTML(u) {
      const id = u && u.wf && u.wf.fx; if (!id || u.is_system || u.deleted) return "";
      const kind = { fx_flakes: "flakes", fx_snow: "snow", fx_glow: "glow", fx_sparkle: "sparkle", fx_aurora: "aurora" }[id]; if (!kind) return "";
      const r = rnd(7 + (id.length * 31)); let items = "";
      if (kind === "snow") for (let i = 0; i < 26; i++) items += `<i style="--x:${(r() * 100).toFixed(0)}%;--s:${(2 + r() * 3).toFixed(1)}px;--o:${(0.4 + r() * 0.5).toFixed(2)};--t:${(5 + r() * 5).toFixed(1)}s;--d:-${(r() * 9).toFixed(1)}s;--w:${(r() * 24 - 12).toFixed(0)}px;--y:${r().toFixed(2)}"></i>`;
      else if (kind === "flakes") for (let i = 0; i < 9; i++) items += `<i style="--x:${(4 + r() * 90).toFixed(0)}%;--y:${(8 + r() * 80).toFixed(0)}%;--s:${(10 + r() * 14).toFixed(0)}px;--t:${(5 + r() * 5).toFixed(1)}s;--d:-${(r() * 6).toFixed(1)}s">${FL(24, "currentColor", 1.5)}</i>`;
      else if (kind === "sparkle") for (let i = 0; i < 14; i++) items += `<i style="--x:${(3 + r() * 92).toFixed(0)}%;--y:${(6 + r() * 86).toFixed(0)}%;--s:${(8 + r() * 12).toFixed(0)}px;--d:-${(r() * 3).toFixed(1)}s"></i>`;
      return `<div class="wf-fx ${kind}" aria-hidden="true">${items}</div>`;
    },

    // ───────── данные ─────────
    async loadBrief(force) {
      if (!W.on) return null;
      if (!force && W.b && Date.now() - W.bAt < 45000) return W.b;
      try {
        const d = await api("/api/winter/brief");
        W.b = d; W.bAt = Date.now();
        try { Settings.render(); } catch (e) {}
      } catch (e) { if (/403|недоступен/.test(String(e && e.message))) { W.on = false; W.apply(); } }
      return W.b;
    },
    async load() {
      const d = await api("/api/winter");
      W.st = d; W.b = d; W.bAt = Date.now();
      return d;
    },
    left(ts) {
      const s = Math.max(0, ts - Math.floor(Date.now() / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
      return d >= 1 ? T("{0} д. {1} ч", d, h) : h >= 1 ? T("{0} ч {1} мин", h, m) : T("{0} мин", Math.max(1, m));
    },
    daysLeft(b) { const s = b && b.season; if (!s) return "—"; if (s.over) return "0"; return s.left >= 1 && s.end - Date.now() / 1000 > 86400 ? String(s.left) : W.left(s.end); },

    // ───────── плашка в «Настройках» ─────────
    snowBits(n = 22, seed = 5) {
      const r = rnd(seed); let o = "";
      for (let i = 0; i < n; i++) o += `<i style="--x:${(r() * 100).toFixed(0)}%;--s:${(2 + r() * 3).toFixed(1)}px;--o:${(0.35 + r() * 0.5).toFixed(2)};--t:${(4 + r() * 5).toFixed(1)}s;--d:-${(r() * 8).toFixed(1)}s;--w:${(r() * 20 - 10).toFixed(0)}px;--y:${r().toFixed(2)}"></i>`;
      return `<div class="wfb-snow" aria-hidden="true">${o}</div>`;
    },
    banner() {
      const b = W.b, me = (b && b.me) || null, over = !!(b && b.season && b.season.over);
      const chip = (e, v, l, cls = "") => `<div class="wf-chip${cls ? " " + cls : ""}"><em>${e}</em><b>${v}</b><small>${esc(T(l))}</small></div>`;
      const rank = me ? (me.rank <= 10 ? "#" + me.rank : "#" + num(me.rank)) : "—";
      return `<div class="wf-ban${over ? " off" : ""}" role="button" tabindex="0" data-a="wfest">${W.snowBits(20, 11)}
        <div class="wf-ban-h"><img class="wf-logo" src="winter_icon_64.png" alt="" width="46" height="46" decoding="async"><div><b>❄️ DICEGRAM WINTER FEST</b><small>${esc(T("Зима начинается здесь! Выполняй задания, собирай снежинки и открывай эксклюзивные награды"))}</small></div></div>
        <div class="wf-ban-st">${chip("❄️", me ? num(me.flakes) : "—", "снежинки")}${chip("⭐", me ? me.lvl : "—", "уровень")}${chip("🎁", b ? b.ready : "—", "наград", b && b.ready ? "rd" : "")}${chip("🏆", rank, me && me.rank <= 10 ? "топ-10" : "место")}${chip("⏳", W.daysLeft(b), "осталось")}</div>
        ${over ? `<div class="wf-over">${esc(T("Событие завершено. Спасибо, что были с нами этой зимой!"))}</div>` : ""}
        <div class="wf-ban-btns"><button class="wf-b" data-a="wf_tasks" type="button"><em>🎯</em>${esc(T("Задания"))}</button><button class="wf-b" data-a="wf_rewards" type="button"><em>🎁</em>${esc(T("Награды"))}</button><button class="wf-b" data-a="wf_rating" type="button"><em>🏆</em>${esc(T("Рейтинг"))}</button><button class="wf-b" data-a="wf_cal" type="button"><em>📅</em>${esc(T("Календарь"))}</button></div></div>`;
    },
    decorRow() { return R.row({ a: "decor", ic: FL(20, "#fff", 1.9), c: "wfi", t: esc(T("Оформление")), s: esc(T("рамки, значки, фоны, эффекты, снег")) }); },
    goMap() {
      return { wfest: () => W.open(), wf_tasks: () => W.open("tasks"), wf_rewards: () => W.open("rewards"), wf_rating: () => W.open("rating"), wf_cal: () => W.open("calendar"), decor: () => W.decor() };
    },

    // подарок Winter Fest (обычный wf_* или коллекционный из зимней коллекции)
    isWf(g) {
      if (!g) return false;
      const k = String(g.key || ""), c = String((g.nft && g.nft.coll) || g.coll || "");
      return /^wf_/.test(k) || (!!c && !!NNAME[c]) || (/^c:/.test(k) && !!NNAME[k.slice(2)]);
    },
    // описание, редкость и отметка WINTER 2026 в окне подарка
    giftExtra(g) {
      if (!W.isWf(g)) return "";
      const k = String(g.key || ""), coll = String((g.nft && g.nft.coll) || g.coll || (/^c:/.test(k) ? k.slice(2) : ""));
      const d = GD[coll ? "c:" + coll : k]; if (!d) return "";
      return `<div class="gd-wf">${FL(13, "currentColor", 2)}WINTER 2026</div><p class="gd-desc">${esc(T(d))}</p>`;
    },

    // ───────── события с сервера ─────────
    onCfg() { try { api("/api/winter/cfg").then((d) => { W.sync(Object.assign({}, App.user, { winter: { on: d.on, snow: d.snow } })); if (App.user) App.user.winter = { on: d.on, snow: d.snow }; W.refreshUI(); }).catch(() => {}); } catch (e) {} },
    onWS(d) {
      if (d.type === "winter") return W.onCfg();
      if (!W.on) return;
      W.bAt = 0;
      if (d.ev === "level") { W.pop("⭐ " + T("Уровень {0}!", d.lvl)); }
      if (d.ev === "invite") toast(T("Друг засчитан: снежинки начислены"));
      if (d.ev === "grant") toast(T("Администрация выдала вам награду Winter Fest"));
      W.loadBrief(true);
      if (W.pg && W.pg.alive) W.reload(W.pg);
    },
    pop(html) {
      const el = document.createElement("div"); el.className = "wf-pop"; el.innerHTML = html;
      document.body.appendChild(el); setTimeout(() => el.remove(), 1700);
    },
    // обновить ответ сервера и экраны
    take(d) {
      if (d && d.ok && d.me) { W.st = d; W.b = d; W.bAt = Date.now(); }
      if (d && d.user) { App.user = Object.assign({}, App.user, d.user); }
      try { Settings.render(); } catch (e) {}
    },

    // ───────── страница Winter Fest ─────────
    open(tab) {
      if (!W.on) return toast(T("Winter Fest пока недоступен"));
      const pg = Pg.open({ title: "Winter Fest", cls: "wf-pg", data: { tab: tab || "tasks" }, build: (p) => W.draw(p) });
      W.pg = pg;
      pg.on = {
        tab: (el) => { pg.data.tab = el.dataset.v; pg.refresh(); pg.body.scrollTop = 0; },
        claim: (el) => W.claim(pg, el.dataset.v),
        lvl: (el) => W.claimLvl(pg, +el.dataset.v),
        ci: () => W.checkin(pg),
        gift: (el) => W.giftSheet(pg, el.dataset.v),
        prof: (el) => { const r = ((W.st && W.st.rating) || []).find((x) => x.user.id === +el.dataset.v); if (r) UserProfile.open(r.user); },
        copy: () => { const c = W.st && W.st.invite && W.st.invite.code; if (c) { try { navigator.clipboard.writeText(c); } catch (e) {} toast(T("Код скопирован")); } },
        share: () => W.shareCode(),
        join: () => W.join(pg),
        decor: () => W.decor(),
      };
      W.reload(pg);
      return pg;
    },
    async reload(pg) {
      try { await W.load(); } catch (e) { pg.data.err = e.message || String(e); }
      if (pg.alive) pg.refresh();
    },
    hero(st) {
      const m = st.me, nx = m.next_xp, pct = nx ? Math.max(0, Math.min(100, ((m.xp - m.lvl_xp) / (nx - m.lvl_xp)) * 100)) : 100;
      const left = st.season.over ? T("Событие завершено") : T("Осталось: {0}", W.left(st.season.end));
      return `<div class="wf-hero">${W.snowBits(26, 3)}
        <div class="wf-hero-top"><div class="wf-ring" style="--p:${pct.toFixed(0)}"><b>${m.lvl}</b><small>${esc(T("уровень"))}</small></div>
          <div class="wf-bal"><small>${esc(T("Ваши снежинки"))}</small><b>${FL(28, "#fff", 1.7)}${num(m.flakes)}</b><span>${esc(m.earned_today != null ? T("Сегодня заработано: {0} из {1}", num(m.earned_today), num(m.day_cap)) : "")}</span></div></div>
        <div class="wf-xp"><div class="wf-xp-l"><span>${esc(nx ? T("Опыт: {0} / {1}", num(m.xp), num(nx)) : T("Максимальный уровень"))}</span><span>${nx ? esc(T("до {0} ур.", m.lvl + 1)) : ""}</span></div><div class="wf-bar"><i style="--p:${pct}%"></i></div></div>
        <div class="wf-meta"><span>🏆 ${esc(T("Место: {0}", "#" + num(m.rank)))}</span><span>🔥 ${esc(T("Серия: {0}", m.streak || 0))}</span><span>⏳ ${esc(left)}</span></div></div>`;
    },
    draw(pg) {
      const st = W.st;
      if (!st) { pg.set(pg.data.err ? `<div class="wf-off"><h3>${esc(T("Не удалось загрузить"))}</h3><p>${esc(pg.data.err)}</p></div>` : `<div class="gs-wait"><span class="spin"></span></div>`); return; }
      const tab = pg.data.tab, tabs = [["tasks", "Задания"], ["rewards", "Награды"], ["gifts", "Подарки"], ["rating", "Рейтинг"], ["calendar", "Календарь"]];
      const rdy = (st.levels || []).filter((l) => l.st === "ready" && (l.flakes || l.items.length || l.gift || l.nft)).length;
      const tdy = ["day", "week", "season"].reduce((a, k) => a + (st.tasks[k] || []).filter((t) => t.done && !t.claimed).length, 0);
      const dot = { tasks: tdy, rewards: rdy, calendar: st.calendar && !st.calendar.claimed && !st.season.over ? 1 : 0 };
      const head = `${W.hero(st)}<div class="wf-tabs">${tabs.map(([k, l]) => `<button data-a="tab" data-v="${k}" class="${tab === k ? "on" : ""}">${esc(T(l))}${dot[k] ? `<i>${dot[k]}</i>` : ""}</button>`).join("")}</div>`;
      const body = { tasks: W.vTasks, rewards: W.vRewards, gifts: W.vGifts, rating: W.vRating, calendar: W.vCal }[tab](st);
      pg.set(head + body + '<div style="height:28px"></div>');
    },
    taskRow(t, over) {
      const pr = Math.round((t.n / t.target) * 100);
      const btn = t.claimed ? `<span class="wf-claim done">${esc(T("Получено"))} ✓</span>`
        : t.done && !over ? `<button class="wf-claim go" data-a="claim" data-v="${t.id}">+${t.flakes} ❄</button>` : `<span class="wf-claim dis">+${t.flakes} ❄</span>`;
      return `<div class="wf-task${t.done ? " ok" : ""}"><div class="ti">${t.claimed || t.done ? "✅" : TASK_I[t.id] || "❄️"}</div>
        <div class="tx"><b>${esc(T(t.title))}</b><small>${esc(T(t.desc))}</small><div class="wf-bar"><i style="--p:${pr}%"></i></div><div class="pr">${t.n} / ${t.target}</div></div>${btn}</div>`;
    },
    vTasks(st) {
      const over = st.season.over, rs = st.resets || {};
      const sec = (k, title, until) => `<div class="wf-sec"><span>${esc(T(title))}</span>${until ? `<small>${esc(T("обновится через {0}", W.left(until)))}</small>` : ""}</div><div class="card2">${(st.tasks[k] || []).map((t) => W.taskRow(t, over)).join("")}</div>`;
      return sec("day", "Сегодня", rs.day) + sec("week", "На этой неделе", rs.week) + sec("season", "За весь сезон", 0) + W.inviteCard(st);
    },
    inviteCard(st) {
      const iv = st.invite; if (!iv) return "";
      const join = iv.can_enter ? `<div class="gap-s"></div>${R.btn(esc(T("Ввести код друга")), "join", "wide")}<p>${esc(T("Вас позвал друг? Введите его код в первые 14 дней после регистрации — вы получите {0} ❄.", iv.new_reward))}</p>` : iv.used ? `<p>${esc(iv.used_state === 1 ? T("Приглашение засчитано") : T("Приглашение принято. Оно засчитается, когда вы начнёте общаться в Dicegram."))}</p>` : "";
      return `<div class="wf-sec"><span>${esc(T("Пригласить друга"))}</span><small>+${iv.reward} ❄</small></div><div class="card2 wf-inv">
        <p>${esc(T("Дайте другу свой код. Когда он зарегистрируется, введёт код и начнёт общаться, вы получите {0} ❄ (не больше {1} приглашений за сезон). Фальшивые аккаунты не засчитываются.", iv.reward, iv.cap))}</p>
        <div class="code"><span>${esc(iv.code)}</span><span><button data-a="copy" type="button">${esc(T("Копировать"))}</button> <button data-a="share" type="button">${esc(T("Поделиться"))}</button></span></div>
        <div class="st"><span><b>${iv.paid}</b>${esc(T("засчитано"))}</span><span><b>${iv.pending}</b>${esc(T("в ожидании"))}</span><span><b>${iv.cap}</b>${esc(T("максимум"))}</span></div>${join}</div>`;
    },
    rwItems(l) {
      const o = [];
      if (l.flakes) o.push(`<span>❄️ ${l.flakes}</span>`);
      (l.items || []).forEach((i) => o.push(`<span>${{ frame: "🖼️", badge: "🏅", bg: "🌌", fx: "✨" }[i.kind] || "🎁"} ${esc(T(i.name))}</span>`));
      if (l.gift) o.push(`<span>🎁 ${esc(T(GNAME[l.gift] || "Подарок"))}</span>`);
      if (l.nft) o.push(`<span class="nft">💎 NFT: ${esc(T(NNAME[l.nft] || "Коллекционный подарок"))}</span>`);
      return o.join("") || `<span>—</span>`;
    },
    vRewards(st) {
      const lvl = st.me.lvl, over = st.season.over;
      return `<div class="wf-sec"><span>${esc(T("Награды за уровни"))}</span><small>${esc(T("20 уровней"))}</small></div><div class="card2">${st.levels.map((l) => {
        const has = l.flakes || l.items.length || l.gift || l.nft;
        const btn = !has ? "" : l.st === "claimed" ? `<span class="wf-claim done">✓</span>` : l.st === "ready" ? `<button class="wf-claim go" data-a="lvl" data-v="${l.lvl}">${esc(T("Забрать"))}</button>` : `<span class="wf-claim dis">🔒</span>`;
        return `<div class="wf-lv ${l.st}${l.lvl === lvl ? " cur" : ""}"><div class="n">${l.lvl}</div><div class="tx"><b>${esc(T("Уровень {0}", l.lvl))}</b><small>${esc(T("{0} опыта", num(l.xp)))}${l.lvl === lvl ? " · " + esc(T("вы здесь")) : ""}</small><div class="wf-rw">${W.rwItems(l)}</div></div>${over && l.st === "ready" ? "" : btn}</div>`;
      }).join("")}</div>`;
    },
    giftArt(key, coll, s) {
      if (coll) { const sp = NFT_SPEC[coll] || NFT_SPEC.scarf; return GiftArt.html({ key: "c:" + coll, coll, model: "classic", backdrop: { c1: sp[0], c2: sp[1] }, pattern: { k: sp[2] }, num: 0 }, { s }); }
      return GiftArt.html({ key }, { s });
    },
    vGifts(st) {
      const lv = st.me.lvl;
      const tile = (g, nft) => {
        const key = nft ? "c:" + g.coll : g.key, lock = g.locked;
        return `<button class="wf-gt" data-a="gift" data-v="${key}">${W.giftArt(g.key, nft ? g.coll : "", 132)}<b>${esc(T(g.name))}</b>
          <span class="chips"><span class="rr2 ${nft ? "nft" : "reg"}">${esc(nft ? T("NFT") : T("Обычный"))}</span><span class="rr2 wm">WINTER 2026</span></span>
          <span class="pc${lock ? " lk" : ""}">${lock ? "🔒 " + esc(T("Ур. {0}", g.lvl)) : FL(15, "#fff", 2) + " " + num(g.price)}</span>${nft ? `<small>${esc(T("Осталось {0} из {1}", num(g.left), num(g.supply)))}</small>` : ""}</button>`;
      };
      return `<div class="wf-sec"><span>${esc(T("Обычные подарки"))}</span><small>${esc(T("за снежинки"))}</small></div><div class="wf-gg">${st.shop.gifts.map((g) => tile(g, false)).join("")}</div>
        <div class="wf-sec"><span>${esc(T("Коллекционные NFT"))}</span><small>${esc(T("ограниченный тираж"))}</small></div><div class="wf-gg">${st.shop.nfts.map((g) => tile(g, true)).join("")}</div>
        <p class="ed-hint" style="margin:12px 24px">${esc(T("Подарки Winter Fest покупаются только за снежинки: звёзды не подходят. Легендарная корона — одна на весь мир."))}</p>`;
    },
    vRating(st) {
      const me = st.me, mine = st.rating.some((r) => r.user.id === (App.user && App.user.id));
      return `<div class="wf-sec"><span>${esc(T("Топ-10 фестиваля"))}</span><small>${esc(T("по опыту"))}</small></div>
        ${st.rating.length ? `<div class="card2">${st.rating.map((r) => `<button class="wf-rt p${r.rank <= 3 ? r.rank : 0}${App.user && r.user.id === App.user.id ? " me" : ""}" data-a="prof" data-v="${r.user.id}" style="width:100%;text-align:left"><span class="no">${["🥇", "🥈", "🥉"][r.rank - 1] || r.rank}</span>${avatar(r.user, "sm")}<span class="tx"><b>${nameHTML(r.user)}</b><small>${esc(T("{0} опыта", num(r.xp)))}</small></span><span class="lv">${esc(T("Ур. {0}", r.lvl))}</span></button>`).join("")}</div>` : `<div class="wf-empty">${esc(T("Пока никто не набрал опыт. Станьте первым!"))}</div>`}
        ${mine ? "" : `<div class="wf-you">${esc(T("Ваше место: {0} · {1} опыта", "#" + num(me.rank), num(me.xp)))}</div>`}`;
    },
    vCal(st) {
      const c = st.calendar, wd = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
      const today = c.days.find((d) => d.st === "today");
      const cells = [];
      for (let i = 0; i < c.first_wd; i++) cells.push('<div class="wf-day blank"></div>');
      c.days.forEach((d) => cells.push(`<div class="wf-day ${d.st}"><span>${d.d}</span><small>${d.st === "done" ? "✓" : d.st === "miss" ? "" : "+" + d.f}</small></div>`));
      const can = !c.claimed && !st.season.over;
      return `<div class="card2 wf-calw"><div class="wf-cal-h"><b>${esc(T(c.title.split(" ")[0]) + " " + c.title.split(" ")[1])}</b><span>🔥 ${esc(T("Серия: {0}", c.streak))} · ${esc(T("рекорд {0}", c.best))}</span></div>
        <div class="wf-cal">${wd.map((x) => `<div class="wd">${esc(T(x))}</div>`).join("")}${cells.join("")}</div>
        <button class="wf-ci${can ? "" : " dis"}" data-a="ci" ${can ? "" : "disabled"}>${st.season.over ? esc(T("Событие завершено")) : c.claimed ? esc(T("Сегодня получено · завтра +{0} ❄", c.next)) : esc(T("Забрать награду дня +{0} ❄", today ? today.f : c.next))}</button></div>
        <p class="ed-hint" style="margin:6px 24px">${esc(T("Заходите каждый день: чем длиннее серия, тем больше награда. Пропуск дня обнуляет серию."))}</p>`;
    },

    // ───────── действия ─────────
    async act(pg, path, body, ok) {
      if (pg.busy) return null; pg.busy = true;
      try {
        const d = await api(path, { method: "POST", body: body || {} });
        W.take(d); if (ok) ok(d);
        if (pg.alive) pg.refresh();
        return d;
      } catch (e) { toast(e.message); return null; } finally { pg.busy = false; }
    },
    claim(pg, id) {
      haptic();
      return W.act(pg, "/api/winter/claim", { task: id }, (d) => W.pop(`${FL(26, "#fff", 2)} +${d.gained}`));
    },
    claimLvl(pg, lv) {
      haptic("medium");
      return W.act(pg, "/api/winter/level/claim", { lvl: lv }, (d) => {
        W.pop(d.gained ? `${FL(26, "#fff", 2)} +${d.gained}` : "🎁 " + T("Награда получена"));
        if ((d.gifts || []).length) toast(T("В коллекцию добавлено: {0}", d.gifts.join(", ")));
        if ((d.items || []).length) { toast(T("Новое оформление: {0}", d.items.map((x) => T(DN[x] || x)).join(", "))); }
        try { Gifts.changed(App.user.id); } catch (e) {}
      });
    },
    checkin(pg) {
      haptic("medium");
      return W.act(pg, "/api/winter/checkin", {}, (d) => W.pop(`${FL(26, "#fff", 2)} +${d.gained} · 🔥${d.streak}`));
    },
    async join(pg) {
      const v = await UI.prompt({ title: T("Код друга"), placeholder: "XXXXXXXX", ok: T("Принять"), type: "text" });
      if (!v) return;
      W.act(pg, "/api/winter/invite/accept", { code: String(v).trim() }, () => toast(T("Код принят. Вы оба получите снежинки, когда вы начнёте общаться")));
    },
    shareCode() {
      const c = W.st && W.st.invite && W.st.invite.code; if (!c) return;
      const text = T("Заходи в Dicegram и получи подарок на Winter Fest! Мой код друга: {0}", c);
      try { if (navigator.share) return navigator.share({ text }).catch(() => {}); } catch (e) {}
      try { navigator.clipboard.writeText(text); } catch (e) {}
      toast(T("Приглашение скопировано"));
    },
    // окно подарка: описание, цена, «купить себе» / «подарить другу»
    giftSheet(pg, key) {
      const st = W.st, nft = key.startsWith("c:"), coll = nft ? key.slice(2) : "";
      const g = nft ? st.shop.nfts.find((x) => x.coll === coll) : st.shop.gifts.find((x) => x.key === key);
      if (!g) return;
      const lock = g.locked, bal = st.me.flakes, can = !lock && bal >= g.price && (!nft || g.left > 0);
      const el = document.createElement("div"); el.className = "sheet2";
      el.innerHTML = `<div class="s2-card" role="dialog"><div style="display:grid;place-items:center;margin:2px 0 6px">${W.giftArt(g.key, coll, 150)}</div>
        <h3>${esc(T(g.name))}</h3><div class="gd-wf">${FL(13, "currentColor", 2)}WINTER 2026</div>
        <span class="gd-badge">${nft ? "💎 " + esc(T("NFT · осталось {0} из {1}", num(g.left), num(g.supply))) : esc(T("Обычный подарок"))}</span>
        <p>${esc(T(GD[key] || ""))}</p>
        <div class="s2-btns">
          ${lock ? `<button disabled>🔒 ${esc(T("Откроется на {0} уровне", g.lvl))}</button>` : `<button class="accent" data-i="me" ${can ? "" : "disabled"}>${esc(T("Купить себе за {0} ❄", num(g.price)))}</button><button data-i="to" ${can ? "" : "disabled"}>${esc(T("Подарить другу за {0} ❄", num(g.price)))}</button>`}
          ${!lock && bal < g.price ? `<small style="display:block;color:var(--dim);margin:2px 0 6px">${esc(T("Не хватает снежинок: нужно ещё {0}", num(g.price - bal)))}</small>` : ""}
          <button class="s2-cancel" data-i="x">${esc(T("Закрыть"))}</button></div></div>`;
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add("show"));
      const done = () => { el.classList.remove("show"); setTimeout(() => el.remove(), 200); };
      el.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-i]");
        if (!b) { if (e.target === el) done(); return; }
        if (b.disabled) return;
        const i = b.dataset.i; done();
        if (i === "me") W.buyGift(pg, key, 0);
        else if (i === "to") W.pickFriend((id) => W.buyGift(pg, key, id));
      });
    },
    pickFriend(cb) {
      const cand = Chats.list.map((c) => c.peer).filter((p) => p && !p.saved && !p.is_system && !p.bot && p.gk !== "group" && p.gk !== "channel" && !p.deleted);
      if (!cand.length) return toast(T("Подарки можно отправлять тем, с кем вы переписываетесь."));
      Picker.open({ title: T("Кому подарить?"), people: cand, multi: false, onDone: ([id]) => { if (id) cb(id); } });
    },
    buyGift(pg, key, to) {
      haptic("medium");
      return W.act(pg, "/api/winter/gift/buy", { key, to: to || undefined }, (d) => {
        W.pop("🎁 " + T(to ? "Подарок отправлен" : "Подарок в вашей коллекции"));
        try { Gifts.changed(App.user.id); } catch (e) {}
        try { if (d.gift && !to) Gifts.detail(d.gift); } catch (e) {}
      });
    },

    // ───────── раздел «Оформление» ─────────
    decor(kind) {
      if (!W.on) return toast(T("Winter Fest пока недоступен"));
      const pg = Pg.open({ title: T("Оформление"), cls: "wf-pg", data: { kind: kind || "frame" }, build: (p) => W.drawDecor(p) });
      W.dpg = pg;
      pg.on = {
        kind: (el) => { pg.data.kind = el.dataset.v; pg.refresh(); },
        item: (el) => W.item(pg, el.dataset.v),
        look: (on) => { Prefs.set("wf_look", !!on); W.apply(); W.refreshUI(); },
        snowon: (on) => { Prefs.set("wf_snow_on", !!on); W.snowStart(); pg.refresh(); },
        snow: (v) => { Prefs.set("wf_snow", +v); const n = pg.$("#wf-sn"); if (n) n.textContent = v + "%"; if (W.sn && W.sn.run) { W.sn.lvl = +v; W.snowFit(); } else W.snowStart(); },
        snowdef: () => { Prefs.del("wf_snow"); W.snowStart(); pg.refresh(); },
        open: () => W.open(),
      };
      (async () => { try { await W.load(); } catch (e) { pg.data.err = e.message; } if (pg.alive) pg.refresh(); })();
      return pg;
    },
    preview(st, kind, id) {
      const eq = Object.assign({}, st.on || {});
      if (kind) { if (id) eq[kind] = id; else delete eq[kind]; }
      return Object.assign({}, App.user, { wf: eq });
    },
    drawDecor(pg) {
      const st = W.st, kind = pg.data.kind;
      const lvl = W.snowLevel(), blocked = W.snowBlocked();
      const settings = `<div class="card2 wf-snowset">${R.row({ a: "look", ic: SI.moon, c: "b", t: esc(T("Зимняя тема")), s: esc(T("синие оттенки, стеклянные элементы, анимации")), sw: 1, on: Prefs.get("wf_look", true) !== false })}
        ${R.row({ a: "snowon", ic: FL(20, "#fff", 1.9), c: "wfi", t: esc(T("Снегопад")), s: esc(blocked ? T("Выключен в режиме энергосбережения") : T("Падающий снег на экране")), sw: 1, on: Prefs.get("wf_snow_on", true) !== false })}
        <div class="irow" style="display:block"><div style="display:flex;justify-content:space-between;font-weight:600"><span>${esc(T("Сила снега"))}</span><span class="v" id="wf-sn">${lvl}%</span></div>
          ${R.range({ s: "snow", val: lvl, min: 0, max: 100, label: T("Сила снега") })}
          <small style="display:block;color:var(--dim);margin-top:6px">${esc(T("0 — снега нет. Чем меньше, тем меньше нагрузка на телефон."))}${Prefs.get("wf_snow", null) !== null ? ` <a data-a="snowdef" style="color:var(--accent)">${esc(T("Вернуть как у всех"))}</a>` : ""}</small></div></div>`;
      if (!st) { pg.set(settings + (pg.data.err ? `<div class="wf-empty">${esc(pg.data.err)}</div>` : `<div class="gs-wait"><span class="spin"></span></div>`)); return; }
      const items = st.decor.filter((d) => d.kind === kind);
      const eqId = (st.on || {})[kind] || "";
      const tile = (d) => {
        const pu = W.preview(st, kind, d.id);
        const pv = kind === "frame" ? `<div class="pv">${avatar(pu, "")}</div>`
          : kind === "badge" ? `<div class="pv">${W.badge(pu, "")}</div>`
          : kind === "bg" ? `<div class="pv bg"><div class="pf-hero prem pat-${BGP[d.id].pat}" style="${PBG.style(BGP[d.id].p)};position:absolute;inset:0;border-radius:12px;margin:0;padding:0;min-height:0">${PBG.orbs()}</div></div>`
          : `<div class="pv fx">${W.fxHTML(pu)}</div>`;
        const state = d.on ? `<small class="own">${esc(T("Надето"))}</small>` : d.owned ? `<small class="own">${esc(T("Есть"))}</small>` : d.price ? `<small>${FL(11, "currentColor", 2.2)} ${num(d.price)}</small>` : `<small class="lk">🔒 ${esc(T("Ур. {0}", d.lvl))}</small>`;
        return `<button class="wf-it${d.on ? " on" : ""}${!d.owned ? " lockd" : ""}" data-a="item" data-v="${d.id}">${pv}<b>${esc(T(d.name))}</b>${state}<i class="ck">${CHK}</i></button>`;
      };
      const me = W.preview(st, "", "");
      const prev = (() => {
        const ph = typeof premHero === "function" ? premHero(me) : { cls: "", style: "", pat: "" };
        return `<div class="wf-prev"><div class="pf-hero uhero${ph.cls}"${ph.style}>${ph.pat}${avatar(me, "xl")}<h3>${nameHTML(me)}</h3><small>${esc(T("так вас видят другие"))}</small></div></div>`;
      })();
      pg.set(`${prev}<div class="wf-tabs" style="position:static">${KINDS.map(([k, l]) => `<button data-a="kind" data-v="${k}" class="${kind === k ? "on" : ""}">${esc(T(l))}</button>`).join("")}</div>
        <div class="wf-sec"><span>${esc(T(KINDS.find((x) => x[0] === kind)[1]))}</span><small>${eqId ? esc(T("нажмите на надетое, чтобы снять")) : esc(T("нажмите, чтобы надеть"))}</small></div>
        <div class="wf-dg">${items.map(tile).join("")}</div>
        <div class="wf-sec"><span>${esc(T("Снег и тема"))}</span></div>${settings}
        <p class="ed-hint" style="margin:10px 24px">${esc(T("Часть предметов покупается за снежинки, часть выдаётся за уровни Winter Fest."))}</p><div style="height:24px"></div>`);
    },
    async item(pg, id) {
      const st = W.st; if (!st) return;
      const d = st.decor.find((x) => x.id === id); if (!d) return;
      haptic();
      if (!d.owned) {
        if (!d.price) return toast(T("Откроется на {0} уровне Winter Fest", d.lvl));
        if (st.me.flakes < d.price) return toast(T("Не хватает снежинок: нужно {0} ❄", d.price));
        const v = await UI.sheet({ title: T(d.name), icon: FL(30, "currentColor", 1.7), text: T("Купить за {0} снежинок?", num(d.price)), actions: [{ label: T("Купить за {0} ❄", num(d.price)), value: "go", accent: true }], cancel: T("Отмена") });
        if (v !== "go") return;
        const r = await W.act(pg, "/api/winter/decor/buy", { id });
        if (!r) return;
        toast(T("Предмет куплен"));
        return;
      }
      const r = await W.act(pg, "/api/winter/equip", { kind: d.kind, id: d.on ? "" : id });
      if (r) { toast(d.on ? T("Снято") : T("Надето")); W.refreshUI(); try { Chat.updateHeader(); } catch (e) {} }
    },

    init() {
      if (W.inited) return; W.inited = true;
      // фоны профиля Winter Fest находятся в общей таблице палитр
      try { if (typeof PBG !== "undefined") PBG.extra = Object.assign(PBG.extra || {}, BGP); } catch (e) {}
      // узор обоев чата в зимней теме — снежинки вместо значков
      try {
        const orig = Wall.apply.bind(Wall);
        Wall.apply = function () {
          orig();
          const k = Wall.cur();
          if (/^wf_/.test(k) && Prefs.get("wppat", true)) {
            const dark = document.documentElement.dataset.theme !== "light";
            const c = dark ? "#fff" : "#2B6CB0";
            const s = `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200' fill='none' stroke='${c}' stroke-width='2' stroke-linecap='round'><g transform='translate(34 34)'><path d='M0-14V14M-12-7 12 7M-12 7 12-7'/></g><g transform='translate(130 22) scale(.7)'><path d='M0-14V14M-12-7 12 7M-12 7 12-7'/></g><g transform='translate(168 98)'><path d='M0-10V10M-8.600-5 8.600 5M-8.600 5 8.600-5'/></g><g transform='translate(70 110) scale(1.15)'><path d='M0-14V14M-12-7 12 7M-12 7 12-7'/></g><g transform='translate(24 170) scale(.6)'><path d='M0-14V14M-12-7 12 7M-12 7 12-7'/></g><g transform='translate(120 168)'><path d='M0-12V12M-10.400-6 10.400 6M-10.400 6 10.400-6'/></g><circle cx='100' cy='60' r='2' fill='${c}'/><circle cx='186' cy='160' r='2' fill='${c}'/><circle cx='48' cy='84' r='1.600' fill='${c}'/></svg>`;
            document.documentElement.style.setProperty("--wp-pat", "url(\"data:image/svg+xml," + encodeURIComponent(s) + "\")");
          }
        };
      } catch (e) {}
    },
  };
  return W;
})();
try { Winter.init(); } catch (e) {}
