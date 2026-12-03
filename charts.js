// charts.js — лёгкие графики без библиотек (SVG + HTML): линия/область, столбики «подписались / отписались».
// Используется в «Статистике канала» и в Admin Center («Аналитика»).
// Правила: одна ось; линия 2px; сетка еле заметная; подписи — цветом текста, а не цветом ряда; при ≥2 рядах есть легенда;
// при наведении/касании — линия-указатель и подсказка с точным значением.
const Charts = {
  _n: 0,
  // короткое число: 12 345 → 12,3K
  k(n) { n = +n || 0; const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M" : a >= 1e4 ? (n / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, "") + "K" : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); },
  // utc: подписи точек графика — это сутки по UTC, поэтому и показываем их по UTC (иначе у людей «западнее» всё съезжает на день)
  day(ts, long, utc) { try { const f = long ? { day: "numeric", month: "long" } : { day: "numeric", month: "short" }; if (utc) f.timeZone = "UTC"; return new Date(ts * 1000).toLocaleDateString(undefined, f); } catch (e) { return ""; } },
  // «красивые» границы оси: шаг 1/2/5 × 10^n
  // все наши данные — счётчики (целые), поэтому шаг оси не меньше 1: подписи «0, 1, 2», а не «0, 0,5, 1»
  nice(min, max, ticks = 4) {
    if (max === min) { max = min + 1; }
    const raw = (max - min) / ticks, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    const step = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const t = []; for (let v = lo; v <= hi + step / 2; v += step) t.push(+v.toFixed(6));
    return { lo, hi, ticks: t };
  },

  // ряд(ы) линией: o = { labels:[ts], series:[{name, values, c:1|2}], zero:true (ось от нуля), h:150 }
  line(o) {
    const id = "ch" + ++Charts._n, S = o.series, n = o.labels.length, h = o.h || 150;
    let mn = Infinity, mx = -Infinity;
    S.forEach((s) => s.values.forEach((v) => { if (v < mn) mn = v; if (v > mx) mx = v; }));
    if (!isFinite(mn)) { mn = 0; mx = 1; }
    if (o.zero) mn = Math.min(0, mn);
    const ax = Charts.nice(mn, mx, 4), span = ax.hi - ax.lo || 1;
    const X = (i) => (n < 2 ? 50 : (i / (n - 1)) * 100), Y = (v) => 100 - ((v - ax.lo) / span) * 100;
    const grid = ax.ticks.map((t) => `<line x1="0" x2="100" y1="${Y(t)}" y2="${Y(t)}" class="ch-grid"/>`).join("");
    const ylab = ax.ticks.map((t) => `<span class="ch-y" style="top:${Y(t)}%">${Charts.k(t)}</span>`).join("");
    const paths = S.map((s) => {
      const pts = s.values.map((v, i) => `${X(i).toFixed(2)},${Y(v).toFixed(2)}`);
      const area = S.length === 1 ? `<polygon points="0,100 ${pts.join(" ")} 100,100" class="ch-area c${s.c || 1}"/>` : "";
      return `${area}<polyline points="${pts.join(" ")}" class="ch-ln c${s.c || 1}"/>`;
    }).join("");
    const xi = n < 2 ? [0] : [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1];
    const xlab = xi.map((i, k) => `<span class="ch-x${k === 0 ? " l" : k === xi.length - 1 ? " r" : ""}" style="left:${X(i)}%">${Charts.day(o.labels[i], false, true)}</span>`).join("");
    const legend = S.length > 1 ? `<div class="ch-leg">${S.map((s) => `<span><i class="c${s.c || 1}"></i>${esc(s.name)}</span>`).join("")}</div>` : "";
    const sum = S.map((s) => `${s.name}: ${s.values.join(", ")}`).join("; ");
    return `<div class="ch" id="${id}" data-n="${n}" style="--h:${h}px">${legend}
      <div class="ch-plot" role="img" aria-label="${esc(sum)}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${grid}${paths}</svg>${ylab}
        <i class="ch-cur"></i>${S.map((s) => `<i class="ch-dot c${s.c || 1}"></i>`).join("")}<div class="ch-tip"></div></div>
      <div class="ch-xs">${xlab}</div></div>`;
  },

  // столбики по дням, два ряда рядом (напр. подписались / отписались): o = { labels:[ts], series:[{name, values, c}] }
  bars(o) {
    const id = "ch" + ++Charts._n, S = o.series, n = o.labels.length, h = o.h || 130;
    let mx = 0; S.forEach((s) => s.values.forEach((v) => { if (v > mx) mx = v; }));
    const ax = Charts.nice(0, Math.max(mx, 1), 4), span = ax.hi || 1;
    const grid = ax.ticks.map((t) => `<div class="ch-bg" style="bottom:${(t / span) * 100}%"></div>`).join("");
    const ylab = ax.ticks.map((t) => `<span class="ch-y" style="bottom:${(t / span) * 100}%">${Charts.k(t)}</span>`).join("");
    const cols = o.labels.map((_, i) => `<div class="ch-col" data-i="${i}">${S.map((s) => `<b class="c${s.c || 1}" style="height:${(s.values[i] / span) * 100}%${s.values[i] > 0 ? ";min-height:2px" : ""}"></b>`).join("")}</div>`).join("");
    const xi = n < 2 ? [0] : [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1];
    const xlab = xi.map((i, k) => `<span class="ch-x${k === 0 ? " l" : k === xi.length - 1 ? " r" : ""}" style="left:${n < 2 ? 50 : ((i + 0.5) / n) * 100}%">${Charts.day(o.labels[i], false, true)}</span>`).join("");
    const legend = S.length > 1 ? `<div class="ch-leg">${S.map((s) => `<span><i class="c${s.c || 1}"></i>${esc(s.name)}</span>`).join("")}</div>` : "";
    return `<div class="ch chb" id="${id}" data-n="${n}" style="--h:${h}px">${legend}
      <div class="ch-plot" role="img" aria-label="${esc(S.map((s) => s.name + ": " + s.values.join(", ")).join("; "))}">${grid}<div class="ch-cols">${cols}</div>${ylab}<div class="ch-tip"></div></div>
      <div class="ch-xs">${xlab}</div></div>`;
  },

  // подсказки: вешаем после вставки разметки; data = те же o, что отдавали в line()/bars()
  bind(root, o, kind) {
    const el = root.querySelector(".ch:not([data-bound])"); if (!el) return;
    el.dataset.bound = "1";
    const plot = el.querySelector(".ch-plot"), tip = el.querySelector(".ch-tip"), cur = el.querySelector(".ch-cur"), dots = [...el.querySelectorAll(".ch-dot")];
    const S = o.series, n = o.labels.length, fmt = o.fmt || ((v) => Charts.k(v));
    const show = (i) => {
      i = Math.max(0, Math.min(n - 1, i));
      const pct = kind === "bars" ? ((i + 0.5) / n) * 100 : n < 2 ? 50 : (i / (n - 1)) * 100;
      tip.innerHTML = `<b>${esc(Charts.day(o.labels[i], true, true))}</b>` + S.map((s) => `<span><i class="c${s.c || 1}"></i>${s.values.length > 1 || S.length > 1 ? esc(s.name) + ": " : ""}<em>${fmt(s.values[i], s)}</em></span>`).join("");
      tip.style.display = "block";
      const w = plot.clientWidth, tw = tip.offsetWidth, x = (pct / 100) * w;
      tip.style.left = Math.max(2, Math.min(w - tw - 2, x - tw / 2)) + "px";
      if (cur) { cur.style.display = "block"; cur.style.left = pct + "%"; }
      if (kind !== "bars") {
        const mn = +el.dataset.lo, sp = +el.dataset.span;
        dots.forEach((d, k) => { d.style.display = "block"; d.style.left = pct + "%"; d.style.top = 100 - ((S[k].values[i] - mn) / sp) * 100 + "%"; });
      } else el.querySelectorAll(".ch-col").forEach((c, k) => c.classList.toggle("on", k === i));
    };
    const hide = () => { tip.style.display = "none"; if (cur) cur.style.display = "none"; dots.forEach((d) => (d.style.display = "none")); el.querySelectorAll(".ch-col.on").forEach((c) => c.classList.remove("on")); };
    const at = (e) => { const r = plot.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; show(kind === "bars" ? Math.floor(x * n) : Math.round(x * (n - 1))); };
    plot.addEventListener("pointerdown", (e) => { try { plot.setPointerCapture(e.pointerId); } catch (er) {} at(e); });
    plot.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) at(e); });
    plot.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hide(); });
    plot.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") setTimeout(hide, 1600); });
    plot.style.touchAction = "pan-y";
  },

  // вставить и сразу подключить подсказки: Charts.mount(box, "line"|"bars", o)
  mount(box, kind, o) {
    const wrap = document.createElement("div");
    wrap.innerHTML = kind === "bars" ? Charts.bars(o) : Charts.line(o);
    const el = wrap.firstElementChild;
    if (kind !== "bars") {                 // границы оси нужны подсказке для позиции точек
      let mn = Infinity, mx = -Infinity; o.series.forEach((s) => s.values.forEach((v) => { if (v < mn) mn = v; if (v > mx) mx = v; }));
      if (!isFinite(mn)) { mn = 0; mx = 1; } if (o.zero) mn = Math.min(0, mn);
      const ax = Charts.nice(mn, mx, 4); el.dataset.lo = ax.lo; el.dataset.span = ax.hi - ax.lo || 1;
    }
    box.appendChild(el); Charts.bind(box, o, kind);
    return el;
  },
};
