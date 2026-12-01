/* AI 智學羅盤 — 教師自備 AI 金鑰：Claude（Anthropic）、ChatGPT（OpenAI）、Gemini（Google）
   只在沒有平台 AI 的環境使用（例如 GitHub Pages／安裝的 App）。
   金鑰只存在這台裝置的瀏覽器（localStorage 或本次開啟期間），不寫進程式碼、不進入 JSON 備份、不同步到其他裝置。
   對網站其他部分提供與平台 sample 能力相同的介面：sample(prompt|messages, {modelTier, tools, onText}) → {text}；sample.json(prompt) → 物件。 */
{
const EC = window.EC;
const KEY = 'aizx.apikey.v2', OLD = 'aizx.apikey.v1';
EC.AI_PROVIDERS = {
  claude: { name: 'Claude', full: 'Claude（Anthropic）', ph: 'sk-ant-…', test: /^sk-ant-[\w-]{20,}$/, console: 'https://console.anthropic.com/settings/keys',
    models: [['claude-sonnet-5-5', 'Claude Sonnet 5.5（建議：品質與速度平衡）'], ['claude-opus-5-5', 'Claude Opus 5.5（品質最高、較慢）'], ['claude-haiku-5-5', 'Claude Haiku 5.5（最快、最便宜）']], quick: 'claude-haiku-5-5' },
  openai: { name: 'ChatGPT', full: 'ChatGPT（OpenAI）', ph: 'sk-…', test: /^sk-[\w-]{20,}$/, console: 'https://platform.openai.com/api-keys',
    models: [['gpt-6.2-sol', 'GPT-6.2 Sol（建議：品質與費用平衡）'], ['gpt-6.2-astra', 'GPT-6.2 Astra（品質最高、較慢）'], ['gpt-6.1-terra', 'GPT-6.1 Terra（較快）'], ['gpt-6-luna', 'GPT-6 Luna（最快、最便宜）']], quick: 'gpt-6-luna' },
  gemini: { name: 'Gemini', full: 'Gemini（Google）', ph: 'AIza…', test: /^[\w-]{30,}$/, console: 'https://aistudio.google.com/apikey',
    models: [['gemini-flash-latest', 'Gemini Flash 最新版（建議，自動更新）'], ['gemini-3.8-flash', 'Gemini 3.8 Flash'], ['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite（最快、最便宜）']], quick: 'gemini-flash-latest' },
};
const PV = EC.AI_PROVIDERS;
/* 舊版（只有 Claude）自動轉換 */
const migrate = () => { for (const st of [localStorage, sessionStorage]) { try { const o = JSON.parse(st.getItem(OLD) || 'null'); if (o?.key) { st.setItem(KEY, JSON.stringify({ active: 'claude', keys: { claude: { key: o.key, model: o.model } } })); st.removeItem(OLD); } } catch {} } };
const state = () => { migrate(); for (const st of [localStorage, sessionStorage]) { try { const v = JSON.parse(st.getItem(KEY) || 'null'); if (v?.keys && Object.values(v.keys).some(k => k?.key)) return { ...v, remember: st === localStorage }; } catch {} } return null; };
const write = (v, remember) => { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch {} if (v && Object.values(v.keys || {}).some(k => k?.key)) (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ active: v.active, keys: v.keys })); };
const K = EC.keyAI = {
  state, providers: PV,
  active: () => { const s = state(); if (!s) return null; const a = s.keys[s.active]?.key ? s.active : Object.keys(s.keys).find(k => s.keys[k]?.key); return a || null; },
  get: (p) => { const s = state(); p = p || K.active(); return s && p && s.keys[p]?.key ? { provider: p, ...s.keys[p], remember: s.remember } : null; },
  has: (p) => !!K.get(p), any: () => !!K.active(),
  mask: (p) => { const k = K.get(p)?.key || ''; return k ? `${k.slice(0, 7)}…${k.slice(-4)}` : ''; },
  model: (p) => { p = p || K.active(); return K.get(p)?.model || PV[p]?.models[0][0]; },
  name: () => PV[K.active()]?.name || 'Claude',
  set(p, key, model, remember) {
    if (!PV[p]) throw new Error('不支援的 AI'); key = String(key || '').trim();
    if (!PV[p].test.test(key)) throw new Error(`${PV[p].name} 金鑰格式不正確（通常以 ${PV[p].ph.replace('…', '')} 開頭）`);
    const s = state() || { active: p, keys: {} }; s.keys[p] = { key, model: model || PV[p].models[0][0] }; s.active = p;
    write(s, remember ?? s.remember ?? true); K.attach();
  },
  setModel(p, model) { const s = state(); if (!s?.keys[p]) return; s.keys[p].model = String(model || '').trim() || PV[p].models[0][0]; write(s, s.remember); },
  setActive(p) { const s = state(); if (!s?.keys[p]?.key) return; s.active = p; write(s, s.remember); K.attach(); },
  remove(p) { const s = state(); if (!s) return; delete s.keys[p]; if (s.active === p) s.active = Object.keys(s.keys).find(k => s.keys[k]?.key) || null; write(s, s.remember); if (!K.any()) K.detach(); else K.attach(); },
  clear() { try { [KEY, OLD].forEach(k => { localStorage.removeItem(k); sessionStorage.removeItem(k); }); } catch {} K.detach(); },
  detach() { if (EC.cap.sampleSource === 'key') { EC.cap.sample = null; EC.cap.sampleSource = null; } },
  /* 只在平台沒有提供 AI 時才接上教師金鑰 */
  attach() { if (EC.cap.sample && EC.cap.sampleSource !== 'key') return false; if (!K.any()) return false; EC.cap.sample = sampler; EC.cap.sampleSource = 'key'; if (EC.ai) EC.ai.blocked = false; return true; },
  /* 向各家查詢這把金鑰可用的模型 */
  async listModels(p) {
    const v = K.get(p); if (!v) throw new Error('尚未設定金鑰');
    if (p === 'claude') { const b = await req('https://api.anthropic.com/v1/models?limit=100', { method: 'GET', headers: hClaude(v.key) }); return (b.data || []).map(m => m.id); }
    if (p === 'openai') { const b = await req('https://api.openai.com/v1/models', { method: 'GET', headers: { authorization: `Bearer ${v.key}` } }); return (b.data || []).map(m => m.id).filter(id => /^(gpt|o\d|chatgpt)/.test(id) && !/audio|realtime|transcribe|tts|image|search|embedding|moderation/.test(id)).sort().reverse(); }
    const b = await req('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { method: 'GET', headers: { 'x-goog-api-key': v.key } });
    return (b.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/.test(m.name) && !/image|tts|audio|live|embedding|robotics/.test(m.name)).map(m => m.name.replace(/^models\//, ''));
  },
};
EC.aiName = () => EC.cap.sampleSource === 'key' ? (PV[K.active()]?.name || 'AI') : 'Claude AI';

/* ---------- HTTP ---------- */
const hClaude = key => ({ 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' });
async function req(url, { method = 'POST', headers = {}, body, signal } = {}) {
  let r; const name = /anthropic/.test(url) ? 'Claude' : /openai/.test(url) ? 'ChatGPT' : 'Gemini';
  try { r = await fetch(url, { method, signal, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined }); }
  catch (e) { if (e?.name === 'AbortError') throw { code: 'aborted', message: '已取消' }; throw { code: 'network', message: `無法連線到 ${name}（請確認網路）` }; }
  let b = null; try { b = await r.json(); } catch {}
  if (!r.ok) {
    const m = b?.error?.message || b?.error?.status || `HTTP ${r.status}`;
    if (r.status === 401 || r.status === 403 || /API key not valid|invalid.*api.?key|incorrect api key/i.test(m)) throw { code: 'auth', message: `${name} 金鑰無效或沒有權限，請到「系統設定中心」重新設定` };
    if (r.status === 429 && /quota|billing|insufficient/i.test(m)) throw { code: 'billing', message: `${name} 帳戶額度不足或超過配額，請到該服務的主控台確認` };
    if (r.status === 429) throw { code: 'rate_limited', message: 'AI 使用次數暫時達上限，請稍後再試' };
    if (r.status === 404 || /model.*(not found|does not exist)|not supported/i.test(m)) throw { code: 'model', message: `${name} 找不到這個模型，請到「系統設定中心」按「載入可用模型」重新選擇` };
    if (r.status === 529 || r.status >= 500) throw { code: 'overloaded', message: `${name} 服務忙碌中，請稍後再試` };
    if (/credit|balance|billing/i.test(m)) throw { code: 'billing', message: `${name} 帳戶額度不足，請到該服務的主控台儲值` };
    throw { code: 'error', message: `${name}：${m}` };
  }
  return b;
}
const tooLong = () => ({ code: 'too_long', message: 'AI 回覆太長被截斷，請減少內容後重試' });
const runTool = async (tools, name, args) => { const t = tools.find(x => x.name === name); if (!t) return { out: { error: '未知工具' }, err: true }; try { return { out: (await t.execute(args || {})) ?? null }; } catch (e) { return { out: { error: e?.message || String(e) }, err: true }; } };
const asText = c => typeof c === 'string' ? c : Array.isArray(c) ? c.map(x => x.text || '').join('') : String(c ?? '');

/* ---------- 三家實作：messages 為 [{role:'user'|'assistant', content:文字}] ---------- */
const IMPL = {
  async claude(v, model, messages, { max, tools, signal }) {
    const msgs = messages.map(m => ({ role: m.role, content: m.content })), apiTools = tools?.length ? tools.map(t => ({ name: t.name, description: t.description || '', input_schema: t.inputSchema || { type: 'object', properties: {} } })) : undefined;
    for (let turn = 0; turn < 8; turn++) {
      const b = await req('https://api.anthropic.com/v1/messages', { headers: hClaude(v.key), signal, body: { model, max_tokens: max, messages: msgs, ...(apiTools ? { tools: apiTools } : {}) } });
      const blocks = b?.content || [], text = blocks.filter(x => x.type === 'text').map(x => x.text).join(''), uses = blocks.filter(x => x.type === 'tool_use');
      if (b?.stop_reason === 'tool_use' && uses.length && tools) { msgs.push({ role: 'assistant', content: blocks }); const res = [];
        for (const u of uses) { const r = await runTool(tools, u.name, u.input); res.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(r.out).slice(0, 20000), ...(r.err ? { is_error: true } : {}) }); }
        msgs.push({ role: 'user', content: res }); continue; }
      if (b?.stop_reason === 'max_tokens') throw tooLong(); return text;
    }
    return '';
  },
  async openai(v, model, messages, { max, tools, signal, json }) {
    const input = messages.map(m => ({ role: m.role, content: asText(m.content) })), apiTools = tools?.length ? tools.map(t => ({ type: 'function', name: t.name, description: t.description || '', parameters: t.inputSchema || { type: 'object', properties: {} } })) : undefined;
    for (let turn = 0; turn < 8; turn++) {
      const b = await req('https://api.openai.com/v1/responses', { headers: { authorization: `Bearer ${v.key}` }, signal, body: { model, input, max_output_tokens: max, ...(apiTools ? { tools: apiTools } : {}), ...(json ? { text: { format: { type: 'json_object' } } } : {}) } });
      const out = b?.output || [], calls = out.filter(x => x.type === 'function_call');
      const text = out.filter(x => x.type === 'message').flatMap(x => x.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('');
      if (calls.length && tools) { input.push(...out.filter(x => x.type === 'function_call' || x.type === 'reasoning'));
        for (const cl of calls) { let args = {}; try { args = JSON.parse(cl.arguments || '{}'); } catch {} const r = await runTool(tools, cl.name, args); input.push({ type: 'function_call_output', call_id: cl.call_id, output: JSON.stringify(r.out).slice(0, 20000) }); }
        continue; }
      if (b?.status === 'incomplete' && /max_output_tokens/.test(b?.incomplete_details?.reason || '')) throw tooLong(); return text;
    }
    return '';
  },
  async gemini(v, model, messages, { max, tools, signal, json }) {
    const contents = messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: asText(m.content) }] }));
    const decl = tools?.length ? [{ functionDeclarations: tools.map(t => { const s = t.inputSchema; return { name: t.name, description: t.description || '', ...(s && s.properties && Object.keys(s.properties).length ? { parameters: s } : {}) }; }) }] : undefined;
    for (let turn = 0; turn < 8; turn++) {
      const b = await req(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { headers: { 'x-goog-api-key': v.key }, signal,
        body: { contents, ...(decl ? { tools: decl } : {}), generationConfig: { maxOutputTokens: max, ...(json && !decl ? { responseMimeType: 'application/json' } : {}) } } });
      const cand = b?.candidates?.[0], parts = cand?.content?.parts || [], calls = parts.filter(p => p.functionCall);
      if (!cand) throw { code: 'blocked', message: `Gemini 沒有回覆內容（${b?.promptFeedback?.blockReason || '可能被安全設定擋下'}）` };
      if (calls.length && tools) { contents.push(cand.content); const res = [];
        for (const p of calls) { const r = await runTool(tools, p.functionCall.name, p.functionCall.args); res.push({ functionResponse: { name: p.functionCall.name, response: r.err ? { error: r.out } : { result: r.out } } }); }
        contents.push({ role: 'user', parts: res }); continue; }
      if (cand.finishReason === 'MAX_TOKENS') throw tooLong();
      return parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
    }
    return '';
  },
};
async function send(prompt, { modelTier = 'default', signal, maxTokens, tools, onText, json } = {}) {
  const v = K.get(); if (!v) throw { code: 'unavailable', message: '尚未設定 API 金鑰' };
  const p = v.provider, model = modelTier === 'quick' ? PV[p].quick : (v.model || PV[p].models[0][0]);
  const max = maxTokens || (modelTier === 'complex' ? 16000 : modelTier === 'quick' ? 1024 : 4096);
  const messages = Array.isArray(prompt) ? prompt : [{ role: 'user', content: String(prompt) }];
  const text = await IMPL[p](v, model, messages, { max, tools, signal, json });
  onText && onText({ text }); return { text, model, provider: p };
}
/* 從回覆中取出 JSON（容許 ```json 區塊或前後說明文字） */
EC.parseJSONText = (t) => {
  t = String(t || '').trim(); const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (fence) t = fence[1].trim();
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  throw { code: 'bad_json', message: 'AI 回傳的格式無法解析，請重試' };
};
async function sampler(prompt, opts) { return send(prompt, opts); }
sampler.json = async (prompt, opts = {}) => { const r = await send(String(prompt) + '\n\n只輸出一個 JSON 物件，不要任何說明文字或 Markdown 標記。', { ...opts, json: true }); return EC.parseJSONText(r.text); };
sampler.viaKey = true;

const orig = EC.initCaps;
EC.initCaps = async () => { await orig(); K.attach(); };
}
