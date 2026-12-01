/* AI 智學羅盤 — 共用介面元件、表單欄位、頁面登錄與共用業務動作 */
{
const EC = window.EC, { esc, icon, isNum, round, pct, clamp, fmtDT, fmtDate, nowISO, ent } = EC;
const V = EC.V = {};
EC.P = {}; EC.A = {}; EC.L = {};
EC.page = (key, def) => { EC.P[key] = def; Object.assign(EC.A, def.acts || {}); Object.assign(EC.L, def.lives || {}); };
EC.ui = { classQuery: '', classFilter: {}, classSel: null, classTab: 'all', classDetailTab: 'info', classPage: 1, classSort: 'updated', planId: null, planEdit: false, planTab: 'content',
  fbFocus: 'manual', fbPage: 1, fbFilter: {}, fbSel: new Set(), importState: null, nlState: null, analysisId: null, anaPeriod: 'all', anaScope: ['comp', 'quiz', 'practice'], execId: null, wfTab: 'flow', wfEdit: false,
  diffTab: 'sim', sim: null, simClass: null, teacherTab: 'pref', logFilter: '', resSel: null, scenarios: null };

/* ---------- 小元件 ---------- */
V.lvl = l => `<span class="lvl l${l}">Lv.${l}</span>`;
V.mode = m => m === 'ai' ? '<span class="badge ai">AI 生成</span>' : m === 'edit' ? '<span class="badge">教師編輯</span>' : '<span class="badge rule">規則式（非 AI）</span>';
V.demo = c => c?.isDemo ? '<span class="badge demo">示範資料</span>' : '';
V.status = s => ({ draft: '<span class="pill warn">草稿待審核</span>', approved: '<span class="pill ok">已核准</span>', rejected: '<span class="pill bad">已退回</span>' }[s] || '');
V.pill = (t, k = 'ok') => `<span class="pill ${k}">${esc(t)}</span>`;
V.ph = (ic, t, p, right = '') => `<div class="ph"><div class="ph-ic">${icon(ic)}</div><div class="ph-t"><h1>${esc(t)}</h1>${p ? `<p>${p}</p>` : ''}</div>${right ? `<div class="ph-r">${right}</div>` : ''}</div>`;
V.ch = (ic, t, note = '', right = '') => `<div class="ch">${icon(ic)}<h3>${esc(t)}</h3>${note ? `<span class="chn">${note}</span>` : ''}<span class="grow"></span>${right}</div>`;
V.tabbar = (tabs, cur, act) => `<div class="tabbar" role="tablist">${tabs.map(([k, t, ic]) => `<button role="tab" aria-selected="${k === cur}" data-act="${act}" data-tab="${k}">${ic ? icon(ic) : ''}${esc(t)}</button>`).join('')}</div>`;
V.tabs = (tabs, cur, act) => `<div class="tabs" role="tablist">${tabs.map(([k, t, ic]) => `<button role="tab" aria-selected="${k === cur}" data-act="${act}" data-tab="${k}">${ic ? icon(ic) : ''}${esc(t)}</button>`).join('')}</div>`;
V.delta = (cur, prev, inv, unit = '') => !isNum(cur) || !isNum(prev) ? '' : cur === prev ? '<span class="delta flat">持平</span>' : `<span class="delta ${(cur > prev) !== !!inv ? 'up' : 'down'}">${cur > prev ? '▲' : '▼'} ${round(Math.abs(cur - prev), 1)}${unit}</span>`;
V.meter = (label, v, thr = 60, hi = 85, inv) => { const k = !isNum(v) ? '' : inv ? (v > 50 ? 'bad' : v >= 30 ? 'warn' : 'ok') : v < thr ? 'bad' : v < hi ? 'warn' : 'ok'; return `<div class="mrow"><span>${esc(label)}</span><div class="meter ${k}"><i style="width:${isNum(v) ? clamp(v, 0, 100) : 0}%"></i></div><b>${pct(v)}</b></div>`; };
V.timeline = (tl) => !tl?.length ? '<div class="empty">尚無時間分配</div>' :
  `<div class="tl" role="img" aria-label="${esc(tl.map(s => `${s.label} ${s.minutes} 分鐘`).join('、'))}">${tl.map(s => `<div style="flex:${s.minutes};background:${s.color || 'var(--primary)'}" title="${esc(s.label)} ${s.minutes} 分鐘">${s.minutes}</div>`).join('')}</div>
   <div class="tl-legend">${tl.map(s => `<span><i style="background:${s.color || 'var(--primary)'}"></i>${esc(s.label)} ${s.minutes} 分</span>`).join('')}<span><b>合計 ${EC.sumMinutes(tl)} 分鐘</b></span></div>`;
const SEG_IC = { warm: 'play', lecture: 'book', demo: 'monitor', guided: 'msg', practice: 'users', assess: 'checksq', wrap: 'clipboard' };
V.tlist = (tl) => { const tot = EC.sumMinutes(tl) || 1; return `<ul class="tlist">${tl.map(s => `<li><span class="ti" style="background:${s.color}">${icon(SEG_IC[s.key] || 'clock')}</span><span>${esc(s.label)}</span><b>${s.minutes} 分鐘 <span class="muted small">（${round(s.minutes / tot * 100)}%）</span></b></li>`).join('')}</ul>
  <div class="note gold row between mt" style="border-left:0;justify-content:center"><b>${icon('clock')} 總計：${EC.sumMinutes(tl)} 分鐘（100%）</b></div>`; };
V.avatar = (name, size = 38) => { const n = String(name || '教師').replace(/\s*(老師|教師)$/, '').trim(); return `<span class="avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .42)}px" aria-hidden="true">${esc(n.charAt(0) || '師')}</span>`; };
V.needClass = () => `<div class="empty"><p>尚未建立或選擇班級。</p><div class="row" style="justify-content:center;margin-top:10px"><button class="btn gold" data-act="newClass">${icon('plus')}新增班級</button><button class="btn" data-act="loadDemo">載入示範資料</button><button class="btn" data-act="openWizard">開啟設定精靈</button></div></div>`;
V.strip = (items) => `<div class="strip">${items.map(x => `<div>${x.icon ? `<span class="si" ${x.tone ? `style="background:var(--${x.tone}-bg,var(--surface2));color:var(--${x.tone})"` : ''}>${icon(x.icon)}</span>` : ''}<div class="kpi"><span class="lab">${esc(x.label)}</span><span class="val" ${x.color ? `style="color:var(--${x.color})"` : ''}>${x.val}${x.unit ? `<small>${esc(x.unit)}</small>` : ''} ${x.delta || ''}</span>${x.sub ? `<span class="sub2">${x.sub}</span>` : ''}</div></div>`).join('')}</div>`;
V.num = v => isNum(v) ? String(round(v)) : '<small>未知</small>';
V.chipList = (arr, cls = '') => (arr || []).map(t => `<span class="chip ${cls}" style="padding-right:11px">${esc(t)}</span>`).join(' ');
V.pager = (total, page, per, act) => { const n = Math.max(1, Math.ceil(total / per)); if (n <= 1) return ''; const btn = (p, l, cur) => `<button data-act="${act}" data-p="${p}" ${cur ? 'aria-current="page"' : ''} ${p < 1 || p > n ? 'disabled' : ''} aria-label="第 ${p} 頁">${l}</button>`;
  let pages = []; for (let i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - page) <= 1) pages.push(i); else if (pages[pages.length - 1] !== '…') pages.push('…');
  return `<div class="pager">${btn(page - 1, '‹')}${pages.map(p => p === '…' ? '<span>…</span>' : btn(p, p, p === page)).join('')}${btn(page + 1, '›')}<span class="small muted">共 ${total} 筆</span></div>`; };

/* 班級插圖（依科目自動選擇，非照片） */
V.art = (c) => {
  const t = `${c.course?.domain || ''}${c.course?.name || ''}${c.name}${(c.tags || []).join('')}`;
  const k = /數學|函數|幾何|代數/.test(t) ? 'math' : /AI|人工智慧|資訊|程式/.test(t) ? 'ai' : /高齡|樂齡|數位生活|手機/.test(t) ? 'phone' : /歷史|社會|史/.test(t) ? 'hist' : /自然|化學|物理|生物|科學/.test(t) ? 'sci' : /藝術|影像|美術|音樂|創作/.test(t) ? 'art' : 'book';
  const A = {
    math: `<rect width="96" height="72" fill="#E8F0F8"/>${[...Array(7)].map((_, i) => `<path d="M${i * 16} 0v72M0 ${i * 12}h96" stroke="#C9D8E6" stroke-width=".8"/>`).join('')}<path d="M8 64h80M48 6v62" stroke="#29465B" stroke-width="1.2"/><path d="M14 10Q48 110 82 10" fill="none" stroke="#C6A26A" stroke-width="3"/><circle cx="48" cy="60" r="3.5" fill="#142D40"/>`,
    ai: `<rect width="96" height="72" fill="#142D40"/><g stroke="#3E6380" stroke-width="1.5">${[14, 26, 38, 50, 62].map(y => `<path d="M0 ${y}h28M68 ${y}h28"/>`).join('')}</g><rect x="28" y="12" width="40" height="48" rx="6" fill="#1D4260" stroke="#C6A26A" stroke-width="2"/><text x="48" y="44" text-anchor="middle" font-size="20" font-weight="800" fill="#C6A26A" font-family="sans-serif">AI</text>`,
    phone: `<rect width="96" height="72" fill="#F6EEDF"/><circle cx="76" cy="16" r="10" fill="#E6C88F"/><rect x="34" y="8" width="28" height="56" rx="5" fill="#142D40"/><rect x="37" y="14" width="22" height="42" rx="2" fill="#EDF2F6"/><rect x="40" y="18" width="14" height="6" rx="3" fill="#369F86"/><rect x="42" y="28" width="14" height="6" rx="3" fill="#C6A26A"/><rect x="40" y="38" width="12" height="6" rx="3" fill="#369F86"/>`,
    hist: `<rect width="96" height="72" fill="#F3E9D6"/><rect x="20" y="16" width="56" height="40" rx="3" fill="#FBF6EA" stroke="#A9844A"/><circle cx="20" cy="36" r="6" fill="#C6A26A"/><circle cx="76" cy="36" r="6" fill="#C6A26A"/><path d="M28 26h40M28 34h34M28 42h38" stroke="#8A6A3B" stroke-width="2"/>`,
    sci: `<rect width="96" height="72" fill="#E4F4EE"/><path d="M40 10h16M44 10v18L30 60h36L52 28V10" fill="#fff" stroke="#29465B" stroke-width="2"/><path d="M34 52h28l4 8H30z" fill="#369F86"/><circle cx="44" cy="46" r="2" fill="#fff"/><circle cx="52" cy="40" r="1.5" fill="#369F86"/>`,
    art: `<defs><linearGradient id="ag${c.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2C9A8"/><stop offset="1" stop-color="#B9A6D9"/></linearGradient></defs><rect width="96" height="72" fill="url(#ag${c.id})"/><path d="M0 72L28 30l18 24 14-16 36 34z" fill="#5C6FA8"/><path d="M0 72l22-22 20 22z" fill="#3E4F87"/><circle cx="72" cy="18" r="7" fill="#FCEBD0"/>`,
    book: `<rect width="96" height="72" fill="#EDF2F6"/><rect x="20" y="44" width="56" height="10" rx="2" fill="#29465B"/><rect x="24" y="34" width="50" height="10" rx="2" fill="#C6A26A"/><rect x="18" y="24" width="54" height="10" rx="2" fill="#3E7393"/><rect x="26" y="14" width="44" height="10" rx="2" fill="#A9844A"/>` };
  return `<svg viewBox="0 0 96 72" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(c.name)} 插圖">${A[k]}</svg>`;
};

/* ---------- 下拉選單 ---------- */
EC.pop = (anchor, html) => {
  const root = document.getElementById('popRoot'); root.innerHTML = `<div class="pop" role="menu">${html}</div>`;
  const p = root.firstElementChild, r = anchor.getBoundingClientRect(); const w = p.offsetWidth;
  p.style.top = Math.min(window.innerHeight - 40, r.bottom + 6) + 'px'; p.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
  setTimeout(() => p.querySelector('button,a')?.focus(), 0); EC._popAnchor = anchor; return p;
};
EC.closePop = () => { const root = document.getElementById('popRoot'); if (root && root.innerHTML) { root.innerHTML = ''; EC._popAnchor?.focus?.(); EC._popAnchor = null; } };
document.addEventListener('mousedown', e => { if (!e.target.closest('.pop') && !e.target.closest('[data-popbtn]')) { const r = document.getElementById('popRoot'); if (r) r.innerHTML = ''; } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') EC.closePop(); });

/* ---------- 表單欄位定義 ---------- */
const lvOpts = EC.lvOpts = [1, 2, 3, 4, 5].map(l => [String(l), EC.lvLabel(l)]);
EC.FIELDS = {
  teacher: [
    { k: 'name', l: '教師顯示名稱或代號', t: 'text', ph: '例如：林老師、T-01', help: '可使用代號，不需真實姓名', req: 1 },
    { k: 'type', l: '教師類型', t: 'select', o: ['國小教師', '國中教師', '高中職教師', '大專院校教師', '補教／家教', '企業講師', '社區大學／樂齡講師'], c: 1 },
    { k: 'experience', l: '教學經驗', t: 'select', o: ['未滿 1 年', '1–3 年', '4–10 年', '10 年以上'], c: 1 },
    { k: 'domain', l: '授課領域', t: 'multi', o: ['語文', '數學', '自然科學', '社會／歷史', '資訊科技／AI', '藝術', '健康與體育', '職能訓練', '數位生活'], c: 1, full: 1 },
  ],
  teaching: [
    { k: 'format', l: '教學形式', t: 'select', o: ['講述為主', '講述＋實作', '工作坊', '專題導向', '翻轉教室', '討論式'], c: 1 },
    { k: 'style', l: '教學風格', t: 'select', o: ['循序漸進', '啟發提問', '實例導向', '遊戲化', '結構化講解'], c: 1 },
    { k: 'pacing', l: '教學進度安排方式', t: 'select', o: ['依課綱固定進度', '依學習成效彈性調整', '單元精熟後再前進'], c: 1 },
    { k: 'goals', l: '教學目標', t: 'textarea', full: 1, ph: '例如：讓學生能把所學應用到生活情境' },
    { k: 'assessment', l: '評量方式', t: 'multi', o: ['隨堂測驗', '實作作品', '口頭問答', '課後問卷', '專題報告', '同儕互評'], c: 1, full: 1 },
  ],
  env: [
    { k: 'mode', l: '授課方式', t: 'select', o: ['實體', '線上', '混合式'], c: 1 },
    { k: 'network', l: '網路條件', t: 'select', o: [['穩定網路', '穩定（≥ 50 Mbps）'], ['一般網路', '一般（10–50 Mbps）'], ['網路不穩定', '不穩定（< 10 Mbps）'], ['無網路', '無網路']] },
    { k: 'duration', l: '課堂時長（分鐘）', t: 'number', min: 10, max: 480 },
    { k: 'frequency', l: '授課頻率', t: 'select', o: ['每週 1 次', '每週 2 次', '每週 3 次以上', '密集營隊', '不定期'], c: 1 },
    { k: 'materialSource', l: '教材來源', t: 'select', o: ['自編教材', '教科書', '開放教育資源', '機構提供', '混合'], c: 1 },
    { k: 'aiLimits', l: 'AI 工具使用限制', t: 'select', o: ['學生可自由使用', '僅教師示範使用', '限定特定工具', '禁止使用'], c: 1 },
    { k: 'equipment', l: '教室設備', t: 'multi', o: ['投影機', '電子白板', '教師電腦', '學生電腦／平板', '音響麥克風', '實物投影機', '實作材料'], c: 1, full: 1 },
    { k: 'deviceCount', l: '可用學生裝置數（台）', t: 'number', min: 0, max: 500 },
    { k: 'restrictions', l: '特殊限制', t: 'multi', o: ['不得使用外部網路（校園限制）', '僅可使用校內資源', '部分學生無個人裝置（共用設備）', '需配合特教需求（如：延長時間）'], c: 1, full: 1 },
    { k: 'constraints', l: '設備限制說明', t: 'textarea', ph: '例如：平板只有 15 台、插座不足' },
    { k: 'special', l: '其他特殊教學條件', t: 'textarea' },
  ],
  group: [
    { k: 'code', l: '班級代號', t: 'text', ph: '例如：803、AI-W1' },
    { k: 'size', l: '班級人數', t: 'number', min: 1, max: 500 },
    { k: 'ageGroup', l: '年齡層', t: 'select', o: ['國小', '國中', '高中職', '大專', '成人', '高齡（65 歲以上）', '混齡'], c: 1 },
    { k: 'baseline', l: '知識基礎', t: 'select', o: ['零基礎', '初階', '中等', '進階', '程度不一'], c: 1 },
    { k: 'abilityDist', l: '學習能力分布', t: 'select', o: ['集中（程度相近）', '常態分布', '兩極化', '不清楚'], c: 1 },
    { k: 'digital', l: '數位工具熟悉程度', t: 'select', o: ['不熟悉', '基本操作', '熟悉', '非常熟練'], c: 1 },
    { k: 'motivation', l: '學習動機', t: 'select', o: ['低', '中', '高', '不一'], c: 1 },
    { k: 'interaction', l: '班級互動情況', t: 'select', o: ['安靜被動', '普通', '活躍', '需要引導'], c: 1 },
    { k: 'preferences', l: '學習活動偏好', t: 'multi', o: ['動手實作', '小組討論', '遊戲競賽', '聆聽講解', '影音素材', '個人練習'], c: 1, full: 1 },
    { k: 'needs', l: '特殊教學需求（班級層級）', t: 'textarea', full: 1, help: '請以班級整體描述，不要填寫可識別個別學生的資料或診斷。' },
  ],
  course: [
    { k: 'name', l: '課程名稱', t: 'text', req: 1 }, { k: 'domain', l: '科目領域', t: 'select', o: ['語文', '數學', '自然科學', '社會／歷史', '資訊科技／AI', '藝術', '健康與體育', '職能訓練', '數位生活'], c: 1 },
    { k: 'nature', l: '課程性質', t: 'select', o: ['實作課程', '理論課程', '理論＋實作'], help: '純理論課程會以測驗或知識應用取代實作指標' },
    { k: 'totalLessons', l: '課程總堂數', t: 'number', min: 1, max: 200 },
    { k: 'description', l: '課程大綱（課程描述）', t: 'textarea', full: 1, max: 200 },
    { k: 'syllabusText', l: '每堂主題（每行一堂；可用「主題｜學習目標」）', t: 'textarea', full: 1, rows: 7, ph: '開口方向與 a 的關係｜能由 a 判斷開口方向\n對稱軸' },
    { k: 'objectives', l: '學習目標', t: 'textarea', full: 1 },
    { k: 'plannedPace', l: '預計教學進度', t: 'select', o: ['每堂一單元', '每兩堂一單元', '彈性'], c: 1 },
    { k: 'initialLevel', l: '初始課程難度', t: 'select', o: lvOpts },
    { k: 'acceptanceThreshold', l: '學習成果達成門檻（%）', t: 'number', min: 0, max: 100 },
    { k: 'acceptance', l: '驗收標準', t: 'textarea', full: 1 },
  ],
  auto: [
    { k: 'manualReport', l: '手動生成備課報告', t: 'switch', help: '可隨時在智慧備課中心手動生成' },
    { k: 'autoAnalyze', l: '新增回饋後自動分析', t: 'switch', help: '新增或匯入回饋時，於前景自動執行工作流程' },
    { k: 'autoDraft', l: '分析後自動生成教案草稿', t: 'switch' },
    { k: 'autoRecord', l: '每堂課結束後更新學習紀錄', t: 'switch', help: '新增回饋時自動把該堂標記為已完成' },
    { k: 'requireReview', l: '需要教師審核', t: 'switch', disabled: 1, help: '所有正式教案均須經過教師確認（固定開啟）' },
    { k: 'reportFormat', l: '備課報告產出格式', t: 'select', o: [['md', 'Markdown'], ['html', 'HTML（可列印）'], ['json', 'JSON']] },
    { k: 'schedulePref', l: '自動化排程偏好', t: 'select', o: [['none', '不排程（手動）'], ['daily', '每個上課日早上（待後端部署）'], ['before', '每堂課前一天（待後端部署）']] },
    { k: 'scheduleTime', l: '排程時間', t: 'time', help: '目前環境不支援背景排程；開啟網站時若已過時間會提醒手動執行' },
  ],
};
const optPair = o => Array.isArray(o) ? o : [o, o];
V.field = (d, val, ns) => {
  const id = `${ns}-${d.k}`, full = d.full ? ' full' : '', help = d.help ? `<span class="help" id="${id}-h">${esc(d.help)}</span>` : '', dsc = d.help ? ` aria-describedby="${id}-h"` : '', rq = d.req ? ' class="req"' : '';
  if (d.t === 'switch') return `<div class="field${full}"><label class="switch"><input type="checkbox" id="${id}" data-k="${d.k}" ${val ? 'checked' : ''} ${d.disabled ? 'disabled' : ''}${dsc}><span>${esc(d.l)}</span></label>${help}</div>`;
  if (d.t === 'chips') return `<div class="field${full}"><span class="lab"${rq}>${esc(d.l)}</span>${V.chipsInput(d.k, val, d.ph)}${help}</div>`;
  if (d.t === 'multi') {
    const vals = Array.isArray(val) ? val : [], opts = d.o.map(optPair), known = opts.map(o => o[0]), extra = vals.filter(v => !known.includes(v));
    return `<fieldset class="field${full}" data-k="${d.k}" data-t="multi"><legend>${esc(d.l)}</legend><div class="checks">${opts.map(([v, l]) => `<label class="check"><input type="checkbox" value="${esc(v)}" ${vals.includes(v) ? 'checked' : ''}>${esc(l)}</label>`).join('')}</div>${d.c ? `<label class="help" for="${id}-c">其他（自訂，以頓號分隔）</label><input type="text" id="${id}-c" data-custom value="${esc(extra.join('、'))}">` : ''}${help}</fieldset>`;
  }
  if (d.t === 'select') {
    const opts = d.o.map(optPair), known = opts.map(o => String(o[0])), v = val === undefined || val === null ? '' : String(val), isCustom = d.c && v && !known.includes(v);
    return `<div class="field${full}"><label for="${id}"${rq}>${esc(d.l)}</label><select id="${id}" data-k="${d.k}" ${d.c ? 'data-hascustom' : ''}${dsc}><option value="">請選擇</option>${opts.map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === v ? 'selected' : ''}>${esc(ol)}</option>`).join('')}${d.c ? `<option value="__c" ${isCustom ? 'selected' : ''}>其他（自訂）</option>` : ''}</select>${d.c ? `<input type="text" data-custom-for="${id}" aria-label="${esc(d.l)}（自訂）" placeholder="請輸入自訂內容" value="${esc(isCustom ? v : '')}" ${isCustom ? '' : 'hidden'}>` : ''}${help}</div>`;
  }
  if (d.t === 'textarea') return `<div class="field${full}"><label for="${id}"${rq}>${esc(d.l)}</label><textarea id="${id}" data-k="${d.k}" rows="${d.rows || 3}" placeholder="${esc(d.ph || '')}" ${d.max ? `maxlength="${d.max}" data-count` : ''}${dsc}>${esc(val ?? '')}</textarea>${d.max ? `<span class="counter">${String(val ?? '').length} / ${d.max}</span>` : ''}${help}</div>`;
  return `<div class="field${full}"><label for="${id}"${rq}>${esc(d.l)}</label><input type="${d.t}" id="${id}" data-k="${d.k}" value="${esc(val ?? '')}" ${d.min !== undefined ? `min="${d.min}"` : ''} ${d.max !== undefined ? `max="${d.max}"` : ''} placeholder="${esc(d.ph || '')}"${dsc}>${help}</div>`;
};
V.form = (defs, obj, ns, cls = '') => `<div class="form ${cls}" data-form="${ns}">${defs.map(d => V.field(d, obj?.[d.k], ns)).join('')}</div>`;
V.chipsInput = (k, vals, ph = '輸入後按 Enter 新增') => `<div class="chipsin" data-chips="${k}">${(vals || []).map(v => `<span class="chip" data-v="${esc(v)}">${esc(v)}<button type="button" data-act="chipDel" aria-label="移除 ${esc(v)}">×</button></span>`).join('')}<input type="text" data-chipadd placeholder="${esc(ph)}" aria-label="新增標籤"></div>`;
V.readChips = (root, k) => [...root.querySelectorAll(`[data-chips="${k}"] .chip`)].map(x => x.dataset.v);
V.collect = (root, defs) => {
  const out = {};
  defs.forEach(d => {
    if (d.t === 'chips') { out[d.k] = V.readChips(root, d.k); return; }
    if (d.t === 'multi') { const fs = root.querySelector(`[data-k="${d.k}"][data-t="multi"]`); if (!fs) return; const v = [...fs.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value); const cu = fs.querySelector('[data-custom]'); if (cu && cu.value.trim()) v.push(...cu.value.split(/[、,，]/).map(s => s.trim()).filter(Boolean)); out[d.k] = v; return; }
    const el = root.querySelector(`[data-k="${d.k}"]`); if (!el) return;
    if (d.t === 'switch') out[d.k] = el.checked;
    else if (d.t === 'number') out[d.k] = el.value === '' ? null : Number(el.value);
    else if (d.t === 'select' && el.value === '__c') out[d.k] = (root.querySelector(`[data-custom-for="${el.id}"]`)?.value || '').trim();
    else out[d.k] = el.value.trim ? el.value.trim() : el.value;
  });
  return out;
};
V.validateNums = (obj, defs) => defs.filter(d => d.t === 'number' && obj[d.k] !== null && obj[d.k] !== undefined && (!isFinite(obj[d.k]) || (d.min !== undefined && obj[d.k] < d.min) || (d.max !== undefined && obj[d.k] > d.max))).map(d => `${d.l} 需介於 ${d.min}–${d.max}`);
V.choices = (name, opts, cur, type = 'radio') => `<div class="choices">${opts.map(o => `<label class="choice"><input type="${type}" name="${name}" value="${esc(o.v)}" ${(type === 'radio' ? cur === o.v : (cur || []).includes(o.v)) ? 'checked' : ''}><span class="ci">${icon(o.icon || 'target')}</span><b>${esc(o.label)}</b>${o.desc ? `<span>${esc(o.desc)}</span>` : ''}</label>`).join('')}</div>`;

/* ---------- 共用推導 ---------- */
EC.currentSuggestion = (c) => {
  const f = EC.latestFeedback(c), d = EC.latestDecision(c);
  if (d && (!f || d.feedbackId === f.id)) return { ...d, saved: true, level: d.teacherOverride || d.to };
  const p = EC.decide(EC.basisInputs(c), c.difficultyConfig, c.currentLevel); return { ...p, saved: false, level: p.to, lessonNo: EC.nextLessonNo(c) };
};
EC.todos = (c) => {
  const t = [], f = EC.latestFeedback(c), sug = EC.currentSuggestion(c), next = EC.nextLessonNo(c);
  const lastDone = [...c.lessons].filter(l => l.status === 'done').sort((a, b) => b.no - a.no)[0];
  if (lastDone && !c.feedback.find(x => x.lessonNo === lastDone.no)) t.push(['warn', `第 ${lastDone.no} 堂尚未輸入學習回饋`, 'feedback']);
  if (!f) t.push(['warn', '尚無任何學習回饋，建議先新增', 'feedback']);
  if (sug.needsConfirm && !sug.confirmed) t.push(['bad', '難度判斷資料不足或矛盾，需要教師確認', 'difficulty']);
  const drafts = c.plans.filter(p => p.status === 'draft').length; if (drafts) t.push(['warn', `${drafts} 份教案草稿待審核`, 'planning']);
  if (!c.plans.find(p => p.lessonNo === next && p.status !== 'rejected')) t.push(['', `完成第 ${next} 堂「${EC.topicFor(c, next)}」的智慧備課`, 'planning']);
  if (f && (!c.analyses[0] || c.analyses[0].createdAt < f.updatedAt)) t.push(['', '有新回饋尚未分析', 'analysis']);
  c.executions.filter(x => x.status === 'waiting' || x.status === 'failed').slice(0, 2).forEach(x => t.push([x.status === 'failed' ? 'bad' : 'warn', `工作流程「${x.workflowName}」${x.status === 'failed' ? '失敗' : '等待中'}`, 'workflow']));
  c.workflows.filter(w => w.enabled && w.schedule?.enabled).forEach(w => { const [h, m] = (w.schedule.time || '07:30').split(':').map(Number); const due = new Date(); due.setHours(h, m, 0, 0); const ran = c.executions.find(x => x.workflowId === w.id && x.createdAt.slice(0, 10) === EC.isoDay()); if (new Date() > due && !ran) t.push(['warn', `排程時間 ${w.schedule.time} 已到（背景排程待後端部署，請手動執行）`, 'workflow']); });
  if (!EC.store.cloud && !EC.store.local) t.push(['bad', '此環境無法保存資料，請匯出 JSON 備份', 'system']);
  return t;
};
EC.busy = (msg) => { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `<span class="spin"></span> ${esc(msg)}`; document.getElementById('toasts').appendChild(d); return () => d.remove(); };
EC.notify = (kind, msg, tone = 'ok') => { const n = EC.S.teacher.notify || {}; if (n[kind] === false) return; EC.toast(msg, tone); };

/* ---------- 共用業務動作 ---------- */
EC.saveFeedback = async (c, rec, trigger = 'onFeedback') => {
  rec.lessonNo = rec.lessonNo ? Math.round(rec.lessonNo) : EC.nextLessonNo(c);
  let f = c.feedback.find(x => x.lessonNo === rec.lessonNo);
  if (f) { Object.entries(rec).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) f[k] = v; }); f.updatedAt = nowISO(); }
  else { f = ent('fb', { lessonNo: rec.lessonNo, date: EC.isoDay(), source: 'manual', compSource: 'self', comprehension: null, quiz: null, application: null, practice: null, independent: null, participation: null, validRate: null, hardRatio: null, easyRatio: null, progress: '', questions: '', commonErrors: '', observations: '', hardest: [], positives: '', suggestions: [], scoreBands: null, isDemo: false, ...rec }); c.feedback.push(f); }
  if (EC.S.settings.automation.autoRecord) {
    let l = c.lessons.find(x => x.no === f.lessonNo);
    if (!l) { l = ent('les', { no: f.lessonNo, date: f.date, topic: EC.topicFor(c, f.lessonNo), level: c.currentLevel, status: 'done', planId: null, notes: '' }); c.lessons.push(l); }
    else if (l.status !== 'done') { l.status = 'done'; l.date = f.date || l.date; }
    l.feedbackId = f.id;
  }
  EC.audit('新增學習回饋', `第 ${f.lessonNo} 堂（${{ manual: '手動', survey: '問卷', import: '匯入', nl: '自然語言' }[rec.source] || rec.source}）`, c.id); EC.markDirty(c.id);
  if (EC.S.settings.automation.autoAnalyze) await EC.runTrigger(c, trigger);
  if (EC.R) EC.R.fireEvent('onFeedback').then(() => EC.S.routines.some(r => r.when?.type === 'event') && EC.render());
  return f;
};
EC.runTrigger = async (c, trigger) => {
  const has = c.workflows.some(w => w.enabled && (w.triggers || []).includes(trigger)); if (!has) return;
  const done = EC.busy('事件觸發：工作流程前景執行中…');
  try { const outs = await EC.fireTrigger(c, trigger); const x = outs[outs.length - 1]; if (x) EC.notify('workflow', `工作流程「${x.workflowName}」${{ success: '已完成', waiting: '已暫停等待教師', failed: '失敗：' + x.error }[x.status] || x.status}`, x.status === 'failed' ? 'bad' : 'ok'); }
  finally { done(); EC.render(); }
};
EC.doAnalysis = async (forceRule) => {
  const c = EC.cls(); if (!c) return; if (!c.feedback.length) { EC.toast('請先新增學習回饋', 'bad'); return; }
  const done = EC.busy(!forceRule && EC.ai.available('analysis') ? `${EC.aiName()} 分析中…` : '規則式分析中…');
  try { const a = await EC.runAnalysis(c, { forceRule }); EC.ui.analysisId = a.id; EC.toast(a.error || '分析完成', a.error ? 'bad' : 'ok'); } finally { done(); }
  EC.go('analysis');
};
EC.doPrep = async (instruction, opts = {}) => {
  const c = EC.cls(); if (!c) { EC.toast('請先建立班級', 'bad'); return; }
  const sug = EC.currentSuggestion(c), lv = sug.level;
  if (!EC.latestFeedback(c) && !(await EC.confirm('尚無學習回饋', `系統將以目前難度 Lv.${c.currentLevel} 生成第 ${EC.nextLessonNo(c)} 堂教案草稿。是否繼續？`, { okText: '繼續生成' }))) return;
  if (EC.latestFeedback(c) && sug.needsConfirm && !sug.confirmed && !(await EC.confirm('需要教師確認', `${esc(sug.reasons.join(' '))}<br><br>系統維持 Lv.${lv}。確認以此難度生成教案草稿？`, { okText: `以 Lv.${lv} 生成` }))) return;
  let d = sug.saved ? c.decisions.find(x => x.id === sug.id) : EC.decideForClass(c);
  if (sug.needsConfirm) d.confirmed = true;
  const dd = { ...d, to: d.teacherOverride || d.to };
  const dup = c.plans.find(p => p.inputHash === EC.planInputHash(c, dd) && p.status !== 'rejected');
  if (dup && !instruction && !(await EC.confirm('已有相同輸入的教案', `「${esc(dup.title)}」使用相同的資料與設定生成。仍要再生成一份新的草稿嗎？`, { okText: '仍要生成' }))) { EC.ui.planId = dup.id; EC.go('planning'); return; }
  const done = EC.busy(EC.ai.available('plan') ? `${EC.aiName()} 正在寫教案與課堂內容（約 30–90 秒）…` : '規則式範本生成中…');
  try { const no = dd.lessonNo || EC.nextLessonNo(c), contentP = EC.buildContent(c, no, dd.to, { instruction }).catch(() => null);
    const p = await EC.generatePlan(c, dd, { instruction, variant: dup ? Date.now() % 3 : 0 }); const ct = await contentP; if (ct) EC.attachContent(c, p, ct);
    EC.ui.planId = p.id; EC.ui.planEdit = false; EC.ui.cEdit = false; EC.ui.planTab = opts.tab || 'content'; EC.notify('plan', p.versions[0].note, p.mode === 'ai' ? 'ok' : ''); }
  catch (e) { EC.toast('生成失敗：' + (e.message || e), 'bad'); }
  finally { done(); }
  EC.go('planning');
};
EC.applyLevel = async (lv, override) => {
  const c = EC.cls(), sug = EC.currentSuggestion(c);
  const msg = override && lv !== sug.to ? `系統建議 Lv.${sug.to}，您指定 Lv.${lv}。教師決定會被記錄，並作為下一堂教案的難度。` : `採用 Lv.${lv} 作為目前教學難度？`;
  if (!(await EC.confirm('確認教學難度', msg, { okText: `採用 Lv.${lv}` }))) return false;
  const d = sug.saved ? c.decisions.find(x => x.id === sug.id) : EC.decideForClass(c);
  if (lv !== d.to) d.teacherOverride = lv; d.confirmed = true; d.applied = true; c.currentLevel = lv;
  EC.audit('套用教學難度', `Lv.${lv}${d.teacherOverride ? '（教師指定）' : ''}`, c.id); EC.markDirty(c.id); EC.toast(`已採用 Lv.${lv}`, 'ok'); EC.render(); return true;
};
EC.curPlan = () => { const c = EC.cls(); return c && (c.plans.find(x => x.id === EC.ui.planId) || c.plans[0]); };
EC.resumeWaitingFor = async (c, planId) => {
  const waiting = c.executions.filter(x => x.status === 'waiting' && x.context.planId === planId && x.steps.find(s => s.status === 'waiting')?.type === 'review');
  for (const x of waiting) await EC.resumeExecution(c, x.id);
  if (waiting.length) EC.notify('workflow', `已繼續執行 ${waiting.length} 個等待審核的工作流程`);
};
EC.syncAutomation = () => {
  const a = EC.S.settings.automation;
  EC.S.classes.forEach(c => { const w = c.workflows[0]; if (!w) return; const t = new Set(w.triggers || []);
    ['onFeedback', 'onImport'].forEach(k => a.autoAnalyze ? t.add(k) : t.delete(k)); a.autoRecord ? t.add('onLessonComplete') : t.delete('onLessonComplete');
    w.triggers = [...t]; w.schedule = { ...(w.schedule || {}), enabled: a.schedulePref !== 'none', time: a.scheduleTime || '07:30', note: '待後端部署' }; EC.markDirty(c.id); });
};
EC.FB_FIELDS = [
  { k: 'lessonNo', l: '堂次', t: 'number', min: 1, max: 500 }, { k: 'date', l: '日期', t: 'date' },
  { k: 'comprehension', l: '課堂理解程度（%）', t: 'number', min: 0, max: 100 }, { k: 'compSource', l: '理解程度來源', t: 'select', o: [['self', '學生自陳（問卷）'], ['teacher', '教師評估']] },
  { k: 'quiz', l: '測驗平均成績（%）', t: 'number', min: 0, max: 100, help: '客觀評量，與自陳理解分開呈現' }, { k: 'application', l: '知識應用評量（%）', t: 'number', min: 0, max: 100 },
  { k: 'practice', l: '實作完成率（%）', t: 'number', min: 0, max: 100 }, { k: 'independent', l: '獨立完成率（%）', t: 'number', min: 0, max: 100 },
  { k: 'participation', l: '課堂參與程度（%）', t: 'number', min: 0, max: 100, help: '參與程度不會取代學習成果' }, { k: 'validRate', l: '有效回覆率／資料涵蓋率（%）', t: 'number', min: 0, max: 100 },
  { k: 'hardRatio', l: '認為課程太困難的比例（%）', t: 'number', min: 0, max: 100 }, { k: 'questions', l: '學生提問情況', t: 'select', o: ['很少', '普通', '踴躍'], c: 1 },
  { k: 'progress', l: '教學進度', t: 'select', o: ['超前', '符合', '落後'] },
  { k: 'commonErrors', l: '常見錯誤（以頓號分隔）', t: 'textarea', full: 1 }, { k: 'observations', l: '教師觀察紀錄', t: 'textarea', full: 1 },
];
EC.editFbModal = (c, f) => {
  const defs = EC.FB_FIELDS;
  EC.modal({ title: `編輯第 ${f.lessonNo} 堂回饋`, wide: true, body: `<div id="efForm">${V.form(defs, f, 'ef')}</div><h4 class="mt">成績分布（人數，選填；班級彙整，不含個人資料）</h4><div class="form three" id="efBands">${EC.BANDS.map(([k, l]) => `<div class="field"><label for="efb-${k}">${l} 分</label><input type="number" min="0" max="500" id="efb-${k}" data-band="${k}" value="${f.scoreBands?.[k] ?? ''}"></div>`).join('')}</div>`, foot: '<button class="btn" data-c2>取消</button><button class="btn gold" data-s>儲存</button>',
    onMount: m => { m.querySelector('[data-c2]').onclick = EC.closeModal; m.querySelector('[data-s]').onclick = () => {
      const v = V.collect(m.querySelector('#efForm'), defs), errs = V.validateNums(v, defs); if (errs.length) { EC.toast(errs[0], 'bad'); return; }
      if (v.lessonNo !== f.lessonNo && c.feedback.some(x => x !== f && x.lessonNo === v.lessonNo)) { EC.toast(`第 ${v.lessonNo} 堂已有紀錄`, 'bad'); return; }
      const sb = {}; let any = false; m.querySelectorAll('[data-band]').forEach(i => { if (i.value !== '') { sb[i.dataset.band] = Math.max(0, Math.round(Number(i.value) || 0)); any = true; } });
      Object.assign(f, v, { scoreBands: any ? sb : null, updatedAt: nowISO() }); EC.audit('編輯學習回饋', `第 ${f.lessonNo} 堂`, c.id); EC.markDirty(c.id); EC.closeModal(); EC.render(); EC.toast('已更新', 'ok'); }; } });
};

/* 新增／編輯班級（基本資料與學生群體） */
V.classModal = (c) => {
  const isNew = !c, cur = EC.cls(); const base = c || EC.normalizeClass({ environment: cur ? { ...cur.environment } : undefined, teaching: cur ? { ...cur.teaching } : undefined });
  EC.modal({ title: isNew ? '新增班級' : `編輯班級：${c.name}`, wide: true,
    body: `<div class="form three"><div class="field"><label for="cmName" class="req">班級名稱</label><input id="cmName" type="text" value="${esc(isNew ? '' : base.name)}"></div><div class="field"><label for="cmCourse">課程名稱</label><input id="cmCourse" type="text" value="${esc(base.course.name)}"></div><div class="field"><label for="cmSem">學期</label><input id="cmSem" type="text" value="${esc(base.semester)}"></div>
      <div class="field"><label for="cmDomain">科目領域</label><input id="cmDomain" type="text" value="${esc(base.course.domain)}" placeholder="例如：數學"></div><div class="field c2"><span class="lab">班級標籤</span>${V.chipsInput('cmTags', base.tags)}</div></div>
      <h3 style="margin:16px 0 10px">學生群體設定（僅班級層級資料）</h3><div id="cmGroup">${V.form(EC.FIELDS.group, base.group, 'cm')}</div>
      <h3 style="margin:16px 0 4px">地域與學生背景</h3><p class="small muted" style="margin:0 0 10px">教案與課程規劃會用這些資訊選擇在地例子與語言支持方式。請只填寫您實際了解的情況，避免以地區或族群做概括描述。</p><div id="cmLocale">${V.form(EC.LOCALE_FIELDS, base.locale || {}, 'cl')}</div>${isNew && cur ? '<p class="note small mt">新班級會先沿用目前班級的教學方式與環境設定，建立後可再修改。</p>' : ''}`,
    foot: `<button class="btn" data-close2>取消</button><button class="btn gold" data-save>${isNew ? '建立班級' : '儲存'}</button>`,
    onMount: m => {
      m.querySelector('[data-close2]').onclick = EC.closeModal;
      m.querySelector('[data-save]').onclick = () => {
        const name = m.querySelector('#cmName').value.trim(); if (!name) { EC.toast('請填寫班級名稱', 'bad'); return; }
        const g = V.collect(m.querySelector('#cmGroup'), EC.FIELDS.group); const errs = V.validateNums(g, EC.FIELDS.group); if (errs.length) { EC.toast(errs[0], 'bad'); return; }
        const lo = V.collect(m.querySelector('#cmLocale'), EC.LOCALE_FIELDS); const extra = { semester: m.querySelector('#cmSem').value.trim(), tags: V.readChips(m, 'cmTags'), locale: { ...(isNew ? {} : c.locale), ...lo } }, cname = m.querySelector('#cmCourse').value.trim(), dom = m.querySelector('#cmDomain').value.trim();
        if (isNew) { const nc = EC.newClass({ ...base, ...extra, name, code: g.code, group: g, course: { ...base.course, name: cname, domain: dom } }); nc.workflows = [EC.defaultWorkflow(EC.S.settings.automation)]; EC.S.classes.push(nc); EC.S.activeClassId = nc.id; EC.ui.classSel = nc.id; EC.audit('新增班級', name, nc.id); EC.markDirty(nc.id); EC.toast('已建立班級，請接著設定課程與環境', 'ok'); }
        else { Object.assign(c, extra); c.name = name; c.code = g.code; c.group = { ...c.group, ...g, updatedAt: nowISO() }; c.course.name = cname; c.course.domain = dom; EC.audit('編輯班級', name, c.id); EC.markDirty(c.id); EC.toast('已儲存班級設定', 'ok'); }
        EC.closeModal(); EC.render();
      };
    } });
};
}
