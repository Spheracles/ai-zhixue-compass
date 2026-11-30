const fs=require('fs'),vm=require('vm'),path=require('path').join(__dirname,'..','js')+'/';
const ctx={console,setTimeout,clearTimeout,Date,Math,JSON,Promise,Intl};
ctx.window=ctx; ctx.document={addEventListener(){},getElementById(){return null}}; ctx.localStorage={_s:{},getItem(k){return this._s[k]??null},setItem(k,v){this._s[k]=v},removeItem(k){delete this._s[k]}};
vm.createContext(ctx);
for(const f of ['core.js','charts.js','engines.js','students.js','planner.js','ai.js','demo.js']) vm.runInContext(fs.readFileSync(path+f,'utf8'),ctx,{filename:f});
const EC=ctx.EC; let pass=0,fail=0; const t=(name,cond,info='')=>{ if(cond){pass++;} else {fail++; console.log('FAIL',name,info);} };
const cfg=EC.DEFAULT_DCFG;
// rules
let d=EC.decide({understanding:72,perf:55,perfLabel:'獨立',hard:35,valid:90},cfg,3); t('A lower',d.to===2&&d.rule==='R2',JSON.stringify(d));
d=EC.decide({understanding:88,objective:86,perf:86,perfLabel:'應用',hard:10,valid:95},cfg,3); t('B raise',d.to===4&&d.rule==='R3',d.reasons);
d=EC.decide({understanding:78,perf:70,hard:20,valid:85},cfg,2); t('C keep',d.to===2&&d.rule==='R4');
d=EC.decide({understanding:78,perf:70,hard:20,valid:50},cfg,2); t('low valid confirm',d.to===2&&d.needsConfirm&&d.rule==='R1');
d=EC.decide({understanding:null,perf:70,hard:20,valid:90},cfg,2); t('missing confirm',d.needsConfirm&&d.rule==='R1');
d=EC.decide(null,cfg,3); t('no data',d.needsConfirm&&d.to===3);
d=EC.decide({understanding:90,objective:50,perf:90,hard:5,valid:90},cfg,3); t('contradict',d.rule==='R1'&&d.to===3);
d=EC.decide({understanding:40,perf:30,hard:50,valid:90},cfg,1); t('clamp low',d.to===1);
d=EC.decide({understanding:95,perf:95,hard:5,valid:90},cfg,5); t('clamp high',d.to===5);
d=EC.decide({understanding:95,perf:95,hard:20,valid:90},cfg,3); t('hard too high keep',d.to===3&&d.rule==='R4');
d=EC.decide({understanding:95,perf:95,hard:null,valid:90},cfg,3); t('hard missing confirm',d.to===3&&d.needsConfirm);
d=EC.decide({understanding:40,perf:30,hard:50,valid:90},{...cfg,step:2},4); t('step2',d.to===2);
d=EC.decide({understanding:40,perf:30,hard:50,valid:90},{...cfg,step:5},4); t('step capped 2',d.to===2);
d=EC.decide({understanding:90,perf:78,objective:80,hard:5,valid:90},{...cfg,mode:'weighted',weights:{understanding:1,performance:1,objective:0}},3); t('weighted keep',d.to===3,d.composite);
d=EC.decide({understanding:90,perf:84,hard:5,valid:90},{...cfg,mode:'weighted',weights:{understanding:3,performance:1,objective:1}},3); t('weighted raise',d.to===4,d.composite);
// time allocation
for(const D of [5,10,30,45,50,60,90,120,135,180]) for(let l=1;l<=5;l++) for(const a of ['lower','keep','raise']) { const s=EC.allocate(D,l,{action:a,preferReview:l%2===0,theory:l===3,tiered:true}); t('sum '+D+' L'+l+a,EC.sumMinutes(s)===D, EC.sumMinutes(s)); }
t('fix', EC.sumMinutes(EC.fixTimeline([{minutes:10},{minutes:33},{minutes:7}],90))===90);
// demo
EC.S=EC.blankState(); EC.loadDemo();
const [A,B,C,D]=EC.S.classes; const exp=[2,4,2,3];
[A,B,C,D].forEach((c,i)=>{ const dd=EC.decideForClass(c,false); t('demo '+c.code+' expected Lv'+exp[i], dd.to===exp[i], JSON.stringify({to:dd.to,reasons:dd.reasons})); });
t('demo isDemo', EC.S.classes.every(c=>c.isDemo && c.feedback.every(f=>f.isDemo)));
// plan rule
(async()=>{
 for (const c of [A,B,C]) { const dd=EC.decideForClass(c); const p=await EC.generatePlan(c,dd,{forceRule:true}); t('plan sum '+c.code, EC.sumMinutes(p.timeline)===Number(c.environment.duration)); t('plan 22 sections '+c.code, EC.SECTION_KEYS.every(k=>typeof p.sections[k]==='string'&&p.sections[k].length>0)); t('checks '+c.code, !p.checks.some(x=>x.level==='bad'), JSON.stringify(p.checks)); }
 // offline env
 C.environment.network='無網路'; const pd=await EC.generatePlan(C,EC.decideForClass(C),{forceRule:true}); t('offline no bad', !pd.checks.some(x=>x.fix==='offline'&&x.level==='bad'), JSON.stringify(pd.checks)); t('offline mentions', /離線/.test(Object.values(pd.sections).join('')));
 // teacher style change affects content
 const s1=EC.generatePlanRule(A,EC.decideForClass(A,false),null).sections.interact; A.teaching.style='遊戲化'; const s2=EC.generatePlanRule(A,EC.decideForClass(A,false),null).sections.interact; t('style changes',s1!==s2);
 // online
 A.environment.mode='線上'; const so=EC.generatePlanRule(A,EC.decideForClass(A,false),null).sections.interact; t('online', /分組討論室/.test(so));
 // dedupe hash stable
 const h1=EC.planInputHash(B,EC.latestDecision(B)), h2=EC.planInputHash(B,EC.latestDecision(B)); t('hash stable',h1===h2);
 // NL parse
 const nl=EC.parseNLRule('今天有三分之一的學生無法獨立完成操作，學生普遍不理解提示詞的結構，但對 AI 生成圖片的活動反應熱烈。');
 t('nl independent 67', nl.fields.independent?.value===67, JSON.stringify(nl)); t('nl comp unknown', !nl.fields.comprehension); t('nl errors', nl.commonErrors.some(e=>/提示詞的結構/.test(e)), nl.commonErrors); t('nl positive', nl.positives.length===1, nl.positives);
 const nl2=EC.parseNLRule('測驗平均 78 分，約八成學生理解，有 20% 覺得太難'); t('nl2', nl2.fields.quiz?.value===78 && nl2.fields.comprehension?.value===80 && nl2.fields.hardRatio?.value===20, JSON.stringify(nl2.fields));
 // CSV
 const rows=EC.parseCSV('﻿堂次,日期,理解程度,實作完成率,姓名,太難比例\n6,2026/11/20,0.7,0.65,王小明,0.2\n7,2026-11-27,"80%",abc,李,10\n');
 t('csv rows',rows.length===3); const map=EC.autoMap(rows[0]); t('pii detect', map[4]==='__pii', map); t('auto map', map[0]==='lessonNo'&&map[2]==='comprehension'&&map[3]==='practice'&&map[5]==='hardRatio', map);
 const v=EC.validateImport(A,rows,map); t('validate errors', v.errors.length>=1, v.errors); 
 // survey aggregate
 const sv=EC.newClass({group:{size:4}}); sv.survey.responses=[{answers:{q1:'5',q2:'太困難',q3:'可以獨立完成',q4:'跟得上',q5:'迴圈',q6:'複習'}},{answers:{q1:'3',q2:'適中',q3:'無法完成',q4:'跟不上',q5:'',q6:'維持'}}];
 const ag=EC.aggregateSurvey(sv); t('survey comp 50',ag.comprehension===50); t('survey hard 50',ag.hardRatio===50); t('survey valid 50',ag.validRate===50,ag.validRate);
 // workflow run (no feedback -> fail; demo -> waiting at review)
 const empty=EC.newClass({name:'x'}); EC.S.classes.push(empty); const ex=await EC.runWorkflow(empty,empty.workflows[0],'manual'); t('wf fail no data',ex.status==='failed'&&/尚無/.test(ex.error), ex.error);
 const B2=EC.S.classes[1]; const ex2=await EC.runWorkflow(B2,B2.workflows[0],'manual'); t('wf waiting review',ex2.status==='waiting'&&ex2.steps.find(s=>s.type==='review').status==='waiting', JSON.stringify(ex2.steps.map(s=>[s.type,s.status,s.message])));
 // dedupe on rerun
 const ex3=await EC.runWorkflow(B2,B2.workflows[0],'manual'); t('wf dedupe', ex3.steps.find(s=>s.type==='generate').status==='skipped', ex3.steps.find(s=>s.type==='generate').message);
 // approve + resume
 const pl=B2.plans.find(p=>p.id===ex2.context.planId); pl.status='approved'; pl.approvedAt=new Date().toISOString(); const ex4=await EC.resumeExecution(B2,ex2.id); t('wf resume waiting teach', ex4.steps.find(s=>s.type==='teach').status==='waiting', JSON.stringify(ex4.steps.map(s=>[s.type,s.status])));
 // analysis
 const an=EC.analyzeRule(A); t('analysis 12+', an.findings.length>=11 && an.strategies.length>0, an.findings.length); t('analysis theory practice NA', EC.analyzeRule(B).findings.find(f=>f.key==='practice').finding.includes('不適用'));
 // backup roundtrip
 const bj=EC.backupJSON(); const back=EC.validateBackup(bj); t('backup roundtrip', back.classes.length===EC.S.classes.length && back.classes[0].feedback.length===EC.S.classes[0].feedback.length);
 let threw=false; try{EC.validateBackup('{"a":1}')}catch(e){threw=true} t('backup invalid',threw);
 // remove demo
 const n=EC.removeDemo(); t('remove demo', n===4 && EC.S.classes.every(c=>!c.isDemo) && EC.S.settings.prepLog.every(p=>!p.isDemo));
 // rule chat
 EC.S.classes.push(B2); const rc=EC.ai.ruleChat(B2,'將今天的課程改為 90 分鐘'); t('rulechat duration', rc.proposals.length===1 && EC.ai.pending[rc.proposals[0]].value===90);
 const rc2=EC.ai.ruleChat(B2,'分析最近五堂課的教學成果'); t('rulechat analysis', /最近 5 堂/.test(rc2.text), rc2.text.slice(0,50));
 const pa=await EC.ai.applyAction(B2,EC.ai.pending[rc.proposals[0]]); t('apply duration', B2.environment.duration===90 && EC.sumMinutes(pa.timeline)===90);
 console.log(`pass ${pass} fail ${fail}`);
})().catch(e=>{console.log('ERR',e.stack||e);});
