/* PWA lifecycle — no teacher data in Cache Storage. */
(() => {
  'use strict';
  const EC = window.EC, $ = s => document.querySelector(s);
  const supported = 'serviceWorker' in navigator && window.isSecureContext && /^https?:$/.test(location.protocol) && window.self === window.top;
  if (!supported && window.self !== window.top) { const b = document.getElementById('pwaInstall'); if (b) b.hidden = true; } // 嵌入其他頁面（例如 Claude）時無法安裝，隱藏入口
  let reg, promptEvent, offlineReady = false, otherTabUpdate = false, error = '', checking = false, refreshing = false, persistText = '', cacheInfo = null, cacheProbe = 0;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  const summary = () => `PWA v4｜${installed() ? '獨立 App 模式' : '瀏覽器模式'}｜${navigator.onLine ? '網路已連線' : '目前離線'}｜${offlineReady ? `離線資源已就緒（${cacheInfo.available}/${cacheInfo.total}）` : error || (cacheInfo ? `離線資源不完整（${cacheInfo.available}/${cacheInfo.total}），請連網使用` : supported ? '離線資源準備中' : '需使用 HTTPS／localhost 並在完整瀏覽器開啟')}｜${EC.cap.sample ? (EC.cap.sampleSource === 'key' ? `${EC.aiName()}（教師金鑰，需連線）` : 'Claude 平台 AI（需連線）') : '規則式示範模式'}${persistText ? '｜'+persistText : ''}`;
  function verifyCache() {
    const worker=navigator.serviceWorker?.controller;
    if(!worker) { offlineReady=false; update(); return; }
    const probe=++cacheProbe, channel=new MessageChannel();
    const finish=info=>{if(probe!==cacheProbe)return;cacheInfo=info;offlineReady=!!info?.ready;update();};
    const timeout=setTimeout(()=>{channel.port1.close();finish(null);},4000);
    channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();finish(e.data);};
    try {worker.postMessage({type:'CACHE_STATUS'},[channel.port2]);} catch {clearTimeout(timeout);channel.port1.close();finish(null);}
  }
  function update() {
    document.querySelectorAll('[data-pwa-summary]').forEach(e => {e.textContent = summary();});
    const banner = $('#pwaBanner'), action = $('#pwaBannerAction');
    const waiting = !!reg?.waiting || otherTabUpdate, incomplete=!!cacheInfo&&!cacheInfo.ready;
    $('#pwaDot').hidden = !waiting && navigator.onLine && !promptEvent && !error && !incomplete;
    banner.hidden = !(waiting || !navigator.onLine || error || incomplete);
    $('#pwaBannerText').textContent = waiting ? '新版本已備妥，請先儲存編輯內容，再更新。' : !navigator.onLine ? (offlineReady ? '離線模式：可使用本機教案、回饋及規則式備課。' : '目前離線，資源可能尚未完整快取。') : error || (incomplete ? '離線快取不完整，請先連網使用並檢查更新。' : '');
    action.hidden = !waiting && !error && !incomplete; action.textContent = waiting ? '更新' : '查看';
    action.onclick = waiting ? applyUpdate : openPanel;
    document.documentElement.style.setProperty('--pwa-banner', banner.hidden ? '0px' : `${banner.offsetHeight}px`);
  }
  function openPanel() {
    const steps = installed() ? '已在獨立 App 模式執行。' : ios ? '在 Safari 開啟本網址 → 分享 → 加入主畫面 → 若出現「以網頁 App 開啟」請開啟 → 加入。' : android ? '在 Chrome 開啟本網址 → ⋮ 選單 → 安裝應用程式／新增至主畫面。' : '在 Chrome／Edge 網址列的安裝圖示，或瀏覽器選單選擇安裝此網站為應用程式；macOS Safari 可使用「加入 Dock」（支援版本）。';
    EC.modal({title:'智學羅盤｜安裝與離線中心',body:`<p data-pwa-summary class="note small"></p><h3 class="mt">本裝置安裝方式</h3><p>${EC.esc(steps)}</p><p class="small muted">首次需連網載入完整資源。離線時可使用已保存的資料及規則式分析，不支援遠端 Claude、跨裝置同步或關閉 App 後的背景排程。瀏覽器清除資料、系統回收空間或移除 App 時可能遺失紀錄。</p><p class="small muted">安裝不代表已連接 AI；資料以此裝置為主，請先匯出原網站 JSON，再於新裝置還原。首次更新前也建議備份。若離線快取持續不完整，請先備份資料，再依 README 的故障排除程序重新安裝。</p>`,foot:`${promptEvent && !installed() ? '<button class="btn gold" data-pwa-native>立即安裝</button>' : ''}${reg?.waiting || otherTabUpdate ? '<button class="btn gold" data-pwa-update>儲存後更新</button>' : '<button class="btn" data-pwa-check>檢查更新</button>'}<button class="btn" data-pwa-persist>要求保留資料</button><button class="btn" data-act="backup">JSON 備份</button>`}); update();
  }
  async function applyUpdate() {
    if ((!reg?.waiting && !otherTabUpdate) || refreshing) return;
    if (EC.ai.busy || EC.store.saving) { EC.toast('有工作執行中，請完成後再更新。','warn'); return; }
    if (!(await EC.confirm('更新智學羅盤','請先確認所有表單已按儲存，且沒有尚未完成的工作流程。更新會重新載入頁面；尚未提交的輸入將遺失。',{okText:'儲存並更新'}))) return;
    if (EC.hasUnsaved()) { const result = await EC.save(); if (!result.okLocal && result.okCloud !== true) {EC.toast('儲存失敗，請先匯出備份。','bad');return;} }
    if (otherTabUpdate && !reg?.waiting) {location.reload();return;}
    refreshing = true; reg.waiting?.postMessage({type:'ACTIVATE_UPDATE'});
    setTimeout(()=>{ if(refreshing){refreshing=false;EC.toast('更新尚未完成，請稍後再試。','warn');}},15000);
  }
  async function checkUpdate() {
    if (!reg || checking) {EC.toast('尚無可檢查的 Service Worker。');return;}
    if (!navigator.onLine) {EC.toast('離線中，請連網後再檢查。','warn');return;}
    checking = true;
    try {await reg.update(); EC.toast(reg.waiting ? '有新版本可更新。' : '已檢查更新，若有新版本將顯示提示。');} catch(e) {EC.toast('更新檢查失敗，請稍後重試。','bad');} finally {checking=false;verifyCache();}
  }
  async function requestPersist(){
    if (!navigator.storage?.persist) {EC.toast('此瀏覽器不提供持久儲存申請。','warn');return;}
    try{const granted=await navigator.storage.persist();persistText=granted?'瀏覽器已核准持久儲存':'未核准持久儲存';EC.toast(persistText+'；仍請定期備份。',granted?'ok':'warn');update();}catch{EC.toast('無法申請持久儲存，請使用備份。','warn');}
  }
  async function nativeInstall(){if(!promptEvent){openPanel();return;}const event=promptEvent;promptEvent=null;try{await event.prompt();await event.userChoice;}catch{EC.toast('無法開啟安裝提示，請使用瀏覽器選單。','warn');}update();}
  $('#pwaInstall').addEventListener('click',()=>promptEvent&&!installed()?nativeInstall():openPanel());
  document.addEventListener('click',e=>{const t=e.target.closest('[data-pwa-open],[data-pwa-check],[data-pwa-native],[data-pwa-update],[data-pwa-persist]');if(!t)return;if(t.hasAttribute('data-pwa-open'))openPanel();else if(t.hasAttribute('data-pwa-check'))checkUpdate();else if(t.hasAttribute('data-pwa-native'))nativeInstall();else if(t.hasAttribute('data-pwa-update'))applyUpdate();else requestPersist();});
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;update();});
  window.addEventListener('appinstalled',()=>{promptEvent=null;update();});
  ['online','offline'].forEach(ev=>window.addEventListener(ev,()=>supported?verifyCache():update()));window.addEventListener('resize',update);
  window.addEventListener('hashchange',()=>requestAnimationFrame(update));
  // Keep dynamically re-rendered settings status current without re-rendering teacher forms.
  new MutationObserver(()=>{document.querySelectorAll('[data-pwa-summary]').forEach(e=>{if(e.textContent!==summary())e.textContent=summary();});}).observe($('#main'),{childList:true,subtree:true});
  // Mobile OS may suspend the tab before the normal debounce fires. Local save executes before the first await.
  // Installed apps (esp. iPad/iPhone) can stay open for days; look for a new version when brought back to the foreground.
  let lastAuto=Date.now();
  function autoCheck(){if(!reg||!navigator.onLine||Date.now()-lastAuto<15*60e3)return;lastAuto=Date.now();reg.update().then(update).catch(()=>{});}
  function flush(){if(EC.S.settings.autosave && EC.hasUnsaved() && !EC.store.cloud) EC.save();}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();else if(supported){verifyCache();autoCheck();}else update();});window.addEventListener('pagehide',flush);
  window.addEventListener('storage',e=>{if(e.key==='educompass.v1' && e.newValue!==e.oldValue)EC.toast('其他分頁更新了資料。請備份目前編輯內容，避免同時編輯造成覆蓋。','warn');});
  if(window.visualViewport){const resize=()=>{const v=visualViewport;document.documentElement.style.setProperty('--visual-h',`${v.height}px`);document.documentElement.style.setProperty('--keyboard-offset',`${Math.max(0,innerHeight-v.height-v.offsetTop)}px`);};visualViewport.addEventListener('resize',resize);visualViewport.addEventListener('scroll',resize);resize();}
  if(supported){
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refreshing)location.reload();else{if(cacheInfo)otherTabUpdate=true;verifyCache();}});
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(r=>{
      reg=r;verifyCache();
      r.addEventListener('updatefound',()=>{const w=r.installing;w?.addEventListener('statechange',()=>{if(w.state==='redundant'&&!r.active){error='離線資源安裝失敗，請連網重新整理。';}update();});});
      navigator.serviceWorker.ready.then(verifyCache);update();
    }).catch(()=>{error='離線資源啟用失敗，請使用 HTTPS 或完整瀏覽器。';update();});
  }
  update();
})();
