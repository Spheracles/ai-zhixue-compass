/* AI 智學羅盤 — 教學總覽 Dashboard */
{
const EC = window.EC, V = EC.V, { esc, icon, isNum, round, pct, fmtDT, fmtDate, clamp, nowISO } = EC;
const WD = ['日', '一', '二', '三', '四', '五', '六'];
const weekRange = () => { const d = new Date(), day = (d.getDay() + 6) % 7, s = new Date(d); s.setDate(d.getDate() - day); s.setHours(0, 0, 0, 0); const e = new Date(s); e.setDate(s.getDate() + 7); return [s, e]; };
const trendWord = (c) => { const ms = EC.recentFeedback(c, 5).map(f => EC.metricInputs(c, f).understanding); const s = EC.slope(ms); return s === null ? ['資料不足', 'muted'] : s > 1.5 ? ['穩定上升 ↑', 'up'] : s < -1.5 ? ['下降中 ↓', 'down'] : ['大致持平', 'muted']; };
const PRI = { bad: ['優先處理', 'bad'], warn: ['中優先', 'warn'], info: ['建議', 'blue'], ok: ['建議', 'blue'] };

EC.page('dashboard', {
  title: '教學總覽', icon: 'home',
  render() {
    const c = EC.cls(); if (!c) return V.ph('bars', '教學總覽 Dashboard', '掌握班級學習狀況・AI 洞察教學重點・高效率完成備課與教學循環') + V.needClass();
    const fs = EC.sortedFeedback(c), f = fs[fs.length - 1], prev = fs[fs.length - 2], next = EC.nextLessonNo(c), sug = EC.currentSuggestion(c);
    const mi = f ? EC.metricInputs(c, f) : null, mp = prev ? EC.metricInputs(c, prev) : null, theory = !EC.hasPractice(c);
    const plan = c.plans.find(p => p.lessonNo === next && p.status !== 'rejected'), a = c.analyses[0], unit = EC.unitOfLesson(c, next);
    const [ws, we] = weekRange(), weekLessons = c.lessons.filter(l => l.date && new Date(l.date) >= ws && new Date(l.date) < we).sort((x, y) => x.no - y.no);
    const size = Number(c.group.size) || 0, [tw, tk] = trendWord(c), todos = EC.todos(c);
    const tl = plan ? plan.timeline : EC.advise(sug, c).time;
    const sugItems = (a ? a.findings.filter(x => x.level === 'bad' || x.level === 'warn').slice(0, 2).map(x => ({ t: x.title, d: x.finding, lv: x.level, ic: x.level === 'bad' ? 'target' : 'layers' })) : []).concat((a?.strategies || []).slice(0, 3 - Math.min(2, a ? a.findings.filter(x => x.level === 'bad' || x.level === 'warn').length : 0)).map(s => ({ t: '教學策略', d: s, lv: 'info', ic: 'users' })));
    const steps = [['單元規劃', c.course.units.length > 0], ['教案生成', !!plan], ['教材與評量', plan?.status === 'approved'], ['課程發布', !!c.course.published]];
    const stepsDone = steps.filter(s => s[1]).length, curStep = steps.findIndex(s => !s[1]);
    return V.ph('bars', '教學總覽 Dashboard', '掌握班級學習狀況・AI 洞察教學重點・高效率完成備課與教學循環', `<label class="selbox">快速切換班級：<select data-live="quickClass" aria-label="快速切換班級">${EC.liveClasses().map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><span class="badge">${esc(c.semester || '')}</span>`) +
    `<div class="grid gx gx1 mb" style="grid-template-columns:minmax(0,.95fr) minmax(0,2fr)" id="dashTop">
      <div class="card gold" style="padding:0;overflow:hidden"><div class="row nowrap" style="padding:16px 16px 10px;gap:14px;align-items:flex-start"><span class="avatar" style="width:58px;height:58px;background:#29465B;color:#fff;box-shadow:none">${icon('users', 'style="width:28px;height:28px"')}</span><div style="flex:1"><span class="badge demo">${icon('crown')}目前選擇班級</span><h2 style="font-size:20px;margin-top:6px">${esc(c.name)}</h2><p class="small muted" style="margin:0">${esc(c.group.ageGroup || '年齡層未設定')}・${size || '?'} 人 ${V.demo(c)}</p></div></div>
        <div class="row" style="padding:10px 16px 16px;gap:18px;border-top:1px solid var(--line)"><div class="kpi"><span class="lab">${icon('users', 'style="width:14px;height:14px"')} 學生人數</span><b style="font-size:18px">${size || '—'}</b></div><div class="kpi"><span class="lab">${icon('calendar', 'style="width:14px;height:14px"')} 本週課堂</span><b style="font-size:18px">${weekLessons.length} 堂</b></div><div class="kpi"><span class="lab">${icon('trend', 'style="width:14px;height:14px"')} 整體學習趨勢</span><b class="${tk}" style="font-size:16px">${tw}</b></div></div></div>
      <div class="card row" style="gap:18px;align-items:center"><div style="flex:1 1 320px"><span class="badge demo" style="font-size:14px;padding:4px 12px">${icon('book')}今日教學主題</span><h2 style="font-size:clamp(22px,2.4vw,30px);margin:10px 0 6px">${esc(EC.topicFor(c, next))}</h2><p class="muted" style="margin:0">${esc(c.course.domain || c.course.name || '')}｜第 ${next} 堂${unit ? `｜${esc(unit.name)}` : ''}${EC.objectiveFor(c, next) ? `｜目標：${esc(EC.objectiveFor(c, next))}` : ''}</p></div>
        <div class="row nowrap" style="gap:10px"><div class="lvbox"><small>目前難度</small><span class="big">Lv.${c.currentLevel}</span><small>（${EC.LEVELS[c.currentLevel].name}）</small></div><span class="arrow">→</span><div class="lvbox gold"><small>建議難度</small><span class="big">Lv.${sug.level}</span><small>（${EC.ACTION_TXT[sug.action]}）</small></div></div></div>
    </div>` +
    V.strip([
      { icon: 'target', label: '最近一堂課理解度', val: V.num(mi?.understanding), unit: '%', delta: V.delta(mi?.understanding, mp?.understanding), color: isNum(mi?.understanding) && mi.understanding >= 75 ? 'ok' : '', sub: mi ? (mi.compSource === 'teacher' ? '教師評估' : '學生自陳') : '' },
      { icon: 'checksq', label: theory ? '知識應用／測驗' : '實作完成率', val: V.num(theory ? mi?.objective : f?.practice), unit: '%', delta: V.delta(theory ? mi?.objective : f?.practice, theory ? mp?.objective : prev?.practice), sub: !theory && isNum(f?.independent) ? `獨立完成 ${f.independent}%` : '' },
      { icon: 'clipboard', label: '問卷回覆率', val: V.num(f?.validRate), unit: '%', sub: isNum(f?.validRate) && size ? `（${Math.round(f.validRate * size / 100)} / ${size} 人）` : '' },
      { icon: 'users', label: '覺得課程「太難」的學生', val: V.num(f?.hardRatio), unit: '%', color: isNum(f?.hardRatio) && f.hardRatio > c.difficultyConfig.hard ? 'bad' : '', delta: V.delta(f?.hardRatio, prev?.hardRatio, true), sub: isNum(f?.hardRatio) && size ? `（約 ${Math.round(f.hardRatio * size / 100)} / ${size} 人）` : '' },
      { icon: 'clock', label: '最近 AI 分析時間', val: `<span style="font-size:17px">${a ? fmtDT(a.createdAt) : '尚未分析'}</span>`, sub: a ? (a.mode === 'ai' ? 'Claude AI 分析' : '規則式分析') : '' },
    ]) +
    `<div class="grid gx mt" style="grid-template-columns:minmax(0,1.45fr) minmax(0,1fr) minmax(0,1.1fr)" id="dashMid">
      <div class="card">${V.ch('bars', '近期課堂學習表現', '（近 5 堂課）')}${fs.length >= 2 ? `<div class="fig" id="dTrend"></div>${EC.chart.legend([{ name: '理解度' }, { name: theory ? '知識應用' : '實作完成率', color: 'var(--gold-solid)' }])}` : '<div class="empty">至少需要 2 堂課的回饋才能顯示趨勢</div>'}</div>
      <div class="card">${V.ch('trend', '課程難度趨勢')}${c.lessons.length >= 2 ? '<div class="fig sm" id="dLevel" style="min-height:190px"></div>' : '<div class="empty">至少需要 2 堂課紀錄</div>'}<p class="note gold small mt">${icon('bulb', 'style="width:15px;height:15px;vertical-align:-3px"')} 建議：下次教學${sug.level === c.currentLevel ? `維持 Lv.${sug.level}` : `調整為 Lv.${sug.level}`}。${esc(sug.reasons[0] || '')}</p></div>
      <div class="card">${V.ch('spark', 'AI 教學建議', '', `<a href="#analysis" class="small">查看完整分析 →</a>`)}${sugItems.length ? `<div class="stack">${sugItems.map(s => `<div class="row nowrap" style="align-items:flex-start;padding:10px;border:1px solid var(--line);border-radius:12px"><span class="avatar" style="width:36px;height:36px;background:var(--gold-soft);color:var(--gold);box-shadow:none">${icon(s.ic, 'style="width:18px;height:18px"')}</span><div style="flex:1"><div class="row between nowrap"><b>${esc(s.t)}</b><span class="badge ${PRI[s.lv][1]}">${PRI[s.lv][0]}</span></div><p class="small muted" style="margin:2px 0 0">${esc(s.d)}</p></div></div>`).join('')}</div><p class="tiny muted mt">${a ? `${a.mode === 'ai' ? 'Claude AI' : '規則式'}分析｜${fmtDT(a.createdAt)}` : ''}</p>` : `<div class="empty">尚未分析<br><button class="btn sm mt" data-act="runAnalysis">${icon('analysis')}立即分析</button></div>`}</div>
    </div>
    <div class="grid gx mt" style="grid-template-columns:minmax(0,1.2fr) minmax(0,1.1fr) minmax(0,1fr)" id="dashLow">
      <div class="card">${V.ch('calendar', '本週教學安排與時間分配', '', `<a class="small" href="#courses">${icon('pen', 'style="width:14px;height:14px"')} 編輯課程規劃</a>`)}
        <ul class="list">${weekLessons.map(l => `<li><span class="badge">週${WD[new Date(l.date).getDay()]} ${esc(fmtDate(l.date).slice(5))}</span><span style="flex:1">${esc(l.topic || EC.topicFor(c, l.no))}</span>${l.status === 'done' ? '<span class="pill ok">已完成</span>' : '<span class="pill off">待進行</span>'}</li>`).join('')}
        <li><span class="badge blue">下一堂${c.nextLessonAt ? ' ' + esc(c.nextLessonAt.slice(5, 10).replace('-', '/')) : ''}</span><span style="flex:1">第 ${next} 堂｜${esc(EC.topicFor(c, next))}</span><span class="pill warn">待進行</span></li></ul>
        <div class="row nowrap mt" style="gap:14px"><div class="fig sm" id="dDonut" style="width:150px;min-height:150px;flex:none"></div><div style="flex:1">${tl.map(s => `<div class="row between small nowrap" style="padding:2px 0"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${s.color};margin-right:6px"></i>${esc(s.label)}</span><b>${s.minutes} 分</b></div>`).join('')}</div></div></div>
      <div class="card">${V.ch('clipboard', '待辦事項', `（${todos.length + c.todos.filter(t => !t.done).length} 項）`)}
        <ul class="list">${todos.map(([lv, txt, go]) => `<li><span class="dot ${lv}"></span><a href="#${go}" style="color:inherit;flex:1">${esc(txt)}</a><span class="badge ${lv === 'bad' ? 'bad' : lv === 'warn' ? 'warn' : ''}">系統</span></li>`).join('')}
        ${c.todos.map(t => `<li><label class="cbx" style="flex:1"><input type="checkbox" data-act="todoToggle" data-id="${t.id}" ${t.done ? 'checked' : ''}><span style="${t.done ? 'text-decoration:line-through;color:var(--muted)' : ''}">${esc(t.text)}</span></label>${t.due ? `<span class="badge ${!t.done && t.due < EC.isoDay() ? 'bad' : t.done ? 'ok' : 'warn'}">${t.done ? '已完成' : esc(t.due.slice(5).replace('-', '/')) + ' 前'}</span>` : ''}<button class="btn sm ghost" data-act="todoDel" data-id="${t.id}" aria-label="刪除待辦">${icon('x')}</button></li>`).join('')}</ul>
        <div class="row nowrap mt"><label class="vh" for="todoText">新增待辦</label><input id="todoText" type="text" placeholder="新增自訂待辦事項"><label class="vh" for="todoDue">期限</label><input id="todoDue" type="date" style="width:150px"><button class="btn sm" data-act="todoAdd" aria-label="新增待辦">${icon('plus')}</button></div></div>
      <div class="card">${V.ch('book', '課程計畫狀態', '', `<span class="pill ${stepsDone === 4 ? 'ok' : 'warn'}">${stepsDone === 4 ? '已完成' : '進行中'}</span>`)}
        <p class="small" style="margin:0 0 10px"><b>${unit ? esc(unit.name) : esc(c.course.name || '本課程')}</b>${unit ? `（共 ${unit.lessons} 節）` : ''}</p>
        <div class="stepper" style="margin:4px 0 12px">${steps.map(([t, ok], i) => `<div class="st ${ok ? 'done' : i === curStep ? 'on' : ''}" style="min-width:70px;font-size:12.5px"><span class="c" style="width:32px;height:32px">${ok ? icon('check') : i + 1}</span>${t}<span class="tiny">${ok ? '（完成）' : i === curStep ? '（進行中）' : ''}</span></div>`).join('')}</div>
        <div class="row between small"><span>整體備課進度</span><b>${stepsDone * 25}%</b></div><div class="meter gold" style="height:10px"><i style="width:${stepsDone * 25}%"></i></div>
        <p class="tiny muted mt">課程進度：已完成 ${c.lessons.filter(l => l.status === 'done').length} / ${c.course.totalLessons} 堂（${EC.courseProgress(c)}%）｜最後更新 ${fmtDT(c.updatedAt)}</p></div>
    </div>
    <div class="qbar mt"><span class="lab">${icon('spark')}快速操作</span>
      <button class="btn" data-go="feedback">${icon('msg')}<span class="twol">新增課堂回饋<small>記錄學生反應與教學觀察</small></span></button>
      <button class="btn" data-act="runAnalysis">${icon('bars')}<span class="twol">分析學習狀況<small>即時解析理解度與學習風險</small></span></button>
      <button class="btn" data-act="quickPrep">${icon('layers')}<span class="twol">一鍵智慧備課<small>自動生成教案、教材與評量</small></span></button>
      <button class="btn gold" data-act="runDefaultWf">${icon('spark')}<span class="twol">執行完整備課工作流程<small>從回饋到教案，一鍵完成</small></span></button></div>
    <div class="row mt"><button class="btn sm" data-go="planning">${icon('check')}審核今日教案</button><button class="btn sm" data-act="focusSwitch">${icon('switch')}切換班級</button><button class="btn sm" data-go="outcomes">${icon('history')}查看歷史紀錄</button><button class="btn sm" data-act="exportReport">${icon('download')}匯出報告</button></div>`;
  },
  after() {
    const c = EC.cls(); if (!c) return; const fs = EC.recentFeedback(c, 5), $ = id => document.getElementById(id);
    const ms = fs.map(f => EC.metricInputs(c, f));
    EC.chart.line($('dTrend'), { title: '近期課堂學習表現', labels: fs.map(f => fmtDate(f.date).slice(5)), series: [{ name: '理解度', values: ms.map(m => m.understanding) }, { name: '表現', values: ms.map(m => m.perf), color: 'var(--gold-solid)' }], yMin: 40, yTicks: [40, 60, 80, 100], showValues: true, area: true });
    const ls = [...c.lessons].sort((a, b) => a.no - b.no).slice(-6);
    EC.chart.line($('dLevel'), { title: '課程難度趨勢', labels: ls.map(l => `第${l.no}堂`), series: [{ name: '難度', values: ls.map(l => l.level), color: 'var(--blue)' }], yMin: 1, yMax: 5, yTicks: [1, 2, 3, 4, 5], yFmt: v => 'Lv.' + v, vFmt: v => 'Lv.' + v, showValues: true });
    const plan = c.plans.find(p => p.lessonNo === EC.nextLessonNo(c) && p.status !== 'rejected'); const tl = plan ? plan.timeline : EC.advise(EC.currentSuggestion(c), c).time;
    EC.chart.pie($('dDonut'), { title: '本堂時間分配', items: tl.map(s => ({ label: s.label, value: s.minutes, color: s.color })), center: EC.sumMinutes(tl), centerLabel: '分鐘' });
  },
  acts: {
    todoAdd: () => { const c = EC.cls(), t = document.getElementById('todoText').value.trim(); if (!t) { EC.toast('請輸入待辦內容', 'bad'); return; } c.todos.push({ id: EC.uid('todo'), text: t.slice(0, 120), due: document.getElementById('todoDue').value || '', done: false, createdAt: nowISO() }); EC.markDirty(c.id); EC.render(); },
    todoToggle: (el) => { const c = EC.cls(), t = c.todos.find(x => x.id === el.dataset.id); if (t) { t.done = el.checked; EC.markDirty(c.id); EC.render(); } },
    todoDel: (el) => { const c = EC.cls(); c.todos = c.todos.filter(x => x.id !== el.dataset.id); EC.markDirty(c.id); EC.render(); },
  },
  lives: { quickClass: el => EC.switchClass(el.value) },
});
}
