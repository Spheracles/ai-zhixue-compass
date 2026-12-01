/* AI 智學羅盤 — 資料模型、難度判斷引擎、分析引擎、時間分配、工作流程引擎、匯入匯出 */
{
const EC = window.EC, { ent, uid, nowISO, isNum, avg, round, clamp, clone, numOrNull } = EC;

/* =========================================================
   一、資料模型（Classroom 及其子實體）
   ========================================================= */
EC.LEVELS = {
  1: { name: '入門級', desc: '基礎概念與逐步示範' }, 2: { name: '基礎級', desc: '引導式操作及基礎練習' },
  3: { name: '一般級', desc: '獨立操作及知識應用' }, 4: { name: '進階級', desc: '綜合應用及複雜問題' }, 5: { name: '挑戰級', desc: '自主探索及專案實作' },
};
EC.lvLabel = l => `Lv.${l} ${EC.LEVELS[l]?.name || ''}`;
EC.DEFAULT_DCFG = { lower: 60, upper: 85, lowerPerf: null, upperPerf: null, minSample: 0, valid: 60, hard: 15, conflictGap: 30, step: 1, recentRange: 3, basis: 'latest', mode: 'rules',
  weights: { understanding: 1, performance: 1, objective: 1 }, preferReview: false, tiered: true };
EC.DEFAULT_SURVEY = () => [
  { id: 'q1', text: '今天的課程理解程度為何？', type: 'scale5', metric: 'comprehension', options: ['1 完全不理解', '2', '3', '4', '5 完全理解'] },
  { id: 'q2', text: '今天的課程難易度是否適當？', type: 'choice', metric: 'difficulty', options: ['太簡單', '適中', '太困難'] },
  { id: 'q3', text: '是否能夠獨立完成課堂練習？', type: 'choice', metric: 'independent', options: ['可以獨立完成', '需要部分協助', '無法完成'] },
  { id: 'q4', text: '是否能跟上教師的教學進度？', type: 'choice', metric: 'pace', options: ['跟得上', '有點跟不上', '跟不上'] },
  { id: 'q5', text: '哪一個部分最難理解？', type: 'text', metric: 'hardest', options: [] },
  { id: 'q6', text: '希望下一堂課進行複習、維持或進階？', type: 'choice', metric: 'next', options: ['複習', '維持', '進階'] },
];
EC.defaultWorkflow = (auto = {}) => ent('wf', {
  name: '完整備課工作流程', enabled: true, triggers: ['manual', ...(auto.autoAnalyze ? ['onFeedback', 'onImport'] : []), ...(auto.autoRecord ? ['onLessonComplete'] : [])],
  schedule: { enabled: auto.schedulePref && auto.schedulePref !== 'none', time: auto.scheduleTime || '07:30', note: '待後端部署' },
  nodes: [
    ['collect', '蒐集學習回饋'], ['validate', '驗證資料'], ['aggregate', '彙整歷史紀錄'], ['analyze', 'AI 教學分析'], ['decide', '難度判斷'],
    ['generate', '教案生成', auto.autoDraft === false ? { type: 'none' } : { type: 'none' }], ['review', '教師審核'], ['save', '儲存教案'], ['teach', '執行教學'], ['collectNew', '蒐集新回饋'],
  ].map(([type, label, condition]) => ({ id: uid('node'), type, label, enabled: true, condition: condition || { type: 'none', value: null } })),
});

EC.normalizeClass = (c = {}) => {
  const b = {
    id: uid('cls'), createdAt: nowISO(), updatedAt: nowISO(), name: '未命名班級', code: '', archived: false, isDemo: false,
    status: 'active', semester: EC.defaultSemester(), tags: [], todos: [], nextLessonAt: '', favorite: false,
    teaching: { format: '', style: '', goals: '', assessment: [], pacing: '' },
    environment: { mode: '實體', equipment: [], network: '穩定網路', duration: 50, frequency: '每週 1 次', materialSource: '自編教材', constraints: '', aiLimits: '僅教師示範使用', special: '', restrictions: [], deviceCount: null },
    group: { code: '', size: 30, ageGroup: '', baseline: '', abilityDist: '', digital: '', motivation: '', interaction: '', preferences: [], needs: '' },
    course: { name: '', nature: '理論＋實作', totalLessons: 10, syllabus: [], objectives: '', plannedPace: '每堂一單元', initialLevel: 3, acceptance: '', acceptanceThreshold: 70,
      description: '', domain: '', keywords: [], units: [], version: 'v1.0', versionLog: [], published: false, publishedAt: null },
    currentLevel: 3, difficultyConfig: clone(EC.DEFAULT_DCFG),
    lessons: [], feedback: [], assessments: [], survey: { questions: EC.DEFAULT_SURVEY(), responses: [] },
    decisions: [], analyses: [], plans: [], workflows: [], executions: [], reports: [],
    students: [], studentNotes: [], studentFields: [], tiering: null,
    locale: { type: '', place: '', langs: [], langNote: '', context: '', examples: '' },
  };
  const out = { ...b, ...c };
  ['teaching', 'environment', 'group', 'course', 'survey'].forEach(k => { out[k] = { ...b[k], ...(c[k] || {}) }; });
  ['environment', 'group', 'course'].forEach(k => { out[k].id = out[k].id || uid(k.slice(0, 3)); out[k].createdAt = out[k].createdAt || out.createdAt; out[k].updatedAt = out[k].updatedAt || out.updatedAt; });
  out.difficultyConfig = { ...b.difficultyConfig, ...(c.difficultyConfig || {}), weights: { ...b.difficultyConfig.weights, ...(c.difficultyConfig?.weights || {}) } };
  out.difficultyConfig.id = out.difficultyConfig.id || uid('dcfg'); out.difficultyConfig.updatedAt = out.difficultyConfig.updatedAt || nowISO();
  out.currentLevel = clamp(Math.round(out.currentLevel || 3), 1, 5);
  if (!out.workflows.length) out.workflows = [EC.defaultWorkflow(EC.S?.settings?.automation)];
  if (EC.normalizeStudents) EC.normalizeStudents(out);
  if (EC.normalizeLocale) EC.normalizeLocale(out);
  return out;
};
EC.defaultSemester = (d = new Date()) => { const y = d.getFullYear() - 1911, m = d.getMonth() + 1; return m >= 8 ? `${y} 學年度上學期` : m <= 1 ? `${y - 1} 學年度上學期` : `${y - 1} 學年度下學期`; };
EC.newClass = (o) => EC.normalizeClass({ ...o, id: uid('cls'), createdAt: nowISO(), updatedAt: nowISO() });

/* 課程進度 */
EC.nextLessonNo = c => { const done = c.lessons.filter(l => l.status === 'done').map(l => l.no); return done.length ? Math.max(...done) + 1 : 1; };
EC.topicFor = (c, no) => c.course.syllabus[no - 1]?.topic || (c.course.syllabus.length ? `延伸單元（超出課綱第 ${c.course.syllabus.length} 堂）` : `第 ${no} 堂課`);
EC.objectiveFor = (c, no) => c.course.syllabus[no - 1]?.objective || '';
EC.parseSyllabus = (text) => String(text || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map((line, i) => {
  const [topic, objective] = line.replace(/^\d+[.、．)\s]+/, '').split(/[｜|]/); return { no: i + 1, topic: (topic || '').trim(), objective: (objective || '').trim() };
});
EC.syllabusText = (s) => (s || []).map(x => x.objective ? `${x.topic}｜${x.objective}` : x.topic).join('\n');
EC.sortedFeedback = c => [...c.feedback].sort((a, b) => (a.lessonNo || 0) - (b.lessonNo || 0) || String(a.date).localeCompare(String(b.date)));
EC.latestFeedback = c => { const f = EC.sortedFeedback(c); return f[f.length - 1] || null; };
EC.recentFeedback = (c, n) => EC.sortedFeedback(c).slice(-n);
EC.hasPractice = c => c.course.nature !== '理論課程';

/* =========================================================
   二、難度判斷引擎（確定性規則，由程式計算）
   ========================================================= */
EC.metricInputs = (c, fb) => {
  const objective = isNum(fb?.quiz) ? fb.quiz : isNum(fb?.application) ? fb.application : null;
  const objLabel = isNum(fb?.quiz) ? '測驗平均成績' : isNum(fb?.application) ? '知識應用評量' : '客觀評量';
  let perf = null, perfLabel = '';
  if (EC.hasPractice(c)) {
    if (isNum(fb?.independent)) { perf = fb.independent; perfLabel = '獨立實作完成率'; }
    else if (isNum(fb?.practice)) { perf = fb.practice; perfLabel = '實作完成率'; }
    else if (objective !== null) { perf = objective; perfLabel = objLabel + '（無實作資料，改用客觀評量）'; }
  } else if (objective !== null) { perf = objective; perfLabel = objLabel + '（理論課程替代實作指標）'; }
  const valid = numOrNull(fb?.validRate), size = Number(c.group?.size) || 0;
  return { understanding: numOrNull(fb?.comprehension), objective, objLabel, perf, perfLabel: perfLabel || (EC.hasPractice(c) ? '獨立實作完成率' : '客觀評量'), hard: numOrNull(fb?.hardRatio), valid, n: isNum(valid) && size ? Math.round(valid * size / 100) : null, compSource: fb?.compSource || 'self' };
};
EC.basisInputs = (c) => {
  const cfg = c.difficultyConfig;
  if (cfg.basis === 'avg') {
    const rec = EC.recentFeedback(c, cfg.recentRange); if (!rec.length) return null;
    const ms = rec.map(f => EC.metricInputs(c, f));
    const a = k => round(avg(ms.map(m => m[k])), 1);
    return { understanding: a('understanding'), objective: a('objective'), objLabel: ms[ms.length - 1].objLabel, perf: a('perf'), perfLabel: ms[ms.length - 1].perfLabel + `（近 ${rec.length} 堂平均）`, hard: a('hard'), valid: a('valid'), n: ms[ms.length - 1].n, compSource: ms[ms.length - 1].compSource };
  }
  const f = EC.latestFeedback(c); return f ? EC.metricInputs(c, f) : null;
};

/* decide(inputs, cfg, from, opts) → DifficultyDecision（純函式，可單元測試） */
EC.decide = (inp, cfg, from, opts = {}) => {
  cfg = { ...EC.DEFAULT_DCFG, ...cfg, weights: { ...EC.DEFAULT_DCFG.weights, ...(cfg?.weights || {}) } };
  from = clamp(Math.round(from || 3), 1, 5);
  const step = clamp(Math.round(cfg.step || 1), 1, 2);
  const r = { from, to: from, action: 'keep', rule: 'R4', needsConfirm: false, reasons: [], notes: [], inputs: clone(inp || {}), cfg: clone(cfg) };
  const I = inp || {};
  const missing = [];
  if (!isNum(I.understanding)) missing.push('理解程度');
  if (!isNum(I.perf)) missing.push(I.perfLabel || '實作／評量指標');
  if (!isNum(I.valid)) missing.push('有效回覆率');
  const contradictory = isNum(I.understanding) && isNum(I.objective) && Math.abs(I.understanding - I.objective) >= cfg.conflictGap;
  const lowP = isNum(cfg.lowerPerf) ? cfg.lowerPerf : cfg.lower, upP = isNum(cfg.upperPerf) ? cfg.upperPerf : cfg.upper;
  const smallN = Number(cfg.minSample) > 0 && isNum(I.n) && I.n < Number(cfg.minSample);

  // 規則 1：資料不足或矛盾 → 維持並要求教師確認
  if (!inp || (isNum(I.valid) && I.valid < cfg.valid) || missing.length || contradictory || smallN) {
    r.rule = 'R1'; r.needsConfirm = true;
    if (!inp) r.reasons.push('尚無任何學習回饋紀錄。');
    if (isNum(I.valid) && I.valid < cfg.valid) r.reasons.push(`有效回覆率 ${I.valid}% 低於門檻 ${cfg.valid}%，資料代表性不足。`);
    if (missing.length && inp) r.reasons.push(`關鍵資料不足：缺少 ${missing.join('、')}（未填寫的指標不視為零分）。`);
    if (smallN) r.reasons.push(`有效樣本約 ${I.n} 人，少於最低樣本數 ${cfg.minSample} 人。`);
    if (contradictory) r.reasons.push(`自陳理解程度 ${I.understanding}% 與${I.objLabel} ${I.objective}% 相差 ${Math.abs(I.understanding - I.objective)} 個百分點（≥ ${cfg.conflictGap}），資料彼此矛盾。`);
    r.reasons.push('依規則 1 維持原始難度，請教師確認後再調整。');
    return finish(r);
  }
  let score = null;
  if (cfg.mode === 'weighted') {
    const parts = [['understanding', I.understanding], ['performance', I.perf]];
    if (isNum(I.objective) && I.objective !== I.perf) parts.push(['objective', I.objective]);
    const ws = parts.map(([k, v]) => [Number(cfg.weights[k]) || 0, v]).filter(([w]) => w > 0);
    const tw = ws.reduce((a, [w]) => a + w, 0);
    score = tw ? round(ws.reduce((a, [w, v]) => a + w * v, 0) / tw, 1) : null;
    r.composite = score;
    r.notes.push(`加權綜合分數 ${score}%（權重：理解 ${cfg.weights.understanding}、表現 ${cfg.weights.performance}、客觀評量 ${cfg.weights.objective}）。`);
  }
  const low = cfg.mode === 'weighted' ? score < cfg.lower : (I.understanding < cfg.lower || I.perf < lowP);
  const high = cfg.mode === 'weighted' ? score >= cfg.upper : (I.understanding >= cfg.upper && I.perf >= upP);
  if (low) {
    r.rule = 'R2'; r.action = 'lower'; r.to = from - step;
    if (cfg.mode === 'weighted') r.reasons.push(`綜合分數 ${score}% 低於降低門檻 ${cfg.lower}%。`);
    else {
      if (I.understanding < cfg.lower) r.reasons.push(`理解程度 ${I.understanding}% 低於降低門檻 ${cfg.lower}%。`);
      if (I.perf < lowP) r.reasons.push(`${I.perfLabel} ${I.perf}% 低於降低門檻 ${lowP}%。`);
    }
    r.reasons.push(`依規則 2 降低 ${step} 級。`);
  } else if (high) {
    if (!isNum(I.hard)) { r.rule = 'R4'; r.needsConfirm = true; r.reasons.push('理解與表現已達提高門檻，但缺少「認為太困難」比例，無法確認是否適合提高；維持難度並請教師確認。'); }
    else if (I.hard > cfg.hard) { r.rule = 'R4'; r.reasons.push(`理解與表現已達提高門檻，但認為太困難的比例 ${I.hard}% 高於 ${cfg.hard}%，依規則 4 維持難度。`); }
    else {
      r.rule = 'R3'; r.action = 'raise'; r.to = from + step;
      r.reasons.push(cfg.mode === 'weighted' ? `綜合分數 ${score}% 達提高門檻 ${cfg.upper}%。` : `理解程度 ${I.understanding}% 達 ${cfg.upper}% 以上，${I.perfLabel} ${I.perf}% 達 ${upP}% 以上。`);
      r.reasons.push(`認為太困難的比例 ${I.hard}% 不超過 ${cfg.hard}%，依規則 3 提高 ${step} 級。`);
    }
  } else {
    r.rule = 'R4';
    r.reasons.push(cfg.mode === 'weighted' ? `綜合分數 ${score}% 介於 ${cfg.lower}% 與 ${cfg.upper}% 之間。` : `理解程度 ${I.understanding}%、${I.perfLabel} ${I.perf}% 未觸發降低門檻，也未同時達到提高門檻。`);
    r.reasons.push('依規則 4 維持難度。');
  }
  if (!EC.hasPracticeFlag(opts) && I.perfLabel) r.notes.push(`表現指標使用「${I.perfLabel}」。`);
  return finish(r);

  function finish(x) {
    const raw = x.to; x.to = clamp(x.to, 1, 5);
    if (raw !== x.to) { x.notes.push(raw < 1 ? '已達最低難度 Lv.1，改以補救教學與更細的步驟拆解因應。' : '已達最高難度 Lv.5，改以延伸專題維持挑戰性。'); if (x.to === x.from) x.action = 'keep'; }
    if (isNum(I.understanding) && x.inputs.compSource === 'self') x.notes.push('理解程度為學生自陳資料，與客觀評量分開呈現。');
    return x;
  }
};
EC.hasPracticeFlag = (o) => o && o.theory === false;
EC.ACTION_TXT = { lower: '降低難度', keep: '維持難度', raise: '提高難度' };

/* 依決策產生策略、風險、分級建議與時間分配 */
EC.advise = (d, c) => {
  const cfg = d.cfg, I = d.inputs, lv = d.to, strat = [], risks = [];
  if (d.action === 'lower') { strat.push('以前一堂關鍵步驟做 5–10 分鐘的重點複習，再進入新內容。', '把操作拆成小步驟，每一步示範後立即讓學生跟做並確認。', '增加教師巡視與同儕互助時間。'); }
  if (d.action === 'raise') { strat.push('減少示範時間，改以挑戰任務引導學生自行探索。', '加入綜合應用或跨單元整合題。', '保留 1 個鷹架提示給仍需協助的學生。'); }
  if (d.action === 'keep') { strat.push(d.needsConfirm ? '先補齊或確認回饋資料，再決定是否調整難度。' : '維持目前節奏，針對常見錯誤做 1 次集中說明。', '用隨堂小檢核確認是否已達本堂驗收標準。'); }
  if (cfg.preferReview) strat.push('教師設定「優先複習」：開場安排複習活動。');
  if (isNum(I.understanding) && isNum(I.perf) && I.understanding - I.perf >= 15) { strat.push('學生「聽得懂但做不到」：增加引導式練習與操作範例。'); risks.push(`理解程度與表現落差 ${round(I.understanding - I.perf)} 個百分點，實作轉化不足。`); }
  if (isNum(I.hard) && I.hard >= 30) risks.push(`有 ${I.hard}% 學生認為太困難，可能出現挫折或放棄。`);
  if (isNum(I.valid) && I.valid < 75) risks.push(`有效回覆率 ${I.valid}%，部分學生的狀況未被掌握。`);
  if (d.needsConfirm) risks.push('資料不足或矛盾，任何調整都有判斷錯誤的風險。');
  if (d.action === 'raise') risks.push('提高難度後，原本中後段學生可能跟不上，需準備分級教材。');
  if (c && c.environment.network === '無網路') risks.push('教室無網路：所有需上網的活動需有離線替代方案。');
  if (!risks.length) risks.push('目前無明顯高風險訊號，持續觀察。');
  const tiered = cfg.tiered ? `分級教學：基礎組以 Lv.${clamp(lv - 1, 1, 5)} 的步驟卡練習；一般組以 Lv.${lv} 任務進行；進階組挑戰 Lv.${clamp(lv + 1, 1, 5)} 延伸題。` : '教師未啟用分級教材，全班使用同一套練習。';
  const dur = c ? Number(c.environment.duration) || 50 : 50;
  const T = EC.S?.teacher || {};
  return { strategies: strat, risks, tiered, time: EC.allocate(dur, lv, { action: d.action, preferReview: cfg.preferReview, theory: c && !EC.hasPractice(c), tiered: cfg.tiered, mix: T.activityMix, guidance: T.guidance }) };
};

EC.decideForClass = (c, save = true) => {
  const inp = EC.basisInputs(c);
  const d = EC.decide(inp, c.difficultyConfig, c.currentLevel);
  const fb = EC.latestFeedback(c);
  const dec = ent('dec', { ...d, feedbackId: fb?.id || null, lessonNo: EC.nextLessonNo(c), confirmed: false, applied: false, teacherOverride: null });
  if (save) { c.decisions.unshift(dec); if (c.decisions.length > 60) c.decisions.length = 60; }
  return dec;
};
EC.latestDecision = c => c.decisions[0] || null;
EC.suggestedLevel = c => { const d = EC.latestDecision(c); return d ? (d.teacherOverride || d.to) : c.currentLevel; };

/* =========================================================
   三、時間分配（最大餘數法，總和必定等於課程時間）
   ========================================================= */
const SEG = {
  warm: ['暖身與複習', '#7A93A8'], lecture: ['概念講授', '#29465B'], demo: ['示範案例', '#3E7393'], guided: ['引導練習', '#369F86'],
  practice: ['獨立實作', '#C6A26A'], assess: ['評量檢核', '#D69A45'], wrap: ['總結與回饋問卷', '#8A5A2B'],
};
const TPL = { 1: [12, 18, 25, 25, 8, 6, 6], 2: [10, 18, 20, 25, 15, 6, 6], 3: [8, 17, 15, 15, 30, 8, 7], 4: [7, 15, 10, 10, 40, 10, 8], 5: [5, 10, 8, 7, 55, 8, 7] };
EC.splitMinutes = (D, weights) => {
  D = Math.max(0, Math.round(D)); const tot = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map(w => w / tot * D), fl = raw.map(Math.floor);
  let rem = D - fl.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rem > 0) { fl[i]++; rem--; } });
  if (D >= weights.length) { // 每段至少 1 分鐘
    for (let i = 0; i < fl.length; i++) if (fl[i] === 0 && weights[i] > 0) { const j = fl.indexOf(Math.max(...fl)); fl[j]--; fl[i]++; }
  }
  return fl;
};
EC.allocate = (D, level, o = {}) => {
  const w = [...TPL[clamp(level, 1, 5)]];
  if (o.action === 'lower') { w[0] += 5; w[4] -= 3; w[1] -= 2; }
  if (o.preferReview) { w[0] += 5; w[4] -= 5; }
  if (o.mix) { const m = o.mix; w[2] *= 0.7 + (Number(m.explore) || 30) / 100; w[3] *= 0.7 + (Number(m.coop) || 40) / 100; w[4] *= 0.7 + (Number(m.practice) || 30) / 100; }
  if (isNum(o.guidance)) { w[1] *= 1.25 - o.guidance / 200; }
  const keys = Object.keys(SEG);
  const mins = EC.splitMinutes(D, w.map(x => Math.max(1, x)));
  return keys.map((k, i) => {
    let label = SEG[k][0];
    if (k === 'practice' && o.theory) label = '知識應用與討論';
    if (k === 'practice' && o.tiered) label += '（分級）';
    if (k === 'guided' && o.theory) label = '引導提問與練習';
    return { key: k, label, minutes: mins[i], color: SEG[k][1] };
  }).filter(s => s.minutes > 0);
};
EC.sumMinutes = arr => (arr || []).reduce((a, s) => a + (Number(s.minutes) || 0), 0);

/* =========================================================
   四、規則式分析引擎（AI 不可用時的分析；AI 可用時仍提供程式計算的數據底稿）
   ========================================================= */
const splitItems = s => String(s || '').split(/[，,、；;。\n]+/).map(x => x.trim().replace(/^(學生)?(普遍|多數|常常|常)?/, '')).filter(x => x.length >= 2);
EC.slope = vals => { const p = vals.map((v, i) => [i, v]).filter(([, v]) => isNum(v)); if (p.length < 3) return null; const n = p.length, mx = avg(p.map(q => q[0])), my = avg(p.map(q => q[1])); const num = p.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0), den = p.reduce((a, [x]) => a + (x - mx) ** 2, 0); return den ? num / den : 0; };
EC.trendText = s => s === null ? '資料不足（少於 3 筆，無法判斷趨勢）' : s > 1.5 ? `上升（平均每堂 +${round(s, 1)}）` : s < -1.5 ? `下降（平均每堂 ${round(s, 1)}）` : '大致持平';

EC.analyzeRule = (c) => {
  const cfg = c.difficultyConfig, n = clamp(cfg.recentRange || 3, 1, 10);
  const rec = EC.recentFeedback(c, n), latest = rec[rec.length - 1];
  const F = [];
  const add = (key, title, level, finding, data, reason, uncertainty) => F.push({ key, title, level, finding, data, reason, uncertainty });
  if (!latest) return { mode: 'rule', empty: true, findings: [], strategies: ['請先在「學習回饋中心」新增至少 1 筆課堂回饋。'], summary: '尚無學習回饋資料，無法分析。', basedOn: [], range: n };
  const ms = rec.map(f => EC.metricInputs(c, f));
  const ser = k => ms.map(m => m[k]);
  const L = ms[ms.length - 1];
  const lessonsTxt = rec.map(f => `第 ${f.lessonNo || '?'} 堂`).join('、');
  const vr = L.valid;
  const baseUnc = `${rec.length} 筆紀錄${rec.length < 3 ? '（少於 3 筆，結論不穩定）' : ''}；有效回覆率 ${EC.pct(vr)}`;
  // 1 理解程度
  const u = L.understanding;
  add('understanding', '學生整體理解程度', !isNum(u) ? 'info' : u < cfg.lower ? 'bad' : u < 75 ? 'warn' : 'ok',
    isNum(u) ? `最近一堂理解程度 ${u}%（${L.compSource === 'teacher' ? '教師評估' : '學生自陳'}），近 ${rec.length} 堂平均 ${EC.pct(round(avg(ser('understanding')), 1))}。` : '最近一堂未記錄理解程度。',
    `理解程度：${ser('understanding').map(EC.pct).join(' → ')}`, `以降低門檻 ${cfg.lower}% 與 75% 作為分界。`, baseUnc + (L.compSource === 'self' ? '；自陳資料可能高估' : ''));
  // 客觀評量
  if (isNum(L.objective)) add('objective', '客觀評量結果', L.objective < cfg.lower ? 'bad' : L.objective < 75 ? 'warn' : 'ok', `${L.objLabel} ${L.objective}%。`, `${L.objLabel}：${ser('objective').map(EC.pct).join(' → ')}`, '客觀評量與自陳理解分開呈現。', baseUnc);
  // 2 實作能力
  if (EC.hasPractice(c)) {
    const p = isNum(latest.independent) ? latest.independent : latest.practice;
    add('practice', '實作能力', !isNum(p) ? 'info' : p < cfg.lower ? 'bad' : p < 75 ? 'warn' : 'ok',
      isNum(p) ? `獨立／實作完成率 ${p}%${isNum(latest.practice) && isNum(latest.independent) ? `（實作完成率 ${latest.practice}%，其中可獨立完成 ${latest.independent}%）` : ''}。` : '未記錄實作完成率。',
      `完成率：${rec.map(f => EC.pct(isNum(f.independent) ? f.independent : f.practice)).join(' → ')}`, '獨立完成率優先於一般完成率。', baseUnc);
  } else add('practice', '實作能力', 'info', '理論課程無實作項目，此指標不適用（不視為零分），改以客觀評量呈現。', '—', '依規則 7 採用替代指標。', '—');
  // 3–5 錯誤與斷層
  const errCount = {};
  rec.forEach(f => splitItems(f.commonErrors).forEach(e => { errCount[e] = (errCount[e] || 0) + 1; }));
  const repeated = Object.entries(errCount).filter(([, v]) => v >= 2).map(([k]) => k);
  const latestErr = splitItems(latest.commonErrors);
  add('gaps', '知識斷層', repeated.length ? 'bad' : isNum(L.objective) && L.objective < 70 ? 'warn' : 'info',
    repeated.length ? `連續多堂重複出現：${repeated.join('、')}，可能是尚未建立的先備概念。` : '近期未發現在多堂課重複出現的錯誤。',
    `近 ${rec.length} 堂常見錯誤出現次數：${Object.entries(errCount).map(([k, v]) => `${k}×${v}`).join('、') || '無紀錄'}`, '同一錯誤出現 2 堂以上視為疑似斷層。', '依教師文字紀錄歸納，用詞不同可能被視為不同錯誤');
  const hardest = rec.flatMap(f => f.hardest || []).filter(Boolean);
  add('difficulty', '學習困難', isNum(L.hard) && L.hard > 30 ? 'bad' : isNum(L.hard) && L.hard > cfg.hard ? 'warn' : 'ok',
    `${isNum(L.hard) ? `認為太困難的比例 ${L.hard}%，趨勢${EC.trendText(EC.slope(ser('hard')))}。` : '未記錄困難比例。'}${hardest.length ? `學生回報最難的部分：${[...new Set(hardest)].slice(0, 5).join('、')}。` : ''}`,
    `太困難比例：${ser('hard').map(EC.pct).join(' → ')}`, `困難比例門檻 ${cfg.hard}%。`, baseUnc);
  add('errors', '常見錯誤', latestErr.length ? 'warn' : 'info', latestErr.length ? `最近一堂：${latestErr.join('、')}。` : '最近一堂未記錄常見錯誤。', '教師紀錄與匯入資料', '直接引用紀錄，未加推論。', '—');
  // 6 進度
  const behind = rec.filter(f => f.progress === '落後').length;
  add('pace', '教學進度適切性', behind >= 2 ? 'bad' : latest.progress === '落後' ? 'warn' : 'ok',
    `最近一堂進度：${latest.progress || '未記錄'}；近 ${rec.length} 堂有 ${behind} 堂落後。已完成 ${c.lessons.filter(l => l.status === 'done').length} / ${c.course.totalLessons} 堂。${isNum(latest.paceOk) ? `自陳跟得上進度 ${latest.paceOk}%。` : ''}`,
    '教師進度紀錄、問卷第 4 題', '落後 2 堂以上建議調整課綱節奏。', '進度由教師自填');
  // 7 能力落差
  const gap = isNum(L.understanding) && isNum(L.perf) ? L.understanding - L.perf : null;
  const dist = c.group.abilityDist;
  add('spread', '班級能力落差', dist === '兩極化' || (isNum(gap) && gap >= 15) ? 'warn' : 'info',
    `班級設定的能力分布：${dist || '未設定'}。${isNum(gap) ? `理解與表現相差 ${round(gap)} 個百分點${gap >= 15 ? '，「聽懂但做不到」的學生比例可能偏高' : ''}。` : ''}`,
    '學生群體設定、理解與表現指標', '班級彙整資料只能推測落差，無法辨識個別學生。', '彙整資料無法呈現分布細節');
  // 8 方法
  const part = latest.participation;
  add('method', '教學方法適切性', isNum(part) && isNum(L.perf) && part - L.perf >= 25 ? 'warn' : 'info',
    `${isNum(part) ? `課堂參與 ${part}%` : '未記錄參與程度'}${latest.positives ? `；正向反應：${latest.positives}` : ''}。參與程度高不代表已學會，需搭配學習成果判斷。`,
    '參與程度、教師觀察', '依原則不以參與程度取代學習成果。', '參與度多為教師主觀觀察');
  // 9 環境
  const env = c.environment, envIssues = [];
  if (env.network !== '穩定網路') envIssues.push(`網路：${env.network}`);
  if (!(env.equipment || []).includes('學生電腦／平板') && EC.hasPractice(c)) envIssues.push('學生無個人裝置，實作需輪流或改紙本');
  if (env.aiLimits === '禁止使用') envIssues.push('學生禁止使用 AI 工具');
  if (env.constraints) envIssues.push(env.constraints);
  add('env', '教材與環境限制', envIssues.length ? 'warn' : 'ok', envIssues.length ? envIssues.join('；') + '。' : '設備與網路未發現明顯限制。', '教學環境設定', '依設定比對，生成教案時會自動套用。', '以教師填寫的設定為準');
  // 10 趨勢
  const su = EC.slope(ser('understanding')), sp = EC.slope(ser('perf'));
  add('trend', '近期學習趨勢', (su !== null && su < -1.5) || (sp !== null && sp < -1.5) ? 'bad' : su === null ? 'info' : 'ok',
    `理解程度：${EC.trendText(su)}；表現指標：${EC.trendText(sp)}。`, `近 ${rec.length} 堂（${lessonsTxt}）`, '以最小平方法估計每堂變化量。', '趨勢不代表因果，也可能受單元難度影響');
  const dec = EC.decide(EC.basisInputs(c), cfg, c.currentLevel), adv = EC.advise(dec, c);
  add('risk', '教學風險', adv.risks.length > 1 ? 'warn' : 'info', adv.risks.join(' '), '綜合以上指標', '由規則推導。', '—');
  const bad = F.filter(f => f.level === 'bad').map(f => f.title), warn = F.filter(f => f.level === 'warn').map(f => f.title);
  const strategies = [...adv.strategies];
  if (repeated.length) strategies.push(`針對「${repeated[0]}」設計前測與補救小單元。`);
  if (behind >= 2) strategies.push('進度落後：合併或精簡次要單元，並與學生說明調整。');
  const summary = `依據${lessonsTxt}的紀錄：${bad.length ? `需優先處理 ${bad.join('、')}；` : ''}${warn.length ? `需留意 ${warn.join('、')}；` : ''}建議${EC.ACTION_TXT[dec.action]}（Lv.${dec.from} → Lv.${dec.to}）${dec.needsConfirm ? '，但需教師確認資料' : ''}。`;
  return { mode: 'rule', findings: F, strategies, summary, basedOn: rec.map(f => ({ id: f.id, lessonNo: f.lessonNo, date: f.date })), range: n, decisionPreview: { action: dec.action, from: dec.from, to: dec.to } };
};

/* =========================================================
   五、教案限制檢查（設備、網路、時間）
   ========================================================= */
const NET_WORDS = /(上網|線上|網路搜尋|網頁|雲端|ChatGPT|Claude|Gemini|Copilot|線上表單|Google 表單|Kahoot|Padlet|即時連線|YouTube|搜尋引擎|AI 生成|AI 工具)/;
const OFFLINE_WORDS = /(離線替代|離線版|紙本|預先下載|預錄|列印|講義|白板)/;
EC.checkPlan = (plan, c) => {
  const issues = [], env = c.environment, dur = Number(env.duration) || 0;
  const sum = EC.sumMinutes(plan.timeline);
  if (sum !== dur) issues.push({ level: 'bad', msg: `時間分配總和 ${sum} 分鐘，與課程時間 ${dur} 分鐘不符。`, fix: 'time' });
  const text = Object.values(plan.sections || {}).join('\n') + '\n' + (plan.timeline || []).map(t => t.activity || '').join('\n');
  if (env.network === '無網路' && NET_WORDS.test(text) && !OFFLINE_WORDS.test(text)) issues.push({ level: 'bad', msg: '教室無網路，但教案含需要網路的活動且未提供離線替代方案。', fix: 'offline' });
  if (env.network === '網路不穩定' && NET_WORDS.test(text) && !OFFLINE_WORDS.test(text)) issues.push({ level: 'warn', msg: '網路不穩定，建議為線上活動準備離線備案。', fix: 'offline' });
  if (env.aiLimits === '禁止使用' && /(學生(使用|操作|登入).{0,6}(AI|ChatGPT|Claude|Gemini))/.test(text)) issues.push({ level: 'bad', msg: '班級設定禁止學生使用 AI 工具，但教案安排學生操作 AI。', fix: null });
  if (!(env.equipment || []).includes('學生電腦／平板') && env.mode === '實體' && /(每位學生|學生各自).{0,8}(電腦|平板|裝置)/.test(text)) issues.push({ level: 'warn', msg: '教室未設定學生個人裝置，請確認是否改為分組輪流或紙本。', fix: null });
  if (plan.level < 1 || plan.level > 5) issues.push({ level: 'bad', msg: '教案難度超出 Lv.1–Lv.5 範圍。', fix: null });
  return issues;
};
EC.fixTimeline = (timeline, dur) => {
  const w = timeline.map(t => Math.max(1, Number(t.minutes) || 1));
  const m = EC.splitMinutes(dur, w); return timeline.map((t, i) => ({ ...t, minutes: m[i] }));
};

/* =========================================================
   六、問卷彙整（匿名、僅班級層級）
   ========================================================= */
EC.aggregateSurvey = (c, lessonNo) => {
  const qs = c.survey.questions, rs = c.survey.responses.filter(r => !lessonNo || r.lessonNo === lessonNo);
  const size = Number(c.group.size) || 0;
  const share = (q, pred) => { const a = rs.map(r => r.answers[q.id]).filter(v => v !== undefined && v !== ''); return a.length ? round(a.filter(pred).length / a.length * 100) : null; };
  const out = { n: rs.length, validRate: size ? round(Math.min(100, rs.filter(r => qs.filter(q => q.type !== 'text').every(q => r.answers[q.id] !== undefined && r.answers[q.id] !== '')).length / size * 100)) : null, hardest: [], nextPref: null };
  qs.forEach(q => {
    if (q.metric === 'comprehension' && q.type === 'scale5') out.comprehension = share(q, v => Number(v) >= 4);
    if (q.metric === 'difficulty') { out.hardRatio = share(q, v => v === q.options[q.options.length - 1]); out.easyRatio = share(q, v => v === q.options[0]); }
    if (q.metric === 'independent') out.selfIndependent = share(q, v => v === q.options[0]);
    if (q.metric === 'pace') out.paceOk = share(q, v => v === q.options[0]);
    if (q.metric === 'hardest') out.hardest = rs.map(r => String(r.answers[q.id] || '').trim()).filter(Boolean);
    if (q.metric === 'next') { const cnt = {}; q.options.forEach(o => cnt[o] = 0); rs.forEach(r => { const v = r.answers[q.id]; if (v in cnt) cnt[v]++; }); out.nextPref = cnt; }
  });
  return out;
};

/* =========================================================
   七、工作流程引擎（前景執行；不偽裝背景自動化）
   ========================================================= */
EC.NODE_TYPES = {
  collect: '蒐集學習回饋', validate: '驗證資料', aggregate: '彙整歷史紀錄', analyze: 'AI 教學分析', decide: '難度判斷',
  generate: '教案生成', review: '教師審核', save: '儲存教案', teach: '執行教學', collectNew: '蒐集新回饋',
};
EC.TRIGGERS = { manual: '教師手動啟動', onFeedback: '新增學習回饋後啟動', onImport: '匯入測驗成績後啟動', onLessonComplete: '課程紀錄完成後啟動', schedule: '指定時間排程啟動（待後端部署）' };
EC.CONDITIONS = { none: '無條件執行', validRate: '有效回覆率 ≥ 指定值', levelChanged: '僅在建議難度變動時', hasNewFeedback: '有新回饋（尚未分析）時', aiAvailable: '僅在 Claude AI 可用時' };

const checkCond = (cond, c, ex) => {
  const f = EC.latestFeedback(c);
  switch (cond?.type) {
    case 'validRate': return isNum(f?.validRate) && f.validRate >= Number(cond.value || 0) ? null : `有效回覆率 ${EC.pct(f?.validRate)} 未達 ${cond.value}%`;
    case 'levelChanged': { const d = c.decisions.find(x => x.id === ex.context.decisionId) || EC.latestDecision(c); return d && d.to !== d.from ? null : '建議難度未變動'; }
    case 'hasNewFeedback': { const a = c.analyses[0]; return f && (!a || a.createdAt < f.updatedAt) ? null : '沒有尚未分析的新回饋'; }
    case 'aiAvailable': return EC.ai.available() ? null : 'Claude AI 目前不可用';
    default: return null;
  }
};
const NODE_RUN = {
  async collect(c) { const f = EC.latestFeedback(c); if (!f) throw new Error('尚無學習回饋紀錄，請先到「學習回饋中心」新增。'); return `取得第 ${f.lessonNo || '?'} 堂（${EC.fmtDate(f.date)}）回饋。`; },
  async validate(c) {
    const f = EC.latestFeedback(c); if (!f) throw new Error('沒有可驗證的資料。');
    const nums = ['comprehension', 'quiz', 'application', 'practice', 'independent', 'participation', 'validRate', 'hardRatio'];
    const bad = nums.filter(k => f[k] !== null && f[k] !== undefined && (!isNum(f[k]) || f[k] < 0 || f[k] > 100));
    if (bad.length) throw new Error(`數值超出 0–100：${bad.join('、')}`);
    const filled = nums.filter(k => isNum(f[k]));
    if (!filled.length) throw new Error('最新回饋沒有任何數值指標。');
    const miss = ['comprehension', 'validRate'].filter(k => !isNum(f[k]));
    return miss.length ? `驗證通過，但缺少 ${miss.map(k => ({ comprehension: '理解程度', validRate: '有效回覆率' }[k])).join('、')}，後續難度判斷將要求教師確認。` : `驗證通過（${filled.length} 項指標）。`;
  },
  async aggregate(c) { const r = EC.recentFeedback(c, c.difficultyConfig.recentRange); return `彙整近 ${r.length} 堂紀錄（僅本班資料）。`; },
  async analyze(c, ex) { const a = await EC.runAnalysis(c); ex.context.analysisId = a.id; return `${a.mode === 'ai' ? 'Claude AI' : '規則式'}分析完成：${a.summary.slice(0, 60)}…`; },
  async decide(c, ex) { const d = EC.decideForClass(c); ex.context.decisionId = d.id; return `建議 ${EC.ACTION_TXT[d.action]}：Lv.${d.from} → Lv.${d.to}（規則 ${d.rule.slice(1)}）${d.needsConfirm ? '，需教師確認' : ''}`; },
  async generate(c, ex) {
    const d = c.decisions.find(x => x.id === ex.context.decisionId) || EC.latestDecision(c) || EC.decideForClass(c);
    const key = EC.planInputHash(c, d); const dup = c.plans.find(p => p.inputHash === key && p.status !== 'rejected');
    if (dup) { ex.context.planId = dup.id; return { status: 'skipped', msg: `已有相同輸入的教案「${dup.title}」，避免重複生成。` }; }
    const p = await EC.generatePlan(c, d); ex.context.planId = p.id; return `已生成教案草稿「${p.title}」（${p.mode === 'ai' ? 'Claude AI' : '規則式範本'}）。`;
  },
  async review(c, ex) { const p = c.plans.find(x => x.id === ex.context.planId) || c.plans[0]; if (!p) throw new Error('沒有待審核的教案。'); ex.context.planId = p.id; if (p.status === 'approved') return `教案已核准（${EC.fmtDT(p.approvedAt)}）。`; if (p.status === 'rejected') throw new Error('教案已被退回，請修改或重新生成後再執行。'); return { status: 'waiting', msg: '等待教師審核：請到「智慧備課中心」核准教案後按「繼續執行」。' }; },
  async save(c, ex) { const p = c.plans.find(x => x.id === ex.context.planId); if (!p) throw new Error('找不到教案。'); p.savedAt = nowISO(); await EC.save(); return `教案已儲存（第 ${p.versions.length} 版）。`; },
  async teach(c, ex) { const p = c.plans.find(x => x.id === ex.context.planId); const l = p && c.lessons.find(x => x.no === p.lessonNo && x.status === 'done'); return l ? `第 ${l.no} 堂已完成教學。` : { status: 'waiting', msg: '人工步驟：課後請在「課程管理中心」將本堂標記為完成，再按「繼續執行」。' }; },
  async collectNew(c, ex) { const p = c.plans.find(x => x.id === ex.context.planId); const f = p && c.feedback.find(x => x.lessonNo === p.lessonNo); return f ? `已取得第 ${p.lessonNo} 堂新回饋，循環完成。` : { status: 'waiting', msg: '等待新的課堂回饋（新增回饋後可觸發下一輪）。' }; },
};

EC.runWorkflow = async (c, wf, trigger = 'manual', onStep, resume = null) => {
  let ex = resume;
  if (!ex) {
    let nodes = wf.nodes.filter(n => n.enabled); let note = '';
    if (trigger !== 'manual' && EC.S.settings.automation.autoDraft === false) { const i = nodes.findIndex(n => n.type === 'decide'); if (i >= 0 && i < nodes.length - 1) { nodes = nodes.slice(0, i + 1); note = '依自動化偏好「分析後不自動生成教案草稿」，事件觸發只執行到難度判斷。'; } }
    ex = ent('wfx', { workflowId: wf.id, workflowName: wf.name, trigger, note, status: 'running', steps: nodes.map(n => ({ nodeId: n.id, type: n.type, label: n.label, status: 'pending', message: '', at: null })), context: {}, error: null, finishedAt: null });
    c.executions.unshift(ex); if (c.executions.length > 40) c.executions.length = 40;
    EC.audit('執行工作流程', `${wf.name}（${EC.TRIGGERS[trigger] || trigger}）`, c.id);
  }
  ex.status = 'running'; ex.error = null; ex.updatedAt = nowISO();
  for (const st of ex.steps) {
    if (st.status === 'success' || st.status === 'skipped') continue;
    const node = wf.nodes.find(n => n.id === st.nodeId) || { type: st.type, condition: { type: 'none' } };
    st.status = 'running'; st.at = nowISO(); onStep && onStep(ex);
    try {
      const why = checkCond(node.condition, c, ex);
      if (why) { st.status = 'skipped'; st.message = `條件未符合：${why}`; continue; }
      const out = await NODE_RUN[st.type](c, ex);
      if (out && typeof out === 'object') { st.status = out.status; st.message = out.msg; }
      else { st.status = 'success'; st.message = out || '完成'; }
      if (st.status === 'waiting') { ex.status = 'waiting'; break; }
    } catch (e) {
      st.status = 'failed'; st.message = e.message || String(e); ex.status = 'failed'; ex.error = `「${st.label}」失敗：${st.message}`; break;
    } finally { st.at = nowISO(); onStep && onStep(ex); }
  }
  if (ex.status === 'running') { ex.status = 'success'; ex.finishedAt = nowISO(); }
  ex.updatedAt = nowISO(); EC.markDirty(c.id); onStep && onStep(ex);
  return ex;
};
EC.resumeExecution = (c, exId, onStep) => {
  const ex = c.executions.find(x => x.id === exId); if (!ex) return;
  const wf = c.workflows.find(w => w.id === ex.workflowId); if (!wf) { EC.toast('工作流程已被刪除，無法繼續', 'bad'); return; }
  ex.steps.forEach(s => { if (s.status === 'failed' || s.status === 'waiting') s.status = 'pending'; });
  return EC.runWorkflow(c, wf, ex.trigger, onStep, ex);
};
EC.fireTrigger = async (c, trigger, onStep) => {
  const f = EC.latestFeedback(c);
  const wfs = c.workflows.filter(w => w.enabled && (w.triggers || []).includes(trigger) && !(trigger === 'onFeedback' && w.reRun?.enabled && !(isNum(f?.comprehension) && f.comprehension < Number(w.reRun.threshold || 80))));
  const outs = []; for (const wf of wfs) outs.push(await EC.runWorkflow(c, wf, trigger, onStep));
  return outs;
};

/* =========================================================
   八、匯入（CSV／Excel／JSON）、自然語言整理、匯出
   ========================================================= */
EC.parseCSV = (text) => {
  text = String(text).replace(/^﻿/, ''); const rows = []; let row = [], cell = '', q = false;
  const delim = (text.split('\n')[0].match(/\t/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? '\t' : ',';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true; else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim() !== ''));
};
// 僅讀取 XLSX 首張工作表的儲存格值，不執行公式、巨集或外部連結。
EC.readXLSX = async file => {
  if (file.size > 5 * 1024 * 1024) throw new Error('XLSX 上限 5 MB，較大檔案請另存 CSV。');
  const Z = await EC.loadVendor('zip'), zip = await Z.loadAsync(await file.arrayBuffer());
  const xml = async path => {
    const entry = zip.file(path); if (!entry) throw new Error('XLSX 缺少必要檔案：' + path);
    if ((entry._data?.uncompressedSize || 0) > 12 * 1024 * 1024) throw new Error('XLSX 解壓縮資料過大，請另存 CSV。');
    const raw = await entry.async('string'); if (raw.length > 12 * 1024 * 1024 || /<!DOCTYPE|<!ENTITY/i.test(raw)) throw new Error('不支援此 XML 格式或大小。');
    const doc = new DOMParser().parseFromString(raw, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XLSX XML 格式錯誤。'); return doc;
  };
  const nodes = (doc, tag) => Array.from(doc.getElementsByTagNameNS('*', tag));
  const text = (doc, tag) => nodes(doc, tag).map(e => e.textContent).join('');
  const wb = await xml('xl/workbook.xml'), sheet = nodes(wb, 'sheet')[0]; if (!sheet) throw new Error('找不到工作表。');
  const rid = sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id') || sheet.getAttribute('r:id');
  const rels = await xml('xl/_rels/workbook.xml.rels'), rel = nodes(rels,'Relationship').find(x => x.getAttribute('Id') === rid);
  if (!rel || rel.getAttribute('TargetMode') === 'External') throw new Error('不支援外部工作表。');
  const target = rel.getAttribute('Target') || '', path = target.startsWith('/') ? target.slice(1) : 'xl/' + target;
  if (!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path)) throw new Error('不支援工作表路徑。');
  const shared = zip.file('xl/sharedStrings.xml') ? nodes(await xml('xl/sharedStrings.xml'), 'si').map(e => text(e,'t')) : [];
  const rows = [], doc = await xml(path);
  for (const row of nodes(doc,'row')) {
    if (rows.length >= 10000) throw new Error('XLSX 超過 10,000 列，請拆分檔案。');
    const values = []; let col = 0;
    for (const c of nodes(row,'c')) {
      const ref = (c.getAttribute('r') || '').match(/^[A-Z]+/); if (ref) col = [...ref[0]].reduce((n,k)=>n*26+k.charCodeAt(0)-64,0)-1;
      if (col >= 256) throw new Error('XLSX 超過 256 欄，請縮減欄位。');
      const typ = c.getAttribute('t'), v = text(c,'v');
      values[col++] = typ === 's' ? (shared[Number(v)] ?? '') : typ === 'inlineStr' ? text(c,'t') : typ === 'e' ? '' : v;
    }
    const filled = Array.from({length:values.length},(_,i)=>values[i] ?? ''); if (filled.some(v=>v!=='')) rows.push(filled);
  }
  if (!rows.length) throw new Error('第一張工作表沒有資料。'); return rows;
};
EC.readTable = async (file) => {
  const name = file.name.toLowerCase();
  if (name.endsWith('.json')) {
    const data = JSON.parse(await file.text()); const arr = Array.isArray(data) ? data : data.feedback || data.records || data.data;
    if (!Array.isArray(arr) || !arr.length) throw new Error('JSON 需為物件陣列，或包含 feedback／records 陣列。');
    const head = [...new Set(arr.flatMap(o => Object.keys(o || {})))];
    return [head, ...arr.map(o => head.map(h => o?.[h] ?? ''))];
  }
  if (name.endsWith('.xlsx')) return EC.readXLSX(file);
  if (name.endsWith('.xls')) throw new Error('舊版 .xls 請另存為 .xlsx 或 CSV 後匯入。');
  return EC.parseCSV(await file.text());
};
EC.IMPORT_FIELDS = {
  lessonNo: ['堂次', /堂次|課次|lesson|第幾堂|週次|no\b/i], date: ['日期', /日期|date|時間/i], topic: ['主題', /主題|單元|topic/i],
  comprehension: ['理解程度', /理解|comprehension|understand/i], quiz: ['測驗平均成績', /測驗|成績|分數|quiz|score|考試/i], application: ['知識應用評量', /應用|application/i],
  independent: ['獨立完成率', /獨立|independent/i], practice: ['實作完成率', /實作|完成率|practice|completion/i], participation: ['課堂參與', /參與|participation/i],
  validRate: ['有效回覆率', /回覆率|回收率|有效|response/i], hardRatio: ['認為太困難比例', /太難|困難|hard/i], commonErrors: ['常見錯誤', /錯誤|error|mistake/i], observations: ['教師觀察', /觀察|備註|note|observ/i],
};
EC.PII_RE = /姓名|名字|名稱|^name$|student.?name|電話|手機|phone|mobile|地址|address|身分證|身份證|id.?no|national|email|e-mail|信箱|學號|座號|帳號|account|密碼|password|生日|birth/i;
EC.autoMap = (headers) => headers.map(h => {
  const s = String(h).trim(); if (EC.PII_RE.test(s)) return '__pii';
  for (const [k, [, re]] of Object.entries(EC.IMPORT_FIELDS)) if (re.test(s)) return k;
  return '__skip';
});
const toNum = v => { if (v === null || v === undefined) return null; const s = String(v).replace(/[%％\s]/g, ''); if (s === '') return null; const n = Number(s); return isFinite(n) ? n : NaN; };
const toDate = v => { const s = String(v || '').trim(); if (!s) return null; const m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`; const n = Number(s); if (isFinite(n) && n > 30000 && n < 60000) { const d = new Date(Date.UTC(1899, 11, 30) + n * 864e5); return d.toISOString().slice(0, 10); } return false; };
EC.validateImport = (c, rows, map) => {
  const body = rows.slice(1), recs = [], errors = [], warns = [];
  const numKeys = ['comprehension', 'quiz', 'application', 'practice', 'independent', 'participation', 'validRate', 'hardRatio'];
  const ratioCols = new Set(); map.forEach((k, ci) => { if (numKeys.includes(k)) { const vals = body.map(r => toNum(r[ci])).filter(isNum); if (vals.length && vals.every(v => v >= 0 && v <= 1) && vals.some(v => v > 0 && v < 1)) ratioCols.add(ci); } });
  ratioCols.forEach(ci => warns.push(`欄位「${rows[0][ci]}」數值介於 0–1，已視為比例並換算成百分比。`));
  body.forEach((r, ri) => {
    const rec = { source: 'import' }, rowNo = ri + 2; let any = false;
    map.forEach((k, ci) => {
      if (k === '__skip' || k === '__pii') return; const raw = r[ci];
      if (numKeys.includes(k) || k === 'lessonNo') {
        let n = toNum(raw); if (n === null) { rec[k] = null; return; }
        if (isNaN(n)) { errors.push(`第 ${rowNo} 列「${rows[0][ci]}」不是數字：${raw}`); return; }
        if (ratioCols.has(ci)) n = round(n * 100, 1);
        if (k !== 'lessonNo' && (n < 0 || n > 100)) { errors.push(`第 ${rowNo} 列「${rows[0][ci]}」超出 0–100：${n}`); return; }
        rec[k] = k === 'lessonNo' ? Math.round(n) : n; any = true;
      } else if (k === 'date') { const d = toDate(raw); if (d === null) return; if (d === false) { errors.push(`第 ${rowNo} 列日期格式無法辨識：${raw}`); return; } rec.date = d; }
      else { rec[k] = String(raw ?? '').slice(0, 500); if (rec[k]) any = true; }
    });
    if (!any) { warns.push(`第 ${rowNo} 列沒有可匯入的資料，已略過。`); return; }
    rec.date = rec.date || EC.isoDay();
    const dup = c.feedback.find(f => (rec.lessonNo ? f.lessonNo === rec.lessonNo : f.date === rec.date)) || recs.find(x => rec.lessonNo ? x.lessonNo === rec.lessonNo : x.date === rec.date);
    rec._dup = !!dup; rec._row = rowNo; recs.push(rec);
  });
  body.forEach((r, ri) => r.forEach((v, ci) => { const s = String(v); if (map[ci] !== '__pii' && (/09\d{2}-?\d{3}-?\d{3}/.test(s) || /[\w.+-]+@[\w-]+\.[\w.]+/.test(s) || /[A-Z][12]\d{8}/.test(s))) warns.push(`第 ${ri + 2} 列「${rows[0][ci]}」疑似含電話、Email 或身分證字號，請移除個人資料。`); }));
  return { recs, errors, warns: [...new Set(warns)].slice(0, 30) };
};

/* 規則式自然語言整理：只擷取文字中明確出現的數值；無法確定者標示為未知 */
const FRAC = { '一半': 50, '半數': 50, '三分之一': 33, '三分之二': 67, '四分之一': 25, '四分之三': 75, '五分之一': 20, '五分之二': 40, '五分之三': 60, '五分之四': 80, '十分之一': 10 };
const CN = { 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
EC.parseNLRule = (text) => {
  const out = { fields: {}, commonErrors: [], positives: [], observations: String(text || '').trim(), unknown: [] };
  const clauses = String(text || '').split(/[，。；,;！!？?\n]+/).map(s => s.trim()).filter(Boolean);
  const setF = (k, v, basis) => { if (out.fields[k] === undefined) out.fields[k] = { value: clamp(round(v), 0, 100), basis }; };
  clauses.forEach(cl => {
    let num = null, src = '';
    const mp = cl.match(/(\d{1,3}(?:\.\d+)?)\s*[%％]/) || cl.match(/百分之(\d{1,3})/);
    if (mp) { num = Number(mp[1]); src = mp[0]; }
    else { const mc = cl.match(/([一二兩三四五六七八九十])成/); if (mc) { num = CN[mc[1]] * 10; src = mc[0]; } else { for (const [w, v] of Object.entries(FRAC)) if (cl.includes(w)) { num = v; src = w; break; } } }
    const neg = /(無法|不能|沒辦法|未能|做不出|不會|不理解|聽不懂|不懂|跟不上|沒有完成|未完成)/.test(cl);
    const conv = (k, label) => { if (num === null) return; setF(k, neg ? 100 - num : num, neg ? `由「${src}…${label}」換算為 100−${num}（推估，請確認）` : `文字明確提到「${src}」`); };
    if (num !== null) {
      if (/獨立/.test(cl)) conv('independent', '無法獨立完成');
      else if (/(測驗|考試|小考|平均分)/.test(cl)) { const ms = cl.match(/平均\s*(\d{1,3})\s*分/); if (ms) setF('quiz', Number(ms[1]), `文字明確提到「${ms[0]}」`); else conv('quiz', '測驗'); }
      else if (/(太難|很難|困難|吃力)/.test(cl)) setF('hardRatio', num, `文字提到「${src}」覺得困難`);
      else if (/(理解|聽懂|懂)/.test(cl)) conv('comprehension', '理解');
      else if (/(完成|做完|實作|操作)/.test(cl)) conv('practice', '完成');
      else if (/(參與|舉手|投入)/.test(cl)) conv('participation', '參與');
      else if (/(回覆|填答|問卷)/.test(cl)) setF('validRate', num, `文字提到「${src}」回覆`);
    } else {
      const sc = cl.match(/平均\s*(\d{1,3})\s*分/); if (sc) setF('quiz', Number(sc[1]), `文字明確提到「${sc[0]}」`);
    }
    const me = cl.match(/(?:不理解|不懂|不了解|不清楚|搞不清楚|搞混|混淆|弄錯|常錯|容易錯|卡在)(?:了)?(.+)/);
    if (me && me[1].trim().length >= 2) out.commonErrors.push(me[1].replace(/^(的|在)/, '').trim());
    if (/(反應熱烈|很有興趣|興趣濃厚|參與踴躍|積極|熱烈|很喜歡|投入)/.test(cl)) out.positives.push(cl.replace(/^(但|不過|而且)/, ''));
  });
  ['comprehension', 'quiz', 'practice', 'independent', 'participation', 'validRate', 'hardRatio'].forEach(k => { if (!out.fields[k]) out.unknown.push(k); });
  return out;
};
EC.FIELD_LABEL = { comprehension: '課堂理解程度', quiz: '測驗平均成績', application: '知識應用評量', practice: '實作完成率', independent: '獨立完成率', participation: '課堂參與程度', validRate: '有效回覆率', hardRatio: '認為太困難比例', easyRatio: '認為太簡單比例', paceOk: '自陳跟得上進度', selfIndependent: '自陳可獨立完成' };

/* 匯出 */
const csvCell = v => { const s = v === null || v === undefined ? '' : Array.isArray(v) ? v.join('、') : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
EC.toCSV = (rows) => '﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n');
EC.exportFeedbackCSV = c => EC.toCSV([['堂次', '日期', '來源', '理解程度', '理解來源', '測驗', '知識應用', '實作完成率', '獨立完成率', '參與', '有效回覆率', '太困難比例', '進度', '常見錯誤', '教師觀察', '示範資料'],
  ...EC.sortedFeedback(c).map(f => [f.lessonNo, f.date, f.source, f.comprehension, f.compSource === 'teacher' ? '教師評估' : '學生自陳', f.quiz, f.application, f.practice, f.independent, f.participation, f.validRate, f.hardRatio, f.progress, f.commonErrors, f.observations, f.isDemo ? '是' : ''])]);
EC.exportDecisionsCSV = c => EC.toCSV([['時間', '原難度', '建議難度', '教師採用', '動作', '規則', '需確認', '理由'], ...c.decisions.map(d => [d.createdAt, d.from, d.to, d.teacherOverride || '', EC.ACTION_TXT[d.action], d.rule, d.needsConfirm ? '是' : '否', d.reasons.join(' ')])]);
EC.backupJSON = () => JSON.stringify({ ...EC.S, exportedAt: nowISO(), app: 'AI 智學羅盤' }, null, 2);
EC.validateBackup = (text) => {
  let o; try { o = JSON.parse(text); } catch (e) { throw new Error('不是有效的 JSON 檔案。'); }
  if (!o || o.schema !== 'educompass.v1' || !Array.isArray(o.classes)) throw new Error('不是 AI 智學羅盤 的備份檔（缺少 schema 或 classes）。');
  return EC.normalize(o);
};

/* =========================================================
   九、單元進度、就緒度、相容性、風險、錯誤分類、達成分布（全部由資料直接計算）
   ========================================================= */
EC.unitsResolved = c => { let start = 1; return (c.course.units || []).map(u => { const n = Math.max(1, Math.round(Number(u.lessons) || 1)); const r = { ...u, lessons: n, from: start, to: start + n - 1 }; start += n; return r; }); };
EC.unitOfLesson = (c, no) => EC.unitsResolved(c).find(u => no >= u.from && no <= u.to) || null;
EC.unitProgress = c => { const done = new Set(c.lessons.filter(l => l.status === 'done').map(l => l.no)), nx = EC.nextLessonNo(c);
  return EC.unitsResolved(c).map(u => { let d = 0; for (let i = u.from; i <= u.to; i++) if (done.has(i)) d++; const n = u.to - u.from + 1; return { ...u, done: d, total: n, pct: round(d / n * 100), status: d === n ? 'done' : (d > 0 || (nx >= u.from && nx <= u.to)) ? 'active' : 'todo' }; }); };
EC.courseProgress = c => round(Math.min(100, c.lessons.filter(l => l.status === 'done').length / Math.max(1, c.course.totalLessons) * 100));
const NET_SCORE = { '穩定網路': 100, '一般網路': 80, '網路不穩定': 50, '無網路': 20 };
EC.envReadiness = c => {
  const e = c.environment, eq = e.equipment || [], F = EC.contextFlags(c), items = [];
  const st = (key, label, level, note) => items.push({ key, label, level, score: { ok: 100, warn: 65, bad: 30 }[level], note });
  st('mode', '授課環境', e.mode ? 'ok' : 'warn', e.mode || '未設定');
  st('equip', '教室設備', !eq.length ? 'warn' : F.noDevices && EC.hasPractice(c) && !F.online ? 'warn' : 'ok', eq.length ? `${eq.length} 項設備` : '未設定');
  st('net', '網路條件', e.network === '無網路' && e.offlineReady ? 'warn' : { '穩定網路': 'ok', '一般網路': 'ok', '網路不穩定': 'warn', '無網路': 'bad' }[e.network] || 'warn', e.network === '無網路' && e.offlineReady ? '無網路（已啟用離線模式）' : e.network || '未設定');
  const rs = e.restrictions || []; st('limit', '限制條件', rs.includes('不得使用外部網路（校園限制）') && e.aiLimits === '學生可自由使用' ? 'warn' : 'ok', rs.length ? `${rs.length} 項限制` : '無特殊限制');
  return { items, score: round(avg(items.map(i => i.score))) };
};
EC.readinessRadar = c => { const e = c.environment, eq = e.equipment || [], d = Number(e.duration) || 0;
  return [['設備完整度', Math.min(100, round(eq.length / 4 * 100))], ['網路可用度', NET_SCORE[e.network] ?? 50], ['時間適配度', d >= 30 && d <= 120 ? 100 : d ? 70 : 0],
    ['限制相容度', Math.max(40, 100 - (e.restrictions || []).length * 10)], ['授課彈性', { '混合式': 100, '線上': 85, '實體': 80 }[e.mode] ?? 70]].map(([label, value]) => ({ label, value })); };
EC.compatIssues = c => { const e = c.environment, F = EC.contextFlags(c), out = [], rs = e.restrictions || [];
  if (F.offline) out.push(e.offlineReady ? { level: 'ok', title: '無網路：已啟用離線教學模式', msg: '教材需於課前下載至本機；教案中的線上活動會改為離線替代。', fix: null } : { level: 'bad', title: '目前教室無網路', msg: '已建議離線替代活動（本地影片、離線題庫、紙本學習單）；生成教案時會自動檢查。', fix: 'offline' });
  if (F.unstable) out.push({ level: 'warn', title: '網路不穩定', msg: '線上活動需準備離線備案（預錄影片、截圖講義）。', fix: 'offline' });
  if (rs.includes('部分學生無個人裝置（共用設備）') || (F.noDevices && EC.hasPractice(c) && !F.online)) out.push(e.sharedPlan ? { level: 'ok', title: '共用裝置：已安排分組方案', msg: '實作以 2–3 人一台分組進行。', fix: null } : { level: 'warn', title: '部分學生無個人裝置', msg: '建議改為分組合作活動（2–3 人一台）或使用紙本學習單。', fix: 'shared' });
  if (F.aiBan && /AI|人工智慧/.test(c.course.name)) out.push({ level: 'warn', title: '課程涉及 AI，但禁止學生使用 AI 工具', msg: 'AI 操作步驟改由教師示範，學生以結果判讀練習。', fix: null });
  if (rs.includes('需配合特教需求（如：延長時間）')) out.push({ level: 'warn', title: '需配合特教需求', msg: '評量與實作預留延長時間，並提供步驟卡。', fix: null });
  if (Number(e.duration) && Number(e.duration) < 30) out.push({ level: 'warn', title: '每堂時間較短', msg: `${e.duration} 分鐘的課程建議減少活動段落。`, fix: null });
  if (!c.course.syllabus.length) out.push({ level: 'warn', title: '尚未設定教學大綱', msg: '請在課程管理填寫每堂主題。', fix: null });
  else if (c.course.syllabus.length < c.course.totalLessons) out.push({ level: 'warn', title: '大綱堂數不足', msg: `課程共 ${c.course.totalLessons} 堂，大綱只有 ${c.course.syllabus.length} 堂。`, fix: null });
  const uSum = EC.unitsResolved(c).reduce((a, u) => a + u.lessons, 0); if (uSum && uSum !== Number(c.course.totalLessons)) out.push({ level: 'warn', title: '單元節數與總堂數不一致', msg: `單元合計 ${uSum} 節，課程總堂數 ${c.course.totalLessons} 堂。`, fix: null });
  return out; };
EC.courseReadiness = c => { const co = c.course, sy = co.syllabus || [];
  const items = [
    { label: '課程結構完整度', value: co.totalLessons ? Math.min(100, round(sy.length / co.totalLessons * 100)) : 0, how: '大綱堂數 ÷ 課程總堂數' },
    { label: '學習目標對應度', value: round((co.objectives ? 50 : 0) + (sy.length ? sy.filter(x => x.objective).length / sy.length * 50 : 0)), how: '有整體學習目標 50 分＋各堂有目標的比例 × 50' },
    { label: '評量設計完整度', value: Math.min(100, (c.teaching.assessment || []).length * 34), how: '評量方式每項 34 分（3 項以上滿分）' },
    { label: '環境相容性', value: EC.envReadiness(c).score, how: '教學環境就緒度' } ];
  return { items, score: round(avg(items.map(i => i.value))) };
};
EC.riskLevel = v => !isNum(v) ? 'na' : v > 50 ? 'high' : v >= 30 ? 'mid' : 'low';
EC.RISK_TXT = { low: '低', mid: '中', high: '高', na: '無資料' };
EC.riskProfile = (c, I) => {
  const f = EC.latestFeedback(c);
  const items = [
    { key: 'load', label: '學習負荷風險', value: I?.hard ?? null, basis: '＝ 認為太困難的比例' },
    { key: 'gap', label: '理解落差風險', value: isNum(I?.understanding) ? round(100 - I.understanding) : null, basis: '＝ 100 − 理解程度' },
    { key: 'part', label: '參與度風險', value: isNum(f?.participation) ? round(100 - f.participation) : null, basis: '＝ 100 − 課堂參與程度' },
    { key: 'perf', label: '學習成效風險', value: isNum(I?.perf) ? round(100 - I.perf) : null, basis: '＝ 100 − 表現指標' } ].map(x => ({ ...x, level: EC.riskLevel(x.value) }));
  const lv = items.some(x => x.level === 'high') ? 'high' : items.some(x => x.level === 'mid') ? 'mid' : items.every(x => x.level === 'na') ? 'na' : 'low';
  return { items, level: lv };
};
EC.errorStats = (c, n) => { const cnt = {};
  EC.recentFeedback(c, n || 10).forEach(f => String(f.commonErrors || '').split(/[，,、；;。\n]+/).map(x => x.trim()).filter(x => x.length >= 2).forEach(e => { cnt[e] = (cnt[e] || 0) + 1; }));
  const arr = Object.entries(cnt).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  return arr.length > 5 ? [...arr.slice(0, 4), { label: '其他', count: arr.slice(4).reduce((a, b) => a + b.count, 0) }] : arr; };
EC.achievement = c => { const thr = Number(c.course.acceptanceThreshold) || 70, b = [0, 0, 0, 0];
  EC.sortedFeedback(c).forEach(f => { const p = EC.metricInputs(c, f).perf; if (!isNum(p)) return; b[p >= thr + 15 ? 0 : p >= thr ? 1 : p >= thr - 15 ? 2 : 3]++; });
  return [{ label: `完全達成（≥ ${thr + 15}%）`, value: b[0] }, { label: `大致達成（${thr}–${thr + 14}%）`, value: b[1] }, { label: `部分達成（${thr - 15}–${thr - 1}%）`, value: b[2] }, { label: `仍需加強（< ${thr - 15}%）`, value: b[3] }]; };
EC.BANDS = [['b0', '< 60'], ['b1', '60–69'], ['b2', '70–79'], ['b3', '80–89'], ['b4', '≥ 90']];
EC.bandGap = sb => { if (!sb) return null; const mids = [50, 65, 75, 85, 95], have = EC.BANDS.map(([k], i) => Number(sb[k]) > 0 ? mids[i] : null).filter(isNum); return have.length >= 2 ? Math.max(...have) - Math.min(...have) : null; };
}
