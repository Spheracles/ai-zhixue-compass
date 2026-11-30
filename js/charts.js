/* AI 智學羅盤 — 輕量 SVG 圖表（折線、長條、環圈），依容器實際尺寸繪製並隨尺寸變動重繪 */
{
const EC = window.EC, esc = EC.esc;
const PAL = ['var(--primary)', 'var(--gold-solid)', 'var(--ok)', 'var(--warn)', 'var(--bad)', '#7A93A8'];
EC.PAL = PAL;
const obs = new WeakMap();
function mount(el, draw) {
  if (!el) return;
  const run = () => { if (!el.isConnected) { ro.disconnect(); return; } draw(el.clientWidth, el.clientHeight); };
  const prev = obs.get(el); if (prev) prev.disconnect();
  const ro = new ResizeObserver(run); ro.observe(el); obs.set(el, ro); run();
}
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

/* 折線圖：series[i].values 可含 null（缺漏資料不畫點，也不補零） */
function line(el, o) {
  mount(el, (W, H) => {
    if (W < 10 || H < 10) return;
    const narrow = W < 520, pl = narrow ? 30 : 40, pr = 14, pt = 12, pb = narrow ? 26 : 30;
    const labels = o.labels || [], n = Math.max(labels.length, 1);
    const yMin = o.yMin ?? 0, yMax = o.yMax ?? 100;
    const x = i => pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1));
    const y = v => pt + (1 - (v - yMin) / (yMax - yMin)) * (H - pt - pb);
    const ticks = o.yTicks || [0, 25, 50, 75, 100].map(t => yMin + (yMax - yMin) * t / 100);
    let s = `<svg role="img" aria-label="${esc(o.title || '折線圖')}" viewBox="0 0 ${W} ${H}">`;
    ticks.forEach(t => { s += `<line class="chart-grid" x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}"/><text class="chart-axis" x="${pl - 6}" y="${y(t) + 4}" text-anchor="end">${esc(o.yFmt ? o.yFmt(t) : Math.round(t))}</text>`; });
    const every = Math.ceil(n / Math.max(1, Math.floor((W - pl - pr) / (narrow ? 44 : 64))));
    labels.forEach((l, i) => { if (i % every === 0 || i === n - 1) s += `<text class="chart-axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(narrow ? String(l).slice(-5) : l)}</text>`; });
    (o.refLines || []).forEach(r => { s += `<line x1="${pl}" x2="${W - pr}" y1="${y(r.v)}" y2="${y(r.v)}" stroke="${r.color || 'var(--warn)'}" stroke-dasharray="4 4" stroke-width="1.2"/><text class="chart-axis" x="${W - pr}" y="${y(r.v) - 4}" text-anchor="end">${esc(r.label)}</text>`; });
    o.series.forEach((se, si) => {
      const c = se.color || PAL[si % PAL.length];
      let d = '', pen = false;
      se.values.forEach((v, i) => {
        if (!EC.isNum(v)) { pen = false; return; }
        if (o.step && pen) { d += `H${x(i)}V${y(v)}`; } else d += (pen ? 'L' : 'M') + x(i) + ' ' + y(v);
        pen = true;
      });
      if (o.area && si === 0 && d) { const pts = se.values.map((v, i) => EC.isNum(v) ? [x(i), y(v)] : null).filter(Boolean); if (pts.length > 1) s += `<path d="M${pts[0][0]} ${y(yMin)}L${pts.map(p => p.join(' ')).join('L')}L${pts[pts.length - 1][0]} ${y(yMin)}Z" fill="${c}" opacity=".08"/>`; }
      s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" ${se.dash ? 'stroke-dasharray="6 4"' : ''}/>`;
      if (o.showValues && !narrow) se.values.forEach((v, i) => { if (EC.isNum(v)) s += `<text x="${x(i)}" y="${y(v) - 9}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:${c}">${esc(o.vFmt ? o.vFmt(v) : Math.round(v) + (o.unit ?? '%'))}</text>`; });
      se.values.forEach((v, i) => { if (EC.isNum(v)) s += `<circle cx="${x(i)}" cy="${y(v)}" r="3.6" fill="var(--surface)" stroke="${c}" stroke-width="2"><title>${esc(se.name)}｜${esc(labels[i])}：${esc(o.vFmt ? o.vFmt(v) : EC.round(v, 1))}</title></circle>`; });
    });
    el.innerHTML = s + '</svg>';
  });
}

/* 群組長條圖 */
function bar(el, o) {
  mount(el, (W, H) => {
    if (W < 10 || H < 10) return;
    const narrow = W < 520, pl = narrow ? 30 : 40, pr = 10, pt = 14, pb = 30;
    const labels = o.labels, n = labels.length, sn = o.series.length;
    const all = o.series.flatMap(s => s.values).filter(EC.isNum);
    const yMax = o.yMax ?? nice(Math.max(1, ...all));
    const y = v => pt + (1 - v / yMax) * (H - pt - pb);
    const gw = (W - pl - pr) / Math.max(n, 1), bw = Math.min(38, gw * 0.7 / sn);
    let s = `<svg role="img" aria-label="${esc(o.title || '長條圖')}" viewBox="0 0 ${W} ${H}">`;
    [0, .25, .5, .75, 1].forEach(t => { const v = yMax * t; s += `<line class="chart-grid" x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}"/><text class="chart-axis" x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${esc(o.yFmt ? o.yFmt(v) : Math.round(v))}</text>`; });
    labels.forEach((l, i) => {
      const gx = pl + i * gw + (gw - bw * sn) / 2;
      o.series.forEach((se, si) => {
        const v = se.values[i]; const c = se.color || PAL[si % PAL.length];
        if (!EC.isNum(v)) { s += `<text class="chart-axis" x="${gx + si * bw + bw / 2}" y="${y(0) - 4}" text-anchor="middle">—</text>`; return; }
        s += `<rect x="${gx + si * bw + 1}" y="${y(v)}" width="${Math.max(2, bw - 2)}" height="${Math.max(0, y(0) - y(v))}" rx="3" fill="${c}"><title>${esc(se.name)}｜${esc(l)}：${esc(o.vFmt ? o.vFmt(v) : EC.round(v, 1))}</title></rect>`;
      });
      const lab = String(l); s += `<text class="chart-axis" x="${pl + i * gw + gw / 2}" y="${H - 9}" text-anchor="middle">${esc(narrow && lab.length > 5 ? lab.slice(0, 5) + '…' : lab)}</text>`;
    });
    el.innerHTML = s + '</svg>';
  });
}

/* 環圈圖（圓餅圖） */
function pie(el, o) {
  mount(el, (W, H) => {
    if (W < 10 || H < 10) return;
    const tot = o.items.reduce((a, b) => a + (b.value || 0), 0);
    const r = Math.min(W, H) / 2 - 8, cx = W / 2, cy = H / 2, ir = r * .58;
    let s = `<svg role="img" aria-label="${esc(o.title || '環圈圖')}" viewBox="0 0 ${W} ${H}">`;
    if (!tot) { el.innerHTML = s + `<text class="chart-axis" x="${cx}" y="${cy}" text-anchor="middle">尚無資料</text></svg>`; return; }
    let a0 = -Math.PI / 2;
    o.items.forEach((it, i) => {
      if (!it.value) return;
      const a1 = a0 + it.value / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, c = it.color || PAL[i % PAL.length];
      const p = (rad, a) => `${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`;
      const full = it.value === tot;
      const d = full ? `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0M${cx - ir} ${cy}a${ir} ${ir} 0 1 1 ${2 * ir} 0a${ir} ${ir} 0 1 1 ${-2 * ir} 0`
        : `M${p(r, a0)}A${r} ${r} 0 ${big} 1 ${p(r, a1)}L${p(ir, a1)}A${ir} ${ir} 0 ${big} 0 ${p(ir, a0)}Z`;
      s += `<path d="${d}" fill="${c}" fill-rule="evenodd" stroke="var(--surface)" stroke-width="2"><title>${esc(it.label)}：${esc(it.value)}（${Math.round(it.value / tot * 100)}%）</title></path>`;
      a0 = a1;
    });
    s += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" style="font-size:20px;font-weight:700;fill:var(--ink)">${esc(o.center ?? tot)}</text><text class="chart-axis" x="${cx}" y="${cy + 16}" text-anchor="middle">${esc(o.centerLabel || '合計')}</text>`;
    el.innerHTML = s + '</svg>';
  });
}
const legend = (series) => `<div class="legend">${series.map((s, i) => `<span><i style="background:${s.color || PAL[i % PAL.length]}"></i>${esc(s.name || s.label)}</span>`).join('')}</div>`;

/* 難度羅盤：Lv.1–Lv.5 刻度，指針指向建議難度，淡色指向目前難度 */
function compass(cur, sug) {
  const ang = l => -120 + (l - 1) * 60; // -120..120 deg
  const pt = (a, r) => { const t = (a - 90) * Math.PI / 180; return [100 + r * Math.cos(t), 100 + r * Math.sin(t)]; };
  let s = `<svg viewBox="0 0 200 200" role="img" aria-label="目前難度 Lv.${cur}，建議難度 Lv.${sug}">`;
  s += `<circle cx="100" cy="100" r="92" fill="var(--surface2)" stroke="var(--line)"/><circle cx="100" cy="100" r="74" fill="none" stroke="var(--gold-solid)" stroke-width="1.5" stroke-dasharray="2 5"/>`;
  for (let l = 1; l <= 5; l++) { const [x1, y1] = pt(ang(l), 78), [x2, y2] = pt(ang(l), 90), [tx, ty] = pt(ang(l), 62);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ink)" stroke-width="${l === sug ? 4 : 2}" stroke-linecap="round"/><text x="${tx}" y="${ty + 5}" text-anchor="middle" style="font-size:14px;font-weight:700;fill:${l === sug ? 'var(--gold)' : 'var(--muted)'}">${l}</text>`; }
  const needle = (l, col, w) => { const [x, y] = pt(ang(l), 48), [bx1, by1] = pt(ang(l) + 90, 7), [bx2, by2] = pt(ang(l) - 90, 7); return `<path d="M${x} ${y}L${bx1} ${by1}L${bx2} ${by2}Z" fill="${col}" opacity="${w}"/>`; };
  if (cur !== sug) s += needle(cur, 'var(--muted)', .45);
  s += needle(sug, 'var(--gold-solid)', 1) + `<circle cx="100" cy="100" r="9" fill="var(--deep)" stroke="var(--gold-solid)" stroke-width="2"/>`;
  s += `<text x="100" y="150" text-anchor="middle" style="font-size:13px;fill:var(--muted)">建議</text><text x="100" y="172" text-anchor="middle" style="font-size:22px;font-weight:700;fill:var(--ink)">Lv.${sug}</text></svg>`;
  return s;
}

/* 雷達圖：axes=[{label,value}]，數值 0–max；缺值以 0 繪製並標示「無資料」 */
function radar(el, o) {
  mount(el, (W, H) => {
    if (W < 10 || H < 10) return;
    const ax = o.axes, n = ax.length, cx = W / 2, cy = H / 2 + 4, r = Math.min(W / 2 - 58, H / 2 - 30), max = o.max || 100;
    const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * v / max * Math.cos(a), cy + r * v / max * Math.sin(a)]; };
    let s = `<svg role="img" aria-label="${esc(o.title || '雷達圖')}" viewBox="0 0 ${W} ${H}">`;
    [0.25, 0.5, 0.75, 1].forEach(t => { s += `<polygon points="${ax.map((_, i) => pt(i, max * t).join(',')).join(' ')}" fill="none" class="chart-grid"/>`; });
    ax.forEach((a, i) => { const [x2, y2] = pt(i, max), [lx, ly] = pt(i, max * 1.2); s += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" class="chart-grid"/><text x="${lx}" y="${ly}" text-anchor="middle" style="font-size:12px;fill:var(--muted)">${esc(a.label)}</text><text x="${lx}" y="${ly + 15}" text-anchor="middle" style="font-size:13px;font-weight:700;fill:var(--ink)">${EC.isNum(a.value) ? Math.round(a.value) + '%' : '無資料'}</text>`; });
    const poly = ax.map((a, i) => pt(i, EC.isNum(a.value) ? a.value : 0).join(',')).join(' ');
    s += `<polygon points="${poly}" fill="var(--primary)" fill-opacity=".18" stroke="var(--primary)" stroke-width="2"/>`;
    ax.forEach((a, i) => { if (EC.isNum(a.value)) { const [x1, y1] = pt(i, a.value); s += `<circle cx="${x1}" cy="${y1}" r="3.5" fill="var(--primary)"/>`; } });
    el.innerHTML = s + '</svg>';
  });
}
/* 半圓儀表：value 0–100，綠黃紅三段 */
function gauge(value, big, sub) {
  const v = EC.isNum(value) ? EC.clamp(value, 0, 100) : 0, R = 80, cx = 100, cy = 96;
  const p = t => { const a = Math.PI * (1 - t); return [cx + R * Math.cos(a), cy - R * Math.sin(a)]; };
  const arc = (t0, t1, col) => { const [x0, y0] = p(t0), [x1, y1] = p(t1); return `<path d="M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}" stroke="${col}" stroke-width="16" fill="none"/>`; };
  const [nx, ny] = p(v / 100);
  return `<svg viewBox="0 0 200 120" role="img" aria-label="${esc(big)} ${esc(sub || '')}">${arc(0, .3, 'var(--ok)')}${arc(.3, .5, 'var(--warn)')}${arc(.5, 1, 'var(--bad)')}<line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="var(--ink)"/><text x="${cx}" y="${cy - 26}" text-anchor="middle" style="font-size:26px;font-weight:700;fill:var(--ink)">${esc(big)}</text>${sub ? `<text x="${cx}" y="${cy + 20}" text-anchor="middle" style="font-size:12px;fill:var(--muted)">${esc(sub)}</text>` : ''}</svg>`;
}
/* 環形進度（靜態 SVG 字串） */
function ring(value, label, size = 96, color = 'var(--ok)') {
  const v = EC.isNum(value) ? EC.clamp(value, 0, 100) : 0, r = size / 2 - 8, C = 2 * Math.PI * r;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label || '')} ${Math.round(v)}%"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface2)" stroke-width="10"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * v / 100} ${C}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="50%" dy="${label ? -2 : 6}" text-anchor="middle" style="font-size:${size / 5}px;font-weight:700;fill:var(--ink)">${EC.isNum(value) ? Math.round(v) + '%' : '—'}</text>${label ? `<text x="50%" y="50%" dy="16" text-anchor="middle" style="font-size:11px;fill:var(--muted)">${esc(label)}</text>` : ''}</svg>`;
}
EC.chart = { line, bar, pie, legend, compass, radar, gauge, ring };
}
