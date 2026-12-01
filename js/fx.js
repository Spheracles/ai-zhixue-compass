/* AI 智學羅盤 — 聲音與動態：即時合成 BGM 與音效（Web Audio，無外部音檔）、開站動畫、換頁轉場 */
(function () {
const EC = window.EC, $ = s => document.querySelector(s);
const KEY = 'aizx.fx.v1';
const DEF = { bgm: true, sfx: true, bgmVol: .35, sfxVol: .6, intro: true, trans: true };
const load = () => { try { return { ...DEF, ...(JSON.parse(localStorage.getItem(KEY) || '{}')) }; } catch (e) { return { ...DEF }; } };
const fx = EC.fx = { cfg: load(), ctx: null, unlocked: false };
fx.save = () => { try { localStorage.setItem(KEY, JSON.stringify(fx.cfg)); } catch (e) {} };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ========== 音訊核心 ========== */
let master, sfxBus, bgmBus, comp, delay, delayFb, delayBus;
function ensure() {
  if (fx.ctx) return fx.ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const c = fx.ctx = new AC();
  comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(c.destination);
  master = c.createGain(); master.gain.value = 1; master.connect(comp);
  sfxBus = c.createGain(); sfxBus.connect(master); bgmBus = c.createGain(); bgmBus.gain.value = 0; bgmBus.connect(master);
  delay = c.createDelay(1); delay.delayTime.value = .36; delayFb = c.createGain(); delayFb.gain.value = .32; delayBus = c.createGain(); delayBus.gain.value = .35;
  delay.connect(delayFb); delayFb.connect(delay); delay.connect(delayBus); delayBus.connect(bgmBus);
  applyVol(); return c;
}
function applyVol() {
  if (!fx.ctx) return; const t = fx.ctx.currentTime;
  sfxBus.gain.setTargetAtTime(fx.cfg.sfx ? fx.cfg.sfxVol * .5 : 0, t, .05);
  bgmBus.gain.setTargetAtTime(fx.cfg.bgm && bgmOn ? fx.cfg.bgmVol * .22 : 0, t, .6);
}
fx.applyVol = applyVol;
/* 瀏覽器規定：使用者第一次點擊或按鍵後才能發聲 */
function unlock() {
  const c = ensure(); if (!c) return;
  if (c.state === 'suspended') c.resume();
  if (!fx.unlocked) { fx.unlocked = true; if (fx.cfg.bgm) fx.bgmStart(); }
}
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, unlock, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (!fx.ctx) return; if (document.hidden) fx.ctx.suspend(); else if (fx.unlocked) fx.ctx.resume(); });

const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz
function tone(f, { at = 0, dur = .12, type = 'sine', vol = .3, to = null, attack = .005, bus = null, detune = 0, release = null } = {}) {
  const c = fx.ctx; if (!c) return; const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur + (release ?? dur * .6));
  o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + (release ?? dur * .6) + .05);
}
function noise({ at = 0, dur = .3, from = 500, to = 3000, vol = .2, q = 1.2 } = {}) {
  const c = fx.ctx; if (!c) return; const t = c.currentTime + at, len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .35); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + dur + .05);
}
/* 音效表 */
const SFX = {
  click: () => tone(1650, { dur: .03, type: 'triangle', vol: .12 }),
  nav: () => { noise({ dur: .32, from: 500, to: 2600, vol: .16 }); tone(N(88), { at: .1, dur: .16, vol: .12 }); tone(N(95), { at: .17, dur: .22, vol: .09 }); },
  success: () => [84, 88, 91, 96].forEach((n, i) => tone(N(n), { at: i * .07, dur: .16, vol: .17 })),
  error: () => { tone(330, { dur: .14, type: 'triangle', vol: .2, to: 220 }); tone(247, { at: .12, dur: .2, type: 'triangle', vol: .17, to: 165 }); },
  pop: () => tone(520, { dur: .08, vol: .2, to: 880 }),
  close: () => tone(760, { dur: .08, vol: .14, to: 420 }),
  open: () => [79, 84, 88].forEach((n, i) => tone(N(n), { at: i * .055, dur: .12, vol: .16 })),
  blip: () => { tone(N(86), { dur: .06, vol: .12 }); tone(N(91), { at: .05, dur: .09, vol: .1 }); },
  notify: () => { tone(N(81), { dur: .5, vol: .16, release: .6 }); tone(N(88), { at: .16, dur: .6, vol: .14, release: .8 }); },
  lift: () => tone(300, { dur: .14, vol: .16, to: 620 }),
  land: () => { tone(560, { dur: .12, vol: .14, to: 260 }); tone(90, { at: .08, dur: .08, vol: .2 }); },
  toggle: () => tone(N(84), { dur: .06, type: 'triangle', vol: .14 }),
  boot: () => { noise({ dur: 1.2, from: 200, to: 5000, vol: .07, q: .8 }); [60, 67, 72, 76, 79, 84].forEach((n, i) => tone(N(n), { at: .15 + i * .14, dur: .5, vol: .1, release: 1.2 })); tone(N(96), { at: 1.15, dur: .6, vol: .09, release: 1.4 }); },
};
let lastClick = 0;
fx.play = (name) => {
  if (!fx.cfg.sfx || !SFX[name]) return; const c = ensure(); if (!c || c.state !== 'running') return;
  if (name === 'click') { const n = performance.now(); if (n - lastClick < 70) return; lastClick = n; }
  try { SFX[name](); } catch (e) {}
};

/* ========== BGM：Cmaj7–Am7–Fmaj7–G6 的柔和生成式樂曲（每次和弦內的琶音隨機變化） ========== */
let bgmOn = false, bgmTimer = null, nextT = 0, step = 0;
const BPM = 82, BEAT = 60 / BPM;
const PROG = [[48, [60, 64, 67, 71]], [45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [43, [59, 62, 67, 64]]];
const ARP = [72, 74, 76, 79, 81, 84, 86, 88];
function schedule() {
  const c = fx.ctx; if (!c || !bgmOn) return;
  while (nextT < c.currentTime + .4) {
    const bar = Math.floor(step / 8) % PROG.length, [root, chord] = PROG[bar], s8 = step % 8, at = nextT - c.currentTime;
    if (s8 === 0) {
      chord.forEach((n, i) => { tone(N(n), { at, dur: BEAT * 3.4, type: 'triangle', vol: .05, attack: .9, release: 1.6, bus: bgmBus, detune: i % 2 ? 6 : -6 }); });
      tone(N(root), { at, dur: BEAT * 1.6, vol: .16, attack: .05, release: .6, bus: bgmBus });
    }
    if (s8 === 4) tone(N(root + 7), { at, dur: BEAT * 1.2, vol: .1, attack: .05, release: .5, bus: bgmBus });
    if (Math.random() < (s8 % 2 ? .38 : .7)) {
      const pool = ARP.filter(n => chord.some(cn => (n - cn) % 12 === 0) || Math.random() < .15), n = pool[Math.floor(Math.random() * pool.length)] || 76;
      const o = fx.ctx.createOscillator(), g = fx.ctx.createGain(), t = nextT; o.type = 'sine'; o.frequency.value = N(n);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + BEAT * 1.4);
      o.connect(g); g.connect(bgmBus); g.connect(delay); o.start(t); o.stop(t + BEAT * 1.5);
    }
    nextT += BEAT / 2; step++;
  }
}
fx.bgmStart = () => { const c = ensure(); if (!c || bgmOn) return; bgmOn = true; nextT = c.currentTime + .1; step = 0; bgmTimer = setInterval(schedule, 120); schedule(); applyVol(); };
fx.bgmStop = () => { bgmOn = false; clearInterval(bgmTimer); applyVol(); };

/* ========== 設定面板（頂端列喇叭按鈕） ========== */
const ICON_ON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg>';
const ICON_OFF = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
function paintBtn() { const b = $('#fxBtn'); if (!b) return; const on = fx.cfg.bgm || fx.cfg.sfx; b.innerHTML = on ? ICON_ON : ICON_OFF; b.setAttribute('aria-label', `聲音與動畫設定（${on ? '聲音開啟' : '已靜音'}）`); b.classList.toggle('muted', !on); }
fx.panelHTML = () => {
  const c = fx.cfg, sw = (k, l, d) => `<label class="switch"><input type="checkbox" data-fx="${k}" ${c[k] ? 'checked' : ''}><span>${l}${d ? `<br><span class="tiny muted">${d}</span>` : ''}</span></label>`;
  const rg = (k, l) => `<div class="fx-range"><label for="fx-${k}" class="tiny">${l}</label><input id="fx-${k}" type="range" min="0" max="1" step="0.05" value="${c[k]}" data-fxv="${k}"></div>`;
  return `<div class="fx-panel"><b class="small">聲音</b>${sw('bgm', '背景音樂', '柔和的生成式旋律，每次聽到都略有不同')}${rg('bgmVol', '音樂音量')}${sw('sfx', '介面音效')}${rg('sfxVol', '音效音量')}
    <b class="small" style="margin-top:6px">動畫</b>${sw('intro', '開站動畫', '每次開啟網站時播放約 3 秒')}${sw('trans', '換頁轉場')}
    <div class="row" style="gap:6px;margin-top:4px"><button class="btn sm" type="button" data-fxplay="intro">重播開站動畫</button></div>
    ${!fx.unlocked ? '<p class="tiny muted" style="margin:4px 0 0">瀏覽器規定點擊頁面後才能播放聲音。</p>' : ''}</div>`;
};
function bindPanel(root) {
  root.querySelectorAll('[data-fx]').forEach(i => i.addEventListener('change', () => {
    unlock(); fx.cfg[i.dataset.fx] = i.checked; fx.save();
    if (i.dataset.fx === 'bgm') i.checked ? fx.bgmStart() : fx.bgmStop();
    applyVol(); paintBtn(); fx.play('toggle');
  }));
  root.querySelectorAll('[data-fxv]').forEach(i => i.addEventListener('input', () => { fx.cfg[i.dataset.fxv] = Number(i.value); fx.save(); applyVol(); }));
  root.querySelectorAll('[data-fxv="sfxVol"]').forEach(i => i.addEventListener('change', () => fx.play('success')));
  root.querySelector('[data-fxplay="intro"]')?.addEventListener('click', () => { EC.closePop?.(); fx.intro(true); });
}
fx.bindPanel = bindPanel;

/* ========== 開站動畫（約 3 秒，可略過） ========== */
fx.intro = (force) => {
  let el = $('#intro'); if (!el) return;
  if (!force && (!fx.cfg.intro)) { el.hidden = true; return; }
  const n = el.cloneNode(true); n.hidden = false; n.classList.remove('out'); el.replaceWith(n); el = n;
  const ana = el.querySelector('.intro-ana'); if (ana) { const u = EC.ana3d?.snapshot?.('wave', false); ana.src = u || 'img/bot/wave.png'; }
  if (fx.unlocked) fx.play('boot');
  const total = reduce ? 900 : 3000; let done = false;
  const finish = () => { if (done) return; done = true; clearTimeout(tm); el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('play', 'out'); }, reduce ? 200 : 650);
    EC.bot?.react?.('wave', null, 1600); };
  const tm = setTimeout(finish, total);
  el.onclick = () => { unlock(); finish(); };
  el.querySelector('.intro-skip').onclick = (e) => { e.stopPropagation(); unlock(); finish(); };
  const k = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { finish(); document.removeEventListener('keydown', k); } }; document.addEventListener('keydown', k);
};

/* ========== 換頁轉場：內容浮現＋金色羅盤掃描光帶 ========== */
fx.pageEnter = (route) => {
  if (!fx.cfg.trans || $('#intro') && !$('#intro').hidden) return;
  const main = $('#main'), sw = $('#pgSweep');
  main.classList.remove('pg-enter'); void main.offsetWidth; main.classList.add('pg-enter');
  if (sw && !reduce) { sw.classList.remove('run'); void sw.offsetWidth; sw.classList.add('run'); }
  fx.play('nav');
};

/* ========== 掛到既有介面 ========== */
const _toast = EC.toast; EC.toast = (msg, kind = '') => { fx.play(kind === 'ok' ? 'success' : kind === 'bad' ? 'error' : 'blip'); return _toast(msg, kind); };
const _modal = EC.modal; EC.modal = (o) => { fx.play('pop'); return _modal(o); };
document.addEventListener('click', e => { if (e.target.closest('.btn,.tbtn,.iconbtn,.navitem,.navgrp,[data-go],[data-act],.tab,.chip,.userbtn')) fx.play('click'); }, true);

/* 頂端列按鈕 */
const btn = $('#fxBtn');
if (btn) { paintBtn(); btn.addEventListener('click', e => { e.stopPropagation(); unlock(); const pop = EC.pop ? EC.pop(btn, fx.panelHTML(), { label: '聲音與動畫設定' }) : null; const root = pop || document.querySelector('.pop'); if (root) bindPanel(root); }); }

fx.intro(false);
})();
