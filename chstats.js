// chstats.js — «Статистика» и «Монетизация» канала (как в Telegram): общая сводка за 7/28 дней, графики роста,
// подписок/отписок, просмотров, топ постов; во второй вкладке — доход в звёздах и баланс (только владелец).
// Видят владелец и администраторы канала. Данные: GET /api/chat/<gid>/stats?days=7|28.
const ChStats = {
  n(v) { return Charts.k(v); },
  // «+12 (+3,4%)» — изменение к предыдущему такому же периоду; стрелка + знак, не только цвет
  delta(o) {
    const d = +o.d || 0, p = +o.p || 0;
    if (!d && !p) return `<small class="cs-d z">—</small>`;
    const pct = p ? Math.round((d / p) * 1000) / 10 : null;
    const cls = d > 0 ? "up" : d < 0 ? "dn" : "z";
    const sign = d > 0 ? "+" : d < 0 ? "−" : "";
    return `<small class="cs-d ${cls}">${d > 0 ? "▲" : d < 0 ? "▼" : ""} ${sign}${ChStats.n(Math.abs(d))}${pct === null ? "" : " (" + sign + String(Math.abs(pct)).replace(".", ",") + "%)"}</small>`;
  },
  seg(W) {
    return `<div class="cs-seg" role="tablist">${[7, 28].map((x) => `<button role="tab" aria-selected="${W === x}" class="${W === x ? "on" : ""}" data-a="days" data-v="${x}">${x} ${esc(T("дн."))}</button>`).join("")}</div>`;
  },
  // карточка с графиком: заголовок, подпись и сам график вставляется после set() через Charts.mount
  box(id, title, sub) {
    return `<div class="cs-card"><div class="cs-h"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div><div class="cs-ch" id="${id}"></div></div>`;
  },

  draw(pg) {
    const D = pg.data, d = D.d, tab = D.tab;
    const title = d ? d.title : pg.data.peer.name || "";
    pg.$(".ptitle").textContent = T(tab === "money" ? "Монетизация" : "Статистика");
    if (!d) { pg.set(`<div class="empty"><div class="spin"></div></div>`); return; }
    const W = D.W, N = ChStats.n, star = typeof Stars2 !== "undefined" ? Stars2.star : "⭐";
    const tabs = `<div class="cs-tabs" role="tablist"><button role="tab" aria-selected="${tab === "stat"}" class="${tab === "stat" ? "on" : ""}" data-a="tab" data-v="stat">${SI.stats}<span>${esc(T("Статистика"))}</span></button>
      <button role="tab" aria-selected="${tab === "money"}" class="${tab === "money" ? "on" : ""}" data-a="tab" data-v="money">${star}<span>${esc(T("Монетизация"))}</span></button></div>`;
    let h = "";
    const sl = (a) => a.slice(-W);
    if (tab === "stat") {
      const per = `${Charts.day(d.period[0])} — ${Charts.day(d.period[1])}`;
      const row = (ic, c, t, val, dl) => `<div class="cs-m"><i class="cs-i ${c}">${ic}</i><span class="tx"><b>${esc(t)}</b>${dl || ""}</span><em>${val}</em></div>`;
      h += `<div class="cs-top"><div class="cs-title">${esc(title)}</div>${ChStats.seg(W)}</div>
        <div class="cs-card"><div class="cs-h"><b>${esc(T("Общая статистика"))}</b><small>${esc(per)}</small></div>
          <div class="cs-ms">
            ${row(SI.user, "tl", T("Подписчики"), N(d.subs.n), ChStats.delta({ d: d.subs.d, p: d.subs.p }))}
            ${row(SI.bell, "or", T("Уведомления включены"), d.notif.pct + "%")}
            ${row(SI.eye, "bl", T("Просмотры"), N(d.views.n), ChStats.delta(d.views))}
            ${row(SI.fwd, "gr", T("Пересылки"), N(d.fw.n), ChStats.delta(d.fw))}
            ${row(SI.heart, "rd", T("Реакции"), N(d.react.n), ChStats.delta(d.react))}
            ${row(SI.chat, "pk", T("Публикации"), N(d.posts))}
          </div></div>
        ${ChStats.box("cs-g1", T("Рост подписчиков"), T("всего на конец дня"))}
        ${ChStats.box("cs-g2", T("Подписки и отписки"), T("по дням"))}
        ${ChStats.box("cs-g3", T("Просмотры постов"), T("по дням"))}`;
      if (d.top && d.top.length) {
        h += `<div class="cs-card"><div class="cs-h"><b>${esc(T("Лучшие публикации"))}</b><small>${esc(T("по просмотрам за период"))}</small></div><div class="cs-tp">${d.top.map((x, i) =>
          `<div class="cs-t"><span class="n">${i + 1}</span><span class="tx"><b>${esc(x.text)}</b><small>${esc(Charts.day(x.ts))}</small></span><span class="v">${SI.eye}${N(x.views)}</span></div>`).join("")}</div></div>`;
      }
      h += R.hint(esc(T("Просмотры, пересылки и отписки считаются с момента включения статистики в Dicegram. Один подписчик засчитывается один раз за пост. Данные обновляются сразу.")));
    } else if (!d.owner) {
      h += `<div class="empty cs-lock">${SI.lock}<b>${esc(T("Только для владельца"))}</b><span>${esc(T("Доход канала и вывод звёзд видит только владелец."))}</span></div>`;
    } else {
      const s = d.stars, earn = sl(d.earn || []), sum = earn.reduce((a, b) => a + b, 0), NN = ChStars.num;
      const can = s.available >= s.min;
      h += `<div class="cs-top"><div class="cs-title">${esc(title)}</div>${ChStats.seg(W)}</div>
        <div class="cs-card cs-bal"><div class="cs-h"><b>${esc(T("Баланс канала"))}</b></div>
          <div class="cs-big">${star}<b>${NN(s.available)}</b></div><small>${esc(T("доступно к выводу"))}</small>
          <div class="cs-sub"><span><em>${NN(s.pending)}</em>${esc(T("в ожидании"))}</span><span><em>${NN(s.total)}</em>${esc(T("всего"))}</span><span><em>${NN(s.withdrawn)}</em>${esc(T("выведено"))}</span></div>
          <button class="pbtn${can ? "" : " sec"}" data-a="bal">${esc(can ? T("Вывести звёзды") : T("Открыть баланс"))}</button></div>
        ${ChStats.box("cs-g4", T("Доход за период"), T("получено {0} ⭐", NN(sum)))}
        ${R.hint(esc(T("Звёзды от платных реакций сначала ожидают {0} дн. — так защищаем от накрутки, затем становятся доступны. Вывод на личный баланс — от {1} ⭐.", Math.round(s.hold_days), s.min)))}`;
    }
    pg.set(`<div class="cs">${h}</div>`);
    if (!pg.$(".cs-tabs")) pg.el.insertAdjacentHTML("beforeend", tabs); else pg.$(".cs-tabs").outerHTML = tabs;
    // графики
    const S = d.series, days = sl(S.days);
    const mount = (id, kind, o) => { const b = pg.$("#" + id); if (b) Charts.mount(b, kind, o); };
    if (tab === "stat") {
      mount("cs-g1", "line", { labels: days, series: [{ name: T("Подписчики"), values: sl(S.subs), c: 1 }], fmt: (v) => Charts.k(v) });
      mount("cs-g2", "bars", { labels: days, series: [{ name: T("Подписались"), values: sl(S.join), c: 1 }, { name: T("Отписались"), values: sl(S.left), c: 2 }] });
      mount("cs-g3", "line", { labels: days, series: [{ name: T("Просмотры"), values: sl(S.views), c: 1 }], zero: true });
    } else if (d.owner) {
      mount("cs-g4", "bars", { labels: days, series: [{ name: T("Звёзды"), values: sl(d.earn || []), c: 1 }] });
    }
  },

  open(peer, tab) {
    if (!peer || !peer.gid) return;
    const pg = Pg.open({ title: T("Статистика"), cls: "cs-pg", data: { d: null, W: 7, tab: tab || "stat", peer }, build: (p) => ChStats.draw(p), onClose: () => { try { clearInterval(pg._t); } catch (e) {} } });
    const load = async () => {
      try { pg.data.d = await api("/api/chat/" + peer.gid + "/stats?days=" + pg.data.W); if (pg.alive) pg.refresh(); }
      catch (e) { toast(e.message); pg.close(); }
    };
    pg.on.days = (_a, el) => { const W = +el.dataset.v === 28 ? 28 : 7; if (W === pg.data.W) return; pg.data.W = W; load(); };
    pg.on.tab = (_a, el) => { if (pg.data.tab === el.dataset.v) return; pg.data.tab = el.dataset.v; pg.refresh(); pg.body.scrollTop = 0; };
    pg.on.bal = () => ChStars.open(peer);
    load();
    pg._t = setInterval(() => { if (pg.alive && !document.hidden) load(); }, 60000);   // раз в минуту подтягиваем свежие цифры
    return pg;
  },
};
