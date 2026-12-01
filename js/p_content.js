/* AI 智學羅盤 — 智慧備課中心「課堂內容」分頁：檢視、編輯、加入教師照片、輸出圖卡／簡報／講義 */
{
const EC = window.EC, { esc, icon } = EC;
const br = t => esc(t).replace(/\n/g, '<br>');
const ed = () => !!EC.ui.cEdit;
/* 文字欄位：檢視模式顯示文字，編輯模式顯示輸入框 */
const F = (path, val, { area = true, ph = '', cls = '', tag = 'div', rows } = {}) => ed()
  ? (area ? `<textarea class="cf ${cls}" data-live="cf" data-path="${path}" rows="${rows || Math.min(8, Math.max(2, String(val || '').split('\n').length + Math.ceil(String(val || '').length / 60)))}" placeholder="${esc(ph)}" aria-label="${esc(ph || path)}">${esc(val || '')}</textarea>`
          : `<input type="text" class="cf ${cls}" data-live="cf" data-path="${path}" value="${esc(val || '')}" placeholder="${esc(ph)}" aria-label="${esc(ph || path)}">`)
  : (val ? `<${tag} class="${cls}">${br(val)}</${tag}>` : '');
const fill = t => /（請補充）/.test(t || '');
const tools = (path, i, len) => ed() ? `<span class="ct-tools"><button class="iconbtn sm" data-act="cMove" data-path="${path}" data-i="${i}" data-d="-1" aria-label="上移" ${i ? '' : 'disabled'}>${icon('up')}</button><button class="iconbtn sm" data-act="cMove" data-path="${path}" data-i="${i}" data-d="1" aria-label="下移" ${i < len - 1 ? '' : 'disabled'}>${icon('down')}</button><button class="iconbtn sm" data-act="cDel" data-path="${path}" data-i="${i}" aria-label="刪除">${icon('trash')}</button></span>` : '';
const addBtn = (path, label) => ed() ? `<button class="btn sm ghost ct-add" data-act="cAdd" data-path="${path}">${icon('plus')}${label}</button>` : '';
/* 照片欄位：老師自己的照片，只存在此裝置 */
const photo = (path, id, hint) => {
  const input = `<input type="file" accept="image/*" class="vh" data-live="cPhotoFile" data-path="${path}">`;
  if (id) return `<figure class="ph-slot"><img data-media="${esc(id)}" alt="教師照片"><figcaption class="ph-miss small muted">這張照片不在此裝置上（照片只存在拍攝或上傳的裝置）</figcaption><div class="ph-act"><label class="btn sm">${icon('camera')}換照片${input}</label><button class="btn sm" data-act="cPhotoDel" data-path="${path}">${icon('trash')}移除</button></div></figure>`;
  return `<div class="ph-empty"><label class="btn sm">${icon('camera')}加入照片${input}</label>${hint ? `<span class="tiny muted">建議：${esc(hint)}</span>` : ''}</div>`;
};
const sec = (ic, title, body, extra = '') => body ? `<section class="ct-sec"><h3>${icon(ic)}${esc(title)}${extra}</h3>${body}</section>` : '';

EC.contentTab = (c, p) => {
  const ct = p.content;
  if (!ct) return `<div class="card gold"><h3>${icon('book')}還沒有課堂內容</h3><p class="small">課堂內容是可以直接拿來上課的教材：完整講解、關鍵詞、一步一步的拆解步驟（可放您自己的照片）、常見錯誤、三級練習、隨堂測驗與答案。${p.lessonNo > 1 ? '會依上一堂的學習回饋自動調整程度。' : ''}</p>
    <label class="field"><span class="lab">額外需求（選填）</span><input type="text" id="cIns" placeholder="例如：主題是桌上型電腦拆裝，學生是高一，有 6 組工具"></label>
    <button class="btn gold mt" data-act="cGen">${icon('spark')}產生課堂內容</button><p class="tiny muted mt">${EC.ai.available('plan') ? `由 ${EC.aiName()} 產生（約 30–90 秒）。` : '目前沒有連接 AI，會先產生範本架構；到「系統設定中心」設定 Claude、ChatGPT 或 Gemini 金鑰即可產生完整內容。'}</p></div>`;
  const blanks = EC.contentBlankCount(ct), A = ct.adapt, Q = ct.practice;
  const bar = `<div class="ct-bar"><span class="badge ${ct.mode === 'ai' ? 'demo' : 'rule'}">${ct.mode === 'ai' ? icon('spark') + `${esc(ct.aiName || 'AI')} 產生` : '範本架構'}</span>${A ? `<span class="badge">${icon('trend')}依第 ${esc(A.fromLesson)} 堂回饋調整</span>` : ''}<span class="grow" style="flex:1"></span>
    ${ed() ? `<button class="btn sm gold" data-act="cEdit" data-on="0">${icon('check')}完成編輯</button>` : `<button class="btn sm" data-act="cEdit" data-on="1">${icon('pen')}編輯內容</button>`}
    <button class="btn sm" data-popbtn data-act="cRegenPop">${icon('refresh')}重新產生</button>${(p.contentHistory || []).length ? `<button class="btn sm ghost" data-act="cUndo" title="回到上一次產生的內容">${icon('undo')}上一版</button>` : ''}</div>
    <div class="ct-out"><button class="btn gold" data-act="cCards">${icon('layers')}教學圖卡（圖片）</button><button class="btn gold" data-act="cPptx">${icon('slides')}下載簡報</button><button class="btn" data-act="cHandout" data-t="0">${icon('print')}學生講義</button><button class="btn" data-act="cHandout" data-t="1">${icon('filetext')}教師版（含答案）</button></div>`;
  const notes = [ct.note && `<div class="note ${ct.mode === 'ai' ? '' : 'warn'} small">${esc(ct.note)}${ct.mode !== 'ai' && !EC.cap.sample ? ` <a href="#system">前往設定 API 金鑰 ›</a>` : ''}</div>`,
    blanks ? `<div class="note warn small">還有 ${blanks} 處「（請補充）」要填，按「編輯內容」即可修改。</div>` : ''].filter(Boolean).join('');
  const adapt = A ? `<div class="card ct-adapt"><h4>${icon('trend')}依第 ${esc(A.fromLesson)} 堂回饋，本堂這樣調整 <span class="badge ${A.mode === 'review' ? 'warn' : A.mode === 'stretch' ? 'ok' : ''}">${{ review: '加強複習', steady: '維持節奏', stretch: '加深加廣' }[A.mode]}</span></h4>
    ${A.signals.length ? `<p class="tiny muted" style="margin:0 0 6px">上一堂：${A.signals.map(esc).join('｜')}</p>` : ''}<ul class="small">${A.changes.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
  const list = (path, items, ph, num = true) => (items.length || ed()) ? `<${num ? 'ol' : 'ul'} class="ct-list">${items.map((t, i) => `<li class="${fill(t) ? 'todo' : ''}">${ed() ? `<div class="row nowrap">${F(`${path}.${i}`, t, { area: false, ph })}${tools(path, i, items.length)}</div>` : esc(t)}</li>`).join('')}</${num ? 'ol' : 'ul'}>${addBtn(path, '新增')}` : '';
  const head = `<header class="ct-head">${photo('coverPhoto', ct.coverPhoto, '本堂要用的器材或成品全景')}<div><p class="tiny b" style="color:var(--gold-solid);margin:0">第 ${p.lessonNo} 堂｜${esc(EC.lvLabel(ct.level || p.level))}</p>${ed() ? F('title', ct.title, { area: false, ph: '標題' }) : `<h2>${esc(ct.title || p.title)}</h2>`}${ct.hook || ed() ? `<div class="ct-hook ${fill(ct.hook) ? 'todo' : ''}"><b>開場</b>${F('hook', ct.hook, { ph: '開場引導，可直接念給學生聽' })}</div>` : ''}</div></header>`;
  const review = (ct.review.length || (ed() && A)) ? sec('history', '先複習上一堂', ct.review.map((r, i) => `<div class="ct-box rev">${ed() ? `<div class="row nowrap">${F(`review.${i}.title`, r.title, { area: false, ph: '複習重點' })}${tools('review', i, ct.review.length)}</div>` : `<b>${esc(r.title)}</b>`}${F(`review.${i}.explain`, r.explain, { ph: '怎麼複習' })}</div>`).join('') + addBtn('review', '新增複習重點')) : '';
  const concepts = sec('book', '概念講解', ct.concepts.map((k, i) => `<article class="ct-concept ${fill(k.explain) ? 'todo' : ''}"><div class="ct-ch"><span class="ct-n">${i + 1}</span>${ed() ? F(`concepts.${i}.title`, k.title, { area: false, ph: '概念名稱' }) : `<h4>${esc(k.title)}</h4>`}${tools('concepts', i, ct.concepts.length)}</div>
      <div class="ct-cbody"><div>${F(`concepts.${i}.explain`, k.explain, { ph: '完整講解', tag: 'p' })}${k.example || ed() ? `<div class="ct-box ex"><b>例子</b>${F(`concepts.${i}.example`, k.example, { ph: '具體例子' })}</div>` : ''}${k.tip || ed() ? `<div class="ct-box tip"><b>小提醒</b>${F(`concepts.${i}.tip`, k.tip, { ph: '記憶訣竅（可空白）' })}</div>` : ''}</div>${photo(`concepts.${i}.photo`, k.photo)}</div></article>`).join('') + addBtn('concepts', '新增概念'));
  const terms = (ct.terms.length || ed()) ? sec('tag', '關鍵詞', `<dl class="ct-terms">${ct.terms.map((t, i) => `<div class="${fill(t.term + t.def) ? 'todo' : ''}"><dt>${ed() ? `<div class="row nowrap">${F(`terms.${i}.term`, t.term, { area: false, ph: '關鍵詞' })}${tools('terms', i, ct.terms.length)}</div>` : esc(t.term)}</dt><dd>${F(`terms.${i}.def`, t.def, { ph: '意思' })}</dd></div>`).join('')}</dl>${addBtn('terms', '新增關鍵詞')}`) : '';
  const steps = sec('numlist', ct.stepsTitle || '一步一步做', `<p class="tiny muted" style="margin-top:-4px">每一步都可以放您自己拍的照片，圖卡、簡報與講義會自動排版。</p>` + ct.steps.map((s, i) => `<article class="ct-step ${fill(s.action) ? 'todo' : ''}"><div class="ct-snum">${i + 1}</div><div class="ct-sbody">
      <div class="ct-ch">${ed() ? F(`steps.${i}.title`, s.title, { area: false, ph: '步驟名稱' }) : `<h4>${esc(s.title)}</h4>`}${tools('steps', i, ct.steps.length)}</div>
      <div class="ct-sgrid">${photo(`steps.${i}.photo`, s.photo, s.photoHint)}<div>${F(`steps.${i}.action`, s.action, { ph: '具體動作', cls: 'ct-action' })}${F(`steps.${i}.detail`, s.detail, { ph: '補充說明（可空白）', cls: 'small muted' })}
      ${s.caution || ed() ? `<div class="ct-box warn"><b>注意</b>${F(`steps.${i}.caution`, s.caution, { ph: '安全或注意事項（可空白）' })}</div>` : ''}${s.check || ed() ? `<div class="ct-box ok"><b>檢查</b>${F(`steps.${i}.check`, s.check, { ph: '做完怎麼確認是對的' })}</div>` : ''}
      ${ed() ? F(`steps.${i}.photoHint`, s.photoHint, { area: false, ph: '建議拍的照片（給自己的提醒）', cls: 'tiny' }) : ''}</div></div></div></article>`).join('') + addBtn('steps', '新增步驟'), ed() ? '' : ` <span class="badge">${ct.steps.length} 步</span>`);
  const mistakes = (ct.mistakes.length || ed()) ? sec('alert', '常見錯誤', `<div class="ct-mist">${ct.mistakes.map((m, i) => `<div class="ct-mrow ${fill(m.right) ? 'todo' : ''}"><div class="bad"><b>✕ 錯誤</b>${F(`mistakes.${i}.wrong`, m.wrong, { ph: '錯誤做法' })}</div><div class="good"><b>✓ 正確</b>${F(`mistakes.${i}.right`, m.right, { ph: '正確做法' })}${F(`mistakes.${i}.why`, m.why, { ph: '原因', cls: 'tiny muted' })}</div>${tools('mistakes', i, ct.mistakes.length)}</div>`).join('')}</div>${addBtn('mistakes', '新增錯誤對照')}`) : '';
  const qa = (k, label, cls) => (Q[k].length || ed()) ? `<div class="ct-tier ${cls}"><h4>${label}</h4><ol>${Q[k].map((q, i) => `<li class="${fill(q.q + q.a) ? 'todo' : ''}">${ed() ? `<div class="row nowrap">${F(`practice.${k}.${i}.q`, q.q, { ph: '題目' })}${tools(`practice.${k}`, i, Q[k].length)}</div>` : br(q.q)}<details ${ed() ? 'open' : ''}><summary class="tiny">參考答案</summary>${F(`practice.${k}.${i}.a`, q.a, { ph: '參考答案' }) || '<span class="tiny muted">—</span>'}</details></li>`).join('')}</ol>${addBtn(`practice.${k}`, '新增題目')}</div>` : '';
  const practice = sec('pen', '練習（三個層級）', `<div class="ct-tiers">${qa('basic', '基礎', 'b')}${qa('std', '標準', 's')}${qa('adv', '挑戰', 'a')}</div>`);
  const quiz = (ct.quiz.length || ed()) ? sec('checksq', '隨堂檢核', `<ol class="ct-quiz">${ct.quiz.map((q, i) => `<li>${ed() ? `<div class="row nowrap">${F(`quiz.${i}.q`, q.q, { ph: '題目' })}${tools('quiz', i, ct.quiz.length)}</div>${[0, 1, 2, 3].map(j => F(`quiz.${i}.options.${j}`, q.options[j] || '', { area: false, ph: `選項 ${'ABCD'[j]}` })).join('')}${F(`quiz.${i}.answer`, q.answer, { area: false, ph: '正確答案' })}${F(`quiz.${i}.explain`, q.explain, { area: false, ph: '解說（可空白）' })}`
      : `${br(q.q)}${q.options.length ? `<div class="ct-opts">${q.options.map((o, j) => `<span class="${o && o === q.answer ? 'ans' : ''}">(${'ABCDE'[j]}) ${esc(o)}</span>`).join('')}</div>` : ''}<details><summary class="tiny">答案</summary><span class="small">${esc(q.answer || '—')}${q.explain ? `｜${esc(q.explain)}` : ''}</span></details>`}</li>`).join('')}</ol>${addBtn('quiz', '新增題目')}`) : '';
  const tail = sec('star', '重點整理', list('summary', ct.summary, '重點')) + sec('filetext', '課後作業', list('homework', ct.homework, '作業', false));
  const obj = sec('target', '學習目標', list('objectives', ct.objectives, '學完能…'));
  return bar + notes + adapt + `<div class="ct ${ed() ? 'editing' : ''}">${head}${obj}${review}${concepts}${terms}${steps}${mistakes}${practice}${quiz}${tail}</div>`;
};

const cur = () => { const c = EC.cls(), p = EC.curPlan(); return { c, p, ct: p?.content }; };
const save = (c, p) => { p.content.updatedAt = EC.nowISO(); p.updatedAt = EC.nowISO(); EC.markDirty(c.id); };
const base = (c, p) => `${c.code || 'class'}_第${p.lessonNo}堂`;
EC.genContentFor = async (c, p, instruction, keepPhotos) => {
  const done = EC.busy(EC.ai.available('plan') ? `${EC.aiName()} 正在寫課堂內容（約 30–90 秒）…` : '產生範本架構中…');
  try { const ct = await EC.buildContent(c, p.lessonNo, p.level, { instruction }); EC.attachContent(c, p, ct, keepPhotos); EC.ui.planTab = 'content'; EC.ui.cEdit = false; EC.toast(ct.mode === 'ai' ? '課堂內容已產生，請檢查後使用' : '已產生範本架構', ct.mode === 'ai' ? 'ok' : ''); }
  catch (e) { EC.toast('產生失敗：' + (e.message || e), 'bad'); } finally { done(); EC.render(); }
};
Object.assign(EC.A, {
  cGen: () => { const { c, p } = cur(); if (p) EC.genContentFor(c, p, (document.getElementById('cIns')?.value || '').trim()); },
  cRegenPop: el => EC.pop(el, `<div style="padding:10px;width:min(320px,80vw)"><label class="field"><span class="lab">要怎麼改？（選填）</span><input type="text" id="cIns2" placeholder="例如：步驟再拆細一點、多一個生活例子"></label><p class="tiny muted">會產生新版本；照片依順序保留，上一版可復原。</p><button class="btn gold sm" data-act="cRegen">${icon('refresh')}重新產生</button></div>`),
  cRegen: async () => { const { c, p } = cur(); const ins = (document.getElementById('cIns2')?.value || '').trim(); EC.closePop(); await EC.genContentFor(c, p, ins, true); },
  cUndo: async () => { const { c, p } = cur(); if (!p.contentHistory?.length) return; if (!(await EC.confirm('回到上一版', '目前的課堂內容會被上一次產生的版本取代（目前版本會保留一份，可再切回）。', { okText: '回到上一版' }))) return;
    const prev = p.contentHistory.shift(); p.contentHistory.unshift(EC.clone(p.content)); p.content = EC.normContent(prev); save(c, p); EC.render(); },
  cEdit: el => { EC.ui.cEdit = el.dataset.on === '1'; if (!EC.ui.cEdit) { const { c, p } = cur(); p.content = EC.normContent(p.content); save(c, p); EC.toast('已儲存', 'ok'); } EC.render(); },
  cAdd: el => { const { c, p, ct } = cur(), path = el.dataset.path, a = EC.getPath(ct, path); a.push(EC.CONTENT_NEW[path]()); save(c, p); EC.render(); },
  cDel: async el => { const { c, p, ct } = cur(), a = EC.getPath(ct, el.dataset.path), i = Number(el.dataset.i), it = a[i];
    if (it && typeof it === 'object' && Object.values(it).some(v => v && String(v).length > 12) && !(await EC.confirm('刪除項目', '確定刪除這一項？', { okText: '刪除', danger: true }))) return;
    if (it?.photo) EC.media.del(it.photo); a.splice(i, 1); save(c, p); EC.render(); },
  cMove: el => { const { c, p, ct } = cur(), a = EC.getPath(ct, el.dataset.path), i = Number(el.dataset.i), j = i + Number(el.dataset.d); if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(c, p); EC.render(); },
  cPhotoDel: async el => { const { c, p, ct } = cur(), path = el.dataset.path, isObj = path !== 'coverPhoto'; const id = isObj ? EC.getPath(ct, path) : ct.coverPhoto; if (!(await EC.confirm('移除照片', '從這堂課的內容移除這張照片？', { okText: '移除' }))) return;
    EC.setPath(ct, path, null); const still = EC.S.classes.some(k => k.plans.some(q => [q.content, ...(q.contentHistory || [])].some(x => x && EC.contentPhotos(EC.normContent(x)).includes(id)))); if (!still) EC.media.del(id); save(c, p); EC.render(); },
  cCards: () => { const { c, p } = cur(); EC.openCards(EC.contentCards(p, c), base(c, p), `${c.course.name || '課程'}｜${c.name}｜${p.title}`); },
  cPptx: async () => { const { c, p } = cur(), done = EC.busy('產生簡報中…'); try { await EC.download(`簡報_${base(c, p)}.pptx`, await EC.contentPPTX(p, c), '簡報'); } catch (e) { EC.toast('簡報產生失敗：' + e.message, 'bad'); } finally { done(); } },
  cHandoutT: () => EC.A.cHandout({ dataset: { t: '1' } }),
  cHandout: async el => { EC.closePop(); const { c, p } = cur(), t = el.dataset.t === '1', done = EC.busy('整理講義中…'); try { await EC.download(`${t ? '教師版' : '學生講義'}_${base(c, p)}.html`, await EC.contentHandout(p, c, t), '講義'); } finally { done(); } },
});
Object.assign(EC.L, {
  cf: el => { const { c, p, ct } = cur(); if (!ct) return; let v = el.value; const path = el.dataset.path; if (/^quiz\.\d+\.options\.\d+$/.test(path)) { const a = EC.getPath(ct, path.replace(/\.\d+$/, '')); const j = Number(path.split('.').pop()); while (a.length <= j) a.push(''); }
    EC.setPath(ct, path, v); save(c, p); },
  cPhotoFile: async el => { const f = el.files?.[0]; if (!f) return; const { c, p, ct } = cur(), path = el.dataset.path, done = EC.busy('處理照片中…');
    try { const old = EC.getPath(ct, path); const id = await EC.media.fromFile(f); EC.setPath(ct, path, id); if (old) EC.media.del(old); save(c, p); EC.toast(EC.media.persistent === false ? '已加入照片；這個環境無法長期保存照片，關閉後會消失，請先下載圖卡或簡報' : '已加入照片（只存在此裝置）', EC.media.persistent === false ? 'bad' : 'ok'); }
    catch (e) { EC.toast(e.message || '照片處理失敗', 'bad'); } finally { done(); el.value = ''; EC.render(); } },
});
}
