/* AI 智學羅盤 — 系統設定中心 */
{
const EC = window.EC, V = EC.V, { esc, icon, fmtDT } = EC;
EC.FEATURES = () => [
  ['首次使用設定精靈（6 步驟）與各功能中心', 'ok', '已啟用'], ['地域教學背景、跨班級比較、完整課程規劃與分層分組', 'ok', '保留最新版功能'], ['多班級獨立資料、範本、分群、封存、刪除確認', 'ok', '已啟用'],
  ['難度判斷引擎（程式規則）、分級規則編輯器、模擬器、情境比較、參數回測', 'ok', '已啟用'],
  ['Claude AI 分析、教案生成、自然語言整理、AI 助理', EC.cap.sample ? 'ok' : 'warn', EC.cap.sample ? (EC.cap.sampleSource === 'key' ? `已連線（${EC.aiName()}，教師自備金鑰）` : '已連線') : '此環境未提供 AI：以「規則式示範模式」替代；可在下方設定 Claude、ChatGPT 或 Gemini 金鑰'],
  ['問卷產生器、逐份匿名輸入與彙整', 'ok', '已啟用'], ['學生個別狀況：名冊（座號＋代號）、逐堂手動紀錄、自訂欄位、追蹤、彙整為班級回饋', 'ok', '已啟用'], ['學生以連結或 QR Code 自行線上填答', 'off', '保留：需後端身分驗證與資料隔離；目前由教師手動輸入學生狀況'],
  ['CSV／JSON／Excel 匯入（含個資欄位偵測）', 'ok', 'XLSX 首張工作表基本值可離線匯入；日期格式、舊版 XLS 或複雜試算表請先另存 CSV'],
  ['教案、學習單、作業匯出 Word（.docx）、簡報 PowerPoint（.pptx）、教案包 ZIP', 'ok', '使用網站內附 MIT 授權套件，不需連外'], ['PDF', 'warn', '以瀏覽器「列印 → 另存為 PDF」產生'],
  ['工作流程（手動、事件觸發、條件、失敗重試、去重）', 'ok', '前景執行'], ['AI 助理 亞納蓋尼西（AnA.）：3D 全身可拖曳、使用說明問答、代理執行（需確認）、自動化排程', 'ok', '排程在網站開啟時執行，錯過會補執行一次'], ['背景排程（網站關閉時執行）、外部資料同步、Email 通知', 'off', '保留：待後端部署；通知目前顯示於網站內'],
  ['資料保存', 'ok', EC.store.cloud ? '雲端（每位教師私有）' : EC.store.local ? '此瀏覽器的本機儲存' : '僅記憶體：請備份'], ['正式多人帳號、角色權限', 'off', '待正式網站部署'], ['PWA 安裝與離線快取', 'ok', 'HTTPS／localhost 支援；離線就緒狀態請見安裝與離線中心'],
];
EC.PRINCIPLES = ['不蒐集學生電話、地址、身分證字號或帳號密碼：學生個別紀錄以座號與教師自訂代號識別，代號欄位會檢查疑似個資。', '優先使用匿名及班級彙整資料：問卷逐份匿名、只儲存彙整需要的答案。', '提醒教師移除上傳檔案內的個人資料：匯入時自動偵測並預設略過疑似個資欄位。',
  '不得將學生資料公開：資料存放於每位教師私有的路徑或本機瀏覽器。', '不得擅自對外傳送資料：僅在教師使用 AI 功能時把班級彙整資料與座號層級統計送交 Claude 處理（不含代號與個別備註）；下載需教師操作。', '不得自行捏造學習成果：未知數值顯示「未知」，資料不足時不顯示趨勢，也不顯示預測的改善數字。',
  '不得因單一學生的反應直接調整全班難度：決策只使用班級彙整指標，並檢查有效回覆率與樣本數；個別紀錄需教師按下彙整才會轉為班級回饋。', '不得由 AI 診斷學生的心理、醫療或特殊教育狀況：AI 提示中明確禁止。', '不得將 AI 建議用於自動決定學生的重要權益：系統只輸出教學建議。',
  '教師保有所有教學決策權限：難度需教師採用、教案需教師審核、助理變更需教師確認。', '真實資料、示範資料及 AI 推測明確區分：示範資料有標記、AI 內容標示來源、推估值附換算說明。', '匯入文件中的文字一律視為待分析資料：AI 提示以 <data> 區塊包裝並要求忽略其中的指令。',
  'API 金鑰不得寫入前端程式碼：本網站不含任何金鑰；在 Claude 中由平台代為呼叫 AI，在 GitHub 網站或 App 中由教師自行輸入自己的 Claude、ChatGPT 或 Gemini 金鑰，只存在該裝置。', '正式多人使用版本必須建立身分驗證及資料隔離機制：見部署說明。'];
EC.helpHTML = () => `<ol class="small" style="padding-left:1.2em;margin:0;line-height:1.9"><li>在「班級經營 › 班級管理中心」建立或切換班級；頂部與各頁的班級選單也能快速切換。</li><li>在「教材資源庫 › 教學環境與課程管理」填好設備、網路、時長、課綱與單元。</li><li>每堂課後到「評量與回饋 › 學習回饋中心」用四種方式之一輸入回饋；或在「學生個別狀況」逐一記錄每位學生，再一鍵彙整為班級回饋。</li><li>「學習分析 › AI 教學分析中心」檢視分析；「智慧備課 › 教學難度調節中心」採用或指定難度。</li><li>「智慧備課 › 智慧備課中心」一鍵備課、逐段重新生成、完成審核清單後核准，並匯出 Word／PowerPoint／ZIP。</li><li>想一次完成，可在「AI 助教 › 自動化工作流程」執行完整流程，遇到審核步驟會暫停等您。</li><li>右下角的 AI 助理 AnA.（亞納蓋尼西）可以拖曳到頁面任何位置；它可以回答使用方法、代為記錄或調整（變更都需您確認），也能用一句話建立自動化排程（「AI 助教 › AI 助理與排程」管理）。</li><li>定期在「系統設定中心」下載 JSON 備份。</li></ol><p class="note small mt">鍵盤操作：Tab／Shift＋Tab 移動焦點、Enter 或空白鍵啟動按鈕、Esc 關閉對話框與選單。</p>`;
async function keyTest(p) { const was = EC.keyAI.active(); if (p && p !== was) EC.keyAI.setActive(p); const done = EC.busy('測試連線中…');
  try { const r = await EC.cap.sample('請只回覆「連線成功」四個字。', { modelTier: 'default', maxTokens: 64 }); EC.toast(`${EC.AI_PROVIDERS[p || was].name} 已連線：${String(r.text).slice(0, 20)}`, 'ok'); }
  catch (e) { EC.toast('連線測試失敗：' + (e?.message || e?.code), 'bad'); } finally { if (p && p !== was && was) EC.keyAI.setActive(was); done(); EC.render(); } }
const keyBox = () => {
  if (EC.cap.sample && EC.cap.sampleSource !== 'key') return '<p class="tiny muted">在 GitHub 網站或安裝的 App 中，可以在這裡設定 Claude、ChatGPT 或 Gemini 的 API 金鑰。</p>';
  const K = EC.keyAI, PV = EC.AI_PROVIDERS, act = K.active(), any = K.any();
  const prov = p => { const P = PV[p], has = K.has(p), cur = K.model(p), loaded = (EC.ui.keyModels || {})[p] || [];
    const opts = [...P.models, ...loaded.filter(m => !P.models.some(x => x[0] === m)).map(m => [m, m])]; if (has && !opts.some(o => o[0] === cur)) opts.push([cur, cur + '（自訂）']);
    return `<details class="kp" ${p === act || (!any && p === 'claude') || EC.ui.keyOpen === p ? 'open' : ''}><summary><b>${esc(P.full)}</b> ${has ? `<span class="badge ok">已設定</span>${p === act ? '<span class="badge demo">使用中</span>' : ''}` : '<span class="badge off">未設定</span>'}</summary>
      ${has ? `<p class="small" style="margin:6px 0">金鑰：<code>${esc(K.mask(p))}</code></p><div class="field"><label for="km-${p}">模型</label><select id="km-${p}" data-live="keyModel" data-p="${p}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div class="row nowrap mt" style="gap:6px"><input type="text" id="kc-${p}" placeholder="或輸入其他模型名稱" aria-label="自訂模型名稱" style="flex:1"><button class="btn sm" data-act="keyCustom" data-p="${p}">套用</button></div>
        <div class="row mt">${p !== act ? `<button class="btn sm gold" data-act="keyUse" data-p="${p}">${icon('check')}改用 ${esc(P.name)}</button>` : ''}<button class="btn sm" data-act="keyList" data-p="${p}">${icon('refresh')}載入可用模型</button><button class="btn sm" data-act="keyTest" data-p="${p}">測試</button><button class="btn sm danger" data-act="keyRemove" data-p="${p}">${icon('trash')}移除</button></div>`
      : `<div class="field mt"><label for="ki-${p}">API 金鑰</label><input type="password" id="ki-${p}" autocomplete="off" spellcheck="false" placeholder="${esc(P.ph)}"></div><div class="field"><label for="km2-${p}">模型</label><select id="km2-${p}">${P.models.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></div><div class="row mt"><button class="btn sm gold" data-act="keySave" data-p="${p}">${icon('save')}儲存並連線</button><a class="btn sm" href="${P.console}" target="_blank" rel="noopener">取得金鑰 ↗</a></div>`}</details>`; };
  return `<div class="keybox" id="keyBox"><h4 class="small b" style="margin:8px 0 6px">${icon('shield')} 自備 AI 金鑰（Claude／ChatGPT／Gemini）</h4>${any ? `<p class="small" style="margin:0 0 6px">目前使用：<b>${esc(PV[act].full)}</b>｜${K.get().remember ? '記住在此裝置' : '僅限本次開啟'}</p>` : `<label class="switch"><input type="checkbox" id="keyRemember" checked><span>記住在此裝置（共用裝置請取消）</span></label>`}
    ${Object.keys(PV).map(prov).join('')}
    <p class="tiny muted mt">可以同時設定多家，但一次只使用一家。金鑰只存在這台裝置的瀏覽器，不會寫進網站程式碼、不會放進 JSON 備份，也不會同步到其他裝置；費用由您在該服務的帳戶計算。送出的只有課程設定與班級彙整資料（座號層級，不含姓名）。請勿在公用電腦儲存金鑰。</p></div>`; };
EC.page('system', {
  title: '系統設定中心', icon: 'gear',
  render() {
    const st = EC.store, S = EC.S, lc = EC.ui.logClass, logs = S.auditLog.filter(l => (!EC.ui.logFilter || (l.action + l.detail).includes(EC.ui.logFilter)) && (!lc || l.classId === lc)).slice(0, 100);
    const storeTxt = st.cloud ? '雲端（每位教師私有路徑，跨裝置同步）' : st.local ? '此瀏覽器的本機儲存（換瀏覽器或清除資料會遺失）' : '僅記憶體（重新整理或離開後會遺失，請立即備份）';
    return V.ph('gear', '系統設定中心', '外觀、AI、資料儲存與備份、示範資料、自動化偏好、歷史紀錄與安全原則。') + `<div class="grid g2">
    <div class="card c2" id="pwaSettings">${V.ch('download', 'PWA 安裝與離線中心')}<div data-pwa-summary class="small muted">正在偵測安裝與離線狀態…</div><div class="row mt"><button type="button" class="btn gold" data-pwa-open>安裝／使用說明</button><button type="button" class="btn" data-pwa-check>檢查更新</button><button type="button" class="btn" data-pwa-persist>要求保留本機資料</button></div><p class="small muted">離線資料只存在此裝置，並不等於跨裝置同步；請定期下載 JSON 備份。</p></div><div class="card">${V.ch('eye', '外觀')}<div class="form"><div class="field"><label for="uiTheme">色彩模式</label><select id="uiTheme" data-live="uiTheme"><option value="system" ${S.settings.ui === 'system' ? 'selected' : ''}>跟隨系統</option><option value="light" ${S.settings.ui === 'light' ? 'selected' : ''}>亮色模式</option><option value="dark" ${S.settings.ui === 'dark' ? 'selected' : ''}>深色模式</option></select></div><div class="field"><label class="switch"><input type="checkbox" data-live="sideMini" ${S.settings.sideMini ? 'checked' : ''}><span>預設收合左側導覽列</span></label></div></div></div>
    <div class="card">${V.ch('bot', 'AI 設定（Claude／ChatGPT／Gemini）')}<p>狀態：<b>${esc(EC.ai.status())}</b></p><label class="switch"><input type="checkbox" data-live="aiEnabled" ${S.settings.aiEnabled ? 'checked' : ''} ${EC.cap.sample ? '' : 'disabled'}><span>啟用 AI 內容生成</span></label><p class="small muted">${EC.cap.sample && EC.cap.sampleSource !== 'key' ? 'AI 由平台代為呼叫，網站不含 API 金鑰；第一次使用時平台會詢問您是否同意。各功能可在「教師設定中心 › AI 協助範圍」個別關閉。' : EC.cap.sample ? `使用您自己的 ${EC.AI_PROVIDERS[EC.keyAI.active()]?.full || ''} 金鑰（只存在這台裝置）。完整課堂內容、教案、分析與 AnA. 對話都會由它產生，費用由您在該服務的帳戶計算。` : '此環境沒有內建 AI（例如 GitHub 網站或安裝的 App）：目前以「規則式範本」運作，只能產生架構與方向。設定您自己的 Claude、ChatGPT 或 Gemini API 金鑰後，就能產生完整的課堂內容。'}</p>${EC.ai.lastError ? `<p class="note warn small">最近錯誤：${esc(EC.ai.lastError)}</p>` : ''}${keyBox()}<button class="btn" data-act="testAI" ${EC.cap.sample ? '' : 'disabled'}>測試 AI 連線</button></div>
    <div class="card">${V.ch('cloud', '資料儲存')}<p>目前方式：<b>${esc(storeTxt)}</b></p><p class="small muted">上次儲存：${fmtDT(st.lastSaved)}${EC.hasUnsaved() ? '｜<span class="down">有未儲存變更</span>' : ''}</p>${st.error ? `<p class="note bad small">${esc(st.error)}</p>` : ''}<label class="switch"><input type="checkbox" data-live="autosave" ${S.settings.autosave ? 'checked' : ''}><span>自動儲存</span></label><div class="row mt"><button class="btn gold" data-act="manualSave">${icon('save')}立即儲存</button></div></div>
    <div class="card">${V.ch('download', '備份與匯出')}<div class="row"><button class="btn" data-act="backup">${icon('download')}JSON 完整備份</button><button class="btn" data-act="copyBackup">${icon('copy')}複製備份 JSON</button><button class="btn" data-act="exportFbCSV">${icon('download')}本班回饋 CSV</button><button class="btn" data-act="exportDecCSV">${icon('download')}本班決策 CSV</button></div><div class="field mt"><label for="restoreFile">JSON 備份還原（會取代目前所有資料）</label><input type="file" id="restoreFile" data-live="restoreFile" accept=".json,application/json"></div></div>
    <div class="card">${V.ch('layers', '示範資料')}<p class="small muted">4 個虛構示範班級（A 成人 AI 工作坊、B 高中歷史、C 高齡數位、D 國中數學 803 班），所有紀錄都有「示範」標記。</p><div class="row"><button class="btn" data-act="loadDemo">載入示範資料</button><button class="btn danger" data-act="removeDemo" ${S.classes.some(c => c.isDemo) ? '' : 'disabled'}>一鍵移除示範資料</button></div></div>
    <div class="card">${V.ch('flow', '自動化偏好')}<div id="autoForm">${V.form(EC.FIELDS.auto, S.settings.automation, 'au')}</div><div class="row end mt"><button class="btn gold" data-act="saveAuto">${icon('save')}儲存並套用到各班預設流程</button></div></div>
    <div class="card c2">${V.ch('history', '歷史紀錄（AuditLog）', lc ? `（篩選：${esc(EC.cls(lc)?.name || '')}）` : '', `<label class="vh" for="logF">篩選</label><input type="search" id="logF" data-live="logFilter" placeholder="篩選紀錄" value="${esc(EC.ui.logFilter)}" style="max-width:220px">${lc ? `<button class="btn sm" data-act="logAll">顯示全部班級</button>` : ''}<button class="btn sm danger" data-act="clearLog">清除紀錄</button>`)}
      ${logs.length ? `<div class="tbl-wrap" style="max-height:340px;overflow:auto"><table><thead><tr><th>時間</th><th>動作</th><th>內容</th><th>班級</th></tr></thead><tbody>${logs.map(l => `<tr><td class="tiny">${fmtDT(l.createdAt)}</td><td>${esc(l.action)}</td><td class="tiny">${esc(l.detail)}</td><td class="tiny">${esc(EC.cls(l.classId)?.name || '—')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">沒有紀錄</div>'}</div>
    <div class="card">${V.ch('checksq', '功能狀態')}<ul class="list">${EC.FEATURES().map(([f, s, n]) => `<li><span class="badge ${s === 'ok' ? 'ok' : s === 'warn' ? 'warn' : 'off'}">${s === 'ok' ? '可用' : s === 'warn' ? '替代方案' : '未啟用'}</span><span><b class="small">${esc(f)}</b><br><span class="tiny muted">${esc(n)}</span></span></li>`).join('')}</ul></div>
    <div class="card">${V.ch('shield', '資料安全與 AI 使用原則')}<ol class="small" style="padding-left:1.2em;margin:0">${EC.PRINCIPLES.map(p => `<li style="margin-bottom:6px">${esc(p)}</li>`).join('')}</ol></div>
    <div class="card">${V.ch('help', '教師使用說明')}${EC.helpHTML()}<div class="row mt"><button class="btn" data-act="openWizard">${icon('wand')}重新開啟設定精靈</button></div></div>
    <div class="card">${V.ch('trash', '清除所有資料')}<p class="small muted">刪除所有班級、學習紀錄、教案、設定與歷史紀錄，並回到首次使用狀態。建議先下載 JSON 備份。</p><button class="btn danger solid" data-act="wipeAll">${icon('trash')}清除所有資料</button></div></div>`;
  },
  acts: {
    logAll: () => { EC.ui.logClass = null; EC.render(); },
    testAI: async () => { const done = EC.busy('測試中…'); try { const r = await EC.cap.sample('請只回覆「連線成功」四個字。', { modelTier: 'quick' }); EC.toast(EC.aiName() + ' 回覆：' + String(r.text).slice(0, 30), 'ok'); } catch (e) { if (e?.code === 'not_granted') EC.ai.blocked = true; EC.toast('AI 連線失敗：' + (e?.message || e?.code), 'bad'); } finally { done(); EC.render(); } },
    keySave: async el => { const p = el.dataset.p, v = document.getElementById('ki-' + p).value, m = document.getElementById('km2-' + p).value, rem = document.getElementById('keyRemember')?.checked;
      try { EC.keyAI.set(p, v, m, rem); } catch (e) { EC.toast(e.message, 'bad'); return; } EC.ui.keyOpen = p;
      EC.audit('設定 API 金鑰', `${EC.AI_PROVIDERS[p].name}（未記錄金鑰內容）`); await keyTest(p); },
    keyTest: el => keyTest(el.dataset.p),
    keyUse: el => { EC.keyAI.setActive(el.dataset.p); EC.audit('切換 AI', EC.AI_PROVIDERS[el.dataset.p].name); EC.toast(`已改用 ${EC.AI_PROVIDERS[el.dataset.p].name}`, 'ok'); EC.render(); },
    keyList: async el => { const p = el.dataset.p, done = EC.busy('查詢可用模型…'); try { const l = await EC.keyAI.listModels(p); EC.ui.keyModels = { ...(EC.ui.keyModels || {}), [p]: l }; EC.ui.keyOpen = p; EC.toast(`找到 ${l.length} 個模型，可在選單中選擇`, 'ok'); } catch (e) { EC.toast('查詢失敗：' + (e?.message || e?.code), 'bad'); } finally { done(); EC.render(); } },
    keyCustom: el => { const p = el.dataset.p, v = document.getElementById('kc-' + p).value.trim(); if (!v) { EC.toast('請輸入模型名稱'); return; } EC.keyAI.setModel(p, v); EC.ui.keyOpen = p; EC.toast('已套用模型：' + v, 'ok'); EC.render(); },
    keyRemove: async el => { const p = el.dataset.p, n = EC.AI_PROVIDERS[p].name; if (!(await EC.confirm(`移除 ${n} 金鑰`, `移除後這台裝置不再呼叫 ${n}${EC.keyAI.any() && EC.keyAI.active() !== p ? '' : '；如果沒有其他金鑰，會改回規則式範本'}。確定移除嗎？`, { okText: '移除', danger: true }))) return; EC.keyAI.remove(p); EC.audit('移除 API 金鑰', n); EC.toast('已移除', 'ok'); EC.render(); },
    manualSave: () => EC.save(true),
    backup: () => EC.download(`AI智學羅盤_備份_${EC.isoDay()}.json`, EC.backupJSON(), 'JSON 備份'), copyBackup: () => EC.copyText(EC.backupJSON()),
    exportDecCSV: () => { const c = EC.cls(); if (c) EC.download(`難度決策_${c.code || 'class'}_${EC.isoDay()}.csv`, EC.exportDecisionsCSV(c), '決策 CSV'); },
    saveAuto: () => { const v = V.collect(document.getElementById('autoForm'), EC.FIELDS.auto); EC.S.settings.automation = { ...EC.S.settings.automation, ...v, requireReview: true }; EC.syncAutomation(); EC.audit('更新自動化偏好', ''); EC.markDirty(); EC.toast('已儲存並套用到各班預設工作流程', 'ok'); EC.render(); },
    clearLog: async () => { if (!(await EC.confirm('清除歷史紀錄', '刪除所有操作紀錄？', { okText: '清除', danger: true }))) return; EC.S.auditLog = []; EC.audit('清除歷史紀錄', ''); EC.markDirty(); EC.render(); },
    wipeAll: async () => { if (!(await EC.confirm('清除所有資料', '將永久刪除所有班級、學習紀錄、教案、設定與歷史紀錄，<b>無法復原</b>。建議先下載 JSON 備份。', { okText: '永久清除', danger: true }))) return;
      EC.S.classes.forEach(c => EC.markRemoved(c.id)); EC.S = EC.blankState(); EC.markDirty(); await EC.save(); EC.ui.planId = null; EC.wiz = null; EC.toast('已清除所有資料', 'ok'); EC.go('wizard'); },
  },
  lives: {
    uiTheme: el => { EC.S.settings.ui = el.value; EC.applyTheme(); EC.markDirty(); }, sideMini: el => { EC.S.settings.sideMini = el.checked; EC.applyTheme(); EC.markDirty(); },
    keyModel: el => { EC.keyAI.setModel(el.dataset.p, el.value); EC.toast('已切換模型', 'ok'); },
    aiEnabled: el => { EC.S.settings.aiEnabled = el.checked; EC.markDirty(); EC.render(); },
    autosave: el => { EC.S.settings.autosave = el.checked; EC.markDirty(); if (!el.checked) EC.toast('自動儲存已關閉，請記得手動儲存'); },
    logFilter: el => { EC.ui.logFilter = el.value; const pos = el.selectionStart; EC.render(); const n = document.getElementById('logF'); n.focus(); n.setSelectionRange(pos, pos); },
    restoreFile: async el => { const f = el.files[0]; if (!f) return; try { const s = EC.validateBackup(await f.text());
        if (!(await EC.confirm('還原備份', `備份含 ${s.classes.length} 個班級（${esc(EC.fmtDT(s.savedAt))}）。還原會<b>取代目前所有資料</b>，是否繼續？`, { okText: '還原', danger: true }))) { el.value = ''; return; }
        const old = EC.S.classes.map(c => c.id); EC.S = s; old.filter(id => !s.classes.find(c => c.id === id)).forEach(id => EC.markRemoved(id)); s.classes.forEach(c => EC.markDirty(c.id)); EC.audit('還原備份', f.name); await EC.save(true); EC.applyTheme(); EC.toast('已還原備份', 'ok'); EC.go('dashboard');
      } catch (e) { EC.toast('還原失敗：' + e.message, 'bad'); el.value = ''; } },
  },
});
}
