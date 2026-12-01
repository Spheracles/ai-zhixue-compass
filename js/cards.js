/* AI 智學羅盤 — 教學圖卡：把教案或課程規劃的一堂課做成可下載的圖片（PNG，1080×1350），可單張下載、整組 ZIP 或列印 */
{
const EC = window.EC, { esc } = EC;
const W = 1080, H = 1350, FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC",sans-serif';
const C = { navy: '#142D40', gold: '#C6A26A', ink: '#29465B', cream: '#FAF9F6', line: '#E4DED1', basic: '#2C7BE5', std: '#B88A45', adv: '#2E9E6B', local: '#1D8A7A', muted: '#6B7C89' };
const items = t => String(t || '').split('\n').map(x => x.replace(/^\s*(?:•|\d+[.、)]|-)\s*/, '').trim()).filter(Boolean);
const clean = s => String(s || '').replace(/^重點\s*\d\s*[：:]\s*/, '').replace(/——/g, '：');

/* ---------- 由教案或課程規劃產生圖卡內容 ---------- */
EC.cardsFromPlan = (p, c) => {
  const S = p.sections, topic = EC.topicFor(c, p.lessonNo), sub = `${c.course.name || '課程'}｜${c.name}`;
  const tier = (txt) => { const all = items(txt), head = all.filter(x => /^（Lv\.|^對象：/.test(x)); return { sub: head.join('　').replace(/[（）]/g, ' ').trim(), list: all.filter(x => !head.includes(x)).slice(0, 4) }; };
  const b = tier(S.exBasic), g = tier(S.exGeneral), a = tier(S.exAdvanced);
  const keys = items(S.lecture).filter(x => /^重點/.test(x)).map(clean);
  return [
    { kind: 'cover', label: `第 ${p.lessonNo} 堂`, title: topic, sub, badge: EC.lvLabel(p.level) },
    { kind: 'list', label: '今天的學習目標', title: '學完這堂課，你能…', list: items(S.goals).slice(0, 4), color: C.navy, numbered: true },
    { kind: 'flow', label: '課堂流程', title: `共 ${EC.sumMinutes(p.timeline)} 分鐘`, flow: p.timeline.map(t => ({ label: t.label, minutes: t.minutes })), color: C.gold },
    { kind: 'list', label: '重點整理', title: topic, list: (keys.length ? keys : items(S.lecture).slice(0, 4)).slice(0, 4), color: C.ink, numbered: true },
    { kind: 'list', label: '基礎任務', title: '一步一步完成', sub: b.sub, list: b.list, color: C.basic, numbered: true },
    { kind: 'list', label: '標準任務', title: '試著獨立完成', sub: g.sub, list: g.list, color: C.std, numbered: true },
    { kind: 'list', label: '挑戰任務', title: '完成後再挑戰', sub: a.sub, list: a.list, color: C.adv, numbered: true },
    { kind: 'list', label: '隨堂檢核', title: '想一想，寫下答案', list: items(S.assessment).slice(0, 4), color: C.navy, numbered: true, lines: true },
    { kind: 'list', label: '課後作業', title: '回家試試看', list: items(S.homework).slice(0, 4), color: C.gold },
  ].filter(x => x.kind !== 'list' || x.list.length);
};
EC.cardsFromCourseLesson = (cp, l) => {
  const inp = cp.input, sub = `${cp.plan.title}｜${l.unit}`;
  return [
    { kind: 'cover', label: `第 ${l.no} 堂`, title: l.topic, sub, badge: `Lv.${l.level}` },
    { kind: 'list', label: '今天的學習目標', title: '學完這堂課，你能…', list: [l.objective], color: C.navy, numbered: true },
    { kind: 'flow', label: '課堂流程', title: `共 ${inp.minutes} 分鐘`, flow: l.flow.map(f => ({ label: f.label, minutes: f.minutes, note: f.activity })), color: C.gold },
    l.localExample ? { kind: 'list', label: '生活中的例子', title: l.localExample, list: [`想一想：「${l.topic}」可以怎麼用在這個情境？`, '和同學分享你身邊類似的例子。'], color: C.local } : null,
    ...(inp.tiered ? [['基礎任務', '一步一步完成', l.tiers.basic, C.basic], ['標準任務', '試著獨立完成', l.tiers.std, C.std], ['挑戰任務', '完成後再挑戰', l.tiers.adv, C.adv]].map(([label, title, t, color]) => ({ kind: 'list', label, title, list: [t], color })) : []),
    { kind: 'list', label: '隨堂檢核', title: '想一想，寫下答案', list: [l.assessment], color: C.navy, lines: true },
    { kind: 'list', label: '課後作業', title: '回家試試看', list: [l.homework], color: C.gold },
  ].filter(Boolean);
};

/* ---------- 繪製 ---------- */
const tokens = s => String(s).match(/[A-Za-z0-9][A-Za-z0-9.,%:/'’()\-+]*\s*|\s+|./gu) || [];
function wrap(g, text, maxW) {
  const out = []; let line = '';
  tokens(text).forEach(tk => { const t = line + tk; if (g.measureText(t).width <= maxW || !line) line = t; else { out.push(line.trimEnd()); line = /^\s+$/.test(tk) ? '' : tk; } });
  if (line.trim()) out.push(line.trimEnd());
  // 避免標點落在行首
  for (let i = 1; i < out.length; i++) { const m = out[i].match(/^[，。、；：！？）」』,.!?)]+/); if (m) { out[i - 1] += m[0]; out[i] = out[i].slice(m[0].length); } }
  return out.filter(Boolean);
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const loadImg = src => new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
let anaImg = null;
EC.renderCard = async (s, i, n, footer) => {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.textBaseline = 'top';
  if (s.kind === 'cover') {
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#1C3B52'); grd.addColorStop(1, '#0D2131'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(198,162,106,.12)'; g.beginPath(); g.arc(W - 80, 180, 360, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.gold; g.fillRect(90, 250, 140, 10);
    g.font = `700 44px ${FONT}`; g.fillText(s.label, 90, 170);
    let fs = 104; g.font = `900 ${fs}px ${FONT}`; let ls = wrap(g, s.title, W - 180);
    while (ls.length > 4 && fs > 60) { fs -= 8; g.font = `900 ${fs}px ${FONT}`; ls = wrap(g, s.title, W - 180); }
    g.fillStyle = '#FFFFFF'; ls.slice(0, 5).forEach((l, k) => g.fillText(l, 90, 300 + k * fs * 1.22));
    let y = 300 + Math.min(ls.length, 5) * fs * 1.22 + 40;
    g.font = `500 38px ${FONT}`; g.fillStyle = '#C9D6E2'; wrap(g, s.sub, W - 180).slice(0, 3).forEach(l => { g.fillText(l, 90, y); y += 54; });
    if (s.badge) { g.font = `800 36px ${FONT}`; const bw = g.measureText(s.badge).width + 56; rr(g, 90, y + 24, bw, 70, 35); g.fillStyle = C.gold; g.fill(); g.fillStyle = C.navy; g.fillText(s.badge, 118, y + 40); }
    if (anaImg === null) anaImg = await loadImg(EC.ana3d?.snapshot?.('wave') || 'img/bot/wave.png') || false;
    if (anaImg) g.drawImage(anaImg, W - 470, H - 640, 420, 560);
    g.font = `800 40px ${FONT}`; g.fillStyle = C.gold; g.fillText('AI 智學羅盤', 90, H - 130);
    return cv;
  }
  g.fillStyle = C.cream; g.fillRect(0, 0, W, H);
  g.fillStyle = s.color || C.navy; g.fillRect(0, 0, W, 24);
  // 標籤
  g.font = `800 40px ${FONT}`; const lw = g.measureText(s.label).width + 64; rr(g, 80, 80, lw, 80, 40); g.fillStyle = s.color || C.navy; g.fill(); g.fillStyle = '#FFFFFF'; g.fillText(s.label, 112, 98);
  // 標題
  let tfs = 64; g.font = `900 ${tfs}px ${FONT}`; let tl = wrap(g, s.title, W - 160); while (tl.length > 3 && tfs > 44) { tfs -= 6; g.font = `900 ${tfs}px ${FONT}`; tl = wrap(g, s.title, W - 160); }
  g.fillStyle = C.navy; let y = 200; tl.slice(0, 3).forEach(l => { g.fillText(l, 80, y); y += tfs * 1.25; });
  if (s.sub) { g.font = `500 32px ${FONT}`; g.fillStyle = C.muted; wrap(g, s.sub, W - 160).slice(0, 2).forEach(l => { g.fillText(l, 80, y + 6); y += 44; }); }
  y += 34; const top = y, bottom = H - 140;
  if (s.kind === 'flow') {
    const tot = s.flow.reduce((a, f) => a + f.minutes, 0) || 1, PAL = ['#2C7BE5', '#C6A26A', '#2E9E6B', '#8A6A2F', '#5B6873', '#142D40', '#E8871E'];
    let x = 80; s.flow.forEach((f, k) => { const w = Math.max(14, (W - 160) * f.minutes / tot); g.fillStyle = PAL[k % 7]; rr(g, x, y, w - 6, 46, 10); g.fill(); x += w; }); y += 90;
    const rowH = Math.min(150, (bottom - y) / Math.max(1, s.flow.length));
    s.flow.forEach((f, k) => {
      g.fillStyle = PAL[k % 7]; g.beginPath(); g.arc(112, y + 34, 24, 0, Math.PI * 2); g.fill();
      g.font = `800 28px ${FONT}`; g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(String(k + 1), 112, y + 19); g.textAlign = 'left';
      g.font = `800 ${Math.min(44, rowH * .36)}px ${FONT}`; g.fillStyle = C.navy; g.fillText(f.label, 160, y + 10);
      g.font = `700 ${Math.min(40, rowH * .32)}px ${FONT}`; g.fillStyle = PAL[k % 7]; g.textAlign = 'right'; g.fillText(`${f.minutes} 分`, W - 80, y + 12); g.textAlign = 'left';
      if (f.note && rowH > 110) { g.font = `400 28px ${FONT}`; g.fillStyle = C.muted; const nl = wrap(g, f.note, W - 260)[0] || ''; g.fillText(nl.length < f.note.length ? nl.replace(/.$/, '…') : nl, 160, y + 66); }
      y += rowH;
    });
  } else {
    // 自動縮放字級，讓內容放進卡片
    const list = s.list.slice(0, 5); let fs = list.length <= 2 ? 58 : 52, laid;
    const layout = () => { g.font = `500 ${fs}px ${FONT}`; const indent = s.numbered ? 90 : 56; let h = 0; const rows = list.map(t => { const ls = wrap(g, t, W - 160 - indent); const blockH = ls.length * fs * 1.45 + (s.lines ? fs * 2.6 : 0) + 34; h += blockH; return { ls, blockH, indent }; }); return { rows, h }; };
    laid = layout(); while (laid.h > bottom - top && fs > 28) { fs -= 2; laid = layout(); }
    laid.rows.forEach((r, k) => {
      if (s.numbered) { g.fillStyle = s.color || C.navy; g.beginPath(); g.arc(80 + 30, y + fs * .7, 30, 0, Math.PI * 2); g.fill(); g.font = `800 ${Math.min(34, fs * .8)}px ${FONT}`; g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(String(k + 1), 110, y + fs * .7 - Math.min(34, fs * .8) * .55); g.textAlign = 'left'; }
      else { g.fillStyle = s.color || C.navy; g.beginPath(); g.arc(96, y + fs * .7, 10, 0, Math.PI * 2); g.fill(); }
      g.font = `500 ${fs}px ${FONT}`; g.fillStyle = C.ink; r.ls.forEach((l, j) => g.fillText(l, 80 + r.indent, y + j * fs * 1.45));
      let yy = y + r.ls.length * fs * 1.45;
      if (s.lines) { g.strokeStyle = C.line; g.lineWidth = 3; g.setLineDash([12, 10]); [0.9, 2.1].forEach(m => { g.beginPath(); g.moveTo(80 + r.indent, yy + fs * m); g.lineTo(W - 80, yy + fs * m); g.stroke(); }); g.setLineDash([]); yy += fs * 2.6; }
      y = yy + 34;
    });
  }
  // 頁尾
  g.fillStyle = C.line; g.fillRect(80, H - 110, W - 160, 3);
  g.font = `500 28px ${FONT}`; g.fillStyle = C.muted; const ft = wrap(g, footer || '', W - 300)[0] || ''; g.fillText(ft, 80, H - 86);
  g.textAlign = 'right'; g.fillText(`${i + 1} / ${n}`, W - 80, H - 86); g.textAlign = 'left';
  return cv;
};
EC._cardKit = { W, H, FONT, C, wrap, rr, loadImg };
const renderAny = async (s, i, n, f) => (EC.CARD_KINDS?.[s.kind] && await EC.CARD_KINDS[s.kind](s, i, n, f)) || EC.renderCard(s, i, n, f);
const toBlob = cv => new Promise(res => cv.toBlob(b => res(b), 'image/png'));
const safe = s => String(s).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);

/* ---------- 預覽與下載 ---------- */
EC.openCards = async (specs, base, footer) => {
  const done = EC.busy('正在繪製教學圖卡…'); let cvs = [];
  try { if (document.fonts?.ready) await document.fonts.ready; for (let i = 0; i < specs.length; i++) cvs.push(await renderAny(specs[i], i, specs.length, footer)); }
  finally { done(); }
  const urls = cvs.map(c => c.toDataURL('image/png'));
  const names = specs.map((s, i) => `${base}_${String(i + 1).padStart(2, '0')}_${safe(s.label)}.png`);
  EC.modal({ title: `教學圖卡（${specs.length} 張）`, wide: true, body: `<p class="small muted" style="margin-top:0">每張 1080×1350 像素（直式），可以投影、傳到班級群組或列印。點圖片下方的按鈕下載單張；「全部下載」會打包成 ZIP。</p>
    <div class="card-grid">${urls.map((u, i) => `<figure><img src="${u}" alt="${esc(specs[i].label)}：${esc(specs[i].title)}" loading="lazy"><figcaption><span class="small b">${i + 1}. ${esc(specs[i].label)}</span><button class="btn sm" type="button" data-card="${i}">${EC.icon('download')}下載</button></figcaption></figure>`).join('')}</div>`,
    foot: `<button class="btn" data-print>${EC.icon('print')}列印用網頁</button><button class="btn gold" data-all>${EC.icon('download')}全部下載（ZIP）</button>`,
    onMount: m => {
      m.querySelectorAll('[data-card]').forEach(b => b.onclick = async () => { const i = Number(b.dataset.card); EC.download(names[i], await toBlob(cvs[i]), '教學圖卡'); });
      m.querySelector('[data-all]').onclick = async () => { const d2 = EC.busy('打包中…'); try { const Z = await EC.loadVendor('zip'), z = new Z(); for (let i = 0; i < cvs.length; i++) z.file(names[i], await toBlob(cvs[i])); await EC.download(`${base}_教學圖卡.zip`, await z.generateAsync({ type: 'blob', mimeType: 'application/zip' }), '教學圖卡'); } catch (e) { EC.toast('打包失敗：' + e.message, 'bad'); } finally { d2(); } };
      m.querySelector('[data-print]').onclick = () => EC.download(`${base}_教學圖卡_列印.html`, `<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>${esc(base)}｜教學圖卡</title><style>@page{size:A4;margin:10mm}body{margin:0;font-family:sans-serif}.p{display:flex;gap:6mm;justify-content:center;page-break-after:always;padding:4mm 0}img{width:88mm;height:auto;border:1px solid #ddd}p{text-align:center;color:#666;font-size:12px}@media print{p{display:none}}</style></head><body><p>用瀏覽器的「列印」即可印出，每頁 2 張；可另存為 PDF。</p>${urls.reduce((a, u, i) => (i % 2 ? a[a.length - 1].push(u) : a.push([u]), a), []).map(pair => `<div class="p">${pair.map(u => `<img src="${u}" alt="">`).join('')}</div>`).join('')}</body></html>`, '列印用網頁');
    } });
};
}
