/* AI 智學羅盤 — AI 助理「亞納蓋尼西（Αναγέννηση）」暱稱 AnA.：表情動作、使用說明問答、代理執行、自動化排程（網站開啟時執行） */
{
const EC = window.EC, { esc, icon, uid, nowISO, isNum, round, clamp, isoDay } = EC;

/* =========================================================
   一、使用說明知識庫（規則式問答與 AI 工具共用）
   ========================================================= */
EC.HELP_KB = [
  { id: 'start', k: ['開始', '第一次', '入門', '新手', '精靈', '設定精靈', '從哪', '網站怎麼用', '如何使用這個網站'], q: '第一次使用要從哪裡開始？', go: 'wizard',
    a: '建議依序：1) 用「首次使用引導精靈」設定教師、班級、課程與教學環境；2) 在「學習回饋中心」或「學生個別狀況」輸入第一堂課的狀況；3) 到「智慧備課中心」產生下一堂教案草稿並審核。也可以先載入示範資料看看完整流程。' },
  { id: 'class', k: ['班級', '新增班級', '建立班級', '切換班級', '封存', '班級管理'], q: '如何建立或切換班級？', go: 'classes',
    a: '到「班級經營 › 班級管理中心」按「新增班級」，填寫班級名稱、學生人數與年齡層。頁首或各頁上方的「班級」選單可以隨時切換目前班級；不再使用的班級可以封存，資料會保留。' },
  { id: 'student', k: ['學生', '個別', '每位學生', '座號', '名冊', '個人狀況', '追蹤', '個別紀錄', '學生狀況'], q: '如何記錄每位學生的個別狀況？', go: 'students',
    a: '到「評量與回饋 › 學生個別狀況」：先用座號範圍（例如 1-30）建立名冊，再到「逐堂快速紀錄」為每位學生選擇出缺席、理解程度（1–5）、練習完成、參與、難度感受、作業，並可寫個別備註、勾選「需追蹤」。按「儲存並彙整為班級回饋」即可把個別紀錄換算成班級回饋，供難度判斷使用。需要其他欄位可在「欄位設定」新增。' },
  { id: 'fields', k: ['欄位', '自訂欄位', '新增欄位', '沒有欄位'], q: '紀錄沒有我要的欄位怎麼辦？', go: 'students',
    a: '在「學生個別狀況 › 欄位設定」可以新增最多 8 個自訂欄位，類型可選「選項」「文字」或「數字」，例如上台發表、小組角色、閱讀進度。新增後會立即出現在逐堂快速紀錄表格中。' },
  { id: 'feedback', k: ['回饋', '輸入回饋', '學習回饋', '問卷', '匯入', 'csv', 'excel', '理解程度'], q: '如何輸入班級學習回饋？', go: 'feedback',
    a: '「學習回饋中心」提供四種方式：教師手動輸入、匿名課後問卷（逐份輸入紙本回應）、批次匯入 CSV／Excel／JSON、自然語言描述後自動整理。也可以從「學生個別狀況」彙整而來。未填寫的指標會視為未知，不會被當作零分。' },
  { id: 'qr', k: ['qr', 'qrcode', '連結', '線上填', '學生填', 'email', '寄信', '背景', '關閉網站'], q: '學生可以用連結或 QR Code 填問卷嗎？會寄 Email 嗎？', go: 'system',
    a: '這三項目前是「保留功能」，尚未啟用：學生以連結或 QR Code 線上填答、網站關閉時的背景排程、Email 通知。現階段請由老師手動輸入學生狀況；排程會在網站開啟時執行，通知顯示在網站右上角的鈴鐺與 AI 助理的對話框。' },
  { id: 'difficulty', k: ['難度', '等級', 'lv', '規則', '門檻', '降低', '提高', '調整難度'], q: '教學難度是怎麼決定的？', go: 'difficulty',
    a: '難度分 Lv.1–5，由程式依固定規則判斷：R1 資料不足或矛盾時維持並請您確認；R2 理解或表現低於降低門檻時降一級；R3 理解與表現都達提高門檻且覺得太困難的比例不高時升一級；R4 其他情況維持。門檻、計算方式與權重可在「教學難度調節中心」調整，最後由老師決定是否採用。' },
  { id: 'plan', k: ['教案', '備課', '生成', '產生教案', '草稿', '審核', '核准'], q: '如何產生下一堂課的教案？', go: 'planning',
    a: '到「智慧備課中心」按「生成教案」。系統先依回饋判斷難度、依課程時間分配各段落，再由 Claude AI（或規則式範本）撰寫 22 個段落。產生的是草稿，需要您審核、可逐段修改或重新生成，核准後才成為正式教案。' },
  { id: 'export', k: ['匯出', '下載', 'word', 'docx', 'ppt', 'pptx', '簡報', '學習單', '作業單', '列印'], q: '教案可以匯出成 Word 或簡報嗎？', go: 'planning',
    a: '可以。在「智慧備課中心」選擇教案後，可下載教案（Word .docx）、學習單、作業單與簡報（PowerPoint .pptx），也能一次打包成 ZIP。' },
  { id: 'analysis', k: ['分析', '教學分析', '成效', '趨勢', '報告'], q: '如何分析班級的學習狀況？', go: 'analysis',
    a: '「AI 教學分析中心」會整理最近幾堂的理解、表現、錯誤與趨勢，每項發現都附上資料來源與不確定性；「教學成效分析中心」則看長期成果與單元進度。新增回饋後也可依自動化設定自動分析。' },
  { id: 'workflow', k: ['工作流程', '流程', '節點', '觸發'], q: '工作流程是什麼？', go: 'workflow',
    a: '「自動化工作流程中心」把「蒐集回饋 → 驗證 → 分析 → 難度判斷 → 生成教案 → 教師審核 → 儲存」串成流程，可設定在新增回饋、匯入成績或課程完成後自動啟動，並在需要時暫停等待您審核。' },
  { id: 'routine', k: ['排程', '自動', '定時', '每天', '每週', '提醒', '例行', '重複'], q: '可以請助理定時幫我做事嗎？', go: 'assistant',
    a: '可以。在對話框直接說，例如「每週五下午 4 點幫我分析本週回饋並產生週報」或「每天早上 7 點半提醒我要追蹤的學生」，助理會整理成排程請您確認。排程也可在「AI 助理」頁面新增、暫停或立即執行。排程在網站開啟時執行，錯過的會在下次開啟時補執行一次。' },
  { id: 'agent', k: ['代理', '幫我做', '代為', '執行', '可以做什麼', '能做什麼', '功能'], q: 'AI 助理可以幫我做哪些事？', go: 'assistant',
    a: 'AI 助理可以：回答使用方法並帶您到對應頁面；記錄學生個別狀況（例如「3 號今天理解 2 分、需要協助」）；調整難度、課程時間、網路或授課方式並重新生成教案草稿；執行教學分析；建立與管理自動化排程。會修改資料的動作都會先請您確認；刪除資料與對外傳送不會代為執行。' },
  { id: 'ana', k: ['拖曳', '移動', '擋住', '遮住', '位置', '全身', '3d', '模型', '轉身', '對話框', '視窗', '放大', '拉大', '輸入框'], q: 'AnA. 擋住畫面時可以移動嗎？', go: 'assistant',
    a: '可以。用滑鼠或手指按住 AnA. 拖曳到頁面任何位置，放開後位置會被記住；用鍵盤時先按 Tab 選到 AnA.，再用方向鍵移動（加 Shift 一次移動更多），按 Home 回到右下角。點一下 AnA. 會在它旁邊打開對話視窗；對話視窗可按住上方標題列拖曳移動、拖曳邊框或四角改變大小，輸入框上方的橫條往上拉可以放大輸入區，雙擊標題列可讓視窗回到 AnA. 旁邊。「AI 助理與排程」頁面可以切換 3D 模型或 2D 像素圖、更改暱稱。' },
  { id: 'name', k: ['名字', '你是誰', '亞納', 'anagennisi', 'αναγέννηση', '暱稱', '叫什麼'], q: 'AnA. 是誰？', go: 'assistant',
    a: '我是 AI 智學羅盤的 AI 助理「亞納蓋尼西」（希臘文 Αναγέννηση，意思是「重生、復興」），暱稱 AnA.。我可以回答網站的使用方法、代為記錄或調整（需要您確認），也能幫您排定自動化流程。' },
  { id: 'fx', k: ['音樂', 'bgm', '音效', '聲音', '靜音', '太吵', '動畫', '轉場', '開場'], q: '怎麼關掉背景音樂、音效或開站動畫？', go: 'dashboard',
    a: '按右上角的喇叭按鈕，可以分別開關背景音樂與介面音效、調整音量，也能關閉開站動畫或換頁轉場，設定會記在這台裝置上。瀏覽器規定點擊頁面後才會開始播放聲音；系統設定「減少動態效果」時，動畫會自動縮短。' },
  { id: 'courseplan', k: ['課程規劃', '規劃課程', '整門課', '教程', '課程大綱', 'ppt', '簡報', '投影片', '學期課程'], q: '如何規劃整門課並產生 PPT？', go: 'courseplan',
    a: '到「智慧備課 › 課程規劃中心」：填寫課程名稱、對象、總堂數、每堂分鐘、目標、單元（可寫「單元｜堂數」）與地域背景，也可以選參考班級後按「帶入」。按「產生課程規劃」後，會規劃單元、每堂主題與流程、分層任務、在地情境與評量，可逐堂編輯，並下載完整 PowerPoint 簡報（可加入每堂上課用投影片）或 Word 文件，也能把課綱寫入班級。' },
  { id: 'tiers', k: ['分層', '分組', '基礎組', '挑戰組', '程度不同', '差異化', '個別程度'], q: '如何依學生的個別程度分組教學？', go: 'students',
    a: '到「學生個別狀況 › 分層分組」：系統依最近幾堂的理解程度與練習完成情況，建議基礎組、標準組、挑戰組，有「建議關注」提示的學生列入基礎組。您可以逐一調整，按「確認分組並套用到教案」後，產生的教案會在練習題標示各組座號，並為需要關注的學生加入補救步驟。' },
  { id: 'region', k: ['地域', '地區', '在地', '偏鄉', '離島', '原住民', '新住民', '語言', '方言', '海外'], q: '如何讓教案配合不同地區學生的背景？', go: 'classes',
    a: '在「班級管理中心 › 編輯班級」的「地域與學生背景」填寫地區類型、地區名稱、主要語言、語言需求、在地生活情境與在地例子。產生教案與課程規劃時，會用這些在地例子設計舉例與作業，有語言需求時加入語言支持策略。請只填寫您實際了解的情況，系統不會自行推論地區或族群特性。' },
  { id: 'compare', k: ['比較', '跨班', '各班', '哪一班', '不同班'], q: '可以比較不同班級或地區的學習狀況嗎？', go: 'compare',
    a: '可以。「學習分析 › 跨班級比較」會依地區類型列出各班近 3 堂平均理解、趨勢、覺得太難比例、目前難度與最困難的單元，並找出多個班級共同偏難的單元。比較僅供參考，不代表班級或地區的優劣。' },
  { id: 'pptxfolder', k: ['資料夾', 'xml', '_rels', 'docprops', '打不開', '解壓縮', '壓縮檔', '下載的東西', '下載的檔案', '這是什麼'], q: '下載的簡報變成一個資料夾，裡面都是 xml，要做什麼？', go: 'planning',
    a: '那是 PowerPoint 簡報（.pptx）被 iPhone／iPad 當成壓縮檔自動解開後的內部零件，本身不能直接使用，可以刪除。網站已修正這個問題，請重新下載：在「智慧備課中心」按「下載簡報」，取得的 .pptx 檔可以用 Keynote、PowerPoint 或 Google 簡報開啟。想要圖片版，可以按「教學圖卡」下載 PNG 圖片。' },
  { id: 'cards', k: ['圖卡', '字卡', '教學卡', '圖片', 'png', '列印', '印出來'], q: '可以下載教學圖卡嗎？', go: 'planning',
    a: '可以。在「智慧備課中心」選好教案後按「教學圖卡」，會把這堂課做成 8–9 張 1080×1350 的圖片：主題、學習目標、課堂流程、重點整理、基礎／標準／挑戰任務、隨堂檢核與課後作業。可以單張下載、全部打包成 ZIP，或下載列印用網頁（每頁 2 張）。課程規劃中心每一堂也有「教學圖卡」按鈕，還能一次下載整門課的圖卡。' },
  { id: 'content', k: ['課堂內容', '完整內容', '直接上課', '只有方向', '方向', '拆機', '拆解', '步驟', '照片', '圖文', '講義', '第二堂', '下一堂'], q: '可以直接產生上課用的完整內容嗎？', go: 'planning',
    a: '可以。在「智慧備課中心」按「一鍵智慧備課」，第一個分頁「課堂內容（圖文）」就是可以直接上課的教材：完整講解、關鍵詞、一步一步的拆解步驟、常見錯誤、三級練習、隨堂測驗與答案。每一步都能放您自己拍的照片，再按「教學圖卡」「下載簡報」或「學生講義」就會自動排版。上完課到「學習回饋中心」輸入回饋，下一堂再按「一鍵智慧備課」，內容會依回饋自動調整（例如加強複習、步驟拆更細，或加深挑戰）。完整內容需要 AI：在 Claude 中可直接使用；在 GitHub 網站或 App 中，請到「系統設定中心」設定您自己的 Claude、ChatGPT 或 Gemini 金鑰，沒有金鑰時只會產生範本架構。' },
  { id: 'apikey', k: ['api', '金鑰', 'key', '連接ai', '連 ai', '沒有ai', '規則式', '範本', 'chatgpt', 'gemini', 'openai', 'gpt', '換ai', '其他ai'], q: '在 GitHub 網站或 App 上怎麼使用 AI？', go: 'system',
    a: '到「系統設定中心 › AI 設定」選擇 Claude、ChatGPT 或 Gemini，輸入您在該服務建立的 API 金鑰（Claude：console.anthropic.com；ChatGPT：platform.openai.com；Gemini：aistudio.google.com），選擇模型後按「儲存並連線」。可以同時設定多家，用「改用」切換；模型名稱過期時按「載入可用模型」。金鑰只存在這台裝置，不會進入備份或同步；費用由您的 API 帳戶計算。設定後，課堂內容、教案、分析與 AnA. 對話都會改由您選的 AI 產生。' },
  { id: 'course', k: ['課程', '課綱', '單元', '學習目標', '版本'], q: '如何設定課程與單元？', go: 'courses',
    a: '在「教材資源庫 › 課程管理中心」設定課程名稱、總堂數、課綱（每行一堂，可用「主題｜目標」格式）、單元與驗收標準，並可保存課程版本。' },
  { id: 'env', k: ['環境', '網路', '設備', '線上', '實體', '課程時間', '分鐘'], q: '教學環境要怎麼設定？', go: 'environment',
    a: '在「教學環境設定」填寫授課方式、設備、網路狀態、課程時間與 AI 工具限制。教案會依這些條件安排活動，例如無網路時會提供離線替代方案。' },
  { id: 'lessons', k: ['課堂', '進度', '課程紀錄', '下一堂', '上課時間'], q: '如何記錄課堂進度與下一堂課時間？', go: 'lessons',
    a: '「課堂進度與紀錄」可以標記每堂課完成、記錄備註與實際難度；在「班級管理中心」的班級詳情可設定下一堂課的日期時間，排程的「每堂課前」會用到它。' },
  { id: 'teacher', k: ['教師設定', '個人', '教學理念', '偏好', 'ai 範圍', '通知設定'], q: '在哪裡設定我的教學偏好？', go: 'teacher',
    a: '「教師設定中心」可設定教學理念、引導程度、活動比例、常用策略、評量比重，以及 AI 生成偏好與允許 AI 使用的範圍、通知設定。' },
  { id: 'backup', k: ['備份', '還原', '資料保存', '雲端', '儲存', '清除資料'], q: '資料存在哪裡？如何備份？', go: 'system',
    a: '在 Claude 中使用時資料存放在僅限您本人可讀的雲端位置；一般瀏覽器則存在本機。「系統設定中心」可下載 JSON 完整備份或從備份還原。建議定期備份，也可以請 AI 助理建立每週備份提醒。' },
  { id: 'privacy', k: ['隱私', '個資', '安全', '姓名', '身分證'], q: '輸入學生資料要注意什麼？', go: 'system',
    a: '學生以座號與代號識別，請勿輸入身分證字號、電話、地址或 Email。傳給 AI 的資料只包含班級彙整數據與座號層級的統計，不含代號與個別備註。系統不做任何心理、醫療或特教判斷。' },
  { id: 'ai', k: ['ai', 'claude', '規則式', '示範模式', '沒有 ai', 'github'], q: '什麼是規則式示範模式？', go: 'system',
    a: '在 Claude 中開啟網站時會使用內建的 Claude AI；在 GitHub 網站或安裝的 App 中，可以到「系統設定中心 › AI 設定」輸入自己的 Claude、ChatGPT 或 Gemini 金鑰。沒有設定時會改用清楚標示的「規則式示範模式」，依固定規則與範本運作，所有數據仍由程式計算。' },
  { id: 'demo', k: ['示範資料', '範例', 'demo', '試用'], q: '可以先看範例資料嗎？', go: 'classes',
    a: '可以，在班級管理中心或首次使用精靈按「載入示範資料」，會建立標示為「示範」的班級，之後可一鍵移除。' },
];
EC.helpSearch = (q, n = 3) => {
  const t = String(q || '').toLowerCase().replace(/\s+/g, '');
  return EC.HELP_KB.map(e => ({ e, s: e.k.reduce((a, k) => a + (t.includes(k.toLowerCase().replace(/\s+/g, '')) ? 2 + Math.min(k.length, 4) / 4 : 0), 0) + (t.includes(e.q.replace(/[？?]/g, '')) ? 5 : 0) }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.e);
};
EC.PAGE_NAMES = { courseplan: ['課程規劃中心', '課程規劃', '規劃課程', '整門課'], compare: ['跨班級比較', '跨班比較', '班級比較', '地區比較'], dashboard: ['教學總覽', '首頁', '儀表板', '總覽'], planning: ['智慧備課中心', '備課', '教案'], difficulty: ['教學難度調節中心', '難度'], lessons: ['課堂進度與紀錄', '課堂', '進度'],
  analysis: ['AI 教學分析中心', '分析'], outcomes: ['教學成效分析中心', '成效'], classes: ['班級管理中心', '班級'], feedback: ['學習回饋中心', '回饋', '問卷'], students: ['學生個別狀況', '學生', '個別', '名冊'],
  courses: ['課程管理中心', '課程', '課綱'], environment: ['教學環境設定', '環境'], workflow: ['自動化工作流程中心', '工作流程'], assistant: ['AI 助理', '排程', 'AnA', '亞納', '亞納蓋尼西', '3D'], teacher: ['教師設定中心', '教師設定'], system: ['系統設定中心', '系統', '備份'], wizard: ['首次使用引導精靈', '精靈'] };
EC.findPage = (t) => { let best = null, bl = 0; Object.entries(EC.PAGE_NAMES).forEach(([k, ns]) => ns.forEach(n => { if (t.includes(n) && n.length > bl) { best = k; bl = n.length; } })); return best; };

/* =========================================================
   二、自動化排程（Routine）：純函式＋執行器
   ========================================================= */
const R = EC.R = {};
R.TASKS = {
  remindFeedback: '提醒尚未輸入的回饋與個別紀錄', remindFollowUp: '整理需要追蹤與建議關注的學生', analyze: '執行教學分析（有新回饋時）',
  prep: '產生下一堂教案草稿（需審核）', weeklyReport: '產生教學週報', checkData: '檢查資料品質', backup: '備份提醒', workflow: '執行班級工作流程',
};
R.WHEN = { daily: '每天', weekly: '每週指定日', onOpen: '每次開啟網站（每天最多一次）', beforeLesson: '每堂課前', event: '事件發生後' };
R.EVENTS = { onFeedback: '新增班級回饋後', onStudentNote: '儲存學生個別紀錄後' };
R.DAYS = ['日', '一', '二', '三', '四', '五', '六'];
R.make = (o = {}) => ({ id: uid('rt'), name: '', enabled: true, when: { type: 'daily', days: [1, 2, 3, 4, 5], time: '07:30', hoursBefore: 12, event: 'onFeedback' }, scope: 'active', tasks: [], lastRun: null, createdAt: nowISO(), updatedAt: nowISO(), createdBy: 'teacher', ...o, when: { type: 'daily', days: [1, 2, 3, 4, 5], time: '07:30', hoursBefore: 12, event: 'onFeedback', ...(o.when || {}) } });
const hm = t => { const m = String(t || '').match(/^(\d{1,2}):(\d{2})$/); return m ? [clamp(Number(m[1]), 0, 23), clamp(Number(m[2]), 0, 59)] : [7, 30]; };
const parseLocal = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 8), Number(m[5] || 0)) : null; };
/* 最近一次「應執行時間」（≤ now），沒有則 null */
R.lastOccurrence = (r, now = new Date(), classes = []) => {
  const w = r.when || {};
  if (w.type === 'daily' || w.type === 'weekly') {
    const [h, m] = hm(w.time), days = w.type === 'daily' ? (w.days?.length ? w.days : [0, 1, 2, 3, 4, 5, 6]) : (w.days || []);
    if (!days.length) return null;
    for (let i = 0; i < 8; i++) { const d = new Date(now); d.setDate(d.getDate() - i); d.setHours(h, m, 0, 0); if (d <= now && days.includes(d.getDay())) return d; }
    return null;
  }
  if (w.type === 'onOpen') { const d = new Date(now); d.setHours(0, 0, 0, 0); return d; }
  if (w.type === 'beforeLesson') {
    const hb = clamp(Number(w.hoursBefore) || 12, 1, 72); let best = null;
    classes.forEach(c => { const t = parseLocal(c.nextLessonAt); if (!t) return; const due = new Date(t.getTime() - hb * 3600e3); if (due <= now && now < t && (!best || due > best)) best = due; });
    return best;
  }
  return null;
};
R.isDue = (r, now = new Date(), classes = []) => {
  if (!r.enabled || r.when?.type === 'event' || !r.tasks?.length) return false;
  const occ = R.lastOccurrence(r, now, classes); if (!occ) return false;
  if (r.when.type !== 'onOpen' && r.when.type !== 'beforeLesson' && occ < new Date(r.createdAt)) return false;
  return !r.lastRun || new Date(r.lastRun) < occ;
};
R.nextRun = (r, now = new Date(), classes = []) => {
  const w = r.when || {};
  if (!r.enabled) return '已暫停';
  if (w.type === 'event') return R.EVENTS[w.event] || '事件發生後';
  if (w.type === 'onOpen') return '下次開啟網站時';
  if (w.type === 'beforeLesson') { const next = classes.map(c => parseLocal(c.nextLessonAt)).filter(t => t && t > now).sort((a, b) => a - b)[0]; return next ? `${EC.fmtDT(new Date(next.getTime() - (w.hoursBefore || 12) * 3600e3).toISOString())}（課前 ${w.hoursBefore || 12} 小時）` : '尚未設定下一堂課時間'; }
  const [h, m] = hm(w.time), days = w.type === 'daily' ? (w.days?.length ? w.days : [0, 1, 2, 3, 4, 5, 6]) : (w.days || []);
  for (let i = 0; i < 8; i++) { const d = new Date(now); d.setDate(d.getDate() + i); d.setHours(h, m, 0, 0); if (d > now && days.includes(d.getDay())) return EC.fmtDT(d.toISOString()); }
  return '—';
};
R.describeWhen = (w) => {
  if (!w) return '';
  if (w.type === 'daily') { const d = w.days?.length && w.days.length < 7 ? (String(w.days) === '1,2,3,4,5' ? '平日' : '每週' + w.days.map(x => R.DAYS[x]).join('、')) : '每天'; return `${d} ${w.time}`; }
  if (w.type === 'weekly') return `每週${(w.days || []).map(x => R.DAYS[x]).join('、')} ${w.time}`;
  if (w.type === 'beforeLesson') return `每堂課前 ${w.hoursBefore || 12} 小時`;
  if (w.type === 'event') return R.EVENTS[w.event] || '事件';
  return R.WHEN[w.type] || '';
};
R.describe = (r) => `${R.describeWhen(r.when)}：${r.tasks.map(t => R.TASKS[t]).join('、')}（${r.scope === 'all' ? '所有班級' : '目前班級'}）`;

/* 一句話 → 排程草案（規則式；AI 模式由 Claude 直接給結構） */
const CN = { 零: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
const toN = s => /^\d+$/.test(s) ? Number(s) : CN[s] ?? (s.startsWith('十') ? 10 + (CN[s.slice(1)] || 0) : NaN);
R.parse = (text) => {
  const t = String(text || '').replace(/\s+/g, ''), r = R.make({ createdBy: 'assistant' }), missing = [];
  const W = '日天一二三四五六';
  let when = null;
  if (/(每次|每回)?(開啟|打開|登入)(網站|系統)|一打開/.test(t)) when = { type: 'onOpen' };
  else if (/(新增|輸入|填完|儲存)(班級)?回饋(後|之後|時)/.test(t)) when = { type: 'event', event: 'onFeedback' };
  else if (/(儲存|輸入|記錄)(學生)?(個別)?紀錄(後|之後|時)/.test(t)) when = { type: 'event', event: 'onStudentNote' };
  else if (/(上課|課)前|每堂課前|前一天/.test(t)) { const m = t.match(/前(\d{1,2}|[一二兩三四五六七八九十]+)(個)?小時/) || t.match(/(\d{1,2}|[一二兩三四五六七八九十]+)(個)?小時前/); when = { type: 'beforeLesson', hoursBefore: /前一天/.test(t) ? 24 : m ? clamp(toN(m[1]) || 12, 1, 72) : 12 }; }
  else {
    const days = new Set();
    const rng = t.match(new RegExp(`(?:週|周|星期|禮拜)([${W}])(?:到|至|~|-|－)(?:週|周|星期|禮拜)?([${W}])`));
    if (rng) { const a = '日一二三四五六'.indexOf(rng[1] === '天' ? '日' : rng[1]), b = '日一二三四五六'.indexOf(rng[2] === '天' ? '日' : rng[2]); for (let i = a; ; i = (i + 1) % 7) { days.add(i); if (i === b || days.size >= 7) break; } }
    for (const m of t.matchAll(new RegExp(`(?:週|周|星期|禮拜)([${W}](?:[、,，和及與跟]?[${W}])*)`, 'g'))) [...m[1].replace(/[、,，和及與跟]/g, '')].forEach(ch => days.add('日一二三四五六'.indexOf(ch === '天' ? '日' : ch)));
    if (/平日|上課日|工作日/.test(t)) [1, 2, 3, 4, 5].forEach(d => days.add(d));
    days.delete(-1);
    if (/每天|每日|天天/.test(t) && !days.size) when = { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6] };
    else if (days.size) when = { type: [...days].length >= 5 && /平日|上課日|工作日/.test(t) ? 'daily' : 'weekly', days: [...days].sort() };
    if (when) {
      const tm = t.match(/(早上|上午|中午|下午|傍晚|晚上|清晨)?(\d{1,2}|[一二兩三四五六七八九十]{1,3})[點:：時](半|\d{1,2}分?|[一二三四五]十分?)?/);
      if (tm) { let h = toN(tm[2]), mi = 0; if (tm[3]) mi = tm[3] === '半' ? 30 : /^\d/.test(tm[3]) ? Number(tm[3].replace('分', '')) : toN(tm[3].replace('分', '').replace('十', '')) * 10 || 0;
        if (/下午|傍晚|晚上/.test(tm[1] || '') && h < 12) h += 12; if (tm[1] === '中午' && h < 11) h += 12;
        when.time = `${String(clamp(h, 0, 23)).padStart(2, '0')}:${String(clamp(mi, 0, 59)).padStart(2, '0')}`; }
      else { when.time = /晚上/.test(t) ? '20:00' : /下午/.test(t) ? '16:00' : '07:30'; missing.push(`未指定時間，先設為 ${when.time}`); }
    }
  }
  if (!when) { missing.push('未指定時間或頻率，先設為「平日 07:30」'); when = { type: 'daily', days: [1, 2, 3, 4, 5], time: '07:30' }; }
  r.when = { ...r.when, ...when };
  const tasks = [];
  if (/回饋|個別紀錄/.test(t) && /提醒|輸入|填|補/.test(t) && !/分析/.test(t.replace(/回饋.*?分析/, ''))) tasks.push('remindFeedback');
  if (/追蹤|關注|需要協助|個別狀況|學生狀況/.test(t)) tasks.push('remindFollowUp');
  if (/分析/.test(t)) tasks.push('analyze');
  if (/教案|備課/.test(t)) tasks.push('prep');
  if (/週報|周報|報告|摘要|總結|回顧/.test(t)) tasks.push('weeklyReport');
  if (/資料品質|檢查資料|缺漏/.test(t)) tasks.push('checkData');
  if (/備份/.test(t)) tasks.push('backup');
  if (/工作流程/.test(t)) tasks.push('workflow');
  if (!tasks.length && /提醒/.test(t)) tasks.push('remindFeedback', 'remindFollowUp');
  r.tasks = [...new Set(tasks)];
  if (!r.tasks.length) missing.push('看不出要執行的工作');
  r.scope = /所有班|全部班|每個班|各班/.test(t) ? 'all' : 'active';
  r.name = (r.tasks.length ? r.tasks.map(k => R.TASKS[k].replace(/（.*?）/, '')).join('＋') : '自訂排程').slice(0, 30);
  return { ok: r.tasks.length > 0, routine: r, notes: missing };
};
R.validate = (o) => {
  const r = R.make({ ...o, id: o.id || uid('rt') });
  r.tasks = (r.tasks || []).filter(k => R.TASKS[k]); if (!r.tasks.length) throw new Error('排程至少需要一項工作');
  if (!R.WHEN[r.when.type]) throw new Error('不支援的時間類型');
  r.when.days = (r.when.days || []).map(Number).filter(d => d >= 0 && d <= 6);
  if (r.when.type === 'weekly' && !r.when.days.length) throw new Error('每週排程需要指定星期');
  if (!/^\d{1,2}:\d{2}$/.test(r.when.time || '')) r.when.time = '07:30';
  r.when.hoursBefore = clamp(Number(r.when.hoursBefore) || 12, 1, 72); if (!R.EVENTS[r.when.event]) r.when.event = 'onFeedback';
  r.scope = r.scope === 'all' ? 'all' : 'active'; r.name = String(r.name || r.tasks.map(k => R.TASKS[k]).join('＋')).slice(0, 40);
  return r;
};

/* 執行單一工作 */
const scopeClasses = r => r.scope === 'all' ? EC.liveClasses() : [EC.cls()].filter(Boolean);
R.run = async (r, reason = 'schedule') => {
  const out = { id: uid('rlog'), routineId: r.id, name: r.name, at: nowISO(), reason, status: 'success', lines: [], report: null, alerts: 0 };
  const cs = scopeClasses(r);
  if (!cs.length) { out.status = 'skipped'; out.lines.push('沒有可執行的班級。'); }
  for (const k of r.tasks) {
    try {
      if (k === 'remindFeedback') cs.forEach(c => {
        const last = [...c.lessons].filter(l => l.status === 'done').sort((a, b) => b.no - a.no)[0];
        if (last && !c.feedback.find(f => f.lessonNo === last.no)) { out.lines.push(`${c.name}：第 ${last.no} 堂尚未輸入班級回饋。`); out.alerts++; }
        const st = EC.activeStudents(c); if (st.length && last) { const n = EC.notesFor(c, last.no).length; if (n < st.length) { out.lines.push(`${c.name}：第 ${last.no} 堂個別紀錄 ${n} / ${st.length} 人。`); if (!n) out.alerts++; } }
        if (!last) out.lines.push(`${c.name}：尚無完成的課堂。`); });
      if (k === 'remindFollowUp') cs.forEach(c => { const sm = EC.studentSummary(c);
        if (!sm.total) { out.lines.push(`${c.name}：尚未建立學生名冊。`); return; }
        if (sm.followOpen.length) { out.lines.push(`${c.name}：待追蹤座號 ${sm.followOpen.join('、')}。`); out.alerts++; }
        if (sm.flagged.length) { out.lines.push(`${c.name}：建議關注 ${sm.flagged.map(x => `${x.seat} 號（${x.flags[0]}）`).join('、')}。`); out.alerts++; }
        if (!sm.followOpen.length && !sm.flagged.length) out.lines.push(`${c.name}：目前沒有待追蹤的學生。`); });
      if (k === 'analyze') for (const c of cs) { const f = EC.latestFeedback(c);
        if (!f) { out.lines.push(`${c.name}：沒有回饋，略過分析。`); continue; }
        if (c.analyses[0] && c.analyses[0].createdAt >= f.updatedAt) { out.lines.push(`${c.name}：沒有新回饋，沿用上次分析。`); continue; }
        const a = await EC.runAnalysis(c); out.lines.push(`${c.name}：已完成${a.mode === 'ai' ? ' ' + EC.aiName() : '規則式'}分析——${a.summary.slice(0, 60)}`); }
      if (k === 'prep') for (const c of cs) { const no = EC.nextLessonNo(c);
        if (c.plans.find(p => p.lessonNo === no && p.status !== 'rejected')) { out.lines.push(`${c.name}：第 ${no} 堂已有教案，略過。`); continue; }
        if (!EC.latestFeedback(c)) { out.lines.push(`${c.name}：尚無回饋，未自動產生教案。`); continue; }
        const sug = EC.currentSuggestion(c); if (sug.needsConfirm && !sug.confirmed) { out.lines.push(`${c.name}：難度判斷需要您確認，未自動產生教案。`); out.alerts++; continue; }
        const d = sug.saved ? c.decisions.find(x => x.id === sug.id) : EC.decideForClass(c);
        const p = await EC.generatePlan(c, { ...d, to: d.teacherOverride || d.to }, { instruction: '' }); out.lines.push(`${c.name}：已產生第 ${no} 堂教案草稿「${p.title}」，請到智慧備課中心審核。`); out.alerts++; }
      if (k === 'weeklyReport') { out.report = R.weeklyReport(cs); out.lines.push('已產生教學週報，可在 AI 助理頁面下載。'); }
      if (k === 'checkData') cs.forEach(c => { const miss = c.feedback.filter(f => !isNum(f.comprehension) || !isNum(f.validRate)).length;
        out.lines.push(`${c.name}：${miss ? `${miss} 筆回饋缺少理解程度或回覆率` : '回饋資料完整'}${c.group.size && EC.activeStudents(c).length && EC.activeStudents(c).length !== Number(c.group.size) ? `；名冊 ${EC.activeStudents(c).length} 人與班級設定 ${c.group.size} 人不一致` : ''}。`); if (miss) out.alerts++; });
      if (k === 'backup') { const last = EC.S.auditLog.find(x => x.action === 'JSON 備份'); out.lines.push(`備份提醒：${last ? `上次備份 ${EC.fmtDT(last.createdAt)}` : '尚未有備份紀錄'}。請到系統設定中心下載 JSON 備份。`); out.alerts++; }
      if (k === 'workflow') for (const c of cs) { const w = c.workflows.find(x => x.enabled); if (!w) { out.lines.push(`${c.name}：沒有啟用的工作流程。`); continue; }
        const x = await EC.runWorkflow(c, w, 'schedule'); out.lines.push(`${c.name}：工作流程「${w.name}」${{ success: '已完成', waiting: '等待教師審核', failed: '失敗' }[x?.status] || x?.status || '已執行'}。`); if (x?.status !== 'success') out.alerts++; }
    } catch (e) { out.status = 'partial'; out.lines.push(`「${R.TASKS[k]}」失敗：${e.message || e}`); }
  }
  r.lastRun = out.at; EC.S.routineLog.unshift(out); if (EC.S.routineLog.length > 60) EC.S.routineLog.length = 60;
  EC.audit('自動化排程', `${r.name}（${reason === 'manual' ? '手動' : reason === 'event' ? '事件' : '排程'}）`); cs.forEach(c => EC.markDirty(c.id)); EC.markDirty();
  return out;
};
R.weeklyReport = (cs) => {
  const since = Date.now() - 7 * 864e5, L = [`# AI 智學羅盤｜教學週報`, '', `產生時間：${EC.fmtDT(nowISO())}`, ''];
  cs.forEach(c => {
    const fb = c.feedback.filter(f => new Date(f.updatedAt || f.date).getTime() >= since), comp = fb.map(f => f.comprehension).filter(isNum), sm = EC.studentSummary(c);
    const notes = c.studentNotes.filter(n => new Date(n.updatedAt).getTime() >= since).length;
    L.push(`## ${c.name}`, '', `- 目前難度：${EC.lvLabel(EC.suggestedLevel(c))}`, `- 本週新增／更新回饋：${fb.length} 筆${comp.length ? `，平均理解 ${round(comp.reduce((a, b) => a + b, 0) / comp.length)}%` : ''}`,
      `- 本週學生個別紀錄：${notes} 筆`, `- 待追蹤學生：${sm.followOpen.length ? '座號 ' + sm.followOpen.join('、') : '無'}`, `- 建議關注：${sm.flagged.length ? sm.flagged.map(x => `${x.seat} 號`).join('、') : '無'}`,
      `- 待審核教案草稿：${c.plans.filter(p => p.status === 'draft').length} 份`, `- 下一堂：第 ${EC.nextLessonNo(c)} 堂「${EC.topicFor(c, EC.nextLessonNo(c))}」${c.nextLessonAt ? `（${c.nextLessonAt}）` : ''}`,
      c.analyses[0] ? `- 最近分析摘要：${c.analyses[0].summary}` : '- 最近分析：尚無', '');
  });
  L.push('> 本週報由程式依實際紀錄彙整；沒有紀錄的項目不做推估。');
  return L.join('\n');
};

/* 排程器：網站開啟時立即檢查，之後每分鐘檢查 */
let running = false;
R.tick = async () => {
  if (running || !EC.cap?.ready) return; running = true;
  try {
    const due = EC.S.routines.filter(r => R.isDue(r, new Date(), scopeClasses(r)));
    for (const r of due) { const log = await R.run(r, 'schedule'); EC.bot.announce(log); }
    if (due.length) EC.render();
  } finally { running = false; }
};
R.fireEvent = async (ev) => {
  const rs = EC.S.routines.filter(r => r.enabled && r.when?.type === 'event' && r.when.event === ev && r.tasks.length);
  for (const r of rs) { const log = await R.run(r, 'event'); EC.bot.announce(log); }
};
R.start = () => { if (R._timer) return; R._timer = setInterval(R.tick, 60e3); setTimeout(R.tick, 1500); };

/* =========================================================
   三、AnA.：表情與動作
   ========================================================= */
const IMG = 'img/bot/';
const STATES = { calm: ['calm', 'calm'], smile: ['smile', 'smile'], confused: ['confused', 'confused'], surprise: ['surprise', 'surprise'], happy: ['happy', 'happy'], relax: ['relax', 'relax'],
  walk: ['walk', 'calm'], wave: ['wave', 'smile'], project: ['project', 'calm'], tool: ['tool', 'surprise'] };
EC.ANA_FULL = '亞納蓋尼西'; EC.ANA_GREEK = 'Αναγέννηση';
const bot = EC.bot = { state: 'calm', name: () => { const n = EC.S.bot?.name; return n && n !== '小智' ? n : 'AnA.'; } };
EC.BOT_STATES = STATES;
bot.sprite = (s, face) => IMG + (face ? 'face_' + STATES[s][1] : STATES[s][0]) + '.png';
/* 3D 模式：頭像與縮圖改用 3D 模型快照；2D 模式或不支援 WebGL 時用原始像素圖 */
bot.src = (s, face) => { if (!STATES[s]) s = 'calm'; if ((EC.S?.bot?.render || '3d') === '3d' && EC.ana3d?.snapshot) { const u = EC.ana3d.snapshot(s, face); if (u) return u; } return bot.sprite(s, face); };
let revertT = null, lastAct = Date.now();
bot.set = (s, ms = 0) => {
  if (!STATES[s]) s = 'calm'; bot.state = s;
  document.querySelectorAll('[data-bot]').forEach(img => { const face = img.dataset.bot === 'face'; const src = bot.src(s, face); if (img.getAttribute('src') !== src) img.setAttribute('src', src); img.dataset.state = s; });
  const st = document.getElementById('botStage'); if (st) st.dataset.state = s;
  EC.ana?.setState(s); EC.anaHero?.set(s); EC.anaStage?.set(s);
  clearTimeout(revertT); if (ms) revertT = setTimeout(() => bot.set('calm'), ms);
};
bot.say = (text, ms = 7000) => {
  const b = document.getElementById('botBubble'); if (!b || !text) return;
  if (!document.getElementById('assist').hidden) return;
  b.textContent = text; b.hidden = false; clearTimeout(bot._sayT); bot._sayT = setTimeout(() => { b.hidden = true; }, ms);
};
bot.react = (s, text, ms = 2600) => { bot.set(s, ms); if (text) bot.say(text); };
bot.announce = (log) => {
  const t = `排程「${log.name}」已執行${log.alerts ? `，有 ${log.alerts} 項需要注意` : ''}。`;
  bot.react(log.alerts ? 'surprise' : 'happy', t, 4000); EC.fx?.play('notify'); EC.notify('workflow', t, log.status === 'partial' ? 'bad' : 'ok');
  EC.chatUI?.push({ who: 'bot', mode: 'sys', text: `${t}\n${log.lines.map(l => '• ' + l).join('\n')}`, buttons: [{ label: '查看排程紀錄', go: 'assistant' }] });
};
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { lastAct = Date.now(); if (bot.state === 'relax') bot.set('calm'); }, { passive: true }));
setInterval(() => { if (EC.S.bot?.idleSleep !== false && bot.state === 'calm' && Date.now() - lastAct > 180e3) bot.set('relax'); }, 15e3);

/* =========================================================
   四、代理動作（會修改資料者需教師確認）
   ========================================================= */
const FLD = { und: '理解', done: '練習', part: '參與', feel: '難度感受', hw: '作業', att: '出缺席' };
bot.ACTIONS = {
  create_routine: { desc: a => `建立排程「${a.value.name}」：${R.describe(a.value)}`, run: async (c, a) => { const r = R.validate(a.value); EC.S.routines.push(r); EC.audit('建立自動化排程', R.describe(r)); EC.markDirty(); return { text: `已建立排程「${r.name}」。下次執行：${R.nextRun(r, new Date(), scopeClasses(r))}。`, state: 'happy', buttons: [{ label: '管理排程', go: 'assistant' }] }; } },
  toggle_routine: { desc: a => `${a.value.enabled ? '啟用' : '暫停'}排程「${EC.S.routines.find(r => r.id === a.value.id)?.name || ''}」`, run: async (c, a) => { const r = EC.S.routines.find(x => x.id === a.value.id); if (!r) throw new Error('找不到排程'); r.enabled = !!a.value.enabled; r.updatedAt = nowISO(); EC.markDirty(); return { text: `排程「${r.name}」已${r.enabled ? '啟用' : '暫停'}。` }; } },
  run_routine: { desc: a => `立即執行排程「${EC.S.routines.find(r => r.id === a.value)?.name || ''}」`, run: async (c, a) => { const r = EC.S.routines.find(x => x.id === a.value); if (!r) throw new Error('找不到排程'); const log = await R.run(r, 'manual'); return { text: `排程「${r.name}」執行完成：\n${log.lines.map(l => '• ' + l).join('\n')}`, state: log.alerts ? 'surprise' : 'happy' }; } },
  student_note: { desc: a => `記錄 ${a.value.seat} 號第 ${a.value.lessonNo} 堂：${Object.entries(a.value.fields).map(([k, v]) => k === 'note' ? `備註「${v}」` : k === 'follow' ? '需追蹤' : `${FLD[k]} ${k === 'und' ? v + ' 分' : EC.snLabel(k, v)}`).join('、')}`,
    run: async (c, a) => { const s = EC.activeStudents(c).find(x => x.seat === a.value.seat); if (!s) throw new Error(`名冊中沒有 ${a.value.seat} 號，請先到學生個別狀況建立名冊`);
      const prev = EC.noteOf(c, s.id, a.value.lessonNo), f = { ...a.value.fields }; if (f.note && prev?.note && !prev.note.includes(f.note)) f.note = `${prev.note}；${f.note}`.slice(0, 200); if (f.follow) f.followDone = false;
      EC.upsertNote(c, s.id, a.value.lessonNo, f); EC.audit('助理記錄學生狀況（教師已確認）', `${s.seat} 號第 ${a.value.lessonNo} 堂`, c.id); EC.markDirty(c.id); R.fireEvent('onStudentNote');
      return { text: `已記錄 ${EC.stuName(s)} 第 ${a.value.lessonNo} 堂的狀況。`, state: 'happy', buttons: [{ label: '查看個別紀錄', go: 'students' }] }; } },
  run_analysis: { desc: () => '執行目前班級的教學分析', run: async (c) => { if (!c.feedback.length) throw new Error('尚無學習回饋'); const a = await EC.runAnalysis(c); EC.ui.analysisId = a.id; return { text: `分析完成（${a.mode === 'ai' ? 'Claude AI' : '規則式'}）：${a.summary}`, state: 'project', buttons: [{ label: '查看分析', go: 'analysis' }] }; } },
};
const _desc = EC.ai.describeAction, _apply = EC.ai.applyAction;
EC.ai.describeAction = a => bot.ACTIONS[a.kind] ? bot.ACTIONS[a.kind].desc(a) : _desc(a);
EC.ai.applyAction = (c, a) => bot.ACTIONS[a.kind] ? bot.ACTIONS[a.kind].run(c, a) : _apply(c, a);

/* 解析「3 號今天理解 2 分、需要協助、要追蹤」 */
bot.parseStudentNote = (c, t) => {
  const m = t.match(/(\d{1,3})\s*號/); if (!m) return null;
  const f = {}, seat = Number(m[1]);
  const u = t.match(/理解[^\d一二三四五]{0,6}([1-5一二三四五])\s*分?/) || t.match(/([1-5])\s*分/); if (u) f.und = toN(u[1]) || Number(u[1]);
  else if (/完全理解|都懂|很懂/.test(t)) f.und = 5; else if (/不理解|聽不懂|不懂/.test(t)) f.und = 1;
  if (/獨立完成|自己完成/.test(t)) f.done = 'ind'; else if (/協助後?完成|需要協助|需協助|幫忙才/.test(t)) f.done = 'help'; else if (/沒(有)?完成|未完成|做不完/.test(t)) f.done = 'no';
  if (/積極|踴躍|主動/.test(t)) f.part = 'high'; else if (/被動|不參與|沒參與|分心|放空/.test(t)) f.part = 'low';
  if (/太難|很難|太困難/.test(t)) f.feel = 'hard'; else if (/太簡單|太容易/.test(t)) f.feel = 'easy';
  if (/缺席|請假|沒來/.test(t)) f.att = 'out'; else if (/遲到/.test(t)) f.att = 'late';
  if (/沒交作業|未交作業|作業沒交|未繳/.test(t)) f.hw = 'miss'; else if (/遲交/.test(t)) f.hw = 'late';
  if (/追蹤|關注|留意|注意/.test(t)) f.follow = true;
  const nm = t.match(/備註[:：]?(.+)$/); if (nm) f.note = nm[1].trim().slice(0, 200);
  else { const rest = t.replace(/^.*?\d{1,3}\s*號/, '').replace(/^(同學|學生)?(今天|這堂|本堂)?/, '').trim(); if (rest.length >= 4 && !Object.keys(f).length) f.note = rest.slice(0, 200); }
  if (!Object.keys(f).length) return null;
  const lm = t.match(/第\s*(\d{1,3})\s*堂/); const done = c.lessons.filter(l => l.status === 'done').map(l => l.no);
  return { seat, lessonNo: lm ? Number(lm[1]) : done.length ? Math.max(...done) : 1, fields: f };
};

/* 下載簡報或教學圖卡：回覆可直接點擊下載的按鈕（下載必須由使用者點擊觸發） */
bot.downloadIntent = (c, t) => {
  if (!/(簡報|ppt|投影片|圖卡|字卡|講義圖)/i.test(t) || !/(下載|給我|產生|做|製作|要|匯出|印|生成)/.test(t) || /怎麼|如何|為什麼|資料夾|xml|打不開/i.test(t)) return null;
  const p = c?.plans?.[0], cards = /圖卡|字卡|講義圖/.test(t);
  if (p) return { text: `「${c.name}」${p.title}的教案已經準備好（${p.status === 'approved' ? '已核准' : '草稿，正式使用前請審核'}）。點下面的按鈕就能直接下載${cards ? '教學圖卡' : '簡報'}：`, state: 'tool',
    buttons: [cards ? { label: '開啟教學圖卡', quick: 'cards' } : { label: '下載簡報（PPTX）', quick: 'slides' }, cards ? { label: '下載簡報（PPTX）', quick: 'slides' } : { label: '開啟教學圖卡', quick: 'cards' }, { label: '規劃整門課的簡報', go: 'courseplan' }] };
  return { text: c ? `「${c.name}」還沒有教案。可以先產生一堂課的教案，或用課程規劃中心規劃整門課，兩者都能下載簡報和教學圖卡。` : '請先建立或選擇班級。', state: 'confused', buttons: [{ label: '到智慧備課中心產生教案', go: 'planning' }, { label: '規劃整門課', go: 'courseplan' }] };
};
EC.quick = {
  slides: async () => { const c = EC.cls(), p = c?.plans?.[0]; if (!p) return; const done = EC.busy('產生 PowerPoint 中…'); try { await EC.download(`簡報_${c.code || 'class'}_第${p.lessonNo}堂.pptx`, p.content ? await EC.contentPPTX(p, c) : await EC.exportPPTX(p, c), '簡報'); } catch (e) { EC.toast('PPTX 匯出失敗：' + e.message, 'bad'); } finally { done(); } },
  cards: () => { const c = EC.cls(), p = c?.plans?.[0]; if (!p) return; EC.openCards(p.content ? EC.contentCards(p, c) : EC.cardsFromPlan(p, c), `${c.code || 'class'}_第${p.lessonNo}堂`, `${c.course.name || '課程'}｜${c.name}｜${p.title}`); },
};

/* 規則式意圖（在 AI 與既有規則式指令之前先處理） */
bot.ruleIntent = (c, text) => {
  const t = text.trim(), out = { text: '', proposals: [], buttons: [], state: 'smile' };
  const P = (kind, value) => out.proposals.push(EC.ai.proposeAction(kind, value, t));
  // 1) 排程
  if (/(每天|每日|每週|每周|每星期|平日|上課日|週[一二三四五六日天]|星期[一二三四五六日天]|禮拜[一二三四五六日天]|每次開啟|每次打開|課前|前一天|排程|定時|自動).*(提醒|分析|教案|備課|週報|周報|報告|備份|追蹤|檢查|工作流程|摘要)|(提醒|分析|週報|備份|追蹤).*(每天|每日|每週|每周|平日|週[一二三四五六日]|星期[一二三四五六日]|點)/.test(t) && !/怎麼|如何|可以嗎|能不能/.test(t)) {
    const p = R.parse(t);
    if (!p.ok) { out.state = 'confused'; out.text = `我看得出您想建立排程，但${p.notes.join('；')}。可以說得更具體嗎？例如「每週五下午 4 點產生教學週報」。`; return out; }
    P('create_routine', p.routine); out.state = 'tool';
    out.text = `我整理成以下排程：\n• 時間：${R.describeWhen(p.routine.when)}\n• 工作：${p.routine.tasks.map(k => R.TASKS[k]).join('、')}\n• 範圍：${p.routine.scope === 'all' ? '所有班級' : '目前班級'}${p.notes.length ? `\n（${p.notes.join('；')}）` : ''}\n\n排程會在網站開啟時執行；錯過的時間會在下次開啟時補執行一次。`;
    return out;
  }
  if (/我的排程|有哪些排程|排程清單|列出排程|查看排程/.test(t)) {
    const rs = EC.S.routines; out.text = rs.length ? `目前有 ${rs.length} 個排程：\n${rs.map(r => `• ${r.enabled ? '' : '［暫停］'}${r.name}｜${R.describeWhen(r.when)}｜下次：${R.nextRun(r, new Date(), scopeClasses(r))}`).join('\n')}` : '目前還沒有排程。可以直接說「每天早上 7 點半提醒我要追蹤的學生」。';
    out.buttons.push({ label: '管理排程', go: 'assistant' }); out.state = 'project'; return out;
  }
  const rn = t.match(/(立即|現在|馬上)?(執行|跑)(一次)?排程[「『]?(.+?)[」』]?$/); if (rn) { const r = EC.S.routines.find(x => rn[4] && x.name.includes(rn[4].trim())); if (r) { P('run_routine', r.id); out.text = `要立即執行排程「${r.name}」嗎？`; out.state = 'tool'; return out; } }
  // 2) 學生個別紀錄
  if (/\d{1,3}\s*號/.test(t) && !/怎麼|如何/.test(t)) {
    const p = bot.parseStudentNote(c, t);
    if (p) { if (!EC.activeStudents(c).find(s => s.seat === p.seat)) { out.state = 'confused'; out.text = `名冊中還沒有 ${p.seat} 號。請先到「學生個別狀況」用座號範圍建立名冊。`; out.buttons.push({ label: '建立名冊', go: 'students' }); return out; }
      P('student_note', p); out.state = 'tool'; out.text = `我會記錄到第 ${p.lessonNo} 堂（可在句子中加「第 N 堂」指定其他堂次）。`; return out; }
  }
  // 3) 導覽
  const nav = t.match(/^(請)?(幫我)?(打開|開啟|前往|切換到|帶我去|去|進入|到)(.+?)(頁面|頁)?$/);
  if (nav) { const pg = EC.findPage(nav[4]); if (pg) { out.text = `帶您前往「${EC.PAGE_NAMES[pg][0]}」。`; out.go = pg; out.state = 'walk'; return out; } }
  // 4) 使用說明
  if (/怎麼|如何|在哪|哪裡|說明|教我|是什麼|什麼是|可以做什麼|能做什麼|有什麼功能|能不能|可不可以|可以嗎|為什麼|要從哪|找不到|嗎[？?]?$|\?$|？$/.test(t) && !(/幫我|請你|請幫|麻煩/.test(t) && !/怎麼|如何|在哪|哪裡|哪些|什麼|可以做|能做/.test(t))) {
    const hits = EC.helpSearch(t);
    if (hits.length) { out.text = `${hits[0].a}`; out.buttons.push({ label: `前往「${EC.PAGE_NAMES[hits[0].go]?.[0] || '相關頁面'}」`, go: hits[0].go }); if (hits.length > 1) out.related = hits.slice(1).map(h => h.q); out.state = 'smile'; return out; }
    if (/怎麼用|如何使用|使用方法|說明/.test(t)) { out.text = '可以問我這些常見問題，或直接說明您想完成的事：'; out.related = EC.HELP_KB.slice(0, 6).map(e => e.q); out.state = 'smile'; return out; }
  }
  return null;
};

/* =========================================================
   五、AI 模式工具（供 Claude 呼叫）
   ========================================================= */
bot.extraTools = (c, push) => [
  { name: 'search_help', description: '查詢 AI 智學羅盤的使用說明（如何操作某功能、功能在哪個頁面）。回答使用方法前先查詢，不要編造不存在的功能。', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    execute: ({ query }) => { const h = EC.helpSearch(query, 4); return h.length ? h.map(e => ({ 問題: e.q, 說明: e.a, 頁面: e.go })) : EC.HELP_KB.map(e => e.q); } },
  { name: 'navigate', description: '把教師帶到網站的某個頁面（唯讀操作，不需確認）。page 可為：' + Object.keys(EC.PAGE_NAMES).join('、'), inputSchema: { type: 'object', properties: { page: { type: 'string' } }, required: ['page'] },
    execute: ({ page }) => { if (!EC.P[page]) throw new Error('沒有這個頁面'); push({ go: page }); return { status: `將前往「${EC.PAGE_NAMES[page]?.[0] || page}」` }; } },
  { name: 'get_students_summary', description: '取得目前班級學生個別紀錄的摘要（只含座號，不含代號與備註；唯讀）', inputSchema: { type: 'object', properties: {} },
    execute: () => { const sm = EC.studentSummary(c), no = EC.nextLessonNo(c) - 1; return { 名冊人數: sm.total, 有紀錄人數: sm.withNotes, 待追蹤座號: sm.followOpen, 建議關注: sm.flagged, 最近一堂彙整: no > 0 ? EC.studentsToFeedback(c, no).rec : null, 自訂欄位: c.studentFields.map(f => f.label) }; } },
  { name: 'propose_student_note', description: '提出一筆學生個別紀錄（需教師確認）。fields 可含 und(1-5)、done(ind|help|no|na)、part(high|mid|low)、feel(easy|ok|hard)、hw(done|late|miss|na)、att(in|late|out)、note(文字)、follow(true)。lessonNo 省略時用最近完成的一堂。', inputSchema: { type: 'object', properties: { seat: { type: 'integer' }, lessonNo: { type: 'integer' }, fields: { type: 'object' } }, required: ['seat', 'fields'] },
    execute: ({ seat, lessonNo, fields }) => { if (!EC.activeStudents(c).find(s => s.seat === Number(seat))) throw new Error(`名冊中沒有 ${seat} 號`);
      const ok = {}; Object.entries(fields || {}).forEach(([k, v]) => { if (k === 'und' && isNum(Number(v))) ok.und = clamp(Math.round(Number(v)), 1, 5); else if (EC.SN[k]?.opts.some(o => String(o[0]) === String(v))) ok[k] = v; else if (k === 'note') ok.note = String(v).slice(0, 200); else if (k === 'follow') ok.follow = !!v; });
      if (!Object.keys(ok).length) throw new Error('沒有可記錄的欄位'); const done = c.lessons.filter(l => l.status === 'done').map(l => l.no);
      const a = { seat: Number(seat), lessonNo: Number(lessonNo) || (done.length ? Math.max(...done) : 1), fields: ok }; push({ proposal: EC.ai.proposeAction('student_note', a) }); return { status: '已建立待確認的紀錄', 內容: bot.ACTIONS.student_note.desc({ value: a }) }; } },
  { name: 'list_routines', description: '列出教師的自動化排程（唯讀）', inputSchema: { type: 'object', properties: {} },
    execute: () => EC.S.routines.map(r => ({ id: r.id, 名稱: r.name, 啟用: r.enabled, 時間: R.describeWhen(r.when), 工作: r.tasks.map(k => R.TASKS[k]), 下次: R.nextRun(r, new Date(), scopeClasses(r)), 上次: r.lastRun })) },
  { name: 'propose_routine', description: `提出一個自動化排程（需教師確認後才建立）。排程只在網站開啟時執行，錯過會在下次開啟時補一次；不能寄 Email、不能在網站關閉時執行。tasks 可選：${Object.entries(R.TASKS).map(([k, v]) => `${k}=${v}`).join('、')}。when.type：daily（days 0-6，0=週日；time HH:MM）、weekly（days、time）、onOpen、beforeLesson（hoursBefore）、event（event=onFeedback|onStudentNote）。scope：active|all。`,
    inputSchema: { type: 'object', properties: { name: { type: 'string' }, tasks: { type: 'array', items: { type: 'string' } }, when: { type: 'object' }, scope: { type: 'string' } }, required: ['tasks', 'when'] },
    execute: (spec) => { const r = R.validate({ ...spec, createdBy: 'assistant' }); push({ proposal: EC.ai.proposeAction('create_routine', r) }); return { status: '已建立待確認的排程', 內容: R.describe(r), 下次執行: R.nextRun(r, new Date(), scopeClasses(r)) }; } },
  { name: 'propose_routine_change', description: '暫停、啟用或立即執行既有排程（需教師確認）。op：pause|resume|run', inputSchema: { type: 'object', properties: { id: { type: 'string' }, op: { type: 'string' } }, required: ['id', 'op'] },
    execute: ({ id, op }) => { const r = EC.S.routines.find(x => x.id === id); if (!r) throw new Error('找不到排程'); push({ proposal: op === 'run' ? EC.ai.proposeAction('run_routine', id) : EC.ai.proposeAction('toggle_routine', { id, enabled: op === 'resume' }) }); return { status: '已建立待確認的變更' }; } },
  { name: 'propose_analysis', description: '提出執行目前班級教學分析（需教師確認）', inputSchema: { type: 'object', properties: {} }, execute: () => { push({ proposal: EC.ai.proposeAction('run_analysis', null) }); return { status: '已建立待確認的分析' }; } },
];
bot.AI_GUIDE = '你也是網站的使用嚮導與代理人：教師問使用方法時，先呼叫 search_help，依結果回答並可呼叫 navigate 帶教師前往；要記錄學生狀況用 propose_student_note；要定時或重複執行的事用 propose_routine（說明它只在網站開啟時執行）；學生以座號稱呼。學生以連結或 QR Code 線上填答、背景排程、Email 通知目前是保留功能，不要承諾可以做到。';
}
