// Вкладка «Профиль» в стиле Telegram: фото (свой выбор и кадрирование), карточка «Информация», публикации, архив, подарки.
// Экран «Аккаунт» (кнопка «Изменить»): имя, фамилия, о себе, телефон, @username, день рождения, личный канал.
const UN_RE = /^[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$/;
const VIS_LABEL = { all: "Все", contacts: "Мои контакты", none: "Никто" };

const Profile = {
  unOK: true, unTimer: null, tab: "posts",
  st: { active: [], archive: [], loaded: false },
  draft: { birthday: "", vis: "contacts" },

  // ───────────── вкладка «Профиль» ─────────────
  // рейтинг для своего профиля (приходит с /api/user/<id>): значок уровня рядом со статусом, нажатие открывает окно рейтинга
  rt: null, rtT: 0, rtU: 0,
  rtOf() { return App.user && Profile.rtU === App.user.id ? Profile.rt : null; },          // рейтинг именно текущего аккаунта
  async loadRt() {
    if (!App.user) return;
    const id = App.user.id;
    if (Profile.rtU !== id) { Profile.rt = null; Profile.rtT = 0; Profile.rtU = id; }
    if (Date.now() - Profile.rtT < 45000) return;
    Profile.rtT = Date.now();
    try {
      const d = await api("/api/user/" + id), r = d.user && d.user.rating;
      if (App.user && App.user.id === id && r && (!Profile.rt || r.level !== Profile.rt.level || r.pts !== Profile.rt.pts)) { Profile.rt = r; Profile.paintRt(); }
    } catch (e) {}
  },
  // щит рейтинга вставляется точечно — без перерисовки всего профиля, чтобы не сбить нажатие или прокрутку
  paintRt() {
    const row = document.querySelector("#profile-box .dx-name .st2row"), r = Profile.rtOf();
    if (!row || !r) return;
    const old = row.querySelector(".lvb"); if (old) old.remove();
    row.insertAdjacentHTML("afterbegin", UserProfile.lvBadge(r));
    Profile.bindLv();
  },
  bindLv() {
    const lv = document.querySelector("#profile-box .lvb");
    if (lv) lv.onclick = () => { haptic(); UserProfile.rating(Object.assign({}, App.user, { rating: Profile.rtOf() })); };
  },

  render() {
    Profile.gf = null;                // список подарков перечитывается заново
    Profile.draw();
    Profile.loadRt();
    // имя и фото показаны и во вкладке «Настройки» (шапка и список аккаунтов) — обновляем их тоже
    Settings.render();
    try { App.tabAvatar(); } catch (e) {}
  },

  draw() {
    const u = App.user; if (!u) return;
    const row = (v, l, extra = "") => `<button class="pi" ${extra}><span class="pi-v">${v}</span><span class="pi-l">${l}</span></button>`;
    const rows = [];
    if (u.bio) rows.push(row(Rich.render(u.bio, u.bio_ents || []), "О себе", 'data-copy="' + esc(u.bio) + '"'));
    rows.push(row(esc(fmtPhone(u.number)), "Телефон", 'data-copy="' + esc(u.number) + '"'));
    const unr = UserProfile.unRow(u);                                 // @username и «а также @…» (коллекционные имена)
    rows.push(unr || row('<span class="dim">' + esc(T("Не задано")) + '</span>', "Имя пользователя", 'data-edit="1"'));
    if (u.pubid) rows.push(row(String(u.pubid), "ID", 'data-copy="' + u.pubid + '"'));
    if (u.birthday) rows.push(row(esc(bdayText(u.birthday)) + (bdayToday(u.birthday) ? " 🎂" : ""), "День рождения", 'data-edit="1"'));
    const pc = Profile.curPc();
    Profile._pcDrawn = pc ? pc.gid : 0;
    if (pc) rows.push(row(esc(pc.name), "Личный канал", 'data-chan="1"'));
    if (!Profile.pc) Profile.loadPc();

    const ph = premHero(u);
    const pill = (k, t, extra = "") => `<button class="ptab${Profile.tab === k ? " on" : ""}" data-t="${k}">${t}${extra}</button>`;
    const X = (typeof DX !== "undefined" && DX.I) || new Proxy({}, { get: () => "" });
    const html = `
      <div class="dx-prof">
        <div class="dx-bar"><b><span>${esc(dispName(u))}${verBadge(u)}</span><small>${esc(T("в сети"))}</small></b></div>
        <div class="dx-cover pf-hero uhero${ph.cls}"${ph.style}>${ph.pat}
          <button class="pf-av" id="pf-av" aria-label="${esc(T("Фото профиля"))}">${Stories.av(u, "xl")}</button>
          <div class="dx-name">
            <h2>${profName(u)}</h2>
            <div class="st2row">${Profile.rtOf() ? UserProfile.lvBadge(Profile.rtOf()) : ""}<div class="st2 on">${esc(T("в сети"))}</div>${u.gifts_n > 0 ? `<button class="pf-gc" id="pf-gc" aria-label="${esc(T("Подарки"))}">${X.gift || ""}<b>${u.gifts_n}</b></button>` : ""}</div>
            ${u.premium && typeof StatusPicker !== "undefined" ? `<button class="pf-edit-st" id="pf-est">${SI.smile}<span>${esc(T("Эмодзи-статус"))}</span></button>` : ""}
          </div>
        </div>
        <div class="pf-actions">
          <button class="pa" id="pf-photo">${X.camera}<span>${esc(T("Изменить фото"))}</span></button>
          <button class="pa" id="pf-edit">${X.edit}<span>${esc(T("Редактировать профиль"))}</span></button>
          <button class="pa" id="pf-set">${X.gear}<span>${esc(T("Настройки профиля"))}</span></button>
        </div>
        <div class="card2 pf-info">${rows.join("")}</div>${verNote(u)}
        <div class="pf-tabs">${pill("posts", "Публикации")}${pill("archive", "Архив публикаций")}${pill("gifts", "Подарки")}</div>
        <div id="pf-tab"></div>
      </div>`;
    const pb = $("profile-box");
    // та же разметка — не трогаем (никакого мерцания и сброса прокрутки), только обновляем вкладку публикаций/подарков
    if (pb._dxh === html && pb.querySelector(".dx-prof")) { Profile.drawTab(); return; }
    pb._dxh = html;
    pb.innerHTML = html;

    $("pf-av").onclick = (e) => { const u = App.user; if (u && u.avatar && PHV.avatar(u, $("pf-av").querySelector(".av") || $("pf-av"))) return; Profile.photoMenu(); };      // есть фото — полноэкранный просмотр, нет — выбор фото
    $("pf-photo").onclick = () => Profile.photoMenu();
    $("pf-edit").onclick = () => Profile.openEdit();
    if ($("pf-est")) $("pf-est").onclick = (e) => StatusPicker.open(e.currentTarget);
    if ($("pf-gc")) $("pf-gc").onclick = () => { haptic(); Profile.tab = "gifts"; Profile.render(); const t = $("profile-box").querySelector(".pf-tabs"); if (t) $("profile-box").scrollTo({ top: Math.max(0, t.offsetTop - 60), behavior: "smooth" }); };
    $("pf-set").onclick = () => App.go("settings");
    Profile.bindLv();
    $("profile-box").querySelectorAll(".pi").forEach((b) => (b.onclick = (e) => {
      if (e && e.target.closest("[data-qr]")) { e.stopPropagation(); haptic(); return QRCard.open(App.user); }
      const un = e && e.target.closest("[data-un]"); if (un) { e.stopPropagation(); haptic(); return UserProfile.unameSheet(App.user, un.dataset.un); }
      if (e && e.target.closest("a, .mention")) return;          // ссылку из «О себе» откроет общий обработчик
      if (b.dataset.copy) { const u = App.user; if (u.bio && b.dataset.copy === u.bio && u.bio_ents) RClip.set(u.bio, u.bio_ents); else copyText(b.dataset.copy); toast("Скопировано"); haptic(); }
      else if (b.dataset.edit) Profile.openEdit();
      else if (b.dataset.chan) Profile.channelInfo();
    }));
    $("profile-box").querySelector(".pf-tabs").onclick = (e) => {
      const b = e.target.closest(".ptab"); if (!b || b.dataset.t === Profile.tab) return;
      Profile.tab = b.dataset.t;
      $("profile-box").querySelectorAll(".ptab").forEach((x) => x.classList.toggle("on", x === b));
      Profile.drawTab();
    };
    Profile.drawTab();
    try { DX.profile($("profile-box")); } catch (e) {}
  },

  // ───────────── личный канал: один из ваших каналов показывается в вашем профиле ─────────────
  pc: null, _pcDrawn: 0, gf: null,
  async loadPc() {
    try { Profile.pc = await api("/api/me/channels"); } catch (e) { return; }
    Profile.paintPc();
  },
  curPc() { const p = Profile.pc; return p && p.current ? (p.channels || []).find((c) => c.gid === p.current) || null : null; },
  paintPc() {
    const c = Profile.curPc();
    const r = $("ed-chan"); if (r) r.querySelector(".irow-r").textContent = c ? c.name : "Добавить";
    if ((c ? c.gid : 0) !== Profile._pcDrawn && $("profile-box").children.length) Profile.draw();
  },
  async channelInfo() {
    await Profile.loadPc();
    const p = Profile.pc;
    if (!p) return toast("Не удалось загрузить каналы");
    const chans = p.channels || [], cur = Profile.curPc();
    if (!chans.length) {
      const v = await UI.sheet({ title: "Личный канал", icon: PI.channel,
        text: "Личный канал показывается в вашем профиле. У вас пока нет своих каналов — создайте канал, и его можно будет добавить.",
        actions: [{ label: "Создать канал", value: "new", accent: true }], cancel: "Понятно" });
      if (v === "new") CreateChat.open("channel");
      return;
    }
    const v = await UI.sheet({ title: "Личный канал", icon: PI.channel,
      text: "Выберите канал, который будет показан в вашем профиле. Можно выбрать только один.",
      actions: chans.map((c) => ({ label: c.name + (cur && cur.gid === c.gid ? "  ✓" : ""), value: "c" + c.gid })).concat(cur ? [{ label: "Убрать из профиля", value: "rm", danger: true }] : []) });
    if (!v) return;
    const id = v === "rm" ? 0 : +v.slice(1);
    if (cur && cur.gid === id) return;
    try {
      await api("/api/me/pchan", { method: "POST", body: { id } });
      Profile.pc.current = id;
      Profile.paintPc();
      toast(id ? "Канал добавлен в профиль" : "Канал убран из профиля");
    } catch (e) { toast(e.message); }
  },

  // ───────────── публикации ─────────────
  async loadStories() {
    try {
      const d = await api("/api/stories/me");
      Profile.st = { active: d.active, archive: d.archive, loaded: true };
      if (Stories.mine !== d.active.length) { Stories.mine = d.active.length; Stories.changed(); return; }
    } catch (e) { Profile.st.loaded = true; }
    Profile.drawTab();
  },
  // истёкшие за время, пока вкладка была открыта, уходят в архив
  sweep() {
    const now = Date.now() / 1000, st = Profile.st;
    const gone = st.active.filter((s) => s.exp <= now);
    if (gone.length) { st.active = st.active.filter((s) => s.exp > now); st.archive = gone.map((s) => ({ ...s, active: false })).reverse().concat(st.archive); }
  },
  drawTab() {
    const box = $("pf-tab"); if (!box) return;
    const t = Profile.tab;
    if (t === "gifts") {
      if (!Profile.gf) {
        box.innerHTML = '<div class="pf-load"><div class="spin"></div></div>';
        api("/api/gifts/user/" + App.user.id).then((d) => { Profile.gf = d; }).catch(() => { Profile.gf = { gifts: [] }; }).then(() => { if (Profile.tab === "gifts") Profile.drawTab(); });
        return;
      }
      const list = Profile.gf.gifts || [];
      box.innerHTML = list.length ? Gifts.grid(list, App.user, true) : Gifts.emptyGrid(true);
      box.onclick = (e) => {
        if (e.target.closest("[data-gsend]")) { haptic(); return Gifts.shop(App.user); }
        const b = e.target.closest(".gt[data-g]"); if (!b) return; const x = list.find((k) => k.id === +b.dataset.g); if (x) Gifts.detail(x);
      };
      return;
    }
    if (!Profile.st.loaded) { box.innerHTML = '<div class="pf-load"><div class="spin"></div></div>'; return; }
    Profile.sweep();
    const list = t === "posts" ? Profile.st.active : Profile.st.archive;
    if (!list.length) {
      box.innerHTML = t === "posts"
        ? `<div class="pf-empty"><div class="pf-eic">${PI.gallery}</div><h3>Публикаций пока нет</h3><p>Публикуйте фотографии и видео в своём профиле. Через заданное время они уйдут в архив.</p><button class="pf-add" id="pf-new">Добавить</button></div>`
        : `<div class="pf-empty"><div class="pf-eic">${PI.clock}</div><h3>Архив пуст</h3><p>Здесь сохраняются ваши публикации после того, как закончится срок их показа.</p></div>`;
      const nb = $("pf-new"); if (nb) nb.onclick = () => Stories.create();
      return;
    }
    box.innerHTML = Stories.grid(list, { own: true, add: t === "posts", archive: t === "archive" }) +
      `<p class="pf-note">${t === "posts" ? "Публикации видны другим, пока не закончится срок показа, затем попадают в архив." : "Архив видите только вы."}</p>`;
    box.querySelector(".pg").onclick = (e) => {
      const b = e.target.closest(".pg-t"); if (!b) return;
      if (b.dataset.add) return Stories.create();
      Stories.show([{ uid: App.user.id, user: App.user, stories: list.slice() }], 0, +b.dataset.i, { archive: t === "archive" });
    };
  },

  // ───────────── фото профиля: свой выбор → свой экран кадрирования ─────────────
  async photoMenu() {
    const u = App.user;
    const tiles = [{ k: "gal", label: "Галерея", icon: PI.gallery, cls: "t-blue" }, { k: "cam", label: "Камера", icon: ICON.camera, cls: "t-pink" }];
    if (u.avatar) tiles.push({ k: "rm", label: "Удалить", icon: ICON.trash, cls: "t-red" });
    const k = await UI.tiles({ title: "Фото профиля", tiles });
    if (k === "gal") { const f = await Attach.pickPhoto("Фото профиля"); if (f) Profile.crop(f); }
    else if (k === "cam") Camera.open((f) => Profile.crop(f), "user");
    else if (k === "rm") {
      if (await UI.sheet({ title: "Удалить фото профиля?", actions: [{ label: "Удалить", value: true, danger: true }] })) Profile.removePhoto();
    }
  },
  async crop(file) {
    if (!file || !/^image\//.test(file.type)) return toast("Выберите фото");
    const data = await Cropper.open(file);
    if (!data) return;
    try {
      const d = await api("/api/me/avatar", { method: "POST", body: { data } });
      App.user = d.user; Profile.render(); toast("Фото обновлено");
    } catch (e) { toast(e.message || "Не удалось загрузить фото"); }
  },
  async removePhoto() {
    try { const d = await api("/api/me/avatar/remove", { method: "POST", body: {} }); App.user = d.user; Profile.render(); toast("Фото удалено"); }
    catch (e) { toast(e.message); }
  },

  // ───────────── экран «Аккаунт» ─────────────
  openEdit() {
    const u = App.user;
    $("ed-name").value = u.name || ""; $("ed-surname").value = u.surname || "";
    $("ed-user").value = u.username || ""; BioEd.set(u.bio || "", u.bio_ents || []);
    Profile.drawUser();
    $("ed-phone-v").textContent = fmtPhone(u.number);
    Profile.draft = { birthday: u.birthday || "", vis: u.birthday_vis || "contacts" };
    Profile.drawBday();
    Profile.unOK = true; Profile.check(); Nav.open("editprof");
  },

  drawUser() {
    const v = $("ed-user-v"), un = $("ed-user").value.trim();
    if (v) { v.textContent = un ? "@" + un : T("Не задано"); v.classList.toggle("dim", !un); }
  },

  // ───────────── экран «Имя пользователя» (как в Telegram): поле, проверка занятости, пояснения, ссылка на профиль ─────────────
  openUsername() {
    const u = App.user, cur = u.username || "";
    const link = (n) => Links.BASE.replace(/^https?:\/\//, "") + "/" + n;
    const pg = Pg.open({ title: T("Имя пользователя"), cls: "unp", right: `<button class="ed-ok" id="un-ok" disabled aria-label="${esc(T("Сохранить"))}">${SI.check}</button>`, build: (pg) => {
      pg.set(`<div class="card2 fields unp-f"><input id="un-in" maxlength="32" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(T("Имя пользователя"))}" aria-label="${esc(T("Имя пользователя"))}" value="${esc(cur)}"></div>
        <div class="unp-st" id="un-st"></div>
        <div class="ed-hint">${esc(T("Вы можете выбрать публичное имя пользователя в Dicegram. С ним другие люди смогут найти вас и написать вам, не зная вашего номера телефона."))}</div>
        <div class="ed-hint">${esc(T("Можно использовать a–z, 0–9 и подчёркивания. Минимальная длина — 5 символов."))}</div>
        <div id="un-ln" class="unp-ln"></div>`);
    } });
    let tm = 0, seq = 0, ok = false;
    const inp = () => pg.$("#un-in"), st = (t, cls) => { const e = pg.$("#un-st"); e.textContent = t; e.className = "unp-st " + (cls || ""); };
    const btn = () => { const b = pg.$("#un-ok"); if (b) b.disabled = !ok || inp().value.trim().replace(/^@/, "") === cur; };
    const drawLink = (un) => {
      const box = pg.$("#un-ln"); if (!box) return;
      box.innerHTML = un ? `<div class="ed-hint">${esc(T("Ссылка на ваш профиль:"))}</div><button class="unp-link" type="button" data-copy="https://${esc(link(un))}"><span>${esc(link(un))}</span>${SI.link}</button><div class="ed-hint">${esc(T("Нажмите на ссылку, чтобы скопировать её."))}</div>` : "";
    };
    const check = () => {
      const un = inp().value.trim().replace(/^@/, ""), my = ++seq; clearTimeout(tm); ok = false; btn(); drawLink(cur && !un ? "" : (un === cur ? cur : ""));
      if (!un) { st(cur ? T("Имя пользователя будет удалено. По ссылке профиль больше не откроется.") : "", ""); ok = true; btn(); return; }
      if (un === cur) { st(T("Это ваше текущее имя пользователя."), ""); drawLink(cur); return; }
      if (!/^[A-Za-z]/.test(un)) return st(/^\d/.test(un) ? T("Имя пользователя не может начинаться с цифры.") : T("Имя пользователя должно начинаться с буквы."), "bad");
      if (!/^[A-Za-z0-9_]+$/.test(un)) return st(T("Допустимы только a–z, 0–9 и подчёркивания."), "bad");
      if (un.includes("__")) return st(T("Нельзя использовать подряд два символа _"), "bad");
      if (un.length < 5) return st(T("Имя пользователя слишком короткое. Минимум — 5 символов."), "bad");
      if (/_$/.test(un)) return st(T("Имя пользователя не может заканчиваться на «_»."), "bad");
      st(T("Проверяем…"), "");
      tm = setTimeout(async () => {
        try {
          const d = await api("/api/username/check?u=" + encodeURIComponent(un));
          if (my !== seq) return;
          ok = !!d.available;
          st(d.available ? T("{0} свободно.", "@" + un) : (/занято/i.test(d.reason) ? T("Это имя пользователя уже занято.") : d.reason), d.available ? "ok" : "bad");
          drawLink(d.available ? un : ""); btn();
        } catch (e) { if (my === seq) st(e.message, "bad"); }
      }, 380);
    };
    drawLink(cur); btn();
    pg.$("#un-in").addEventListener("input", check);
    pg.$("#un-in").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); pg.on.save(); } });
    setTimeout(() => { try { const i = inp(); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} }, 380);
    pg.el.addEventListener("click", (e) => { const c = e.target.closest("[data-copy]"); if (c) { copyText(c.dataset.copy); haptic(); toast(T("Ссылка скопирована")); } });
    pg.on = {
      save: async () => {
        const b = pg.$("#un-ok"); if (!b || b.disabled) return;
        const un = inp().value.trim().replace(/^@/, ""); b.disabled = true;
        try {
          const d = await api("/api/me/update", { method: "POST", body: { username: un } });
          App.user = d.user; $("ed-user").value = d.user.username || ""; Profile.drawUser(); Profile.render(); Profile.check();
          haptic("medium"); toast(un ? T("Имя пользователя сохранено") : T("Имя пользователя удалено")); pg.close();
        } catch (e) { toast(e.message); btn(); }
      },
    };
    pg.el.querySelector("#un-ok").addEventListener("click", () => pg.on.save());
  },

  drawBday() {
    const b = Profile.draft.birthday;
    const v = $("ed-bday-v"); v.textContent = b ? bdayText(b, false) : "Не указан"; v.classList.toggle("dim", !b);
    $("ed-bvis").textContent = VIS_LABEL[Profile.draft.vis] || VIS_LABEL.contacts;
    $("ed-bvis-row").classList.toggle("hidden", !b);
  },

  hint(t, cls = "") { const h = $("ed-user-hint"); h.textContent = t; h.className = cls; },

  check() {
    const u = App.user, un = $("ed-user").value.trim().replace(/^@/, ""), bioLen = BioEd.el ? BioEd.len() : 0;
    $("ed-bio-cnt").textContent = String((u.premium ? 140 : 70) - bioLen);
    clearTimeout(Profile.unTimer);
    const rules = "От 5 до 32 символов: латиница, цифры и _. Начинается с буквы.";
    if (!un || un === u.username) { Profile.unOK = true; Profile.hint("Имя пользователя"); }
    else if (!UN_RE.test(un) || un.includes("__")) { Profile.unOK = false; Profile.hint(/^\d/.test(un) ? "Имя пользователя не может начинаться с цифры" : rules, "bad"); }
    else {
      Profile.unOK = false; Profile.hint("Проверяем…");
      Profile.unTimer = setTimeout(async () => {
        try {
          const d = await api("/api/username/check?u=" + encodeURIComponent(un));
          if ($("ed-user").value.trim().replace(/^@/, "") !== un) return;
          Profile.unOK = d.available; Profile.hint(d.available ? "✓ Имя пользователя свободно" : d.reason, d.available ? "ok" : "bad"); Profile.btn();
        } catch (e) {}
      }, 400);
    }
    Profile.btn();
  },

  btn() {
    const u = App.user, name = $("ed-name").value.trim(), un = $("ed-user").value.trim().replace(/^@/, "");
    const changed = name !== (u.name || "") || $("ed-surname").value.trim() !== (u.surname || "") || un !== (u.username || "") ||
      Profile.bioChanged() || Profile.draft.birthday !== (u.birthday || "") || Profile.draft.vis !== (u.birthday_vis || "contacts");
    $("ed-save").disabled = !(changed && name && Profile.unOK);
  },

  bioChanged() {
    const u = App.user, b = BioEd.get(), key = (l) => JSON.stringify((l || []).filter((e) => e.t === "ce").map((e) => [e.o, e.l, e.id]));
    return b.text !== (u.bio || "") || key(b.ents) !== key(u.bio_ents);
  },

  async save() {
    const b = $("ed-save"); b.disabled = true;
    try {
      const d = await api("/api/me/update", { method: "POST", body: {
        name: $("ed-name").value.trim(), surname: $("ed-surname").value.trim(), username: $("ed-user").value.trim().replace(/^@/, ""),
        bio: BioEd.get().text, bio_ents: BioEd.get().ents, birthday: Profile.draft.birthday, birthday_vis: Profile.draft.vis } });
      App.user = d.user; Profile.render(); Nav.back(); toast("Профиль сохранён");
    } catch (e) { toast(e.message); Profile.btn(); }
  },

  async pickBirthday() {
    const v = await UI.date({ title: "День рождения", value: Profile.draft.birthday, clearLabel: "Удалить" });
    if (v === null) return;
    Profile.draft.birthday = v; Profile.drawBday(); Profile.btn();
  },
  async pickVis() {
    const mark = (k) => (Profile.draft.vis === k ? "  ✓" : "");
    const v = await UI.sheet({ title: "Кто видит день рождения", text: "Выберите, кому показывать вашу дату рождения.",
      actions: [{ label: "Все" + mark("all"), value: "all" }, { label: "Мои контакты" + mark("contacts"), value: "contacts" }, { label: "Никто" + mark("none"), value: "none" }] });
    if (!v) return;
    Profile.draft.vis = v; Profile.drawBday(); Profile.btn();
  },

  bindEdit() {
    BioEd.init();
    ["ed-name", "ed-surname", "ed-user"].forEach((id) => $(id).addEventListener("input", () => Profile.check()));
    $("ed-save").onclick = () => Profile.save();
    $("ed-userrow").onclick = () => Profile.openUsername();
    $("ed-phone").onclick = () => UI.sheet({ title: "Номер телефона", icon: PI.phone,
      text: "Номер выдаётся при регистрации через бота и привязан к аккаунту, поэтому изменить его нельзя. Если нужен другой номер, зарегистрируйте новый аккаунт.",
      actions: [], cancel: "Понятно" });
    $("ed-bday").onclick = () => Profile.pickBirthday();
    $("ed-bvis").onclick = () => Profile.pickVis();
    $("ed-chan").onclick = () => Profile.channelInfo();
  },
};
Profile.bindEdit();
