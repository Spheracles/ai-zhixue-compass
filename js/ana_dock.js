/* AI 智學羅盤 — AnA. 全身漂浮助理：3D 模型、滑鼠／手指拖曳到任意位置、鍵盤移動、位置記憶、視線跟隨 */
(function () {
const EC = window.EC, $ = s => document.querySelector(s);
const dock = $('#anaDock'), btn = $('#fab'), img = $('#anaImg'), mark = $('#anaMark');
const KEY = 'ana.pos.v1', MARKS = { confused: '?', surprise: '!', relax: 'z Z', tool: '!' };
const ana = EC.ana = { model: null, dragged: false };
const lsGet = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
const lsSet = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
const size = () => ({ w: dock.offsetWidth, h: dock.offsetHeight });
const bounds = () => { const { w, h } = size(); return { maxX: Math.max(0, innerWidth - w - 6), maxY: Math.max(0, innerHeight - h - 6) }; };

/* 位置：以「可移動範圍的比例」保存，視窗縮放時仍在相對位置 */
function place(x, y, save) {
  const b = bounds(); x = Math.min(Math.max(6, x), b.maxX); y = Math.min(Math.max(60, y), b.maxY);
  dock.style.left = x + 'px'; dock.style.top = y + 'px'; dock.style.right = dock.style.bottom = 'auto';
  dock.classList.toggle('left', x + size().w / 2 < innerWidth / 2); dock.classList.toggle('top', y < 230);
  if (save) lsSet({ fx: b.maxX ? x / b.maxX : 1, fy: b.maxY ? y / b.maxY : 1 });
  if (!$('#assist').hidden) ana.placePanel();
}
ana.reset = () => { lsSet(null); const b = bounds(); place(b.maxX - 12, b.maxY - 10, false); EC.bot?.react('wave', '我回到右下角了！'); };
function restore() { const p = lsGet(), b = bounds(); if (p && isFinite(p.fx) && isFinite(p.fy)) place(p.fx * b.maxX, p.fy * b.maxY, false); else place(b.maxX - 12, b.maxY - 10, false); }

/* 對話視窗：預設出現在 AnA. 旁邊；可按住標題列拖曳、拖曳邊框改變大小（位置與大小會記住；手機改為下方面板） */
const PKEY = 'ana.panel.v1', MINW = 340, MINH = 380;
const pGet = () => { try { return JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) { return {}; } };
const pSet = v => { try { localStorage.setItem(PKEY, JSON.stringify(v)); } catch (e) {} };
let P = pGet();
const clampBox = (x, y, w, h) => { w = Math.min(Math.max(MINW, w), innerWidth - 16); h = Math.min(Math.max(MINH, h), innerHeight - 16);
  return { x: Math.min(Math.max(8, x), innerWidth - w - 8), y: Math.min(Math.max(8, y), innerHeight - h - 8), w, h }; };
const applyBox = (b) => { const a = $('#assist'); a.classList.add('floating'); Object.assign(a.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); };
ana.placePanel = () => {
  const a = $('#assist'); applyInput();
  if (innerWidth <= 600) { a.style.left = a.style.top = a.style.width = a.style.height = ''; a.classList.remove('floating'); return; }
  const w = P.w || Math.min(430, innerWidth - 24), h = P.h || Math.min(640, innerHeight - 90);
  if (P.moved && isFinite(P.x)) { applyBox(clampBox(P.x, P.y, w, h)); return; }
  const r = dock.getBoundingClientRect();
  const x = r.left + r.width / 2 > innerWidth / 2 ? r.left - w - 10 : r.right + 10, y = r.bottom - h;
  applyBox(clampBox(x, Math.max(72, y), w, h));
};
ana.resetPanel = () => { P = {}; pSet(P); ana.placePanel(); };
/* 拖曳標題列移動 */
const head = $('#assist > header');
let pd = null;
head.addEventListener('pointerdown', e => {
  if (innerWidth <= 600 || e.button > 0 || e.target.closest('button,a,input')) return;
  const r = $('#assist').getBoundingClientRect(); pd = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: r.left, y: r.top, w: r.width, h: r.height };
  try { head.setPointerCapture(e.pointerId); } catch (er) {} $('#assist').classList.add('moving');
});
head.addEventListener('pointermove', e => { if (!pd || e.pointerId !== pd.id) return; e.preventDefault(); applyBox(clampBox(pd.x + e.clientX - pd.sx, pd.y + e.clientY - pd.sy, pd.w, pd.h)); });
const pEnd = e => { if (!pd || e.pointerId !== pd.id) return; pd = null; $('#assist').classList.remove('moving'); const r = $('#assist').getBoundingClientRect(); P = { ...P, moved: true, x: r.left, y: r.top, w: r.width, h: r.height }; pSet(P); };
head.addEventListener('pointerup', pEnd); head.addEventListener('pointercancel', pEnd);
head.addEventListener('dblclick', e => { if (!e.target.closest('button')) { ana.resetPanel(); EC.toast?.('對話視窗已回到 AnA. 旁邊'); } });
/* 拖曳邊框或四角改變大小 */
document.querySelectorAll('#assist .as-rz').forEach(hd => {
  let rz = null;
  hd.addEventListener('pointerdown', e => { if (innerWidth <= 600) return; e.preventDefault(); const r = $('#assist').getBoundingClientRect(); rz = { id: e.pointerId, sx: e.clientX, sy: e.clientY, r, d: hd.dataset.rz }; try { hd.setPointerCapture(e.pointerId); } catch (er) {} $('#assist').classList.add('moving'); });
  hd.addEventListener('pointermove', e => {
    if (!rz || e.pointerId !== rz.id) return; const dx = e.clientX - rz.sx, dy = e.clientY - rz.sy, r = rz.r, d = rz.d;
    let x = r.left, y = r.top, w = r.width, h = r.height;
    if (d.includes('e')) w = Math.min(Math.max(MINW, r.width + dx), innerWidth - 8 - r.left);
    if (d.includes('s')) h = Math.min(Math.max(MINH, r.height + dy), innerHeight - 8 - r.top);
    if (d.includes('w')) { w = Math.min(Math.max(MINW, r.width - dx), r.right - 8); x = r.right - w; }
    if (d.includes('n')) { h = Math.min(Math.max(MINH, r.height - dy), r.bottom - 8); y = r.bottom - h; }
    applyBox({ x, y, w, h }); applyInput();
  });
  const end = e => { if (!rz || e.pointerId !== rz.id) return; rz = null; $('#assist').classList.remove('moving'); const r = $('#assist').getBoundingClientRect(); P = { ...P, moved: true, x: r.left, y: r.top, w: r.width, h: r.height }; pSet(P); };
  hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
});
/* 輸入區高度：拖曳分隔條（往上拉變大），鍵盤上下鍵也可調整 */
function applyInput() { const ta = $('#assistText'), a = $('#assist'); const max = Math.max(60, (a.getBoundingClientRect().height || 600) * .6); ta.style.height = Math.min(Math.max(44, P.inH || 48), max) + 'px'; }
const split = $('#asSplit'); let sd = null;
split.addEventListener('pointerdown', e => { e.preventDefault(); sd = { id: e.pointerId, sy: e.clientY, h: $('#assistText').getBoundingClientRect().height }; try { split.setPointerCapture(e.pointerId); } catch (er) {} split.classList.add('on'); });
split.addEventListener('pointermove', e => { if (!sd || e.pointerId !== sd.id) return; P.inH = sd.h - (e.clientY - sd.sy); applyInput(); });
const sEnd = e => { if (!sd || e.pointerId !== sd.id) return; sd = null; split.classList.remove('on'); P.inH = $('#assistText').getBoundingClientRect().height; pSet(P); };
split.addEventListener('pointerup', sEnd); split.addEventListener('pointercancel', sEnd);
split.addEventListener('keydown', e => { const k = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (!k) return; e.preventDefault(); P.inH = $('#assistText').getBoundingClientRect().height + k; applyInput(); P.inH = $('#assistText').getBoundingClientRect().height; pSet(P); });
split.addEventListener('dblclick', () => { P.inH = 48; applyInput(); pSet(P); });

/* 3D 模型（不支援 WebGL 或選擇 2D 時改用像素圖） */
function mountModel() {
  const want3d = (EC.S.bot?.render || '3d') === '3d';
  if (ana.model && !want3d) { ana.model.destroy(); ana.model = null; }
  if (want3d && !ana.model) { const old = $('#anaCanvas'), n = old.cloneNode(false); old.replaceWith(n); ana.model = EC.ana3d?.mount(n, { fps: 24 }) || null; }
  const cv = $('#anaCanvas'); cv.hidden = !ana.model; img.hidden = !!ana.model; dock.classList.toggle('is3d', !!ana.model);
  ana.setState(EC.bot?.state || 'calm');
}
ana.mountModel = mountModel;
/* 對話視窗標題列的即時 3D 模型 */
ana.mountStage = () => {
  const want3d = (EC.S.bot?.render || '3d') === '3d', old = $('#anaStageCv'), im = $('#anaStageImg');
  if (EC.anaStage) { EC.anaStage.destroy(); EC.anaStage = null; }
  if (want3d && EC.ana3d) { const n = old.cloneNode(false); old.replaceWith(n); EC.anaStage = EC.ana3d.mount(n, { pitch: .1, fps: 24 }); if (EC.anaStage) EC.anaStage.set(EC.bot?.state || 'calm'); }
  $('#anaStageCv').hidden = !EC.anaStage; im.hidden = !!EC.anaStage;
};
ana.setState = (s) => {
  if (ana.model) ana.model.set(s);
  else { const full = ['walk', 'wave', 'project', 'tool'].includes(s); img.src = full ? EC.bot.sprite(s) : 'img/bot/front.png'; }
  mark.textContent = MARKS[s] || ''; mark.className = 'ana-mark ' + s; dock.dataset.state = s;
};

/* 拖曳：滑鼠與觸控共用 Pointer Events；移動超過 6px 才算拖曳，否則視為點擊 */
let drag = null;
btn.addEventListener('pointerdown', e => {
  if (e.button !== undefined && e.button !== 0) return;
  const r = dock.getBoundingClientRect(); drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, lx: e.clientX, lt: performance.now(), moved: false };
  try { btn.setPointerCapture(e.pointerId); } catch (er) {}
});
btn.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (!drag.moved && Math.hypot(dx, dy) < 6) return;
  if (!drag.moved) { drag.moved = true; EC.fx?.play('lift'); dock.classList.add('dragging'); EC.bot?.set('walk'); $('#botBubble').hidden = true; }
  e.preventDefault();
  place(drag.ox + dx, drag.oy + dy, false);
  const now = performance.now(), vx = (e.clientX - drag.lx) / Math.max(8, now - drag.lt) * 16; drag.lx = e.clientX; drag.lt = now;
  if (ana.model) { ana.model.setLean(Math.max(-.32, Math.min(.32, -vx * .03))); if (Math.abs(vx) > 2) ana.model.setYaw(vx > 0 ? .85 : -.85); }
});
const end = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const moved = drag.moved; drag = null; dock.classList.remove('dragging');
  if (moved) { EC.fx?.play('land'); ana.dragged = true; setTimeout(() => { ana.dragged = false; }, 60); const r = dock.getBoundingClientRect(); place(r.left, r.top, true);
    if (ana.model) { ana.model.setLean(0); ana.model.setYaw(0); } EC.bot?.set('happy', 1500); }
};
btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end);
btn.addEventListener('click', e => { if (ana.dragged) { e.preventDefault(); e.stopImmediatePropagation(); return; } EC.openAssist($('#assist').hidden); }, true);
/* 鍵盤：方向鍵移動（Shift 加速），Home 回到右下角 */
btn.addEventListener('keydown', e => {
  const st = e.shiftKey ? 72 : 24, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (e.key === 'Home') { e.preventDefault(); ana.reset(); return; }
  if (!mv) return; e.preventDefault(); const r = dock.getBoundingClientRect(); place(r.left + mv[0], r.top + mv[1], true);
  if (ana.model && mv[0]) { ana.model.setYaw(mv[0] > 0 ? .85 : -.85); clearTimeout(ana._kt); ana._kt = setTimeout(() => ana.model?.setYaw(0), 450); }
});

/* 視線跟隨滑鼠（觸控裝置不跟隨） */
let lookT = null;
document.addEventListener('pointermove', e => {
  if (!ana.model || drag || e.pointerType === 'touch') return;
  const r = dock.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .3;
  ana.model.look((e.clientX - cx) / 420, (e.clientY - cy) / 320);
  clearTimeout(lookT); lookT = setTimeout(() => ana.model?.look(0, 0), 3500);
}, { passive: true });
addEventListener('resize', () => { restore(); if (ana.model) ana.model.resize(); });

restore(); mountModel();
})();
