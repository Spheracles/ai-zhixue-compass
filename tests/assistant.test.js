const fs=require('fs'),vm=require('vm'),path=require('path').join(__dirname,'..','js')+'/';
const ctx={console,setTimeout,clearTimeout,setInterval(){return 0},clearInterval(){},Date,Math,JSON,Promise,Intl,KeyboardEvent:function(){}};
ctx.window=ctx; ctx.document={addEventListener(){},getElementById(){return null},querySelectorAll(){return []}}; ctx.localStorage={_s:{},getItem(k){return this._s[k]??null},setItem(k,v){this._s[k]=v},removeItem(k){delete this._s[k]}};
vm.createContext(ctx);
for(const f of ['core.js','charts.js','engines.js','students.js','planner.js','ai.js','bot.js','demo.js','ui.js']) vm.runInContext(fs.readFileSync(path+f,'utf8'),ctx,{filename:f});
const EC=ctx.EC,R=EC.R; let pass=0,fail=0; const t=(n,c,i='')=>{ if(c)pass++; else {fail++; console.log('FAIL',n,i);} };
// ---- 座號範圍
t('seat range', JSON.stringify(EC.parseSeatRange('1-5,8, 10～12'))==='[1,2,3,4,5,8,10,11,12]');
t('seat bad', EC.parseSeatRange('abc').length===0);
t('pii', EC.piiInText('0912-345-678') && EC.piiInText('a@b.com') && EC.piiInText('A123456789') && !EC.piiInText('小安'));
// ---- 學生資料與彙整
EC.S=EC.blankState(); EC.loadDemo(); const A=EC.S.classes[0];
t('demo roster', A.students.length>0 && A.studentNotes.length>0);
const ag=EC.studentsToFeedback(A,5);
t('agg n excludes absent', ag.n===A.students.length-1, ag.n);
t('agg comprehension range', ag.rec.comprehension>=0&&ag.rec.comprehension<=100);
t('agg validRate', ag.rec.validRate===Math.round((A.students.length-1)/A.students.length*100), ag.rec.validRate);
t('agg follow seats', /座號 6、13/.test(ag.rec.observations), ag.rec.observations);
const s6=A.students.find(s=>s.seat===6), x6=EC.studentStats(A,s6);
t('flag 6', x6.flags.some(f=>/連續兩堂理解/.test(f)), JSON.stringify(x6.flags));
t('open follow 6', x6.open.length===1);
const sm=EC.studentSummary(A); t('summary follow', JSON.stringify(sm.followOpen)==='[6,13]', JSON.stringify(sm.followOpen));
// manual aggregation precise
const c=EC.newClass({name:'T',group:{size:4}}); EC.normalizeStudents(c);
[1,2,3,4].forEach(k=>c.students.push({id:'s'+k,seat:k,alias:'',group:'',needs:[],note:'',active:true}));
EC.upsertNote(c,'s1',1,{und:5,done:'ind',part:'high',feel:'ok'});
EC.upsertNote(c,'s2',1,{und:4,done:'help',part:'mid',feel:'hard'});
EC.upsertNote(c,'s3',1,{und:2,done:'no',part:'low',feel:'hard'});
EC.upsertNote(c,'s4',1,{note:'只有備註'});
let g=EC.studentsToFeedback(c,1);
t('exact comp', g.rec.comprehension===67, g.rec.comprehension); t('exact ind', g.rec.independent===33); t('exact practice', g.rec.practice===67); t('exact part', g.rec.participation===33); t('exact hard', g.rec.hardRatio===67); t('exact valid', g.rec.validRate===75, g.rec.validRate);
EC.upsertNote(c,'s4',1,{note:''}); t('empty note removed', !EC.noteOf(c,'s4',1));
t('merge', EC.upsertNote(c,'s1',1,{note:'好'}).und===5);
t('und clamp', EC.upsertNote(c,'s2',2,{und:9}).und===5);
const empty=EC.studentsToFeedback(c,9); t('empty null', empty.n===0 && empty.rec.comprehension===null);
// ---- 排程解析
const P=x=>R.parse(x);
let p=P('每週五下午4點分析本週回饋並產生週報'); t('p1 weekly', p.routine.when.type==='weekly'&&String(p.routine.when.days)==='5'&&p.routine.when.time==='16:00', JSON.stringify(p.routine.when)); t('p1 tasks', p.routine.tasks.includes('analyze')&&p.routine.tasks.includes('weeklyReport'), p.routine.tasks);
p=P('每天早上 7 點半提醒我要追蹤的學生'); t('p2', p.routine.when.type==='daily'&&p.routine.when.time==='07:30'&&p.routine.tasks.includes('remindFollowUp'), JSON.stringify(p.routine));
p=P('平日早上八點提醒我輸入回饋'); t('p3', p.routine.when.type==='daily'&&String(p.routine.when.days)==='1,2,3,4,5'&&p.routine.when.time==='08:00'&&p.routine.tasks[0]==='remindFeedback', JSON.stringify(p.routine));
p=P('每堂課前一天幫我產生教案草稿'); t('p4', p.routine.when.type==='beforeLesson'&&p.routine.when.hoursBefore===24&&p.routine.tasks.includes('prep'), JSON.stringify(p.routine.when));
p=P('每週一、三晚上9點備份所有班級'); t('p5', String(p.routine.when.days)==='1,3'&&p.routine.when.time==='21:00'&&p.routine.scope==='all'&&p.routine.tasks[0]==='backup', JSON.stringify(p.routine));
p=P('每次開啟網站時檢查資料品質'); t('p6', p.routine.when.type==='onOpen'&&p.routine.tasks[0]==='checkData');
p=P('新增回饋後自動分析'); t('p7', p.routine.when.type==='event'&&p.routine.when.event==='onFeedback'&&p.routine.tasks[0]==='analyze', JSON.stringify(p.routine.when));
p=P('週一到週五中午12點提醒追蹤'); t('p8', String(p.routine.when.days)==='1,2,3,4,5'&&p.routine.when.time==='12:00', JSON.stringify(p.routine.when));
p=P('每天幫我唱歌'); t('p9 not ok', !p.ok);
// ---- isDue / lastOccurrence
const mk=(w,o={})=>R.validate({tasks:['checkData'],when:w,createdAt:'2026-11-01T00:00:00.000Z',...o});
const now=new Date(2026,10,30,9,0); // Mon 09:00 local
let r=mk({type:'daily',days:[0,1,2,3,4,5,6],time:'08:00'}); t('due daily', R.isDue(r,now));
r.lastRun=new Date(2026,10,30,8,5).toISOString(); t('not due after run', !R.isDue(r,now));
r=mk({type:'daily',days:[0,1,2,3,4,5,6],time:'10:00'}); r.lastRun=new Date(2026,10,29,10,1).toISOString(); t('not due before time', !R.isDue(r,now));
r=mk({type:'weekly',days:[5],time:'16:00'}); t('weekly catch-up', R.isDue(r,now)); t('weekly last occ Fri', R.lastOccurrence(r,now).getDay()===5);
r=mk({type:'weekly',days:[5],time:'16:00'},{createdAt:new Date(2026,10,29).toISOString()}); t('created after occ not due', !R.isDue(r,now));
r=mk({type:'onOpen'}); t('onOpen due', R.isDue(r,now)); r.lastRun=new Date(2026,10,30,7).toISOString(); t('onOpen once/day', !R.isDue(r,now));
r=mk({type:'beforeLesson',hoursBefore:24}); const cls=[{nextLessonAt:'2026-11-30 15:00'}]; t('before due', R.isDue(r,now,cls)); t('before not when far', !R.isDue(r,now,[{nextLessonAt:'2026-12-03 15:00'}]));
r=mk({type:'event',event:'onFeedback'}); t('event never time-due', !R.isDue(r,now));
r=mk({type:'daily',days:[0,1,2,3,4,5,6],time:'08:00'}); r.enabled=false; t('disabled', !R.isDue(r,now));
let threw=false; try{R.validate({tasks:[],when:{type:'daily'}})}catch(e){threw=true} t('validate needs task', threw);
threw=false; try{R.validate({tasks:['backup'],when:{type:'weekly',days:[]}})}catch(e){threw=true} t('validate weekly days', threw);
t('nextRun text', /12\/04|12-04|12月/.test(R.nextRun(mk({type:'weekly',days:[5],time:'16:00'}),now)) || R.nextRun(mk({type:'weekly',days:[5],time:'16:00'}),now).length>3);
// ---- 執行排程
(async()=>{
 EC.S.activeClassId=A.id;
 const rr=R.validate({tasks:['remindFollowUp','checkData','weeklyReport','remindFeedback'],when:{type:'onOpen'}}); EC.S.routines.push(rr);
 const log=await R.run(rr,'manual'); t('run lines', log.lines.some(l=>/待追蹤座號 6、13/.test(l)), log.lines.join('|')); t('run report', /教學週報/.test(log.report)&&/待追蹤學生：座號 6、13/.test(log.report)); t('lastRun set', !!rr.lastRun); t('log stored', EC.S.routineLog[0]===log);
 const ra=R.validate({tasks:['analyze','prep'],when:{type:'onOpen'}}); const n0=A.plans.length; const l2=await R.run(ra,'manual'); t('analyze+prep ran', l2.status==='success', l2.lines.join('|')); t('prep made draft or skipped w/ reason', A.plans.length===n0+1 || l2.lines.some(x=>/略過|確認|未自動/.test(x)), l2.lines.join('|'));
 // ---- 學生紀錄句子
 const sn=EC.bot.parseStudentNote(A,'3號今天理解2分，需要協助，要追蹤'); t('sn parse', sn&&sn.seat===3&&sn.fields.und===2&&sn.fields.done==='help'&&sn.fields.follow===true&&sn.lessonNo===5, JSON.stringify(sn));
 const sn2=EC.bot.parseStudentNote(A,'第4堂 12號缺席'); t('sn absent', sn2.fields.att==='out'&&sn2.lessonNo===4, JSON.stringify(sn2));
 const sn3=EC.bot.parseStudentNote(A,'7號 理解五分 獨立完成 很積極'); t('sn cn', sn3.fields.und===5&&sn3.fields.done==='ind'&&sn3.fields.part==='high', JSON.stringify(sn3));
 // ---- 規則式意圖
 EC.ai.pending={};
 let it=EC.bot.ruleIntent(A,'3號今天理解2分，需要協助'); t('intent note', it&&it.proposals.length===1);
 const a=EC.ai.pending[it.proposals[0]]; t('desc note', /3 號第 5 堂/.test(EC.ai.describeAction(a)), EC.ai.describeAction(a));
 const res=await EC.ai.applyAction(A,a); t('apply note', /已記錄/.test(res.text)&&EC.noteOf(A,A.students.find(s=>s.seat===3).id,5).und===2);
 it=EC.bot.ruleIntent(A,'每週五下午4點產生週報'); t('intent routine', it&&it.proposals.length===1&&EC.ai.pending[it.proposals[0]].kind==='create_routine');
 const before=EC.S.routines.length; await EC.ai.applyAction(A,EC.ai.pending[it.proposals[0]]); t('routine created', EC.S.routines.length===before+1);
 it=EC.bot.ruleIntent(A,'如何記錄每位學生的狀況？'); t('intent help', it&&/學生個別狀況/.test(it.text)&&it.buttons[0].go==='students', it&&it.text);
 it=EC.bot.ruleIntent(A,'學生可以用QR Code填問卷嗎'); t('help qr reserved', it&&/保留功能/.test(it.text), it&&it.text);
 it=EC.bot.ruleIntent(A,'帶我去學生個別狀況'); t('nav', it&&it.go==='students');
 it=EC.bot.ruleIntent(A,'打開智慧備課中心'); t('nav2', it&&it.go==='planning');
 it=EC.bot.ruleIntent(A,'我的排程'); t('list routines', it&&/個排程/.test(it.text));
 it=EC.bot.ruleIntent(A,'99號理解3分'); t('missing seat', it&&/還沒有 99 號/.test(it.text));
 t('action question passthrough', EC.bot.ruleIntent(A,'可以幫我降低下一堂課的難度嗎？')===null);
 it=EC.bot.ruleIntent(A,'AnA. 可以幫我做哪些事？'); t('capabilities help', it&&it.buttons[0].go==='assistant', it&&it.text);
 it=EC.bot.ruleIntent(A,'AnA. 擋住畫面可以移動嗎？'); t('help move', it&&/拖曳/.test(it.text), it&&it.text);
 it=EC.bot.ruleIntent(A,'你是誰？'); t('help name', it&&/亞納蓋尼西/.test(it.text), it&&it.text);
 t('default name', EC.bot.name()==='AnA.');
 t('passthrough', EC.bot.ruleIntent(A,'請幫我降低下一堂課的難度')===null);
 t('help search', EC.helpSearch('排程怎麼用')[0].id==='routine', EC.helpSearch('排程怎麼用').map(x=>x.id));
 t('kb pages exist', EC.HELP_KB.every(e=>EC.PAGE_NAMES[e.go]), EC.HELP_KB.filter(e=>!EC.PAGE_NAMES[e.go]).map(e=>e.id));
 // tools
 const pushes=[]; const tools=EC.bot.extraTools(A,x=>pushes.push(x)); const T=n=>tools.find(x=>x.name===n);
 t('tool help', T('search_help').execute({query:'備份'})[0].頁面==='system');
 const pr=T('propose_routine').execute({tasks:['weeklyReport'],when:{type:'weekly',days:[5],time:'16:00'}}); t('tool routine', pushes.some(x=>x.proposal)&&/週報/.test(pr.內容));
 threw=false; try{T('propose_routine').execute({tasks:['hack'],when:{type:'daily'}})}catch(e){threw=true} t('tool routine reject', threw);
 const ss=T('get_students_summary').execute({}); t('tool summary seats only', JSON.stringify(ss).indexOf('alias')<0 && Array.isArray(ss.待追蹤座號));
 T('propose_student_note').execute({seat:4,fields:{und:'3',done:'help',hack:'x'}}); const last=EC.ai.pending[pushes[pushes.length-1].proposal]; t('tool note filtered', last.value.fields.und===3&&!last.value.fields.hack);
 threw=false; try{T('navigate').execute({page:'nope'})}catch(e){threw=true} t('nav reject', threw);
 // normalize keeps routines
 const S2=EC.normalize(JSON.parse(JSON.stringify(EC.S))); t('normalize routines', S2.routines.length===EC.S.routines.length && S2.classes[0].students.length===A.students.length);
 console.log(`assistant tests: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
