/* AI 智學羅盤 — 地域與學生背景、依個別紀錄分層分組、跨班級比較、課程規劃（含完整 PPTX 與 Word） */
{
const EC = window.EC, { uid, nowISO, isNum, round, clamp, esc } = EC;

/* =========================================================
   一、地域與學生背景
   ========================================================= */
EC.REGION_TYPES = ['都會區', '城鎮', '偏鄉', '原住民族地區', '離島', '海外（華語／僑校）', '線上跨區', '其他'];
EC.LANGS = ['華語', '臺灣台語', '客家語', '原住民族語', '新住民語言', '英語', '其他語言'];
EC.LOCALE_FIELDS = [
  { k: 'type', l: '地區類型', t: 'select', o: EC.REGION_TYPES, c: 1 },
  { k: 'place', l: '地區名稱', t: 'text', ph: '例如：臺東縣池上鄉、澎湖縣馬公市' },
  { k: 'langs', l: '學生主要使用語言', t: 'multi', o: EC.LANGS, c: 1, full: 1 },
  { k: 'langNote', l: '語言需求說明', t: 'textarea', ph: '例如：約三成學生家中使用越南語，華語閱讀較慢；部分長輩習慣以台語溝通' },
  { k: 'context', l: '在地生活情境', t: 'textarea', ph: '在地產業、文化、學生熟悉的生活經驗。例如：稻作與觀光、漁港與潮汐、部落祭儀、捷運通勤' },
  { k: 'examples', l: '可用的在地例子與資源', t: 'textarea', ph: '每行一個。例如：池上便當的成本計算、社區圖書館、在地農會' },
];
EC.normalizeLocale = (c) => { c.locale = { type: '', place: '', langs: [], langNote: '', context: '', examples: '', ...(c.locale || {}) }; if (!Array.isArray(c.locale.langs)) c.locale.langs = []; return c; };
const splitItems = (t, comma) => String(t || '').split(comma ? /[\n；;。、]+/ : /[\n；;。]+/).map(s => s.replace(/^\s*(?:•|-|\d+[.、)])\s*/, '').trim()).filter(s => s.length >= 2).slice(0, 12);
EC.localeItems = (L) => { const ex = splitItems(L?.examples, true), cx = splitItems(L?.context, false); return ex.length ? ex : cx; };
EC.hasLocale = (L) => !!(L && (L.type || L.place || L.context || L.examples || L.langNote || (L.langs || []).some(x => x !== '華語')));
EC.localeLabel = (L) => [L?.type, L?.place].filter(Boolean).join('・') || '未設定';
EC.localeContext = (L) => EC.hasLocale(L) ? { 地區類型: L.type || '未設定', 地區名稱: L.place || '未設定', 主要語言: L.langs, 語言需求: L.langNote || '', 在地生活情境: L.context || '', 在地例子與資源: EC.localeItems(L) } : null;
/* 依地域背景產生的教學建議（只根據教師填寫的內容與客觀條件，不做族群或地區的刻板推論） */
EC.localeAdvice = (L, env = {}) => {
  const out = [], langs = L?.langs || [];
  if (!EC.hasLocale(L)) return out;
  const items = EC.localeItems(L);
  if (items.length) out.push(`舉例與作業情境優先使用教師提供的在地素材：${items.slice(0, 4).join('、')}。`);
  if (L.langNote) out.push(`語言支持（依教師說明：${L.langNote}）：關鍵詞提供圖示或對照，指令句子簡短，重要步驟同時口說與寫出。`);
  else if (langs.some(x => x !== '華語')) out.push(`語言資源：學生也使用${langs.filter(x => x !== '華語').join('、')}，可鼓勵學生用熟悉的語言分享生活例子。`);
  if (/海外/.test(L.type)) out.push('華語程度可能差異大：關鍵詞加注音或拼音，閱讀材料分長短兩版。');
  if (/偏鄉|離島|原住民族/.test(L.type) || env.network === '無網路' || env.network === '網路不穩定') out.push('資源與交通：教材與素材提前準備紙本與離線版本，不依賴即時下載。');
  if (/線上跨區/.test(L.type)) out.push('跨區線上：學生生活情境不同，舉例時邀請學生分享自己所在地的例子。');
  out.push('在地素材由教師確認後使用，避免以地區或族群做刻板化描述。');
  return out;
};
/* 把地域背景加進教案段落（規則式與 AI 結果共用；已有在地內容時不重複加入） */
EC.applyLocale = (S, c, topic, v = 0) => {
  const L = c.locale; if (!EC.hasLocale(L)) return S;
  const items = EC.localeItems(L), ex = items.length ? items[Math.abs(v) % items.length] : '';
  const has = (k, s) => String(S[k] || '').includes(s);
  if (ex && !has('lecture', '在地連結')) S.lecture = `${S.lecture || ''}\n• 在地連結：以「${ex}」作為生活情境例子，說明「${topic}」如何運用。`.trim();
  if (ex && !has('exGeneral', '在地情境')) S.exGeneral = `${S.exGeneral || ''}\n（在地情境）把「${topic}」應用到「${ex}」，寫出或做出你的做法。`.trim();
  if (ex && !has('homework', '在地觀察')) S.homework = `${S.homework || ''}\n• 在地觀察：在生活周遭找一個和「${ex}」類似的例子，下堂課分享。`.trim();
  const adv = EC.localeAdvice(L, c.environment).filter(a => !has('notes', a.slice(0, 8)));
  if (adv.length && !has('notes', '地域背景')) S.notes = `${S.notes || ''}\n• 地域背景（${EC.localeLabel(L)}）：\n${adv.map(a => `• ${a}`).join('\n')}`.trim();
  return S;
};

/* =========================================================
   二、依個別紀錄分層分組
   ========================================================= */
EC.TIERS = { basic: '基礎組', std: '標準組', adv: '挑戰組' };
EC.TIER_RULE = { lo: 50, hi: 78 };
/* 分數：理解（1–5 → 0–100）與練習完成（獨立 100、協助後 60、未完成 10）的平均；覺得太難扣 8 分 */
EC.studentScore = (c, s, recent = 3) => {
  const ns = (c.studentNotes || []).filter(n => n.sid === s.id && n.att !== 'out').sort((a, b) => a.lessonNo - b.lessonNo).slice(-recent);
  const parts = []; ns.forEach(n => { if (isNum(n.und)) parts.push((n.und - 1) / 4 * 100); if (n.done === 'ind') parts.push(100); else if (n.done === 'help') parts.push(60); else if (n.done === 'no') parts.push(10); });
  if (!parts.length) return null;
  const hard = ns.filter(n => n.feel === 'hard').length / ns.length;
  return { score: clamp(round(parts.reduce((a, b) => a + b, 0) / parts.length - hard * 8), 0, 100), n: ns.length, lessons: ns.map(n => n.lessonNo) };
};
EC.suggestTiers = (c, recent = 3) => {
  const groups = { basic: [], std: [], adv: [] }, unknown = [];
  EC.activeStudents(c).forEach(s => {
    const sc = EC.studentScore(c, s, recent), st = EC.studentStats(c, s);
    if (!sc) { unknown.push({ sid: s.id, seat: s.seat }); return; }
    let tier = sc.score < EC.TIER_RULE.lo ? 'basic' : sc.score >= EC.TIER_RULE.hi ? 'adv' : 'std';
    if (st.flags.length && tier !== 'basic') tier = 'basic';
    groups[tier].push({ sid: s.id, seat: s.seat, score: sc.score, flags: st.flags });
  });
  Object.values(groups).forEach(g => g.sort((a, b) => a.seat - b.seat));
  return { groups, unknown, recent, at: nowISO() };
};
EC.tierSeats = (c) => {
  const T = c.tiering; if (!T?.confirmed) return null; const seat = id => c.students.find(s => s.id === id && s.active)?.seat;
  const g = {}; Object.keys(EC.TIERS).forEach(k => { g[k] = (T.groups[k] || []).map(seat).filter(Boolean).sort((a, b) => a - b); });
  return g;
};
EC.tierContext = (c) => {
  const g = EC.tierSeats(c); if (!g) return null;
  const flagged = EC.studentSummary(c).flagged.map(x => ({ 座號: x.seat, 提示: x.flags }));
  return { 基礎組座號: g.basic, 標準組座號: g.std, 挑戰組座號: g.adv, 建議關注: flagged, 分組時間: c.tiering.confirmedAt };
};
/* 把分組加進教案段落（座號層級，不含代號） */
EC.applyTiering = (S, c, lv) => {
  const g = EC.tierSeats(c); if (!g) return S;
  const seats = a => a.length ? `座號 ${a.join('、')}` : '（無）';
  const tag = (k, name, list, extra) => { if (!String(S[k] || '').includes('對象：' + name)) S[k] = `對象：${name}（${seats(list)}）${extra ? '｜' + extra : ''}\n${S[k] || ''}`.trim(); };
  tag('exBasic', '基礎組', g.basic, '教師或小幫手陪同，使用逐步步驟卡');
  tag('exGeneral', '標準組', g.std, '兩人一組互相檢查後獨立完成');
  tag('exAdvanced', '挑戰組', g.adv, '完成後擔任小幫手或挑戰延伸題');
  const flagged = EC.studentSummary(c).flagged;
  if (flagged.length && !String(S.remedial || '').includes('個別補救')) S.remedial = `${S.remedial || ''}\n• 個別補救（依個別紀錄，僅以座號標示）：\n${flagged.map(x => `• 座號 ${x.seat}（${x.flags[0]}）：課堂中段先個別確認關鍵步驟，提供 Lv.${clamp((lv || 3) - 1, 1, 5)} 步驟卡，課後再以 1 題檢核確認。`).join('\n')}`.trim();
  if (!String(S.notes || '').includes('分層分組')) S.notes = `${S.notes || ''}\n• 分層分組（教師於 ${EC.fmtDT(c.tiering.confirmedAt)} 確認）：基礎組 ${g.basic.length} 人、標準組 ${g.std.length} 人、挑戰組 ${g.adv.length} 人；座位建議同組相鄰，挑戰組可分散到各組擔任小幫手。`.trim();
  return S;
};

/* =========================================================
   三、跨班級比較
   ========================================================= */
EC.classMetrics = (c) => {
  const fs = EC.sortedFeedback(c), comp = fs.filter(f => isNum(f.comprehension)), last = fs[fs.length - 1] || null;
  const rec3 = comp.slice(-3), prev3 = comp.slice(-6, -3);
  const avg = a => a.length ? round(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const a3 = avg(rec3.map(f => f.comprehension)), p3 = avg(prev3.map(f => f.comprehension));
  // 各單元平均理解（依課綱單元；沒有單元時以每堂主題計算）
  const byUnit = {};
  comp.forEach(f => { const u = EC.unitOfLesson(c, f.lessonNo)?.name || EC.topicFor(c, f.lessonNo); (byUnit[u] = byUnit[u] || []).push(f.comprehension); });
  const units = Object.entries(byUnit).map(([name, v]) => ({ name, avg: avg(v), n: v.length })).sort((a, b) => a.avg - b.avg);
  return { c, region: c.locale?.type || '未設定', place: c.locale?.place || '', size: Number(c.group.size) || null, level: c.currentLevel,
    lessons: fs.length, last: last ? last.comprehension : null, avg3: a3, trend: isNum(a3) && isNum(p3) ? a3 - p3 : null,
    hard: avg(fs.slice(-3).map(f => f.hardRatio).filter(isNum)), ind: avg(fs.slice(-3).map(f => f.independent ?? f.practice).filter(isNum)),
    hardest: units[0] && units[0].avg < (c.difficultyConfig?.lower || 60) ? units[0] : null, units, follow: EC.studentSummary(c).followOpen.length };
};
EC.compareByRegion = (cs) => {
  const rows = cs.map(EC.classMetrics), g = {};
  rows.forEach(r => { (g[r.region] = g[r.region] || []).push(r); });
  const avg = a => { const v = a.filter(isNum); return v.length ? round(v.reduce((x, y) => x + y, 0) / v.length) : null; };
  const regions = Object.entries(g).map(([region, rs]) => ({ region, classes: rs.length, avg3: avg(rs.map(r => r.avg3)), hard: avg(rs.map(r => r.hard)), level: avg(rs.map(r => r.level)), withData: rs.filter(r => isNum(r.avg3)).length }));
  // 各班共同的困難單元：同名單元在 2 個以上班級低於降低門檻
  const unitMap = {};
  rows.forEach(r => r.units.forEach(u => { if (u.avg < (r.c.difficultyConfig?.lower || 60)) (unitMap[u.name] = unitMap[u.name] || []).push({ cls: r.c.name, region: r.region, avg: u.avg }); }));
  const shared = Object.entries(unitMap).map(([name, list]) => ({ name, list })).sort((a, b) => b.list.length - a.list.length);
  return { rows, regions, shared };
};

/* =========================================================
   四、課程規劃
   ========================================================= */
EC.CP_LEVEL = { 零基礎: 1, 初階: 2, 中等: 3, 進階: 4, 程度不一: 2 };
EC.newCoursePlanInput = (c) => {
  const base = { title: '', domain: '', ageGroup: '成人', baseline: '初階', size: 25, lessons: 8, minutes: 50, mode: '實體', network: '穩定網路',
    goals: '', units: '', assessment: ['隨堂測驗', '實作作品', '課後問卷'], tiered: true, teachingSlides: false, instruction: '', classId: '',
    locale: { type: '', place: '', langs: ['華語'], langNote: '', context: '', examples: '' } };
  if (!c) return base;
  const syl = c.course.syllabus || [];
  return { ...base, classId: c.id, title: c.course.name || c.name, domain: c.course.domain || '', ageGroup: c.group.ageGroup || base.ageGroup, baseline: c.group.baseline || base.baseline,
    size: Number(c.group.size) || base.size, lessons: Number(c.course.totalLessons) || syl.length || base.lessons, minutes: Number(c.environment.duration) || 50, mode: c.environment.mode, network: c.environment.network,
    goals: c.course.objectives || '', units: (c.course.units || []).length ? EC.unitsResolved(c).map(u => `${u.name}｜${u.lessons}`).join('\n') : syl.map(s => s.topic).join('\n'),
    assessment: (c.teaching.assessment || []).length ? c.teaching.assessment : base.assessment, tiered: c.difficultyConfig?.tiered !== false,
    locale: { ...base.locale, ...(c.locale || {}) } };
};
/* 解析「單元｜堂數」或每行一個主題 */
EC.parseUnits = (txt, total) => {
  const rows = String(txt || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 40);
  if (!rows.length) return [];
  const parsed = rows.map(r => { const m = r.match(/^(.+?)[｜|:：]\s*(\d{1,2})\s*(?:堂)?$/); return m ? { name: m[1].trim(), n: Number(m[2]) } : { name: r, n: null }; });
  if (parsed.length === total && parsed.every(p => p.n === null)) return parsed.map(p => ({ name: p.name, n: 1, topicPerLesson: true }));
  const fixed = parsed.reduce((a, p) => a + (p.n || 0), 0), free = parsed.filter(p => !p.n).length;
  let left = Math.max(0, total - fixed); const out = parsed.map(p => ({ name: p.name, n: p.n }));
  out.forEach(p => { if (!p.n) { p.n = Math.max(1, Math.round(left / Math.max(1, free))); } });
  let sum = out.reduce((a, p) => a + p.n, 0);
  while (sum > total) { // 先縮減後面單元的堂數；單元比堂數多時，把最後兩個單元合併
    let k = out.length - 1; while (k >= 0 && out[k].n <= 1) k--;
    if (k >= 0) { out[k].n--; sum--; continue; }
    const last = out.pop(), prev = out[out.length - 1]; prev.name = `${prev.name}、${last.name}`; prev.n += last.n;
  }
  while (sum < total) { out[out.length - 1].n++; sum++; }
  return out.filter(p => p.n > 0);
};
const PHASES = [['入門', '認識與體驗'], ['基礎', '核心概念與基本操作'], ['練習', '練習與熟練'], ['應用', '情境應用'], ['整合', '整合與專題'], ['發表', '成果發表與回饋']];
const genericUnits = (title, total) => {
  const names = total <= 3 ? [`認識${title}`, `${title}實作`, '成果與回顧'] : total <= 6 ? [`認識${title}`, '核心概念', '基本技能', '情境應用', '專題實作', '成果發表'] : [`認識${title}`, '核心概念', '基本技能（一）', '基本技能（二）', '情境應用', '綜合練習', '專題規劃', '專題實作', '成果發表', '回顧與評量'];
  return EC.parseUnits(names.join('\n'), total);
};
const phaseOf = (i, n) => PHASES[Math.min(PHASES.length - 1, Math.floor(i / Math.max(1, n) * PHASES.length))];
/* 規則式課程規劃（非 AI） */
EC.generateCoursePlanRule = (inp) => {
  const N = clamp(Math.round(Number(inp.lessons) || 8), 1, 40), M = clamp(Math.round(Number(inp.minutes) || 50), 15, 480), title = inp.title.trim() || '新課程';
  const units = EC.parseUnits(inp.units, N).length ? EC.parseUnits(inp.units, N) : genericUnits(title, N);
  const L = inp.locale || {}, items = EC.localeItems(L), baseLv = EC.CP_LEVEL[inp.baseline] || 2;
  const senior = /高齡/.test(inp.ageGroup), kids = /國小/.test(inp.ageGroup), offline = inp.network === '無網路', online = inp.mode === '線上';
  const lessons = []; let no = 1;
  units.forEach((u, ui) => { for (let k = 0; k < u.n; k++, no++) {
    const ph = phaseOf(no - 1, N), topic = u.topicPerLesson ? u.name : u.n === 1 ? u.name : `${u.name}（${['一', '二', '三', '四', '五', '六', '七', '八'][k] || k + 1}）`;
    const lv = clamp(baseLv + (no > N * .45 ? 1 : 0) + (no > N * .8 && baseLv >= 3 ? 1 : 0), 1, 5);
    const ex = items.length ? items[(no - 1) % items.length] : '';
    const warm = Math.max(5, round(M * .12)), lec = round(M * (senior ? .2 : .22)), prac = round(M * .35), check = Math.max(5, round(M * .12));
    const flow = [['暖身與連結', warm, no === 1 ? '自我介紹與課程說明，了解學生的經驗與期待' : `快問快答複習第 ${no - 1} 堂重點`], ['概念講解與示範', lec, `${ph[0] === '入門' ? '用生活例子介紹' : '分段講解並示範'}「${topic}」${ex ? `，以「${ex}」為例` : ''}`],
      ['分層練習', prac, inp.tiered ? '基礎、標準、挑戰三組同時進行不同難度的任務' : '學生獨立或兩人一組完成練習'], ['隨堂檢核與回饋', check, '3 題檢核與匿名回饋']];
    const used = flow.reduce((a, f) => a + f[1], 0); flow.splice(3, 0, ['分享與討論', Math.max(0, M - used), '各組分享成果，教師歸納常見錯誤']);
    lessons.push({ no, unit: u.name, topic, phase: ph[1], level: lv, objective: `${{ 入門: '認識', 基礎: '理解並操作', 練習: '熟練', 應用: '應用', 整合: '整合運用', 發表: '展示與反思' }[ph[0]]}「${topic}」${ph[0] === '應用' && ex ? `於「${ex}」情境` : ''}`,
      flow: flow.filter(f => f[1] > 0).map(([label, minutes, activity]) => ({ label, minutes, activity: activity + (offline && /示範|練習/.test(label) ? '（離線：使用預先下載的素材與紙本步驟卡）' : '') })),
      localExample: ex || '', tiers: { basic: `依逐步步驟卡完成「${topic}」的基本任務（Lv.${clamp(lv - 1, 1, 5)}）`, std: `獨立完成「${topic}」的標準任務並自我檢查（Lv.${lv}）`, adv: `把「${topic}」延伸到新情境${ex ? `（如：${ex}）` : ''}，並協助同學（Lv.${clamp(lv + 1, 1, 5)}）` },
      assessment: ph[0] === '發表' ? '成果發表評分（內容、完成度、表達）' : no % Math.max(2, Math.round(N / 3)) === 0 ? '單元小測驗（5 題）＋課後回饋' : '3 題隨堂檢核＋課後回饋',
      homework: ph[0] === '發表' ? '完成學習反思單' : ex ? `生活任務：找一個和「${ex}」相關的例子，運用今天學到的方法` : `複習「${topic}」並完成 1 題練習`,
      materials: [offline ? '紙本步驟卡與講義' : '投影片與示範檔', senior ? '大字版講義' : '', kids ? '實物或圖卡' : '', online ? '線上分組討論室' : ''].filter(Boolean) });
  } });
  const goalsIn = String(inp.goals || '').split('\n').map(s => s.trim()).filter(Boolean);
  const goals = goalsIn.length ? goalsIn : [`理解「${title}」的核心概念與用途`, `能獨立完成「${title}」的基本任務`, `能把所學應用到${items[0] ? `「${items[0]}」等` : ''}生活情境`, '能檢查與改進自己的成果，並與同學合作'];
  const T = EC.S?.teacher?.assessWeights || { formative: 40, summative: 40, project: 10, attitude: 10 };
  return {
    title, overview: `本課程共 ${N} 堂、每堂 ${M} 分鐘，對象為${inp.ageGroup || '學員'}（${inp.baseline || '程度未設定'}，約 ${inp.size || '?'} 人），以${inp.mode}方式授課。課程由${units.map(u => `「${u.name}」`).slice(0, 4).join('、')}${units.length > 4 ? '等單元' : ''}組成，從${PHASES[0][1]}逐步進展到${PHASES[PHASES.length - 1][1]}。${EC.hasLocale(L) ? `教學情境結合${EC.localeLabel(L)}的在地經驗。` : ''}`,
    audience: [`年齡層：${inp.ageGroup || '未設定'}`, `知識基礎：${inp.baseline || '未設定'}`, `人數：約 ${inp.size || '?'} 人`, `授課方式：${inp.mode}｜網路：${inp.network}`],
    goals, units: units.map((u, i) => { const from = units.slice(0, i).reduce((a, x) => a + x.n, 0) + 1; return { name: u.name, from, to: from + u.n - 1 }; }),
    lessons, localization: EC.localeAdvice(L, { network: inp.network }),
    tiering: inp.tiered ? [`基礎組：步驟拆小、提供步驟卡與示範影片${senior ? '、放大字體' : ''}，教師優先巡視。`, '標準組：以本堂主要任務為主，兩人互相檢查後獨立完成。', '挑戰組：延伸到新情境或自訂題目，完成後擔任小幫手。', '分組依每堂個別紀錄動態調整，不固定標籤。'] : [],
    assessment: { formative: ['每堂 3 題隨堂檢核', '課後匿名回饋問卷', inp.assessment.includes('實作作品') ? '實作作品檢核表' : ''].filter(Boolean), summative: [inp.assessment.includes('專題報告') ? '期末專題報告' : '期末成果發表', '單元小測驗'], weights: T },
    resources: [...new Set(lessons.flatMap(l => l.materials))].concat(offline ? ['所有素材預先下載並備份到隨身碟'] : []),
    risks: [offline ? '無網路：所有活動須能離線進行。' : inp.network === '網路不穩定' ? '網路不穩定：示範與練習準備離線備案。' : '', senior ? '高齡學員：放慢節奏，每段後預留重複練習時間。' : '', inp.baseline === '程度不一' ? '程度差異大：分層任務必須同時進行，避免等待。' : '', '若某堂理解程度低於 60%，下一堂先複習再前進（可交由難度調節中心判斷）。'].filter(Boolean),
  };
};
/* 驗證與補齊（AI 結果也經過這裡；堂數與時間由程式校正） */
EC.normalizeCoursePlan = (p, inp) => {
  const rule = EC.generateCoursePlanRule(inp), N = rule.lessons.length, M = clamp(Math.round(Number(inp.minutes) || 50), 15, 480);
  const out = { ...rule, ...(p || {}) };
  const arr = (v, d) => Array.isArray(v) && v.length ? v.map(x => String(x)).filter(Boolean) : d;
  out.title = String(out.title || rule.title).slice(0, 80); out.overview = String(out.overview || rule.overview);
  out.audience = arr(out.audience, rule.audience); out.goals = arr(out.goals, rule.goals); out.localization = arr(out.localization, rule.localization);
  out.tiering = inp.tiered ? arr(out.tiering, rule.tiering) : []; out.resources = arr(out.resources, rule.resources); out.risks = arr(out.risks, rule.risks);
  out.assessment = { formative: arr(out.assessment?.formative, rule.assessment.formative), summative: arr(out.assessment?.summative, rule.assessment.summative), weights: rule.assessment.weights };
  const src = Array.isArray(p?.lessons) ? p.lessons : [];
  out.lessons = rule.lessons.map((r, i) => {
    const a = src[i] || {}, l = { ...r };
    ['unit', 'topic', 'objective', 'localExample', 'assessment', 'homework', 'phase'].forEach(k => { if (a[k] && typeof a[k] === 'string') l[k] = a[k].slice(0, 300); });
    if (isNum(Number(a.level)) && a.level) l.level = clamp(Math.round(Number(a.level)), 1, 5);
    if (a.tiers && typeof a.tiers === 'object') l.tiers = { basic: String(a.tiers.basic || r.tiers.basic), std: String(a.tiers.std || r.tiers.std), adv: String(a.tiers.adv || r.tiers.adv) };
    if (Array.isArray(a.materials) && a.materials.length) l.materials = a.materials.map(String).slice(0, 6);
    if (Array.isArray(a.flow) && a.flow.length) l.flow = a.flow.slice(0, 7).map((f, k) => ({ label: String(f.label || `活動 ${k + 1}`).slice(0, 30), minutes: Math.max(1, Math.round(Number(f.minutes) || 1)), activity: String(f.activity || '').slice(0, 240) }));
    l.flow = EC.fixTimeline(l.flow.map((f, k) => ({ ...f, key: 'f' + k })), M).map(({ label, minutes, activity }) => ({ label, minutes, activity }));
    return l;
  });
  const names = [...new Set(out.lessons.map(l => l.unit))];
  out.units = names.map(n => { const ls = out.lessons.filter(l => l.unit === n).map(l => l.no); return { name: n, from: Math.min(...ls), to: Math.max(...ls) }; });
  return out;
};
/* 產生課程規劃：AI 優先，失敗時改用規則式並清楚標示 */
EC.generateCoursePlan = async (inp) => {
  let raw = null, mode = 'rule', note = '規則式範本生成（非 AI）';
  if (EC.ai?.available('plan')) {
    try { raw = await EC.ai.coursePlan(inp); mode = 'ai'; note = 'Claude AI 生成'; }
    catch (e) { note = `Claude AI 生成失敗（${e.message || e.code || '未知原因'}），改用規則式範本`; raw = null; }
  }
  const plan = EC.normalizeCoursePlan(raw, inp);
  const cp = { id: uid('cp'), createdAt: nowISO(), updatedAt: nowISO(), mode, note, input: EC.clone(inp), plan };
  EC.S.coursePlans = EC.S.coursePlans || []; EC.S.coursePlans.unshift(cp); if (EC.S.coursePlans.length > 20) EC.S.coursePlans.length = 20;
  EC.audit('產生課程規劃', `${plan.title}（${mode === 'ai' ? 'AI' : '規則式'}，${plan.lessons.length} 堂）`); EC.markDirty();
  return cp;
};
/* 套用到班級：寫入課綱、單元與地域背景（需教師確認） */
EC.applyCoursePlanToClass = (cp, c) => {
  const p = cp.plan;
  c.course.name = p.title; c.course.totalLessons = p.lessons.length; c.course.syllabus = p.lessons.map(l => ({ topic: l.topic, objective: l.objective }));
  c.course.objectives = p.goals.join('\n'); c.course.units = p.units.map(u => ({ id: uid('unit'), name: u.name, lessons: u.to - u.from + 1, goal: '', criteria: '' }));
  c.environment.duration = Number(cp.input.minutes) || c.environment.duration;
  if (EC.hasLocale(cp.input.locale)) c.locale = { ...c.locale, ...cp.input.locale };
  c.course.versionLog = c.course.versionLog || []; c.course.versionLog.unshift({ at: nowISO(), note: `套用課程規劃「${p.title}」` });
  EC.audit('套用課程規劃到班級', `${p.title} → ${c.name}`, c.id); EC.markDirty(c.id);
};

/* ---------- 匯出：完整 PPTX ---------- */
const COL = { navy: '142D40', gold: 'C6A26A', ink: '29465B', cream: 'FAF9F6', line: 'E4DED1', basic: '2C7BE5', std: 'C6A26A', adv: '2E9E6B', soft: 'EEF4F9' };
const FONT = 'Microsoft JhengHei';
EC.exportCoursePPTX = async (cp, opts = {}) => {
  const P = await EC.loadVendor('pptx'), x = new P(), p = cp.plan, inp = cp.input; x.layout = 'LAYOUT_WIDE'; x.title = p.title; x.company = 'AI 智學羅盤'; x.author = EC.S?.teacher?.name || 'AI 智學羅盤';
  const W = 13.33, ana = (() => { try { const u = EC.ana3d?.snapshot?.('wave'); return u ? u.replace(/^data:/, '') : null; } catch (e) { return null; } })();
  let n = 0;
  const base = (title, sub) => { const s = x.addSlide(); n++; s.background = { color: COL.cream };
    s.addShape(x.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.1, fill: { color: COL.gold }, line: { color: COL.gold } });
    s.addText(title, { x: 0.6, y: 0.3, w: 10.5, h: 0.75, fontSize: 28, bold: true, color: COL.navy, fontFace: FONT });
    if (sub) s.addText(sub, { x: 0.6, y: 0.98, w: 11.5, h: 0.4, fontSize: 13, color: '6B7C89', fontFace: FONT });
    s.addText(`${p.title}｜${n}`, { x: 8.3, y: 7.05, w: 4.6, h: 0.3, fontSize: 10, color: '8A99A6', align: 'right', fontFace: FONT });
    return s; };
  const bullets = (s, arr, o = {}) => s.addText(arr.length ? arr.map(b => ({ text: String(b), options: { bullet: { code: '25CF' }, breakLine: true } })) : '（未設定）', { x: o.x ?? 0.7, y: o.y ?? 1.5, w: o.w ?? 11.9, h: o.h ?? 5.3, fontSize: o.fs ?? 17, color: COL.ink, valign: 'top', fontFace: FONT, paraSpaceAfter: 6 });
  const box = (s, X, Y, w, h, title, body, color, fs = 13) => { s.addShape(x.ShapeType.roundRect, { x: X, y: Y, w, h, fill: { color: 'FFFFFF' }, line: { color: color || COL.line, width: 1.25 }, rectRadius: 0.08 });
    s.addShape(x.ShapeType.rect, { x: X, y: Y + 0.12, w: 0.07, h: 0.42, fill: { color: color || COL.gold }, line: { color: color || COL.gold } });
    s.addText(title, { x: X + 0.18, y: Y + 0.08, w: w - 0.3, h: 0.45, fontSize: 14, bold: true, color: COL.navy, fontFace: FONT });
    s.addText(body, { x: X + 0.18, y: Y + 0.55, w: w - 0.32, h: h - 0.65, fontSize: fs, color: COL.ink, valign: 'top', fontFace: FONT, paraSpaceAfter: 3, fit: 'shrink' }); };

  // 1 封面
  { const s = x.addSlide(); n++; s.background = { color: COL.navy };
    s.addShape(x.ShapeType.ellipse, { x: 8.6, y: -1.2, w: 6, h: 6, fill: { color: '1C3B52' }, line: { color: '1C3B52' } });
    s.addShape(x.ShapeType.rect, { x: 0.8, y: 2.0, w: 1.3, h: 0.08, fill: { color: COL.gold }, line: { color: COL.gold } });
    s.addText('課程規劃', { x: 0.8, y: 1.3, w: 6, h: 0.5, fontSize: 18, color: COL.gold, bold: true, fontFace: FONT });
    s.addText(p.title, { x: 0.8, y: 2.25, w: 8.6, h: 1.4, fontSize: 40, bold: true, color: 'FFFFFF', fontFace: FONT, valign: 'top' });
    s.addText(`${inp.ageGroup || ''}｜${inp.baseline || ''}｜共 ${p.lessons.length} 堂 × ${inp.minutes} 分鐘｜${inp.mode}`, { x: 0.8, y: 3.8, w: 8.6, h: 0.5, fontSize: 18, color: 'DCE6EE', fontFace: FONT });
    if (EC.hasLocale(inp.locale)) s.addText(`地域背景：${EC.localeLabel(inp.locale)}`, { x: 0.8, y: 4.35, w: 8.6, h: 0.45, fontSize: 16, color: COL.gold, fontFace: FONT });
    s.addText(`${EC.fmtDate ? EC.fmtDate(cp.createdAt) : cp.createdAt.slice(0, 10)}｜${cp.mode === 'ai' ? 'Claude AI 協助生成' : '規則式範本生成'}｜教師審核後使用`, { x: 0.8, y: 6.55, w: 9, h: 0.4, fontSize: 12, color: 'B9C6D1', fontFace: FONT });
    s.addText('AI 智學羅盤', { x: 0.8, y: 6.95, w: 4, h: 0.35, fontSize: 12, color: COL.gold, bold: true, fontFace: FONT });
    if (ana) s.addImage({ data: ana, x: 9.9, y: 2.2, w: 2.55, h: 3.4 }); }
  // 2 課程概覽
  { const s = base('課程概覽'); s.addText(p.overview, { x: 0.7, y: 1.35, w: 11.9, h: 1.5, fontSize: 17, color: COL.ink, fontFace: FONT, valign: 'top' });
    [['總堂數', `${p.lessons.length} 堂`], ['每堂時間', `${inp.minutes} 分鐘`], ['對象', `${inp.ageGroup || '—'}`], ['授課方式', `${inp.mode}`]].forEach(([k, v], i) => {
      const X = 0.7 + i * 3.05; s.addShape(x.ShapeType.roundRect, { x: X, y: 3.1, w: 2.8, h: 1.5, fill: { color: 'FFFFFF' }, line: { color: COL.line }, rectRadius: 0.1 });
      s.addText(k, { x: X + 0.2, y: 3.2, w: 2.4, h: 0.4, fontSize: 13, color: '6B7C89', fontFace: FONT }); s.addText(v, { x: X + 0.2, y: 3.6, w: 2.4, h: 0.8, fontSize: 26, bold: true, color: COL.navy, fontFace: FONT }); });
    s.addText('單元', { x: 0.7, y: 4.95, w: 3, h: 0.4, fontSize: 14, bold: true, color: COL.navy, fontFace: FONT });
    s.addText(p.units.map(u => `${u.name}（第 ${u.from}${u.to > u.from ? `–${u.to}` : ''} 堂）`).join('　→　'), { x: 0.7, y: 5.35, w: 11.9, h: 1.4, fontSize: 14, color: COL.ink, fontFace: FONT, valign: 'top' }); }
  // 3 學習者與地域背景
  { const s = base('學習者輪廓與地域背景'); box(s, 0.7, 1.4, 5.8, 5.3, '學習者輪廓', p.audience.map(a => '• ' + a).join('\n'), COL.basic, 15);
    const L = inp.locale || {}; box(s, 6.8, 1.4, 5.8, 5.3, `地域背景（${EC.localeLabel(L)}）`, EC.hasLocale(L) ? [`• 主要語言：${(L.langs || []).join('、') || '未設定'}`, L.langNote ? `• 語言需求：${L.langNote}` : '', L.context ? `• 在地生活情境：${L.context}` : '', EC.localeItems(L).length ? `• 在地例子：${EC.localeItems(L).slice(0, 6).join('、')}` : ''].filter(Boolean).join('\n') : '尚未設定地域背景。可在課程規劃中心或班級設定中填寫。', COL.adv, 14); }
  // 4 課程目標
  { const s = base('課程目標'); p.goals.slice(0, 6).forEach((g, i) => { const Y = 1.45 + i * 0.88; s.addShape(x.ShapeType.ellipse, { x: 0.75, y: Y, w: 0.55, h: 0.55, fill: { color: COL.navy }, line: { color: COL.navy } });
    s.addText(String(i + 1), { x: 0.75, y: Y, w: 0.55, h: 0.55, fontSize: 16, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', fontFace: FONT });
    s.addText(g, { x: 1.5, y: Y - 0.05, w: 11, h: 0.65, fontSize: 18, color: COL.ink, valign: 'middle', fontFace: FONT }); }); }
  // 5 課程地圖
  { const s = base('課程地圖', '單元順序與每個單元涵蓋的堂次'); const U = p.units, per = Math.min(4, U.length), rows = Math.ceil(U.length / per), bw = (11.9 - (per - 1) * 0.3) / per, bh = Math.min(1.7, (5.2 - (rows - 1) * 0.35) / rows);
    U.forEach((u, i) => { const r = Math.floor(i / per), k = i % per, X = 0.7 + k * (bw + 0.3), Y = 1.55 + r * (bh + 0.35);
      s.addShape(x.ShapeType.roundRect, { x: X, y: Y, w: bw, h: bh, fill: { color: i % 2 ? 'FFFFFF' : COL.soft }, line: { color: COL.gold, width: 1.25 }, rectRadius: 0.1 });
      s.addText(`單元 ${i + 1}`, { x: X + 0.15, y: Y + 0.1, w: bw - 0.3, h: 0.35, fontSize: 11, color: '8A6A2F', bold: true, fontFace: FONT });
      s.addText(u.name, { x: X + 0.15, y: Y + 0.42, w: bw - 0.3, h: bh - 0.85, fontSize: 16, bold: true, color: COL.navy, valign: 'top', fontFace: FONT });
      s.addText(`第 ${u.from}${u.to > u.from ? `–${u.to}` : ''} 堂`, { x: X + 0.15, y: Y + bh - 0.45, w: bw - 0.3, h: 0.35, fontSize: 12, color: COL.ink, fontFace: FONT });
      if (k < per - 1 && i < U.length - 1) s.addText('›', { x: X + bw - 0.02, y: Y + bh / 2 - 0.25, w: 0.34, h: 0.5, fontSize: 22, color: COL.gold, align: 'center', fontFace: FONT }); }); }
  // 6 進度總表（每頁 10 堂）
  for (let i = 0; i < p.lessons.length; i += 10) {
    const s = base('進度總表', p.lessons.length > 10 ? `第 ${i + 1}–${Math.min(i + 10, p.lessons.length)} 堂` : '');
    const hd = ['堂次', '單元', '主題', '學習目標', '難度'].map(t => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: COL.navy } } }));
    const rows = p.lessons.slice(i, i + 10).map((l, k) => [String(l.no), l.unit, l.topic, l.objective, `Lv.${l.level}`].map(t => ({ text: t, options: { fill: { color: k % 2 ? 'FFFFFF' : 'F3F1EA' } } })));
    s.addTable([hd, ...rows], { x: 0.6, y: 1.45, w: 12.1, colW: [0.8, 2.3, 3.2, 4.9, 0.9], fontSize: 12, fontFace: FONT, color: COL.ink, border: { type: 'solid', color: COL.line, pt: 0.75 }, valign: 'middle', rowH: 0.48 });
  }
  // 7 每堂概覽
  p.lessons.forEach(l => {
    const s = base(`第 ${l.no} 堂｜${l.topic}`, `${l.unit}｜${l.phase}｜難度 Lv.${l.level}`);
    s.addText('學習目標', { x: 0.7, y: 1.45, w: 6, h: 0.35, fontSize: 14, bold: true, color: COL.navy, fontFace: FONT });
    s.addText(l.objective, { x: 0.7, y: 1.8, w: 6.2, h: 0.75, fontSize: 15, color: COL.ink, valign: 'top', fontFace: FONT });
    s.addText('課堂流程', { x: 0.7, y: 2.6, w: 6, h: 0.35, fontSize: 14, bold: true, color: COL.navy, fontFace: FONT });
    const tot = l.flow.reduce((a, f) => a + f.minutes, 0) || 1; let X = 0.7; const PAL = ['2C7BE5', 'C6A26A', '2E9E6B', '8A6A2F', '5B6873', '142D40', 'E8871E'];
    l.flow.forEach((f, k) => { const w = Math.max(0.35, 6.2 * f.minutes / tot); s.addShape(x.ShapeType.rect, { x: X, y: 3.0, w, h: 0.32, fill: { color: PAL[k % 7] }, line: { color: 'FFFFFF', width: 1 } }); X += w; });
    s.addText(l.flow.map(f => ({ text: `${f.label}（${f.minutes} 分）：${f.activity}`, options: { bullet: true, breakLine: true } })), { x: 0.7, y: 3.4, w: 6.2, h: 1.85, fontSize: 11.5, color: COL.ink, valign: 'top', fontFace: FONT, paraSpaceAfter: 2, fit: 'shrink' });
    box(s, 0.7, 5.35, 6.2, 1.5, '評量與作業', `檢核：${l.assessment}\n作業：${l.homework}${l.materials?.length ? `\n準備：${l.materials.join('、')}` : ''}`, COL.gold, 11);
    let Y = 1.45;
    if (l.localExample) { box(s, 7.2, Y, 5.5, 0.95, '在地情境', l.localExample, COL.adv, 12); Y += 1.1; }
    if (inp.tiered) { const th = (6.85 - Y - 0.24) / 3; [['基礎組', l.tiers.basic, COL.basic], ['標準組', l.tiers.std, COL.std], ['挑戰組', l.tiers.adv, COL.adv]].forEach(([t, b, c]) => { box(s, 7.2, Y, 5.5, th, t, b, c, 12); Y += th + 0.12; }); }
    s.addNotes(`第 ${l.no} 堂 ${l.topic}\n目標：${l.objective}\n${l.flow.map(f => `${f.label} ${f.minutes} 分鐘：${f.activity}`).join('\n')}\n分層：基礎｜${l.tiers.basic}；標準｜${l.tiers.std}；挑戰｜${l.tiers.adv}`);
    if (opts.teachingSlides) {
      const t1 = base(`第 ${l.no} 堂｜${l.topic}`, '今天的學習目標'); bullets(t1, [l.objective, ...(l.localExample ? [`生活情境：${l.localExample}`] : [])], { fs: 26, y: 1.8 });
      const t2 = base('今天的活動', `共 ${inp.minutes} 分鐘`); bullets(t2, l.flow.map(f => `${f.label}（${f.minutes} 分）`), { fs: 24, y: 1.7 });
      const t3 = base('選一個適合你的任務'); [['基礎任務', l.tiers.basic, COL.basic], ['標準任務', l.tiers.std, COL.std], ['挑戰任務', l.tiers.adv, COL.adv]].forEach(([t, b, c], k) => box(t3, 0.7 + k * 4.05, 1.6, 3.8, 4.9, t, b, c, 18));
      const t4 = base('檢核與作業'); bullets(t4, [`隨堂檢核：${l.assessment}`, `回家作業：${l.homework}`, '請完成匿名課後回饋問卷'], { fs: 24, y: 1.8 });
    }
  });
  // 8 分層教學
  if (inp.tiered && p.tiering.length) { const s = base('分層教學規劃', '依每堂個別紀錄動態調整分組'); const ts = p.tiering;
    [['基礎組', ts[0], COL.basic], ['標準組', ts[1], COL.std], ['挑戰組', ts[2], COL.adv]].forEach(([t, b, c], k) => box(s, 0.7 + k * 4.05, 1.55, 3.8, 3.9, t, String(b || '').replace(/^[^：]+：/, ''), c, 15));
    const cls = inp.classId && EC.S.classes.find(c => c.id === inp.classId), g = cls && EC.tierSeats(cls);
    s.addText(g ? `目前分組（${cls.name}，以座號標示）：基礎組 ${g.basic.join('、') || '—'}｜標準組 ${g.std.join('、') || '—'}｜挑戰組 ${g.adv.join('、') || '—'}` : (ts[3] || ''), { x: 0.7, y: 5.7, w: 11.9, h: 1.0, fontSize: 13, color: COL.ink, fontFace: FONT, valign: 'top' }); }
  // 9 在地化與語言支持
  if (p.localization.length) { const s = base('在地化與語言支持策略'); bullets(s, p.localization, { fs: 17 }); }
  // 10 評量規劃
  { const s = base('評量規劃'); box(s, 0.7, 1.45, 5.8, 2.6, '形成性評量', p.assessment.formative.map(a => '• ' + a).join('\n'), COL.basic, 14); box(s, 0.7, 4.25, 5.8, 2.5, '總結性評量', p.assessment.summative.map(a => '• ' + a).join('\n'), COL.gold, 14);
    const w = p.assessment.weights || {}; const rows = [['項目', '比重'], ['平時評量', `${w.formative ?? 40}%`], ['總結評量', `${w.summative ?? 40}%`], ['專題／作品', `${w.project ?? 10}%`], ['學習態度', `${w.attitude ?? 10}%`]];
    s.addTable(rows.map((r, i) => r.map(t => ({ text: t, options: i ? {} : { bold: true, color: 'FFFFFF', fill: { color: COL.navy } } }))), { x: 6.9, y: 1.45, w: 5.7, colW: [3.5, 2.2], fontSize: 15, fontFace: FONT, color: COL.ink, border: { type: 'solid', color: COL.line, pt: 0.75 }, rowH: 0.55 });
    s.addText('比重取自教師設定中心，可依學校規定調整。', { x: 6.9, y: 4.5, w: 5.7, h: 0.4, fontSize: 12, color: '6B7C89', fontFace: FONT }); }
  // 11 資源與準備
  { const s = base('教學資源與準備清單'); bullets(s, p.resources, { fs: 17, w: 5.9 }); s.addText('風險與備案', { x: 6.9, y: 1.45, w: 5.7, h: 0.4, fontSize: 16, bold: true, color: COL.navy, fontFace: FONT }); bullets(s, p.risks, { x: 6.9, y: 1.9, w: 5.7, h: 4.9, fs: 15 }); }
  // 12 結尾
  { const s = x.addSlide(); n++; s.background = { color: COL.navy };
    s.addText('教師審核後使用', { x: 0.8, y: 2.3, w: 8.5, h: 0.8, fontSize: 32, bold: true, color: 'FFFFFF', fontFace: FONT });
    s.addText(['本規劃為教學設計草稿，內容與在地素材請教師確認後再使用。', '學生分組以座號標示，請勿在簡報中加入學生個人資料。', '上課後記得在 AI 智學羅盤輸入回饋，讓下一堂課自動調整難度。'].map(t => ({ text: t, options: { bullet: true, breakLine: true } })), { x: 0.8, y: 3.3, w: 8.5, h: 2, fontSize: 16, color: 'DCE6EE', fontFace: FONT, paraSpaceAfter: 6 });
    s.addText('AI 智學羅盤', { x: 0.8, y: 6.6, w: 4, h: 0.4, fontSize: 14, color: COL.gold, bold: true, fontFace: FONT });
    if (ana) s.addImage({ data: ana, x: 9.9, y: 2.0, w: 2.55, h: 3.4 }); }
  return x.write({ outputType: 'blob' });
};
/* Word 版（共用既有 docx 輸出） */
EC.coursePlanParts = (cp) => { const p = cp.plan, inp = cp.input, out = [{ h: `課程規劃｜${p.title}` }, { p: `${inp.ageGroup || ''}｜${inp.baseline || ''}｜共 ${p.lessons.length} 堂 × ${inp.minutes} 分鐘｜${inp.mode}｜${EC.hasLocale(inp.locale) ? '地域：' + EC.localeLabel(inp.locale) : ''}｜${cp.mode === 'ai' ? 'Claude AI 協助生成' : '規則式範本生成'}` }, { h2: '課程概覽' }, { p: p.overview }, { h2: '學習者輪廓' }, ...p.audience.map(a => ({ p: '• ' + a })), { h2: '課程目標' }, ...p.goals.map((g, i) => ({ p: `${i + 1}. ${g}` }))];
  if (p.localization.length) out.push({ h2: '在地化與語言支持' }, ...p.localization.map(a => ({ p: '• ' + a })));
  if (p.tiering.length) out.push({ h2: '分層教學' }, ...p.tiering.map(a => ({ p: '• ' + a })));
  out.push({ h2: '進度與每堂規劃' }); p.lessons.forEach(l => out.push({ h3: `第 ${l.no} 堂｜${l.topic}（${l.unit}，Lv.${l.level}）` }, { p: `目標：${l.objective}` }, ...l.flow.map(f => ({ p: `• ${f.label}（${f.minutes} 分）：${f.activity}` })), ...(l.localExample ? [{ p: `在地情境：${l.localExample}` }] : []), ...(inp.tiered ? [{ p: `分層：基礎｜${l.tiers.basic}；標準｜${l.tiers.std}；挑戰｜${l.tiers.adv}` }] : []), { p: `檢核：${l.assessment}｜作業：${l.homework}` }));
  out.push({ h2: '評量規劃' }, ...p.assessment.formative.map(a => ({ p: '• 形成性：' + a })), ...p.assessment.summative.map(a => ({ p: '• 總結性：' + a })), { h2: '資源與準備' }, ...p.resources.map(a => ({ p: '• ' + a })), { h2: '風險與備案' }, ...p.risks.map(a => ({ p: '• ' + a })));
  return out; };
}
