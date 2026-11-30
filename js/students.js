/* AI 智學羅盤 — 學生個別狀況：資料模型與統計（教師手動輸入；以座號＋代號識別，不存放姓名以外的個資） */
{
const EC = window.EC, { uid, nowISO, isNum, round, clamp } = EC;

/* 固定欄位（教師可另外新增自訂欄位） */
EC.SN = {
  und: { label: '理解程度', opts: [[5, '5 完全理解'], [4, '4 大致理解'], [3, '3 部分理解'], [2, '2 少部分理解'], [1, '1 不理解']] },
  done: { label: '課堂練習完成', opts: [['ind', '獨立完成'], ['help', '協助後完成'], ['no', '未完成'], ['na', '不適用']] },
  part: { label: '參與情形', opts: [['high', '積極'], ['mid', '一般'], ['low', '被動']] },
  feel: { label: '難度感受', opts: [['easy', '太簡單'], ['ok', '適中'], ['hard', '太困難']] },
  hw: { label: '作業繳交', opts: [['done', '已繳交'], ['late', '遲交'], ['miss', '未繳交'], ['na', '無作業']] },
  att: { label: '出缺席', opts: [['in', '出席'], ['late', '遲到'], ['out', '缺席']] },
};
EC.snLabel = (k, v) => { if (v === null || v === undefined || v === '') return ''; const o = EC.SN[k]?.opts.find(x => String(x[0]) === String(v)); return o ? o[1] : String(v); };
EC.NEEDS_PRESET = ['需要放大字體', '需要更多操作時間', '注意力需提醒', '需要同儕協助', '進度超前', '語言需協助'];

EC.normalizeStudents = (c) => {
  c.students = (c.students || []).map(s => ({ id: s.id || uid('stu'), seat: Number(s.seat) || 0, alias: String(s.alias || '').slice(0, 20), group: String(s.group || '').slice(0, 20), needs: Array.isArray(s.needs) ? s.needs : [], note: String(s.note || ''), active: s.active !== false, createdAt: s.createdAt || nowISO(), updatedAt: s.updatedAt || nowISO() }));
  c.studentNotes = Array.isArray(c.studentNotes) ? c.studentNotes : [];
  c.studentFields = Array.isArray(c.studentFields) ? c.studentFields : [];
  return c;
};

/* 座號範圍：「1-30」「1,3,5-8」 */
EC.parseSeatRange = (txt) => { const out = new Set();
  String(txt || '').replace(/[～~至到–—]/g, '-').split(/[,，、\s]+/).filter(Boolean).forEach(p => { const m = p.match(/^(\d{1,3})(?:-(\d{1,3}))?$/); if (!m) return; const a = Number(m[1]), b = m[2] ? Number(m[2]) : a; for (let i = Math.min(a, b); i <= Math.max(a, b) && i - Math.min(a, b) < 200; i++) if (i > 0) out.add(i); });
  return [...out].sort((a, b) => a - b); };

/* 代號中疑似個資（電話、Email、身分證字號） */
EC.piiInText = (s) => /09\d{2}-?\d{3}-?\d{3}/.test(s) || /[\w.+-]+@[\w-]+\.[\w.]+/.test(s) || /[A-Z][12]\d{8}/.test(s);

EC.activeStudents = c => (c.students || []).filter(s => s.active).sort((a, b) => a.seat - b.seat);
EC.stuName = s => s ? `${s.seat} 號${s.alias ? ' ' + s.alias : ''}` : '（已移除）';
EC.notesFor = (c, lessonNo) => (c.studentNotes || []).filter(n => n.lessonNo === lessonNo);
EC.noteOf = (c, sid, lessonNo) => (c.studentNotes || []).find(n => n.sid === sid && n.lessonNo === lessonNo) || null;
EC.hasNoteContent = n => n && (['und', 'done', 'part', 'feel', 'hw', 'att'].some(k => n[k] !== null && n[k] !== undefined && n[k] !== '') || n.note || n.follow || Object.values(n.custom || {}).some(v => v !== '' && v !== null && v !== undefined));

/* 寫入一筆（同學生同堂次合併） */
EC.upsertNote = (c, sid, lessonNo, v) => {
  let n = EC.noteOf(c, sid, lessonNo);
  if (!n) { n = { id: uid('sn'), sid, lessonNo, date: v.date || EC.isoDay(), und: null, done: '', part: '', feel: '', hw: '', att: '', note: '', follow: false, followDone: false, custom: {}, createdAt: nowISO(), updatedAt: nowISO() }; c.studentNotes.push(n); }
  Object.entries(v).forEach(([k, x]) => { if (k === 'custom') n.custom = { ...(n.custom || {}), ...x }; else if (x !== undefined) n[k] = x; });
  if (isNum(n.und)) n.und = clamp(Math.round(n.und), 1, 5); else n.und = null;
  n.updatedAt = nowISO();
  if (!EC.hasNoteContent(n)) c.studentNotes = c.studentNotes.filter(x => x !== n);
  return n;
};

/* 把某一堂的個別紀錄彙整成班級回饋（只計算有填的欄位；未填不視為零分） */
EC.studentsToFeedback = (c, lessonNo) => {
  const act = new Set(EC.activeStudents(c).map(s => s.id));
  const ns = EC.notesFor(c, lessonNo).filter(n => act.has(n.sid) && n.att !== 'out');
  const pctOf = (arr, fn) => arr.length ? round(arr.filter(fn).length / arr.length * 100) : null;
  const und = ns.filter(n => isNum(n.und)), done = ns.filter(n => ['ind', 'help', 'no'].includes(n.done)), part = ns.filter(n => n.part), feel = ns.filter(n => n.feel);
  const size = act.size || Number(c.group?.size) || 0;
  const recorded = ns.filter(n => isNum(n.und) || n.done || n.part || n.feel).length;
  const follow = ns.filter(n => n.follow && !n.followDone).map(n => (c.students.find(s => s.id === n.sid) || {}).seat).filter(Boolean).sort((a, b) => a - b);
  return {
    n: recorded, size,
    rec: { lessonNo, date: ns[0]?.date || EC.isoDay(), source: 'manual', compSource: 'teacher',
      comprehension: pctOf(und, n => n.und >= 4), independent: pctOf(done, n => n.done === 'ind'), practice: pctOf(done, n => n.done !== 'no'),
      participation: pctOf(part, n => n.part === 'high'), hardRatio: pctOf(feel, n => n.feel === 'hard'), easyRatio: pctOf(feel, n => n.feel === 'easy'),
      validRate: size ? clamp(round(recorded / size * 100), 0, 100) : null,
      observations: `依 ${recorded} 位學生的個別紀錄彙整（理解＝4–5 分比例；參與＝積極比例）。${follow.length ? `需追蹤：座號 ${follow.join('、')}。` : ''}` },
  };
};

/* 每位學生的統計與「建議關注」提示（僅供教師參考，不做任何診斷） */
EC.studentStats = (c, s) => {
  const ns = (c.studentNotes || []).filter(n => n.sid === s.id).sort((a, b) => a.lessonNo - b.lessonNo);
  const und = ns.filter(n => isNum(n.und)), last = ns[ns.length - 1] || null, recent = ns.slice(-3);
  const doneArr = ns.filter(n => ['ind', 'help', 'no'].includes(n.done));
  const flags = [];
  const lastTwo = und.slice(-2);
  if (lastTwo.length === 2 && lastTwo.every(n => n.und <= 2)) flags.push('連續兩堂理解 ≤ 2 分');
  if (recent.filter(n => n.done === 'no').length >= 2) flags.push('近 3 堂有 2 堂以上未完成練習');
  if (recent.filter(n => n.hw === 'miss').length >= 2) flags.push('近 3 堂有 2 次未繳作業');
  if (recent.filter(n => n.att === 'out').length >= 2) flags.push('近 3 堂缺席 2 次以上');
  const open = ns.filter(n => n.follow && !n.followDone);
  return { notes: ns, count: ns.length, last, avgUnd: und.length ? round(und.reduce((a, n) => a + n.und, 0) / und.length, 1) : null,
    trend: und.length >= 2 ? und[und.length - 1].und - und[und.length - 2].und : null,
    indRate: doneArr.length ? round(doneArr.filter(n => n.done === 'ind').length / doneArr.length * 100) : null, flags, open };
};

/* 班級層級摘要（給儀表、AI 助理與排程提醒使用；只含座號） */
EC.studentSummary = (c) => {
  const st = EC.activeStudents(c), stats = st.map(s => ({ s, x: EC.studentStats(c, s) }));
  return { total: st.length, withNotes: stats.filter(o => o.x.count).length, followOpen: stats.filter(o => o.x.open.length).map(o => o.s.seat), flagged: stats.filter(o => o.x.flags.length).map(o => ({ seat: o.s.seat, flags: o.x.flags })) };
};
}
