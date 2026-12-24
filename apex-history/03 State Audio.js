'use strict';

// ============================================================================
// APEX HISTORY - CORE STATE, AUDIO ENGINE & PROS/CONS SYSTEM (03-state-audio.js)
// ============================================================================

// ============================================================================
// SECTION 1: PROCEDURAL WEBAUDIO ENGINE & SOUND PROFILES
// ============================================================================
const AUDIO_CHANNEL_CONFIG = {
  masterVolume: 0.85,
  sfxVolume: 0.90,
  ambientVolume: 0.25,
  minSoundIntervalMs: 45,
  maxConcurrentVoices: 10
};

const audioRuntime = {
  lastPlayedByType: {},
  activeVoices: 0,
  totalPlayed: 0,
  muted: false
};

const AUDIO_SOUND_PRESETS = {
  click:     { wave: 'sine',     f1: 520, f2: 520,  dur: 0.05, vol: 0.05 },
  coin:      { wave: 'triangle', f1: 880, f2: 1174, dur: 0.15, vol: 0.07 },
  war:       { wave: 'sawtooth', f1: 140, f2: 38,   dur: 0.54, vol: 0.14 },
  revolt:    { wave: 'sawtooth', f1: 140, f2: 38,   dur: 0.54, vol: 0.14 },
  nuke:      { wave: 'sawtooth', f1: 90,  f2: 28,   dur: 0.65, vol: 0.16 },
  battle:    { wave: 'square',   f1: 195, f2: 55,   dur: 0.15, vol: 0.06 },
  capture:   { wave: 'triangle', f1: 440, f2: 659,  dur: 0.42, vol: 0.09 },
  victory:   { wave: 'triangle', f1: 440, f2: 880,  dur: 0.45, vol: 0.10 },
  build:     { wave: 'triangle', f1: 320, f2: 480,  dur: 0.18, vol: 0.07 },
  research:  { wave: 'sine',     f1: 600, f2: 920,  dur: 0.22, vol: 0.07 },
  diplomacy: { wave: 'sine',     f1: 420, f2: 560,  dur: 0.20, vol: 0.06 },
  march:     { wave: 'square',   f1: 120, f2: 90,   dur: 0.10, vol: 0.04 },
  naval:     { wave: 'sine',     f1: 240, f2: 180,  dur: 0.24, vol: 0.06 },
  alert:     { wave: 'sawtooth', f1: 620, f2: 440,  dur: 0.22, vol: 0.08 },
  explosion: { wave: 'sawtooth', f1: 110, f2: 24,   dur: 0.45, vol: 0.15 }
};

function audioCanPlayNow(type) {
  if (audioRuntime.muted) return false;
  if (audioRuntime.activeVoices >= AUDIO_CHANNEL_CONFIG.maxConcurrentVoices) return false;
  const nowMs = Date.now();
  const last = audioRuntime.lastPlayedByType[type] || 0;
  if (nowMs - last < AUDIO_CHANNEL_CONFIG.minSoundIntervalMs) return false;
  audioRuntime.lastPlayedByType[type] = nowMs;
  return true;
}

function playSound(type) {
  if (typeof soundEnabled !== 'undefined' && !soundEnabled) return;
  if (!audioCanPlayNow(type)) return;
  try {
    if (typeof audioCtx === 'undefined' || !audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const volScale = AUDIO_CHANNEL_CONFIG.masterVolume * AUDIO_CHANNEL_CONFIG.sfxVolume;
    audioRuntime.activeVoices++;
    audioRuntime.totalPlayed++;
    osc.onended = () => {
      audioRuntime.activeVoices = Math.max(0, audioRuntime.activeVoices - 1);
    };

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.05 * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'coin') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174, now + 0.05);
      gain.gain.setValueAtTime(0.07 * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'war' || type === 'revolt' || type === 'nuke') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(type === 'nuke' ? 90 : 140, now);
      osc.frequency.linearRampToValueAtTime(38, now + 0.52);
      gain.gain.setValueAtTime(0.14 * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      osc.start(now);
      osc.stop(now + 0.54);
    } else if (type === 'battle') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
      gain.gain.setValueAtTime(0.06 * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'capture' || type === 'victory') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.08);
      osc.frequency.setValueAtTime(659, now + 0.16);
      if (type === 'victory') osc.frequency.setValueAtTime(880, now + 0.25);
      gain.gain.setValueAtTime(0.09 * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.42);
    } else {
      const preset = AUDIO_SOUND_PRESETS[type] || AUDIO_SOUND_PRESETS.click;
      osc.type = preset.wave;
      osc.frequency.setValueAtTime(preset.f1, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, preset.f2), now + preset.dur);
      gain.gain.setValueAtTime(preset.vol * volScale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + preset.dur);
      osc.start(now);
      osc.stop(now + preset.dur);
    }
  } catch (e) {
    audioRuntime.activeVoices = Math.max(0, audioRuntime.activeVoices - 1);
  }
}

// ============================================================================
// SECTION 2: CORE WORLD STATE & CANVAS BOOTSTRAP
// ============================================================================
const WORLD_W = 2000, WORLD_H = 1000;
let topologyData = null;
let projection = null;
let pathGen = null;
let graticulePath = null;

const state = {
  scenario: 'modern', turn: 1, year: 2026, month: 0, speed: 0,
  mapMode: 'political', playerId: '818', fogOfWar: true, collapsed: false, nuclearMod: true,
  countries: [], provinces: [], seaZones: [], nations: {},
  marches: [], queuedMarches: [], clashes: [], captureFlashes: [], sparks: [], floats: [], sectors: [], events: [],
  pendingOffers: [], hazards: [],
  selectedProvIdx: null, targetingFromIdx: null,
  drawMode: false, drawingPoints: null,
  animClock: 0, dirtyMap: true, lastCacheTime: 0, shakeTime: 0, resolvingTurn: false,
  stocks: {
    ind: { nameAr: 'أسهم الصناعة 🏭', nameEn: 'Industry Shares 🏭', price: 100, owned: 0, delta: 0 },
    agr: { nameAr: 'أسهم الزراعة والقمح 🌾', nameEn: 'Agriculture Shares 🌾', price: 85, owned: 0, delta: 0 },
    arm: { nameAr: 'أسهم التسليح ⚔️', nameEn: 'Defense Shares ⚔️', price: 120, owned: 0, delta: 0 },
    trd: { nameAr: 'أسهم التجارة والموانئ 🚢', nameEn: 'Maritime Trade Shares 🚢', price: 95, owned: 0, delta: 0 }
  }
};

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}

const canvas = document.getElementById('map-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const cacheCanvas = document.createElement('canvas');
const cacheCtx = cacheCanvas.getContext('2d', { alpha: false });
let transform = { x: 0, y: 0, k: 1 }, zoomBehavior = null, dpr = Math.min(1.5, window.devicePixelRatio || 1);
let lastFrameTime = 0, liveTickAccum = 0;

// ============================================================================
// SECTION 3: CORE UTILITIES, SPENDING, TOASTS, LOGGING & BANNERS
// ============================================================================
function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmtNum(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? '-' : '', v = Math.abs(num);
  if (v >= 1e9) return sign + (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return sign + (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e4) return sign + (v / 1e3).toFixed(1) + 'K';
  return sign + Math.round(v).toLocaleString('en-US');
}

function spendGold(n, amount) {
  if (!n) return false;
  if (n.gold <= 0) {
    playSound('war');
    toast(lang === 'ar' ? '💸 وصلت للسالب! فلوسك خلصت ولا يمكنك الشراء حتى تجمع أموالاً.' : '💸 Negative balance! You cannot buy anything.', 'err');
    return false;
  }
  if (n.gold < amount) {
    playSound('war');
    toast(lang === 'ar' ? `💸 فلوسك خلصت أو لا تكفي! تحتاج ${fmtNum(amount)} 💰 (رصيدك: ${fmtNum(n.gold)})` : `💸 Not enough gold! Need ${fmtNum(amount)}`, 'err');
    return false;
  }
  n.gold -= amount;
  return true;
}

function hashColor(str) {
  const s = String(str || '0');
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const h = ((hash >>> 0) * 137.508) % 360;
  const sat = (48 + ((hash >>> 8) & 15)) / 100;
  const lig = (36 + ((hash >>> 12) & 11)) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lig - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function toast(msg, type = 'info') {
  const box = document.getElementById('toast-box');
  if (!box) return;
  const el = document.createElement('div');
  const bg = type === 'err' ? 'bg-rose-900/95 border-rose-500 text-rose-100' :
             type === 'ok' ? 'bg-emerald-900/95 border-emerald-500 text-emerald-100' : 'bg-slate-900/95 border-amber-500 text-amber-100';
  while (box.children && box.children.length >= 3) {
    if (box.firstElementChild) box.firstElementChild.remove();
    else break;
  }
  el.className = `px-4 py-2 rounded-full border text-xs font-bold shadow-lg ${bg} transition-opacity duration-300 text-center`;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => { if (el.remove) el.remove(); }, 300); }, 2700);
}

function logEvent(msg) {
  if (!state.events) state.events = [];
  state.events.unshift({ turn: state.turn, msg, ts: Date.now() });
  if (state.events.length > 50) state.events.pop();
  const listEl = document.getElementById('events-list');
  if (listEl) {
    listEl.innerHTML = state.events.slice(0, 12).map(e =>
      `<div class="border-b border-slate-800/80 pb-1"><span class="text-amber-400 font-bold">[T${e.turn}]</span> ${e.msg}</div>`
    ).join('');
  }
}

function showVictoryBanner(title, sub, flag = '🏆') {
  const b = document.getElementById('victory-banner');
  if (!b) return;
  const flagEl = document.getElementById('vic-flag');
  const titleEl = document.getElementById('vic-title');
  const subEl = document.getElementById('vic-sub');
  if (flagEl) flagEl.textContent = flag;
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub;
  b.classList.remove('hidden', 'victory-anim');
  void b.offsetWidth;
  b.classList.add('victory-anim');
  playSound('victory');
  setTimeout(() => b.classList.add('hidden'), 3700);
}

// ==================== PERFORMANCE MODE (ANTI-LAG) ====================
function togglePerformanceMode() {
  if (typeof state === 'undefined' || !state) return false;
  state.perfMode = !state.perfMode;
  if (typeof setRenderQualityMode === 'function') setRenderQualityMode(state.perfMode ? 'performance' : 'epic');
  state.dirtyMap = true;
  if (typeof playSound === 'function') playSound('click');
  if (typeof toast === 'function' && typeof t === 'function') {
    toast(state.perfMode ? t('perfModeOn') : t('perfModeOff'), 'info');
  }
  return state.perfMode;
}
