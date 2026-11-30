/* AI 智學羅盤 — 外框（頂欄、分組側欄、通知、使用者選單）、路由、事件、AI 助理、初始化 */
{
const EC = window.EC, V = EC.V, { esc, icon, nowISO, clamp, fmtDT } = EC;
const $ = s => document.querySelector(s);
const NAV = [
  { k: 'dashboard', t: '教學總覽', sub: 'Dashboard', ic: 'home' },
  { k: 'g-prep', t: '智慧備課', ic: 'spark', items: [['planning', '智慧備課中心'], ['difficulty', '教學難度調節中心']] },
  { k: 'g-class', t: '課堂教學', ic: 'monitor', items: [['lessons', '課堂進度與紀錄']] },
  { k: 'g-ana', t: '學習分析', ic: 'bars', items: [['analysis', 'AI 教學分析中心'], ['outcomes', '教學成效分析中心']] },
  { k: 'g-cls', t: '班級經營', ic: 'users', items: [['classes', '班級管理中心']] },
  { k: 'g-fb', t: '評量與回饋', ic: 'checksq', items: [['feedback', '學習回饋中心']] },
  { k: 'g-res', t: '教材資源庫', ic: 'layers', items: [['courses', '課程管理中心'], ['environment', '教學環境設定']] },
  { k: 'g-ai', t: 'AI 助教', ic: 'bot', items: [['workflow', '自動化工作流程中心'], ['@assist', 'AI 教學助理']] },
  { k: 'g-set', t: '設定與管理', ic: 'gear', items: [['teacher', '教師設定中心'], ['system', '系統設定中心'], ['wizard', '首次使用引導精靈']] },
];
const navOpen = new Set();
let lastRoute = null;
const route = () => { const h = location.hash.slice(1); if (!EC.S.settings.onboarded && !EC.S.classes.length) return 'wizard'; return EC.P[h] ? h : 'dashboard'; };
EC.go = (r) => { if (location.hash.slice(1) === r) EC.render(); else location.hash = r; };
EC.applyTheme = () => { const u = EC.S.settings.ui; if (u === 'light' || u === 'dark') document.documentElement.setAttribute('data-ui', u); else document.documentElement.removeAttribute('data-ui'); $('#app').classList.toggle('mini', !!EC.S.settings.sideMini); document.body.classList.toggle('mini', !!EC.S.settings.sideMini); $('#collapseBtn').setAttribute('aria-expanded', String(!EC.S.settings.sideMini)); };
EC.switchClass = (id) => { if (!id || id === EC.S.activeClassId) return; EC.S.activeClassId = id; Object.assign(EC.ui, { planId: null, sim: null, importState: null, nlState: null, analysisId: null, fbLesson: null, surveyLesson: null, resSel: null, viewV: null, scenarios: null, wfId: null, classSel: id }); EC.markDirty(); EC.render(); EC.toast('已切換班級：' + EC.cls().name); };

/* ---------- 頂欄狀態、通知、使用者 ---------- */
const notices = () => { const out = []; const c = EC.cls();
  if (c) EC.todos(c).forEach(([lv, t, go]) => out.push({ lv, t: `${c.name}：${t}`, go }));
  EC.liveClasses().filter(x => x.id !== c?.id).forEach(x => { const d = x.plans.filter(p => p.status === 'draft').length; if (d) out.push({ lv: 'warn', t: `${x.name}：${d} 份教案草稿待審核`, go: 'planning', cls: x.id }); });
  return out.slice(0, 20); };
EC.renderStatus = () => {
  const st = EC.store, el = $('#statusChips'); if (!el) return;
  el.innerHTML = (st.saving ? '<span class="badge"><span class="spin"></span>儲存中</span>' : st.error ? `<span class="badge bad" title="${esc(st.error)}">儲存異常</span>` : `<span class="badge ${st.cloud ? 'ok' : st.local ? '' : 'bad'}" title="${st.cloud ? '資料存放於僅限您本人可讀的雲端路徑' : st.local ? '資料存放於此瀏覽器' : '此環境無法保存資料，請備份'}">${icon('cloud')}${st.cloud ? '雲端（僅本人）' : st.local ? '本機儲存' : '未保存'}${EC.hasUnsaved() ? '・未儲存' : ''}</span>`) +
    `<span class="badge ${EC.ai.available() ? 'ai' : ''}">${EC.ai.busy ? '<span class="spin"></span>' : icon('bot')}${esc(EC.ai.status())}</span>`;
  const n = notices().filter(x => !EC.S.readNotices.includes(EC.hash(x.t))).length, b = $('#bellN'); b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
  const T = EC.S.teacher; $('#userNm').textContent = (T.name || '教師') + (/(老師|教師)$/.test(T.name || '') ? '' : ' 老師'); $('#userAv').textContent = String(T.name || '師').replace(/\s*(老師|教師)$/, '').charAt(0) || '師';
  const am = $('#assistMode'); if (am) { am.textContent = EC.ai.available('chat') ? 'Claude AI' : '規則式示範模式'; am.className = 'badge ' + (EC.ai.available('chat') ? 'ai' : 'rule'); }
};
$('#bellBtn').setAttribute('data-popbtn', ''); $('#userBtn').setAttribute('data-popbtn', '');
$('#bellBtn').onclick = (e) => { const list = notices(); EC.pop(e.currentTarget, `<h4>通知（${list.length}）</h4>${list.length ? list.map(x => `<a class="it" href="#${x.go}" data-notice-cls="${x.cls || ''}"><span class="dot ${x.lv}"></span><span class="small">${esc(x.t)}</span></a>`).join('') : '<p class="small muted" style="padding:8px 11px">目前沒有通知。</p>'}<p class="tiny muted" style="padding:4px 11px">通知僅在網站內顯示；Email 通知待後端部署。</p>`);
  EC.S.readNotices = [...new Set([...EC.S.readNotices, ...list.map(x => EC.hash(x.t))])].slice(-200); EC.markDirty(); };
$('#helpBtn').onclick = () => EC.modal({ title: 'AI 智學羅盤｜使用說明', wide: true, body: EC.helpHTML() + `<p class="small mt">更多功能狀態與資料安全原則請見「設定與管理 › 系統設定中心」。</p>`, foot: `<a class="btn" href="#system" data-close-modal>${icon('gear')}系統設定中心</a><button class="btn gold" data-act="openWizard">${icon('wand')}開啟設定精靈</button>` });
$('#userBtn').onclick = (e) => { const T = EC.S.teacher; EC.pop(e.currentTarget, `<div class="row nowrap" style="padding:8px 11px">${V.avatar(T.name, 40)}<span><b>${esc(T.name || '教師')}</b><br><span class="tiny muted">${esc(T.status || '')}｜${esc(T.type || '')}</span></span></div><a class="it" href="#teacher">${icon('user')}教師設定中心</a><a class="it" href="#system">${icon('gear')}系統設定中心</a><button class="it" data-act="themeToggle">${icon('eye')}切換深色／亮色模式</button><button class="it" data-act="backup">${icon('download')}下載 JSON 備份</button><button class="it" data-act="openWizard">${icon('wand')}重新開啟設定精靈</button>`); };
document.addEventListener('click', e => { const a = e.target.closest('[data-notice-cls]'); if (a && a.dataset.noticeCls) EC.switchClass(a.dataset.noticeCls); if (e.target.closest('#popRoot a')) document.getElementById('popRoot').innerHTML = ''; if (e.target.closest('[data-close-modal]')) EC.closeModal(); });

/* ---------- 側欄 ---------- */
const renderNav = (r) => {
  const c = EC.cls(), drafts = c ? c.plans.filter(p => p.status === 'draft').length : 0;
  $('#nav').innerHTML = NAV.map(g => {
    if (!g.items) return `<div class="ng ${r === g.k ? 'on' : ''}"><a href="#${g.k}" ${r === g.k ? 'aria-current="page"' : ''} title="${g.t}">${icon(g.ic)}<span class="lab">${g.t}${g.sub ? `<small>${g.sub}</small>` : ''}</span></a></div>`;
    const has = g.items.some(([k]) => k === r), open = has || navOpen.has(g.k);
    return `<div class="ng ${has ? 'on' : ''} ${open ? 'open' : ''}"><button type="button" data-navg="${g.k}" aria-expanded="${open}" title="${g.t}">${icon(g.ic)}<span class="lab">${g.t}</span>${icon('chevd').replace('class="i"', 'class="i chev"')}</button>
      <div class="sub">${g.items.map(([k, t]) => k === '@assist' ? `<a href="#" data-openassist>${t}</a>` : `<a href="#${k}" ${k === r ? 'aria-current="page"' : ''}>${t}${k === 'planning' && drafts ? `<span class="num" aria-label="${drafts} 份待審核">${drafts}</span>` : ''}</a>`).join('')}</div></div>`;
  }).join('');
};
$('#nav').addEventListener('click', e => {
  const g = e.target.closest('[data-navg]'); if (g) { const k = g.dataset.navg, grp = NAV.find(x => x.k === k); if (EC.S.settings.sideMini && window.innerWidth > 960) { EC.go(grp.items[0][0]); return; } navOpen.has(k) ? navOpen.delete(k) : navOpen.add(k); renderNav(route()); return; }
  if (e.target.closest('[data-openassist]')) { e.preventDefault(); openAssist(true); }
});
EC.render = () => {
  const r = route(), main = $('#main'), pg = EC.P[r]; EC._routeKey = r;
  try { main.innerHTML = pg.render(); pg.after && pg.after(); } catch (err) { console.error(err); main.innerHTML = `<div class="card"><p class="note bad">這個頁面發生錯誤：${esc(err.message)}</p><button class="btn" data-go="dashboard">回到教學總覽</button></div>`; }
  document.title = `${pg.title}｜AI 智學羅盤`; renderNav(r); EC.renderStatus();
  if (r !== lastRoute) { lastRoute = r; if (r !== 'environment') window.scrollTo(0, 0); main.focus({ preventScroll: true }); $('#app').classList.remove('open'); $('#scrim').hidden = true; }
};
window.addEventListener('hashchange', EC.render);
$('#collapseBtn').onclick = () => { EC.S.settings.sideMini = !EC.S.settings.sideMini; EC.applyTheme(); EC.markDirty(); };
$('#menuBtn').onclick = () => { $('#app').classList.add('open'); $('#scrim').hidden = false; $('#nav a,#nav button')?.focus(); };
$('#scrim').onclick = () => { $('#app').classList.remove('open'); $('#scrim').hidden = true; };

/* ---------- 共用動作 ---------- */
Object.assign(EC.A, {
  newClass: () => V.classModal(null), editClass: el => { EC.closePop(); V.classModal(EC.cls(el.dataset.id)); },
  loadDemo: () => { if (EC.loadDemo()) { EC.S.settings.onboarded = true; EC.markDirty(); EC.toast('已載入 4 個示範班級', 'ok'); EC.go('dashboard'); } },
  removeDemo: async () => { if (!(await EC.confirm('移除示範資料', '將刪除所有標記為示範的班級與紀錄，您自己的資料不受影響。', { okText: '移除', danger: true }))) return; const n = EC.removeDemo(); EC.ui.classSel = null; EC.toast(`已移除 ${n} 個示範班級`, 'ok'); EC.render(); },
  openWizard: () => { EC.closeModal(); EC.closePop(); EC.wizardStart(); EC.go('wizard'); },
  switchClass: el => EC.switchClass(el.dataset.id),
  dupClass: el => { EC.closePop(); const s = EC.cls(el.dataset.id); if (!s) return; const c = EC.newClass({ ...EC.clone({ teaching: s.teaching, environment: s.environment, group: s.group, course: { ...s.course, published: false, versionLog: [] }, difficultyConfig: s.difficultyConfig, survey: { questions: s.survey.questions, responses: [] }, tags: s.tags }), semester: s.semester, currentLevel: s.course.initialLevel, name: s.name + '（副本）', code: s.code ? s.code + '-2' : '', isDemo: false });
    c.workflows = EC.clone(s.workflows).map(w => ({ ...w, id: EC.uid('wf') })); EC.S.classes.push(c); EC.ui.classSel = c.id; EC.audit('複製班級', `${s.name} → ${c.name}`, c.id); EC.markDirty(c.id); EC.toast('已複製班級設定（不含學習紀錄與教案）', 'ok'); EC.render(); },
  archiveClass: async el => { EC.closePop(); const c = EC.cls(el.dataset.id); if (!c) return; if (!c.archived && !(await EC.confirm('封存班級', `封存「${esc(c.name)}」後不會出現在班級切換清單，資料會保留，可隨時在「封存班級」取消封存。`, { okText: '封存' }))) return;
    c.archived = !c.archived; if (c.archived && EC.S.activeClassId === c.id) EC.S.activeClassId = EC.liveClasses()[0]?.id || null; if (!c.archived && !EC.S.activeClassId) EC.S.activeClassId = c.id; EC.ui.classSel = null; EC.audit(c.archived ? '封存班級' : '取消封存', c.name, c.id); EC.markDirty(c.id); EC.render(); },
  deleteClass: async el => { EC.closePop(); const c = EC.cls(el.dataset.id); if (!c) return; if (!(await EC.confirm('刪除班級', `確定刪除「${esc(c.name)}」？將一併刪除 ${c.feedback.length} 筆回饋、${c.plans.length} 份教案與所有分析紀錄，<b>無法復原</b>。建議先到系統設定中心下載備份。`, { okText: '永久刪除', danger: true }))) return;
    EC.S.classes = EC.S.classes.filter(x => x.id !== c.id); EC.markRemoved(c.id); if (EC.S.activeClassId === c.id) EC.S.activeClassId = EC.liveClasses()[0]?.id || null; EC.ui.classSel = null; EC.audit('刪除班級', c.name); EC.markDirty(); EC.toast('已刪除班級', 'ok'); EC.render(); },
  focusSwitch: () => { const s = document.querySelector('[data-live="quickClass"]'); if (s) { s.focus(); try { s.showPicker && s.showPicker(); } catch (e) {} } else EC.go('classes'); },
  runAnalysis: () => EC.doAnalysis(false), runAnalysisRule: () => EC.doAnalysis(true),
  quickPrep: () => EC.doPrep((document.getElementById('prepIns')?.value || '').trim()),
  runDefaultWf: async () => { const c = EC.cls(); if (!c) return; const w = c.workflows.find(x => x.enabled); if (!w) { EC.toast('沒有啟用中的工作流程', 'bad'); return; } EC.ui.wfId = w.id; EC.go('workflow'); const ex = await EC.runWorkflow(c, w, 'manual', x => { EC.ui.execId = x.id; EC.render(); }); EC.notify('workflow', `「${w.name}」${{ success: '執行完成', waiting: '已暫停，等待教師操作', failed: '執行失敗' }[ex.status]}`, ex.status === 'failed' ? 'bad' : 'ok'); },
  exportReport: async () => { const c = EC.cls(); if (!c) return; const r = EC.buildReport(c), f = EC.S.settings.automation.reportFormat, base = `教學報告_${c.code || 'class'}_${EC.isoDay()}`;
    if (f === 'json') await EC.download(base + '.json', JSON.stringify(r, null, 2), '教學報告');
    else if (f === 'html') await EC.download(base + '.html', EC.partsHTML(r.title, r.content.split('\n').filter(Boolean).map(l => l.startsWith('# ') ? { h: l.slice(2) } : l.startsWith('## ') ? { h2: l.slice(3) } : { p: l.replace(/^[->]\s?/, '') })), '教學報告');
    else await EC.download(base + '.md', r.content, '教學報告'); },
  chipDel: el => { const box = el.closest('[data-chips]'); el.closest('.chip').remove(); chipsChanged(box); },
  themeToggle: () => { EC.closePop(); const dark = matchMedia('(prefers-color-scheme: dark)').matches; const cur = EC.S.settings.ui === 'system' ? (dark ? 'dark' : 'light') : EC.S.settings.ui; EC.S.settings.ui = cur === 'dark' ? 'light' : 'dark'; EC.applyTheme(); EC.markDirty(); },
  backup: () => { EC.closePop(); EC.download(`AI智學羅盤_備份_${EC.isoDay()}.json`, EC.backupJSON(), 'JSON 備份'); },
  exportFbCSV: () => { const c = EC.cls(); if (c) EC.download(`學習回饋_${c.code || 'class'}_${EC.isoDay()}.csv`, EC.exportFeedbackCSV(c), '回饋 CSV'); },
});
Object.assign(EC.L, { quickClass: el => EC.switchClass(el.value) });
const chipsChanged = (box) => { if (box?.dataset.chips === 'clsTags') { const c = EC.cls(EC.ui.classSel); if (c) { c.tags = V.readChips(box, 'clsTags'); EC.markDirty(c.id); EC.toast('已更新班級標籤'); } } };
const addChip = (inp) => { const v = inp.value.trim().replace(/[、,，]$/, ''); if (!v) return; const box = inp.closest('[data-chips]'); if (V.readChips(box.parentElement, box.dataset.chips).includes(v)) { inp.value = ''; return; }
  const s = document.createElement('span'); s.className = 'chip'; s.dataset.v = v; s.textContent = v; const b = document.createElement('button'); b.type = 'button'; b.dataset.act = 'chipDel'; b.setAttribute('aria-label', '移除 ' + v); b.textContent = '×'; s.appendChild(b); box.insertBefore(s, inp); inp.value = ''; chipsChanged(box); };
document.addEventListener('keydown', e => { const t = e.target;
  if (t.matches?.('[data-chipadd]') && (e.key === 'Enter' || e.key === ',' || e.key === '、') && !e.isComposing) { e.preventDefault(); addChip(t); }
  if (t.matches?.('[data-chipadd]') && e.key === 'Backspace' && !t.value) { const last = t.previousElementSibling; if (last?.classList.contains('chip')) { last.remove(); chipsChanged(t.closest('[data-chips]')); } }
  if ((e.key === 'Enter' || e.key === ' ') && t.matches?.('[data-act]:not(button):not(input):not(select):not(a)')) { e.preventDefault(); t.click(); } });
document.addEventListener('focusout', e => { if (e.target.matches?.('[data-chipadd]') && e.target.value.trim()) addChip(e.target); });

document.addEventListener('click', async (e) => {
  const go = e.target.closest('[data-go]'); if (go && !go.disabled) { e.preventDefault(); EC.closePop(); EC.go(go.dataset.go); return; }
  const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
  const fn = EC.A[a.dataset.act]; if (!fn) return;
  if (a.tagName !== 'INPUT') e.preventDefault();
  try { await fn(a, e); } catch (err) { console.error(err); EC.toast('發生錯誤：' + (err.message || err), 'bad'); }
});
const onLive = (e) => { const t = e.target;
  if (e.type === 'input' && t.matches?.('[data-count]')) { const c = t.parentElement.querySelector('.counter'); if (c) c.textContent = `${t.value.length} / ${t.maxLength}`; }
  const el = t.closest?.('[data-live]'); if (!el) return; const fn = EC.L[el.dataset.live]; if (!fn) return;
  const isText = el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && ['text', 'search'].includes(el.type)), isRN = el.type === 'range' || el.type === 'number';
  if (e.type === 'input' && !(isText || isRN)) return; if (e.type === 'change' && (isText || isRN) && el.dataset.live !== 'tlsum') return;
  try { fn(el, e); } catch (err) { console.error(err); EC.toast('發生錯誤：' + (err.message || err), 'bad'); } };
document.addEventListener('input', onLive); document.addEventListener('change', onLive);
document.addEventListener('change', e => { const s = e.target; if (s.matches?.('select[data-hascustom]')) { const i = document.querySelector(`[data-custom-for="${s.id}"]`); if (i) { i.hidden = s.value !== '__c'; if (!i.hidden) i.focus(); } } });

/* ---------- AI 教學助理面板 ---------- */
const SUGG = ['請幫我降低下一堂課的難度', '將今天的課程改為 90 分鐘', '學生對理論課程缺乏興趣，請增加實作活動', '幫我生成適合初學者的練習題', '分析最近五堂課的教學成果', '今天教室沒有網路，請重新安排教案', '幫我把教案改成適合高齡學習者的版本', '將這個課程改為線上授課', '為學習速度不同的學生設計兩套教材', '根據上一堂課的回饋，完成今天的備課'];
const chat = EC.chatUI = [];
const renderChat = () => {
  const log = $('#assistLog'); log.innerHTML = '';
  if (!chat.length) { const m = document.createElement('div'); m.className = 'msg bot'; m.textContent = `您好，我是 AI 教學助理。${EC.ai.available('chat') ? '目前使用 Claude AI。' : '目前為「規則式示範模式」：只辨識固定指令，回覆不是即時 AI 分析。'}\n任何會修改設定或教案的指令，都會先請您確認；刪除資料或對外傳送資料請在對應頁面操作。`; log.appendChild(m); }
  chat.forEach(msg => {
    const m = document.createElement('div'); m.className = 'msg ' + msg.who;
    if (msg.who === 'bot') { const md = document.createElement('span'); md.className = 'mode'; md.textContent = msg.mode === 'ai' ? 'Claude AI' : msg.mode === 'rule' ? '規則式示範模式（非 AI）' : '系統'; m.appendChild(md); }
    const t = document.createElement('div'); t.textContent = msg.text; if (msg.pending) t.innerHTML = '<span class="spin"></span> ' + esc(msg.text || '思考中…'); m.appendChild(t);
    (msg.proposals || []).forEach(id => { const a = EC.ai.pending[id]; const box = document.createElement('div'); box.className = 'note gold small'; box.style.marginTop = '8px';
      const d = document.createElement('div'); d.textContent = (a ? '待確認：' + EC.ai.describeAction(a) : '') + (msg.res?.[id] ? '｜' + msg.res[id] : ''); box.appendChild(d);
      if (a && !msg.res?.[id]) { const acts = document.createElement('div'); acts.className = 'acts'; acts.innerHTML = `<button class="btn sm gold" data-ok="${id}">確認執行</button><button class="btn sm" data-no="${id}">取消</button>`; box.appendChild(acts); }
      m.appendChild(box); });
    if (msg.link) { const b = document.createElement('div'); b.className = 'acts'; b.innerHTML = `<button class="btn sm" data-golink="${msg.link}">前往查看</button>`; m.appendChild(b); }
    log.appendChild(m);
  });
  log.scrollTop = log.scrollHeight;
};
$('#assistSugg').innerHTML = SUGG.map(s => `<button type="button" data-sugg="${esc(s)}">${esc(s)}</button>`).join('');
const openAssist = EC.openAssist = (open) => { $('#assist').hidden = !open; $('#fab').setAttribute('aria-expanded', String(open)); if (open) { renderChat(); $('#assistText').focus(); } else $('#fab').focus(); };
$('#fab').onclick = () => openAssist($('#assist').hidden); $('#assistClose').onclick = () => openAssist(false);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#assist').hidden && !$('#modalRoot').innerHTML && !$('#popRoot').innerHTML) openAssist(false); });
$('#assistSugg').addEventListener('click', e => { const b = e.target.closest('[data-sugg]'); if (b) { $('#assistText').value = b.dataset.sugg; $('#assistText').focus(); } });
$('#assistText').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#assistForm').requestSubmit(); } });
$('#assistLog').addEventListener('click', async e => {
  const ok = e.target.closest('[data-ok]'), no = e.target.closest('[data-no]'), gl = e.target.closest('[data-golink]');
  if (gl) { EC.ui.planTab = 'plan'; EC.go(gl.dataset.golink); return; }
  const id = ok?.dataset.ok || no?.dataset.no; if (!id) return; const msg = chat.find(m => (m.proposals || []).includes(id)); msg.res = msg.res || {};
  if (no) { msg.res[id] = '已取消'; delete EC.ai.pending[id]; renderChat(); return; }
  const c = EC.cls(), a = EC.ai.pending[id]; if (!c || !a) return; ok.disabled = true; msg.res[id] = '執行中…'; renderChat();
  try { const p = await EC.ai.applyAction(c, a); msg.res[id] = '已完成'; EC.ui.planId = p.id; chat.push({ who: 'bot', mode: 'sys', text: `已建立教案草稿「${p.title}」（${p.mode === 'ai' ? 'Claude AI' : '規則式範本'}），難度 Lv.${p.level}、${EC.sumMinutes(p.timeline)} 分鐘。草稿需經您審核才會成為正式教案。`, link: 'planning' }); }
  catch (err) { msg.res[id] = '失敗：' + (err.message || err); }
  delete EC.ai.pending[id]; renderChat(); EC.render();
});
$('#assistForm').addEventListener('submit', async e => {
  e.preventDefault(); const ta = $('#assistText'), text = ta.value.trim(); if (!text) return; ta.value = '';
  chat.push({ who: 'me', text }); const c = EC.cls();
  if (!c) { chat.push({ who: 'bot', mode: 'sys', text: '請先建立或選擇班級。' }); renderChat(); return; }
  if (/刪除|清除|移除/.test(text)) { chat.push({ who: 'bot', mode: 'sys', text: '刪除資料屬於需要您親自確認的操作，助理不會代為執行。請到對應頁面（班級管理、學習回饋紀錄、智慧備課中心或系統設定中心）操作，系統會再次請您確認。' }); renderChat(); return; }
  if (/寄|傳送給|分享給|e-?mail|上傳到/i.test(text)) { chat.push({ who: 'bot', mode: 'sys', text: '系統不會擅自對外傳送資料。若需分享，請自行下載教案或報告檔案後再寄送。' }); renderChat(); return; }
  if (EC.ai.available('chat')) {
    const m = { who: 'bot', mode: 'ai', text: '', pending: true }; chat.push(m); renderChat();
    try { const r = await EC.ai.chat(c, text, t => { m.text = t; renderChat(); }); m.pending = false; m.text = r.text; m.proposals = r.proposals; }
    catch (err) { const r = EC.ai.ruleChat(c, text); m.pending = false; m.mode = 'rule'; m.text = `Claude AI 暫時無法使用（${err.message}），以下為規則式示範模式回覆：\n\n${r.text}`; m.proposals = r.proposals; }
  } else { const r = EC.ai.ruleChat(c, text); chat.push({ who: 'bot', mode: 'rule', text: r.text, proposals: r.proposals }); }
  renderChat(); EC.renderStatus();
});

/* ---------- 初始化 ---------- */
EC.loadLocal(); EC.applyTheme(); EC.render();
EC.initCaps().then(async () => { const r = await EC.loadCloud(); if (r === 'loaded') EC.applyTheme(); EC.render(); if (!$('#assist').hidden) renderChat(); });
}
