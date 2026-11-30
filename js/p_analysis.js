/* AI 智學羅盤 — AI 教學分析中心 */
{
const EC = window.EC, V = EC.V, { esc, icon, isNum, round, pct, fmtDT, fmtDate, clamp, avg } = EC;
const SCOPE = [['comp', '課堂理解（提問、隨堂檢核）', true], ['hw', '作業表現（尚未蒐集）', false], ['quiz', '評量成績（小考、單元測驗）', true], ['practice', '實作與專題（作品、操作紀錄）', true], ['hist', '學習歷程（尚未蒐集）', false]];
const LV_DOT = { ok: 'ok', warn: 'warn', bad: 'bad', info: '' };
const scopeSet = () => new Set(EC.ui.anaScope);
const pickFeedback = (c) => {
  const p = EC.ui.anaPeriod, u = EC.ui.anaUnit && EC.unitsResolved(c).find(x => x.id === EC.ui.anaUnit), now = new Date();
  let fs = EC.sortedFeedback(c).filter(f => { if (u && (f.lessonNo < u.from || f.lessonNo > u.to)) return false; const d = new Date(f.date);
    if (p === 'w1') return now - d <= 7 * 864e5; if (p === 'w2') return now - d <= 14 * 864e5; if (p === 'm1') return now - d <= 31 * 864e5;
    if (p === 'custom') { const a = EC.ui.anaFrom, b = EC.ui.anaTo; return (!a || f.date >= a) && (!b || f.date <= b); } return true; });
  const sc = scopeSet();
  return fs.map(f => ({ ...f, comprehension: sc.has('comp') ? f.comprehension : null, participation: sc.has('comp') ? f.participation : null, quiz: sc.has('quiz') ? f.quiz : null, application: sc.has('quiz') ? f.application : null, practice: sc.has('practice') ? f.practice : null, independent: sc.has('practice') ? f.independent : null }));
};
const proxy = c => ({ ...c, feedback: pickFeedback(c) });
const reportMD = (c, a) => `# ${c.name}｜教學分析報告\n\n產生時間：${fmtDT(a.createdAt)}｜方式：${a.mode === 'ai' ? 'Claude AI' : '規則式'}｜依據：${a.basedOn.map(b => `第 ${b.lessonNo} 堂`).join('、')}\n\n## 學習狀況摘要\n${a.summary}\n\n## 分析項目\n${a.findings.map(f => `### ${f.title}\n${f.finding}\n- 使用資料：${f.data || '—'}\n- 判斷理由：${f.reason || '—'}\n- 不確定性：${f.uncertainty || '—'}`).join('\n\n')}\n\n## 改善策略\n${a.strategies.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n> 本分析僅使用班級彙整資料；相關不等於因果，請結合教師觀察綜合判斷。\n`;

EC.page('analysis', {
  title: 'AI 教學分析中心', icon: 'analysis',
  render() {
    const c = EC.cls(); if (!c) return V.ph('analysis', 'AI 教學分析中心', '') + V.needClass();
    const n = c.difficultyConfig.recentRange, all = pickFeedback(c), set = all.slice(-n), prevSet = all.slice(-2 * n, -n), size = Number(c.group.size) || 0;
    const ms = set.map(f => EC.metricInputs(c, f)), pms = prevSet.map(f => EC.metricInputs(c, f)), A = k => round(avg(ms.map(m => m[k])), 1), P = k => round(avg(pms.map(m => m[k])), 1);
    const last = set[set.length - 1], lm = ms[ms.length - 1], errs = EC.errorStats(proxy(c), n), errTot = errs.reduce((x, y) => x + y.count, 0);
    const bandsF = [...set].reverse().find(f => f.scoreBands), gap = bandsF ? EC.bandGap(bandsF.scoreBands) : (isNum(lm?.understanding) && isNum(lm?.perf) ? round(lm.understanding - lm.perf) : null);
    const a = c.analyses.find(x => x.id === EC.ui.analysisId) || c.analyses[0], units = EC.unitsResolved(c), sc = scopeSet();
    const bandTot = bandsF ? Object.values(bandsF.scoreBands).reduce((x, y) => x + (Number(y) || 0), 0) : 0;
    const risk = bandsF ? { hi: Number(bandsF.scoreBands.b0) || 0, mid: Number(bandsF.scoreBands.b1) || 0, tot: bandTot, src: '成績分布' } : isNum(last?.hardRatio) && size ? { hi: Math.round(last.hardRatio * size / 100), mid: null, tot: size, src: '認為太困難比例' } : null;
    const riskPct = risk ? round(risk.hi / Math.max(1, risk.tot) * 100) : null;
    const find = k => a?.findings.find(f => f.key === k);
    return V.ph('analysis', 'AI 教學分析中心', '整合多元學習數據，分析學習表現、能力落差與教學風險，提供可執行的教學洞見與策略。所有數值只來自本班的彙整紀錄。', `<span class="badge">${icon('layers')}資料來源：${SCOPE.filter(s => s[2] && sc.has(s[0])).map(s => s[1].split('（')[0]).join('、') || '未選擇'}</span><span class="badge">資料更新：${last ? fmtDT(last.updatedAt) : '—'}</span>`) +
    `<div class="grid gx gx1" style="grid-template-columns:minmax(0,260px) minmax(0,1fr);align-items:start"><aside class="card stack" style="gap:14px">${V.ch('filter', '分析條件設定')}
      <label class="field"><span class="lab">${icon('users', 'style="width:15px;height:15px"')} 班級</span><select data-live="quickClass">${EC.liveClasses().map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.name)}（${x.group.size || '?'} 人）</option>`).join('')}</select></label>
      <div class="field"><span class="lab">${icon('calendar', 'style="width:15px;height:15px"')} 分析期間</span><div class="seg"><button data-act="anaP" data-v="custom" aria-pressed="${EC.ui.anaPeriod === 'custom'}">自訂區間</button><button data-act="anaP" data-v="all" aria-pressed="${EC.ui.anaPeriod === 'all'}">本學期</button></div>
        ${EC.ui.anaPeriod === 'custom' ? `<div class="row nowrap"><input type="date" data-live="anaDate" data-k="anaFrom" value="${esc(EC.ui.anaFrom || '')}" aria-label="起始日期"><span>~</span><input type="date" data-live="anaDate" data-k="anaTo" value="${esc(EC.ui.anaTo || '')}" aria-label="結束日期"></div>` : ''}
        <div class="row" style="gap:4px">${[['w1', '近 1 週'], ['w2', '近 2 週'], ['m1', '近 1 個月']].map(([k, l]) => `<button class="btn sm ${EC.ui.anaPeriod === k ? 'gold' : ''}" data-act="anaP" data-v="${k}">${l}</button>`).join('')}</div></div>
      <div class="field"><span class="lab">${icon('layers', 'style="width:15px;height:15px"')} 最近課堂數（納入分析）</span><div class="row nowrap"><button class="iconbtn" data-act="anaN" data-d="-1" aria-label="減少">${icon('minus')}</button><b style="flex:1;text-align:center;font-size:18px">${n} 堂</b><button class="iconbtn" data-act="anaN" data-d="1" aria-label="增加">${icon('plus')}</button></div></div>
      <fieldset><legend>${icon('bars', 'style="width:15px;height:15px;vertical-align:-2px"')} 分析範圍（可複選）</legend>${SCOPE.map(([k, l, ok]) => `<label class="cbx"><input type="checkbox" data-live="anaScope" value="${k}" ${sc.has(k) && ok ? 'checked' : ''} ${ok ? '' : 'disabled'}>${esc(l)}</label>`).join('')}</fieldset>
      <label class="field"><span class="lab">${icon('book', 'style="width:15px;height:15px"')} 單元／章節（選填）</span><select data-live="anaUnit"><option value="">全部單元</option>${units.map(u => `<option value="${u.id}" ${EC.ui.anaUnit === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>
      <button class="btn gold lg" data-act="anaRun">${icon('play')}${EC.ai.available('analysis') ? '開始 AI 分析' : '開始分析（規則式）'}</button><p class="tiny muted" style="margin:0">符合條件的紀錄：${all.length} 筆，納入最近 ${set.length} 筆。</p></aside>
    <div class="stack" style="gap:16px">
      <div class="card"><div class="row" style="gap:14px"><span class="avatar" style="width:52px;height:52px;background:var(--gold-grad);box-shadow:none">${icon('bars', 'style="width:26px;height:26px"')}</span><div style="flex:1"><h2 style="font-size:21px">${esc(c.name)}｜${esc(EC.ui.anaUnit ? units.find(u => u.id === EC.ui.anaUnit)?.name || '' : c.course.name || '全課程')} 教學分析</h2><p class="small muted" style="margin:0">分析期間：${set.length ? `${fmtDate(set[0].date)} – ${fmtDate(last.date)}（${set.length} 堂課）` : '無符合資料'}｜分析對象：${esc(c.name)} ${size || '?'} 人（班級彙整）</p></div>
        <button class="btn sm" data-popbtn data-act="anaTopic">${icon('list')}切換分析主題 ${icon('chevd', 'style="width:13px;height:13px"')}</button></div>
        <div class="grid g5 mt" style="gap:10px">${[
          ['users', '整體理解度', A('understanding'), '%', V.delta(A('understanding'), P('understanding')), pms.length ? `（前 ${pms.length} 堂 ${pct(P('understanding'))}）` : '', 'ok'],
          ['wrench', '實作能力平均', A('perf'), '%', V.delta(A('perf'), P('perf')), lm?.perfLabel ? esc(lm.perfLabel.split('（')[0]) : '', ''],
          ['target', '認為太困難', last?.hardRatio, '%', V.delta(last?.hardRatio, set[set.length - 2]?.hardRatio, true), isNum(last?.hardRatio) && size ? `（約 ${Math.round(last.hardRatio * size / 100)} / ${size} 人）` : '', 'bad'],
          ['scale', '班級能力落差', gap, ' 分', '', bandsF ? '成績分布最高與最低區間差' : '理解與表現的差距（無成績分布）', ''],
          ['layers', '常見錯誤類型', errs.filter(e => e.label !== '其他').length, ' 類', '', errTot ? `共 ${errTot} 次紀錄` : '尚無錯誤紀錄', '']].map(([ic, l, v, u, d, s, col]) => `<div class="card tight row nowrap" style="gap:10px;align-items:flex-start"><span class="avatar" style="width:40px;height:40px;background:var(--blue-soft);color:var(--blue);box-shadow:none">${icon(ic, 'style="width:20px;height:20px"')}</span><div class="kpi"><span class="lab">${l}</span><span class="val" ${col && isNum(v) ? `style="color:var(--${col})"` : ''}>${isNum(v) ? round(v) : '<small>—</small>'}<small>${isNum(v) ? u : ''}</small> ${d}</span><span class="sub2">${s}</span></div></div>`).join('')}</div></div>
      <div class="grid gx" style="grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.1fr);align-items:start">
        <div class="card" id="anaTrend">${V.ch('bars', '理解度趨勢')}${set.length >= 2 ? `<div class="fig" id="aLine"></div>${EC.chart.legend([{ name: '本班理解度' }, { name: '客觀評量', color: 'var(--gold-solid)' }])}` : '<div class="empty">至少需要 2 筆資料</div>'}</div>
        <div class="card">${V.ch('wrench', '實作能力', `（${set.length} 堂平均）`)}<div class="fig" id="aRadar" style="min-height:250px"></div></div>
        <div class="card" style="grid-row:span 2" id="anaReport">${V.ch('spark', 'AI 分析報告', a ? `（${a.mode === 'ai' ? 'Claude AI 生成' : '規則式'}｜可編輯與匯出）` : '', `<button class="btn sm" data-popbtn data-act="anaExport">${icon('download')}匯出報告 ${icon('chevd', 'style="width:13px;height:13px"')}</button>`)}
          ${a ? `${a.error ? `<p class="note warn small">${esc(a.error)}</p>` : ''}<div class="rep-sec"><h4>${icon('filetext')}學習狀況摘要</h4><p class="small">${esc(a.summary)}</p></div>
          <div class="rep-sec" id="anaGaps"><h4>${icon('layers')}知識斷層</h4><ul class="numl">${[find('gaps'), find('errors'), find('difficulty')].filter(Boolean).map(f => `<li>${esc(f.finding)}</li>`).join('') || '<li>無資料</li>'}</ul></div>
          <div class="rep-sec" id="anaRisk"><h4>${icon('alert', 'style="color:var(--warn)"')}教學風險</h4><p class="small">${esc(find('risk')?.finding || '—')}</p></div>
          <div class="rep-sec"><h4>${icon('target')}改善策略</h4><ol class="numl">${a.strategies.slice(0, 5).map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
          <div class="rep-sec"><h4>${icon('help')}不確定性說明</h4><p class="small muted">本分析依據${a.basedOn.length} 堂的班級彙整紀錄${a.mode === 'ai' ? '，由 Claude AI 解讀程式計算的數據' : '，由程式規則計算'}。限制：①回覆率未達 100% 時部分學生狀況未被反映；②自陳理解可能高估；③未蒐集作業與學習歷程資料；④難度與成果之間只呈現相關，不代表因果。請結合教師觀察綜合判斷。</p></div>
          ${c.analyses.length > 1 ? `<label class="row small">歷史分析 <select data-live="anaPick">${c.analyses.map(x => `<option value="${x.id}" ${x.id === a.id ? 'selected' : ''}>${fmtDT(x.createdAt)}（${x.mode === 'ai' ? 'AI' : '規則'}）</option>`).join('')}</select></label>` : ''}` : '<div class="empty">尚未分析，請按左側「開始分析」。</div>'}</div>
        <div class="card">${V.ch('alert', '常見錯誤分類', errTot ? `（共 ${errTot} 次紀錄）` : '')}${errs.length ? `<div class="row nowrap" style="gap:10px"><div class="fig sm" id="aErr" style="width:150px;min-height:150px;flex:none"></div><table><thead><tr><th>錯誤類型</th><th class="num">次數（佔比）</th></tr></thead><tbody>${errs.map((e, i) => `<tr><td class="tiny"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${EC.PAL[i % 6]};margin-right:5px"></i>${esc(e.label)}</td><td class="num tiny">${e.count}（${round(e.count / errTot * 100)}%）</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">尚無常見錯誤紀錄</div>'}</div>
        <div class="card">${V.ch('bars', '班級能力落差', bandsF ? `（第 ${bandsF.lessonNo} 堂成績分布）` : '')}${bandsF ? `<div class="fig sm" id="aBands" style="min-height:180px"></div><p class="tiny muted">人數為班級彙整，不含個人資料。</p>` : `<div class="empty">尚無成績分布資料<br><span class="tiny">在回饋的「完整欄位」可輸入各分數區間人數</span></div>`}</div></div>
      <div class="card" id="anaRiskCard">${V.ch('gauge', '教學風險指標', risk ? `（依${risk.src}）` : '')}${risk ? `<div class="grid gx" style="grid-template-columns:minmax(0,220px) minmax(0,1fr);align-items:center"><div class="gauge" style="text-align:center">${EC.chart.gauge(riskPct, riskPct + '%', `教學風險（${risk.hi} / ${risk.tot} 人）`)}<span class="badge ${riskPct > 25 ? 'bad' : riskPct > 10 ? 'warn' : 'ok'}">風險等級：${riskPct > 25 ? '高' : riskPct > 10 ? '中低' : '低'}</span></div>
        <table><thead><tr><th>風險構成</th><th class="num">人數</th></tr></thead><tbody>${bandsF ? `<tr><td>${icon('alert', 'style="width:15px;height:15px;color:var(--bad)"')} 高風險：成績 < 60</td><td class="num">${risk.hi} 人（${riskPct}%）</td></tr><tr><td>${icon('alert', 'style="width:15px;height:15px;color:var(--warn)"')} 中風險：成績 60–69</td><td class="num">${risk.mid} 人（${round(risk.mid / Math.max(1, risk.tot) * 100)}%）</td></tr><tr><td>${icon('check', 'style="width:15px;height:15px;color:var(--ok)"')} 低風險：成績 ≥ 70</td><td class="num">${risk.tot - risk.hi - risk.mid} 人（${round((risk.tot - risk.hi - risk.mid) / Math.max(1, risk.tot) * 100)}%）</td></tr>` : `<tr><td>${icon('alert', 'style="width:15px;height:15px;color:var(--bad)"')} 認為課程太困難（推估人數）</td><td class="num">${risk.hi} 人（${riskPct}%）</td></tr><tr><td colspan="2" class="tiny muted">未輸入成績分布，無法區分中／低風險。</td></tr>`}</tbody></table></div>` : '<div class="empty">尚無風險資料</div>'}</div>
      <div class="card row" style="gap:14px">${icon('layers', 'style="width:30px;height:30px;color:var(--gold-solid)"')}<div style="flex:1 1 260px"><b>資料來源與分析說明</b><p class="tiny muted" style="margin:0">本分析只使用本班的課堂彙整紀錄，依門檻與統計計算後再由 AI（可用時）解讀；不使用任何個人資料。</p></div><div class="row" style="gap:6px">${SCOPE.map(([k, l, ok]) => `<span class="badge ${ok && sc.has(k) ? 'ok' : 'off'}">${icon(ok && sc.has(k) ? 'check' : 'x')}${esc(l.split('（')[0])}</span>`).join('')}</div></div>
      ${a ? `<details class="card"><summary class="b">完整分析項目（${a.findings.length} 項，含資料、理由與不確定性）</summary><div class="findings mt">${a.findings.map(f => `<div class="finding"><h4><span class="dot ${LV_DOT[f.level] || ''}" style="margin:0"></span>${esc(f.title)}</h4><p class="small" style="margin:0">${esc(f.finding)}</p><dl><dt>使用資料</dt><dd>${esc(f.data || '—')}</dd><dt>判斷理由</dt><dd>${esc(f.reason || '—')}</dd><dt>不確定性</dt><dd>${esc(f.uncertainty || '—')}</dd></dl></div>`).join('')}</div></details>` : ''}
      <div class="qbar"><button class="btn" data-act="quickPrep">${icon('bulb')}<span class="twol">後續教學建議<small>AI 生成課程活動與題組</small></span></button><button class="btn" disabled title="本系統只蒐集班級層級資料">${icon('users')}<span class="twol">個別學生分析<small>未啟用：僅蒐集班級資料</small></span></button><button class="btn" data-act="anaRemedial">${icon('layers')}<span class="twol">補強教材推薦<small>依知識斷層生成補強內容</small></span></button><button class="btn" data-go="outcomes">${icon('trend')}<span class="twol">成效追蹤<small>查看歷史成效與目標</small></span></button><button class="btn gold" data-act="quickPrep">${icon('spark')}<span class="twol">生成教學計畫<small>將分析結果轉為可執行的教案</small></span></button></div>
    </div></div>`;
  },
  after() { const c = EC.cls(); if (!c) return; const n = c.difficultyConfig.recentRange, set = pickFeedback(c).slice(-n), ms = set.map(f => EC.metricInputs(c, f)), $ = id => document.getElementById(id);
    EC.chart.line($('aLine'), { title: '理解度趨勢', labels: set.map(f => `${fmtDate(f.date).slice(5)}`), series: [{ name: '本班理解度', values: ms.map(m => m.understanding) }, { name: '客觀評量', values: ms.map(m => m.objective), color: 'var(--gold-solid)', dash: 1 }], yMin: 40, yTicks: [40, 60, 80, 100], showValues: true, area: true });
    const A = k => avg(set.map(f => f[k])), mA = k => avg(ms.map(m => m[k]));
    EC.chart.radar($('aRadar'), { title: '實作能力', axes: [{ label: '理解', value: mA('understanding') }, { label: '客觀評量', value: mA('objective') }, { label: '實作完成', value: A('practice') }, { label: '獨立完成', value: A('independent') }, { label: '參與', value: A('participation') }] });
    const errs = EC.errorStats(proxy(c), n); EC.chart.pie($('aErr'), { title: '常見錯誤分類', items: errs.map((e, i) => ({ label: e.label, value: e.count, color: EC.PAL[i % 6] })), centerLabel: '次錯誤' });
    const bf = [...set].reverse().find(f => f.scoreBands); if (bf) EC.chart.bar($('aBands'), { title: '成績分布', labels: EC.BANDS.map(b => b[1]), series: [{ name: '人數', values: EC.BANDS.map(([k]) => Number(bf.scoreBands[k]) || 0), color: 'var(--blue)' }], yFmt: v => Math.round(v) + '人' }); },
  acts: {
    anaP: el => { EC.ui.anaPeriod = el.dataset.v; EC.render(); },
    anaN: el => { const c = EC.cls(); c.difficultyConfig.recentRange = clamp(c.difficultyConfig.recentRange + Number(el.dataset.d), 1, 10); EC.markDirty(c.id); EC.render(); },
    anaRun: async () => { const c = EC.cls(), p = proxy(c); if (!p.feedback.length) { EC.toast('沒有符合分析條件的回饋紀錄', 'bad'); return; }
      const done = EC.busy(EC.ai.available('analysis') ? 'Claude AI 分析中…' : '規則式分析中…'); try { const a = await EC.runAnalysis(p); EC.ui.analysisId = a.id; EC.toast(a.error || '分析完成', a.error ? 'bad' : 'ok'); } finally { done(); } EC.render(); },
    anaTopic: el => EC.pop(el, [['anaTrend', '學習狀況與趨勢'], ['anaGaps', '知識斷層'], ['anaRiskCard', '教學風險'], ['anaReport', 'AI 分析報告']].map(([id, t]) => `<button class="it" data-act="scrollTo" data-to="${id}">${icon('chevr')}${t}</button>`).join('')),
    anaExport: el => EC.pop(el, `<button class="it" data-act="anaOut" data-f="md">${icon('file')}Markdown</button><button class="it" data-act="anaOut" data-f="docx">${icon('filetext')}Word（.docx）</button><button class="it" data-act="anaOut" data-f="html">${icon('print')}HTML（可列印）</button>`),
    anaOut: async el => { EC.closePop(); const c = EC.cls(), a = c.analyses.find(x => x.id === EC.ui.analysisId) || c.analyses[0]; if (!a) { EC.toast('尚無分析結果', 'bad'); return; } const md = reportMD(c, a), base = `教學分析_${c.code || c.name}_${EC.isoDay()}`;
      if (el.dataset.f === 'md') return EC.download(base + '.md', md, '分析報告');
      const parts = md.split('\n').filter(l => l.trim()).map(l => l.startsWith('# ') ? { h: l.slice(2) } : l.startsWith('## ') || l.startsWith('### ') ? { h2: l.replace(/^#+\s/, '') } : { p: l.replace(/^[->]\s?/, '') });
      if (el.dataset.f === 'html') return EC.download(base + '.html', EC.partsHTML(base, parts), '分析報告');
      const done = EC.busy('產生 Word 檔中…'); try { await EC.download(base + '.docx', await EC.partsDOCX(parts), '分析報告'); } catch (e) { EC.toast('Word 匯出失敗：' + e.message, 'bad'); } finally { done(); } },
    anaRemedial: () => { const c = EC.cls(), gaps = c.analyses[0]?.findings.find(f => f.key === 'gaps')?.finding || ''; EC.doPrep(`請加強補救教學與補強教材：${gaps}`.slice(0, 300)); },
  },
  lives: {
    anaScope: el => { const s = scopeSet(); el.checked ? s.add(el.value) : s.delete(el.value); EC.ui.anaScope = [...s]; EC.render(); },
    anaUnit: el => { EC.ui.anaUnit = el.value; EC.render(); }, anaPick: el => { EC.ui.analysisId = el.value; EC.render(); },
    anaDate: el => { EC.ui[el.dataset.k] = el.value; EC.render(); },
  },
});
}
