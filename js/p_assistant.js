/* AI 智學羅盤 — AI 助理頁面（AnA. 介紹與 3D 模型、自動化排程管理、執行紀錄、使用說明） */
{
const EC = window.EC, V = EC.V, R = EC.R, { esc, icon, fmtDT, nowISO } = EC;
const EXAMPLES = {
  help: ['如何記錄每位學生的狀況？', '教學難度是怎麼決定的？', '教案可以匯出成 Word 或簡報嗎？', '學生可以用 QR Code 填問卷嗎？'],
  agent: ['3 號今天理解 2 分、需要協助，要追蹤', '請幫我降低下一堂課的難度', '根據上一堂課的回饋，完成今天的備課', '帶我去學生個別狀況'],
  routine: ['每天早上 7 點半提醒我要追蹤的學生', '每週五下午 4 點分析本週回饋並產生週報', '每堂課前一天幫我產生教案草稿', '每週一早上 8 點提醒我備份'],
};
const GALLERY = [['calm', '平靜'], ['smile', '微笑'], ['confused', '困惑'], ['surprise', '驚喜'], ['happy', '開心'], ['relax', '放鬆'], ['walk', '走路'], ['wave', '揮手'], ['project', '投影數據'], ['tool', '伸出工具夾']];
const scopeCs = r => r.scope === 'all' ? EC.liveClasses() : [EC.cls()].filter(Boolean);

EC.page('assistant', {
  title: 'AI 助理', icon: 'bot',
  render() {
    const rs = EC.S.routines, logs = EC.S.routineLog, on = rs.filter(r => r.enabled).length, ai = EC.ai.available('chat'), nm = EC.bot.name();
    return V.ph('bot', `AI 助理 ${esc(EC.ANA_FULL)}｜${esc(nm)}`, '用自然語言詢問網站使用方法、請助理代為執行操作，或排定自動化流程，減少重複的手續。會修改資料的動作都會先請您確認。',
      `<button class="btn gold" data-act="botOpen">${icon('msg')}和 ${esc(nm)} 對話</button>`) +
      `<div class="grid gx" style="grid-template-columns:minmax(0,1.05fr) minmax(0,2fr);align-items:start">
        <div class="card bot-hero"><div class="ana-hero" id="anaHero" title="拖曳可旋轉"><canvas id="anaHeroCv" aria-label="AnA. 的 3D 模型，可拖曳旋轉" role="img"></canvas><img class="ana-hero-fb" data-bot="full" src="${EC.bot.src(EC.bot.state)}" alt="AI 助理 ${esc(nm)}" hidden><span class="hint">拖曳可旋轉 360°</span></div>
          <h3 style="margin:6px 0 0">${esc(EC.ANA_FULL)} <span class="muted" style="font-weight:500">${esc(EC.ANA_GREEK)}</span></h3>
          <p class="small" style="margin:2px 0 6px">暱稱 <b>${esc(nm)}</b><span class="badge ${ai ? 'ai' : 'rule'}" style="margin-left:8px;vertical-align:1px">${ai ? 'Claude AI' : '規則式示範模式'}</span></p>
          <p class="small muted">${ai ? '由 Claude AI 理解您的問題，並透過網站內建工具查詢、提出操作與排程。' : '目前無法連線 Claude AI，助理以規則辨識固定句型：使用說明、學生紀錄、頁面導覽與排程都可以使用。'}</p>
          <div class="row" style="justify-content:center;gap:4px">${[['calm', '平靜'], ['smile', '微笑'], ['confused', '困惑'], ['surprise', '驚喜'], ['happy', '開心'], ['relax', '放鬆'], ['walk', '走路'], ['wave', '揮手'], ['project', '投影數據'], ['tool', '工具夾']].map(([k, l]) => `<button type="button" class="btn sm ghost" data-act="botPose" data-k="${k}">${l}</button>`).join('')}</div>
          <div class="field mt"><label for="botName">暱稱</label><div class="row nowrap"><input id="botName" type="text" maxlength="10" value="${esc(nm)}"><button class="btn sm" data-act="botRename">更名</button></div></div>
          <div class="field"><label for="botRender">呈現方式</label><select id="botRender" data-live="botRender"><option value="3d" ${(EC.S.bot.render || '3d') === '3d' ? 'selected' : ''}>3D 模型（像素風，可轉身）</option><option value="2d" ${EC.S.bot.render === '2d' ? 'selected' : ''}>2D 像素圖</option></select></div>
          <div class="row"><button class="btn sm" data-act="botResetPos">${icon('undo')}把 ${esc(nm)} 移回右下角</button></div>
          <p class="tiny muted">${esc(nm)} 可以用滑鼠或手指拖曳到頁面任何位置，位置會記住；鍵盤可用方向鍵移動、Home 回到右下角。</p>
          <label class="switch mt"><input type="checkbox" data-live="botPref" data-k="greet" ${EC.S.bot.greet !== false ? 'checked' : ''}><span>開啟網站時打招呼並提醒待辦</span></label>
          <label class="switch"><input type="checkbox" data-live="botPref" data-k="idleSleep" ${EC.S.bot.idleSleep !== false ? 'checked' : ''}><span>閒置 3 分鐘後進入放鬆模式</span></label>
          <details class="mt"><summary class="small b">表情與動作一覽</summary><div class="bot-gallery">${GALLERY.map(([k, l]) => `<button type="button" data-act="botPose" data-k="${k}" title="${l}"><img src="${EC.bot.src(k)}" alt="" loading="lazy"><span>${l}</span></button>`).join('')}</div><p class="tiny muted mt">原始 2D 三視圖（設計參考）</p><div class="bot-gallery views">${[['front', '正面'], ['side', '側面'], ['back', '背面']].map(([k, l]) => `<figure><img src="img/bot/${k}.png" alt="${l}" loading="lazy"><figcaption>${l}</figcaption></figure>`).join('')}</div></details>
        </div>
        <div class="stack">
          <div class="grid g3 gx">${[['help', '問使用方法', '用一般句子問功能在哪、怎麼操作，助理會回答並帶您前往。'], ['agent', '代為執行', '記錄學生狀況、調整難度、產生教案、執行分析，確認後由助理完成。'], ['routine', '自動化排程', '一句話建立每天、每週、課前或事件後自動執行的工作。']].map(([k, t, d]) => `<div class="card">${V.ch({ help: 'help', agent: 'wand', routine: 'clock' }[k], t)}<p class="small muted">${d}</p><div class="stack" style="gap:6px">${EXAMPLES[k].map(x => `<button class="btn sm ghost ask" data-act="botAsk" data-q="${esc(x)}">「${esc(x)}」</button>`).join('')}</div></div>`).join('')}</div>
          <div class="card">${V.ch('clock', '自動化排程', `（${on} / ${rs.length} 啟用）`, `<button class="btn sm gold" data-act="rtNew">${icon('plus')}新增排程</button>`)}
            <div class="row mb"><label class="vh" for="rtNL">用一句話建立排程</label><input id="rtNL" type="text" placeholder="用一句話建立，例如：每週五下午 4 點產生教學週報" style="flex:1 1 260px"><button class="btn sm" data-act="rtParse">${icon('spark')}整理成排程</button></div>
            ${rs.length ? `<div class="tbl-wrap"><table><thead><tr><th>排程</th><th>時間</th><th>工作</th><th>範圍</th><th>上次執行</th><th>下次執行</th><th>啟用</th><th>操作</th></tr></thead><tbody>${rs.map(r => `<tr class="${r.enabled ? '' : 'muted'}"><td><b>${esc(r.name)}</b>${r.createdBy === 'assistant' ? '<br><span class="tiny muted">由 AI 助理建立</span>' : ''}</td><td class="tiny">${esc(R.describeWhen(r.when))}</td><td class="tiny">${r.tasks.map(k => esc(R.TASKS[k])).join('<br>')}</td><td class="tiny">${r.scope === 'all' ? '所有班級' : '目前班級'}</td><td class="tiny">${r.lastRun ? fmtDT(r.lastRun) : '—'}</td><td class="tiny">${esc(R.nextRun(r, new Date(), scopeCs(r)))}</td>
              <td><label class="switch"><input type="checkbox" data-live="rtToggle" data-id="${r.id}" ${r.enabled ? 'checked' : ''} aria-label="啟用 ${esc(r.name)}"><span class="vh">啟用</span></label></td>
              <td><div class="row nowrap" style="gap:2px"><button class="btn sm ghost" data-act="rtRun" data-id="${r.id}" aria-label="立即執行 ${esc(r.name)}" title="立即執行">${icon('play')}</button><button class="btn sm ghost" data-act="rtEdit" data-id="${r.id}" aria-label="編輯 ${esc(r.name)}">${icon('pen')}</button><button class="btn sm ghost" data-act="rtDel" data-id="${r.id}" aria-label="刪除 ${esc(r.name)}" style="color:var(--bad)">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table></div>`
              : '<div class="empty">還沒有排程。可以按「新增排程」，或直接用一句話告訴 AI 助理。</div>'}
            <p class="tiny muted mt">${icon('alert', 'style="width:13px;height:13px;vertical-align:-2px"')} 排程在網站開啟時執行（每分鐘檢查一次）；網站關閉期間錯過的時間，會在下次開啟時補執行一次。背景執行與 Email 通知為保留功能，尚未啟用。</p></div>
          <div class="card">${V.ch('list', '執行紀錄', `（最近 ${Math.min(logs.length, 20)} 筆）`, logs.length ? `<button class="btn sm ghost" data-act="rtClearLog">清除紀錄</button>` : '')}
            ${logs.length ? `<ul class="list">${logs.slice(0, 20).map(l => `<li style="align-items:flex-start"><span class="dot ${l.status === 'partial' ? 'bad' : l.alerts ? 'warn' : 'ok'}" style="margin-top:7px"></span><span style="flex:1"><b class="small">${esc(l.name)}</b> <span class="tiny muted">${fmtDT(l.at)}・${{ manual: '手動', event: '事件', schedule: '排程' }[l.reason] || ''}</span><br>${l.lines.map(x => `<span class="tiny">• ${esc(x)}</span>`).join('<br>')}</span>${l.report ? `<button class="btn sm" data-act="rtReport" data-id="${l.id}">${icon('download')}週報</button>` : ''}</li>`).join('')}</ul>` : '<div class="empty">尚無執行紀錄</div>'}</div>
        </div></div>`;
  },
  after() {
    const cv = document.getElementById('anaHeroCv'), box = document.getElementById('anaHero'); if (!cv) return;
    EC.anaHero = (EC.S.bot.render || '3d') === '3d' && EC.ana3d ? EC.ana3d.mount(cv, { pixel: 3, pitch: .18 }) : null;
    if (!EC.anaHero) { cv.hidden = true; box.querySelector('.ana-hero-fb').hidden = false; box.querySelector('.hint').hidden = true; return; }
    EC.anaHero.set(EC.bot.state); let d = null, yaw = 0, auto = setInterval(() => { if (!d && EC.anaHero && cv.isConnected) { yaw += .02; EC.anaHero.setYaw(yaw); } else if (!cv.isConnected) clearInterval(auto); }, 50);
    box.addEventListener('pointerdown', e => { d = { x: e.clientX, y0: yaw }; try { box.setPointerCapture(e.pointerId); } catch (er) {} });
    box.addEventListener('pointermove', e => { if (!d) return; yaw = d.y0 + (e.clientX - d.x) / 60; EC.anaHero.setYaw(yaw); });
    const up = () => { d = null; }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  },
  acts: {
    botResetPos: () => EC.ana?.reset(),
    botOpen: () => EC.openAssist(true),
    botAsk: el => { EC.openAssist(true); const ta = document.getElementById('assistText'); ta.value = el.dataset.q; document.getElementById('assistForm').requestSubmit(); },
    botPose: el => { EC.bot.set(el.dataset.k, 2500); },
    botRename: () => { const v = document.getElementById('botName').value.trim().slice(0, 10); if (!v) { EC.toast('請輸入名稱', 'bad'); return; } EC.S.bot.name = v; EC.markDirty(); EC.render(); EC.bot.react('happy', `從現在起叫我「${v}」！`); const t = document.getElementById('anaTag'); if (t) t.textContent = v; },
    rtNew: () => editModal(null),
    rtEdit: el => editModal(EC.S.routines.find(r => r.id === el.dataset.id)),
    rtParse: () => { const t = document.getElementById('rtNL').value.trim(); if (!t) { EC.toast('請輸入一句描述', 'bad'); return; } const p = R.parse(t);
      if (!p.ok) { EC.bot.react('confused'); EC.toast('看不出要執行的工作，請在句子中說明要提醒、分析、產生教案、週報或備份', 'bad'); return; }
      editModal(p.routine, p.notes); },
    rtRun: async el => { const r = EC.S.routines.find(x => x.id === el.dataset.id); EC.bot.set('tool'); const done = EC.busy(`執行「${r.name}」中…`);
      try { const log = await R.run(r, 'manual'); EC.bot.react(log.alerts ? 'surprise' : 'happy'); EC.toast(`「${r.name}」已執行`, log.status === 'partial' ? 'bad' : 'ok'); } finally { done(); } EC.render(); },
    rtDel: async el => { const r = EC.S.routines.find(x => x.id === el.dataset.id); if (!(await EC.confirm('刪除排程', `刪除排程「${esc(r.name)}」？`, { okText: '刪除', danger: true }))) return; EC.S.routines = EC.S.routines.filter(x => x !== r); EC.audit('刪除自動化排程', r.name); EC.markDirty(); EC.render(); },
    rtClearLog: async () => { if (!(await EC.confirm('清除執行紀錄', '清除所有排程執行紀錄（含週報）？', { okText: '清除', danger: true }))) return; EC.S.routineLog = []; EC.markDirty(); EC.render(); },
    rtReport: el => { const l = EC.S.routineLog.find(x => x.id === el.dataset.id); EC.download(`教學週報_${l.at.slice(0, 10)}.md`, l.report, '週報'); },
  },
  lives: {
    rtToggle: el => { const r = EC.S.routines.find(x => x.id === el.dataset.id); r.enabled = el.checked; r.updatedAt = nowISO(); EC.markDirty(); EC.render(); },
    botPref: el => { EC.S.bot[el.dataset.k] = el.checked; EC.markDirty(); },
    botRender: el => { EC.S.bot.render = el.value; EC.markDirty(); EC.ana?.mountModel(); EC.ana?.mountStage(); EC.render(); EC.renderChat?.(); EC.bot.set(EC.bot.state); },
  },
});

function editModal(r0, notes = []) {
  const isNew = !r0 || !EC.S.routines.includes(r0), r = R.make(r0 ? JSON.parse(JSON.stringify(r0)) : {}), w = r.when;
  EC.modal({ title: isNew ? '新增自動化排程' : `編輯排程「${r.name}」`, wide: true, body: `${notes.length ? `<div class="note warn small">${esc(notes.join('；'))}，請確認下方設定。</div>` : ''}
    <div class="form" id="rtForm"><div class="field full"><label for="rt-name">名稱</label><input id="rt-name" type="text" maxlength="40" value="${esc(r.name)}" placeholder="例如：每週教學週報"></div>
    <div class="field"><label for="rt-type">什麼時候執行</label><select id="rt-type">${Object.entries(R.WHEN).map(([k, l]) => `<option value="${k}" ${w.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field" data-w="daily weekly"><label for="rt-time">時間</label><input id="rt-time" type="time" value="${esc(w.time)}"></div>
    <fieldset class="field full" data-w="daily weekly"><legend>星期</legend><div class="checks">${R.DAYS.map((d, i) => `<label class="check"><input type="checkbox" name="rt-day" value="${i}" ${(w.days || []).includes(i) ? 'checked' : ''}>週${d}</label>`).join('')}</div></fieldset>
    <div class="field" data-w="beforeLesson"><label for="rt-hb">課前幾小時</label><input id="rt-hb" type="number" min="1" max="72" value="${w.hoursBefore || 12}"><span class="help">依班級設定的「下一堂課時間」計算</span></div>
    <div class="field" data-w="event"><label for="rt-ev">事件</label><select id="rt-ev">${Object.entries(R.EVENTS).map(([k, l]) => `<option value="${k}" ${w.event === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <fieldset class="field full"><legend>要執行的工作</legend><div class="checks">${Object.entries(R.TASKS).map(([k, l]) => `<label class="check"><input type="checkbox" name="rt-task" value="${k}" ${r.tasks.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}</div><span class="help">產生教案只會建立草稿，仍需您審核；難度需要確認時不會自動產生。</span></fieldset>
    <div class="field"><label for="rt-scope">範圍</label><select id="rt-scope"><option value="active" ${r.scope !== 'all' ? 'selected' : ''}>目前班級</option><option value="all" ${r.scope === 'all' ? 'selected' : ''}>所有班級</option></select></div></div>`,
    foot: `<button class="btn gold" data-s>${icon('check')}${isNew ? '建立排程' : '儲存'}</button>`, onMount: m => {
      const sync = () => { const t = m.querySelector('#rt-type').value; m.querySelectorAll('[data-w]').forEach(x => { x.hidden = !x.dataset.w.split(' ').includes(t); }); };
      m.querySelector('#rt-type').onchange = sync; sync();
      m.querySelector('[data-s]').onclick = () => { try {
        const v = R.validate({ ...r, name: m.querySelector('#rt-name').value.trim(), scope: m.querySelector('#rt-scope').value, tasks: [...m.querySelectorAll('[name=rt-task]:checked')].map(i => i.value),
          when: { type: m.querySelector('#rt-type').value, time: m.querySelector('#rt-time').value, days: [...m.querySelectorAll('[name=rt-day]:checked')].map(i => Number(i.value)), hoursBefore: Number(m.querySelector('#rt-hb').value), event: m.querySelector('#rt-ev').value }, updatedAt: nowISO() });
        if (v.when.type === 'daily' && !v.when.days.length) v.when.days = [0, 1, 2, 3, 4, 5, 6];
        if (isNew) { v.createdAt = nowISO(); EC.S.routines.push(v); } else Object.assign(r0, v);
        EC.audit(isNew ? '建立自動化排程' : '修改自動化排程', R.describe(v)); EC.markDirty(); EC.closeModal(); EC.render(); EC.bot.react('happy', isNew ? `排程「${v.name}」建立好了！` : ''); EC.toast(isNew ? '已建立排程' : '已儲存排程', 'ok');
      } catch (e) { EC.toast(e.message, 'bad'); } }; } });
}
}
