/* AI 智學羅盤 — 學生個別狀況（教師逐堂手動輸入、名冊、追蹤、自訂欄位） */
{
const EC = window.EC, V = EC.V, { esc, icon, isNum, round, clamp, nowISO, uid } = EC;
const TABS = [['quick', '逐堂快速紀錄', 'pen'], ['roster', '學生名冊', 'users'], ['track', '個別追蹤', 'target'], ['tiers', '分層分組', 'layers'], ['fields', '欄位設定', 'gear']];
const FIX = ['att', 'und', 'done', 'part', 'feel', 'hw'];
const lessonNo = c => EC.ui.stuLesson || (() => { const done = c.lessons.filter(l => l.status === 'done').map(l => l.no); return done.length ? Math.max(...done) : 1; })();
const sel = (f, v, sid, extra = '') => `<select data-sf="${f}" data-sid="${sid}" aria-label="${EC.SN[f].label}" ${extra}><option value="">—</option>${EC.SN[f].opts.map(([k, l]) => `<option value="${k}" ${String(v ?? '') === String(k) ? 'selected' : ''}>${esc(f === 'und' ? String(k) : l)}</option>`).join('')}</select>`;
const customInput = (fd, v, sid) => fd.type === 'choice' ? `<select data-cf="${fd.id}" data-sid="${sid}" aria-label="${esc(fd.label)}"><option value="">—</option>${fd.options.map(o => `<option ${v === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`
  : `<input type="${fd.type === 'number' ? 'number' : 'text'}" data-cf="${fd.id}" data-sid="${sid}" value="${esc(v ?? '')}" aria-label="${esc(fd.label)}" style="min-width:${fd.type === 'number' ? 70 : 110}px">`;
const undCls = v => !isNum(v) ? '' : v >= 4 ? 'l4' : v >= 3 ? 'l3' : v >= 2 ? 'l2' : 'l1';

function rosterSetup(c) {
  return `<div class="card">${V.ch('users', '建立學生名冊', '（以座號識別，代號選填）')}
    <p class="small">輸入座號範圍即可快速建立名冊，例如「1-${Number(c.group.size) || 30}」或「1-28,30」。代號可之後再補，建議使用暱稱或代碼，<b>不要輸入身分證字號、電話、地址等個人資料</b>。</p>
    <div class="row mt"><label class="vh" for="seatRange">座號範圍</label><input id="seatRange" type="text" value="1-${Number(c.group.size) || 30}" style="max-width:220px"><button class="btn gold" data-act="stuBulk">${icon('plus')}建立名冊</button><button class="btn" data-act="stuAdd">${icon('user')}逐一新增</button></div></div>`;
}

function quickTab(c) {
  const st = EC.activeStudents(c); if (!st.length) return rosterSetup(c);
  const no = lessonNo(c), F = c.studentFields, ag = EC.studentsToFeedback(c, no), has = c.feedback.find(f => f.lessonNo === no);
  return `<div class="card">${V.ch('pen', `第 ${no} 堂個別紀錄`, esc(EC.topicFor(c, no)), `<div class="row nowrap"><button class="iconbtn" data-act="stuLessonStep" data-d="-1" aria-label="上一堂">${icon('chevl')}</button><label class="vh" for="stuLesson">堂次</label><input id="stuLesson" type="number" min="1" value="${no}" data-live="stuLesson" style="width:72px;text-align:center"><button class="iconbtn" data-act="stuLessonStep" data-d="1" aria-label="下一堂">${icon('chevr')}</button></div>`)}
    <div class="row mb"><button class="btn sm" data-act="stuFillAtt">${icon('check')}未填出缺席設為「出席」</button><button class="btn sm" data-act="stuCopyPrev">${icon('copy')}沿用上一堂的備註與追蹤</button><span class="grow"></span><span class="tiny muted">只填需要的欄位即可，空白欄位不會被當作零分。</span></div>
    <div class="tbl-wrap"><table class="stu-tbl" id="stuGrid"><thead><tr><th>座號／代號</th>${FIX.map(f => `<th>${EC.SN[f].label}</th>`).join('')}${F.map(fd => `<th>${esc(fd.label)}</th>`).join('')}<th>個別備註</th><th>需追蹤</th></tr></thead><tbody>
    ${st.map(s => { const n = EC.noteOf(c, s.id, no) || {}; return `<tr data-row="${s.id}" class="${n.att === 'out' ? 'muted' : ''}"><th scope="row" class="nowrap"><button class="linkbtn" data-act="stuDetail" data-id="${s.id}">${esc(EC.stuName(s))}</button>${s.needs.length ? `<br><span class="tiny muted">${esc(s.needs.slice(0, 2).join('、'))}</span>` : ''}</th>
      ${FIX.map(f => `<td>${sel(f, n[f], s.id)}</td>`).join('')}${F.map(fd => `<td>${customInput(fd, n.custom?.[fd.id], s.id)}</td>`).join('')}
      <td><input type="text" data-sf="note" data-sid="${s.id}" value="${esc(n.note || '')}" maxlength="200" placeholder="觀察、需協助之處…" aria-label="${esc(EC.stuName(s))} 備註" style="min-width:180px"></td>
      <td style="text-align:center"><input type="checkbox" data-sf="follow" data-sid="${s.id}" ${n.follow ? 'checked' : ''} aria-label="${esc(EC.stuName(s))} 需追蹤"></td></tr>`; }).join('')}</tbody></table></div>
    <div class="row between mt"><span class="small muted">已記錄 ${ag.n} / ${ag.size} 人</span><div class="row"><button class="btn" data-act="stuSave">${icon('save')}儲存本堂紀錄</button><button class="btn gold" data-act="stuToFb">${icon('bars')}儲存並彙整為第 ${no} 堂班級回饋</button></div></div>
    ${has ? `<p class="tiny muted mt">第 ${no} 堂已有班級回饋；彙整時只會覆蓋個別紀錄算得出來的欄位。</p>` : ''}</div>`;
}

function rosterTab(c) {
  const all = [...c.students].sort((a, b) => a.seat - b.seat);
  return `<div class="card">${V.ch('users', '學生名冊', `（${EC.activeStudents(c).length} 位在籍）`, `<div class="row"><button class="btn sm" data-act="stuAdd">${icon('plus')}新增學生</button><button class="btn sm" data-act="stuBulkModal">${icon('layers')}依座號批次新增</button><button class="btn sm" data-act="stuExport">${icon('download')}匯出個別紀錄 CSV</button></div>`)}
    ${all.length ? `<div class="tbl-wrap"><table><thead><tr><th class="num">座號</th><th>代號</th><th>分組</th><th>學習需求</th><th class="num">紀錄</th><th class="num">平均理解</th><th class="num">獨立完成</th><th>建議關注</th><th>狀態</th><th>操作</th></tr></thead><tbody>
    ${all.map(s => { const x = EC.studentStats(c, s); return `<tr class="${s.active ? '' : 'muted'}"><td class="num">${s.seat}</td><td>${esc(s.alias || '—')}</td><td>${esc(s.group || '—')}</td><td>${V.chipList(s.needs.slice(0, 3)) || '—'}</td><td class="num">${x.count}</td><td class="num">${isNum(x.avgUnd) ? `<span class="lvl ${undCls(x.avgUnd)}">${x.avgUnd}</span>` : '—'}</td><td class="num">${EC.pct(x.indRate)}</td><td class="tiny">${x.flags.length ? `<span class="pill warn">${x.flags.length} 項</span>` : '—'}</td><td>${s.active ? '<span class="pill ok">在籍</span>' : '<span class="pill off">停用</span>'}</td>
      <td><div class="row nowrap" style="gap:2px"><button class="btn sm ghost" data-act="stuDetail" data-id="${s.id}" aria-label="查看 ${esc(EC.stuName(s))}">${icon('eye')}</button><button class="btn sm ghost" data-act="stuEdit" data-id="${s.id}" aria-label="編輯 ${esc(EC.stuName(s))}">${icon('pen')}</button><button class="btn sm ghost" data-act="stuDel" data-id="${s.id}" aria-label="刪除 ${esc(EC.stuName(s))}" style="color:var(--bad)">${icon('trash')}</button></div></td></tr>`; }).join('')}</tbody></table></div>` : rosterSetup(c)}</div>`;
}

function trackTab(c) {
  const st = EC.activeStudents(c), rows = [];
  st.forEach(s => EC.studentStats(c, s).open.forEach(n => rows.push({ s, n })));
  rows.sort((a, b) => b.n.lessonNo - a.n.lessonNo || a.s.seat - b.s.seat);
  const flagged = st.map(s => ({ s, x: EC.studentStats(c, s) })).filter(o => o.x.flags.length);
  return `<div class="grid g2 gx" style="align-items:start"><div class="card">${V.ch('flag', '待追蹤事項', `（${rows.length}）`)}
    ${rows.length ? `<ul class="list">${rows.map(({ s, n }) => `<li><span style="flex:1"><b>${esc(EC.stuName(s))}</b>｜第 ${n.lessonNo} 堂<br><span class="small">${esc(n.note || [EC.snLabel('und', n.und) && '理解 ' + n.und, EC.snLabel('done', n.done)].filter(Boolean).join('、') || '（未填備註）')}</span></span><button class="btn sm" data-act="stuFollowDone" data-id="${n.id}">${icon('check')}已處理</button></li>`).join('')}</ul>` : '<div class="empty">目前沒有待追蹤事項。在「逐堂快速紀錄」勾選「需追蹤」即可加入。</div>'}</div>
    <div class="card">${V.ch('alert', '建議關注的學生', '（依紀錄自動標示，僅供參考）')}
    ${flagged.length ? `<ul class="list">${flagged.map(({ s, x }) => `<li><span style="flex:1"><b>${esc(EC.stuName(s))}</b><br><span class="small">${esc(x.flags.join('；'))}</span></span><button class="btn sm ghost" data-act="stuDetail" data-id="${s.id}">查看 ›</button></li>`).join('')}</ul>` : '<div class="empty">沒有符合提示條件的學生。</div>'}
    <p class="tiny muted mt">提示條件：連續兩堂理解 ≤ 2 分、近 3 堂 2 堂以上未完成練習、2 次未繳作業或 2 次缺席。系統不做任何心理、醫療或特教判斷。</p></div></div>`;
}

/* 分層分組：依個別紀錄建議，教師可調整後確認 */
function tierDraft(c, fresh) {
  const d = EC.ui.tierDraft;
  if (!fresh && d && d.cid === c.id) return d;
  const recent = (d && d.cid === c.id && d.recent) || c.tiering?.recent || 3, sug = EC.suggestTiers(c, recent), map = {}, scores = {}, flags = {};
  Object.entries(sug.groups).forEach(([k, arr]) => arr.forEach(x => { map[x.sid] = k; scores[x.sid] = x.score; flags[x.sid] = x.flags; }));
  sug.unknown.forEach(x => { map[x.sid] = ''; });
  if (!fresh && c.tiering?.confirmed) Object.entries(c.tiering.groups).forEach(([k, ids]) => ids.forEach(id => { if (id in map) map[id] = k; }));
  return (EC.ui.tierDraft = { cid: c.id, recent, map, scores, flags, at: nowISO() });
}
function tiersTab(c) {
  const st = EC.activeStudents(c); if (!st.length) return rosterSetup(c);
  const d = tierDraft(c), T = c.tiering, cols = [['basic', '#2C7BE5'], ['std', '#C6A26A'], ['adv', '#2E9E6B']];
  const row = s => `<li style="padding:6px 0"><span style="flex:1"><b>${esc(EC.stuName(s))}</b>${isNum(d.scores[s.id]) ? ` <span class="tiny muted">分數 ${d.scores[s.id]}</span>` : ' <span class="tiny muted">無紀錄</span>'}${d.flags[s.id]?.length ? `<br><span class="tiny" style="color:var(--bad)">${esc(d.flags[s.id][0])}</span>` : ''}</span>
    <label class="vh" for="tier-${s.id}">${esc(EC.stuName(s))} 的組別</label><select id="tier-${s.id}" data-live="tierMove" data-sid="${s.id}" style="min-height:34px;padding:2px 6px;font-size:13px"><option value="">不分組</option>${Object.entries(EC.TIERS).map(([k, l]) => `<option value="${k}" ${d.map[s.id] === k ? 'selected' : ''}>${l}</option>`).join('')}</select></li>`;
  return `<div class="card">${V.ch('layers', '依個別紀錄分層分組', T?.confirmed ? `（已於 ${EC.fmtDT(T.confirmedAt)} 確認）` : '（尚未確認）', `<div class="row nowrap"><label class="selbox">依最近<select data-live="tierRecent">${[2, 3, 4, 5].map(n => `<option ${n === d.recent ? 'selected' : ''}>${n}</option>`).join('')}</select>堂</label><button class="btn sm" data-act="tierSuggest">${icon('spark')}重新建議</button></div>`)}
    <p class="small muted" style="margin-top:0">分數＝理解程度（1–5 分換算成 0–100）與練習完成（獨立 100、協助後 60、未完成 10）的平均，覺得太難的堂次扣分。低於 ${EC.TIER_RULE.lo} 分建議基礎組、${EC.TIER_RULE.hi} 分以上建議挑戰組；有「建議關注」提示的學生列入基礎組並安排補救。這只是建議，請依您的觀察調整。</p>
    <div class="grid g3 gx" style="align-items:start">${cols.map(([k, col]) => { const list = st.filter(s => d.map[s.id] === k); return `<div class="card" style="border-top:4px solid ${col};padding:12px 14px"><h3 style="margin:0 0 4px;font-size:16px">${EC.TIERS[k]} <span class="badge">${list.length} 人</span></h3><ul class="list">${list.map(row).join('') || '<li class="tiny muted">（無）</li>'}</ul></div>`; }).join('')}</div>
    ${st.some(s => !d.map[s.id]) ? `<details class="mt"><summary class="small b">未分組（${st.filter(s => !d.map[s.id]).length} 人，多為尚無紀錄）</summary><ul class="list">${st.filter(s => !d.map[s.id]).map(row).join('')}</ul></details>` : ''}
    <div class="row between mt"><span class="small muted">${T?.confirmed ? '確認後產生的教案會標示各組座號，並為建議關注的學生加入補救步驟。' : '確認後，下一次產生教案時會套用分組。'}</span>
    <div class="row">${T?.confirmed ? `<button class="btn" data-act="tierClear">${icon('x')}取消分組</button>` : ''}<button class="btn gold" data-act="tierConfirm">${icon('check')}確認分組並套用到教案</button></div></div></div>`;
}

function fieldsTab(c) {
  return `<div class="grid g2 gx" style="align-items:start"><div class="card">${V.ch('gear', '紀錄欄位')}
    <p class="small">內建欄位：${FIX.map(f => `<span class="chip" style="padding-right:11px">${EC.SN[f].label}</span>`).join(' ')} <span class="chip" style="padding-right:11px">個別備註</span> <span class="chip" style="padding-right:11px">需追蹤</span></p>
    <h4 class="mt">自訂欄位</h4>${c.studentFields.length ? `<ul class="list">${c.studentFields.map(fd => `<li><span style="flex:1"><b>${esc(fd.label)}</b> <span class="tiny muted">${{ text: '文字', number: '數字', choice: '選項：' + esc(fd.options.join('、')) }[fd.type]}</span></span><button class="btn sm ghost" data-act="stuFieldDel" data-id="${fd.id}" style="color:var(--bad)" aria-label="刪除欄位 ${esc(fd.label)}">${icon('trash')}</button></li>`).join('')}</ul>` : '<p class="small muted">尚無自訂欄位。</p>'}
    <div class="form one mt" id="sfForm"><div class="field"><label for="sf-label">欄位名稱</label><input id="sf-label" type="text" maxlength="16" placeholder="例如：上台發表、小組角色、閱讀進度"></div>
      <div class="row nowrap"><div class="field" style="flex:1"><label for="sf-type">類型</label><select id="sf-type"><option value="choice">選項</option><option value="text">文字</option><option value="number">數字</option></select></div><div class="field" style="flex:2"><label for="sf-opts">選項（頓號分隔）</label><input id="sf-opts" type="text" placeholder="有、無"></div></div></div>
    <div class="row end mt"><button class="btn gold sm" data-act="stuFieldAdd">${icon('plus')}新增欄位</button></div></div>
    <div class="card">${V.ch('clock', '保留功能（尚未啟用）')}
    <ul class="list">${[['link', '學生以連結或 QR Code 線上填寫問卷', '需要後端身分驗證與資料隔離'], ['clock', '背景排程（網站關閉時也會執行）', '目前排程只在網站開啟時執行'], ['msg', 'Email 通知', '目前通知只在網站內顯示']].map(([ic, t, d]) => `<li>${icon(ic, 'style="color:var(--muted)"')}<span style="flex:1"><b>${t}</b><br><span class="tiny muted">${d}</span></span><span class="pill off">保留</span></li>`).join('')}</ul>
    <p class="small mt">目前請由老師在「逐堂快速紀錄」依觀察手動輸入每位學生的狀況，並可一鍵彙整為班級回饋，供難度判斷與教案生成使用。</p></div></div>`;
}

EC.page('students', {
  title: '學生個別狀況', icon: 'users',
  render() {
    const c = EC.cls(); if (!c) return V.ph('users', '學生個別狀況', '') + V.needClass();
    const tab = EC.ui.stuTab || 'quick', sm = EC.studentSummary(c), no = lessonNo(c), ag = EC.studentsToFeedback(c, no);
    return V.ph('users', '學生個別狀況', '由老師依課堂觀察逐堂手動記錄每位學生的狀況，追蹤需要協助的學生，並可彙整為班級回饋。學生以座號與代號識別，請勿輸入個人資料。',
      `<label class="selbox">班級：<select data-live="quickClass">${EC.liveClasses().map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`) +
      V.strip([{ icon: 'users', label: '名冊人數', val: sm.total, unit: '人', sub: Number(c.group.size) && sm.total !== Number(c.group.size) ? `班級設定 ${c.group.size} 人` : '' },
        { icon: 'pen', label: `第 ${no} 堂已記錄`, val: ag.n, unit: ` / ${ag.size} 人` },
        { icon: 'bars', label: '理解 4–5 分比例', val: isNum(ag.rec.comprehension) ? ag.rec.comprehension : '<small>—</small>', unit: isNum(ag.rec.comprehension) ? '%' : '' },
        { icon: 'checksq', label: '獨立完成練習', val: isNum(ag.rec.independent) ? ag.rec.independent : '<small>—</small>', unit: isNum(ag.rec.independent) ? '%' : '' },
        { icon: 'flag', label: '待追蹤', val: sm.followOpen.length, unit: '人', color: sm.followOpen.length ? 'warn' : '' },
        { icon: 'alert', label: '建議關注', val: sm.flagged.length, unit: '人', color: sm.flagged.length ? 'bad' : '' }]) +
      `<div class="mt">${V.tabbar(TABS, tab, 'stuTab')}</div><div class="mt">${{ quick: quickTab, roster: rosterTab, track: trackTab, tiers: tiersTab, fields: fieldsTab }[tab](c)}</div>`;
  },
  acts: {
    stuTab: el => { EC.ui.stuTab = el.dataset.tab; EC.render(); },
    tierSuggest: () => { tierDraft(EC.cls(), true); EC.toast('已依最新個別紀錄重新建議分組'); EC.render(); },
    tierConfirm: () => { const c = EC.cls(), d = tierDraft(c), groups = { basic: [], std: [], adv: [] };
      Object.entries(d.map).forEach(([sid, k]) => { if (groups[k]) groups[k].push(sid); });
      if (!groups.basic.length && !groups.std.length && !groups.adv.length) { EC.toast('目前沒有任何學生被分組', 'bad'); return; }
      c.tiering = { confirmed: true, confirmedAt: nowISO(), recent: d.recent, groups }; EC.audit('確認分層分組', `基礎 ${groups.basic.length}、標準 ${groups.std.length}、挑戰 ${groups.adv.length}`, c.id); EC.markDirty(c.id);
      EC.toast('已確認分組，下一次產生的教案會套用', 'ok'); EC.bot?.react('happy', '分組好了！產生教案時我會幫各組安排不同任務。'); EC.render(); },
    tierClear: async () => { const c = EC.cls(); if (!(await EC.confirm('取消分組', '取消後，新產生的教案不再標示分組座號。已產生的教案不受影響。', { okText: '取消分組' }))) return; c.tiering = null; EC.ui.tierDraft = null; EC.markDirty(c.id); EC.render(); },
    stuLessonStep: el => { const c = EC.cls(); collect(c, false); EC.ui.stuLesson = clamp(lessonNo(c) + Number(el.dataset.d), 1, 500); EC.render(); },
    stuBulk: () => bulkAdd(document.getElementById('seatRange').value),
    stuBulkModal: () => EC.modal({ title: '依座號批次新增', body: `<div class="field"><label for="bulkR">座號範圍</label><input id="bulkR" type="text" placeholder="例如 1-30 或 1-28,30"><span class="help">已存在的座號會略過。</span></div>`, foot: '<button class="btn gold" data-s>新增</button>', onMount: m => { m.querySelector('[data-s]').onclick = () => { const v = m.querySelector('#bulkR').value; EC.closeModal(); bulkAdd(v); }; } }),
    stuAdd: () => editModal(EC.cls(), null), stuEdit: el => { const c = EC.cls(); editModal(c, c.students.find(s => s.id === el.dataset.id)); },
    stuDel: async el => { const c = EC.cls(), s = c.students.find(x => x.id === el.dataset.id), n = c.studentNotes.filter(x => x.sid === s.id).length;
      if (!(await EC.confirm('刪除學生', `刪除「${esc(EC.stuName(s))}」及其 ${n} 筆個別紀錄？無法復原。<br>若只是轉出，建議改用「編輯 › 停用」保留紀錄。`, { okText: '刪除', danger: true }))) return;
      c.students = c.students.filter(x => x !== s); c.studentNotes = c.studentNotes.filter(x => x.sid !== s.id); EC.audit('刪除學生', EC.stuName(s), c.id); EC.markDirty(c.id); EC.render(); },
    stuDetail: el => detailModal(EC.cls(), el.dataset.id),
    stuSave: () => { const c = EC.cls(), k = collect(c, true); EC.toast(`已儲存第 ${lessonNo(c)} 堂 ${k} 位學生的紀錄`, 'ok'); EC.bot?.set('happy', 2000); EC.render(); EC.R.fireEvent('onStudentNote'); },
    stuToFb: async () => { const c = EC.cls(), no = lessonNo(c); collect(c, true); const ag = EC.studentsToFeedback(c, no);
      if (!ag.n) { EC.toast('本堂尚無可彙整的紀錄（至少需填理解、練習、參與或難度感受其中一項）', 'bad'); EC.render(); return; }
      const parts = [['理解 4–5 分', ag.rec.comprehension], ['獨立完成', ag.rec.independent], ['實作完成', ag.rec.practice], ['積極參與', ag.rec.participation], ['覺得太困難', ag.rec.hardRatio], ['資料涵蓋率', ag.rec.validRate]].map(([l, v]) => `${l}：${isNum(v) ? v + '%' : '未知'}`).join('<br>');
      if (!(await EC.confirm(`彙整為第 ${no} 堂班級回饋`, `依 ${ag.n} 位學生的紀錄計算：<br>${parts}${c.feedback.find(f => f.lessonNo === no) ? '<br><br>第 ' + no + ' 堂已有回饋，上列有數值的欄位會覆蓋舊值。' : ''}`, { okText: '寫入班級回饋' }))) return;
      const rec = { ...ag.rec }; Object.keys(rec).forEach(k => { if (rec[k] === null) delete rec[k]; });
      await EC.saveFeedback(c, rec); EC.audit('個別紀錄彙整為班級回饋', `第 ${no} 堂，${ag.n} 人`, c.id); EC.toast(`已寫入第 ${no} 堂班級回饋`, 'ok'); EC.bot?.react('happy', `第 ${no} 堂的個別紀錄已彙整成班級回饋。`); EC.render(); },
    stuFillAtt: () => { document.querySelectorAll('#stuGrid select[data-sf="att"]').forEach(s => { if (!s.value) s.value = 'in'; }); },
    stuCopyPrev: () => { const c = EC.cls(), no = lessonNo(c); if (no <= 1) { EC.toast('沒有上一堂', 'bad'); return; } let k = 0;
      document.querySelectorAll('#stuGrid tr[data-row]').forEach(tr => { const p = EC.noteOf(c, tr.dataset.row, no - 1); if (!p) return; const nt = tr.querySelector('[data-sf="note"]'), fl = tr.querySelector('[data-sf="follow"]'); if (p.follow && !p.followDone) { fl.checked = true; k++; } if (!nt.value && p.note && p.follow && !p.followDone) nt.value = p.note; });
      EC.toast(k ? `已帶入 ${k} 位尚未處理的追蹤事項` : '上一堂沒有未處理的追蹤事項'); },
    stuFollowDone: el => { const c = EC.cls(), n = c.studentNotes.find(x => x.id === el.dataset.id); n.followDone = true; n.updatedAt = nowISO(); EC.markDirty(c.id); EC.render(); },
    stuFieldAdd: () => { const c = EC.cls(), label = document.getElementById('sf-label').value.trim(), type = document.getElementById('sf-type').value, options = document.getElementById('sf-opts').value.split(/[、,，]/).map(s => s.trim()).filter(Boolean);
      if (!label) { EC.toast('請輸入欄位名稱', 'bad'); return; } if (type === 'choice' && options.length < 2) { EC.toast('選項欄位至少需要兩個選項', 'bad'); return; }
      if (c.studentFields.length >= 8) { EC.toast('自訂欄位最多 8 個', 'bad'); return; }
      c.studentFields.push({ id: uid('sf'), label, type, options: type === 'choice' ? options.slice(0, 10) : [] }); EC.audit('新增個別紀錄欄位', label, c.id); EC.markDirty(c.id); EC.toast(`已新增欄位「${label}」`, 'ok'); EC.render(); },
    stuFieldDel: async el => { const c = EC.cls(), fd = c.studentFields.find(x => x.id === el.dataset.id); if (!(await EC.confirm('刪除欄位', `刪除「${esc(fd.label)}」？已填寫的內容也會一併移除。`, { okText: '刪除', danger: true }))) return;
      c.studentFields = c.studentFields.filter(x => x !== fd); c.studentNotes.forEach(n => { if (n.custom) delete n.custom[fd.id]; }); EC.markDirty(c.id); EC.render(); },
    stuExport: () => { const c = EC.cls(), F = c.studentFields, rows = [['座號', '代號', '堂次', '日期', ...FIX.map(f => EC.SN[f].label), ...F.map(f => f.label), '備註', '需追蹤', '已處理']];
      [...c.studentNotes].sort((a, b) => a.lessonNo - b.lessonNo).forEach(n => { const s = c.students.find(x => x.id === n.sid); if (!s) return; rows.push([s.seat, s.alias, n.lessonNo, n.date, ...FIX.map(f => f === 'und' ? (n.und ?? '') : EC.snLabel(f, n[f])), ...F.map(f => n.custom?.[f.id] ?? ''), n.note, n.follow ? '是' : '', n.followDone ? '是' : '']); });
      EC.download(`學生個別紀錄_${c.code || 'class'}_${EC.isoDay()}.csv`, EC.toCSV(rows), '個別紀錄 CSV'); },
  },
  lives: {
    tierMove: el => { const d = tierDraft(EC.cls()); d.map[el.dataset.sid] = el.value; EC.render(); },
    tierRecent: el => { const d = tierDraft(EC.cls()); d.recent = Number(el.value); tierDraft(EC.cls(), true); EC.render(); },
    stuLesson: el => { const c = EC.cls(); collect(c, false); EC.ui.stuLesson = clamp(Number(el.value) || 1, 1, 500); EC.render(); document.getElementById('stuLesson')?.focus(); } },
});

/* 讀取表格並寫入（silent=false 時切換堂次前自動保存已輸入內容） */
function collect(c, manual) {
  const grid = document.getElementById('stuGrid'); if (!grid) return 0; const no = lessonNo(c); let k = 0;
  grid.querySelectorAll('tr[data-row]').forEach(tr => { const sid = tr.dataset.row, v = { custom: {} };
    FIX.forEach(f => { const x = tr.querySelector(`[data-sf="${f}"]`).value; v[f] = f === 'und' ? (x === '' ? null : Number(x)) : x; });
    v.note = tr.querySelector('[data-sf="note"]').value.trim().slice(0, 200); v.follow = tr.querySelector('[data-sf="follow"]').checked;
    tr.querySelectorAll('[data-cf]').forEach(i => { v.custom[i.dataset.cf] = i.type === 'number' ? (i.value === '' ? '' : Number(i.value)) : i.value.trim(); });
    const before = EC.noteOf(c, sid, no); if (!before && !EC.hasNoteContent({ ...v })) return;
    if (before && v.follow && !before.follow) v.followDone = false;
    EC.upsertNote(c, sid, no, v); if (EC.hasNoteContent(EC.noteOf(c, sid, no))) k++; });
  EC.markDirty(c.id); if (manual) EC.audit('儲存學生個別紀錄', `第 ${no} 堂，${k} 人`, c.id);
  return k;
}
function bulkAdd(txt) {
  const c = EC.cls(), seats = EC.parseSeatRange(txt); if (!seats.length) { EC.toast('請輸入正確的座號範圍，例如 1-30', 'bad'); return; }
  const have = new Set(c.students.map(s => s.seat)); let k = 0;
  seats.forEach(seat => { if (have.has(seat)) return; c.students.push({ id: uid('stu'), seat, alias: '', group: '', needs: [], note: '', active: true, createdAt: nowISO(), updatedAt: nowISO() }); k++; });
  EC.audit('建立學生名冊', `${k} 人`, c.id); EC.markDirty(c.id); EC.toast(k ? `已新增 ${k} 位學生` : '這些座號都已存在', k ? 'ok' : ''); EC.render();
}
function editModal(c, s) {
  const isNew = !s; s = s || { seat: (Math.max(0, ...c.students.map(x => x.seat)) + 1), alias: '', group: '', needs: [], note: '', active: true };
  EC.modal({ title: isNew ? '新增學生' : `編輯 ${EC.stuName(s)}`, body: `<div class="form" id="stuForm">
    <div class="field"><label for="su-seat" class="req">座號</label><input id="su-seat" type="number" min="1" max="999" value="${s.seat}"></div>
    <div class="field"><label for="su-alias">代號／暱稱（選填）</label><input id="su-alias" type="text" maxlength="20" value="${esc(s.alias)}" placeholder="例如：小安、A07"><span class="help">請勿輸入身分證字號、電話、地址或 Email。</span></div>
    <div class="field"><label for="su-group">分組（選填）</label><input id="su-group" type="text" maxlength="20" value="${esc(s.group)}"></div>
    <div class="field"><label for="su-active">狀態</label><select id="su-active"><option value="1" ${s.active ? 'selected' : ''}>在籍</option><option value="0" ${s.active ? '' : 'selected'}>停用（轉出等，保留紀錄）</option></select></div>
    <div class="field full"><span class="lab">學習需求標籤</span>${V.chipsInput('stuNeeds', s.needs, '輸入後按 Enter，或點下方建議')}<div class="row" style="gap:4px;margin-top:6px">${EC.NEEDS_PRESET.map(t => `<button type="button" class="btn sm ghost" data-need="${esc(t)}">＋${esc(t)}</button>`).join('')}</div></div>
    <div class="field full"><label for="su-note">長期備註（選填）</label><textarea id="su-note" rows="3" maxlength="300">${esc(s.note)}</textarea></div></div>`,
    foot: `<button class="btn gold" data-s>${icon('check')}儲存</button>`, onMount: m => {
      m.querySelectorAll('[data-need]').forEach(b => b.onclick = () => { const box = m.querySelector('[data-chips="stuNeeds"]'), inp = box.querySelector('[data-chipadd]'); if (V.readChips(m, 'stuNeeds').includes(b.dataset.need)) return; inp.value = b.dataset.need; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
      m.querySelector('[data-s]').onclick = () => { const seat = Math.round(Number(m.querySelector('#su-seat').value)), alias = m.querySelector('#su-alias').value.trim();
        if (!(seat >= 1)) { EC.toast('請輸入座號', 'bad'); return; } if (c.students.find(x => x.seat === seat && x.id !== s.id && x.active)) { EC.toast(`座號 ${seat} 已存在`, 'bad'); return; }
        if (EC.piiInText(alias)) { EC.toast('代號疑似含有個人資料（電話、Email 或身分證字號），請改用暱稱或代碼', 'bad'); return; }
        const v = { seat, alias, group: m.querySelector('#su-group').value.trim(), active: m.querySelector('#su-active').value === '1', needs: V.readChips(m, 'stuNeeds'), note: m.querySelector('#su-note').value.trim(), updatedAt: nowISO() };
        if (isNew) c.students.push({ id: uid('stu'), createdAt: nowISO(), ...v }); else Object.assign(s, v);
        EC.audit(isNew ? '新增學生' : '編輯學生', `${seat} 號`, c.id); EC.markDirty(c.id); EC.closeModal(); EC.render(); }; } });
}
function detailModal(c, id) {
  const s = c.students.find(x => x.id === id); if (!s) return; const x = EC.studentStats(c, s), F = c.studentFields;
  EC.modal({ title: `${EC.stuName(s)}｜個別紀錄`, wide: true, body: `<div class="row" style="gap:6px">${s.group ? `<span class="badge">分組：${esc(s.group)}</span>` : ''}${V.chipList(s.needs)}</div>${s.note ? `<p class="small mt">${esc(s.note)}</p>` : ''}
    ${x.flags.length ? `<div class="note warn small mt">建議關注：${esc(x.flags.join('；'))}</div>` : ''}
    <div class="grid g3 mt">${[['紀錄堂數', x.count, '堂'], ['平均理解', isNum(x.avgUnd) ? x.avgUnd : '—', '/ 5'], ['獨立完成率', isNum(x.indRate) ? x.indRate : '—', isNum(x.indRate) ? '%' : '']].map(([l, v, u]) => `<div class="card" style="padding:10px"><span class="tiny muted">${l}</span><br><b style="font-size:20px">${v}</b> <span class="tiny">${u}</span></div>`).join('')}</div>
    <div class="fig sm mt" id="stuTrend" style="min-height:170px"></div>
    ${x.notes.length ? `<div class="tbl-wrap mt"><table><thead><tr><th class="num">堂次</th>${FIX.map(f => `<th>${EC.SN[f].label}</th>`).join('')}${F.map(f => `<th>${esc(f.label)}</th>`).join('')}<th>備註</th><th>追蹤</th></tr></thead><tbody>${x.notes.slice().reverse().map(n => `<tr><td class="num">${n.lessonNo}</td>${FIX.map(f => `<td class="tiny">${f === 'und' ? (isNum(n.und) ? `<span class="lvl ${undCls(n.und)}">${n.und}</span>` : '—') : esc(EC.snLabel(f, n[f]) || '—')}</td>`).join('')}${F.map(f => `<td class="tiny">${esc(n.custom?.[f.id] ?? '—')}</td>`).join('')}<td class="tiny" style="max-width:240px">${esc(n.note || '—')}</td><td class="tiny">${n.follow ? (n.followDone ? '已處理' : '<span class="pill warn">待追蹤</span>') : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty mt">尚無個別紀錄</div>'}`,
    foot: `<button class="btn" data-e>${icon('pen')}編輯學生資料</button>`, onMount: m => {
      m.querySelector('[data-e]').onclick = () => { EC.closeModal(); editModal(c, s); };
      const und = x.notes.filter(n => isNum(n.und)); if (und.length >= 2) EC.chart.line(m.querySelector('#stuTrend'), { title: '理解程度變化', labels: und.map(n => `第${n.lessonNo}堂`), series: [{ name: '理解（1–5）', values: und.map(n => n.und) }], yMax: 5, yMin: 0, yTicks: [0, 1, 2, 3, 4, 5], showValues: true });
      else m.querySelector('#stuTrend').innerHTML = '<p class="tiny muted">至少兩堂有理解程度紀錄後才會顯示趨勢圖。</p>'; } });
}
}
