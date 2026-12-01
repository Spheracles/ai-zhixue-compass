/* AI 智學羅盤 — 報告生成引擎：教案（22 段）、版本管理、匯出（Markdown／HTML／JSON） */
{
const EC = window.EC, { ent, nowISO, clamp, esc, isNum, round } = EC;

EC.SECTIONS = [
  ['basic', '課程基本資訊'], ['lastSummary', '上一堂課的學習成果摘要'], ['questions', '學生常見問題'], ['gaps', '知識斷層與學習障礙'],
  ['level', '今日建議教學難度'], ['levelReason', '難度調整理由'], ['goals', '今日教學目標'], ['timeAlloc', '課程時間分配'],
  ['outline', '教學大綱'], ['lecture', '教師講授內容'], ['demo', '示範案例'], ['interact', '課堂互動活動'],
  ['exBasic', '基礎練習題'], ['exGeneral', '一般練習題'], ['exAdvanced', '進階挑戰題'], ['remedial', '補救教學方案'],
  ['homework', '課後作業'], ['assessment', '課堂評量'], ['answers', '評量參考答案'], ['acceptance', '學習成果驗收標準'],
  ['notes', '教師注意事項'], ['survey', '課後回饋問卷'],
];
EC.SECTION_KEYS = EC.SECTIONS.map(s => s[0]);
EC.PROGRAM_SECTIONS = ['level', 'levelReason', 'timeAlloc']; // 由程式規則決定，避免 AI 產生矛盾結果

/* 情境旗標：教學環境、學生群體與教師風格 */
EC.contextFlags = (c) => {
  const e = c.environment, g = c.group, t = c.teaching, eq = e.equipment || [];
  return {
    offline: e.network === '無網路', unstable: e.network === '網路不穩定', online: e.mode === '線上', hybrid: e.mode === '混合式',
    senior: /高齡/.test(g.ageGroup), kids: /國小/.test(g.ageGroup), teen: /國中|高中/.test(g.ageGroup),
    noDevices: !eq.includes('學生電腦／平板'), projector: eq.includes('投影機') || eq.includes('電子白板'),
    aiBan: e.aiLimits === '禁止使用', aiTeacher: e.aiLimits === '僅教師示範使用', theory: c.course.nature === '理論課程',
    lowDigital: /不熟悉/.test(g.digital), style: t.style || '', format: t.format || '', prefs: g.preferences || [],
  };
};

const pick = (arr, v) => arr[Math.abs(v || 0) % arr.length];
const lines = a => a.filter(Boolean).map(s => `• ${s}`).join('\n');
const numbered = a => a.filter(Boolean).map((s, i) => `${i + 1}. ${s}`).join('\n');

/* 時間軸活動描述，會依環境限制調整 */
EC.segmentActivity = (key, c, lv, F, topic, v = 0) => {
  const dev = F.noDevices ? (F.online ? '學生於自己的裝置操作' : '兩人一組輪流操作，或使用紙本步驟卡') : '學生使用電腦／平板操作';
  const off = F.offline ? '（離線替代：使用預先下載的範例檔與紙本講義）' : '';
  switch (key) {
    case 'warm': return pick([`以 2 題快問快答喚起上一堂重點，並說明今日主題「${topic}」。`, `展示上一堂學生作品（匿名），請學生指出一個優點與一個可改進處。`], v);
    case 'lecture': return F.style.includes('啟發') ? `以提問鏈引導學生推導「${topic}」的核心概念。` : F.style.includes('實例') ? `從一個真實案例切入，再歸納「${topic}」的概念。` : `用概念圖分段講解「${topic}」，每段後確認理解。`;
    case 'demo': return `${F.projector ? '投影' : '白板／實物'}示範標準流程，逐步說明關鍵步驟${F.senior ? '，每一步重複一次並放慢速度' : ''}${off}。`;
    case 'guided': return F.theory ? '教師提問、學生小組討論後回答，教師即時補充。' : `${dev}，跟著步驟卡完成，教師巡視協助。`;
    case 'practice': return F.theory ? '分組完成情境應用題，上台簡短分享。' : `${dev}，獨立完成任務${lv >= 4 ? '（含綜合應用條件）' : ''}${off}。`;
    case 'assess': return F.online ? '以聊天室或線上表單完成 3 題隨堂檢核（網路異常時改口頭問答）。' : F.offline ? '以紙本小卡完成 3 題隨堂檢核。' : '完成 3 題隨堂檢核（紙本或線上皆可）。';
    case 'wrap': return '歸納今日重點，並請學生填寫匿名課後回饋問卷。';
    default: return '';
  }
};

/* 規則式教案生成（非 AI；所有內容依教師設定、班級設定與分析結果套用範本） */
EC.generatePlanRule = (c, d, analysis, v = 0) => {
  const F = EC.contextFlags(c), no = d.lessonNo || EC.nextLessonNo(c), topic = EC.topicFor(c, no), obj = EC.objectiveFor(c, no);
  const lv = d.to, L = EC.LEVELS[lv], adv = EC.advise(d, c), dur = Number(c.environment.duration) || 50;
  const fb = EC.latestFeedback(c), errs = String(fb?.commonErrors || '').split(/[，,、；;\n]+/).map(s => s.trim()).filter(Boolean);
  const err0 = errs[0] || '關鍵步驟順序';
  const timeline = adv.time.map(s => ({ ...s, activity: EC.segmentActivity(s.key, c, lv, F, topic, v) }));
  const lowerLv = clamp(lv - 1, 1, 5), upperLv = clamp(lv + 1, 1, 5);
  const S = {};
  S.basic = lines([`課程：${c.course.name || '（未設定）'}｜班級：${c.name}（${c.group.size || '?'} 人，${c.group.ageGroup || '年齡層未設定'}）`, `堂次：第 ${no} 堂 / 共 ${c.course.totalLessons} 堂｜主題：${topic}`, `授課方式：${c.environment.mode}｜每堂 ${dur} 分鐘｜網路：${c.environment.network}`, `設備：${(c.environment.equipment || []).join('、') || '未設定'}｜AI 工具：${c.environment.aiLimits}`]);
  S.lastSummary = fb ? lines([`第 ${fb.lessonNo || '?'} 堂（${EC.fmtDate(fb.date)}）：理解程度 ${EC.pct(fb.comprehension)}、${F.theory ? `知識應用 ${EC.pct(fb.application ?? fb.quiz)}` : `獨立完成 ${EC.pct(fb.independent ?? fb.practice)}`}、認為太困難 ${EC.pct(fb.hardRatio)}、有效回覆 ${EC.pct(fb.validRate)}。`, fb.positives ? `正向反應：${fb.positives}` : '', fb.observations ? `教師觀察：${fb.observations}` : '', analysis?.summary ? `分析摘要：${analysis.summary}` : '']) : '尚無上一堂課的紀錄（首堂課）。';
  S.questions = errs.length ? lines(errs.map(e => `「${e}」：預計學生會問「為什麼要這樣做？」與「做錯時怎麼修正？」`)) : lines([`「${topic}」和上一單元有什麼關係？`, '操作順序可以調換嗎？', '做錯時要怎麼檢查？']);
  const gapF = analysis?.findings?.find(f => f.key === 'gaps');
  S.gaps = lines([gapF ? gapF.finding : '尚無分析資料。', ...(fb?.hardest || []).slice(0, 3).map(h => `學生回報最難：${h}`), F.lowDigital ? '數位工具熟悉度低，基本操作可能成為學習障礙。' : '']);
  S.level = `${EC.lvLabel(lv)}：${L.desc}（原為 Lv.${d.from}，${EC.ACTION_TXT[d.action]}）`;
  S.levelReason = lines([...d.reasons, ...d.notes]);
  const verb = { 1: '認識並跟著示範完成', 2: '在引導下完成', 3: '獨立完成', 4: '綜合應用', 5: '自主設計並完成' }[lv];
  S.goals = numbered([obj ? `達成課綱目標：${obj}` : `理解「${topic}」的核心概念。`, `${verb}與「${topic}」相關的${F.theory ? '分析或應用題' : '操作任務'}。`, errs.length ? `能辨識並修正「${err0}」相關錯誤。` : '能檢查自己的成果並說出改進方向。']);
  S.timeAlloc = timeline.map(s => `${s.label}｜${s.minutes} 分鐘｜${s.activity}`).join('\n') + `\n合計：${EC.sumMinutes(timeline)} 分鐘（課程時間 ${dur} 分鐘）`;
  S.outline = numbered([`複習與引起動機（連結第 ${Math.max(1, no - 1)} 堂內容）`, `「${topic}」概念說明`, '示範案例與關鍵步驟', F.theory ? '引導提問與小組討論' : '引導練習', adv.tiered.startsWith('分級') ? '分級練習（基礎／一般／進階）' : '獨立練習', '隨堂評量與回饋']);
  const T = EC.S.teacher || {}, posTxt = { '概念建構 × 素養導向': '素養導向：以生活情境提問引出概念，並說明概念能解決什麼問題。', '知識精熟 × 成效提升': '精熟導向：每個重點後安排 1 題即時檢核，確認多數學生答對再前進。', '自主探究 × 問題解決': '探究導向：先拋出開放問題，讓學生提出假設，再以示範驗證。' }[T.positioning] || '';
  S.lecture = lines([posTxt, `開場：說明今天要解決的問題，以及「${topic}」在${c.course.name || '本課程'}中的位置。`, `重點 1：定義與用途——用一句話說明「${topic}」是什麼、為什麼需要。`, `重點 2：關鍵步驟或原則——${lv <= 2 ? '一次只講一個步驟，配合畫面或實物' : '以流程圖呈現整體架構'}。`, `重點 3：常見錯誤——${errs.length ? `特別說明「${err0}」，並展示錯誤與正確的對照` : '展示 1 個錯誤範例與修正方式'}。`, F.style.includes('啟發') ? '每個重點先提問再講解。' : '', F.senior ? '使用大字體投影片（建議 28pt 以上），避免專有名詞連續出現。' : '', F.kids ? '每段講授不超過 7 分鐘，搭配具體物件或圖片。' : '']);
  S.demo = lines([pick([`示範：從零開始完成一個「${topic}」的完整範例，邊做邊說出思考過程。`, `示範：先展示一個有錯誤的成品，帶學生找出問題並一步步修正。`], v), `示範重點：${errs.length ? `刻意示範「${err0}」的正確做法` : '標示每一步的檢查點'}。`, F.offline ? '離線替代方案：示範素材預先下載至教師電腦，並準備紙本步驟截圖。' : F.unstable ? '網路備案：預先錄製示範影片或截圖，網路中斷時改播放。' : '', F.aiBan && /AI/.test(c.course.name + topic) ? '學生不得操作 AI 工具：AI 相關步驟由教師示範，學生以截圖或結果判讀練習。' : F.aiTeacher ? 'AI 工具僅由教師示範操作。' : '']);
  const game = F.style.includes('遊戲') || F.prefs.includes('遊戲競賽');
  S.interact = lines([game ? pick(['闖關遊戲：分組完成 3 關任務，每關由教師檢核後蓋章。', '搶答競賽：以白板或手勢卡搶答，答對加分。'], v) : pick(['兩兩互教：一人說明步驟、一人操作，再交換角色。', '小組討論：3–4 人一組，找出範例中的 2 個問題並提出修正。'], v), F.online ? '線上：使用分組討論室 5 分鐘，回到主會議室分享；聊天室收集提問。' : '', F.prefs.includes('小組討論') ? '依班級偏好加入小組討論分享。' : '', F.senior ? '高齡學習者：每組安排一位小幫手（可由進度較快的學員擔任），鼓勵互相協助。' : '']);
  const prac = F.theory ? '閱讀材料並回答' : F.noDevices && !F.online ? '使用步驟卡（紙本）或分組輪流操作' : '操作';
  S.exBasic = `（Lv.${lowerLv}，全班皆可完成）\n` + numbered([`用自己的話說明「${topic}」的核心概念（1–2 句）。`, `${prac}：依照步驟卡完成基本範例，並勾選完成的步驟。`, `判斷題：教師提供 3 個關於「${topic}」的敘述，判斷對錯並說明理由。`]);
  S.exGeneral = `（Lv.${lv}，本堂主要練習）\n` + numbered([`不看步驟卡，${F.theory ? '分析' : '獨立完成'}一個與示範相似但條件不同的任務。`, `除錯題：找出範例中的錯誤${errs.length ? `（與「${err0}」相關）` : ''}並修正。`, `把「${topic}」應用到一個${F.senior ? '日常生活' : F.kids ? '校園' : '生活或工作'}情境，寫出或做出做法。`]);
  S.exAdvanced = `（Lv.${upperLv}，提早完成者挑戰）\n` + numbered([`整合本單元與前一單元，設計一個解決實際問題的方案。`, '比較兩種不同做法的優缺點，提出改良版本。', lv >= 4 ? '自訂題目進行小型專題，下一堂分享成果。' : '為同學設計一題練習題並附上答案。']);
  S.remedial = lines([(T.strategies || []).includes('差異化教學') ? '差異化：依隨堂檢核結果分為補強組與延伸組，同時進行。' : '', `對象：基礎題未完成或隨堂評量答對少於 2 題的學生（以班級觀察為準，不另行標記個人）。`, `方式：教師或小幫手帶領重做示範步驟，使用 Lv.${clamp(lv - 1, 1, 5)} 的逐步步驟卡。`, errs.length ? `針對「${err0}」提供對照表（錯誤做法 vs. 正確做法）。` : '提供關鍵步驟對照表。', '課後提供複習講義或示範錄影（若環境允許）。']);
  S.homework = lines([(T.strategies || []).includes('翻轉學習') ? `課前預習：閱讀下一堂「${EC.topicFor(c, no + 1)}」的講義重點並寫下 1 個問題。` : '', pick([`完成一般練習題第 3 題，下堂課分享。`, `找一個生活中的例子，說明如何運用「${topic}」。`], v), F.offline || F.lowDigital ? '作業以紙本完成，不要求上網。' : '可用紙本或電子方式繳交。', '選做：進階挑戰題任選 1 題。']);
  S.assessment = numbered([`概念題：「${topic}」最主要的目的或特性是什麼？`, `應用題：在教師提供的情境中，寫出運用「${topic}」的步驟。`, `除錯題：以下做法有什麼問題？（教師提供含「${err0}」的範例）`]);
  S.answers = '（規則式範本提供評分重點；具體標準答案請教師依專業內容補充）\n' + numbered([`需說出${obj ? `「${obj}」中的核心概念` : '核心概念的定義與用途'}，至少 1 個正確例子。`, '步驟需包含：確認目標 → 依正確順序操作 → 檢查結果並修正；缺一步扣分。', `需指出錯誤位置（${err0}）並提出正確做法。`]);
  const thr = c.course.acceptanceThreshold || 70;
  S.acceptance = lines([c.course.acceptance || '', `全班 ${thr}% 以上學生完成一般練習題第 1 題。`, '隨堂評量平均答對 2 題以上。', '課後問卷「認為太困難」比例不超過 ' + c.difficultyConfig.hard + '%。']);
  S.notes = lines([...adv.risks.map(r => `風險：${r}`), adv.tiered, F.senior ? '高齡學習者：放慢語速、步驟卡放大字體、預留重複練習時間。' : '', F.online ? '線上授課：每 10 分鐘安排一次互動，並請學生開啟鏡頭或回覆聊天室確認進度。' : '', F.offline ? '無網路：所有素材需事先下載；不安排需要上網的活動。' : '', F.noDevices && EC.hasPractice(c) && !F.online ? '學生無個人裝置：準備分組輪流表與紙本步驟卡。' : '', '隱私：課堂中不蒐集學生姓名、電話等個人資料；回饋以匿名彙整。', 'AI 生成或範本內容僅供參考，正式使用前請教師審核修改。']);
  S.survey = numbered(c.survey.questions.map(q => q.text + (q.type === 'text' ? '（文字）' : `（${q.options.join('／')}）`)));
  if (EC.applyLocale) EC.applyLocale(S, c, topic, v);
  if (EC.applyTiering) EC.applyTiering(S, c, lv);
  return { sections: S, timeline };
};

EC.planInputHash = (c, d) => EC.hash(JSON.stringify({ n: d.lessonNo, lv: d.to, f: EC.latestFeedback(c)?.id, fu: EC.latestFeedback(c)?.updatedAt, e: c.environment, t: c.teaching, g: c.group, s: c.course.syllabus[(d.lessonNo || 1) - 1], k: [c.difficultyConfig.tiered, c.difficultyConfig.preferReview], lo: c.locale, ti: c.tiering?.confirmedAt, te: [EC.S.teacher.type, EC.S.teacher.experience] }));

/* 建立教案（AI 優先，失敗或不可用時改用規則式範本並清楚標示） */
EC.generatePlan = async (c, d, opts = {}) => {
  const analysis = c.analyses[0] || null;
  let res = null, mode = 'rule', note = '規則式範本生成（非 AI）';
  if (!opts.forceRule && EC.ai.available('plan')) {
    try { res = await EC.ai.planSections(c, d, analysis, opts.instruction); mode = 'ai'; note = 'Claude AI 生成'; }
    catch (e) { note = `Claude AI 生成失敗（${e.message || e.code || '未知原因'}），改用規則式範本`; res = null; }
  }
  const rule = EC.generatePlanRule(c, d, analysis, opts.variant || 0);
  if (!res) res = rule;
  else { // AI 結果：補齊缺漏段落；難度與時間分配一律由程式決定
    EC.SECTION_KEYS.forEach(k => { if (!res.sections[k] || typeof res.sections[k] !== 'string') res.sections[k] = rule.sections[k]; });
    EC.PROGRAM_SECTIONS.forEach(k => { res.sections[k] = rule.sections[k]; });
    const F = EC.contextFlags(c);
    if ((F.offline || F.unstable) && !/離線/.test(res.sections.notes)) res.sections.notes += F.offline ? '\n• 無網路（程式檢查附註）：所有素材需事先下載；不安排需要上網的活動，如需上網步驟請改用離線替代方案。' : '\n• 網路不穩定（程式檢查附註）：線上活動請準備離線備案。';
    if (EC.applyLocale) EC.applyLocale(res.sections, c, EC.topicFor(c, d.lessonNo || EC.nextLessonNo(c)), opts.variant || 0);
    if (EC.applyTiering) EC.applyTiering(res.sections, c, d.to);
    if (!Array.isArray(res.timeline) || !res.timeline.length) res.timeline = rule.timeline;
    else res.timeline = res.timeline.map((t, i) => ({ key: t.key || rule.timeline[i]?.key || 'seg' + i, label: String(t.label || t.segment || `段落 ${i + 1}`), minutes: Number(t.minutes) || 1, activity: String(t.activity || ''), color: rule.timeline[i]?.color || EC.PAL[i % 6] }));
  }
  const dur = Number(c.environment.duration) || 50; const notes = [note];
  if (EC.sumMinutes(res.timeline) !== dur) { res.timeline = EC.fixTimeline(res.timeline, dur); notes.push('時間總和已由程式校正為課程時間。'); }
  res.sections.timeAlloc = res.timeline.map(s => `${s.label}｜${s.minutes} 分鐘｜${s.activity}`).join('\n') + `\n合計：${EC.sumMinutes(res.timeline)} 分鐘（課程時間 ${dur} 分鐘）`;
  const no = d.lessonNo || EC.nextLessonNo(c);
  const plan = ent('plan', { lessonNo: no, date: EC.isoDay(), title: `第 ${no} 堂｜${EC.topicFor(c, no)}`, level: d.to, decisionId: d.id, analysisId: analysis?.id || null, mode, status: 'draft',
    inputHash: EC.planInputHash(c, d), sections: res.sections, timeline: res.timeline, versions: [], reviewComment: '', approvedAt: null, rejectedAt: null, isDemo: !!opts.isDemo });
  plan.versions.push({ v: 1, at: nowISO(), sections: EC.clone(res.sections), timeline: EC.clone(res.timeline), note: notes.join(' '), mode });
  plan.checks = EC.checkPlan(plan, c);
  if (plan.checks.some(x => x.fix === 'offline')) { // 自動補上離線替代方案
    plan.sections.notes += '\n• 離線替代方案：所有需上網的步驟改用預先下載的範例檔、截圖或紙本講義；網路恢復時再補做線上部分。';
    plan.versions[0].sections = EC.clone(plan.sections); plan.versions[0].note += ' 已自動補上離線替代方案。'; plan.checks = EC.checkPlan(plan, c);
  }
  c.plans.unshift(plan); if (c.plans.length > 30) c.plans.length = 30;
  if (!c.lessons.find(l => l.no === no)) c.lessons.push(ent('les', { no, date: EC.isoDay(), topic: EC.topicFor(c, no), level: d.to, status: 'planned', planId: plan.id, notes: '' }));
  else { const l = c.lessons.find(x => x.no === no); if (l.status !== 'done') { l.planId = plan.id; l.level = d.to; } }
  EC.audit('生成教案', `${plan.title}（${mode === 'ai' ? 'AI' : '規則式'}）`, c.id); EC.markDirty(c.id);
  return plan;
};

EC.savePlanVersion = (c, plan, sections, timeline, note, mode) => {
  plan.sections = sections; plan.timeline = timeline; plan.updatedAt = nowISO();
  plan.versions.push({ v: (plan.versions[plan.versions.length - 1]?.v || 0) + 1, at: nowISO(), sections: EC.clone(sections), timeline: EC.clone(timeline), note, mode: mode || 'edit' });
  if (plan.versions.length > 15) plan.versions.splice(1, plan.versions.length - 15);
  if (plan.status !== 'draft') { plan.status = 'draft'; plan.approvedAt = null; }
  plan.checks = EC.checkPlan(plan, c); EC.audit('更新教案', `${plan.title}：${note}`, c.id); EC.markDirty(c.id);
};

/* 匯出 */
EC.planToMarkdown = (p, c) => `# ${c.course.name || '課程'}｜${p.title}\n\n> 班級：${c.name}｜難度：${EC.lvLabel(p.level)}｜狀態：${EC.PLAN_STATUS[p.status]}｜產生方式：${p.mode === 'ai' ? 'Claude AI 生成（已經程式校正）' : '規則式範本'}${p.isDemo ? '｜示範資料' : ''}\n\n` +
  EC.SECTIONS.map(([k, t], i) => `## ${i + 1}. ${t}\n\n${p.sections[k] || '—'}\n`).join('\n') + `\n---\n版本 v${p.versions[p.versions.length - 1]?.v}｜匯出時間 ${EC.fmtDT(nowISO())}｜AI 智學羅盤\n`;
EC.planToHTML = (p, c) => `<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>${esc(p.title)}</title><style>body{font:15px/1.7 "Noto Sans TC","Microsoft JhengHei",sans-serif;color:#142D40;max-width:820px;margin:32px auto;padding:0 20px}h1{font-size:24px;border-bottom:3px solid #C6A26A;padding-bottom:8px}h2{font-size:17px;margin-top:22px;color:#29465B}.meta{background:#EDF2F6;padding:10px 14px;border-radius:8px}pre{white-space:pre-wrap;font:inherit;margin:0}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd;padding:6px 8px;text-align:left}@media print{body{margin:0}}</style></head><body>
<h1>${esc(c.course.name || '課程')}｜${esc(p.title)}</h1><p class="meta">班級：${esc(c.name)}｜難度：${esc(EC.lvLabel(p.level))}｜狀態：${esc(EC.PLAN_STATUS[p.status])}｜${p.mode === 'ai' ? 'Claude AI 生成（已經程式校正）' : '規則式範本'}${p.isDemo ? '｜示範資料' : ''}</p>
<h2>時間分配</h2><table><tr><th>段落</th><th>分鐘</th><th>活動</th></tr>${p.timeline.map(t => `<tr><td>${esc(t.label)}</td><td>${esc(t.minutes)}</td><td>${esc(t.activity)}</td></tr>`).join('')}<tr><th>合計</th><th>${EC.sumMinutes(p.timeline)}</th><th></th></tr></table>
${EC.SECTIONS.map(([k, t], i) => `<h2>${i + 1}. ${esc(t)}</h2><pre>${esc(p.sections[k] || '—')}</pre>`).join('')}
<hr><p style="font-size:12px;color:#666">AI 智學羅盤｜匯出 ${esc(EC.fmtDT(nowISO()))}｜請以瀏覽器「列印」另存 PDF</p></body></html>`;
EC.PLAN_STATUS = { draft: '草稿（待審核）', approved: '已核准（正式教案）', rejected: '已退回' };

/* 教學報告 TeachingReport */
EC.buildReport = (c) => {
  const f = EC.latestFeedback(c), d = EC.latestDecision(c), a = c.analyses[0], p = c.plans[0];
  const md = `# 教學報告｜${c.name}\n\n產生時間：${EC.fmtDT(nowISO())}${c.isDemo ? '（示範資料）' : ''}\n\n## 課程進度\n已完成 ${c.lessons.filter(l => l.status === 'done').length} / ${c.course.totalLessons} 堂；目前難度 ${EC.lvLabel(c.currentLevel)}。\n\n` +
    `## 最近一堂學習狀況\n${f ? `第 ${f.lessonNo} 堂：理解 ${EC.pct(f.comprehension)}、測驗 ${EC.pct(f.quiz)}、知識應用 ${EC.pct(f.application)}、實作 ${EC.pct(f.practice)}、獨立完成 ${EC.pct(f.independent)}、太困難 ${EC.pct(f.hardRatio)}、有效回覆 ${EC.pct(f.validRate)}` : '尚無資料'}\n\n` +
    `## 難度建議\n${d ? `${EC.ACTION_TXT[d.action]}：Lv.${d.from} → Lv.${d.to}（規則 ${d.rule.slice(1)}）\n${d.reasons.map(r => '- ' + r).join('\n')}` : '尚未判斷'}\n\n` +
    `## 分析摘要（${a ? (a.mode === 'ai' ? 'Claude AI' : '規則式') : '—'}）\n${a ? a.summary : '尚未分析'}\n${a?.strategies?.length ? '\n建議策略：\n' + a.strategies.map(s => '- ' + s).join('\n') : ''}\n\n` +
    `## 備課狀態\n${p ? `${p.title}｜${EC.PLAN_STATUS[p.status]}` : '尚未生成教案'}\n\n> 相關性不等於因果；所有建議需由教師判斷。\n`;
  const r = ent('rpt', { title: `教學報告 ${EC.fmtDate(nowISO())}`, content: md, isDemo: c.isDemo });
  c.reports.unshift(r); if (c.reports.length > 20) c.reports.length = 20; EC.audit('產生教學報告', r.title, c.id); EC.markDirty(c.id);
  return r;
};

/* ---------- 簡報、學習單、Word／PowerPoint 匯出（使用網站內附的 MIT 授權套件，不連外） ---------- */
const VENDOR = { pptx: ['vendor/pptxgen.bundle.js', 'PptxGenJS'], docx: ['vendor/docx.iife.js', 'docx'], zip: ['vendor/jszip.min.js', 'JSZip'] };
const vload = {};
EC.loadVendor = (k) => vload[k] || (vload[k] = new Promise((res, rej) => {
  const [src, g] = VENDOR[k]; if (window[g]) return res(window[g]);
  const s = document.createElement('script'); s.src = src; s.onload = () => window[g] ? res(window[g]) : rej(new Error('套件載入後找不到 ' + g)); s.onerror = () => { vload[k] = null; rej(new Error('匯出套件載入失敗')); }; document.head.appendChild(s);
}));
const items = t => String(t || '').split('\n').map(x => x.replace(/^\s*(?:•|\d+[.、)]|-)\s*/, '').trim()).filter(Boolean);
EC.planSlides = (p, c) => [
  { kind: 'cover', title: p.title, sub: `${c.course.name || '課程'}｜${c.name}｜${EC.lvLabel(p.level)}`, bullets: [] },
  { title: '今日教學目標', bullets: items(p.sections.goals) }, { title: '課程流程', bullets: p.timeline.map(t => `${t.label}（${t.minutes} 分鐘）：${t.activity}`) },
  { title: '概念講解', bullets: items(p.sections.lecture) }, { title: '示範案例', bullets: items(p.sections.demo) }, { title: '課堂互動活動', bullets: items(p.sections.interact) },
  { title: '基礎練習', bullets: items(p.sections.exBasic) }, { title: '一般練習', bullets: items(p.sections.exGeneral) }, { title: '進階挑戰', bullets: items(p.sections.exAdvanced) },
  { title: '隨堂檢核', bullets: items(p.sections.assessment) }, { title: '課後作業', bullets: items(p.sections.homework) }, { title: '課後回饋問卷', bullets: items(p.sections.survey) },
].map(s => ({ ...s, bullets: s.bullets.slice(0, 8) }));
EC.exportPPTX = async (p, c) => {
  const P = await EC.loadVendor('pptx'), x = new P(), F = 'Microsoft JhengHei'; x.layout = 'LAYOUT_WIDE'; x.title = p.title; x.company = 'AI 智學羅盤';
  EC.planSlides(p, c).forEach((s, i) => { const sl = x.addSlide();
    if (s.kind === 'cover') { sl.background = { color: '142D40' }; sl.addShape(x.ShapeType.rect, { x: 0.7, y: 2.05, w: 1.2, h: 0.08, fill: { color: 'C6A26A' }, line: { color: 'C6A26A' } }); sl.addText(s.title, { x: 0.7, y: 2.3, w: 12, h: 1.2, fontSize: 38, bold: true, color: 'FFFFFF', fontFace: F }); sl.addText(s.sub, { x: 0.7, y: 3.6, w: 12, h: 0.6, fontSize: 20, color: 'C6A26A', fontFace: F }); sl.addText('AI 智學羅盤｜讓每一次教學回饋，都成為下一堂課的方向。', { x: 0.7, y: 6.6, w: 11, h: 0.4, fontSize: 12, color: 'B9C6D1', fontFace: F }); return; }
    sl.background = { color: 'FAF9F6' }; sl.addShape(x.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.12, fill: { color: 'C6A26A' }, line: { color: 'C6A26A' } });
    sl.addText(s.title, { x: 0.6, y: 0.35, w: 12, h: 0.8, fontSize: 30, bold: true, color: '142D40', fontFace: F });
    sl.addText(s.bullets.length ? s.bullets.map(b => ({ text: b, options: { bullet: true, breakLine: true } })) : '（本段無內容）', { x: 0.7, y: 1.35, w: 11.9, h: 5.6, fontSize: 18, color: '29465B', valign: 'top', fontFace: F, paraSpaceAfter: 8 });
    sl.addText(String(i + 1), { x: 12.4, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: '8A99A6' }); });
  return x.write({ outputType: 'blob' });
};
EC.slidesHTML = (p, c) => `<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>${esc(p.title)}｜簡報</title><style>body{margin:0;background:#ddd;font-family:"Microsoft JhengHei",sans-serif}section{width:960px;height:540px;margin:20px auto;background:#FAF9F6;box-sizing:border-box;padding:40px 56px;border-top:8px solid #C6A26A;page-break-after:always}section.cover{background:#142D40;color:#fff}h1{font-size:40px;margin:150px 0 10px}h2{font-size:30px;color:#142D40;margin:0 0 20px}li{font-size:20px;margin:8px 0;color:#29465B}.sub{color:#C6A26A;font-size:20px}@media print{body{background:#fff}section{margin:0}}</style></head><body>${EC.planSlides(p, c).map(s => s.kind === 'cover' ? `<section class="cover"><h1>${esc(s.title)}</h1><p class="sub">${esc(s.sub)}</p></section>` : `<section><h2>${esc(s.title)}</h2><ul>${s.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul></section>`).join('')}</body></html>`;
EC.worksheetParts = (p, c, withKey) => [
  { h: `學習單｜${p.title}` }, { p: `${c.course.name || ''}　${c.name}　難度 ${EC.lvLabel(p.level)}` }, { p: '班級：________　座號：____　日期：________（本學習單不需填寫姓名以外的個人資料）' },
  { h2: '一、基礎練習' }, ...items(p.sections.exBasic).map(t => ({ p: t, gap: 1 })), { h2: '二、一般練習' }, ...items(p.sections.exGeneral).map(t => ({ p: t, gap: 1 })),
  { h2: '三、進階挑戰（選做）' }, ...items(p.sections.exAdvanced).map(t => ({ p: t, gap: 1 })), { h2: '四、隨堂檢核' }, ...items(p.sections.assessment).map(t => ({ p: t, gap: 1 })),
  ...(withKey ? [{ h2: '參考答案與評分重點（教師版）' }, ...items(p.sections.answers).map(t => ({ p: t }))] : []) ];
EC.homeworkParts = (p, c) => [{ h: `課後作業｜${p.title}` }, { p: `${c.name}　難度 ${EC.lvLabel(p.level)}` }, ...items(p.sections.homework).map(t => ({ p: t, gap: 1 }))];
EC.planParts = (p, c) => [{ h: `${c.course.name || '課程'}｜${p.title}` }, { p: `班級：${c.name}｜難度：${EC.lvLabel(p.level)}｜狀態：${EC.PLAN_STATUS[p.status]}｜${p.mode === 'ai' ? 'Claude AI 生成（已經程式校正）' : '規則式範本'}` },
  { h2: '時間分配' }, { table: [['段落', '分鐘', '活動'], ...p.timeline.map(t => [t.label, String(t.minutes), t.activity || '']), ['合計', String(EC.sumMinutes(p.timeline)), '']] },
  ...EC.SECTIONS.flatMap(([k, t], i) => [{ h2: `${i + 1}. ${t}` }, ...String(p.sections[k] || '—').split('\n').map(x => ({ p: x }))])];
EC.partsHTML = (title, parts) => `<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:15px/1.8 "Microsoft JhengHei","Noto Sans TC",sans-serif;color:#142D40;max-width:820px;margin:32px auto;padding:0 20px}h1{font-size:24px;border-bottom:3px solid #C6A26A;padding-bottom:8px}h2{font-size:17px;margin-top:22px;color:#29465B}p.gap{margin-bottom:46px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccd;padding:6px 8px;text-align:left}@media print{body{margin:0}}</style></head><body>${parts.map(x => x.h ? `<h1>${esc(x.h)}</h1>` : x.h2 ? `<h2>${esc(x.h2)}</h2>` : x.h3 ? `<h3>${esc(x.h3)}</h3>` : x.table ? `<table>${x.table.map((r, i) => `<tr>${r.map(cell => i ? `<td>${esc(cell)}</td>` : `<th>${esc(cell)}</th>`).join('')}</tr>`).join('')}</table>` : `<p class="${x.gap ? 'gap' : ''}">${esc(x.p)}</p>`).join('')}<hr><p style="font-size:12px;color:#666">AI 智學羅盤｜${esc(EC.fmtDT(nowISO()))}</p></body></html>`;
EC.partsDOCX = async (parts) => {
  const D = await EC.loadVendor('docx'), { Document, Packer, Paragraph, HeadingLevel, Table, TableRow, TableCell, WidthType } = D;
  const ch = parts.map(x => x.h ? new Paragraph({ text: x.h, heading: HeadingLevel.HEADING_1 }) : x.h2 ? new Paragraph({ text: x.h2, heading: HeadingLevel.HEADING_2, spacing: { before: 240 } }) : x.h3 ? new Paragraph({ text: x.h3, heading: HeadingLevel.HEADING_3, spacing: { before: 160 } })
    : x.table ? new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: x.table.map(r => new TableRow({ children: r.map(cell => new TableCell({ children: [new Paragraph(String(cell))] })) })) })
    : new Paragraph({ text: x.p, spacing: { after: x.gap ? 720 : 80 } }));
  const doc = new Document({ creator: 'AI 智學羅盤', styles: { default: { document: { run: { font: 'Microsoft JhengHei', size: 24 } } } }, sections: [{ children: ch }] });
  return Packer.toBlob(doc);
};
}
