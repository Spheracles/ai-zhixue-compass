/* AI 智學羅盤 — 虛構示範資料（全部標記 isDemo，可一鍵移除） */
{
const EC = window.EC, { ent, uid, isoDay } = EC;
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
const U = (arr) => arr.map(([name, lessons, focus, activities, assessment, resources]) => ({ id: uid('unit'), name, lessons, focus: focus || '', activities: activities || '', assessment: assessment || '', resources: resources || '' }));
const EXTRA = {
  'DEMO-A': { tags: ['成人', 'AI 素養'], domain: '資訊科技／AI', next: [2, '19:00–20:00'], description: '帶領成人初學者認識生成式 AI，練習提示詞撰寫、圖片與文件生成，並建立查證與隱私意識。',
    units: U([['認識 AI 與介面', 2, '生成式 AI 是什麼、介面操作', '實機操作', '操作檢核'], ['提示詞技巧', 2, '角色、任務、格式三要素', '提示詞改寫練習', '提示詞作品'], ['生成式應用', 3, '圖片、文件與摘要', '個人情境實作', '作品分享'], ['安全與倫理', 1, '查證、著作權、隱私', '案例討論', '情境判斷題'], ['成果整合', 2, '個人工作流程', '專題實作', '成果發表']]) },
  'DEMO-B': { tags: ['高中', '臺灣史'], domain: '社會／歷史', next: [3, '10:10–11:00'], description: '以史料閱讀與比較為主軸，理解臺灣各時期的政治、經濟與社會變遷。',
    units: U([['史前到大航海', 2, '史前文化與東亞海域', '史料閱讀', '隨堂測驗'], ['荷西與鄭氏', 2, '殖民與政權更替', '比較表', '隨堂測驗'], ['清領時期', 2, '移墾社會與開港', '因果分析', '知識應用題'], ['日治時期', 2, '殖民統治與社會文化', '史料判讀', '知識應用題'], ['戰後至今', 2, '戰後體制與民主化', '小組報告', '段考']]) },
  'DEMO-C': { tags: ['樂齡', '數位生活'], domain: '數位生活', next: [5, '09:30–11:00'], description: '陪伴長者用手機完成通訊、導航、掛號與防詐等日常任務。', restrictions: ['部分學生無個人裝置（共用設備）'], deviceCount: 20,
    units: U([['手機基礎', 2, '手勢、拍照、相簿', '跟做練習', '操作檢核'], ['通訊軟體', 2, 'LINE 文字與視訊', '兩兩互練', '操作檢核'], ['安全上網', 1, '詐騙辨識', '案例討論', '情境判斷'], ['生活應用', 3, '掛號、導航、行動支付', '情境任務', '任務完成度'], ['雲端與分享', 2, '雲端備份與成果分享', '成果分享', '口頭分享']]) },
  'DEMO-D': { tags: ['國中八年級', '數學', '二次函數'], domain: '數學', next: [1, '10:20–11:10'], description: '探討二次函數的圖形、開口方向與對稱軸，並能應用於生活情境問題。', restrictions: ['不得使用外部網路（校園限制）', '部分學生無個人裝置（共用設備）'], deviceCount: 28,
    units: U([['二次函數基本概念', 3, '定義、函數值、y=ax² 圖形', '例題講解、概念檢核', '課堂練習（5 題）', '講義、離線題庫'], ['圖形的開口與對稱軸', 3, '開口方向、對稱軸的判別與應用', '例題講解、概念檢核、練習實作', '課堂練習（5 題）＋小測驗（10 題）', '講義、離線影片、練習單'], ['頂點與標準式', 3, '配方法、頂點與最大最小值', '分組推導', '小測驗', '講義'], ['應用與解題', 3, '拋物運動、面積最佳化', '情境建模', '單元測驗', '學習單']]) },
};
const SPECS = [
  { name: '示範班級 A：AI 工具入門工作坊', code: 'DEMO-A',
    teaching: { format: '工作坊', style: '實例導向', goals: '讓成人初學者能安全、有效地使用生成式 AI 處理日常工作。', assessment: ['實作作品', '課後問卷'], pacing: '依學習成效彈性調整' },
    environment: { mode: '實體', equipment: ['投影機', '教師電腦', '學生電腦／平板'], network: '穩定網路', duration: 60, frequency: '每週 2 次', materialSource: '自編教材', constraints: '', aiLimits: '學生可自由使用', special: '' },
    group: { code: 'DEMO-A', size: 30, ageGroup: '成人', baseline: '零基礎', abilityDist: '常態分布', digital: '基本操作', motivation: '高', interaction: '普通', preferences: ['動手實作', '個人練習'], needs: '' },
    course: { name: 'AI 工具入門工作坊', nature: '實作課程', totalLessons: 10, plannedPace: '每堂一單元', initialLevel: 3, acceptanceThreshold: 70, objectives: '能寫出結構完整的提示詞並查證 AI 回答。', acceptance: '能獨立完成一份含角色、任務、格式三要素的提示詞。',
      syllabus: ['AI 是什麼與生活應用', '認識對話式 AI 介面', '提示詞基本結構｜能寫出含角色、任務、格式的提示詞', '角色與情境設定', '用 AI 生成圖片', '用 AI 整理文件｜能用 AI 摘要與改寫文件並檢查正確性', '查證 AI 回答', 'AI 倫理與隱私', '個人工作流程設計', '成果發表'] },
    level: 3, levels: [3, 3, 3, 3, 3],
    fb: { comprehension: [80, 78, 75, 73, 72], practice: [80, 76, 70, 66, 62], independent: [72, 68, 64, 61, 55], hardRatio: [20, 25, 28, 32, 35], validRate: [92, 88, 90, 91, 90], participation: [85, 88, 90, 86, 88] },
    errors: ['不熟悉介面位置', '帳號登入操作', '提示詞缺少具體目標、未指定輸出格式', '提示詞缺少具體目標、角色設定過於籠統', '提示詞結構不完整、不會依結果修改提示詞'],
    obs: ['學員好奇心高。', '登入流程花了較多時間。', '多數人會照抄範例。', '學員開始嘗試自己的情境。', '約三分之一學員無法獨立完成操作，但對 AI 生成圖片活動反應熱烈。'],
    hardest: [[], [], ['提示詞結構'], ['角色設定'], ['提示詞結構', '修改提示詞']], prep: [[120, 45], [110, 40], [130, 35]] },
  { name: '示範班級 B：高中歷史課程', code: 'DEMO-B',
    teaching: { format: '講述為主', style: '啟發提問', goals: '培養學生運用史料進行推論與比較的能力。', assessment: ['隨堂測驗', '口頭問答'], pacing: '依課綱固定進度' },
    environment: { mode: '實體', equipment: ['投影機', '電子白板', '教師電腦'], network: '穩定網路', duration: 50, frequency: '每週 2 次', materialSource: '教科書', constraints: '學生上課不使用個人裝置。', aiLimits: '僅教師示範使用', special: '' },
    group: { code: 'DEMO-B', size: 35, ageGroup: '高中職', baseline: '中等', abilityDist: '常態分布', digital: '熟悉', motivation: '中', interaction: '安靜被動', preferences: ['小組討論', '影音素材'], needs: '' },
    course: { name: '高中歷史：臺灣史', nature: '理論課程', totalLessons: 10, plannedPace: '每堂一單元', initialLevel: 3, acceptanceThreshold: 75, objectives: '能比較不同時期的政治與社會變遷，並以史料支持論點。', acceptance: '知識應用評量達 75% 以上。',
      syllabus: ['臺灣史前文化', '大航海時代的臺灣', '荷西時期', '鄭氏時期', '清領前期', '清領後期與開港通商｜能說明開港對臺灣經濟與社會的影響', '日治時期政治', '日治時期社會文化', '戰後臺灣', '民主化歷程'] },
    level: 3, levels: [3, 3, 3, 3, 3],
    fb: { comprehension: [80, 82, 84, 86, 88], application: [78, 80, 83, 85, 86], hardRatio: [18, 15, 12, 11, 10], validRate: [93, 95, 94, 96, 95], participation: [70, 72, 75, 78, 80] },
    errors: ['年代順序混淆', '史料與詮釋分不清', '史料與詮釋分不清', '因果關係只寫一層', ''],
    obs: ['學生較少主動發言。', '史料判讀需要更多示範。', '小組討論後發言增加。', '多數學生能完成比較表。', '學生能主動提出延伸問題，可增加綜合比較題。'],
    hardest: [['年代'], ['史料判讀'], [], ['因果分析'], []], prep: [[90, 35], [80, 30], [95, 30]] },
  { name: '示範班級 C：高齡數位生活課程', code: 'DEMO-C',
    teaching: { format: '講述＋實作', style: '循序漸進', goals: '讓長者能安全使用手機完成生活中的數位任務。', assessment: ['實作作品', '口頭問答'], pacing: '單元精熟後再前進' },
    environment: { mode: '實體', equipment: ['投影機', '學生電腦／平板', '音響麥克風'], network: '網路不穩定', duration: 90, frequency: '每週 1 次', materialSource: '自編教材', constraints: '平板共 20 台，需事先充電。', aiLimits: '僅教師示範使用', special: '部分學員有老花與聽力退化。' },
    group: { code: 'DEMO-C', size: 20, ageGroup: '高齡（65 歲以上）', baseline: '初階', abilityDist: '兩極化', digital: '不熟悉', motivation: '高', interaction: '需要引導', preferences: ['動手實作', '聆聽講解'], needs: '字體需放大，步驟需重複說明。' },
    course: { name: '高齡數位生活', nature: '實作課程', totalLessons: 10, plannedPace: '彈性', initialLevel: 3, acceptanceThreshold: 70, objectives: '能獨立完成通訊、導航與防詐等日常數位任務。', acceptance: '七成學員可在無協助下完成當堂任務。',
      syllabus: ['認識智慧型手機', '拍照與相簿管理', 'LINE 文字與貼圖', 'LINE 視訊通話', '網路安全與詐騙辨識', '線上掛號｜能用手機完成醫院線上掛號並截圖保存', '使用地圖導航', '行動支付入門', '雲端相簿備份', '成果分享'] },
    level: 2, levels: [3, 2, 2, 2, 2],
    fb: { comprehension: [58, 66, 75, 76, 78], practice: [60, 68, 72, 75, 78], independent: [52, 61, 66, 68, 70], hardRatio: [42, 30, 25, 22, 20], validRate: [80, 85, 82, 86, 85], participation: [75, 80, 84, 85, 86] },
    errors: ['手勢操作不熟、找不到設定', '相簿與相機混淆', '貼圖誤傳', '視訊時找不到切換鏡頭', '誤點可疑連結'],
    obs: ['第一堂節奏過快。', '降低難度後明顯跟得上。', '學員互相幫忙。', '視訊練習時網路斷線兩次。', '學員對防詐案例很有興趣。'],
    hardest: [['設定'], ['相簿'], [], ['切換鏡頭'], ['辨識假網址']], prep: [[150, 50], [140, 45], [160, 50]] },
  { name: '示範班級 D：803 班（國中八年級）數學', code: 'DEMO-D',
    teaching: { format: '講述＋實作', style: '啟發提問', goals: '理解二次函數的圖形與性質，並能應用於生活情境的問題解決。', assessment: ['隨堂測驗', '課後問卷', '實作作品'], pacing: '依學習成效彈性調整' },
    environment: { mode: '實體', equipment: ['投影機', '教師電腦', '學生電腦／平板'], network: '無網路', duration: 45, frequency: '每週 3 次以上', materialSource: '自編教材', constraints: '平板 28 台需共用，課前確認教材已下載至本機。', aiLimits: '僅教師示範使用', special: '' },
    group: { code: '803', size: 28, ageGroup: '國中', baseline: '中等', abilityDist: '常態分布', digital: '熟悉', motivation: '中', interaction: '普通', preferences: ['小組討論', '個人練習'], needs: '' },
    course: { name: '二次函數的圖形與性質', nature: '理論＋實作', totalLessons: 12, plannedPace: '每堂一單元', initialLevel: 3, acceptanceThreshold: 75, objectives: '理解二次函數圖形的開口、頂點與對稱軸，並能用二次函數模型解決簡單應用問題。', acceptance: '能正確指出二次函數的開口方向（≥ 90% 正確率），並由標準式求出頂點與對稱軸（≥ 80%）。',
      syllabus: ['二次函數的定義｜能辨識二次函數', '函數值與表格', 'y = ax² 的圖形', '開口方向與 a 的關係｜能由 a 判斷開口方向', '對稱軸｜能找出對稱軸並說明意義', '圖形的平移｜能說明平移後的函數式', '頂點式 y = a(x − h)² + k｜能由頂點式求頂點', '配方法化為標準式', '頂點與最大最小值', '應用：拋物運動', '應用：面積最佳化', '單元總結與練習'] },
    level: 3, levels: [3, 3, 3, 3, 3],
    fb: { comprehension: [73, 76, 78, 80, 82], quiz: [70, 72, 74, 76, 79], practice: [80, 85, 88, 90, 93], independent: [62, 66, 70, 73, 76], hardRatio: [20, 17, 15, 13, 11], validRate: [93, 96, 93, 96, 96], participation: [80, 82, 84, 85, 86] },
    errors: ['函數與方程式混淆', '代入符號錯誤', '圖形描點不準確', '函數開口方向判斷錯誤、頂點座標計算錯誤', '頂點座標計算錯誤、代入符號錯誤'],
    obs: ['多數學生能辨識二次函數。', '表格計算速度提升。', '描點作圖需要更多時間。', '對 a 的正負與開口方向容易混淆。', '多數學生能理解開口方向與對稱軸，但頂點座標的計算仍不夠熟練。'],
    hardest: [['函數定義'], [], ['描點'], ['開口方向'], ['頂點座標', '配方法']], prep: [[120, 50], [110, 46], [125, 44]], bands: { b0: 1, b1: 2, b2: 5, b3: 13, b4: 6 } },
];

EC.templateFromSpec = (code) => { const sp = SPECS.find(x => x.code === code), ex = EXTRA[code] || {}; if (!sp) return null;
  return { name: sp.course.name, teaching: EC.clone(sp.teaching), environment: { ...EC.clone(sp.environment), restrictions: ex.restrictions || [], deviceCount: ex.deviceCount || null }, group: { ...EC.clone(sp.group), code: '' },
    course: { ...EC.clone(sp.course), syllabus: EC.parseSyllabus(sp.course.syllabus.join('\n')), domain: ex.domain || '', description: ex.description || '', units: EC.clone(ex.units || []).map(u => ({ ...u, id: uid('unit') })) }, tags: ex.tags || [], level: sp.course.initialLevel }; };
EC.builtinTemplates = () => SPECS.map(sp => ({ code: sp.code, name: sp.course.name, desc: `${sp.group.ageGroup}｜${sp.environment.mode}｜每堂 ${sp.environment.duration} 分鐘｜${sp.course.totalLessons} 堂` }));
EC.buildDemo = () => {
  const out = [];
  SPECS.forEach((sp, si) => {
    const c = EC.newClass({ name: sp.name, code: sp.code, isDemo: true, teaching: sp.teaching, environment: sp.environment, group: sp.group,
      course: { ...sp.course, syllabus: EC.parseSyllabus(sp.course.syllabus.join('\n')) }, currentLevel: sp.level });
    c.workflows = [EC.defaultWorkflow(EC.S.settings.automation)];
    const ex = EXTRA[sp.code] || {}; c.tags = ex.tags || []; c.course.domain = ex.domain || ''; c.course.description = ex.description || ''; c.course.units = ex.units || []; c.course.version = 'v1.0';
    if (ex.restrictions) c.environment.restrictions = ex.restrictions; if (ex.deviceCount) c.environment.deviceCount = ex.deviceCount;
    if (ex.next) { const d = daysAgo(-ex.next[0]); c.nextLessonAt = `${isoDay(d)} ${ex.next[1]}`; }
    for (let i = 0; i < 5; i++) {
      const date = isoDay(daysAgo((5 - i) * 7 - si));
      const f = ent('fb', { lessonNo: i + 1, date, source: i % 2 ? 'survey' : 'manual', compSource: 'self', isDemo: true,
        comprehension: sp.fb.comprehension?.[i] ?? null, quiz: sp.fb.quiz?.[i] ?? null, application: sp.fb.application?.[i] ?? null, practice: sp.fb.practice?.[i] ?? null,
        independent: sp.fb.independent?.[i] ?? null, participation: sp.fb.participation?.[i] ?? null, validRate: sp.fb.validRate[i], hardRatio: sp.fb.hardRatio[i], easyRatio: null,
        progress: si === 0 && i >= 3 ? '落後' : '符合', scoreBands: i === 4 && sp.bands ? sp.bands : null, questions: '普通', commonErrors: sp.errors[i], observations: sp.obs[i], hardest: sp.hardest[i], positives: i === 4 && si === 0 ? '對 AI 生成圖片的活動反應熱烈' : '' });
      c.feedback.push(f);
      c.lessons.push(ent('les', { no: i + 1, date, topic: c.course.syllabus[i].topic, level: sp.levels[i], status: 'done', feedbackId: f.id, planId: null, notes: '', isDemo: true }));
      if (sp.levels[i + 1] !== undefined && sp.levels[i + 1] !== sp.levels[i]) {
        const d = EC.decide(EC.metricInputs(c, f), c.difficultyConfig, sp.levels[i]);
        c.decisions.unshift(ent('dec', { ...d, feedbackId: f.id, lessonNo: i + 2, confirmed: true, applied: true, teacherOverride: null, isDemo: true, createdAt: new Date(daysAgo((5 - i) * 7 - si - 1)).toISOString() }));
      }
    }
    // 第 5 堂的歷史教案（已核准，含 2 個版本）
    const dd = EC.decide(EC.metricInputs(c, c.feedback[3]), c.difficultyConfig, sp.levels[3]);
    const d5 = { ...dd, lessonNo: 5 };
    if (dd.to !== sp.levels[4]) Object.assign(d5, { to: sp.levels[4], action: sp.levels[4] === sp.levels[3] ? 'keep' : sp.levels[4] < sp.levels[3] ? 'lower' : 'raise', reasons: [`（示範資料）教師當時決定採用 Lv.${sp.levels[4]} 進行本單元。`], notes: [] });
    const keepFb = c.feedback.pop(); const r = EC.generatePlanRule(c, d5, null, si); c.feedback.push(keepFb);
    const p = ent('plan', { lessonNo: 5, date: c.lessons[4].date, title: `第 5 堂｜${c.course.syllabus[4].topic}`, level: sp.levels[4], decisionId: null, analysisId: null, mode: 'rule', status: 'approved', inputHash: 'demo' + si,
      sections: r.sections, timeline: r.timeline, versions: [], reviewComment: '示範：教師已審核', approvedAt: new Date(daysAgo((1) * 7 - si + 1)).toISOString(), rejectedAt: null, isDemo: true });
    p.versions.push({ v: 1, at: p.createdAt, sections: EC.clone(r.sections), timeline: EC.clone(r.timeline), note: '規則式範本生成（非 AI）', mode: 'rule' });
    const s2 = EC.clone(r.sections); s2.demo += '\n• 教師補充：加入班上常見情境作為示範。';
    p.sections = s2; p.versions.push({ v: 2, at: p.createdAt, sections: EC.clone(s2), timeline: EC.clone(r.timeline), note: '教師編輯：補充示範案例', mode: 'edit' });
    p.checks = EC.checkPlan(p, c); c.plans.push(p); c.lessons[4].planId = p.id;
    const ar = EC.analyzeRule(c);
    c.analyses.push(ent('ana', { mode: 'rule', summary: ar.summary, findings: ar.findings, strategies: ar.strategies, basedOn: ar.basedOn, range: ar.range, ruleFindings: ar.findings, decisionPreview: ar.decisionPreview, error: null, isDemo: true }));
    sp.prep.forEach(([m, s], k) => EC.S.settings.prepLog.push({ id: uid('prep'), createdAt: new Date().toISOString(), date: isoDay(daysAgo((3 - k) * 7)), classId: c.id, manualMin: m, systemMin: s, isDemo: true }));
    c.locale = [ // 示範：虛構的地域背景（教師填寫範例）
      { type: '都會區', place: '臺北市', langs: ['華語'], langNote: '', context: '學員多為上班族，熟悉捷運通勤、外送平台與辦公文件', examples: '整理部門會議紀錄\n比較兩家外送平台的優惠\n規劃週末親子行程' },
      { type: '城鎮', place: '花蓮縣花蓮市', langs: ['華語', '原住民族語'], langNote: '少數學生家中使用阿美族語，可鼓勵分享家族長輩的口述經驗', context: '學生熟悉在地的觀光產業與社區祭典活動', examples: '社區耆老口述歷史\n在地老街與車站的變遷' },
      { type: '城鎮', place: '宜蘭縣羅東鎮', langs: ['華語', '臺灣台語'], langNote: '部分長輩習慣以台語溝通，專有名詞需要台語輔助說明', context: '在社區活動中心上課，長輩常用 LINE 與家人聯絡，關心健康與旅遊資訊', examples: '用 LINE 傳照片給孫子\n查詢羅東夜市的營業時間\n預約醫院掛號' },
      { type: '離島', place: '澎湖縣馬公市', langs: ['華語', '臺灣台語'], langNote: '', context: '漁業與觀光為主要產業，學生熟悉潮汐、漁港與民宿', examples: '漁船出港時間與潮汐的關係\n民宿房價與旅客人數\n漁獲重量與價格計算' },
    ][si] || c.locale;
    if (si === 0) { // 示範：學生名冊與兩堂個別紀錄（虛構、以座號識別）
      const n = Math.min(Number(c.group.size) || 28, 32), seq = k => ((k * 37 + 11) % 100) / 100;
      for (let k = 1; k <= n; k++) c.students.push({ id: uid('stu'), seat: k, alias: '', group: `第 ${Math.ceil(k / 5)} 組`, needs: k === 6 ? ['需要更多操作時間'] : k === 17 ? ['進度超前'] : [], note: '', active: true, createdAt: c.createdAt, updatedAt: c.createdAt });
      [4, 5].forEach(no => c.students.forEach((st, k) => { const r = seq(k + no * 7), low = st.seat === 6 || st.seat === 13;
        c.studentNotes.push({ id: uid('sn'), sid: st.id, lessonNo: no, date: c.lessons[no - 1].date, att: st.seat === 21 && no === 5 ? 'out' : 'in', und: st.seat === 21 && no === 5 ? null : low ? 2 : r < .2 ? 3 : r < .65 ? 4 : 5,
          done: st.seat === 21 && no === 5 ? '' : low ? (no === 5 ? 'no' : 'help') : r < .35 ? 'help' : 'ind', part: r < .15 ? 'low' : r < .6 ? 'mid' : 'high', feel: low ? 'hard' : r > .85 ? 'easy' : 'ok', hw: '',
          note: low && no === 5 ? '練習步驟卡住，需要個別示範' : '', follow: low && no === 5, followDone: false, custom: {}, isDemo: true, createdAt: c.createdAt, updatedAt: new Date(daysAgo((6 - no) * 7)).toISOString() }); }));
    }
    out.push(c);
  });
  return out;
};
EC.loadDemo = () => {
  if (EC.S.classes.some(c => c.isDemo)) { EC.toast('示範資料已存在'); return false; }
  const cs = EC.buildDemo(); EC.S.classes.push(...cs);
  if (!EC.cls()) EC.S.activeClassId = cs[0].id;
  cs.forEach(c => EC.markDirty(c.id)); EC.audit('載入示範資料', `${cs.length} 個虛構示範班級`); return true;
};
EC.removeDemo = () => {
  const ids = EC.S.classes.filter(c => c.isDemo).map(c => c.id);
  EC.S.classes = EC.S.classes.filter(c => !c.isDemo); EC.S.settings.prepLog = EC.S.settings.prepLog.filter(p => !p.isDemo);
  ids.forEach(id => EC.markRemoved(id));
  if (!EC.cls()) EC.S.activeClassId = EC.S.classes.find(c => !c.archived)?.id || null;
  EC.audit('移除示範資料', `${ids.length} 個示範班級`); EC.markDirty(); return ids.length;
};
}
