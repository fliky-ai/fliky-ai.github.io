// admin_center.js — Admin Center: рабочее место персонала Dicegram вместо группы admin-panel.
// Страницы: панель, пользователи, боты, жалобы, группы и каналы, аналитика, персонал (роли и права), чат персонала, история, система, правила.
// Всё, что можно делать, решает сервер по роли, правам и лимитам (/api/ac/*); здесь только показ и подтверждения.
const AC = {
  el: null, me: null, page: "dash", ver: 0, theme: "", layers: [], chatT: 0, _chatLast: 0,
  PAGES: [
    { k: "dash", t: "Панель", ic: "stats" },
    { k: "users", t: "Пользователи", ic: "user", perm: "users.view" },
    { k: "reports", t: "Жалобы", ic: "info", perm: "reports.view" },
    { k: "groups", t: "Группы и каналы", ic: "layers", perm: "groups.view" },
    { k: "bots", t: "Боты", ic: "bot", perm: "bots.view" },
    { k: "analytics", t: "Аналитика", ic: "stats", perm: "analytics.view" },
    { k: "staff", t: "Персонал", ic: "shield", perm: "staff.view" },
    { k: "chat", t: "Чат персонала", ic: "chat", perm: "chat.staff" },
    { k: "history", t: "История", ic: "clock", perm: "history.view" },
    { k: "system", t: "Система", ic: "zap", perm: "system.manage" },
    { k: "rules", t: "Правила", ic: "doc" },
  ],
  has(p) { return !p || (AC.me && AC.me.perms.includes(p)); },
  pages() { return AC.PAGES.filter((p) => AC.has(p.perm)); },
  ic(n) { return (SI[n] || SI.info).replace("<svg ", '<svg width="22" height="22" '); },
  when(ts) { try { return new Date(ts * 1000).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } },
  ago(ts) { if (!ts) return "—"; const s = Date.now() / 1000 - ts; return s < 90 ? T("только что") : s < 3600 ? Math.round(s / 60) + " " + T("мин.") : s < 86400 ? Math.round(s / 3600) + " " + T("ч.") : Math.round(s / 86400) + " " + T("дн."); },
  role(k) { const r = (AC.me && AC.me.roles || []).find((x) => x.k === k); return r ? T(r.name) : k; },
  badge(k) { return k ? `<span class="ac-rb r-${k}">${esc(AC.role(k))}</span>` : ""; },
  av(u, c = "sm") { return avatar({ id: u.id, name: u.name, avatar: u.avatar, bot: u.bot }, c); },
  // какие роли может назначать текущий сотрудник: только ниже своей; главный админ — до старшего модератора; основателя назначить нельзя
  assignable() { return (AC._sd ? AC._sd.roles : AC.me.roles).filter((r) => r.rank < AC.me.rank && r.k !== "founder" && (AC.me.rank > 3 || r.rank < 3)); },
  num(n) { return Charts.k(n); },
  async call(path, body) {
    try { return await api(path, body === undefined ? {} : { method: "POST", body }); }
    catch (e) { toast(e.message); throw e; }
  },

  // ───── открыть / закрыть ─────
  async open(page) {
    if (AC.el) return;
    let me;
    try { me = await api("/api/ac/me"); } catch (e) { return toast(e.message); }
    AC.me = me; AC.ver++;
    try { AC.theme = localStorage.getItem("ac_theme") || ""; } catch (e) { AC.theme = ""; }
    const el = document.createElement("section");
    el.id = "ac"; el.className = "page ac"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<aside class="ac-side"></aside><div class="ac-main"><header class="ac-head"><button class="icon-btn" data-ac="back" aria-label="${esc(T("Назад"))}">${SI.back.replace("<svg ", '<svg width="22" height="22" ')}</button>
      <div class="ac-title"></div><div class="ac-hacts"><span class="ac-me"></span><button class="icon-btn" data-ac="theme" aria-label="${esc(T("Тема"))}"></button></div></header>
      <div class="ac-body scroll"></div><nav class="ac-bot"></nav></div>`;
    document.body.appendChild(el);
    AC.el = el;
    el.addEventListener("click", AC.click);
    AC.paintTheme();
    const first = me.need_ack ? "rules" : (page && AC.pages().some((p) => p.k === page) ? page : "dash");
    AC.nav(first, true);
    void el.offsetWidth;
    Nav.open("ac", () => { AC.stop(); AC.layers.forEach((x) => x.remove()); AC.layers = []; const e = AC.el; AC.el = null; if (e) setTimeout(() => e.remove(), 320); });
  },
  close() { if (AC.el) Nav.back(); },
  stop() { clearInterval(AC.chatT); AC.chatT = 0; },
  gone() { toast(T("Доступ в Admin Center закрыт")); AC.close(); },

  paintTheme() {
    const el = AC.el; if (!el) return;
    el.dataset.t = AC.theme;
    const b = el.querySelector('[data-ac="theme"]');
    if (b) b.innerHTML = AC.theme === "dark" ? SI.moon : AC.theme === "light" ? SI.sun : SI.palette;
    if (b) b.title = T(AC.theme === "dark" ? "Тёмная" : AC.theme === "light" ? "Светлая" : "Как в приложении");
  },

  paintNav() {
    const ps = AC.pages(), el = AC.el;
    el.querySelector(".ac-side").innerHTML = `<div class="ac-brand">${SI.shield.replace("<svg ", '<svg width="24" height="24" ')}<b>Admin Center</b></div>` +
      ps.map((p) => `<button class="ac-nv${AC.page === p.k ? " on" : ""}" data-ac="nav" data-v="${p.k}">${AC.ic(p.ic)}<span>${esc(T(p.t))}</span></button>`).join("") +
      `<div class="ac-who">${AC.badge(AC.me.role)}<small>${esc((AC.me.me && AC.me.me.name) || "")}</small></div>`;
    const main = ps.slice(0, 4), rest = ps.slice(4), inMore = rest.some((p) => p.k === AC.page);
    el.querySelector(".ac-bot").innerHTML = main.map((p) => `<button class="${AC.page === p.k ? "on" : ""}" data-ac="nav" data-v="${p.k}">${AC.ic(p.ic)}<span>${esc(T(p.t.split(" ")[0]))}</span></button>`).join("") +
      (rest.length ? `<button class="${inMore ? "on" : ""}" data-ac="more">${SI.menu.replace("<svg ", '<svg width="22" height="22" ')}<span>${esc(T("Ещё"))}</span></button>` : "");
    el.querySelector(".ac-me").innerHTML = AC.badge(AC.me.role);
    const cur = ps.find((p) => p.k === AC.page);
    el.querySelector(".ac-title").textContent = T(cur ? cur.t : "Admin Center");
  },

  async nav(k, quiet) {
    if (AC.me.need_ack && k !== "rules") k = "rules";
    AC.stop(); AC.page = k; AC._pg = (AC._pg || 0) + 1;
    AC.paintNav();
    const body = AC.el.querySelector(".ac-body");
    body.scrollTop = 0;
    body.innerHTML = `<div class="empty"><div class="spin"></div></div>`;
    const f = AC["p_" + k];
    try { await f.call(AC, body, AC._pg); } catch (e) { if (AC._pg && body.isConnected) body.innerHTML = `<div class="empty"><b>${esc(e.message || T("Ошибка"))}</b></div>`; }
  },
  stale(tok) { return !AC.el || tok !== AC._pg; },

  click(e) {
    const el = e.target.closest("[data-ac]"); if (!el) return;
    const a = el.dataset.ac, v = el.dataset.v;
    if (a === "back") return AC.close();
    if (a === "nav") return AC.nav(v);
    if (a === "theme") { AC.theme = AC.theme === "" ? "dark" : AC.theme === "dark" ? "light" : ""; try { localStorage.setItem("ac_theme", AC.theme); } catch (er) {} return AC.paintTheme(); }
    if (a === "more") return AC.more();
    const f = AC.act[a]; if (f) f(el, v, e);
  },
  async more() {
    const ps = AC.pages().slice(4);
    const v = await UI.sheet({ title: "Admin Center", actions: ps.map((p) => ({ label: T(p.t), value: p.k })) });
    if (v) AC.nav(v);
  },

  // ───── слои поверх страницы (карточка пользователя и т.п.) ─────
  layer(title, html, onClose) {
    const l = document.createElement("div");
    l.className = "ac-layer";
    l.innerHTML = `<header class="ac-head"><button class="icon-btn" data-l="x">${SI.back.replace("<svg ", '<svg width="22" height="22" ')}</button><div class="ac-title">${esc(title)}</div></header><div class="ac-lb scroll">${html}</div>`;
    AC.el.appendChild(l);
    AC.layers.push(l);
    requestAnimationFrame(() => l.classList.add("on"));
    let closed = false;
    const off = Nav.layer(() => { if (closed) return; closed = true; l.classList.remove("on"); AC.layers = AC.layers.filter((x) => x !== l); setTimeout(() => l.remove(), 260); if (onClose) onClose(); });
    l.querySelector('[data-l="x"]').onclick = () => off();
    l.close = off; l.body = l.querySelector(".ac-lb");
    return l;
  },

  // окно с полями: [{k, label, type: "text"|"area"|"num"|"pick", ph, value, opts:[[v, label]]}] → {k: значение} или null
  ask({ title, text, fields = [], ok = "Готово", danger }) {
    return new Promise((res) => {
      const m = document.createElement("div");
      m.className = "ac-modal";
      m.innerHTML = `<div class="ac-mc" role="dialog"><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ""}${fields.map((f) => {
        if (f.type === "pick") return `<label>${esc(f.label)}</label><div class="ac-pick" data-k="${f.k}">${f.opts.map((o) => `<button type="button" class="${String(o[0]) === String(f.value) ? "on" : ""}" data-v="${esc(o[0])}">${esc(o[1])}</button>`).join("")}</div>`;
        if (f.type === "area") return `<label>${esc(f.label)}</label><textarea data-k="${f.k}" rows="3" maxlength="300" placeholder="${esc(f.ph || "")}">${esc(f.value || "")}</textarea>`;
        return `<label>${esc(f.label)}</label><input data-k="${f.k}" type="${f.type === "num" ? "number" : "text"}" ${f.type === "num" ? 'inputmode="numeric"' : ""} placeholder="${esc(f.ph || "")}" value="${esc(f.value ?? "")}" autocomplete="off">`;
      }).join("")}<div class="ac-mr"><button data-m="no">${esc(T("Отмена"))}</button><button data-m="ok" class="${danger ? "danger" : "accent"}">${esc(ok)}</button></div></div>`;
      (AC.el || document.body).appendChild(m);
      requestAnimationFrame(() => m.classList.add("on"));
      const fin = (v) => { m.classList.remove("on"); setTimeout(() => m.remove(), 200); res(v); };
      m.addEventListener("click", (e) => {
        const pk = e.target.closest(".ac-pick button");
        if (pk) { pk.parentNode.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === pk)); return; }
        const b = e.target.closest("[data-m]");
        if (b) {
          if (b.dataset.m === "no") return fin(null);
          const o = {};
          m.querySelectorAll("[data-k]").forEach((x) => { o[x.dataset.k] = x.classList.contains("ac-pick") ? (x.querySelector("button.on") || {}).dataset?.v : x.value.trim(); });
          return fin(o);
        }
        if (e.target === m) fin(null);
      });
      setTimeout(() => { const i = m.querySelector("input,textarea"); if (i) try { i.focus(); } catch (e) {} }, 240);
    });
  },

  act: {},
  list(items, row, empty) { return items.length ? `<div class="ac-list">${items.map(row).join("")}</div>` : `<div class="empty">${esc(T(empty || "Ничего не найдено"))}</div>`; },
  tile(n, t, go, cls = "") { return `<button class="ac-tile ${cls}" ${go ? `data-ac="nav" data-v="${go}"` : "disabled"}><b>${AC.num(n)}</b><span>${esc(T(t))}</span></button>`; },

  // ───── Панель ─────
  async p_dash(box, tok) {
    const d = await api("/api/ac/dash"); if (AC.stale(tok)) return;
    const S = d.series;
    box.innerHTML = `<div class="ac-wrap"><div class="ac-tiles">
      ${AC.tile(d.users, "Пользователей", AC.has("users.view") ? "users" : "")}${AC.tile(d.new24, "Новых за сутки", AC.has("users.view") ? "users" : "")}${AC.tile(d.online, "Сейчас онлайн")}
      ${AC.tile(d.msgs24, "Сообщений за сутки")}${AC.tile(d.reports, "Открытых жалоб", AC.has("reports.view") ? "reports" : "", d.reports ? "hot" : "")}${AC.tile(d.banned, "Заблокировано", AC.has("users.view") ? "users" : "")}
      ${AC.tile(d.premium, "С Premium")}${AC.tile(d.groups + d.channels, "Групп и каналов", AC.has("groups.view") ? "groups" : "")}${AC.tile(d.bots, "Ботов", AC.has("bots.view") ? "bots" : "")}</div>
      <div class="ac-grid2"><div class="ac-card"><div class="ac-ch"><b>${esc(T("Новые пользователи"))}</b><small>${esc(T("14 дней"))}</small></div><div id="ac-g1"></div></div>
      <div class="ac-card"><div class="ac-ch"><b>${esc(T("Сообщения"))}</b><small>${esc(T("14 дней"))}</small></div><div id="ac-g2"></div></div></div>
      ${d.log ? `<div class="ac-card"><div class="ac-ch"><b>${esc(T("Последние действия персонала"))}</b>${AC.has("history.view") ? `<button class="ac-link" data-ac="nav" data-v="history">${esc(T("Вся история"))}</button>` : ""}</div>${AC.list(d.log, (x) => `<div class="ac-row"><span class="tx"><b>${esc(x.action)}</b><small>${esc(x.who)}${x.detail ? " · " + esc(x.detail) : ""}</small></span><em>${esc(AC.when(x.ts))}</em></div>`, "Пока пусто")}</div>` : ""}</div>`;
    Charts.mount(box.querySelector("#ac-g1"), "bars", { labels: S.days, series: [{ name: T("Регистрации"), values: S.reg, c: 1 }] });
    Charts.mount(box.querySelector("#ac-g2"), "line", { labels: S.days, series: [{ name: T("Сообщения"), values: S.msg, c: 1 }], zero: true });
  },

  // ───── Пользователи ─────
  async p_users(box, tok) {
    const st = AC._u = AC._u || { q: "", f: "all" };
    box.innerHTML = `<div class="ac-wrap"><div class="ac-tools"><input class="ac-search" placeholder="${esc(T("Имя, @username, id или номер"))}" value="${esc(st.q)}" autocomplete="off">
      <div class="ac-chips">${[["all", "Все"], ["new", "Новые"], ["banned", "Заблокированные"], ["premium", "Premium"], ["staff", "Персонал"]].map(([k, l]) => `<button class="${st.f === k ? "on" : ""}" data-ac="uf" data-v="${k}">${esc(T(l))}</button>`).join("")}</div></div>
      <div class="ac-res"></div></div>`;
    const inp = box.querySelector(".ac-search");
    let tm = 0;
    inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { st.q = inp.value.trim(); AC.loadUsers(true); }, 320); };
    AC.loadUsers(true);
  },
  async loadUsers(reset) {
    const st = AC._u, res = AC.el && AC.el.querySelector(".ac-res"); if (!res) return;
    if (reset) { st.page = 0; res.innerHTML = `<div class="empty"><div class="spin"></div></div>`; }
    const my = st.seq = (st.seq || 0) + 1;
    let d; try { d = await api(`/api/ac/users?q=${encodeURIComponent(st.q)}&f=${st.f}&page=${st.page}`); } catch (e) { if (res.isConnected) res.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (my !== st.seq || !res.isConnected) return;
    const rows = d.items.map((x) => AC.urow(x)).join("");
    if (reset) res.innerHTML = d.items.length ? `<div class="ac-cnt">${esc(T("Найдено: {0}", d.total))}</div><div class="ac-list">${rows}</div>` : `<div class="empty">${esc(T("Никого не найдено"))}</div>`;
    else res.querySelector(".ac-list").insertAdjacentHTML("beforeend", rows);
    res.querySelector(".ac-more")?.remove();
    if (d.more) res.insertAdjacentHTML("beforeend", `<button class="ac-more" data-ac="umore">${esc(T("Показать ещё"))}</button>`);
  },
  urow(x) {
    const tags = (x.staff ? AC.badge(x.staff) : "") + (x.banned ? `<span class="ac-tg bad">${esc(T(x.temp ? "бан до " + new Date(x.temp * 1000).toLocaleDateString() : "заблокирован"))}</span>` : "") + (x.deleted ? `<span class="ac-tg">${esc(T("удалён"))}</span>` : "") + (x.premium ? `<span class="ac-tg pr">Premium</span>` : "");
    return `<button class="ac-row u" data-ac="user" data-v="${x.id}">${AC.av(x)}<span class="tx"><b>${esc(x.name)}${x.username ? ` <small>@${esc(x.username)}</small>` : ""}</b><small>${esc(x.number)} · id ${x.id} · ${esc(x.online ? T("онлайн") : x.last_seen ? AC.ago(x.last_seen) : T("давно"))}</small></span><span class="ac-tgs">${tags}</span></button>`;
  },

  async userCard(id) {
    const l = AC.layer(T("Пользователь"), `<div class="empty"><div class="spin"></div></div>`);
    const draw = async () => {
      let d; try { d = (await api("/api/ac/user/" + id)).user; } catch (e) { l.body.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
      const c = d.can, B = (k, ic, t, cls = "") => c[k] ? `<button class="ac-act ${cls}" data-u="${k}">${AC.ic(ic)}<span>${esc(T(t))}</span></button>` : "";
      l.body.innerHTML = `<div class="ac-wrap"><div class="ac-uh">${AC.av(d, "xl")}<div><h2>${esc(d.name)}</h2><small>${d.username ? "@" + esc(d.username) + " · " : ""}id ${d.id}</small>
        <div class="ac-tgs">${d.staff ? AC.badge(d.staff) : ""}${d.banned ? `<span class="ac-tg bad">${esc(T(d.temp ? "бан до " + new Date(d.temp * 1000).toLocaleString() : "заблокирован"))}</span>` : ""}${d.premium ? `<span class="ac-tg pr">Premium</span>` : ""}${d.vtier ? `<span class="ac-tg">✓ ${esc(d.vtier)}</span>` : ""}${d.bot ? `<span class="ac-tg">${esc(T("бот"))}</span>` : ""}</div></div></div>
        <div class="ac-kv"><div><b>${esc(d.number || "—")}</b><span>${esc(T("номер"))}</span></div><div><b>${AC.num(d.msgs)}</b><span>${esc(T("сообщений"))}</span></div><div><b>${d.stars}</b><span>⭐</span></div><div><b>${d.chats}</b><span>${esc(T("своих чатов"))}</span></div>
          <div class="${d.warns ? "w" : ""}"><b>${d.warns}</b><span>${esc(T("предупреждений"))}</span></div><div class="${d.reports_on ? "w" : ""}"><b>${d.reports_on}</b><span>${esc(T("жалоб на него"))}</span></div></div>
        ${d.bio ? `<div class="ac-note">${esc(d.bio)}</div>` : ""}${d.bot_owner ? `<div class="ac-note">${esc(T("Владелец бота"))}: ${esc(d.bot_owner)}</div>` : ""}
        <div class="ac-acts">${d.banned ? B("users.unban", "check", "Разблокировать", "ok") : B("users.ban_temp", "x", "Заблокировать", "bad")}${B("users.warn", "info", "Предупредить")}${B("users.clear", "trash", "Очистить сообщения", "bad")}
          ${B("users.verify", "check", "Галочка")}${B("users.grant", "gift", "Выдать ⭐ / Premium")}${B("users.delete", "trash", "Удалить аккаунт", "bad")}</div>
        ${d.protected ? `<div class="ac-note">${esc(T("Служебный аккаунт защищён: действия недоступны."))}</div>` : ""}
        ${d.warn_list.length ? `<div class="ac-card"><div class="ac-ch"><b>${esc(T("Предупреждения"))}</b></div>${AC.list(d.warn_list, (x) => `<div class="ac-row"><span class="tx"><b>${esc(x.reason)}</b><small>${esc(x.by)}</small></span><em>${esc(AC.when(x.ts))}</em></div>`)}</div>` : ""}
        <div class="ac-card"><div class="ac-ch"><b>${esc(T("История действий"))}</b></div>${AC.list(d.history, (x) => `<div class="ac-row"><span class="tx"><b>${esc(x.action)}</b><small>${esc(x.who)}${x.detail ? " · " + esc(x.detail) : ""}</small></span><em>${esc(AC.when(x.ts))}</em></div>`, "Действий над этим аккаунтом не было")}</div></div>`;
      l.body.onclick = (e) => { const b = e.target.closest("[data-u]"); if (b) AC.userAct(b.dataset.u, d, draw); };
    };
    draw();
  },
  async userAct(k, d, redraw) {
    const R = { text: "area", label: T("Причина (сохранится в истории)"), k: "reason", ph: T("Например: рассылка спама в личных сообщениях") };
    const run = async (path, body, okMsg) => { try { await AC.call(path, body); toast(T(okMsg)); await redraw(); if (AC.page === "users") AC.loadUsers(true); } catch (e) {} };
    const P = "/api/ac/user/" + d.id + "/";
    if (k === "users.warn") { const o = await AC.ask({ title: T("Предупредить пользователя"), text: T("Он получит личное сообщение от Dicegram Support."), fields: [{ ...R, type: "area" }], ok: T("Отправить") }); if (o) run(P + "warn", o, "Предупреждение отправлено"); }
    else if (k === "users.ban_temp") {
      const perm = AC.has("users.ban_perm");
      const opts = [[1, "1 час"], [6, "6 часов"], [24, "Сутки"], [72, "3 дня"], [168, "Неделя"], [720, "30 дней"]].concat(perm ? [[0, "Навсегда"]] : []);
      const o = await AC.ask({ title: T("Заблокировать"), text: T("Все сеансы завершатся, профиль станет «Удалённый аккаунт»."), fields: [{ type: "pick", k: "hours", label: T("Срок"), value: 24, opts: opts.map(([v, l]) => [v, T(l)]) }, { ...R, type: "area" }], ok: T("Заблокировать"), danger: true });
      if (o) run(P + "ban", { hours: +o.hours, reason: o.reason }, "Заблокирован");
    }
    else if (k === "users.unban") { const o = await AC.ask({ title: T("Разблокировать?"), fields: [{ type: "area", k: "reason", label: T("Комментарий"), ph: "" }], ok: T("Разблокировать") }); if (o) run(P + "unban", o, "Разблокирован"); }
    else if (k === "users.clear") { const o = await AC.ask({ title: T("Удалить ВСЕ сообщения?"), text: T("Текст, файлы, голосовые и реакции исчезнут у всех. Отменить нельзя."), fields: [{ ...R, type: "area" }], ok: T("Удалить"), danger: true }); if (o) run(P + "clear", o, "Сообщения удалены"); }
    else if (k === "users.delete") { const o = await AC.ask({ title: T("Удалить аккаунт полностью?"), text: T("Профиль и сообщения будут стёрты, номер освободится. Отменить нельзя."), fields: [{ ...R, type: "area" }], ok: T("Удалить аккаунт"), danger: true }); if (o) run(P + "delete", o, "Аккаунт удалён"); }
    else if (k === "users.verify") {
      const top = AC.me.rank >= 4;
      const v = await UI.sheet({ title: T("Отметка"), actions: [{ label: "✅ " + T("Синяя галочка"), value: "blue" }].concat(top ? [{ label: "🔷 Major", value: "major" }, { label: "⚫️ Official", value: "official" }] : []).concat([{ label: T("Снять отметку"), value: "none", danger: true }]) });
      if (v) run(P + "verify", { tier: v }, "Готово");
    }
    else if (k === "users.grant") {
      const o = await AC.ask({ title: T("Выдать"), text: T("Лимит вашей роли: до 5000 ⭐ и 90 дней Premium за раз. Выдача записывается в историю."), fields: [{ type: "num", k: "stars", label: T("Звёзды (можно со знаком минус)"), ph: "0" }, { type: "num", k: "premium_days", label: T("Дней Premium"), ph: "0" }, { ...R, type: "area" }], ok: T("Выдать") });
      if (o) run(P + "grant", { stars: +o.stars || 0, premium_days: +o.premium_days || 0, reason: o.reason }, "Выдано");
    }
  },

  // ───── Боты ─────
  async p_bots(box, tok) {
    const d = await api("/api/ac/bots"); if (AC.stale(tok)) return;
    const can = AC.has("bots.manage");
    box.innerHTML = `<div class="ac-wrap">${AC.list(d.items, (x) => `<div class="ac-row u">${AC.av(Object.assign({ bot: 1 }, x))}<button class="tx" data-ac="user" data-v="${x.id}"><b>${esc(x.name)}${x.username ? ` <small>@${esc(x.username)}</small>` : ""}</b><small>${esc(T("Владелец"))}: ${esc(x.owner || "—")} · ${esc(T("диалогов"))}: ${AC.num(x.users)}</small></button>
      <span class="ac-tgs">${x.banned ? `<span class="ac-tg bad">${esc(T("заблокирован"))}</span>` : ""}${!x.enabled ? `<span class="ac-tg">${esc(T("отключён"))}</span>` : ""}</span>
      ${can ? `<button class="ac-sw${x.enabled ? " on" : ""}" data-ac="bot" data-v="${x.id}" aria-label="${esc(T("Включён"))}"><i></i></button>` : ""}</div>`, "Ботов нет")}</div>`;
  },

  // ───── Жалобы ─────
  async p_reports(box, tok) {
    const st = AC._r = AC._r || { f: "open" };
    const d = await api("/api/ac/reports?f=" + st.f); if (AC.stale(tok)) return;
    const ev = AC.has("reports.evidence"), hand = AC.has("reports.handle");
    box.innerHTML = `<div class="ac-wrap"><div class="ac-chips">${[["open", "Открытые"], ["closed", "Закрытые"]].map(([k, l]) => `<button class="${st.f === k ? "on" : ""}" data-ac="rf" data-v="${k}">${esc(T(l))}${k === "open" && d.open ? " (" + d.open + ")" : ""}</button>`).join("")}</div>
      ${AC.list(d.items, (r) => `<div class="ac-card rep"><div class="ac-ch"><b>#${r.id} · ${esc(r.reason)}</b><small>${esc(AC.when(r.ts))}</small></div>
        <div class="ac-kvl"><span>${esc(T("От"))}</span><b>${esc(r.reporter)}</b><span>${esc(T("На"))}</span><b>${esc(r.target)}${r.target_banned ? ` · ${esc(T("заблокирован"))}` : ""}</b></div>
        ${r.text ? `<div class="ac-note">${esc(r.text)}</div>` : ""}${r.status !== "open" ? `<div class="ac-note ok">${esc(r.status)}</div>` : ""}
        <div class="ac-btns">${ev && r.kind === "user" || ev && r.kind === "chat" ? `<button data-ac="rev" data-v="${r.id}">${esc(T("Переписка"))}</button>` : ""}${r.kind === "user" && AC.has("users.view") ? `<button data-ac="user" data-v="${r.target_id}">${esc(T("Профиль"))}</button>` : ""}
          ${hand && r.status === "open" ? `<button class="accent" data-ac="rclose" data-v="${r.id}">${esc(T("Закрыть жалобу"))}</button>` : ""}</div></div>`, st.f === "open" ? "Открытых жалоб нет" : "Закрытых жалоб нет")}</div>`;
  },

  // ───── Группы и каналы ─────
  async p_groups(box, tok) {
    const st = AC._g = AC._g || { q: "", k: "" };
    box.innerHTML = `<div class="ac-wrap"><div class="ac-tools"><input class="ac-search" placeholder="${esc(T("Название, @адрес или #id"))}" value="${esc(st.q)}" autocomplete="off">
      <div class="ac-chips">${[["", "Все"], ["group", "Группы"], ["channel", "Каналы"]].map(([k, l]) => `<button class="${st.k === k ? "on" : ""}" data-ac="gf" data-v="${k}">${esc(T(l))}</button>`).join("")}</div></div><div class="ac-res"></div></div>`;
    const inp = box.querySelector(".ac-search"); let tm = 0;
    inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { st.q = inp.value.trim(); AC.loadGroups(); }, 320); };
    AC.loadGroups();
  },
  async loadGroups() {
    const st = AC._g, res = AC.el && AC.el.querySelector(".ac-res"); if (!res) return;
    const my = st.seq = (st.seq || 0) + 1;
    let d; try { d = await api(`/api/ac/groups?q=${encodeURIComponent(st.q)}&k=${st.k}`); } catch (e) { res.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (my !== st.seq || !res.isConnected) return;
    AC._gl = d.items;
    res.innerHTML = AC.list(d.items, (g) => `<button class="ac-row u" data-ac="group" data-v="${g.id}"><span class="ac-gi">${AC.ic(g.kind === "channel" ? "bell" : "layers")}</span><span class="tx"><b>${esc(g.title || T("Без названия"))}${g.slug ? ` <small>@${esc(g.slug)}</small>` : ""}</b><small>${esc(T(g.kind === "channel" ? "Канал" : "Группа"))} · ${AC.num(g.members)} ${esc(T("участников"))} · ${esc(T("владелец"))}: ${esc(g.owner)}</small></span><span class="ac-tgs">${g.hc ? `<span class="ac-tg">${esc(T("служебная"))}</span>` : ""}${g.verified ? `<span class="ac-tg">✓</span>` : ""}</span></button>`);
  },

  // ───── Аналитика ─────
  async p_analytics(box, tok) {
    const d = await api("/api/ac/analytics"); if (AC.stale(tok)) return;
    box.innerHTML = `<div class="ac-wrap"><div class="ac-tiles">${AC.tile(d.totals.users, "Пользователей")}${AC.tile(d.totals.premium, "С Premium")}${AC.tile(d.totals.msgs, "Сообщений всего")}${AC.tile(d.totals.stars, "⭐ у людей")}</div>
      ${[["reg", "Новые пользователи", "bars"], ["act", "Активные (писали сообщения)", "line"], ["msg", "Сообщения", "line"], ["rep", "Жалобы", "bars"]].map(([k, t]) => `<div class="ac-card"><div class="ac-ch"><b>${esc(T(t))}</b><small>${esc(T("28 дней"))}</small></div><div id="ac-a-${k}"></div></div>`).join("")}</div>`;
    [["reg", "bars"], ["act", "line"], ["msg", "line"], ["rep", "bars"]].forEach(([k, kind]) => Charts.mount(box.querySelector("#ac-a-" + k), kind, { labels: d.days, series: [{ name: T({ reg: "Регистрации", act: "Активные", msg: "Сообщения", rep: "Жалобы" }[k]), values: d[k], c: k === "rep" ? 2 : 1 }], zero: true }));
  },

  // ───── Персонал ─────
  async p_staff(box, tok) {
    const d = AC._sd = await api("/api/ac/staff"); if (AC.stale(tok)) return;
    box.innerHTML = `<div class="ac-wrap">${d.can_manage ? `<button class="pbtn ac-add" data-ac="sadd">${esc(T("Назначить сотрудника"))}</button>` : ""}
      <div class="ac-roles">${d.roles.map((r) => `<button class="ac-role" data-ac="rolemx" data-v="${r.k}">${AC.badge(r.k)}<b>${r.used}<small>/${r.max}</small></b><span>${esc(T("мест занято"))}</span></button>`).join("")}</div>
      ${AC.list(d.items, (x) => `<button class="ac-row u" data-ac="staffcard" data-v="${x.id}">${AC.av(x)}<span class="tx"><b>${esc(x.name)}</b><small>${esc(x.number)} · ${esc(T("действие"))}: ${esc(AC.ago(x.last))}${x.warns ? " · ⚠️ " + x.warns + "/3" : ""}</small></span><span class="ac-tgs">${AC.badge(x.role)}${x.locked * 1000 > Date.now() ? `<span class="ac-tg bad">${esc(T("доступ закрыт"))}</span>` : ""}${!x.ack ? `<span class="ac-tg">${esc(T("не читал правила"))}</span>` : ""}</span></button>`)}</div>`;
  },
  roleMatrix(k) {
    const d = AC._sd, r = d.roles.find((x) => x.k === k), P = Object.fromEntries(d.perms.map((p) => [p.k, p.t]));
    AC.layer(AC.role(k), `<div class="ac-wrap"><div class="ac-card"><div class="ac-ch"><b>${esc(T("Разрешено"))}</b><small>${r.allowed.length}</small></div><div class="ac-pl">${r.allowed.map((p) => `<span class="y">${esc(T(P[p]))}</span>`).join("") || `<small>—</small>`}</div></div>
      <div class="ac-card"><div class="ac-ch"><b>${esc(T("Запрещено"))}</b><small>${r.forbidden.length}</small></div><div class="ac-pl">${r.forbidden.map((p) => `<span class="n">${esc(T(P[p]))}</span>`).join("") || `<small>—</small>`}</div></div>
      <div class="ac-note">${esc(T("Максимум человек на роль: {0}. Руководитель и основатель могут включать и выключать отдельные права конкретному сотруднику.", r.max))}${r.hard.length ? "\n\n" + esc(T("Навсегда закрыто для этой роли: {0}.", r.hard.map((p) => T(P[p])).join(", "))) : ""}</div></div>`);
  },
  async staffCard(id) {
    const d = AC._sd, x = d.items.find((i) => i.id === id); if (!x) return;
    const mine = x.id === (AC.me.me && AC.me.me.id);
    const editable = x.rank < AC.me.rank && !mine;
    const l = AC.layer(x.name, "");
    const grp = {};
    d.perms.forEach((p) => { (grp[p.g] = grp[p.g] || []).push(p); });
    const forb = (d.roles.find((r) => r.k === x.role) || {}).hard || [];
    const draw = () => {
      l.body.innerHTML = `<div class="ac-wrap"><div class="ac-uh">${AC.av(x, "xl")}<div><h2>${esc(x.name)}</h2><small>${esc(x.number)}</small><div class="ac-tgs">${AC.badge(x.role)}${x.warns ? `<span class="ac-tg bad">⚠️ ${x.warns}/3</span>` : ""}</div></div></div>
        ${editable ? `<div class="ac-acts">${d.can_warn ? `<button class="ac-act" data-s="warn">${AC.ic("info")}<span>${esc(T("Выговор"))}</span></button>` : ""}${d.can_manage ? `<button class="ac-act" data-s="role">${AC.ic("shield")}<span>${esc(T("Сменить роль"))}</span></button><button class="ac-act bad" data-s="rm">${AC.ic("x")}<span>${esc(T("Снять с должности"))}</span></button>` : ""}${d.can_perms && x.locked * 1000 > Date.now() ? `<button class="ac-act ok" data-s="unlock">${AC.ic("check")}<span>${esc(T("Вернуть доступ"))}</span></button>` : ""}</div>` : ""}
        ${Object.keys(grp).map((g) => `<div class="ac-card"><div class="ac-ch"><b>${esc(T(g))}</b></div>${grp[g].map((p) => { const on = x.perms.includes(p.k), lock = forb.includes(p.k) || !(editable && d.can_perms); return `<div class="ac-row"><span class="tx"><b>${esc(T(p.t))}</b>${x.ov[p.k] !== undefined ? `<small>${esc(T("изменено вручную"))}</small>` : ""}</span><button class="ac-sw${on ? " on" : ""}${lock ? " lock" : ""}" data-p="${p.k}" ${lock ? "disabled" : ""} aria-label="${esc(T(p.t))}"><i></i></button></div>`; }).join("")}</div>`).join("")}</div>`;
    };
    draw();
    l.body.onclick = async (e) => {
      const sw = e.target.closest("[data-p]");
      if (sw && !sw.disabled) {
        const on = !sw.classList.contains("on");
        try { const r = await AC.call("/api/ac/staff/perms", { uid: x.id, perm: sw.dataset.p, on }); x.perms = r.perms; x.ov = r.ov; draw(); } catch (er) {}
        return;
      }
      const b = e.target.closest("[data-s]"); if (!b) return;
      const k = b.dataset.s, R = { type: "area", k: "reason", label: T("Причина"), ph: "" };
      try {
        if (k === "warn") { const o = await AC.ask({ title: T("Выговор сотруднику"), text: T("Три выговора — автоматическое снятие с должности."), fields: [R], ok: T("Вынести"), danger: true }); if (o) { const r = await AC.call("/api/ac/staff/warn", { uid: x.id, reason: o.reason }); toast(r.removed ? T("Сотрудник снят с должности") : T("Выговор вынесен")); l.close(); AC.nav("staff"); } }
        else if (k === "rm") { const o = await AC.ask({ title: T("Снять с должности?"), text: T("Доступ в Admin Center пропадёт сразу."), fields: [R], ok: T("Снять"), danger: true }); if (o) { await AC.call("/api/ac/staff/remove", { uid: x.id, reason: o.reason }); toast(T("Снят с должности")); l.close(); AC.nav("staff"); } }
        else if (k === "unlock") { await AC.call("/api/ac/staff/unlock", { uid: x.id }); toast(T("Доступ возвращён")); l.close(); AC.nav("staff"); }
        else if (k === "role") { const o = await AC.ask({ title: T("Новая роль"), fields: [{ type: "pick", k: "role", label: T("Роль"), value: x.role, opts: AC.assignable().map((r) => [r.k, r.name]) }], ok: T("Назначить") }); if (o && o.role) { await AC.call("/api/ac/staff/set", { user: "#" + x.id, role: o.role }); toast(T("Роль изменена")); l.close(); AC.nav("staff"); } }
      } catch (er) {}
    };
  },
  async staffAdd() {
    const d = AC._sd;
    const o = await AC.ask({ title: T("Назначить сотрудника"), text: T("Человек получит сообщение и должен будет прочитать правила."), fields: [{ type: "text", k: "user", label: T("Номер, @username или id"), ph: "+88812345678" }, { type: "pick", k: "role", label: T("Роль"), value: "junior", opts: AC.assignable().map((r) => [r.k, `${r.name} (${r.used}/${r.max})`]).reverse() }], ok: T("Назначить") });
    if (!o || !o.user) return;
    try { await AC.call("/api/ac/staff/set", { user: o.user, role: o.role || "junior" }); toast(T("Сотрудник назначен")); AC.nav("staff"); } catch (e) {}
  },

  // ───── Чат персонала ─────
  async p_chat(box, tok) {
    box.innerHTML = `<div class="ac-chat"><div class="ac-enc">${SI.lock.replace("<svg ", '<svg width="14" height="14" ')}<span>${esc(T("Сообщения хранятся на сервере в зашифрованном виде (AES-256-GCM, отдельный ключ) и доступны только персоналу. Это не сквозное шифрование."))}</span></div>
      <div class="ac-msgs"></div><form class="ac-send"><input placeholder="${esc(T("Сообщение персоналу"))}" maxlength="2000" autocomplete="off"><button type="submit" class="accent">${SI.reply.replace("<svg ", '<svg width="20" height="20" ')}</button></form></div>`;
    AC._chatLast = 0; AC._cu = {};
    const msgs = box.querySelector(".ac-msgs");
    await AC.pollChat(true, tok);
    const f = box.querySelector("form"), inp = f.querySelector("input");
    f.onsubmit = async (e) => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = ""; try { await AC.call("/api/ac/chat", { text: t }); AC.pollChat(); } catch (er) { inp.value = t; } };
    AC.chatT = setInterval(() => AC.pollChat(), 9000);
  },
  async pollChat(first, tok) {
    const box = AC.el && AC.el.querySelector(".ac-msgs"); if (!box) return;
    let d; try { d = await api("/api/ac/chat?after=" + AC._chatLast); } catch (e) { return; }
    if (first && AC.stale(tok)) return;
    Object.assign(AC._cu, d.users);
    AC.addMsgs(d.items, first);
  },
  addMsgs(items, first) {
    const box = AC.el && AC.el.querySelector(".ac-msgs"); if (!box || !items.length) return;
    const near = first || box.scrollHeight - box.scrollTop - box.clientHeight < 120, mine = AC.me.me && AC.me.me.id;
    items.forEach((m) => {
      if (m.id <= AC._chatLast) return;
      AC._chatLast = m.id;
      const u = AC._cu[m.uid] || { name: m.name || T("Сотрудник"), role: m.role || "" };
      box.insertAdjacentHTML("beforeend", `<div class="ac-m${m.uid === mine ? " me" : ""}">${m.uid === mine ? "" : `<small>${esc(u.name)} · ${esc(u.role)}</small>`}<div>${esc(m.text)}</div><em>${esc(AC.when(m.ts))}</em></div>`);
    });
    if (near) box.scrollTop = box.scrollHeight;
  },
  onWS(d) {
    if (d.type === "staff_msg" && AC.el && AC.page === "chat") { AC._cu[d.msg.uid] = { name: d.msg.name, role: d.msg.role }; AC.addMsgs([d.msg]); return; }
    if (d.type === "staff") AC.refreshMe();
  },
  async refreshMe() {
    try { const r = await api("/api/me"); App.profile(r.user || r); } catch (e) {}
    if (!AC.el) return;
    try { AC.me = await api("/api/ac/me"); AC.paintNav(); if (AC.me.need_ack) AC.nav("rules"); } catch (e) { AC.gone(); }
  },

  // ───── История ─────
  async p_history(box, tok) {
    const st = AC._h = AC._h || { q: "" };
    box.innerHTML = `<div class="ac-wrap"><div class="ac-tools"><input class="ac-search" placeholder="${esc(T("Поиск по действиям и причинам"))}" value="${esc(st.q)}"></div><div class="ac-res"></div></div>`;
    const inp = box.querySelector(".ac-search"); let tm = 0;
    inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { st.q = inp.value.trim(); AC.loadHist(true); }, 320); };
    AC.loadHist(true);
  },
  async loadHist(reset) {
    const st = AC._h, res = AC.el && AC.el.querySelector(".ac-res"); if (!res) return;
    if (reset) { st.page = 0; res.innerHTML = `<div class="empty"><div class="spin"></div></div>`; }
    const my = st.seq = (st.seq || 0) + 1;
    let d; try { d = await api(`/api/ac/history?q=${encodeURIComponent(st.q)}&page=${st.page}`); } catch (e) { res.innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
    if (my !== st.seq || !res.isConnected) return;
    const rows = d.items.map((x) => `<div class="ac-row"><span class="tx"><b>${esc(x.action)}</b><small>${esc(x.who)} ${AC.badge(x.role)}${x.target ? " → " + esc(x.target) : ""}${x.detail ? " · " + esc(x.detail) : ""}</small></span><em>${esc(AC.when(x.ts))}</em></div>`).join("");
    if (reset) res.innerHTML = d.items.length ? `<div class="ac-list">${rows}</div>` : `<div class="empty">${esc(T("История пуста"))}</div>`;
    else res.querySelector(".ac-list").insertAdjacentHTML("beforeend", rows);
    res.querySelector(".ac-more")?.remove();
    if (d.more) res.insertAdjacentHTML("beforeend", `<button class="ac-more" data-ac="hmore">${esc(T("Показать ещё"))}</button>`);
  },

  // ───── Система ─────
  async p_system(box, tok) {
    const d = await api("/api/ac/system"); if (AC.stale(tok)) return;
    const m = d.maint, w = d.winter;
    box.innerHTML = `<div class="ac-wrap"><div class="ac-card"><div class="ac-ch"><b>${esc(T("Технические работы"))}</b></div>
        <div class="ac-row"><span class="tx"><b>${esc(T("Режим техработ"))}</b><small>${esc(T("Обычные пользователи не смогут войти. Основатель входит как обычно."))}</small></span><button class="ac-sw${m.on ? " on" : ""}" data-ac="maint"><i></i></button></div>
        <label class="ac-lbl">${esc(T("Причина для пользователей"))}</label><input class="ac-in" id="ac-mr" maxlength="300" value="${esc(m.reason || "")}"><button class="ac-link" data-ac="maintsave">${esc(T("Сохранить причину"))}</button></div>
      <div class="ac-card"><div class="ac-ch"><b>${esc(T("Зимнее обновление"))}</b><small>❄️ Winter Fest</small></div>
        <div class="ac-row"><span class="tx"><b>${esc(T("Открыть для всех"))}</b><small>${esc(T("Пока выключено — зимнее оформление и Winter Fest видит только основатель."))}</small></span><button class="ac-sw${w.open ? " on" : ""}" data-ac="wopen"><i></i></button></div>
        <label class="ac-lbl">${esc(T("Снег по умолчанию"))}: <b id="ac-sv">${w.snow ? w.snow + "%" : T("выкл.")}</b></label>
        <input type="range" class="rng ac-rng" id="ac-snow" min="0" max="100" value="${w.snow}" style="--p:${w.snow}%"></div>
      ${AC.has("system.manage") ? `<div class="ac-card"><div class="ac-ch"><b>${esc(T("Выдать Winter Fest"))}</b><small>❄️</small></div>
        <label class="ac-lbl">${esc(T("Кому (ID или номер)"))}</label><input class="ac-in" id="ac-wg-to" placeholder="+88888888888" autocomplete="off" inputmode="tel">
        <label class="ac-lbl">${esc(T("Снежинки (можно со знаком минус)"))}</label><input class="ac-in" id="ac-wg-fl" placeholder="100" inputmode="numeric" autocomplete="off">
        <label class="ac-lbl">${esc(T("Поднять до уровня (1–20)"))}</label><input class="ac-in" id="ac-wg-lv" placeholder="10" inputmode="numeric" autocomplete="off">
        <label class="ac-lbl">${esc(T("Предмет оформления"))}</label><select class="ac-in" id="ac-wg-it"><option value="">${esc(T("— не выдавать —"))}</option>${(typeof Winter !== "undefined" ? Winter.DECOR : []).map((x) => `<option value="${x[0]}">${esc(T(x[2]))}</option>`).join("")}</select>
        <button class="ac-link" data-ac="wgrant">${esc(T("Выдать"))}</button></div>` : ""}</div>`;
    const r = box.querySelector("#ac-snow"); let tm = 0;
    r.oninput = () => { r.style.setProperty("--p", r.value + "%"); box.querySelector("#ac-sv").textContent = +r.value ? r.value + "%" : T("выкл."); clearTimeout(tm); tm = setTimeout(() => AC.sys({ winter: { snow: +r.value } }), 450); };
  },
  async sys(body) { try { await AC.call("/api/ac/system", body); } catch (e) {} },

  // ───── Правила ─────
  async p_rules(box) {
    const need = AC.me.need_ack;
    box.innerHTML = `<div class="ac-wrap"><div class="ac-card"><div class="ac-ch"><b>${esc(T("Правила персонала"))}</b></div><ol class="ac-rules">${AC.me.rules.map((r) => `<li>${esc(T(r))}</li>`).join("")}</ol></div>
      <div class="ac-card"><div class="ac-ch"><b>${esc(T("Ваша роль"))}</b>${AC.badge(AC.me.role)}</div><div class="ac-pl">${AC.me.perms.map((p) => `<span class="y">${esc(p)}</span>`).join("")}</div>
      ${Object.keys(AC.me.caps || {}).length ? `<div class="ac-note">${esc(T("Лимиты действий в час"))}: ${Object.entries(AC.me.caps).map(([k, v]) => k + " " + v).join(" · ")}</div>` : ""}</div>
      ${need ? `<button class="pbtn" data-ac="ack">${esc(T("Я ознакомился(лась) с правилами"))}</button>` : ""}</div>`;
  },
};

AC.act = {
  user: (el, v) => AC.userCard(+v),
  umore: () => { AC._u.page++; AC.loadUsers(false); },
  hmore: () => { AC._h.page++; AC.loadHist(false); },
  uf: (el, v) => { AC._u.f = v; AC.nav("users"); },
  gf: (el, v) => { AC._g.k = v; AC.nav("groups"); },
  rf: (el, v) => { AC._r.f = v; AC.nav("reports"); },
  rolemx: (el, v) => AC.roleMatrix(v),
  staffcard: (el, v) => AC.staffCard(+v),
  sadd: () => AC.staffAdd(),
  rev: (el, v) => { try { HCReport.open(+v); } catch (e) { toast(e.message); } },
  async rclose(el, v) {
    const o = await AC.ask({ title: T("Закрыть жалобу #{0}", v), fields: [{ type: "area", k: "note", label: T("Итог (необязательно)"), ph: T("Например: предупредили пользователя") }], ok: T("Закрыть") });
    if (o) { try { await AC.call("/api/ac/report/" + v, o); toast(T("Жалоба закрыта")); AC.nav("reports"); } catch (e) {} }
  },
  async group(el, v) {
    const g = (AC._gl || []).find((x) => x.id === +v); if (!g) return;
    const can = AC.has("groups.manage") && !g.hc;
    const act = await UI.sheet({ title: g.title, text: `${T(g.kind === "channel" ? "Канал" : "Группа")} · ${g.members} ${T("участников")} · ${T("владелец")}: ${g.owner}${g.about ? "\n\n" + g.about : ""}`, actions: [].concat(g.owner_id && AC.has("users.view") ? [{ label: T("Профиль владельца"), value: "owner" }] : [], can ? [{ label: T("Удалить"), value: "del", danger: true }] : []) });
    if (act === "owner") AC.userCard(g.owner_id);
    else if (act === "del") {
      const o = await AC.ask({ title: T("Удалить {0}?", g.title), text: T("Все сообщения и участники будут удалены безвозвратно."), fields: [{ type: "area", k: "reason", label: T("Причина"), ph: "" }], ok: T("Удалить"), danger: true });
      if (o) { try { await AC.call(`/api/ac/group/${g.id}/delete`, o); toast(T("Удалено")); AC.loadGroups(); } catch (e) {} }
    }
  },
  async bot(el, v) { try { const r = await AC.call(`/api/ac/bot/${v}/toggle`, {}); el.classList.toggle("on", !!r.enabled); } catch (e) {} },
  async maint(el) { const on = !el.classList.contains("on"); el.classList.toggle("on", on); const r = document.getElementById("ac-mr"); try { await AC.call("/api/ac/system", { maint: { on, reason: r ? r.value : "" } }); toast(T(on ? "Техработы включены" : "Техработы выключены")); } catch (e) { el.classList.toggle("on", !on); } },
  async maintsave() { const r = document.getElementById("ac-mr"); try { await AC.call("/api/ac/system", { maint: { reason: r ? r.value : "" } }); toast(T("Сохранено")); } catch (e) {} },
  async wgrant() {
    const g = (id) => (document.getElementById(id) || {}).value || "";
    const to = g("ac-wg-to").trim(); if (!to) return toast(T("Укажите, кому выдать"));
    const body = { to, flakes: +g("ac-wg-fl") || 0, level: +g("ac-wg-lv") || 0, item: g("ac-wg-it") };
    try { const r = await AC.call("/api/ac/winter/grant", body); toast(T("Выдано: {0}", r.done)); ["ac-wg-fl", "ac-wg-lv"].forEach((i) => { const e = document.getElementById(i); if (e) e.value = ""; }); } catch (e) {}
  },
  async wopen(el) { const on = !el.classList.contains("on"); el.classList.toggle("on", on); try { await AC.call("/api/ac/system", { winter: { open: on } }); toast(T(on ? "Зима открыта для всех" : "Зима только для основателя")); } catch (e) { el.classList.toggle("on", !on); } },
  async ack() { try { await AC.call("/api/ac/ack", {}); AC.me.need_ack = false; toast(T("Спасибо! Доступ открыт")); AC.nav("dash"); } catch (e) {} },
};
