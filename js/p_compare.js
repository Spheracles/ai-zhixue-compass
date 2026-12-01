/* AI 智學羅盤 — 跨班級比較（依地區類型比較理解趨勢、困難單元與難度） */
{
const EC = window.EC, V = EC.V, { esc, icon, isNum } = EC;
const pc = v => isNum(v) ? `${v}%` : '—';
const trend = v => !isNum(v) ? '<span class="muted">—</span>' : v > 0 ? `<span style="color:var(--ok)">▲ ${v}</span>` : v < 0 ? `<span style="color:var(--bad)">▼ ${-v}</span>` : '持平';
EC.page('compare', {
  title: '跨班級比較', icon: 'bars',
  render() {
    const cs = EC.liveClasses(), demo = EC.ui.cmpDemo !== false, list = demo ? cs : cs.filter(c => !c.isDemo);
    const sw = `<label class="switch"><input type="checkbox" data-live="cmpDemo" ${demo ? 'checked' : ''}><span>包含示範班級</span></label>`;
    if (!list.length) return V.ph('bars', '跨班級比較', '依地區類型比較各班的學習狀況。', sw) + '<div class="card"><div class="empty">需要至少一個班級。可先載入示範資料試用。</div></div>';
    const R = EC.compareByRegion(list), withData = R.rows.filter(r => isNum(r.avg3));
    return V.ph('bars', '跨班級比較', '依地區類型比較各班的理解趨勢、困難單元與教學難度，看出哪些教法在哪類學生身上較有效。數據只來自各班已輸入的紀錄。',
      sw) +
      V.strip([{ icon: 'users', label: '比較班級', val: R.rows.length, unit: '班' }, { icon: 'target', label: '地區類型', val: R.regions.filter(r => r.region !== '未設定').length, unit: '類' },
        { icon: 'bars', label: '有回饋資料', val: withData.length, unit: '班' }, { icon: 'alert', label: '共同困難單元', val: R.shared.filter(s => s.list.length >= 2).length, unit: '個', color: R.shared.some(s => s.list.length >= 2) ? 'warn' : '' }]) +
      (withData.length < 2 ? '<div class="note warn small mt">有回饋資料的班級少於 2 個，比較結果參考價值有限。</div>' : '') +
      `<div class="grid g2 gx mt" style="align-items:start">
        <div class="card">${V.ch('bars', '各地區類型平均（近 3 堂）')}<div class="fig" id="cmpRegion" style="min-height:240px"></div><p class="tiny muted" style="margin:4px 0 0"><span style="display:inline-block;width:10px;height:10px;background:#29465B;border-radius:2px;vertical-align:-1px"></span> 平均理解　<span style="display:inline-block;width:10px;height:10px;background:#E8871E;border-radius:2px;vertical-align:-1px"></span> 覺得太難（%）</p>
          <div class="tbl-wrap mt"><table><thead><tr><th>地區類型</th><th class="num">班級</th><th class="num">平均理解</th><th class="num">覺得太難</th><th class="num">平均難度</th></tr></thead><tbody>${R.regions.map(r => `<tr><td>${esc(r.region)}</td><td class="num">${r.classes}${r.withData < r.classes ? `<span class="tiny muted">（${r.withData} 班有資料）</span>` : ''}</td><td class="num">${pc(r.avg3)}</td><td class="num">${pc(r.hard)}</td><td class="num">${isNum(r.level) ? 'Lv.' + r.level : '—'}</td></tr>`).join('')}</tbody></table></div></div>
        <div class="card">${V.ch('alert', '困難單元', '（平均理解低於該班降低門檻）')}
          ${R.shared.length ? `<ul class="list">${R.shared.slice(0, 8).map(s => `<li style="align-items:flex-start"><span style="flex:1"><b>${esc(s.name)}</b>${s.list.length >= 2 ? ' <span class="pill warn">多班共同</span>' : ''}<br><span class="tiny">${s.list.map(x => `${esc(x.cls)}（${esc(x.region)}）${x.avg}%`).join('；')}</span></span></li>`).join('')}</ul>` : '<div class="empty">目前沒有低於門檻的單元。</div>'}
          <p class="tiny muted mt">同一個單元在多個班級都偏難時，較可能是教材或進度安排的問題；只在單一地區類型偏難時，可考慮調整舉例與情境。</p></div></div>
      <div class="card mt">${V.ch('list', '各班比較')}<div class="tbl-wrap"><table><thead><tr><th>班級</th><th>地區類型</th><th class="num">人數</th><th class="num">目前難度</th><th class="num">最近理解</th><th class="num">近 3 堂平均</th><th class="num">趨勢</th><th class="num">覺得太難</th><th class="num">獨立完成</th><th>最困難單元</th><th class="num">待追蹤</th></tr></thead><tbody>
        ${R.rows.map(r => `<tr><td><button class="linkbtn" data-act="cmpGo" data-id="${r.c.id}">${esc(r.c.name)}</button>${r.c.isDemo ? ' <span class="badge">示範</span>' : ''}</td><td class="tiny">${esc(r.region)}${r.place ? `<br><span class="muted">${esc(r.place)}</span>` : ''}</td><td class="num">${r.size ?? '—'}</td><td class="num">Lv.${r.level}</td><td class="num">${pc(r.last)}</td><td class="num">${pc(r.avg3)}</td><td class="num">${trend(r.trend)}</td><td class="num">${pc(r.hard)}</td><td class="num">${pc(r.ind)}</td><td class="tiny">${r.hardest ? `${esc(r.hardest.name)}（${r.hardest.avg}%）` : '—'}</td><td class="num">${r.follow || '—'}</td></tr>`).join('')}</tbody></table></div>
        <p class="tiny muted mt">各班人數、課程內容與評量方式不同，比較僅供參考，不代表班級或地區的優劣。未設定地區類型的班級可在「班級管理中心 › 編輯班級」補上。</p></div>
      <div class="card mt">${V.ch('bars', '各班近 3 堂平均理解')}<div class="fig" id="cmpClass" style="min-height:260px"></div></div>`;
  },
  after() {
    const list = (EC.ui.cmpDemo !== false ? EC.liveClasses() : EC.liveClasses().filter(c => !c.isDemo)); if (!list.length) return; const R = EC.compareByRegion(list);
    const rg = R.regions.filter(r => isNum(r.avg3)), cl = R.rows.filter(r => isNum(r.avg3));
    if (rg.length) EC.chart.bar(document.getElementById('cmpRegion'), { title: '各地區類型平均', labels: rg.map(r => r.region), series: [{ name: '平均理解', values: rg.map(r => r.avg3) }, { name: '覺得太難', values: rg.map(r => r.hard), color: '#E8871E' }], yMax: 100 });
    else document.getElementById('cmpRegion').innerHTML = '<div class="empty">尚無回饋資料</div>';
    if (cl.length) EC.chart.bar(document.getElementById('cmpClass'), { title: '各班平均理解', labels: cl.map(r => r.c.name.replace(/^示範班級\s*/, '').slice(0, 12)), series: [{ name: '近 3 堂平均理解', values: cl.map(r => r.avg3) }], yMax: 100 });
    else document.getElementById('cmpClass').innerHTML = '<div class="empty">尚無回饋資料</div>';
  },
  acts: { cmpGo: el => { EC.switchClass(el.dataset.id); EC.go('analysis'); } },
  lives: { cmpDemo: el => { EC.ui.cmpDemo = el.checked; EC.render(); } },
});
}
