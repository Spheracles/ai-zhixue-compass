/* Build-generated static asset list. Cache only application files, never API or teacher data. */
const VERSION = 'v4-cefaaf8a5067';
const ROOT = new URL(self.registration.scope);
const PREFIX = 'educompass-pwa:' + ROOT.pathname + ':';
const CACHE = PREFIX + VERSION;
const FILES = ["css/app.css", "img/bot/back.png", "img/bot/calm.png", "img/bot/confused.png", "img/bot/face_calm.png", "img/bot/face_confused.png", "img/bot/face_happy.png", "img/bot/face_relax.png", "img/bot/face_smile.png", "img/bot/face_surprise.png", "img/bot/front.png", "img/bot/happy.png", "img/bot/project.png", "img/bot/relax.png", "img/bot/side.png", "img/bot/smile.png", "img/bot/surprise.png", "img/bot/tool.png", "img/bot/walk.png", "img/bot/wave.png", "img/icons/icon-180.png", "img/icons/icon-192.png", "img/icons/icon-512.png", "img/icons/icon.svg", "img/icons/maskable-512.png", "index.html", "js/ai.js", "js/aikey.js", "js/ana3d.js", "js/ana_dock.js", "js/app.js", "js/bot.js", "js/cards.js", "js/charts.js", "js/content.js", "js/core.js", "js/demo.js", "js/engines.js", "js/fx.js", "js/localize.js", "js/p_analysis.js", "js/p_assistant.js", "js/p_classes.js", "js/p_compare.js", "js/p_content.js", "js/p_courseplan.js", "js/p_dashboard.js", "js/p_difficulty.js", "js/p_feedback.js", "js/p_lessons.js", "js/p_planning.js", "js/p_resources.js", "js/p_students.js", "js/p_system.js", "js/p_teacher.js", "js/p_wizard.js", "js/p_workflow.js", "js/planner.js", "js/pwa.js", "js/students.js", "js/ui.js", "manifest.webmanifest", "vendor/docx.iife.js", "vendor/jszip.min.js", "vendor/pptxgen.bundle.js"];
const URLS = new Set(FILES.map(p=>new URL(p,ROOT).href));
const INDEX = new URL('index.html',ROOT).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try {await cache.addAll(FILES.map(p=>new Request(new URL(p,ROOT),{cache:'reload'})));}
  catch(e){await caches.delete(CACHE);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Keep at most one prior cache for recovery; current fetches always use the active version.
  const old=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE);
  await Promise.all(old.slice(0,-1).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('message',e=>{
  if(e.data?.type==='ACTIVATE_UPDATE') { self.skipWaiting(); return; }
  if(e.data?.type==='CACHE_STATUS' && e.ports?.[0]) e.waitUntil((async()=>{
    try { const c=await caches.open(CACHE); const hits=await Promise.all([...URLS].map(u=>c.match(u))); const available=hits.filter(Boolean).length; e.ports[0].postMessage({version:VERSION,available,total:FILES.length,ready:available===FILES.length}); }
    catch { e.ports[0].postMessage({version:VERSION,available:0,total:FILES.length,ready:false}); }
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==ROOT.origin)return;
  if(req.mode==='navigate'&&(u.pathname===ROOT.pathname||u.pathname===new URL(INDEX).pathname)){
    event.respondWith(caches.open(CACHE).then(c=>c.match(INDEX)).then(r=>r||fetch(req)));return;
  }
  if(!URLS.has(u.href))return;
  event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(r=>r||fetch(req)));
});
