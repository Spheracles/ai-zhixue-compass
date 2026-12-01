/* AI 智學羅盤 — 課堂教學：課堂進度與紀錄 */
{
const EC = window.EC, V = EC.V, { esc, icon, fmtDate, ent, nowISO } = EC;
EC.page('lessons', {
  title: '課堂進度與紀錄', icon: 'monitor',
  render() {
    const c = EC.cls(); if (!c) return V.ph('monitor', '課堂進度與紀錄', '') + V.needClass();
    const total = Math.max(c.course.totalLessons, c.course.syllabus.length, ...c.lessons.map(l => l.no), 1), next = EC.nextLessonNo(c);
    const rows = [...Array(total)].map((_, i) => { const no = i + 1; return { no, l: c.lessons.find(x => x.no === no), f: c.feedback.find(x => x.lessonNo === no), p: c.plans.find(x => x.lessonNo === no && x.status !== 'rejected'), u: EC.unitOfLesson(c, no) }; });
    const plan = c.plans.find(p => p.lessonNo === next && p.status !== 'rejected');
    return V.ph('monitor', '課堂進度與紀錄', '執行教學、標記課堂完成、記錄課堂狀況；完成後可直接輸入學習回饋。', `<button class="btn" data-act="addLessonRecord">${icon('plus')}新增課堂紀錄</button>`) +
    `<div class="grid gx mb" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)"><div class="card gold">${V.ch('play', '下一堂課', c.nextLessonAt ? esc(c.nextLessonAt) : '')}<h2 style="font-size:24px">第 ${next} 堂｜${esc(EC.topicFor(c, next))}</h2><p class="muted">${EC.objectiveFor(c, next) ? '目標：' + esc(EC.objectiveFor(c, next)) : ''}</p>
      ${plan ? `<div class="row">${V.status(plan.status)} ${V.lvl(plan.level)}<span class="small muted">${c.environment.duration} 分鐘</span></div><div class="mt">${V.timeline(plan.timeline)}</div>` : '<p class="note warn small">尚未備課。</p>'}
      <div class="row mt">${plan ? `<button class="btn" data-act="openPlan" data-id="${plan.id}">${icon('eye')}查看教案</button>` : `<button class="btn gold" data-act="quickPrep">${icon('spark')}一鍵智慧備課</button>`}<button class="btn gold" data-act="completeLesson" data-no="${next}">${icon('check')}本堂課已完成</button></div></div>
      <div class="card">${V.ch('gauge', '目前教學難度')}<p>${V.lvl(c.currentLevel)} ${esc(EC.LEVELS[c.currentLevel].name)}：${esc(EC.LEVELS[c.currentLevel].desc)}</p><label class="field"><span class="lab">教師手動設定目前難度</span><select id="setLevelSel">${EC.lvOpts.map(([v, l]) => `<option value="${v}" ${Number(v) === c.currentLevel ? 'selected' : ''}>${l}</option>`).join('')}</select></label><button class="btn mt" data-act="setCurrentLevel">套用</button><p class="tiny muted mt">之後的調整建議請到「教學難度調節中心」確認。</p></div></div>
    <div class="card">${V.ch('list', '課綱與歷史教學進度', `完成 ${c.lessons.filter(l => l.status === 'done').length} / ${c.course.totalLessons} 堂`)}<div class="tbl-wrap"><table><thead><tr><th class="num">堂次</th><th>單元</th><th>主題</th><th>狀態</th><th>日期</th><th>難度</th><th>回饋</th><th>教案</th><th>操作</th></tr></thead><tbody>
    ${rows.map(({ no, l, f, p, u }) => `<tr class="${no === next ? 'sel' : ''}"><td class="num">${no}</td><td class="tiny">${esc(u?.name || '—')}</td><td>${esc(EC.topicFor(c, no))}${EC.objectiveFor(c, no) ? `<div class="tiny muted">${esc(EC.objectiveFor(c, no))}</div>` : ''}</td><td>${l?.status === 'done' ? '<span class="pill ok">已完成</span>' : p ? '<span class="pill warn">已備課</span>' : '<span class="pill off">未開始</span>'}</td><td>${l ? fmtDate(l.date) : '—'}</td><td>${l ? V.lvl(l.level) : '—'}</td><td>${f ? '<span class="badge ok">已輸入</span>' : '—'}</td><td>${p ? V.status(p.status) : '—'}</td>
    <td><div class="row nowrap" style="gap:4px">${l?.status !== 'done' ? `<button class="btn sm" data-act="completeLesson" data-no="${no}">標記完成</button>` : `<button class="btn sm" data-act="reopenLesson" data-no="${no}">取消完成</button>`}<button class="btn sm" data-act="feedbackFor" data-no="${no}">回饋</button>${p ? `<button class="btn sm" data-act="openPlan" data-id="${p.id}">教案</button>` : ''}</div></td></tr>`).join('')}</tbody></table></div></div>`;
  },
  acts: {
    setCurrentLevel: async () => { const c = EC.cls(), lv = Number(document.getElementById('setLevelSel').value); if (lv === c.currentLevel) return; if (!(await EC.confirm('變更目前難度', `將目前教學難度由 Lv.${c.currentLevel} 改為 Lv.${lv}？此為教師手動決定，會記錄於歷史紀錄。`))) return; EC.audit('教師手動設定難度', `Lv.${c.currentLevel} → Lv.${lv}`, c.id); c.currentLevel = lv; EC.markDirty(c.id); EC.render(); },
    addLessonRecord: () => { const c = EC.cls(), no = EC.nextLessonNo(c);
      EC.modal({ title: '新增課堂紀錄', body: `<div class="form"><div class="field"><label for="lrNo">堂次</label><input id="lrNo" type="number" min="1" value="${no}"></div><div class="field"><label for="lrDate">日期</label><input id="lrDate" type="date" value="${EC.isoDay()}"></div><div class="field full"><label for="lrNotes">備註</label><textarea id="lrNotes"></textarea></div></div>`, foot: '<button class="btn" data-c2>取消</button><button class="btn gold" data-s>新增並標記完成</button>',
        onMount: m => { m.querySelector('[data-c2]').onclick = EC.closeModal; m.querySelector('[data-s]').onclick = () => { const n = Number(m.querySelector('#lrNo').value); if (!n || n < 1) { EC.toast('請輸入堂次', 'bad'); return; } let l = c.lessons.find(x => x.no === n); if (!l) { l = ent('les', { no: n, topic: EC.topicFor(c, n), level: c.currentLevel, planId: null }); c.lessons.push(l); } Object.assign(l, { date: m.querySelector('#lrDate').value, notes: m.querySelector('#lrNotes').value, status: 'done' }); EC.audit('新增課堂紀錄', `第 ${n} 堂`, c.id); EC.markDirty(c.id); EC.closeModal(); EC.render(); EC.runTrigger(c, 'onLessonComplete'); }; } }); },
    completeLesson: (el) => { const c = EC.cls(), no = Number(el.dataset.no); let l = c.lessons.find(x => x.no === no); const p = c.plans.find(x => x.lessonNo === no && x.status === 'approved');
      if (!l) { l = ent('les', { no, topic: EC.topicFor(c, no), planId: p?.id || null }); c.lessons.push(l); }
      Object.assign(l, { status: 'done', date: l.date || EC.isoDay(), level: p ? p.level : (l.level || c.currentLevel) }); c.currentLevel = l.level; EC.audit('完成課堂', `第 ${no} 堂（Lv.${l.level}）`, c.id); EC.markDirty(c.id); EC.toast(`第 ${no} 堂已標記完成，請記得輸入學習回饋`, 'ok'); EC.render(); EC.runTrigger(c, 'onLessonComplete'); },
    reopenLesson: (el) => { const c = EC.cls(), l = c.lessons.find(x => x.no === Number(el.dataset.no)); if (l) { l.status = 'planned'; EC.audit('取消完成課堂', `第 ${l.no} 堂`, c.id); EC.markDirty(c.id); EC.render(); } },
    feedbackFor: (el) => { const c = EC.cls(), no = Number(el.dataset.no), f = c.feedback.find(x => x.lessonNo === no); if (f) EC.editFbModal(c, f); else { EC.ui.fbFocus = 'manual'; EC.ui.fbLesson = no; EC.go('feedback'); } },
    openPlan: (el) => { EC.ui.planId = el.dataset.id; EC.ui.planEdit = false; EC.ui.planTab = 'content'; EC.go('planning'); },
  },
});
}
