const fs=require('fs'),vm=require('vm'),path=require('path').join(__dirname,'..','js')+'/';
const ctx={console,setTimeout,clearTimeout,setInterval(){return 0},clearInterval(){},Date,Math,JSON,Promise,Intl,KeyboardEvent:function(){}};
ctx.window=ctx; ctx.document={addEventListener(){},getElementById(){return null},querySelectorAll(){return []}}; ctx.localStorage={_s:{},getItem(k){return this._s[k]??null},setItem(k,v){this._s[k]=v},removeItem(k){delete this._s[k]}};
vm.createContext(ctx);
for(const f of ['core.js','charts.js','engines.js','students.js','localize.js','planner.js','ai.js','bot.js','demo.js','ui.js']) vm.runInContext(fs.readFileSync(path+f,'utf8'),ctx,{filename:f});
const EC=ctx.EC; let pass=0,fail=0; const t=(n,c,i='')=>{ if(c)pass++; else {fail++; console.log('FAIL',n,i);} };
const J=o=>JSON.stringify(o);
// ---- 單元解析
t('units per lesson', J(EC.parseUnits('甲\n乙\n丙',3).map(u=>u.n))==='[1,1,1]' && EC.parseUnits('甲\n乙\n丙',3)[0].topicPerLesson);
t('units with counts', J(EC.parseUnits('甲｜2\n乙｜3\n丙｜1',6).map(u=>u.n))==='[2,3,1]');
t('units auto distribute', EC.parseUnits('甲\n乙',8).reduce((a,u)=>a+u.n,0)===8, J(EC.parseUnits('甲\n乙',8)));
t('units trimmed when over', EC.parseUnits('甲｜5\n乙｜5',6).reduce((a,u)=>a+u.n,0)===6);
t('units merge when too many', (()=>{const u=EC.parseUnits('甲｜2\n乙｜2\n丙｜3\n丁｜1\n戊｜2',4);return u.reduce((a,x)=>a+x.n,0)===4&&u.length<=4&&u.map(x=>x.name).join('').includes('戊')})(), J(EC.parseUnits('甲｜2\n乙｜2\n丙｜3\n丁｜1\n戊｜2',4)));
t('units empty', EC.parseUnits('',5).length===0);
// ---- 規則式課程規劃
EC.S=EC.blankState();
const inp={...EC.newCoursePlanInput(null),title:'生活中的資料分析',lessons:9,minutes:45,units:'認識資料｜2\n圖表製作｜4\n成果發表',locale:{type:'離島',place:'澎湖縣',langs:['華語','臺灣台語'],langNote:'部分學生習慣台語',context:'',examples:'漁獲重量與價格\n民宿房價'},network:'無網路'};
const r=EC.generateCoursePlanRule(inp);
t('lesson count', r.lessons.length===9, r.lessons.length);
t('flow sums', r.lessons.every(l=>l.flow.reduce((a,f)=>a+f.minutes,0)===45), J(r.lessons.map(l=>l.flow.reduce((a,f)=>a+f.minutes,0))));
t('units continuous', J(r.units.map(u=>[u.from,u.to]))==='[[1,2],[3,6],[7,9]]', J(r.units));
t('local example used', r.lessons.some(l=>/漁獲/.test(l.localExample)) && r.lessons.some(l=>/民宿/.test(l.localExample)));
t('localization advice', r.localization.some(a=>/語言支持（依教師說明/.test(a)) && r.localization.some(a=>/紙本與離線/.test(a)) && r.localization.some(a=>/刻板/.test(a)));
t('offline note in flow', r.lessons.some(l=>l.flow.some(f=>/離線/.test(f.activity))));
t('tiers present', r.lessons.every(l=>l.tiers.basic&&l.tiers.std&&l.tiers.adv));
t('level progression', r.lessons[0].level<=r.lessons[8].level);
t('no locale no advice', EC.generateCoursePlanRule({...inp,locale:{type:'',langs:['華語']}}).localization.length===0);
// ---- 正規化 AI 結果
const fake={title:'AI 版',goals:['目標一'],lessons:[{no:1,topic:'AI 第一堂',flow:[{label:'暖身',minutes:7,activity:'x'},{label:'練習',minutes:99,activity:'y'}],level:9,tiers:{basic:'b'}},{no:2,topic:'AI 第二堂'}]};
const n=EC.normalizeCoursePlan(fake,inp);
t('norm count', n.lessons.length===9);
t('norm minutes fixed', n.lessons[0].flow.reduce((a,f)=>a+f.minutes,0)===45 && n.lessons[0].flow.length===2);
t('norm level clamp', n.lessons[0].level===5);
t('norm keeps ai text', n.lessons[0].topic==='AI 第一堂' && n.lessons[1].topic==='AI 第二堂' && n.title==='AI 版' && n.goals[0]==='目標一');
t('norm tier fill', n.lessons[0].tiers.basic==='b' && n.lessons[0].tiers.std.length>3);
t('norm units rebuilt', n.units.length>=1 && n.units[0].from===1);
(async()=>{
 // ---- 產生（規則式／模擬 AI）
 let cp=await EC.generateCoursePlan(inp); t('gen rule mode', cp.mode==='rule' && EC.S.coursePlans.length===1);
 EC.cap.sample=Object.assign(async()=>({text:''}),{json:async(prompt)=>{ ctx.__p=prompt; return fake; }}); EC.S.settings.aiEnabled=true;
 cp=await EC.generateCoursePlan(inp); t('gen ai mode', cp.mode==='ai' && cp.plan.lessons.length===9 && cp.plan.title==='AI 版');
 t('ai prompt has locale', /澎湖縣/.test(ctx.__p) && /刻板/.test(ctx.__p) && /剛好 9 堂/.test(ctx.__p));
 EC.cap.sample=Object.assign(async()=>({text:''}),{json:async()=>{throw {code:'rate_limited'}}});
 cp=await EC.generateCoursePlan(inp); t('ai fail falls back', cp.mode==='rule' && /改用規則式/.test(cp.note));
 EC.cap.sample=null;
 // ---- 示範班級：地域、分組、教案
 EC.S=EC.blankState(); EC.loadDemo(); const A=EC.S.classes[0], D=EC.S.classes[3];
 t('demo locale', A.locale.type==='都會區' && D.locale.type==='離島' && /漁獲/.test(D.locale.examples));
 const sug=EC.suggestTiers(A,3);
 const seat=g=>sug.groups[g].map(x=>x.seat);
 t('tiers basic has flagged', seat('basic').includes(6) && seat('basic').includes(13), J(seat('basic')));
 t('tiers cover roster', seat('basic').length+seat('std').length+seat('adv').length+sug.unknown.length===A.students.filter(s=>s.active).length);
 t('tiers adv nonempty', seat('adv').length>0 && seat('std').length>0, J([seat('std').length,seat('adv').length]));
 t('score range', Object.values(sug.groups).flat().every(x=>x.score>=0&&x.score<=100));
 A.tiering={confirmed:true,confirmedAt:new Date().toISOString(),recent:3,groups:{basic:sug.groups.basic.map(x=>x.sid),std:sug.groups.std.map(x=>x.sid),adv:sug.groups.adv.map(x=>x.sid)}};
 EC.S.activeClassId=A.id;
 const d=EC.decideForClass(A); const pr=EC.generatePlanRule(A,{...d,lessonNo:6},null,0);
 t('plan basic seats', /對象：基礎組（座號 [^）]*6/.test(pr.sections.exBasic), pr.sections.exBasic.slice(0,80));
 t('plan adv seats', /對象：挑戰組（座號/.test(pr.sections.exAdvanced));
 t('plan remedial seats', /個別補救/.test(pr.sections.remedial) && /座號 13/.test(pr.sections.remedial));
 t('plan locale A', /在地連結/.test(pr.sections.lecture) && /地域背景（都會區・臺北市）/.test(pr.sections.notes), pr.sections.notes.slice(-200));
 const prD=EC.generatePlanRule(D,{...EC.decideForClass(D),lessonNo:5},null,1);
 t('plan locale D', /民宿|漁獲|潮汐/.test(prD.sections.lecture+prD.sections.exGeneral) && /紙本與離線/.test(prD.sections.notes) && /語言資源：學生也使用臺灣台語/.test(prD.sections.notes) && !/語言支持/.test(prD.sections.notes));
 t('no duplicate apply', (EC.applyLocale(prD.sections,D,'x',1).notes.match(/地域背景/g)||[]).length===1);
 t('tier ctx seats only', !/alias/.test(J(EC.tierContext(A))) && EC.tierContext(A).基礎組座號.includes(6));
 t('ai ctx has locale', EC.ai.ctx(A).地域背景.地區類型==='都會區' && EC.ai.ctx(A).分層分組.挑戰組座號.length>0);
 // full plan path (rule) stores
 const plan=await EC.generatePlan(A,{...d,lessonNo:6},{forceRule:true}); t('generatePlan has tiers', /對象：標準組/.test(plan.sections.exGeneral));
 // ---- 跨班級比較
 const R=EC.compareByRegion(EC.liveClasses());
 t('compare rows', R.rows.length===4 && R.regions.some(x=>x.region==='離島') && R.regions.find(x=>x.region==='城鎮').classes===2);
 t('compare metrics', R.rows.every(x=>x.avg3===null||(x.avg3>=0&&x.avg3<=100)));
 t('compare trend numeric or null', R.rows.every(x=>x.trend===null||typeof x.trend==='number'));
 // ---- 套用到班級
 const cp2=await EC.generateCoursePlan(inp); EC.applyCoursePlanToClass(cp2,D);
 t('apply syllabus', D.course.syllabus.length===9 && D.course.totalLessons===9 && D.course.units.length===3 && D.environment.duration===45);
 t('apply locale', D.locale.place==='澎湖縣');
 // ---- 正規化保留
 const S2=EC.normalize(JSON.parse(J(EC.S))); t('normalize keeps', S2.coursePlans.length===EC.S.coursePlans.length && S2.classes[0].tiering.confirmed && S2.classes[0].locale.type==='都會區');
 const restored=EC.validateBackup(EC.backupJSON());
 t('JSON backup preserves course plans', restored.coursePlans.some(x=>x.id===cp2.id));
 t('JSON backup preserves locale and tiers', restored.classes.find(x=>x.id===D.id).locale.place==='澎湖縣' && restored.classes.find(x=>x.id===A.id).tiering.confirmed);
 // ---- Word parts
 const parts=EC.coursePlanParts(cp2); t('docx parts', parts.some(p=>p.h3&&/第 1 堂/.test(p.h3)) && parts[0].h);
 console.log(`localize tests: ${pass} passed, ${fail} failed`); process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
