// chstars.js — звёзды КАНАЛА (только владелец): баланс, «созревание», вывод от 1000 ⭐.
// Звёзды за платные реакции больше не падают владельцу мгновенно (так накручивают баланс): они копятся на балансе канала,
// становятся доступными через несколько дней, а вывести на личный баланс можно от 1000 звёзд.
const ChStars = {
  // сколько осталось ждать: «3 дн.» / «5 ч.»
  wait(ts) {
    const s = Math.max(0, ts - Date.now() / 1000);
    if (s < 3600) return T("меньше часа");
    if (s < 86400) return Math.ceil(s / 3600) + " " + T("ч.");
    return Math.ceil(s / 86400) + " " + T("дн.");
  },
  ago(ts) { try { return new Date(ts * 1000).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } },
  num(n) { return typeof Stars2 !== "undefined" ? Stars2.num(n) : String(n); },

  draw(pg) {
    const d = pg.data.d, N = ChStars.num, star = typeof Stars2 !== "undefined" ? Stars2.star : "⭐";
    if (!d) { pg.set(`<div class="empty"><div class="spin"></div></div>`); return; }
    const s = d.stars, left = Math.max(0, s.min - s.available), pct = Math.min(100, Math.round((s.available / s.min) * 100)), can = s.available >= s.min;
    const rows = d.items.map((x) => {
      const out = x.kind === "out";
      const sub = out ? T("Вывод на личный баланс") : x.ready ? T("Доступно") : T("Ожидает") + " · " + ChStars.wait(x.avail);
      return `<div class="irow cst-row"><span class="tx"><b>${out ? "−" : "+"}${N(x.amount)} ${star}</b><small>${esc(sub)} · ${esc(ChStars.ago(x.ts))}</small></span></div>`;
    }).join("");
    pg.set(`<div class="cst">
      <div class="cst-hero"><div class="cst-sum">${star}<b>${N(s.available)}</b></div><small>${esc(T("доступно к выводу"))}</small>
        <div class="cst-bar"><i style="width:${pct}%"></i></div>
        <small class="cst-min">${esc(can ? T("Можно выводить") : T("Вывод от") + " " + N(s.min) + " ⭐ · " + T("ещё") + " " + N(left))}</small></div>
      ${R.card(
        R.row({ ic: SI.clock, c: "o", t: esc(T("Ожидает")), s: esc(s.pending ? T("Станет доступно через") + " " + ChStars.wait(s.next) : T("Новых поступлений нет")), r: s.pending ? N(s.pending) + " ⭐" : "", noch: 1 }),
        R.row({ ic: SI.stats, c: "t", t: esc(T("Всего заработано")), r: N(s.total) + " ⭐", noch: 1 }),
        R.row({ ic: SI.out, c: "g", t: esc(T("Выведено")), r: N(s.withdrawn) + " ⭐", noch: 1 }))}
      <div class="gap-s"></div>
      <button class="pbtn${can ? "" : " dis"}" data-a="wd" ${can ? "" : "disabled"}>${esc(T("Вывести на мой баланс"))}</button>
      ${R.hint(esc(T("Звёзды за платные реакции попадают на баланс канала и «созревают» {0} дн. — так мы защищаемся от накрутки. Потом их можно вывести на личный баланс: от {1} ⭐.", Math.round(s.hold_days), s.min)))}
      ${rows ? `${R.lbl(esc(T("История")))}<div class="card2 irows">${rows}</div>` : ""}</div>`);
  },

  open(peer) {
    if (!peer || !peer.gid) return;
    const pg = Pg.open({ title: T("Баланс канала"), data: { d: null }, build: (p) => ChStars.draw(p) });
    const load = async () => {
      try { pg.data.d = await api("/api/chat/" + peer.gid + "/stars"); if (pg.alive) pg.refresh(); }
      catch (e) { toast(e.message); pg.close(); }
    };
    pg.on.wd = async (_a, el) => {
      const d = pg.data.d; if (!d) return;
      const N = ChStars.num, amt = d.stars.available;
      const ok = await UI.sheet({ title: T("Вывести звёзды?"), text: N(amt) + " ⭐ " + T("поступят на ваш личный баланс."), actions: [{ label: T("Вывести"), value: 1, accent: true }] });
      if (!ok) return;
      el.disabled = true;
      try {
        const r = await api("/api/chat/" + peer.gid + "/stars/withdraw", { method: "POST", body: {} });
        toast(T("Выведено") + ": " + N(amt) + " ⭐");
        try { Stars2.setBalance(r.balance); } catch (e) {}
        await load();
      } catch (e) { toast(e.message); el.disabled = false; }
    };
    load();
    return pg;
  },
};
