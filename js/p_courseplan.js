/* AI 智學羅盤 — 課程規劃中心：規劃整門課（單元、每堂主題與活動、分層任務、在地情境、評量），可下載完整 PPT 與 Word */
{
const EC = window.EC, V = EC.V, { esc, icon, nowISO, isNum, clamp } = EC;
const F = [
  { k: 'title', l: '課程名稱', t: 'text', req: 1, ph: '例如：生活中的資料分析、AI 工具入門', full: 1 },
  { k: 'domain', l: '科目領域', t: 'text', ph: '例如：數學、資訊科技' },
  { k: 'ageGroup', l: '對象年齡層', t: 'select', o: ['國小', '國中', '高中職', '大專', '成人', '高齡（65 歲以上）', '混齡'] },
  { k: 'baseline', l: '知識基礎', t: 'select', o: ['零基礎', '初階', '中等', '進階', '程度不一'] },
  { k: 'size', l: '人數', t: 'number', min: 1, max: 500 },
  { k: 'lessons', l: '總堂數', t: 'number', min: 1, max: 40 },
  { k: 'minutes', l: '每堂分鐘', t: 'number', min: 15, max: 480 },
  { k: 'mode', l: '授課方式', t: 'select', o: ['實體', '線上', '混合式'] },
  { k: 'network', l: '網路條件', t: 'select', o: ['穩定網路', '一般網路', '網路不穩定', '無網路'] },
];
const F2 = [
  { k: 'goals', l: '課程目標（每行一個，可留空）', t: 'textarea', full: 1, ph: '例如：能用試算表整理生活中的資料' },
  { k: 'units', l: '單元或主題（每行一個，可留空）', t: 'textarea', full: 1, ph: '可寫「單元名稱｜堂數」，例如：\n認識資料｜2\n圖表製作｜3\n成果發表｜1', help: '堂數不寫時會自動平均分配；每行剛好一堂時會直接當作每堂主題。' },
];
const F3 = [
  { k: 'assessment', l: '評量方式', t: 'multi', o: ['隨堂測驗', '實作作品', '口頭問答', '課後問卷', '專題報告', '同儕互評'], full: 1 },
  { k: 'tiered', l: '每堂安排分層任務（基礎／標準／挑戰）', t: 'switch', full: 1 },
  { k: 'instruction', l: '其他需求（選填）', t: 'textarea', full: 1, ph: '例如：每堂最後 10 分鐘留給學生發表；避免使用付費軟體' },
];
const draft = () => EC.ui.cpInput || (EC.ui.cpInput = EC.newCoursePlanInput(null));
const cur = () => (EC.S.coursePlans || []).find(x => x.id === EC.ui.cpId) || null;

function formCard() {
  const d = draft(), cs = EC.liveClasses();
  return `<div class="card" id="cpForm">${V.ch('pen', '規劃條件')}
    <div class="field"><label for="cpCls">參考班級（選填）</label><div class="row nowrap"><select id="cpCls" style="flex:1"><option value="">不使用班級資料</option>${cs.map(c => `<option value="${c.id}" ${d.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><button class="btn sm" type="button" data-act="cpFromClass">帶入</button></div>
      <span class="help">帶入班級的對象、環境、課綱、地域背景；確認過的分層分組會一起寫進簡報（以座號標示）。</span></div>
    <h4 class="mt">課程基本資料</h4>${V.form(F, d, 'cp')}
    <h4 class="mt">目標與內容</h4>${V.form(F2, d, 'cp2', 'one')}
    <h4 class="mt">地域與學生背景</h4><p class="tiny muted" style="margin:0 0 6px">只填您實際了解的情況；在地例子會直接用在舉例與作業中。</p>${V.form(EC.LOCALE_FIELDS, d.locale, 'cpl')}
    <h4 class="mt">教學設計</h4>${V.form(F3, d, 'cp3', 'one')}
    <button class="btn gold mt" style="width:100%" data-act="cpGen">${icon('spark')}產生課程規劃</button>
    <p class="tiny muted" style="margin:6px 0 0">${EC.ai.available('plan') ? '由 Claude AI 撰寫內容；堂數與每堂時間由程式校正。' : '目前為規則式示範模式：依您填寫的條件套用範本產生，不是即時 AI。'}</p></div>`;
}
function readForm() {
  const r = document.getElementById('cpForm'), d = draft();
  const a = V.collect(r.querySelector('[data-form="cp"]'), F), b = V.collect(r.querySelector('[data-form="cp2"]'), F2), c3 = V.collect(r.querySelector('[data-form="cp3"]'), F3), lo = V.collect(r.querySelector('[data-form="cpl"]'), EC.LOCALE_FIELDS);
  Object.assign(d, a, b, c3, { locale: { ...d.locale, ...lo }, classId: r.querySelector('#cpCls').value });
  d.lessons = clamp(Math.round(Number(d.lessons) || 8), 1, 40); d.minutes = clamp(Math.round(Number(d.minutes) || 50), 15, 480); d.size = Number(d.size) || null;
  return d;
}
function resultView(cp) {
  const p = cp.plan, inp = cp.input, cls = inp.classId && EC.S.classes.find(c => c.id === inp.classId), g = cls && EC.tierSeats(cls);
  const PAL = ['#2C7BE5', '#C6A26A', '#2E9E6B', '#8A6A2F', '#5B6873', '#142D40', '#E8871E'];
  return `<div class="card">${V.ch('book', esc(p.title), `<span class="badge ${cp.mode === 'ai' ? 'ai' : 'rule'}">${cp.mode === 'ai' ? 'Claude AI' : '規則式範本'}</span>`)}
      <p class="small" style="margin-top:0">${esc(p.overview)}</p>
      <div class="row" style="gap:6px">${[`共 ${p.lessons.length} 堂`, `每堂 ${inp.minutes} 分鐘`, inp.ageGroup, inp.baseline, inp.mode, EC.hasLocale(inp.locale) ? '地域：' + EC.localeLabel(inp.locale) : ''].filter(Boolean).map(t => `<span class="badge">${esc(t)}</span>`).join('')}</div>
      <p class="tiny muted">${esc(cp.note)}｜${EC.fmtDT(cp.updatedAt)}</p>
      <div class="row mt" style="gap:8px"><button class="btn gold" data-act="cpPptx">${icon('download')}下載完整簡報（PPTX）</button><button class="btn" data-act="cpDocx">${icon('download')}下載 Word</button><button class="btn" data-act="cpCardsAll">${icon('layers')}全部教學圖卡（ZIP）</button>
        <label class="switch" style="margin-left:4px"><input type="checkbox" data-live="cpSlides" ${inp.teachingSlides ? 'checked' : ''}><span>簡報加入每堂上課用投影片</span></label></div>
      <div class="row mt" style="gap:8px"><label class="selbox">套用到班級：<select id="cpApplyCls">${EC.liveClasses().map(c => `<option value="${c.id}" ${inp.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><button class="btn sm" data-act="cpApply">${icon('check')}寫入課綱</button>
        <span class="grow"></span><button class="btn sm ghost" data-act="cpDel" style="color:var(--bad)">${icon('trash')}刪除</button></div></div>
    <div class="grid g2 gx mt" style="align-items:start">
      <div class="card">${V.ch('target', '課程目標')}<ol class="small" style="margin:0;padding-left:1.3em;line-height:1.8">${p.goals.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
      <div class="card">${V.ch('users', '學習者輪廓')}<ul class="small" style="margin:0;padding-left:1.2em;line-height:1.8">${p.audience.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
    <div class="card mt">${V.ch('layers', '課程地圖')}<div class="cp-map">${p.units.map((u, i) => `<div class="cp-unit" style="border-top-color:${PAL[i % PAL.length]}"><span class="tiny muted">單元 ${i + 1}</span><b>${esc(u.name)}</b><span class="tiny">第 ${u.from}${u.to > u.from ? `–${u.to}` : ''} 堂</span></div>`).join('<span class="cp-arrow" aria-hidden="true">›</span>')}</div></div>
    <div class="card mt">${V.ch('list', '每堂規劃', '（點開查看流程、分層任務與在地情境）')}
      ${p.lessons.map(l => `<details class="cp-les"><summary><span class="cp-no">${l.no}</span><span style="flex:1;min-width:0"><b>${esc(l.topic)}</b><br><span class="tiny muted">${esc(l.unit)}｜${esc(l.objective)}</span></span><span class="badge">Lv.${l.level}</span></summary>
        <div class="cp-body"><div class="cp-flow">${l.flow.map((f, k) => `<span style="flex:${f.minutes};background:${PAL[k % PAL.length]}" title="${esc(f.label)} ${f.minutes} 分"></span>`).join('')}</div>
          <ul class="small" style="margin:6px 0;padding-left:1.2em;line-height:1.7">${l.flow.map(f => `<li><b>${esc(f.label)}</b>（${f.minutes} 分）：${esc(f.activity)}</li>`).join('')}</ul>
          ${l.localExample ? `<p class="small"><span class="badge" style="background:#E3F3EA;color:#1D6B47">在地情境</span> ${esc(l.localExample)}</p>` : ''}
          ${inp.tiered ? `<div class="grid g3 gx" style="gap:8px">${[['basic', '基礎組', '#2C7BE5'], ['std', '標準組', '#C6A26A'], ['adv', '挑戰組', '#2E9E6B']].map(([k, t, col]) => `<div class="cp-tier" style="border-left-color:${col}"><b class="small">${t}</b>${g ? `<span class="tiny muted"> 座號 ${g[k].join('、') || '—'}</span>` : ''}<br><span class="small">${esc(l.tiers[k])}</span></div>`).join('')}</div>` : ''}
          <p class="small" style="margin:8px 0 0">檢核：${esc(l.assessment)}｜作業：${esc(l.homework)}${l.materials?.length ? `｜準備：${esc(l.materials.join('、'))}` : ''}</p>
          <div class="row end"><button class="btn sm" data-act="cpCards" data-no="${l.no}">${icon('layers')}教學圖卡</button><button class="btn sm" data-act="cpEdit" data-no="${l.no}">${icon('pen')}編輯這堂</button></div></div></details>`).join('')}</div>
    <div class="grid g2 gx mt" style="align-items:start">
      ${p.localization.length ? `<div class="card">${V.ch('target', '在地化與語言支持')}<ul class="small" style="margin:0;padding-left:1.2em;line-height:1.8">${p.localization.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${p.tiering.length ? `<div class="card">${V.ch('layers', '分層教學')}<ul class="small" style="margin:0;padding-left:1.2em;line-height:1.8">${p.tiering.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${g ? `<p class="tiny muted">目前分組（${esc(cls.name)}）：基礎 ${g.basic.length}、標準 ${g.std.length}、挑戰 ${g.adv.length} 人</p>` : ''}</div>` : ''}
      <div class="card">${V.ch('checksq', '評量規劃')}<p class="small" style="margin:0"><b>形成性</b>：${esc(p.assessment.formative.join('、'))}<br><b>總結性</b>：${esc(p.assessment.summative.join('、'))}<br><span class="tiny muted">比重：平時 ${p.assessment.weights.formative ?? 40}%、總結 ${p.assessment.weights.summative ?? 40}%、專題 ${p.assessment.weights.project ?? 10}%、態度 ${p.assessment.weights.attitude ?? 10}%</span></p></div>
      <div class="card">${V.ch('alert', '資源與備案')}<ul class="small" style="margin:0;padding-left:1.2em;line-height:1.8">${[...p.resources.map(x => '準備：' + x), ...p.risks].map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;
}

EC.page('courseplan', {
  title: '課程規劃中心', icon: 'book',
  render() {
    const list = EC.S.coursePlans || [], cp = cur();
    return V.ph('book', '課程規劃中心', '輸入對象、堂數、目標與地域背景，規劃整門課的單元、每堂主題與活動、分層任務、在地情境與評量，並下載完整的 PowerPoint 簡報與 Word 文件。',
      list.length ? `<label class="selbox">已存規劃：<select data-live="cpPick"><option value="">（新規劃）</option>${list.map(x => `<option value="${x.id}" ${x.id === EC.ui.cpId ? 'selected' : ''}>${esc(x.plan.title)}｜${x.plan.lessons.length} 堂</option>`).join('')}</select></label>` : '') +
      `<div class="grid gx cp-grid" style="align-items:start">${formCard()}<div id="cpResult">${cp ? resultView(cp) : `<div class="card"><div class="empty" style="padding:40px 16px">${icon('book', 'style="width:36px;height:36px;color:var(--gold-solid)"')}<p class="b" style="margin:10px 0 4px">還沒有課程規劃</p><p class="small muted">在左側填寫條件，按「產生課程規劃」。可以先選一個參考班級並按「帶入」。</p></div></div>`}</div></div>`;
  },
  acts: {
    cpFromClass: () => { const id = document.getElementById('cpCls').value, c = EC.S.classes.find(x => x.id === id); if (!c) { EC.toast('請先選擇班級', 'bad'); return; } EC.ui.cpInput = EC.newCoursePlanInput(c); EC.toast(`已帶入「${c.name}」的資料`, 'ok'); EC.render(); },
    cpGen: async () => { const d = readForm(); if (!d.title.trim()) { EC.toast('請填寫課程名稱', 'bad'); return; }
      EC.bot?.set('project'); const done = EC.busy(EC.ai.available('plan') ? 'Claude AI 正在規劃課程…' : '正在產生課程規劃…');
      try { const cp = await EC.generateCoursePlan(EC.clone(d)); EC.ui.cpId = cp.id; EC.toast(`已產生「${cp.plan.title}」共 ${cp.plan.lessons.length} 堂`, 'ok'); EC.bot?.react('happy', '課程規劃好了！可以直接下載完整簡報。'); }
      catch (e) { EC.toast('產生失敗：' + (e.message || e), 'bad'); EC.bot?.set('confused', 2000); } finally { done(); }
      EC.render(); const r = document.getElementById('cpResult'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
    cpPptx: async () => { const cp = cur(), done = EC.busy('產生 PowerPoint 中…'); try { await EC.download(`課程規劃_${cp.plan.title.replace(/[\\/:*?"<>|]/g, '')}.pptx`, await EC.exportCoursePPTX(cp, { teachingSlides: !!cp.input.teachingSlides }), '簡報'); } catch (e) { EC.toast('PPTX 匯出失敗：' + e.message, 'bad'); } finally { done(); } },
    cpDocx: async () => { const cp = cur(), done = EC.busy('產生 Word 檔中…'); try { await EC.download(`課程規劃_${cp.plan.title.replace(/[\\/:*?"<>|]/g, '')}.docx`, await EC.partsDOCX(EC.coursePlanParts(cp)), 'Word'); } catch (e) { EC.toast('Word 匯出失敗：' + e.message, 'bad'); } finally { done(); } },
    cpApply: async () => { const cp = cur(), c = EC.S.classes.find(x => x.id === document.getElementById('cpApplyCls').value); if (!c) return;
      if (!(await EC.confirm('寫入課綱', `把「${esc(cp.plan.title)}」的 ${cp.plan.lessons.length} 堂主題與目標、單元、每堂時間${EC.hasLocale(cp.input.locale) ? '、地域背景' : ''}寫入「${esc(c.name)}」？<br>原本的課綱會被取代（課程版本紀錄會留下這次變更）。`, { okText: '寫入' }))) return;
      EC.applyCoursePlanToClass(cp, c); EC.toast(`已寫入「${c.name}」的課綱`, 'ok'); EC.render(); },
    cpDel: async () => { const cp = cur(); if (!(await EC.confirm('刪除課程規劃', `刪除「${esc(cp.plan.title)}」？`, { okText: '刪除', danger: true }))) return; EC.S.coursePlans = EC.S.coursePlans.filter(x => x !== cp); EC.ui.cpId = null; EC.markDirty(); EC.render(); },
    cpEdit: el => editLesson(cur(), Number(el.dataset.no)),
    cpCards: el => { const cp = cur(), l = cp.plan.lessons.find(x => x.no === Number(el.dataset.no)); EC.openCards(EC.cardsFromCourseLesson(cp, l), `${cp.plan.title.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 20)}_第${l.no}堂`, `${cp.plan.title}｜第 ${l.no} 堂 ${l.topic}`); },
    cpCardsAll: async () => { const cp = cur(), done = EC.busy('正在繪製全部教學圖卡…');
      try { const Z = await EC.loadVendor('zip'), z = new Z(), base = cp.plan.title.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 20);
        for (const l of cp.plan.lessons) { const specs = EC.cardsFromCourseLesson(cp, l); for (let i = 0; i < specs.length; i++) { const cv = await EC.renderCard(specs[i], i, specs.length, `${cp.plan.title}｜第 ${l.no} 堂 ${l.topic}`); z.file(`第${String(l.no).padStart(2, '0')}堂/${String(i + 1).padStart(2, '0')}_${specs[i].label}.png`, await new Promise(r => cv.toBlob(r, 'image/png'))); } }
        await EC.download(`${base}_全部教學圖卡.zip`, await z.generateAsync({ type: 'blob', mimeType: 'application/zip' }), '教學圖卡'); }
      catch (e) { EC.toast('圖卡產生失敗：' + e.message, 'bad'); } finally { done(); } },
  },
  lives: {
    cpPick: el => { EC.ui.cpId = el.value || null; const cp = cur(); if (cp) EC.ui.cpInput = EC.clone(cp.input); EC.render(); },
    cpSlides: el => { const cp = cur(); cp.input.teachingSlides = el.checked; EC.markDirty(); },
  },
});
function editLesson(cp, no) {
  const l = cp.plan.lessons.find(x => x.no === no); if (!l) return;
  EC.modal({ title: `編輯第 ${no} 堂`, wide: true, body: `<div class="form" id="cpLes">
    <div class="field"><label for="le-topic">主題</label><input id="le-topic" type="text" value="${esc(l.topic)}"></div><div class="field"><label for="le-unit">單元</label><input id="le-unit" type="text" value="${esc(l.unit)}"></div>
    <div class="field full"><label for="le-obj">學習目標</label><input id="le-obj" type="text" value="${esc(l.objective)}"></div>
    <div class="field"><label for="le-lv">難度</label><select id="le-lv">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${l.level === n ? 'selected' : ''}>${EC.lvLabel(n)}</option>`).join('')}</select></div><div class="field"><label for="le-ex">在地情境</label><input id="le-ex" type="text" value="${esc(l.localExample)}"></div>
    <div class="field full"><label for="le-flow">課堂流程（每行「活動｜分鐘｜說明」）</label><textarea id="le-flow" rows="6">${esc(l.flow.map(f => `${f.label}｜${f.minutes}｜${f.activity}`).join('\n'))}</textarea><span class="help">分鐘總和會自動校正為每堂 ${cp.input.minutes} 分鐘。</span></div>
    <div class="field full"><label for="le-b">基礎組任務</label><input id="le-b" type="text" value="${esc(l.tiers.basic)}"></div><div class="field full"><label for="le-s">標準組任務</label><input id="le-s" type="text" value="${esc(l.tiers.std)}"></div><div class="field full"><label for="le-a">挑戰組任務</label><input id="le-a" type="text" value="${esc(l.tiers.adv)}"></div>
    <div class="field full"><label for="le-as">檢核</label><input id="le-as" type="text" value="${esc(l.assessment)}"></div><div class="field full"><label for="le-hw">作業</label><input id="le-hw" type="text" value="${esc(l.homework)}"></div></div>`,
    foot: `<button class="btn gold" data-s>${icon('check')}儲存</button>`, onMount: m => { m.querySelector('[data-s]').onclick = () => {
      const g = id => m.querySelector(id).value.trim();
      const flow = g('#le-flow').split('\n').map(r => r.split(/[｜|]/)).filter(a => a[0] && a[0].trim()).map(a => ({ label: a[0].trim().slice(0, 30), minutes: Math.max(1, Number(a[1]) || 5), activity: (a.slice(2).join('｜') || '').trim() }));
      if (!flow.length) { EC.toast('課堂流程至少要有一項', 'bad'); return; }
      Object.assign(l, { topic: g('#le-topic') || l.topic, unit: g('#le-unit') || l.unit, objective: g('#le-obj'), level: Number(g('#le-lv')), localExample: g('#le-ex'), tiers: { basic: g('#le-b'), std: g('#le-s'), adv: g('#le-a') }, assessment: g('#le-as'), homework: g('#le-hw'),
        flow: EC.fixTimeline(flow.map((f, k) => ({ ...f, key: 'f' + k })), Number(cp.input.minutes) || 50).map(({ label, minutes, activity }) => ({ label, minutes, activity })) });
      const names = [...new Set(cp.plan.lessons.map(x => x.unit))]; cp.plan.units = names.map(n => { const ls = cp.plan.lessons.filter(x => x.unit === n).map(x => x.no); return { name: n, from: Math.min(...ls), to: Math.max(...ls) }; });
      cp.updatedAt = nowISO(); EC.audit('編輯課程規劃', `${cp.plan.title} 第 ${no} 堂`); EC.markDirty(); EC.closeModal(); EC.render(); }; } });
}
}
