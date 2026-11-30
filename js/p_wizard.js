/* AI 智學羅盤 — 首次使用引導精靈（6 步驟） */
{
const EC = window.EC, V = EC.V, { esc, icon, nowISO, clamp } = EC;
const STEPS = ['教師基本設定', '教學環境設定', '學生群體設定', '課程設定', '自動化偏好', '完成確認'];
const STYLE_OPTS = [{ v: '啟發提問', label: '探究引導', desc: '以問題探究與實作，引導學生主動思考與發現', icon: 'bulb' }, { v: '結構化講解', label: '概念講解', desc: '結構化講解核心概念，建立扎實基礎', icon: 'users' }, { v: '實例導向', label: '實作應用', desc: '結合情境與實作活動，強化概念應用', icon: 'wrench' }, { v: '循序漸進', label: '混合式', desc: '講解 × 探究 × 實作，依單元彈性搭配', icon: 'flow' }];
const MODE_OPTS = [{ v: '實體', label: '實體授課', desc: '教室面對面', icon: 'users' }, { v: '線上', label: '線上同步', desc: '視訊即時授課', icon: 'monitor' }, { v: '混合式', label: '混成教學', desc: '實體＋線上', icon: 'layers' }];
EC.wiz = null;
const start = () => { const c0 = EC.normalizeClass({}), T = EC.S.teacher;
  EC.wiz = { step: 1, teacher: { ...T }, teaching: { format: '講述＋實作', style: '啟發提問', pacing: '依學習成效彈性調整', goals: '', assessment: ['隨堂測驗', '課後問卷'] },
    env: { ...c0.environment }, group: { ...c0.group, size: 30, ageGroup: '', baseline: '中等', abilityDist: '常態分布', digital: '基本操作', motivation: '中', interaction: '普通' },
    course: { ...c0.course, syllabusText: '', name: '', units: [], keywords: [] }, className: '', semester: EC.defaultSemester(), auto: { ...EC.S.settings.automation }, demo: !EC.S.classes.length }; };
EC.wizardStart = start;
const W = () => EC.wiz || (start(), EC.wiz);

const summary = (w) => { const done = Math.min(6, w.step - 1);
  const rows = [['user', '教師類型', w.teacher.type], ['layers', '授課領域', (w.teacher.domain || []).join('、')], ['env', '教學環境', w.className ? `${w.className}・${w.group.size || '?'} 人（${w.env.mode}）` : ''], ['users', '學生年齡層', w.group.ageGroup], ['bars', '初始課程難度', w.course.initialLevel ? EC.lvLabel(Number(w.course.initialLevel)) : ''], ['book', '課程範圍', (w.course.units || []).map(u => u.name).join('、') || w.course.name]];
  return `<div class="card mb">${V.ch('clipboard', '設定摘要', '', `<span class="badge ok">${icon('check')}已完成 ${done} / 6</span>`)}<dl class="sumtbl">${rows.map(([ic, k, v]) => `<dt>${icon(ic)}${k}</dt><dd>${v ? esc(v) : '<span class="muted">尚未設定</span>'}</dd>`).join('')}</dl></div>
  <div class="card">${V.ch('spark', '未來的 AI 教學工作流程預覽')}<p class="small muted" style="margin-top:-6px">完成設定後，AI 智學羅盤將為您啟動以下教學循環：</p><div class="flowprev">
    ${[['book', '智慧備課', '依課程範圍生成教案、簡報、學習單與評量題目（可編修）'], ['monitor', '課堂教學支援', '提供課堂流程、時間分配與分級活動建議'], ['bars', '學習追蹤與分析', '彙整班級學習表現、概念掌握度與學習風險'], ['users', '個別化教學建議', '依班級差異推薦補救、加深與分級教材']].map(([ic, t, d], i) => `${i ? '<div class="ar">↓</div>' : ''}<div><span class="fi">${icon(ic)}</span><span><b>${i + 1}. ${t}</b><br><span class="small muted">${d}</span></span></div>`).join('')}</div></div>`; };

const body = (w) => {
  const s = w.step;
  if (s === 1) return `${V.ch('user', '教師基本設定', '設定您的身分與教學方式，AI 會據此調整產出內容。')}${V.form(EC.FIELDS.teacher, w.teacher, 'wt')}<div class="field mt"><label for="wPhil">教學理念（選填）</label><textarea id="wPhil" maxlength="200" data-count rows="2">${esc(w.teacher.philosophy || '')}</textarea><span class="counter">${(w.teacher.philosophy || '').length} / 200</span></div><div class="hr"></div>${V.form(EC.FIELDS.teaching.filter(d => d.k !== 'style'), w.teaching, 'wg')}`;
  if (s === 2) return `${V.ch('env', '教學環境設定', '系統會依環境限制調整活動，例如無網路時自動提供離線替代方案。')}<span class="lab b">授課方式</span><div style="margin:6px 0 14px">${V.choices('wMode', MODE_OPTS, w.env.mode)}</div>${V.form(EC.FIELDS.env.filter(d => d.k !== 'mode'), w.env, 'we')}`;
  if (s === 3) return `${V.ch('users', '學生群體設定', '僅蒐集班級層級資料，不蒐集可識別學生身分的個人資料。')}<div class="form"><div class="field"><label for="wcName" class="req">班級名稱</label><input id="wcName" type="text" value="${esc(w.className)}" placeholder="例如：803 班、AI 工具入門工作坊"></div><div class="field"><label for="wSem">學期</label><input id="wSem" type="text" value="${esc(w.semester)}"></div></div><div style="height:12px"></div>${V.form(EC.FIELDS.group, w.group, 'wp')}`;
  if (s === 4) return `${V.ch('book', '課程設定', '設定本學期或近期的課程內容與教學目標，AI 將據此產生教案、教材與評量建議。')}
    <div class="form"><div class="field"><label for="wc-name" class="req">課程名稱</label><input id="wc-name" data-k="name" type="text" value="${esc(w.course.name)}" placeholder="例如：二次函數的圖形與性質"></div>${V.field(EC.FIELDS.course.find(d => d.k === 'domain'), w.course.domain, 'wc')}
    <div class="field full"><span class="lab req">課程範圍與單元</span>${V.chipsInput('wUnits', (w.course.units || []).map(u => u.name), '輸入單元名稱後按 Enter，例如：二次函數')}<span class="help">每個單元預設平均分配堂數，可稍後在「課程管理」調整。</span></div></div>
    <span class="lab b" style="display:block;margin:14px 0 6px">教學風格</span>${V.choices('wStyle', STYLE_OPTS, w.teaching.style)}
    <div class="form mt"><div class="field"><label for="wLv">初始課程難度：<b id="wLvT">${EC.lvLabel(Number(w.course.initialLevel) || 3)}</b></label><input id="wLv" type="range" min="1" max="5" step="1" value="${Number(w.course.initialLevel) || 3}" data-live="wizLv"><div class="ticks"><span>Lv.1 入門</span><span>Lv.2 基礎</span><span>Lv.3 一般</span><span>Lv.4 進階</span><span>Lv.5 挑戰</span></div></div>
    ${V.field(EC.FIELDS.course.find(d => d.k === 'nature'), w.course.nature, 'wc')}${V.field(EC.FIELDS.course.find(d => d.k === 'totalLessons'), w.course.totalLessons, 'wc')}${V.field(EC.FIELDS.course.find(d => d.k === 'acceptanceThreshold'), w.course.acceptanceThreshold, 'wc')}
    <div class="field full"><label for="wc-objectives">課程教學目標</label><textarea id="wc-objectives" data-k="objectives" maxlength="200" data-count rows="3">${esc(w.course.objectives)}</textarea><span class="counter">${(w.course.objectives || '').length} / 200</span></div>
    <div class="field full"><span class="lab">課程關鍵字／核心素養標籤</span>${V.chipsInput('wKeys', w.course.keywords)}</div>
    ${V.field(EC.FIELDS.course.find(d => d.k === 'syllabusText'), w.course.syllabusText, 'wc')}${V.field(EC.FIELDS.course.find(d => d.k === 'acceptance'), w.course.acceptance, 'wc')}</div>`;
  if (s === 5) return `${V.ch('flow', '自動化偏好', '所有正式教案均須經過教師確認。')}${V.form(EC.FIELDS.auto, w.auto, 'wa')}`;
  return `${V.ch('checksq', '完成確認', '確認以下設定後即可開始使用；完成後所有設定都能在各中心修改。')}
    <div class="grid g2"><div class="finding"><h4>${icon('user')}教師</h4><p class="small">${esc(w.teacher.name || '未命名')}｜${esc(w.teacher.type || '')}｜${esc((w.teacher.domain || []).join('、'))}</p></div><div class="finding"><h4>${icon('env')}教學環境</h4><p class="small">${esc(w.env.mode)}｜${esc(w.env.network)}｜每堂 ${esc(w.env.duration)} 分鐘｜${esc((w.env.equipment || []).join('、') || '未設定設備')}</p></div>
    <div class="finding"><h4>${icon('users')}學生群體</h4><p class="small">${esc(w.className)}｜${esc(w.group.size)} 人｜${esc(w.group.ageGroup || '')}｜${esc(w.group.baseline || '')}</p></div><div class="finding"><h4>${icon('book')}課程</h4><p class="small">${esc(w.course.name)}｜${(w.course.units || []).length} 個單元｜共 ${esc(w.course.totalLessons)} 堂｜${EC.lvLabel(Number(w.course.initialLevel) || 3)}</p></div></div>
    <label class="switch mt"><input type="checkbox" id="wDemo" ${w.demo ? 'checked' : ''}><span>同時載入 4 個示範班級（標記為示範資料，可一鍵移除）</span></label>`;
};
EC.page('wizard', {
  title: '首次使用引導精靈', icon: 'wand',
  render() {
    const w = W(), s = w.step;
    return `<div class="wz-hero"><span class="wi">${icon('wand')}</span><div style="flex:1 1 340px"><h1>首次使用引導精靈 Onboarding Wizard</h1><p class="muted" style="margin:4px 0 0">歡迎使用 AI 智學羅盤！只需 5–8 分鐘完成個人化設定，即可啟動專屬的 AI 教學助理，為您自動化備課、教學與學習分析。</p>
      <div class="row mt"><button class="btn" data-act="wizDemoOnly">${icon('eye')}先看示範班級（略過設定）</button>${EC.S.settings.onboarded ? `<button class="btn ghost" data-act="wizCancel">取消並返回</button>` : ''}</div></div>
      <div class="wz-tip">${icon('bulb', 'style="color:var(--gold-solid)"')} <b>小提醒</b><br>您可依實際需求設定，後續仍可在「設定與管理」中隨時調整。本系統只蒐集班級層級資料。</div></div>
    <div class="stepper" aria-label="設定進度">${STEPS.map((t, i) => `<div class="st ${i + 1 < s ? 'done' : i + 1 === s ? 'on' : ''}"><span class="c">${i + 1 < s ? icon('check') : i + 1}</span>${t}</div>`).join('')}</div>
    <div class="grid gx gx1" style="grid-template-columns:minmax(0,1.9fr) minmax(0,1fr)" id="wzGrid"><div class="card" id="wizBody">${body(w)}
      <div class="hr"></div><div class="row between"><button class="btn" data-act="wizBack" ${s === 1 ? 'disabled' : ''}>${icon('chevl')}上一步${s > 1 ? '：' + STEPS[s - 2] : ''}</button><button class="btn gold lg" data-act="${s === 6 ? 'wizFinish' : 'wizNext'}">${s === 6 ? '完成設定，開始使用' : '下一步：' + STEPS[s]}${icon('chevr')}</button></div></div>
      <div>${summary(w)}</div></div>`;
  },
  acts: {
    wizNext: () => { const errs = collect(); if (errs.length) { EC.toast(errs[0], 'bad'); return; } EC.wiz.step = Math.min(6, EC.wiz.step + 1); EC.render(); window.scrollTo(0, 0); },
    wizBack: () => { collect(); EC.wiz.step = Math.max(1, EC.wiz.step - 1); EC.render(); },
    wizCancel: () => { EC.wiz = null; EC.go('dashboard'); },
    wizDemoOnly: () => { EC.loadDemo(); EC.S.settings.onboarded = true; EC.markDirty(); EC.wiz = null; EC.toast('已載入示範班級，可隨時在「設定與管理」重新開啟設定精靈', 'ok'); EC.go('dashboard'); },
    wizFinish: () => {
      collect(); const w = EC.wiz;
      EC.S.teacher = { ...EC.S.teacher, ...w.teacher, updatedAt: nowISO() }; EC.S.settings.automation = { ...w.auto, requireReview: true };
      let syl = EC.parseSyllabus(w.course.syllabusText);
      const total = Number(w.course.totalLessons) || 10, units = w.course.units || [];
      if (units.length) { const per = Math.max(1, Math.floor(total / units.length)); units.forEach((u, i) => { u.lessons = i === units.length - 1 ? Math.max(1, total - per * (units.length - 1)) : per; }); }
      if (!syl.length && units.length) { let n = 1; units.forEach(u => { for (let k = 1; k <= u.lessons; k++) syl.push({ no: n++, topic: u.lessons > 1 ? `${u.name}（${k}）` : u.name, objective: '' }); }); }
      const course = { ...w.course, syllabus: syl, totalLessons: total, initialLevel: Number(w.course.initialLevel) || 3 }; delete course.syllabusText;
      const c = EC.newClass({ name: w.className || '我的班級', code: w.group.code, semester: w.semester, teaching: w.teaching, environment: w.env, group: w.group, course, currentLevel: course.initialLevel, tags: [w.group.ageGroup, course.domain].filter(Boolean) });
      c.workflows = [EC.defaultWorkflow(EC.S.settings.automation)];
      EC.S.classes.push(c); EC.S.settings.onboarded = true; if (w.demo) EC.loadDemo();
      EC.S.activeClassId = c.id; EC.audit('完成首次使用設定', c.name, c.id); EC.markDirty(c.id); EC.wiz = null; EC.save();
      EC.toast('設定完成！下一步：輸入課堂回饋，或直接一鍵智慧備課。', 'ok'); EC.go('dashboard');
    },
  },
  lives: { wizLv: el => { document.getElementById('wLvT').textContent = EC.lvLabel(Number(el.value)); } },
});
function collect() {
  const w = EC.wiz, b = document.getElementById('wizBody'); if (!b) return [];
  const errs = [];
  if (w.step === 1) { w.teacher = { ...w.teacher, ...V.collect(b, EC.FIELDS.teacher), philosophy: b.querySelector('#wPhil').value.trim() }; w.teaching = { ...w.teaching, ...V.collect(b, EC.FIELDS.teaching.filter(d => d.k !== 'style')) }; if (!w.teacher.name) errs.push('請填寫教師顯示名稱或代號'); }
  if (w.step === 2) { w.env = { ...w.env, ...V.collect(b, EC.FIELDS.env.filter(d => d.k !== 'mode')), mode: b.querySelector('input[name=wMode]:checked')?.value || w.env.mode }; errs.push(...V.validateNums(w.env, EC.FIELDS.env)); if (!w.env.duration) errs.push('請填寫課堂時長'); }
  if (w.step === 3) { w.className = b.querySelector('#wcName').value.trim(); w.semester = b.querySelector('#wSem').value.trim(); w.group = { ...w.group, ...V.collect(b, EC.FIELDS.group) }; errs.push(...V.validateNums(w.group, EC.FIELDS.group)); if (!w.className) errs.push('請填寫班級名稱'); }
  if (w.step === 4) {
    const defs = EC.FIELDS.course.filter(d => ['domain', 'nature', 'totalLessons', 'acceptanceThreshold', 'syllabusText', 'acceptance'].includes(d.k));
    w.course = { ...w.course, ...V.collect(b, defs), name: b.querySelector('#wc-name').value.trim(), objectives: b.querySelector('#wc-objectives').value.trim(), initialLevel: Number(b.querySelector('#wLv').value), keywords: V.readChips(b, 'wKeys') };
    const names = V.readChips(b, 'wUnits'); w.course.units = names.map(n => (w.course.units || []).find(u => u.name === n) || { id: EC.uid('unit'), name: n, lessons: 1, focus: '', activities: '', assessment: '', resources: '' });
    w.teaching.style = b.querySelector('input[name=wStyle]:checked')?.value || w.teaching.style;
    errs.push(...V.validateNums(w.course, defs)); if (!w.course.name) errs.push('請填寫課程名稱'); if (!names.length && !w.course.syllabusText) errs.push('請至少新增一個課程單元，或填寫每堂主題');
  }
  if (w.step === 5) { w.auto = { ...w.auto, ...V.collect(b, EC.FIELDS.auto), requireReview: true }; }
  if (w.step === 6) { w.demo = b.querySelector('#wDemo').checked; }
  return errs;
}
}
