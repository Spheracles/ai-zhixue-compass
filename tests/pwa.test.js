/* Node-only tests: simulate SW events and cache storage, not a real browser install. */
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');let passed=0;
function check(name,condition){assert.ok(condition,name);passed++;console.log('PASS',name);}
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
(async()=>{
 const m=JSON.parse(read('manifest.webmanifest')),html=read('index.html'),sw=read('sw.js');
 check('manifest standalone, relative scope and id',m.display==='standalone'&&m.scope==='./'&&m.start_url==='./'&&m.id==='./');
 check('manifest language and theme',m.lang==='zh-Hant-TW'&&m.theme_color==='#142D40');
 for(const i of m.icons){const b=fs.readFileSync(path.join(root,i.src));const [w,h]=i.sizes.split('x').map(Number);check('icon '+i.src,b.readUInt32BE(16)===w&&b.readUInt32BE(20)===h);}
 check('iOS metadata',html.includes('apple-touch-icon')&&html.includes('viewport-fit=cover'));
 check('manifest and registration script',html.includes('manifest.webmanifest')&&html.includes('js/pwa.js'));
 check('no external stylesheet or script',!/<(?:script|link)[^>]+(?:src|href)="https?:/.test(html));
 const handlers={}, maps=new Map(), scope='https://example.test/ai-zhixue-compass/';let network=0,claim=0,skip=0,failed=false;
 const cache={keys:async()=>[...maps.keys()],delete:async k=>maps.delete(k),open:async k=>{if(!maps.has(k))maps.set(k,new Map());const map=maps.get(k);return {addAll:async reqs=>{for(const req of reqs){const rel=new URL(req.url).pathname.replace('/ai-zhixue-compass/','');if(failed||!fs.existsSync(path.join(root,rel)))throw Error('missing');map.set(req.url,new Response('asset:'+rel));}},match:async r=>map.get(typeof r==='string'?r:r.url)?.clone()};}};
 const ctx=vm.createContext({URL,Request,Response,Set,Promise,caches:cache,fetch:async()=>{network++;throw Error('offline');},self:{registration:{scope},addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>claim++},skipWaiting:()=>skip++}});vm.runInContext(sw,ctx);
 const event=async(n,extra={})=>{let pending;handlers[n]({...extra,waitUntil:p=>pending=p,respondWith:p=>pending=p});return pending;};
 await event('install');const key=[...maps.keys()][0],assets=maps.get(key);check('all listed assets precached',assets.size===JSON.parse(sw.match(/const FILES = (.*);/)[1]).length);
 for(const match of html.matchAll(/(?:src|href)="((?:js|css|img)\/[^"#]+)"/g))check('HTML resource '+match[1],assets.has(scope+match[1]));
 check('offline vendor ZIP',assets.has(scope+'vendor/jszip.min.js'));
 check('offline vendor Word/PPTX',assets.has(scope+'vendor/docx.iife.js')&&assets.has(scope+'vendor/pptxgen.bundle.js'));
 maps.set('other-app',new Map());maps.set('educompass-pwa:/ai-zhixue-compass/:old1',new Map());maps.set('educompass-pwa:/ai-zhixue-compass/:old2',new Map());await event('activate');check('activate claims clients',claim===1);check('other app cache untouched',maps.has('other-app'));check('old cache cleanup',maps.size===3);
 const request=(url,mode='navigate',method='GET')=>({url,mode,method});
 for(const u of [scope,scope+'index.html?x=1']){const r=await event('fetch',{request:request(u)});check('offline navigation '+u,(await r.text())==='asset:index.html');}
 const js=await event('fetch',{request:request(scope+'js/app.js','cors')});check('offline JS',(await js.text())==='asset:js/app.js');
 for(const r of [request('https://outside.test/a','cors'),request(scope+'api/teacher','cors'),request(scope+'index.html','cors','POST')])check('private/unlisted request not intercepted '+r.url,await event('fetch',{request:r})===undefined);
 check('no network for cached files',network===0);
 let status;const port={postMessage:x=>status=x};await event('message',{data:{type:'CACHE_STATUS'},ports:[port]});check('cache probe reports all assets present',status.ready&&status.available===status.total&&status.total===assets.size);
 const savedAsset=assets.get(scope+'js/localize.js');assets.delete(scope+'js/localize.js');await event('message',{data:{type:'CACHE_STATUS'},ports:[port]});check('cache probe detects missing asset',!status.ready&&status.available===status.total-1);assets.set(scope+'js/localize.js',savedAsset);
 for(const f of ['js/localize.js','js/p_courseplan.js','js/p_compare.js'])check('latest v3 module cached '+f,assets.has(scope+f));
 check('course planning app shortcut',m.shortcuts.some(x=>x.url==='./#courseplan'));

 await event('message',{data:{type:'other'}});check('no activation without update command',skip===0);await event('message',{data:{type:'ACTIVATE_UPDATE'}});check('explicit update command',skip===1);
 // failed install rolls back its candidate cache (separate simulated candidate version)
 const next=sw.replace(/const VERSION = '[^']+';/,"const VERSION = 'test-failed';");vm.runInContext(next,vm.createContext({...ctx,self:ctx.self}));failed=true;await assert.rejects(event('install'));check('failed cache rolled back',!maps.has('educompass-pwa:/ai-zhixue-compass/:test-failed')&&maps.has(key));
 // localStorage failure must leave changes dirty, then retry successfully
 const c={console,setTimeout,clearTimeout,Date,Math,JSON,Promise,Intl};c.window=c;c.document={addEventListener(){},getElementById(){return null;}};let denied=false;const local={};c.localStorage={getItem:k=>local[k]??null,setItem(k,v){if(denied)throw Error('quota');local[k]=v;},removeItem:k=>delete local[k]};vm.createContext(c);for(const f of ['core.js','engines.js'])vm.runInContext(read('js/'+f),c);const E=c.EC;E.S.settings.autosave=false;E.markDirty();denied=true;let saved=await E.save();check('quota failure remains unsaved',!saved.okLocal&&E.hasUnsaved()&&!!E.store.error);denied=false;saved=await E.save();check('retry clears unsaved',saved.okLocal&&!E.hasUnsaved()&&!E.store.error);
 console.log('PWA checks:',passed,'passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
