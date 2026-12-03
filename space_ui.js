// space_ui.js — DICEGRAM SPACE 2.0: шапка комнаты и меню ⋮, компактный плеер, участники с мини-профилем и ролями,
// нижняя панель с голосом, компактный чат (ответы, реакции, фото, стикеры, закреп, упоминания), рейтинги, достижения, история.
// Подключается после space_more.js и переопределяет отрисовку SpaceRoom / SpaceMore (логика плеера, голоса и сервера — прежняя).
Object.assign(SPI, {
  userPlus: SPI.svg('<circle cx="9" cy="8" r="3.6"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>'),
  flag: SPI.svg('<path d="M5 21V4"/><path d="M5 4h11l-1.8 4 1.8 4H5"/>'),
  info: SPI.svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01"/>'),
  pin: SPI.svg('<path d="M9 4h6l-1 6 3 3v1.5H7V13l3-3z"/><path d="M12 14.5V21"/>'),
  reply: SPI.svg('<path d="M9 7 4 12l5 5"/><path d="M4 12h9a7 7 0 0 1 7 7"/>'),
  clip: SPI.svg('<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7L13.5 4a3.4 3.4 0 0 1 4.8 4.8L10 17a1.8 1.8 0 0 1-2.6-2.6l7.4-7.4"/>'),
  history: SPI.svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7.5V12l3 2"/>'),
  copy: SPI.svg('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  share: SPI.svg('<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3"/>'),
  image: SPI.svg('<rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>'),
  swap: SPI.svg('<path d="M7 7h12l-3-3M17 17H5l3 3"/>'),
  medal: SPI.svg('<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-2 7 5.5-3 5.5 3-2-7"/>'),
  user: SPI.svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>'),
  fx: SPI.svg('<path d="M3 12h2.5l2-6 3 12 3-9 2 5 1.5-2H21"/>'),
  stk: SPI.svg('<path d="M20.5 12.5V7A3.5 3.5 0 0 0 17 3.5H7A3.5 3.5 0 0 0 3.5 7v10A3.5 3.5 0 0 0 7 20.5h5.5z"/><path d="M20.5 12.5a8 8 0 0 1-8 8v-4a4 4 0 0 1 4-4zM8.6 9.4h.01M14.4 9.4h.01"/>'),
});
const SP_ROLE_EMO = { owner: "👑", admin: "💎", mod: "🛡️", member: "👤" };
const SP_STK = ["😀", "😂", "🥹", "😍", "🤩", "😎", "🥳", "😭", "😡", "🤯", "😴", "🤔", "👍", "👎", "👏", "🙌", "🙏", "💪", "🔥", "❤️", "💔", "💯", "🎉", "🎶", "🎤", "🎧", "⭐", "🌈", "🍕", "🍔", "🍻", "☕", "🐱", "🐶", "🦄", "👀", "💀", "👻", "🤝", "✌️"];
const SP_RX = ["❤️", "🔥", "😂", "👏", "🎉", "😮", "👍", "😍"];
const SP_REPORT = [["spam", "Спам"], ["scam", "Мошенничество"], ["abuse", "Оскорбления"], ["violence", "Насилие"], ["porn", "Неприемлемый контент"], ["child", "Нарушение прав детей"], ["illegal", "Незаконные товары"], ["other", "Другое"]];
const spRoleChip = (r) => `<span class="sp2-role r-${r || "member"}">${SP_ROLE_EMO[r] || SP_ROLE_EMO.member} ${esc(T(SP_ROLE[r] || SP_ROLE.member))}</span>`;
const spPlural = (n, a, b, c) => { n = Math.abs(n) % 100; const m = n % 10; return n > 10 && n < 20 ? c : m > 1 && m < 5 ? b : m === 1 ? a : c; };

const SpaceUI = {
  // ───────────── окна и страницы ─────────────
  layer(html, cls) {
    const el = document.createElement("div");
    el.className = "sheet2 sp-sheet " + (cls || "");
    el.innerHTML = html;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    const close = () => { el.classList.remove("show"); setTimeout(() => el.remove(), 220); };
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-x]")) close(); });
    return { el, close };
  },
  // страница поверх комнаты (как «Участники»): заголовок + прокручиваемое тело
  page(id, title, body, right) {
    if ($(id)) return null;
    const el = document.createElement("section");
    el.id = id; el.className = "page tgp sp-page sp-pg2"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<header class="tg-head"><button class="icon-btn" data-back aria-label="${esc(T("Назад"))}">${SPI.back}</button><div class="tg-title">${esc(title)}</div>${right || ""}</header><div class="nm-body sp2-body">${body}</div>`;
    document.body.appendChild(el); void el.offsetWidth;
    Nav.open(id, () => setTimeout(() => el.remove(), 320));
    el.addEventListener("click", (e) => { if (e.target.closest("[data-back]")) Nav.back(); });
    return el;
  },
  row(ic, label, sub, attrs, cls) { return `<button class="sp2-r${cls ? " " + cls : ""}" ${attrs || ""} type="button"><i>${ic}</i><span><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button>`; },
  async confirm(title, text, label, danger) {
    return !!(await UI.sheet({ title, text, actions: [{ label, value: 1, danger: !!danger, accent: !danger }], cancel: T("Отмена") }));
  },

  // ───────────── меню ⋮ ─────────────
  menu() {
    const R = SpaceRoom.R; if (!R) return;
    const owner = R.role === "owner", edit = SpaceRoom.can("edit");
    const manage = SpaceRoom.can("roles") || SpaceRoom.can("kick") || SpaceRoom.can("mute");
    const r = SpaceUI.row, I = SPI;
    const rows = [r(I.info, T("Информация о комнате"), "", 'data-k="info"')];
    if (edit) rows.push(r(I.edit, T("Изменить название"), R.info.title, 'data-k="title"'), r(I.image, T("Изменить аватар"), "", 'data-k="photo"'), r(I.lock, T("Настройки приватности"), T(R.info.kind === "public" ? "Публичное пространство" : "Приватное пространство"), 'data-k="priv"'));
    rows.push(r(I.users, T(manage ? "Управление участниками" : "Участники"), T("{0} участн.", R.info.n), 'data-k="mem"'));
    if (SpaceRoom.can("invite") || R.info.plink) rows.push(r(I.link, T("Пригласительная ссылка"), "", 'data-k="link"'));
    if (SpaceRoom.can("tracks")) rows.push(r(I.music, T("Добавить музыку или видео"), "", 'data-k="add"'));
    rows.push(r(I.medal, T("Мои достижения"), "", 'data-k="ach"'));
    if (!owner) rows.push(r(I.flag, T("Пожаловаться на комнату"), "", 'data-k="report"', "warn"));
    rows.push(owner ? r(I.trash, T("Удалить комнату"), "", 'data-k="del"', "danger") : r(I.leave, T("Покинуть комнату"), "", 'data-k="leave"', "danger"));
    const L = SpaceUI.layer(`<div class="s2-card sp2-menu" role="dialog"><div class="sp2-grip"></div>
      <div class="sp2-mh"><span>${spAvatar(R.info, "sm")}</span><div><b>${esc(R.info.title)}</b><small>${spRoleChip(R.role)}</small></div></div>
      <div class="sp2-rows">${rows.join("")}</div><button class="s2-cancel" data-x>${esc(T("Закрыть"))}</button></div>`);
    L.el.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-k]"); if (!b) return;
      L.close(); haptic();
      const k = b.dataset.k;
      await new Promise((res) => setTimeout(res, 120));
      if (SpaceRoom.R !== R) return;
      if (k === "info") return SpaceExtra.info();
      if (k === "priv") return SpaceExtra.info("priv");
      if (k === "mem") return SpaceExtra.members();
      if (k === "add") return SpaceExtra.addTrack();
      if (k === "ach") return SpaceUI.achievements(App.user.id);
      if (k === "title") return SpaceUI.editTitle();
      if (k === "photo") return SpaceUI.editPhoto();
      if (k === "link") return SpaceUI.link();
      if (k === "report") return SpaceUI.report();
      if (k === "leave") return SpaceExtra.leaveSpace();
      if (k === "del") return SpaceUI.del();
    });
  },
  async editTitle() {
    const R = SpaceRoom.R; if (!R) return;
    const v = await UI.prompt({ title: T("Название комнаты"), value: R.info.title, placeholder: T("Название пространства"), ok: T("Сохранить") });
    if (v == null) return;
    const t = String(v).trim(); if (!t || t === R.info.title) return;
    try { const d = await api("/api/spaces/" + R.id + "/update", { method: "POST", body: { title: t } }); R.info = Object.assign(R.info, d.space); Space.upsert(R.info); SpaceRoom.paintHead(); toast(T("Сохранено")); } catch (e) { toast(e.message); }
  },
  async editPhoto() {
    const R = SpaceRoom.R; if (!R) return;
    const data = await CreateChat.pickPhoto(T("Аватар пространства")); if (!data) return;
    try { const d = await api("/api/spaces/" + R.id + "/update", { method: "POST", body: { photo: data } }); R.info = Object.assign(R.info, d.space); Space.upsert(R.info); SpaceRoom.paintHead(); toast(T("Сохранено")); } catch (e) { toast(e.message); }
  },
  async del() {
    const R = SpaceRoom.R; if (!R) return;
    if (!(await SpaceUI.confirm(T("Удалить «{0}»?", R.info.title), T("Пространство, его чат и очередь будут удалены у всех. Это нельзя отменить."), T("Удалить навсегда"), true))) return;
    try { await api("/api/spaces/" + R.id + "/delete", { method: "POST", body: {} }); Space.remove(R.id); SpaceRoom.closeFor(T("Пространство удалено")); } catch (e) { toast(e.message); }
  },
  link() {
    const R = SpaceRoom.R; if (!R) return;
    const link = R.info.plink || R.info.ilink || "";
    if (!link) return toast(T("Ссылка недоступна"));
    const L = SpaceUI.layer(`<div class="s2-card sp2-menu" role="dialog"><div class="sp2-grip"></div><h3>${esc(T("Пригласительная ссылка"))}</h3>
      <div class="sp2-link"><span>${esc(link.replace(/^https?:\/\//, ""))}</span></div>
      <p class="sp2-p">${esc(T(R.info.kind === "public" ? "Любой, у кого есть ссылка, может войти." : "По этой ссылке войдёт любой, кому вы её отправили. Новая ссылка отключит старую."))}</p>
      <div class="sp2-rows">${SpaceUI.row(SPI.copy, T("Скопировать ссылку"), "", 'data-k="copy"')}${SpaceUI.row(SPI.share, T("Поделиться"), "", 'data-k="share"')}${SpaceUI.row(SPI.userPlus, T("Пригласить из контактов"), "", 'data-k="pick"')}${SpaceRoom.can("edit") && R.info.ilink ? SpaceUI.row(SPI.history, T("Новая ссылка-приглашение"), T("Старая перестанет работать"), 'data-k="rot"') : ""}</div>
      <button class="s2-cancel" data-x>${esc(T("Закрыть"))}</button></div>`);
    L.el.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-k]"); if (!b) return;
      const k = b.dataset.k;
      if (k === "copy") { copyText(link); toast(T("Ссылка скопирована")); return L.close(); }
      if (k === "share") { L.close(); try { if (navigator.share) await navigator.share({ title: R.info.title, url: link }); else { copyText(link); toast(T("Ссылка скопирована")); } } catch (er) {} return; }
      if (k === "pick") { L.close(); await new Promise((res) => setTimeout(res, 120)); return SpaceExtra.invite(); }
      if (k === "rot") {
        if (!(await SpaceUI.confirm(T("Новая ссылка-приглашение?"), T("Старая ссылка перестанет работать."), T("Создать новую")))) return;
        try { const d = await api("/api/spaces/" + R.id + "/update", { method: "POST", body: { rotate_invite: true } }); R.info = Object.assign(R.info, d.space); toast(T("Ссылка обновлена")); L.close(); } catch (er) { toast(er.message); }
      }
    });
  },
  async report() {
    const R = SpaceRoom.R; if (!R) return;
    const v = await UI.sheet({ icon: SPI.flag, title: T("Пожаловаться на комнату"), text: T("Выберите причину. Владелец не узнает, кто пожаловался. Модераторы Dicegram увидят последние сообщения комнаты."), actions: SP_REPORT.map(([k, l]) => ({ label: T(l), value: k })), cancel: T("Отмена") });
    if (!v) return;
    try { await api("/api/report", { method: "POST", body: { kind: "space", id: R.id, reason: v } }); UI.sheet({ icon: SI.check, title: T("Жалоба отправлена"), text: T("Спасибо! Мы проверим эту комнату."), actions: [], cancel: T("Готово") }); }
    catch (e) { toast(e.message); }
  },

  // ───────────── мини-профиль участника ─────────────
  async roleOf(uid) {
    const R = SpaceRoom.R; if (!R) return "member";
    if (R.users[uid]) return R.users[uid].role || "member";
    if (!R.roles) { R.roles = {}; }
    if (R.roles[uid]) return R.roles[uid];
    try {
      const d = await api("/api/spaces/" + R.id + "/members");
      (d.members || []).forEach((m) => { R.roles[m.user.id] = m.role; R.cusers[m.user.id] = Object.assign(R.cusers[m.user.id] || {}, m.user); });
    } catch (e) {}
    return R.roles[uid] || "member";
  },
  async mini(uid, row) {
    const R = SpaceRoom.R; if (!R) return;
    const me = uid === App.user.id, user = row ? row.user : SpaceRoom.uprof(uid);
    const role = row ? row.role : await SpaceUI.roleOf(uid);
    if (SpaceRoom.R !== R) return;
    const live = R.users[uid], muted = row ? row.muted : 0;
    const inC = (() => { try { return Contacts.people().some((p) => p.id === uid); } catch (e) { return false; } })();
    const myLv = SpaceRoom.lv(R.role), tLv = SpaceRoom.lv(role);
    const canManage = !me && myLv > tLv && (SpaceRoom.can("roles") || SpaceRoom.can("kick") || SpaceRoom.can("mute") || SpaceRoom.can("ban"));
    const b = (k, ic, t, cls) => `<button class="sp2-mb${cls ? " " + cls : ""}" data-k="${k}" type="button"><i>${ic}</i><span>${esc(t)}</span></button>`;
    const st = (() => { try { return statusText(user) || ""; } catch (e) { return ""; } })();
    const btns = [b("prof", SPI.user, me ? T("Мой профиль") : T("Открыть профиль"))];
    if (!me) btns.push(b("dm", SPI.chat, T("Написать сообщение")));
    if (!me && !inC) btns.push(b("friend", SPI.userPlus, T("Добавить в друзья")));
    btns.push(b("ach", SPI.medal, T("Достижения")));
    if (R.role === "owner" && !me && role !== "owner") btns.push(b("xfer", SPI.swap, T("Передать управление комнатой")));
    if (canManage) btns.push(b("manage", SPI.shield, T("Управление участником"), "warn"));
    const L = SpaceUI.layer(`<div class="s2-card sp2-mini" role="dialog"><div class="sp2-grip"></div>
      <div class="sp2-mhd"><span class="sp2-mav${live && live.speak ? " speak" : ""}">${avatar(user, "xl")}</span>
        <h3>${nameHTML(user)}</h3>
        ${user.username ? `<div class="sp2-un">@${esc(user.username)}</div>` : ""}
        ${st && !me ? `<div class="sp2-st${live ? " on" : ""}">${esc(live ? T("В комнате") : st)}</div>` : me ? "" : ""}
        <div class="sp2-chips">${spRoleChip(role)}${live && live.voice ? `<span class="sp2-chip">${live.mic ? SPI.mic : SPI.head}${esc(T(live.mic ? "Говорит" : "Слушает голос"))}</span>` : ""}${muted ? `<span class="sp2-chip warn">${esc(T("заглушён"))}</span>` : ""}</div></div>
      <div class="sp2-mbs">${btns.join("")}</div><button class="s2-cancel" data-x>${esc(T("Закрыть"))}</button></div>`, "sp2-mini-o");
    L.el.addEventListener("click", async (e) => {
      const x = e.target.closest("[data-k]"); if (!x) return;
      const k = x.dataset.k; haptic();
      if (k === "xfer") {
        if (!(await SpaceUI.confirm(T("Передать комнату {0}?", dispName(user)), T("Он станет владельцем «{0}», а вы — администратором. Вернуть комнату сможет только он.", R.info.title), T("Передать"), true))) return;
        try { await api("/api/spaces/" + R.id + "/transfer", { method: "POST", body: { user: uid } }); toast(T("Комната передана")); L.close(); } catch (er) { toast(er.message); }
        return;
      }
      L.close(); await new Promise((res) => setTimeout(res, 120));
      if (SpaceRoom.R !== R) return;
      if (k === "prof") { try { UserProfile.open(user); } catch (er) {} return; }
      if (k === "dm") { try { Chats.openChat(user); } catch (er) { toast(T("Не удалось открыть чат")); } return; }
      if (k === "ach") return SpaceUI.achievements(uid);
      if (k === "manage") return SpaceExtra.manage(uid, row);
      if (k === "friend") {
        try {
          const r = await UserProfile.addContactSheet(user); if (!r) return;
          await api("/api/contact", { method: "POST", body: { id: uid, on: true, name: r.name, surname: r.surname, share_phone: r.share } });
          toast(T("Добавлено в контакты")); try { Contacts.load(); } catch (er) {}
        } catch (er) { toast(er.message); }
      }
    });
  },

  // ───────────── голос ─────────────
  paintHead() {
    const R = SpaceRoom.R, el = $("space"); if (!R || !el) return;
    const av = el.querySelector(".spr-av"), nm = el.querySelector(".spr-nm"), sub = el.querySelector(".spr-sub");
    const a = spAvatar(R.info, "sm"); if (av.__h !== a) { av.innerHTML = a; av.__h = a; }
    if (nm.textContent !== R.info.title) nm.textContent = R.info.title;
    const live = Object.keys(R.users).length || R.info.live || 0;
    const h = (live ? `<i class="spr-live"><u></u>LIVE</i>` : "") + `<span class="spr-n">${esc(T("{0} участн.", R.info.n))}</span>` + (live ? `<span class="spr-o">${esc(T("{0} онлайн", live))}</span>` : "");
    if (sub.__h !== h) { sub.innerHTML = h; sub.__h = h; }
    const inv = el.querySelector(".spr-inv"); if (inv) inv.hidden = !SpaceRoom.can("invite");
  },
};

// ───────────── переопределение отрисовки комнаты ─────────────
Object.assign(SpaceRoom, {
  el_() {
    let el = $("space");
    if (el) return el;
    el = document.createElement("section");
    el.id = "space"; el.className = "page sp-room"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<div class="spr-bg"></div>
      <header class="spr-head">
        <button class="spr-ib" data-a="back" aria-label="${esc(T("Назад"))}">${SPI.back}</button>
        <button class="spr-hi" data-a="info"><span class="spr-av"></span><span class="spr-ti"><b class="spr-nm"></b><small class="spr-sub"></small></span></button>
        <button class="spr-ib spr-inv" data-a="invite" aria-label="${esc(T("Пригласить людей"))}">${SPI.userPlus}</button>
        <button class="spr-ib" data-a="more" aria-label="${esc(T("Ещё"))}">${SPI.more}</button>
      </header>
      <div class="spr-body" id="spr-body">
        <div class="spr-colL">
          <div class="spr-card spr-player" id="spr-player"><div class="spr-vstage" id="spr-vstage"></div><div id="spr-pdyn"></div></div>
          <div class="spr-poll" id="spr-poll" hidden></div>
          <div class="spr-people" id="spr-people"></div>
        </div>
        <div class="spr-colR">
          <div class="spr-tabs" id="spr-tabs"></div>
          <div class="spr-pane" id="spr-pane"></div>
        </div>
      </div>
      <div class="spr-dock" id="spr-dock"></div>
      <div class="spr-fly" id="spr-fly" aria-hidden="true"></div>`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => SpaceRoom.click(e));
    return el;
  },
  paintHead() { SpaceUI.paintHead(); },

  // ───────────── плеер ─────────────
  // громкость с учётом «приглушения» (когда в комнате кто-то говорит)
  vEff() { const R = SpaceRoom.R; return R ? Math.max(0, Math.min(1, R.vol * (R.duck == null ? 1 : R.duck))) : 1; },
  paintPlayer() {
    const R = SpaceRoom.R, box = $("spr-pdyn"); if (!R || !box) return;
    const p = R.player, t = p && p.trk, ctl = SpaceRoom.can("control");
    const kara = !!(p && p.mode === "karaoke" && t), vid = !!(t && (t.kind === "video" || t.kind === "yt"));
    $("space").classList.toggle("karaoke", kara);
    // окно видео живёт отдельно от перерисовки карточки: иначе браузер ставит видео на паузу, а YouTube перезагружается
    $("spr-vstage").className = "spr-vstage" + (vid ? (kara ? " vhid" : " show") : "");
    const canAdd = SpaceRoom.can("tracks");
    $("spr-player").classList.toggle("idle", !t);
    if (!t) {
      box.innerHTML = `<div class="sp2-idle"><span class="sp2-logo">${SPI.music}<i></i></span><b>${esc(T("Сейчас ничего не играет"))}</b>
        <small>${esc(T(canAdd ? "Добавьте музыку или видео — все в комнате услышат её одновременно." : "Музыку и видео добавляют те, у кого есть право. Попросите ведущего."))}</small>
        ${canAdd ? `<div class="sp2-btns"><button class="sp2-b pri" data-a="addtrack" type="button">${SPI.music}<span>${esc(T("Добавить музыку"))}</span></button><button class="sp2-b" data-a="addvideo" type="button">${SPI.video}<span>${esc(T("Добавить видео"))}</span></button></div>` : ""}</div>`;
      return;
    }
    const lr = kara ? SpaceMore.lrcOf(t) : null;
    R.pl.lrc = lr || null; R.pl.lrcA = -2;
    let stage = "";
    if (kara) {
      let inner;
      if (lr === undefined) inner = `<p class="empty">${esc(T("Загружаем текст…"))}</p>`;
      else if (lr && lr.lines.length) inner = lr.lines.map((l, i) => `<p data-i="${i}">${esc(l.s)}</p>`).join("");
      else if (SpaceMore.canLrc(t)) inner = `<div class="sk-none"><b>${esc(T("У этой песни ещё нет текста"))}</b><small>${esc(T("Найдём в интернете или вставьте свой — текст будет подсвечиваться вместе с музыкой."))}</small><div><button data-a="lrcfind" type="button">${SPI.search}<span>${esc(T("Найти текст"))}</span></button><button data-a="lrcpaste" type="button">${SPI.edit}<span>${esc(T("Вставить свой"))}</span></button></div></div>`;
      else inner = `<p class="empty">${esc(T("У этой песни пока нет текста. Его может добавить тот, кто её загрузил, или управляющий плеером."))}</p>`;
      stage = `<div class="spr-stage kara${lr && lr.sync ? " sync" : ""}"><div class="spr-lrc" id="spr-lrc">${inner}</div></div>${lr !== undefined ? SpaceMore.karaTools(t) : ""}`;
      if (lr === null && !R.lrcTry[t.id] && SpaceRoom.can("control") && !t.has_lrc) { R.lrcTry[t.id] = 1; SpaceMore.lrcAuto(t, true); }
    }
    const dur = t.dur || (R.pl.M && R.pl.M.dur()) || 0;
    const canVote = R.tracks.length >= 3 && !(R.poll && R.poll.state === "open");
    const vol = R.muted ? 0 : R.vol;
    const n = Object.keys(R.users).length;
    const cover = vid ? `<span class="sp2-cov vid" style="background:${spGrad(t.id + R.id)}">${SPI.video}</span>`
      : `<span class="sp2-cov${p.play ? " on" : ""}" style="background:${spGrad(t.id + R.id)}">${SPI.music}<i class="spr-bars sm"><u></u><u></u><u></u><u></u></i></span>`;
    box.innerHTML = `${stage}<div class="spr-blk" id="spr-blk" hidden><button data-a="unblock" type="button">${SPI.play}<span>${esc(T("Нажмите, чтобы слушать вместе"))}</span></button></div>
      <div class="sp2-np">${cover}<div class="sp2-ti"><b>${esc(t.title)}</b><small>${esc(t.artist || (vid ? T("Видео") : T("Трек")))}</small></div>
        <button class="sp2-ib${kara ? " on" : ""}" data-a="kara" type="button" ${ctl ? "" : "disabled"} aria-label="${esc(T("Караоке"))}">${SPI.karaoke}</button></div>
      <div class="spr-seek"><span id="spr-cur">0:00</span><input type="range" id="spr-seekbar" min="0" max="${dur > 0 ? dur : 1}" step="0.1" value="0" ${ctl && dur > 0 ? "" : "disabled"} aria-label="${esc(T("Перемотка"))}"><span id="spr-dur">${dur > 0 ? Calls.fmt(dur) : "–:––"}</span></div>
      <div class="sp2-ctl">
        <button class="spr-cb${p.rep ? " on" : ""}" data-a="rep" ${ctl ? "" : "disabled"} aria-label="${esc(T("Повтор"))}">${p.rep === 2 ? SPI.repeat1 : SPI.repeat}</button>
        <button class="spr-cb" data-a="prev" ${ctl ? "" : "disabled"} aria-label="${esc(T("Назад"))}">${SPI.prev}</button>
        <button class="spr-play" data-a="toggle" ${ctl ? "" : "disabled"} aria-label="${esc(T(p.play ? "Пауза" : "Играть"))}">${p.play ? SPI.pause : SPI.play}</button>
        <button class="spr-cb" data-a="next" ${ctl ? "" : "disabled"} aria-label="${esc(T("Дальше"))}">${SPI.next}</button>
        <button class="spr-cb" data-a="pollstart" ${canVote ? "" : "disabled"} aria-label="${esc(T("Голосование за следующий трек"))}">${SPI.vote}</button>
      </div>
      <div class="sp2-sub"><button class="sp2-vb" data-a="vol" type="button" aria-label="${esc(T("Громкость"))}">${vol === 0 ? SPI.volOff : SPI.vol}</button>
        <input type="range" class="sp2-vol" id="spr-vol" min="0" max="1" step="0.01" value="${vol}" style="--p:${Math.round(vol * 100)}%" aria-label="${esc(T("Громкость музыки"))}">
        <button class="sp2-qb" data-a="gotoq" type="button">${SPI.list}<span>${R.tracks.length}</span></button></div>
      <div class="sp2-sync"><i class="sp-dot"></i><span id="sp2-sync">${esc(T("Все слушают вместе"))}${n > 1 ? " · " + n : ""}</span></div>
      ${ctl ? "" : `<div class="spr-note">${esc(T("Плеером управляют: {0}. Выберите трек во вкладке «Очередь» — мы передадим просьбу.", T(spOptName((R.info.perms || {}).control || "mod")).toLowerCase()))}</div>`}`;
    SpaceRoom.tick(true);
  },

  // ───────────── присутствующие: горизонтальная лента ─────────────
  paintPeople() {
    if (SpaceRoom._pp) return;
    SpaceRoom._pp = requestAnimationFrame(() => { SpaceRoom._pp = 0; SpaceRoom.paintPeopleNow(); });
  },
  paintPeopleNow() {
    const R = SpaceRoom.R, box = $("spr-people"); if (!R || !box) return;
    const all = Object.keys(R.users).map(Number).sort((a, b) => (R.users[b].speak ? 1 : 0) - (R.users[a].speak ? 1 : 0) || SpaceRoom.lv(R.users[b].role) - SpaceRoom.lv(R.users[a].role) || a - b);
    const MAX = 40, ids = all.slice(0, MAX), more = all.length - ids.length;
    const badge = (u) => u.role !== "member" ? `<i class="spb r-${u.role}">${SP_ROLE_EMO[u.role]}</i>` : "";
    const vb = (u) => u.voice ? (u.mic ? `<i class="spv on">${SPI.mic}</i>` : `<i class="spv">${SPI.head}</i>`) : "";
    const items = ids.map((i) => { const u = R.users[i]; return `<button class="spp${u.speak ? " speak" : ""}${u.voice ? " vc" : ""}" data-u="${i}" type="button" role="listitem"><span class="spp-a">${avatar(u.profile)}${badge(u)}${vb(u)}</span><small>${esc(i === App.user.id ? T("Вы") : cleanName(u.profile.name) || dispName(u.profile))}</small></button>`; }).join("");
    const h = `<div class="spr-ph"><b>${SPI.users}${esc(T("В комнате"))} · ${all.length}</b><button data-a="members">${esc(T("Все участники"))} · ${R.info.n}</button></div>
      <div class="spr-ps" role="list">${items || `<span class="spr-none">${esc(T("Никого"))}</span>`}${more > 0 ? `<button class="spp more" data-a="members" type="button"><span class="spp-a"><b>+${more}</b></span><small>${esc(T("ещё"))}</small></button>` : ""}</div>`;
    if (box.__h !== h) {
      const old = box.querySelector(".spr-ps"), left = old ? old.scrollLeft : 0;
      box.innerHTML = h; box.__h = h;
      if (left) { const nw = box.querySelector(".spr-ps"); if (nw) nw.scrollLeft = left; }
    }
    const s = $("sp2-sync"); if (s) s.textContent = T("Все слушают вместе") + (all.length > 1 ? " · " + all.length : "");
    SpaceRoom.paintHead();
  },

  // ───────────── нижняя панель ─────────────
  paintDock() {
    const R = SpaceRoom.R, box = $("spr-dock"); if (!R || !box) return;
    const me = R.users[App.user.id] || {}, vc = typeof SpVoice !== "undefined" && SpVoice.on, mic = vc && SpVoice.mic;
    const can = SpaceRoom.can("voice");
    const lab = !vc ? T("Войти в голос") : !can ? T("Только слушаете") : mic ? T("Микрофон включён") : T("Микрофон выключен");
    const react = box.querySelector(".spr-react");
    const h = `${vc && SpVoice.blocked ? `<button class="spd-warn" data-a="unblockv" type="button">${SPI.vol}<span>${esc(T("Нажмите, чтобы включить звук голоса"))}</span></button>` : ""}
      <div class="spd-row"><button class="spd-s leave" data-a="leave" aria-label="${esc(T("Выйти из комнаты"))}">${SPI.leave}</button>
      <button class="spd-s${R.muted || R.vol === 0 ? " off" : ""}" data-a="vol" aria-label="${esc(T("Громкость"))}">${R.muted || R.vol === 0 ? SPI.volOff : SPI.vol}</button>
      <button class="spd-mic${vc ? " vc" : ""}${mic ? " on" : ""}${me.speak ? " speak" : ""}" data-a="mic" aria-label="${esc(lab)}"><span>${!vc ? SPI.head : mic ? SPI.mic : SPI.micOff}</span><small>${esc(lab)}</small></button>
      <button class="spd-s${vc ? " act" : ""}" data-a="vfx" aria-label="${esc(T("Голос"))}">${SPI.fx}</button>
      <button class="spd-s" data-a="react" aria-label="${esc(T("Реакция"))}">${SPI.smile}</button></div>`;
    if (box.__h === h) return;
    box.innerHTML = h; box.__h = h;
    if (react) box.appendChild(react);
  },
});

// ───────────── чат комнаты ─────────────
Object.assign(SpaceUI, {
  // ссылки и @упоминания
  fmt(text) {
    const re = /(https?:\/\/[^\s<]+)|(@[A-Za-z][A-Za-z0-9_]{2,31})/g;
    let out = "", last = 0, m;
    text = String(text || "");
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index));
      if (m[1]) out += `<a href="${esc(m[1])}" rel="noopener noreferrer">${esc(m[1])}</a>`;
      else out += `<span class="spm-mn${SpaceUI.isMe(m[2]) ? " me" : ""}">${esc(m[2])}</span>`;
      last = re.lastIndex;
    }
    return out + esc(text.slice(last));
  },
  isMe(tag) { const u = App.user && App.user.username; return !!u && tag.replace(/^@/, "").toLowerCase() === String(u).toLowerCase(); },
  mentionsMe(text) { const u = App.user && App.user.username; return !!u && new RegExp("(^|[^A-Za-z0-9_])@" + u.replace(/[^A-Za-z0-9_]/g, "") + "(?![A-Za-z0-9_])", "i").test(text || ""); },
  // служебные строки приходят с сервера по-русски; у англоязычных людей переводим по шаблону
  sysText(t) {
    t = String(t || "");
    if (!/[А-Яа-яЁё]/.test(t)) return t;
    let m;
    if ((m = t.match(/^(.+) закрепил\(а\) сообщение$/))) return T("{0} закрепил(а) сообщение", m[1]);
    if ((m = t.match(/^(.+) теперь владелец комнаты$/))) return T("{0} теперь владелец комнаты", m[1]);
    if ((m = t.match(/^(.+) теперь (администратором|модератором|участником)$/))) return T("{0} теперь {1}", m[1], T({ "администратором": "администратором", "модератором": "модератором", "участником": "участником" }[m[2]]));
    if ((m = t.match(/^Голосование: победила «(.*)» \((\d+) из (\d+) голосов\)$/))) return T("Голосование: победила «{0}» ({1} из {2} голосов)", m[1], m[2], m[3]);
    return T(t);
  },
  quoteText(q) { return q.gone ? T("Сообщение удалено") : q.kind === "img" ? "📷 " + (q.text || T("Фото")) : q.text || ""; },
  rxHTML(m) {
    const rx = m.rx; if (!rx) return "";
    const ks = Object.keys(rx).filter((k) => rx[k][0] > 0); if (!ks.length) return "";
    return `<div class="spm-rx">${ks.map((e) => `<button class="${rx[e][1] ? "mine" : ""}" data-rx="${e}" type="button">${e}<b>${rx[e][0]}</b></button>`).join("")}</div>`;
  },
  paintPin() {
    const R = SpaceRoom.R, box = $("spr-pinbar"); if (!R || !box) return;
    const p = R.info.pin;
    const h = p ? `<div class="spr-pin" data-a="gopin" role="button"><i>${SPI.pin}</i><span><b>${esc(T("Закреплённое сообщение"))}</b><small>${esc(p.kind === "img" ? "📷 " + (p.text || T("Фото")) : p.text || "")}</small></span>${SpaceRoom.can("delmsg") ? `<button data-a="unpin" type="button" aria-label="${esc(T("Открепить"))}">${SPI.x}</button>` : ""}</div>` : "";
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  },
  setReply(m) {
    const R = SpaceRoom.R; if (!R) return;
    R.replyTo = m || null;
    const box = $("spr-rep"); if (!box) return;
    if (!m) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = `<i>${SPI.reply}</i><span><b>${esc(m.user === App.user.id ? T("Вы") : SpaceRoom.uname(m.user))}</b><small>${esc(SpaceUI.quoteText({ kind: m.kind, text: m.text }))}</small></span><button data-a="unreply" type="button" aria-label="${esc(T("Отмена"))}">${SPI.x}</button>`;
    const inp = $("spr-in"); if (inp && !inp.disabled) setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 30);
  },
  // реакция: сразу показываем, потом подтверждаем у сервера
  async react(id, e) {
    const R = SpaceRoom.R; if (!R) return;
    const m = R.chat.find((x) => x.id === id); if (!m) return;
    SpaceUI.applyRx(m, e, App.user.id, !(m.rx && m.rx[e] && m.rx[e][1]));
    try { await api("/api/spaces/" + R.id + "/chat/react", { method: "POST", body: { id, e } }); haptic(); }
    catch (er) { SpaceUI.applyRx(m, e, App.user.id, !(m.rx && m.rx[e] && m.rx[e][1])); toast(er.message); }
  },
  applyRx(m, e, uid, on) {
    const me = uid === App.user.id;
    m.rx = m.rx || {};
    const c = m.rx[e] || [0, 0];
    if (on) { c[0]++; if (me) c[1] = 1; } else { c[0] = Math.max(0, c[0] - 1); if (me) c[1] = 0; }
    if (c[0] <= 0) delete m.rx[e]; else m.rx[e] = c;
    const n = document.querySelector(`.spm[data-id="${m.id}"] .spm-c`);
    if (n) { const old = n.querySelector(".spm-rx"), h = SpaceUI.rxHTML(m); if (old) old.remove(); if (h) n.insertAdjacentHTML("beforeend", h); }
  },
  onRx(d) {
    const R = SpaceRoom.R; if (!R) return;
    if (d.user === App.user.id) return;                           // свою реакцию мы уже показали
    const m = R.chat.find((x) => x.id === d.id); if (m) SpaceUI.applyRx(m, d.e, d.user, !!d.on);
  },
  goto(id) {
    const n = document.querySelector(`.spm[data-id="${id}"]`);
    if (!n) return toast(T("Сообщение выше в истории"));
    n.scrollIntoView({ block: "center", behavior: "smooth" });
    n.classList.remove("flash"); void n.offsetWidth; n.classList.add("flash");
  },
  // подсказка по @
  suggest() {
    const R = SpaceRoom.R, inp = $("spr-in"), box = $("spr-mn"); if (!R || !inp || !box) return;
    const pos = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
    const m = /(^|\s)@([A-Za-z0-9_]{0,31})$/.exec(inp.value.slice(0, pos));
    if (!m) { box.hidden = true; box.innerHTML = ""; return; }
    const q = m[2].toLowerCase(), seen = new Set(), list = [];
    const add = (u) => { if (!u || !u.username || u.id === App.user.id || seen.has(u.id)) return; seen.add(u.id); if (!q || u.username.toLowerCase().startsWith(q) || dispName(u).toLowerCase().includes(q)) list.push(u); };
    Object.keys(R.users).forEach((k) => add(R.users[k].profile));
    Object.keys(R.cusers).forEach((k) => add(R.cusers[k]));
    if (!list.length) { box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = list.slice(0, 5).map((u) => `<button type="button" data-mn="${esc(u.username)}"><span>${avatar(u, "sm")}</span><b>${esc(dispName(u))}</b><small>@${esc(u.username)}</small></button>`).join("");
  },
  async sendPhoto() {
    const R = SpaceRoom.R; if (!R) return;
    if (!SpaceRoom.can("chat")) return toast(T("Писать в чат здесь нельзя"));
    let f; try { f = await Attach.pickPhoto(T("Фото в комнату")); } catch (e) { f = null; }
    if (!f || SpaceRoom.R !== R) return;
    toast(T("Отправляем фото…"));
    try {
      const th = await Up.thumb(f, 1600);
      const file = th && th.blob ? new File([th.blob], "photo.jpg", { type: "image/jpeg" }) : f;
      const fid = await Up.upload(file, { name: file.name || "photo.jpg", mime: file.type || "image/jpeg" });
      const inp = $("spr-in"), text = inp ? inp.value.trim() : "", reply = R.replyTo ? R.replyTo.id : 0;
      const d = await api("/api/spaces/" + R.id + "/chat", { method: "POST", body: { fid, text: text || undefined, reply: reply || undefined } });
      if (inp && text) { inp.value = ""; R.draft = ""; const s = $("spr-send"); if (s) s.disabled = true; }
      SpaceUI.setReply(null);
      if (SpaceRoom.R === R) SpaceRoom.addMsg(d.msg);
    } catch (e) { if (!e || !e.aborted) toast((e && e.message) || T("Не удалось отправить фото")); }
  },
  async sendSticker(e) {
    const R = SpaceRoom.R; if (!R) return;
    if (!SpaceRoom.can("chat")) return toast(T("Писать в чат здесь нельзя"));
    const reply = R.replyTo ? R.replyTo.id : 0;
    try { const d = await api("/api/spaces/" + R.id + "/chat", { method: "POST", body: { sticker: e, reply: reply || undefined } }); haptic(); SpaceUI.setReply(null); SpaceRoom.addMsg(d.msg); }
    catch (er) { toast(er.message); }
  },
  async pin(id, on) {
    const R = SpaceRoom.R; if (!R) return;
    try { await api("/api/spaces/" + R.id + "/chat/pin", { method: "POST", body: { id, on } }); toast(T(on ? "Сообщение закреплено" : "Сообщение откреплено")); } catch (e) { toast(e.message); }
  },
});

Object.assign(SpaceRoom, {
  msgHTML(m, prev) {
    if (m.kind === "sys" || m.kind === "loc") return `<div class="spm sys${m.kind === "loc" ? " loc" : ""}" data-id="${esc(m.id)}"><span>${esc(m.kind === "sys" ? SpaceUI.sysText(m.text) : m.text)}</span></div>`;
    const R = SpaceRoom.R, u = SpaceRoom.uprof(m.user), me = m.user === App.user.id, st = m.kind === "st";
    const grp = !!prev && prev.user === m.user && prev.kind !== "sys" && prev.kind !== "loc" && m.ts - prev.ts < 120 && !m.reply && !st && prev.kind !== "st";
    const role = R.users[m.user] && R.users[m.user].role;
    const ment = !me && SpaceUI.mentionsMe(m.text);
    const q = m.reply ? `<div class="spm-q${m.reply.gone ? " gone" : ""}" ${m.reply.gone ? "" : `data-goto="${m.reply.id}"`}><u></u><b>${esc(m.reply.user === App.user.id ? T("Вы") : m.reply.user ? SpaceRoom.uname(m.reply.user) : "")}</b><span>${esc(SpaceUI.quoteText(m.reply))}</span></div>` : "";
    const img = m.kind === "img" && m.src ? `<img class="spm-img" src="${esc(fileUrl(m.src))}" alt="" loading="lazy" decoding="async" data-img="${m.id}">` : "";
    return `<div class="spm${me ? " me" : ""}${grp ? " grp" : ""}${st ? " st" : ""}${ment ? " ment" : ""}" data-id="${m.id}" data-u="${m.user}">
      ${me ? "" : `<span class="spm-a" data-av="${m.user}">${grp ? "" : avatar(u, "sm")}</span>`}
      <div class="spm-c"><div class="spm-bub">${!me && !grp ? `<b class="spm-n">${esc(dispName(u))}${role && role !== "member" ? `<i>${SP_ROLE_EMO[role]}</i>` : ""}</b>` : ""}${q}${img}${st ? `<span class="spm-st">${esc(m.text)}</span>` : m.text ? `<span class="spm-t">${SpaceUI.fmt(m.text)}</span>` : ""}<em class="spm-tm">${esc(fmtTime(m.ts))}</em></div>${SpaceUI.rxHTML(m)}</div></div>`;
  },
  paintChat(box) {
    const R = SpaceRoom.R, can = SpaceRoom.can("chat");
    const old = $("spr-in"), draft = old ? old.value : R.draft || "";
    const list = R.chat.length ? R.chat.map((m, i) => SpaceRoom.msgHTML(m, R.chat[i - 1])).join("") : `<div class="spr-empty">${SPI.chat}<span>${esc(T("Здесь пока тихо. Напишите первым — чат виден тем, кто сейчас в комнате, и сохраняется."))}</span></div>`;
    box.innerHTML = `<div class="spr-chat"><div id="spr-pinbar"></div><div class="spr-msgs" id="spr-msgs">${list}</div>
      <div class="spr-rep" id="spr-rep" hidden></div><div class="sp2-mn" id="spr-mn" hidden></div>
      <div class="sp2-stk" id="spr-stk" hidden>${SP_STK.map((e) => `<button data-stk="${e}" type="button">${e}</button>`).join("")}</div>
      <div class="spr-comp2"><button class="sp2-ci" data-a="attach" type="button" aria-label="${esc(T("Прикрепить фото"))}" ${can ? "" : "disabled"}>${SPI.clip}</button>
        <input id="spr-in" maxlength="1000" placeholder="${esc(T(can ? "Сообщение в комнату" : "Писать в чат здесь нельзя"))}" autocomplete="off" enterkeyhint="send" ${can ? "" : "disabled"} value="${esc(draft)}">
        <button class="sp2-ci" data-a="stk" type="button" aria-label="${esc(T("Стикеры"))}" ${can ? "" : "disabled"}>${SPI.stk}</button>
        <button class="spr-send" id="spr-send" type="button" aria-label="${esc(T("Отправить"))}" ${draft.trim() ? "" : "disabled"}>${SPI.send}</button></div></div>`;
    const m = $("spr-msgs"); m.scrollTop = m.scrollHeight;
    const inp = $("spr-in"), snd = $("spr-send");
    inp.addEventListener("input", () => { R.draft = inp.value; snd.disabled = !inp.value.trim(); SpaceUI.suggest(); });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); SpaceRoom.sendChat(); } });
    snd.addEventListener("pointerdown", (e) => e.preventDefault());
    snd.onclick = () => SpaceRoom.sendChat();
    SpaceUI.paintPin(); if (R.replyTo) SpaceUI.setReply(R.replyTo);
  },
  appendMsgNode(m) {
    const R = SpaceRoom.R, box = $("spr-msgs"); if (!box || !R) return;
    const e = box.querySelector(".spr-empty"); if (e) e.remove();
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 110 || m.user === App.user.id;
    const i = R.chat.indexOf(m);
    box.insertAdjacentHTML("beforeend", SpaceRoom.msgHTML(m, i > 0 ? R.chat[i - 1] : null));
    while (box.childElementCount > 320) box.firstElementChild.remove();
    if (near) box.scrollTop = box.scrollHeight;
  },
  addMsg(m, user) {
    const R = SpaceRoom.R; if (!R) return;
    if (user) R.cusers[user.id] = user;
    if (m.ru) R.cusers[m.ru.id] = m.ru;
    if (R.chat.some((x) => x.id === m.id)) return;
    R.chat.push(m); if (R.chat.length > 300) R.chat.shift();
    if (R.tab === "chat") SpaceRoom.appendMsgNode(m);
    else if (m.kind !== "sys" && m.user !== App.user.id) { R.unread++; SpaceRoom.paintTabs(); }
  },
  async sendChat() {
    const R = SpaceRoom.R, inp = $("spr-in"); if (!R || !inp) return;
    const text = inp.value.trim(); if (!text) return;
    const reply = R.replyTo ? R.replyTo.id : 0;
    inp.value = ""; R.draft = ""; $("spr-send").disabled = true; haptic();
    const sg = $("spr-mn"); if (sg) { sg.hidden = true; sg.innerHTML = ""; }
    SpaceUI.setReply(null);
    try {
      const d = await api("/api/spaces/" + R.id + "/chat", { method: "POST", body: { text, reply: reply || undefined } });
      SpaceRoom.addMsg(d.msg);
    } catch (e) { toast(e.message); inp.value = text; R.draft = text; $("spr-send").disabled = false; }
  },
  async msgMenu(id) {
    const R = SpaceRoom.R; if (!R) return;
    const m = R.chat.find((x) => x.id === id); if (!m || (m.kind !== "m" && m.kind !== "img" && m.kind !== "st")) return;
    const mine = m.user === App.user.id, r = SpaceUI.row;
    const rows = [r(SPI.reply, T("Ответить"), "", 'data-k="reply"')];
    if (m.text && m.kind !== "st") rows.push(r(SPI.copy, T("Копировать"), "", 'data-k="copy"'));
    if (SpaceRoom.can("delmsg")) rows.push(R.info.pin && R.info.pin.id === m.id ? r(SPI.pin, T("Открепить"), "", 'data-k="unpin"') : r(SPI.pin, T("Закрепить"), "", 'data-k="pin"'));
    if (!mine) rows.push(r(SPI.user, T("Профиль"), "", 'data-k="prof"'));
    if (mine || SpaceRoom.can("delmsg")) rows.push(r(SPI.trash, T("Удалить"), "", 'data-k="del"', "danger"));
    const mineRx = new Set(Object.keys(m.rx || {}).filter((k) => m.rx[k][1]));
    const L = SpaceUI.layer(`<div class="s2-card sp2-menu" role="dialog"><div class="sp2-grip"></div>
      <div class="sp2-rxbar">${SP_RX.map((e) => `<button data-e="${e}" class="${mineRx.has(e) ? "on" : ""}" type="button">${e}</button>`).join("")}</div>
      <div class="sp2-rows">${rows.join("")}</div><button class="s2-cancel" data-x>${esc(T("Закрыть"))}</button></div>`);
    L.el.addEventListener("click", async (e) => {
      const rb = e.target.closest("[data-e]"); if (rb) { L.close(); return SpaceUI.react(id, rb.dataset.e); }
      const b = e.target.closest("[data-k]"); if (!b) return;
      const k = b.dataset.k; L.close();
      if (k === "reply") return SpaceUI.setReply(m);
      if (k === "copy") { copyText(m.text); return toast(T("Скопировано")); }
      if (k === "pin") return SpaceUI.pin(id, true);
      if (k === "unpin") return SpaceUI.pin(id, false);
      if (k === "prof") { try { UserProfile.open(SpaceRoom.uprof(m.user)); } catch (er) {} return; }
      if (k === "del") { try { await api("/api/spaces/" + R.id + "/chat/del", { method: "POST", body: { id } }); } catch (er) { toast(er.message); } }
    });
  },
});

// ───────────── рейтинг: в комнате / лучшие комнаты / ведущие / активные; достижения; история ─────────────
const SP_ACH_INFO = {
  join: ["👋", "Присоединился к комнате"],
  "msgs:1": ["💬", "Первое сообщение"], "msgs:50": ["💬", "Болтун: 50 сообщений"], "msgs:300": ["🗣️", "Душа чата: 300 сообщений"],
  "tracks:1": ["🎵", "Первый трек в очереди"], "tracks:10": ["🎧", "DJ: 10 треков"], "tracks:50": ["💿", "Диджей-легенда: 50 треков"],
  "reacts:10": ["🔥", "10 реакций"], "reacts:100": ["🔥", "100 реакций"], "reacts:400": ["🎆", "Душа компании: 400 реакций"],
  "votes:1": ["🗳️", "Первый голос"], "votes:10": ["🗳️", "10 голосов за песни"], "votes:50": ["🗳️", "50 голосов — голос комнаты"],
  "games:1": ["🎲", "Первая игра"], "games:10": ["🎲", "10 игр"], "games:50": ["🎮", "50 игр"],
  "wins:1": ["🏆", "Первая победа"], "wins:5": ["🏆", "5 побед"], "wins:20": ["👑", "Чемпион: 20 побед"],
  "mins:10": ["⏱️", "10 минут в комнате"], "mins:60": ["⏱️", "Час в комнате"], "mins:600": ["🕰️", "Постоянный гость: 10 часов"],
};
Object.assign(SpaceUI, {
  achInfo(a) {
    if (a.k === "lvl") { const l = SP_LEVELS.find((x) => x[0] === a.t); return ["⭐", T("Уровень «{0}»", T(l ? l[1] : "Участник"))]; }
    const i = SP_ACH_INFO[a.k + ":" + a.t] || SP_ACH_INFO[a.k] || ["🏅", a.k];
    return [i[0], T(i[1])];
  },
  async achievements(uid) {
    const R = SpaceRoom.R; if (!R) return;
    const me = uid === App.user.id;
    const el = SpaceUI.page("spach", T(me ? "Мои достижения" : "Достижения"), `<div class="spr-empty"><span>${esc(T("Загрузка…"))}</span></div>`); if (!el) return;
    const body = el.querySelector(".sp2-body");
    try {
      const d = await api("/api/spaces/" + R.id + "/achievements?user=" + uid);
      if (!el.isConnected) return;
      const t = d.totals, lv = spLevel(t.pts), li = SP_LEVELS.indexOf(lv), nx = SP_LEVELS[li + 1];
      const pct = nx ? Math.round(((t.pts - lv[0]) / (nx[0] - lv[0])) * 100) : 100;
      const stat = (ic, n, l) => `<div class="sp2-stat"><b>${ic} ${n}</b><small>${esc(T(l))}</small></div>`;
      const day = (ts) => { try { return new Date(ts * 1000).toLocaleDateString(I18N.tloc, { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; } };
      body.innerHTML = `<div class="sp2-ah"><span>${avatar(d.user, "xl")}</span><h2>${nameHTML(d.user)}</h2>
          <div class="sp2-lv"><b>${esc(T(lv[1]))}</b><small>${t.pts} ${esc(T("очк."))}${nx ? " · " + esc(T("до «{0}»: {1}", T(nx[1]), nx[0] - t.pts)) : ""}</small><u><i style="width:${Math.max(4, pct)}%"></i></u></div></div>
        <div class="sp2-stats">${stat("💬", t.msgs, "сообщений")}${stat("🎧", t.tracks, "треков")}${stat("🔥", t.reacts, "реакций")}${stat("🗳️", t.votes, "голосов")}${stat("🎲", t.games, "игр")}${stat("🏆", t.wins, "побед")}${stat("⏱️", t.mins, "минут")}${stat("⭐", t.pts, "очков")}</div>
        ${d.next.length ? `<div class="sp-sec">${esc(T("Следующие цели"))}</div><div class="sp2-goals">${d.next.map((x) => { const [ic, ti] = SpaceUI.achInfo(x); return `<div class="sp2-goal"><span>${ic}</span><div><b>${esc(ti)}</b><u><i style="width:${Math.max(3, Math.round((x.n / x.t) * 100))}%"></i></u></div><em>${x.n}/${x.t}</em></div>`; }).join("")}</div>` : ""}
        <div class="sp-sec">${esc(T("История достижений"))}</div>
        <div class="sp2-hist">${d.ach.length ? d.ach.map((a) => { const [ic, ti] = SpaceUI.achInfo(a); return `<div class="sp2-ev"><span>${ic}</span><b>${esc(ti)}</b><time>${esc(day(a.at))}</time></div>`; }).join("") : `<div class="spr-empty"><span>${esc(T("Пока нет достижений. Пишите, добавляйте музыку, голосуйте и играйте."))}</span></div>`}</div>`;
    } catch (e) { body.innerHTML = `<div class="spr-empty"><span>${esc(e.message)}</span></div>`; }
  },

  async loadHist() {
    const R = SpaceRoom.R; if (!R) return;
    const H = R.hist || (R.hist = { ev: [], done: false, loading: false });
    if (H.loading) return; H.loading = true;
    try {
      const d = await api("/api/spaces/" + R.id + "/archive?limit=60&g=music");
      if (SpaceRoom.R !== R) return;
      H.ev = (d.events || []).filter((e) => e.kind === "track"); H.done = true;
    } catch (e) { H.err = e.message; H.done = true; }
    H.loading = false;
    if (R.tab === "queue" && R.qv === "h") SpaceRoom.paintPane();
  },
  histBody() {
    const R = SpaceRoom.R, H = R.hist;
    if (!H || !H.done) return `<div class="spr-empty"><span>${esc(T("Загрузка…"))}</span></div>`;
    if (!H.ev.length) return `<div class="spr-empty">${SPI.history}<span>${esc(H.err || T("История прослушивания появится здесь: что играло в комнате и когда."))}</span></div>`;
    let out = "", day = "";
    H.ev.forEach((e) => {
      const dl = SpaceMore.dayLabel(e.ts); if (dl !== day) { day = dl; out += `<div class="sa-day">${esc(dl)}</div>`; }
      out += `<div class="sp2-ev h"><span>▶️</span><b>${esc((e.d && e.d.t) || "")}</b><time>${esc(fmtTime(e.ts))}</time></div>`;
    });
    return `<div class="sp2-hist">${out}</div>`;
  },

  async loadTop() {
    const R = SpaceRoom.R; if (!R) return;
    const sc = R.rankS, per = R.topP || "week", key = sc + "|" + per;
    try {
      const d = await api("/api/spaces/top?kind=" + sc + "&period=" + per);
      if (SpaceRoom.R !== R || R.rankS !== sc || (R.topP || "week") !== per) return;
      R.top = { key, items: d.items || [] };
    } catch (e) { if (SpaceRoom.R === R) R.top = { key, items: [], error: e.message }; }
    if (R.tab === "rank") SpaceMore.paintRank($("spr-pane"));
  },
  topBody() {
    const R = SpaceRoom.R, sc = R.rankS, per = R.topP || "week", d = R.top;
    if (!d || d.key !== sc + "|" + per) return `<div class="spr-empty"><span>${esc(T("Загрузка…"))}</span></div>`;
    if (!d.items.length) return `<div class="spr-empty">${SPI.trophy}<span>${esc(d.error || T("Пока здесь пусто. Рейтинг строится по активности людей в комнатах."))}</span></div>`;
    const lead = d.items[0].score || 1;
    const rows = d.items.map((x, i) => {
      const bar = `<u><i style="width:${Math.max(4, Math.round((x.score / lead) * 100))}%"></i></u>`;
      const pos = `<span class="spk-n${i < 3 ? " top" + (i + 1) : ""}">${i + 1}</span>`;
      if (sc === "rooms") {
        const s = x.space, here = s.id === R.id;
        return `<button class="spk-r" data-top-room="${s.id}" type="button">${pos}<span class="spk-a sq">${spAvatar(s, "sm")}${s.live ? `<i class="sp-dot"></i>` : ""}</span><span class="spk-t"><b>${esc(s.title)}${here ? ` <em class="sp2-here">${esc(T("Вы здесь"))}</em>` : ""}</b><small>${esc(T("{0} участн.", s.n))}${s.live ? " · " + esc(T("{0} в эфире", s.live)) : ""}${s.joined ? "" : " · " + esc(T("Открыть"))}</small>${bar}</span><em>${x.score}</em></button>`;
      }
      const u = x.user || { id: x.uid, name: "" };
      return `<button class="spk-r${x.uid === App.user.id ? " me" : ""}" data-top-user="${x.uid}" type="button">${pos}<span class="spk-a">${avatar(u, "sm")}</span><span class="spk-t"><b>${esc(x.uid === App.user.id ? T("Вы") : dispName(u))}</b><small>${sc === "hosts" ? esc(T("Комнат: {0}", x.rooms)) : esc(T("Активность в комнатах"))}</small>${bar}</span><em>${x.score}</em></button>`;
    }).join("");
    return `<div class="spk-list">${rows}</div>`;
  },
  async openOther(s) {
    const R = SpaceRoom.R; if (!R || !s || s.id === R.id) return;
    Nav.back();
    await new Promise((r) => setTimeout(r, 420));
    const known = Space.get(s.id);
    if (known || s.joined) Space.open(s.id); else Space.preview(Object.assign({}, s, { joined: 0 }));
  },
});

Object.assign(SpaceMore, {
  async loadRank() {
    const R = SpaceRoom.R; if (!R) return;
    if ((R.rankS || "room") !== "room") return SpaceUI.loadTop();
    const per = R.rankP;
    try { const d = await api("/api/spaces/" + R.id + "/rank?period=" + per); if (SpaceRoom.R !== R || R.rankP !== per) return; R.rank = d; Object.assign(R.cusers, d.users || {}); if (R.tab === "rank") SpaceMore.paintRank($("spr-pane")); }
    catch (e) { if (SpaceRoom.R === R && !R.rank) { R.rank = { items: [], error: e.message }; if (R.tab === "rank") SpaceMore.paintRank($("spr-pane")); } }
  },
  paintRank(box) {
    const R = SpaceRoom.R; if (!R || !box) return;
    const sc = R.rankS || "room", d = R.rank, per = R.rankP;
    const scopes = [["room", "В комнате"], ["rooms", "Комнаты"], ["hosts", "Ведущие"], ["active", "Активные"]];
    const seg0 = `<div class="spk-seg sp2-sc">${scopes.map(([k, n]) => `<button class="${sc === k ? "on" : ""}" data-rs="${k}" type="button">${esc(T(n))}</button>`).join("")}</div>`;
    const periods = sc === "room" ? [["day", "Сегодня"], ["week", "Неделя"], ["month", "Месяц"], ["all", "Всё время"]] : [["week", "Неделя"], ["month", "Месяц"]];
    const cur = sc === "room" ? per : R.topP || "week";
    const seg = `<div class="spk-seg">${periods.map(([k, n]) => `<button class="${cur === k ? "on" : ""}" ${sc === "room" ? `data-rp="${k}"` : `data-tp="${k}"`} type="button">${esc(T(n))}</button>`).join("")}</div>`;
    const ach = `<button class="sp2-achb" data-ach="${App.user.id}" type="button"><i>${SPI.medal}</i><span><b>${esc(T("Мои достижения"))}</b><small>${esc(T("Уровни, цели и история наград"))}</small></span><u>›</u></button>`;
    let body;
    if (sc !== "room") body = SpaceUI.topBody();
    else if (!d) body = `<div class="spr-empty"><span>${esc(T("Загрузка…"))}</span></div>`;
    else if (!d.items.length) body = `<div class="spr-empty">${SPI.trophy}<span>${esc(d.error || T("Пока никто не набрал очков. Пишите в чат, добавляйте музыку, голосуйте и играйте — рейтинг оживёт."))}</span></div>`;
    else {
      const bg = d.badges || {}, lead = d.items[0].pts || 1;
      const badge = (uid) => [["chat", "💬", "Болтун"], ["dj", "🎧", "DJ"], ["game", "🏆", "Чемпион игр"], ["react", "🔥", "Душа компании"], ["time", "⏱", "Постоянный гость"]].filter((x) => bg[x[0]] === uid).map((x) => `<i title="${esc(T(x[2]))}">${x[1]}</i>`).join("");
      const prof = (uid) => (d.users || {})[uid] || SpaceRoom.uprof(uid);
      const pod = d.items.slice(0, 3);
      const order = pod.length === 3 ? [pod[1], pod[0], pod[2]] : pod.length === 2 ? [pod[1], pod[0]] : pod;
      const podium = `<div class="spk-pod n${pod.length}">${order.map((x) => { const pos = d.items.indexOf(x) + 1; return `<div class="spk-p p${pos}" data-u="${x.uid}"><span class="spk-pa">${avatar(prof(x.uid), "lg")}<b>${pos === 1 ? "👑" : pos}</b></span><em>${esc(x.uid === App.user.id ? T("Вы") : dispName(prof(x.uid)))}</em><small>${x.pts} ${esc(T("очк."))}</small></div>`; }).join("")}</div>`;
      const live = new Set(Object.keys(R.users).map(Number));
      const rows = d.items.map((x, i) => {
        const lv = spLevel(x.pts), me = x.uid === App.user.id;
        return `<button class="spk-r${me ? " me" : ""}" data-u="${x.uid}" type="button"><span class="spk-n">${i + 1}</span><span class="spk-a">${avatar(prof(x.uid), "sm")}${live.has(x.uid) ? `<i class="sp-dot"></i>` : ""}</span><span class="spk-t"><b>${esc(me ? T("Вы") : dispName(prof(x.uid)))}${badge(x.uid)}</b><small>${esc(T(lv[1]))} · 💬${x.msgs} 🎵${x.tracks} 🎲${x.games}${x.wins ? " 🏆" + x.wins : ""}</small><u><i style="width:${Math.max(4, Math.round((x.pts / lead) * 100))}%"></i></u></span><em>${x.pts}</em></button>`;
      }).join("");
      const mine = d.me ? `<div class="spk-me"><span>${SPI.trophy}</span><div><b>${esc(T("Ваше место"))}: #${d.me.pos}</b><small>${d.me.pts} ${esc(T("очк."))} · ${esc(T(spLevel(d.me.pts)[1]))}</small></div></div>` : `<div class="spk-me dim"><span>${SPI.trophy}</span><div><b>${esc(T("Вас пока нет в рейтинге"))}</b><small>${esc(T("Напишите в чат или сыграйте — очки пойдут сразу"))}</small></div></div>`;
      body = `${mine}${podium}<div class="spk-list">${rows}</div><div class="spk-how"><b>${esc(T("Как считаются очки"))}</b><small>${esc(T("Сообщение — 2, трек — 10, голос — 3, реакция — 1, игра — 5, победа — 25, каждая минута в комнате — 1."))}</small></div>`;
    }
    const head = { room: ["SPACE RANK", "Самые активные участники пространства"], rooms: ["TOP ROOMS", "Самые живые комнаты Dicegram"], hosts: ["TOP HOSTS", "Лучшие ведущие — владельцы самых активных комнат"], active: ["TOP PEOPLE", "Самые активные люди во всех открытых комнатах"] }[sc];
    box.innerHTML = `<div class="spk-head"><b>${head[0]}</b><small>${esc(T(head[1]))}</small></div>${seg0}${seg}${ach}${body}`;
  },
  paintQueue: ((orig) => function (box) {
    const R = SpaceRoom.R;
    if (R.qv === "h") {
      const seg = `<div class="spq-seg"><button data-qs="q" type="button">${SPI.list}<span>${esc(T("Очередь"))}</span></button><button data-qs="p" type="button">${SPI.plist}<span>${esc(T("Плейлисты"))}</span></button><button class="on" data-qs="h" type="button">${SPI.history}<span>${esc(T("История"))}</span></button></div>`;
      box.innerHTML = seg + SpaceUI.histBody(); return;
    }
    orig.call(SpaceMore, box);
    const seg = box.querySelector(".spq-seg"); if (seg) seg.insertAdjacentHTML("beforeend", `<button data-qs="h" type="button">${SPI.history}<span>${esc(T("История"))}</span></button>`);
  })(SpaceMore.paintQueue),
});

// ───────────── клики, сообщения сервера, громкость ─────────────
Object.assign(SpaceUI, {
  click(e) {
    const R = SpaceRoom.R; if (!R) return false;
    const T_ = e.target;
    let n;
    if ((n = T_.closest("[data-stk]"))) { const s = $("spr-stk"); if (s) s.hidden = true; SpaceUI.sendSticker(n.dataset.stk); return true; }
    if ((n = T_.closest("[data-mn]"))) {
      const inp = $("spr-in"); if (!inp) return true;
      const pos = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
      const pre = inp.value.slice(0, pos).replace(/@[A-Za-z0-9_]{0,31}$/, "@" + n.dataset.mn + " ");
      inp.value = pre + inp.value.slice(pos); R.draft = inp.value; inp.focus(); inp.setSelectionRange(pre.length, pre.length);
      $("spr-send").disabled = !inp.value.trim(); SpaceUI.suggest(); return true;
    }
    if ((n = T_.closest(".spm-rx [data-rx]"))) { const row = n.closest(".spm[data-id]"); if (row) { haptic(); SpaceUI.react(+row.dataset.id, n.dataset.rx); } return true; }
    if ((n = T_.closest(".spm-q[data-goto]"))) { SpaceUI.goto(+n.dataset.goto); return true; }
    if ((n = T_.closest("img[data-img]"))) { const m = R.chat.find((x) => x.id === +n.dataset.img); if (m && m.src) { try { Viewer.open({ url: m.src, mime: "image/jpeg", name: "" }); } catch (er) {} } return true; }
    if ((n = T_.closest(".spm-a[data-av]"))) { const u = +n.dataset.av; if (u) { haptic(); SpaceUI.mini(u); } return true; }
    if ((n = T_.closest(".spp[data-u]"))) { haptic(); SpaceUI.mini(+n.dataset.u); return true; }
    if ((n = T_.closest('[data-qs="h"]'))) { R.qv = "h"; SpaceRoom.paintPane(); if (!R.hist || !R.hist.done) SpaceUI.loadHist(); else SpaceUI.loadHist(); return true; }
    if ((n = T_.closest("[data-rs]"))) { R.rankS = n.dataset.rs; if (R.rankS === "room") { R.rank = null; SpaceMore.loadRank(); } else { R.top = null; SpaceUI.loadTop(); } SpaceMore.paintRank($("spr-pane")); return true; }
    if ((n = T_.closest("[data-tp]"))) { R.topP = n.dataset.tp; R.top = null; SpaceMore.paintRank($("spr-pane")); SpaceUI.loadTop(); return true; }
    if ((n = T_.closest("[data-top-room]"))) { const x = ((R.top && R.top.items) || []).find((i) => i.space && i.space.id === +n.dataset.topRoom); if (x) SpaceUI.openOther(x.space); return true; }
    if ((n = T_.closest("[data-top-user]"))) { const x = ((R.top && R.top.items) || []).find((i) => i.uid === +n.dataset.topUser); if (x) { try { UserProfile.open(x.user); } catch (er) {} } return true; }
    if ((n = T_.closest("[data-ach]"))) { SpaceUI.achievements(+n.dataset.ach); return true; }
    const a = T_.closest("[data-a]"); if (!a || a.disabled) return false;
    switch (a.dataset.a) {
      case "invite": haptic(); SpaceExtra.invite(); return true;
      case "addvideo": haptic(); SpaceExtra.addTrack({ kind: "video" }); return true;
      case "unblockv": SpVoice.unblock(); return true;
      case "vfx": haptic(); SpVoice.voiceMenu(); return true;
      case "gotoq": haptic(); SpaceRoom.setTab("queue"); return true;
      case "gopin": if (e.target.closest("[data-a=unpin]")) return false; if (R.info.pin) SpaceUI.goto(R.info.pin.id); return true;
      case "unpin": if (R.info.pin) SpaceUI.pin(R.info.pin.id, false); return true;
      case "unreply": SpaceUI.setReply(null); return true;
      case "attach": haptic(); SpaceUI.sendPhoto(); return true;
      case "stk": { haptic(); const s = $("spr-stk"); if (s) s.hidden = !s.hidden; return true; }
    }
    return false;
  },
});
SpaceRoom.click = ((orig) => async function (e) { if (SpaceUI.click(e)) return; return orig.call(SpaceRoom, e); })(SpaceRoom.click);
SpaceRoom.onWS = ((orig) => function (d) {
  const R = SpaceRoom.R; if (!R || d.space !== R.id) return;
  if (d.op === "chat_rx") return SpaceUI.onRx(d);
  if ((d.op === "info" || d.op === "state") && d.info && !d.info.pin) delete R.info.pin;       // Object.assign не умеет «убрать» ключ
  orig.call(SpaceRoom, d);
  if (d.op === "info" || d.op === "state") SpaceUI.paintPin();
  if (d.op === "role" || d.op === "member") { SpaceRoom.paintHead(); SpaceUI.paintPin(); }
})(SpaceRoom.onWS);
SpaceExtra.menu = () => SpaceUI.menu();
SpaceRoom.volMenu = async function () {
  const R = SpaceRoom.R; if (!R) return;
  const duck = SpVoice.duckOn();
  const v = await UI.sheet({ title: T("Громкость музыки"), text: T("Это только у вас — остальные слышат как раньше."),
    actions: [{ label: R.muted ? T("Включить звук") : T("Выключить звук"), value: "mute" }, { label: "100%", value: 1 }, { label: "70%", value: 0.7 }, { label: "40%", value: 0.4 }, { label: "15%", value: 0.15 },
      { label: T("Приглушать, когда говорят") + ": " + T(duck ? "Вкл" : "Выкл"), value: "duck" }], cancel: T("Закрыть") });
  if (v == null) return;
  if (v === "duck") { try { Prefs.set("sp_duck", !duck); } catch (e) {} R.duck = 1; return; }
  if (v === "mute") R.muted = !R.muted; else { R.vol = v; R.muted = false; }
  try { localStorage.setItem("sp_vol", String(R.vol)); localStorage.setItem("sp_muted", R.muted ? "1" : "0"); } catch (e) {}
  if (R.pl.M) R.pl.M.vol();
  SpaceRoom.paintDock(); SpaceRoom.paintPlayer();
};
// ползунок громкости в плеере
document.addEventListener("input", (e) => {
  if (!e.target || e.target.id !== "spr-vol" || !SpaceRoom.R) return;
  const R = SpaceRoom.R, v = +e.target.value;
  R.vol = v; R.muted = false;
  e.target.style.setProperty("--p", Math.round(v * 100) + "%");
  try { localStorage.setItem("sp_vol", String(v)); localStorage.setItem("sp_muted", "0"); } catch (er) {}
  if (R.pl.M) R.pl.M.vol();
  const ic = document.querySelector(".sp2-vb"); if (ic) ic.innerHTML = v === 0 ? SPI.volOff : SPI.vol;
  SpaceRoom.paintDock();
});
