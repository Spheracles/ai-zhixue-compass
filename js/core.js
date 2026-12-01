/* AI 智學羅盤 — core: 工具、圖示、狀態、資料儲存、稽核、對話框 */
window.EC = window.EC || {};
{
const EC = window.EC;

/* ---------- 工具 ---------- */
const uid = (p = 'id') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const nowISO = () => new Date().toISOString();
const pad = n => String(n).padStart(2, '0');
const fmtDate = d => { if (!d) return '—'; const x = new Date(d); if (isNaN(x)) return String(d); return `${x.getFullYear()}/${pad(x.getMonth() + 1)}/${pad(x.getDate())}`; };
const fmtDT = d => { if (!d) return '—'; const x = new Date(d); if (isNaN(x)) return String(d); return `${fmtDate(x)} ${pad(x.getHours())}:${pad(x.getMinutes())}`; };
const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const isNum = v => typeof v === 'number' && isFinite(v);
const avg = arr => { const a = arr.filter(isNum); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; };
const round = (v, d = 0) => isNum(v) ? Math.round(v * 10 ** d) / 10 ** d : null;
const pct = v => isNum(v) ? `${round(v)}%` : '未知';
const clone = o => JSON.parse(JSON.stringify(o));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const ent = (p, o) => { const t = nowISO(); return { id: uid(p), createdAt: t, updatedAt: t, ...o }; };
const numOrNull = v => { if (v === '' || v === null || v === undefined) return null; const n = Number(v); return isFinite(n) ? n : null; };
Object.assign(EC, { uid, nowISO, fmtDate, fmtDT, isoDay, esc, clamp, isNum, avg, round, pct, clone, debounce, hash, ent, numOrNull });

/* ---------- 圖示（線條風格，仿 Lucide） ---------- */
const P = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>', dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  spark: '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', env: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  bars: '<path d="M5 20V12M12 20V5M19 20v-9"/>', outcomes: '<path d="M4 20V10M10 20V4M16 20v-7M2 20h20"/>', analysis: '<path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 5-6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.6c2 .6 3.5 2.4 3.5 5.4"/>', classes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.6c2 .6 3.5 2.4 3.5 5.4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>', teacher: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  checksq: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 12l3 3 5-6"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  bot: '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16.5h6M2 13v2M22 13v2"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>', system: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 20a2 2 0 004 0"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.5M12 17h.01"/>',
  chevd: '<path d="M6 9l6 6 6-6"/>', chevr: '<path d="M9 6l6 6-6 6"/>', chevl: '<path d="M15 6l-6 6 6 6"/>', dblleft: '<path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/>',
  wifi: '<path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 19.5h.01"/>', wifioff: '<path d="M3 3l18 18M8.5 16a5 5 0 017 0M12 19.5h.01M2 9a15 15 0 015.5-3.4M16 6a15 15 0 016 3M5 12.5a10 10 0 014.5-2.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', shieldok: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>', book: '<path d="M2 5c3-1.5 6-1.5 10 0 4-1.5 7-1.5 10 0v14c-3-1.5-6-1.5-10 0-4-1.5-7-1.5-10 0z"/><path d="M12 5v14"/>', course: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7M8 11h5"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>', alert: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.1"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>', filetext: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>', clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>', planning: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>', cloudup: '<path d="M7 18a4.5 4.5 0 01-.6-9A6 6 0 0118 8.5a4.5 4.5 0 01-.5 9.5"/><path d="M12 12v8M9 15l3-3 3 3"/>', cloud: '<path d="M7 18a4.5 4.5 0 01-.6-9A6 6 0 0118 8.5a4.5 4.5 0 01-.5 9.5z"/>',
  print: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="6"/>', refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>', play: '<path d="M7 4.5v15l12-7.5z"/>',
  history: '<path d="M3 12a9 9 0 103-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  link: '<path d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1"/><path d="M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1"/>', qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  slides: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4M8 21h8M7 9h6M7 12h10"/>', pack: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', scale: '<path d="M12 3v18M5 21h14M5 7h14M5 7l-3 7a4 4 0 006 0zM19 7l-3 7a4 4 0 006 0z"/>', wrench: '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>', difficulty: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  workflow: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.5 6h9M6.3 8.2l4.7 7.6M17.7 8.2l-4.7 7.6"/>', flow: '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="3" width="6" height="6" rx="1"/><rect x="9" y="15" width="6" height="6" rx="1"/><path d="M6 9v3h12V9M12 12v3"/>',
  feedback: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>', msg: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>', pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8M10 12h4"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>', filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
  wand: '<path d="M4 20L16 8M14 4v3M19 9h-3M17.5 5.5l-2 2"/>', crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>', gauge: '<path d="M4 17a8 8 0 1116 0"/><path d="M12 17l4-5"/>', more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  switch: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>', compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 001.3 2h12.4a1.5 1.5 0 001.3-2L14 9V3"/><path d="M7 15h10"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', bold: '<path d="M7 5h6a3.5 3.5 0 010 7H7zM7 12h7a3.5 3.5 0 010 7H7z"/>', numlist: '<path d="M10 6h11M10 12h11M10 18h11M4 4.5h1.5V9M4 9h3M4 14.5h3l-3 4h3"/>', puzzle: '<path d="M9 3h6v3a2 2 0 104 0h2v6h-3a2 2 0 100 4h3v5h-6v-3a2 2 0 10-4 0v3H3v-6h3a2 2 0 100-4H3V3z"/>',
};
EC.icon = (n, extra = '') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${P[n] || ''}</svg>`;

/* ---------- 狀態 ---------- */
EC.teacherDefaults = () => ({ name: '', type: '', domain: [], experience: '', status: '正式教師', philosophy: '',
  positioning: '概念建構 × 素養導向', guidance: 50, activityMix: { explore: 30, coop: 40, practice: 30 }, strategies: ['概念提問', '合作學習', '探究活動', '差異化教學'],
  goalsList: ['建立核心概念與學科素養', '培養問題解決與應用能力'], goalsOther: '', assessWeights: { formative: 40, summative: 40, project: 10, attitude: 10 },
  aiPrefs: { uses: ['教案設計', '學習單生成', '評量命題', '教學資源建議', '學習分析建議'], contentStyle: '完整詳實（含教學流程、活動與評量）', tone: '專業、親切、適合學生', length: '中等' },
  aiScope: { plan: true, analysis: true, nl: true, chat: true }, notify: { plan: true, workflow: true, weekly: true, notice: true },
  safety: { noPII: true, review: true, copyright: true, filter: false }, output: { plan: 'docx', worksheet: 'docx', slides: 'pptx' }, versions: [] });
EC.blankState = () => ({
  schema: 'educompass.v1', savedAt: null,
  teacher: ent('tp', EC.teacherDefaults()),
  settings: { ui: 'system', aiEnabled: true, autosave: true, onboarded: false, sideMini: false, prepLog: [],
    automation: { manualReport: true, autoAnalyze: true, autoDraft: false, autoRecord: true, requireReview: true, reportFormat: 'md', schedulePref: 'none', scheduleTime: '07:30' } },
  classes: [], activeClassId: null, auditLog: [], ruleSets: [], readNotices: [], templates: [],
  routines: [], routineLog: [], bot: { idleSleep: true, greet: true }, coursePlans: [],
});
EC.S = EC.blankState();
EC.cls = (id) => EC.S.classes.find(c => c.id === (id || EC.S.activeClassId)) || null;
EC.liveClasses = () => EC.S.classes.filter(c => !c.archived);

/* ---------- 稽核紀錄 AuditLog ---------- */
EC.audit = (action, detail = '', classId = null) => {
  EC.S.auditLog.unshift({ id: uid('log'), createdAt: nowISO(), updatedAt: nowISO(), action, detail: String(detail).slice(0, 300), classId });
  if (EC.S.auditLog.length > 300) EC.S.auditLog.length = 300;
};

/* ---------- 儲存層 ---------- */
const LS_KEY = 'educompass.v1';
const dirty = { meta: false, classes: new Set(), removed: new Set() };
const store = EC.store = { mode: 'memory', cloud: false, local: false, lastSaved: null, saving: false, error: null, uid: null };

function lsGet() { try { const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
function lsSet(obj) { try { localStorage.setItem(LS_KEY, JSON.stringify(obj)); store.local = true; return true; } catch (e) { store.local = false; return false; } }
(function probeLS() { try { localStorage.setItem('__ec_probe', '1'); localStorage.removeItem('__ec_probe'); store.local = true; store.mode = 'local'; } catch (e) { store.local = false; } })();

EC.markDirty = (classId) => {
  dirty.meta = true;
  if (classId) dirty.classes.add(classId);
  const c = classId && EC.cls(classId); if (c) c.updatedAt = nowISO();
  if (EC.S.settings.autosave) autoSave();
  EC.renderStatus && EC.renderStatus();
};
EC.markRemoved = (classId) => { dirty.meta = true; dirty.removed.add(classId); dirty.classes.delete(classId); if (EC.S.settings.autosave) autoSave(); };
EC.hasUnsaved = () => dirty.meta || dirty.classes.size > 0 || dirty.removed.size > 0;
const autoSave = debounce(() => EC.save(), 1200);

const metaDoc = () => { const { classes, ...rest } = EC.S; return { ...clone(rest), classOrder: classes.map(c => c.id) }; };
const queues = {};
function enqueue(path, fn) { const q = (queues[path] || Promise.resolve()).then(fn, fn); queues[path] = q.catch(() => {}); return q; }

EC.save = async (manual = false) => {
  EC.S.savedAt = nowISO();
  const okLocal = lsSet(EC.S);
  let okCloud = null; store.error = null;
  const db = EC.cap.db;
  if (db && store.uid) {
    okCloud = true; store.saving = true; EC.renderStatus && EC.renderStatus();
    const base = `data/users/${store.uid}/workspace`;
    const tasks = [];
    if (dirty.meta || manual) tasks.push(enqueue(base, () => db.doc(base).set(metaDoc())));
    const ids = manual ? EC.S.classes.map(c => c.id) : [...dirty.classes];
    for (const id of ids) {
      const c = EC.cls(id); if (!c) continue;
      const body = clone(c); const size = JSON.stringify(body).length;
      if (size > 240000) { store.error = `班級「${c.name}」資料超過單筆上限（約 ${Math.round(size / 1024)} KB），請刪除舊教案版本或匯出備份後清理。`; okCloud = false; continue; }
      tasks.push(enqueue(base + '/' + id, () => db.doc(base).collection('classes').doc(id).set(body)));
    }
    for (const id of dirty.removed) tasks.push(enqueue(base + '/' + id, () => db.doc(base).collection('classes').doc(id).delete()));
    const res = await Promise.allSettled(tasks);
    const fail = res.find(r => r.status === 'rejected');
    if (fail) { okCloud = false; store.error = store.error || ('雲端儲存失敗：' + (fail.reason?.code || fail.reason?.message || '未知錯誤')); }
    store.saving = false;
  }
  if (okCloud === true || (okCloud === null && okLocal)) { dirty.meta = false; dirty.classes.clear(); dirty.removed.clear(); }
  if (!okLocal && okCloud !== true) store.error = store.error || '本機儲存失敗（容量不足或遭瀏覽器限制），請立即匯出 JSON 備份。';
  if (okLocal || okCloud === true) store.lastSaved = nowISO();
  if (manual) EC.toast(okCloud === true ? '已儲存到雲端（僅限本人可讀）' : okLocal ? '已儲存到此瀏覽器' : '此環境無法保存，請使用 JSON 備份', okCloud === false || (!okLocal && okCloud !== true) ? 'bad' : 'ok');
  EC.renderStatus && EC.renderStatus();
  return { okLocal, okCloud };
};

EC.normalize = (s) => {
  const b = EC.blankState();
  const out = { ...b, ...s, settings: { ...b.settings, ...(s.settings || {}), automation: { ...b.settings.automation, ...(s.settings?.automation || {}) } } };
  out.teacher = { ...b.teacher, ...(s.teacher || {}) };
  ['activityMix', 'assessWeights', 'aiPrefs', 'aiScope', 'notify', 'safety', 'output'].forEach(k => { out.teacher[k] = { ...b.teacher[k], ...(s.teacher?.[k] || {}) }; });
  out.coursePlans = Array.isArray(s.coursePlans) ? s.coursePlans : []; out.routines = s.routines || []; out.routineLog = s.routineLog || []; out.bot = { ...b.bot, ...(s.bot || {}) };
  out.ruleSets = s.ruleSets || []; out.readNotices = s.readNotices || []; out.templates = s.templates || [];
  out.classes = (s.classes || []).map(EC.normalizeClass);
  out.auditLog = s.auditLog || [];
  if (!out.classes.find(c => c.id === out.activeClassId)) out.activeClassId = out.classes.find(c => !c.archived)?.id || null;
  return out;
};

EC.loadLocal = () => { const s = lsGet(); if (s && s.schema === 'educompass.v1') { EC.S = EC.normalize(s); return true; } return false; };

/* 雲端載入：每位教師的資料放在 data/users/<自己的 id>/ 之下，平台保證他人（含擁有者）不可讀 */
EC.loadCloud = async () => {
  const db = EC.cap.db, user = EC.cap.user; if (!db || !user) return false;
  let id = null; try { id = await user.id(); } catch (e) { id = null; }
  if (!id) return false;
  store.uid = id;
  const base = `data/users/${id}/workspace`;
  const timer = new Promise(r => setTimeout(() => r('timeout'), 10000));
  try {
    const snap = await Promise.race([db.doc(base).get(), timer]);
    if (snap === 'timeout') { store.error = '雲端資料暫時無法連線，目前使用本機資料'; return false; }
    store.cloud = true; store.mode = 'cloud';
    if (!snap.exists) { if (EC.S.classes.length || EC.S.settings.onboarded) await EC.save(true); return true; }
    const meta = clone(snap.data());
    const localNewer = EC.S.savedAt && meta.savedAt && EC.S.savedAt > meta.savedAt;
    if (localNewer) { await EC.save(true); return true; }
    const qs = await db.doc(base).collection('classes').get();
    const map = {}; qs.docs.forEach(d => { map[d.id] = clone(d.data()); });
    const order = meta.classOrder || Object.keys(map);
    const classes = order.map(i => map[i]).filter(Boolean);
    Object.keys(map).forEach(i => { if (!order.includes(i)) classes.push(map[i]); });
    delete meta.classOrder;
    EC.S = EC.normalize({ ...meta, classes });
    lsSet(EC.S);
    return 'loaded';
  } catch (e) { store.error = '雲端讀取失敗：' + (e.code || e.message); return false; }
};

/* ---------- 平台能力 ---------- */
EC.cap = { db: null, user: null, sample: null, downloads: null, ready: false };
EC.initCaps = async () => {
  const c = window.claude;
  if (!c || typeof c.use !== 'function') { EC.cap.ready = true; return; }
  const get = n => c.use(n).catch(() => null);
  const [db, user, sample, downloads] = await Promise.all([get('db'), get('user'), get('sample'), get('downloads')]);
  Object.assign(EC.cap, { db, user, sample, downloads, ready: true });
};

/* ---------- 提示訊息與對話框 ---------- */
EC.toast = (msg, kind = '') => {
  const box = document.getElementById('toasts'); if (!box) return;
  const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = msg; box.appendChild(d);
  setTimeout(() => d.remove(), 4200);
};
let lastFocus = null;
EC.modal = ({ title, body, foot = '', wide = false, onMount }) => {
  if (!document.getElementById('modalRoot').innerHTML) lastFocus = document.activeElement;
  EC._modalCancel = null;
  const root = document.getElementById('modalRoot');
  root.innerHTML = `<div class="modal-bg" data-modal-bg><div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mTitle">
    <header><h2 id="mTitle">${esc(title)}</h2><button class="iconbtn" type="button" data-close aria-label="關閉">${EC.icon('x')}</button></header>
    <div class="mbody">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</div></div>`;
  const m = root.querySelector('.modal');
  root.querySelector('[data-close]').onclick = EC.closeModal;
  root.querySelector('[data-modal-bg]').addEventListener('mousedown', e => { if (e.target.hasAttribute('data-modal-bg')) EC.closeModal(); });
  const f = m.querySelector('input,select,textarea,button:not([data-close])'); (f || m.querySelector('[data-close]')).focus();
  onMount && onMount(m);
  return m;
};
EC.closeModal = () => { const root = document.getElementById('modalRoot'); if (root.innerHTML) { root.innerHTML = ''; lastFocus && lastFocus.focus && lastFocus.focus(); } };
EC.confirm = (title, message, { okText = '確認', danger = false } = {}) => new Promise(res => {
  const m = EC.modal({ title, body: `<p>${message}</p>`, foot: `<button class="btn" data-no>取消</button><button class="btn ${danger ? 'danger solid' : 'primary'}" data-yes>${esc(okText)}</button>` });
  let done = false; const fin = v => { if (done) return; done = true; EC._modalCancel = null; EC.closeModal(); res(v); };
  m.querySelector('[data-yes]').onclick = () => fin(true); m.querySelector('[data-no]').onclick = () => fin(false);
  m.parentElement.querySelector('[data-close]').addEventListener('click', () => fin(false));
  m.parentElement.addEventListener('mousedown', e => { if (e.target.hasAttribute('data-modal-bg')) fin(false); });
  EC._modalCancel = () => fin(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('modalRoot')?.innerHTML) { if (EC._modalCancel) { EC._modalCancel(); EC._modalCancel = null; } else EC.closeModal(); } });

EC.copyText = async (text) => {
  try { await navigator.clipboard.writeText(text); EC.toast('已複製到剪貼簿', 'ok'); return true; }
  catch (e) { EC.toast('瀏覽器拒絕寫入剪貼簿，請手動選取文字複製', 'bad'); return false; }
};

/* 下載：優先使用平台 downloads 能力；不可用時提供可複製的內容 */
/* 依副檔名標示正確檔案類型：PptxGenJS 與 JSZip 產生的 Blob 預設是 application/zip，iPhone／iPad 會把 .pptx 當成壓縮檔自動解開成資料夾 */
EC.MIME = { pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip: 'application/zip', png: 'image/png', pdf: 'application/pdf', html: 'text/html;charset=utf-8', md: 'text/markdown;charset=utf-8', csv: 'text/csv;charset=utf-8', json: 'application/json;charset=utf-8', txt: 'text/plain;charset=utf-8' };
EC.download = async (filename, data, label = '檔案') => {
  const ext = String(filename).split('.').pop().toLowerCase(), mime = EC.MIME[ext];
  if (mime && data instanceof Blob && data.type !== mime) data = new Blob([data], { type: mime });
  const dl = EC.cap.downloads;
  if (dl) {
    try { await dl.save({ filename, data }); EC.toast(`已提供下載：${filename}`, 'ok'); EC.audit('匯出檔案', filename); EC.markDirty(); return true; }
    catch (e) {
      if (e && e.code === 'declined') { EC.toast('已取消下載'); return false; }
      if (e && e.code === 'rate_limited') { EC.toast('下載視窗已開啟或過於頻繁，請稍候再試', 'bad'); return false; }
    }
  }
  try { // 一般瀏覽器（例如 GitHub Pages）：直接下載
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    EC.toast(`已開始下載：${filename}`, 'ok'); EC.audit('匯出檔案', filename); EC.markDirty();
    if (typeof data !== 'string' || !(window.self !== window.top)) return true;
  } catch (e) {}
  const text = typeof data === 'string' ? data : '（此檔案為二進位格式，無法以文字顯示；請改用瀏覽器開啟網站下載）';
  EC.modal({ title: `${label}（若沒有開始下載）`, wide: true,
    body: `<p class="note warn">若此檢視環境阻擋下載，請按「複製內容」，貼到文字編輯器並另存為 <b>${esc(filename)}</b>。</p><pre class="code" tabindex="0">${esc(text.slice(0, 200000))}</pre>`,
    foot: `<button class="btn primary" data-copy>${EC.icon('copy')}複製內容</button>`,
    onMount: m => { m.querySelector('[data-copy]').onclick = () => EC.copyText(text); } });
  return false;
};
}
