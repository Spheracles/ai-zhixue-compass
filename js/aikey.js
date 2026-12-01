/* AI 智學羅盤 — 教師自備 Claude API 金鑰（只在沒有平台 AI 的環境使用，例如 GitHub Pages／安裝的 App）
   金鑰只存在這台裝置的瀏覽器（localStorage 或本次開啟期間），不寫進程式碼、不進入 JSON 備份、不同步到其他裝置。
   提供與平台 sample 能力相同的介面：sample(prompt, opts) → {text}；sample.json(prompt, opts) → 物件。 */
{
const EC = window.EC;
const KEY = 'aizx.apikey.v1', API = 'https://api.anthropic.com/v1/messages';
EC.KEY_MODELS = [['claude-sonnet-5-5', 'Claude Sonnet 5.5（建議：品質與速度平衡）'], ['claude-opus-5-5', 'Claude Opus 5.5（品質最高、較慢、費用較高）'], ['claude-haiku-5-5', 'Claude Haiku 5.5（最快、費用最低）']];
const read = () => { for (const st of [localStorage, sessionStorage]) { try { const v = JSON.parse(st.getItem(KEY) || 'null'); if (v?.key) return { ...v, remember: st === localStorage }; } catch {} } return null; };
const K = EC.keyAI = {
  get: read,
  has: () => !!read(),
  mask: () => { const k = read()?.key || ''; return k ? `${k.slice(0, 10)}…${k.slice(-4)}` : ''; },
  model: () => read()?.model || EC.KEY_MODELS[0][0],
  set(key, model, remember) {
    key = String(key || '').trim(); if (!/^sk-ant-[\w-]{20,}$/.test(key)) throw new Error('金鑰格式不正確（應以 sk-ant- 開頭）');
    K.clear(); (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ key, model: model || EC.KEY_MODELS[0][0], at: new Date().toISOString() }));
    K.attach();
  },
  setModel(model) { const v = read(); if (!v) return; (v.remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ key: v.key, model, at: v.at })); },
  clear() { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch {} if (EC.cap.sampleSource === 'key') { EC.cap.sample = null; EC.cap.sampleSource = null; } },
  /* 只在平台沒有提供 AI 時才接上教師金鑰 */
  attach() { if (EC.cap.sample && EC.cap.sampleSource !== 'key') return false; if (!read()) return false; EC.cap.sample = sampler; EC.cap.sampleSource = 'key'; if (EC.ai) EC.ai.blocked = false; return true; },
};

async function post(v, payload, signal) {
  let r;
  try {
    r = await fetch(API, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-api-key': v.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(payload) });
  } catch (e) { if (e?.name === 'AbortError') throw { code: 'aborted', message: '已取消' }; throw { code: 'network', message: '無法連線到 Claude API（請確認網路）' }; }
  let body = null; try { body = await r.json(); } catch {}
  if (!r.ok) {
    const m = body?.error?.message || `HTTP ${r.status}`;
    if (r.status === 401 || r.status === 403) throw { code: 'auth', message: 'API 金鑰無效或沒有權限，請到「系統設定中心」重新設定' };
    if (r.status === 429) throw { code: 'rate_limited', message: 'AI 使用次數暫時達上限，請稍後再試' };
    if (r.status === 529 || r.status >= 500) throw { code: 'overloaded', message: 'Claude 服務忙碌中，請稍後再試' };
    if (r.status === 400 && /credit|balance|billing/i.test(m)) throw { code: 'billing', message: 'API 帳戶額度不足，請到 Anthropic Console 儲值' };
    throw { code: 'error', message: m };
  }
  return body;
}
/* prompt 可為文字或 [{role, content}]；tools 與平台相同格式（name、description、inputSchema、execute），由這裡執行工具迴圈 */
async function send(prompt, { modelTier = 'default', signal, maxTokens, tools, onText } = {}) {
  const v = read(); if (!v) throw { code: 'unavailable', message: '尚未設定 API 金鑰' };
  const model = modelTier === 'quick' ? 'claude-haiku-5-5' : v.model;
  const max_tokens = maxTokens || (modelTier === 'complex' ? 16000 : modelTier === 'quick' ? 1024 : 4096);
  const messages = Array.isArray(prompt) ? prompt.map(m => ({ role: m.role, content: m.content })) : [{ role: 'user', content: String(prompt) }];
  const apiTools = tools?.length ? tools.map(t => ({ name: t.name, description: t.description || '', input_schema: t.inputSchema || { type: 'object', properties: {} } })) : undefined;
  let text = '';
  for (let turn = 0; turn < 8; turn++) {
    const body = await post(v, { model, max_tokens, messages, ...(apiTools ? { tools: apiTools } : {}) }, signal);
    const blocks = body?.content || [];
    text = blocks.filter(b => b.type === 'text').map(b => b.text).join('');
    const uses = blocks.filter(b => b.type === 'tool_use');
    if (body?.stop_reason === 'tool_use' && uses.length && tools) {
      messages.push({ role: 'assistant', content: blocks });
      const results = [];
      for (const u of uses) {
        const t = tools.find(x => x.name === u.name); let out, isErr = false;
        try { out = t ? await t.execute(u.input || {}) : { error: '未知工具' }; if (!t) isErr = true; } catch (e) { out = { error: e?.message || String(e) }; isErr = true; }
        results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(out ?? null).slice(0, 20000), ...(isErr ? { is_error: true } : {}) });
      }
      messages.push({ role: 'user', content: results });
      continue;
    }
    if (body?.stop_reason === 'max_tokens') throw { code: 'too_long', message: 'AI 回覆太長被截斷，請減少內容後重試', text };
    break;
  }
  onText && onText({ text });
  return { text, model };
}
/* 從回覆中取出 JSON（容許 ```json 區塊或前後說明文字） */
EC.parseJSONText = (t) => {
  t = String(t || '').trim(); const fence = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (fence) t = fence[1].trim();
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  throw { code: 'bad_json', message: 'AI 回傳的格式無法解析，請重試' };
};
async function sampler(prompt, opts) { return send(prompt, opts); }
sampler.json = async (prompt, opts = {}) => { const r = await send(String(prompt) + '\n\n只輸出一個 JSON 物件，不要任何說明文字或 Markdown 標記。', opts); return EC.parseJSONText(r.text); };
sampler.viaKey = true;

const orig = EC.initCaps;
EC.initCaps = async () => { await orig(); K.attach(); };
}
