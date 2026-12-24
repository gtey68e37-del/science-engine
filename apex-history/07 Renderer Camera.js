'use strict';

// ============================================================================
// 07-renderer-camera.js — Advanced Cartographic Renderer, FX & Camera Engine
// ============================================================================

const RENDER_CONFIG = {
  maxDpr: 1.5,
  mobileMaxDpr: 1.25,
  cacheRebuildDelayMs: 32,
  minZoom: 0.65,
  maxZoom: 20,
  focusDefaultZoom: 2.7,
  focusDurationMs: 420,
  resetDurationMs: 380,
  viewportPaddingWorld: 240,
  fpsSampleWindow: 30,
  lowFpsThreshold: 12,
  highFpsThreshold: 22,
  enableOceanAmbient: true,
  enableTerrainHints: true,
  enableFrontlineGlow: true,
  enableCompassRose: true,
  enableVignette: true,
  enableBadgeLod: true
};

const renderMetrics = {
  fps: 60,
  frameTimeMs: 16.6,
  samples: [],
  lowPerfMode: false,
  drawnProvinces: 0,
  culledProvinces: 0,
  drawnBadges: 0,
  cacheBuilds: 0
};

let pointerDownPos = null;
let pointerMoveDist = 0;
let lastTapTime = 0;
let lastTapPos = null;

// ==================== MATH, COLOR & SAFETY HELPERS ====================
function rcClamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return val < min ? min : (val > max ? max : val);
}

function rcLerp(a, b, t) {
  return a + (b - a) * rcClamp(t, 0, 1);
}

function rcSmoothstep(edge0, edge1, x) {
  const t = rcClamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

function rcSafeRadius(r, minR = 0.05) {
  if (!Number.isFinite(r) || r < minR) return minR;
  return r;
}

const _hexRgbCache = new Map();
function rcHexToRgb(hex) {
  if (typeof hex !== 'string') return { r: 71, g: 85, b: 105 };
  const cached = _hexRgbCache.get(hex);
  if (cached) return cached;

  const trimmed = hex.trim();
  if (trimmed.startsWith('hsl(')) {
    const m = trimmed.match(/hsl\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/i);
    if (m) {
      const h = parseFloat(m[1]) % 360, sat = parseFloat(m[2]) / 100, lig = parseFloat(m[3]) / 100;
      const c = (1 - Math.abs(2 * lig - 1)) * sat;
      const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
      const m0 = lig - c / 2;
      let r = 0, g = 0, b = 0;
      if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
      else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
      const rgb = { r: Math.round((r + m0) * 255), g: Math.round((g + m0) * 255), b: Math.round((b + m0) * 255) };
      _hexRgbCache.set(hex, rgb);
      return rgb;
    }
  }
  let clean = trimmed.replace('#', '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    const fallback = { r: 71, g: 85, b: 105 };
    _hexRgbCache.set(hex, fallback);
    return fallback;
  }
  const num = parseInt(clean, 16);
  const rgb = { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  if (_hexRgbCache.size > 512) _hexRgbCache.clear();
  _hexRgbCache.set(hex, rgb);
  return rgb;
}

function rcRgbToCss(rgb, alpha = 1) {
  const r = Math.round(rcClamp(rgb.r, 0, 255));
  const g = Math.round(rcClamp(rgb.g, 0, 255));
  const b = Math.round(rcClamp(rgb.b, 0, 255));
  if (alpha >= 0.999) return `rgb(${r},${g},${b})`;
  return `rgba(${r},${g},${b},${rcClamp(alpha, 0, 1).toFixed(3)})`;
}

function rcBlendHex(hexA, hexB, t) {
  const a = rcHexToRgb(hexA);
  const b = rcHexToRgb(hexB);
  return {
    r: rcLerp(a.r, b.r, t),
    g: rcLerp(a.g, b.g, t),
    b: rcLerp(a.b, b.b, t)
  };
}

function rcShadeHex(hex, factor, alpha = 1) {
  const rgb = rcHexToRgb(hex);
  if (factor >= 0) {
    return rcRgbToCss({
      r: rcLerp(rgb.r, 255, factor),
      g: rcLerp(rgb.g, 255, factor),
      b: rcLerp(rgb.b, 255, factor)
    }, alpha);
  }
  const dark = Math.abs(factor);
  return rcRgbToCss({
    r: rcLerp(rgb.r, 0, dark),
    g: rcLerp(rgb.g, 0, dark),
    b: rcLerp(rgb.b, 0, dark)
  }, alpha);
}


function rcTrackFps(dtSeconds) {
  if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return;
  const ms = dtSeconds * 1000;
  renderMetrics.samples.push(ms);
  if (renderMetrics.samples.length > RENDER_CONFIG.fpsSampleWindow) {
    renderMetrics.samples.shift();
  }
  let sum = 0;
  for (let i = 0; i < renderMetrics.samples.length; i++) sum += renderMetrics.samples[i];
  const avgMs = sum / renderMetrics.samples.length;
  renderMetrics.frameTimeMs = avgMs;
  renderMetrics.fps = avgMs > 0 ? Math.min(120, Math.round(1000 / avgMs)) : 60;

  if (renderMetrics.samples.length >= 15) {
    if (!renderMetrics.lowPerfMode && renderMetrics.fps < RENDER_CONFIG.lowFpsThreshold) {
      renderMetrics.lowPerfMode = true;
    } else if (renderMetrics.lowPerfMode && renderMetrics.fps > RENDER_CONFIG.highFpsThreshold) {
      renderMetrics.lowPerfMode = false;
    }
  }
}

function rcIsMobileViewport() {
  return (window.innerWidth || 800) <= 768 || ('ontouchstart' in window);
}

// ==================== CANVAS SIZING & VIEWPORT CULLING ====================
function resizeCanvas() {
  const maxDpr = rcIsMobileViewport() ? RENDER_CONFIG.mobileMaxDpr : RENDER_CONFIG.maxDpr;
  dpr = Math.min(maxDpr, Math.max(1, window.devicePixelRatio || 1));
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const w = Math.floor(vw * dpr);
  const h = Math.floor(vh * dpr);

  canvas.width = w;
  canvas.height = h;
  canvas.style.width = vw + 'px';
  canvas.style.height = vh + 'px';

  cacheCanvas.width = w;
  cacheCanvas.height = h;
  state.dirtyMap = true;
}
window.addEventListener('resize', resizeCanvas);

function getViewportWorldBounds(padWorld = RENDER_CONFIG.viewportPaddingWorld) {
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const k = Math.max(0.1, transform.k || 1);
  const pad = padWorld / Math.min(1.5, k);
  const x0 = (-transform.x) / k - pad;
  const y0 = (-transform.y) / k - pad;
  const x1 = (vw - transform.x) / k + pad;
  const y1 = (vh - transform.y) / k + pad;
  return { x0, y0, x1, y1, vw, vh, k };
}

function isPointInViewport(wx, wy, vpBounds) {
  return wx >= vpBounds.x0 && wx <= vpBounds.x1 && wy >= vpBounds.y0 && wy <= vpBounds.y1;
}

function isCountryBoundsInViewport(bounds, vpBounds) {
  if (!bounds || !bounds[0] || !bounds[1]) return true;
  return !(
    bounds[1][0] < vpBounds.x0 ||
    bounds[0][0] > vpBounds.x1 ||
    bounds[1][1] < vpBounds.y0 ||
    bounds[0][1] > vpBounds.y1
  );
}

// ==================== MAP MODES & PROVINCE COLORING ====================
const IDEOLOGY_PALETTE = {
  democracy: '#2c5b8c',
  monarchy: '#a8842c',
  republic: '#2e6e68',
  communism: '#8f3026',
  fascism: '#484852',
  theocracy: '#226b48',
  technocracy: '#0284c7',
  mercantilism: '#b45309'
};

const TERRAIN_PALETTE = {
  plains: '#4d7c3f',
  fertile: '#2e8544',
  river: '#2a7f4f',
  steppe: '#8b914c',
  desert: '#c8a165',
  mountain: '#6c6f75',
  forest: '#2b5d33',
  jungle: '#1b502b',
  arctic: '#d8e4ec'
};

const INFRA_PALETTE = ['#334155', '#3b82f6', '#6366f1', '#a855f7', '#eab308'];

function getProvinceFill(p) {
  if (!p) return '#475569';

  if (state.mapMode === 'satellite') {
    const n = state.nations[p.owner];
    const base = (n && n.color) || '#475569';
    if (typeof rcHexToRgb === 'function') { const rgb = rcHexToRgb(base); return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.32)`; }
    return base;
  }

  if (state.mapMode === 'political') {
    const n = state.nations[p.owner];
    const base = (n && n.color) || '#475569';
    if (p.terrain === 'mountain' && RENDER_CONFIG.enableTerrainHints) {
      return rcShadeHex(base, -0.07, 1);
    }
    if (p.terrain === 'arctic' && RENDER_CONFIG.enableTerrainHints) {
      return rcRgbToCss(rcBlendHex(base, '#dbeafe', 0.14), 1);
    }
    return base;
  }

  if (state.mapMode === 'diplomacy') {
    const sel = state.selectedProvIdx !== null ? state.provinces[state.selectedProvIdx] : null;
    const refOwner = (sel && !sel.isSea) ? sel.owner : state.playerId;
    const refN = state.nations[refOwner];
    if (p.owner === refOwner) return '#2c5b8c';
    if (refN && refN.wars && refN.wars.has(p.owner)) return '#9e2a2b';
    if (refN && refN.allies && refN.allies.has(p.owner)) return '#2e6f40';
    if (refN && refN.nap && refN.nap.has(p.owner)) return '#2c6e7a';
    return '#2e3848';
  }

  if (state.mapMode === 'infrastructure') {
    if (p.buildings && p.buildings.port > 0) return '#0284c7';
    const idx = Math.min(4, Math.max(0, (p.infra || 1) - 1));
    return INFRA_PALETTE[idx];
  }

  if (state.mapMode === 'culture') {
    const cl = state.nations[p.owner] ? (state.nations[p.owner].cultureLevel || 1) : 1;
    return d3.interpolatePuRd(Math.min(1, cl / 6));
  }

  if (state.mapMode === 'population') {
    return d3.interpolateYlGnBu(Math.min(1, Math.log10(Math.max(8e4, p.pop || 8e4)) / 8.2));
  }

  if (state.mapMode === 'economy') {
    return d3.interpolateYlOrRd(Math.min(1, Math.log10(Math.max(150, p.econ || 150)) / 4.8));
  }

  if (state.mapMode === 'unrest') {
    const r = typeof calcProvinceRevoltRisk === 'function' ? calcProvinceRevoltRisk(p) : 0;
    return r > 32 ? '#991b1b' : (r > 18 ? '#b45309' : '#2e6f40');
  }

  if (state.mapMode === 'ideology') {
    const ideo = state.nations[p.owner] ? state.nations[p.owner].ideology : 'republic';
    return IDEOLOGY_PALETTE[ideo] || '#475569';
  }

  if (state.mapMode === 'terrain') {
    return TERRAIN_PALETTE[p.terrain] || '#446b26';
  }

  return '#475569';
}

function getProvinceSecondaryTint(p) {
  if (!p || p.isSea) return null;
  if (p.fallout > 0) return 'rgba(132, 204, 22, 0.22)';
  if (p.buildings && p.buildings.fort > 0 && state.mapMode === 'political') {
    return 'rgba(255, 255, 255, 0.04)';
  }
  return null;
}

// ==================== STATIC MAP CACHE BUILDER ====================
function drawStaticOceanBackdrop(cctx, vw, vh) {
  const cx = vw * 0.5, cy = vh * 0.5, maxR = Math.max(vw, vh) * 0.88;
  const eraPal = (typeof ERA_SHAPE_PALETTES !== 'undefined' && ERA_SHAPE_PALETTES[state.scenario]) || null;
  const seaTint = (eraPal && eraPal.seaTint) || '#071b2e';
  const seaGrad = cctx.createRadialGradient(cx, cy, 40, cx, cy, maxR);
  if (typeof rcShadeHex === 'function') {
    seaGrad.addColorStop(0, rcShadeHex(seaTint, 0.22, 1));
    seaGrad.addColorStop(0.55, seaTint);
    seaGrad.addColorStop(1, rcShadeHex(seaTint, -0.35, 1));
  } else {
    seaGrad.addColorStop(0, '#0f2b4f'); seaGrad.addColorStop(0.55, '#091b35'); seaGrad.addColorStop(1, '#050f1e');
  }
  cctx.fillStyle = seaGrad; cctx.fillRect(0, 0, vw, vh);
}

const REAL_WORLD_RIVERS = [
  [[32.6,0.4],[31.6,4.8],[31.6,9.5],[32.5,15.6],[33.9,19.2],[31.8,22.0],[32.9,24.1],[32.6,25.7],[31.2,27.2],[30.7,28.1],[31.2,30.0],[30.0,31.3]],
  [[31.2,30.0],[31.4,30.6],[31.8,31.5]],
  [[-73.2,-3.7],[-69.9,-4.2],[-64.8,-3.4],[-60.0,-3.1],[-55.0,-2.4],[-49.8,-0.2]],
  [[25.2,-0.5],[22.0,2.0],[18.5,0.8],[15.3,-4.3],[12.3,-6.0]],
  [[41.0,37.9],[44.4,33.3],[47.8,30.5],[48.5,29.9]],
  [[38.5,37.0],[40.5,35.2],[44.2,32.0],[47.8,30.5]],
  [[-95.2,47.2],[-93.2,44.9],[-90.2,38.6],[-90.0,35.1],[-91.2,30.4],[-89.2,29.1]],
  [[8.5,48.0],[13.5,48.5],[16.4,48.2],[19.0,47.5],[20.5,44.8],[26.1,44.0],[29.6,45.2]],
  [[32.5,57.2],[38.0,57.8],[44.0,56.3],[49.1,55.8],[46.0,51.5],[44.5,48.7],[48.0,46.3]],
  [[78.2,30.1],[80.4,26.4],[83.0,25.3],[85.1,25.6],[88.4,22.6],[90.4,22.0]],
  [[96.0,33.0],[102.0,28.0],[106.5,29.6],[111.3,30.7],[114.3,30.6],[118.8,32.1],[121.8,31.2]]
];

function drawRealWorldRivers(cctx, invK) {
  if (!projection || (state.mapMode !== 'terrain' && state.mapMode !== 'political' && state.mapMode !== 'satellite')) return;
  const isTerrain = state.mapMode === 'terrain';
  cctx.save(); cctx.lineCap = 'round'; cctx.lineJoin = 'round';
  if (isTerrain) {
    cctx.strokeStyle = 'rgba(46,133,68,0.58)'; cctx.lineWidth = Math.max(2.6 * invK, 4.4);
    REAL_WORLD_RIVERS.forEach(pts => { cctx.beginPath(); pts.forEach((pt,i) => { const xy = projection(pt); if (xy) { if (i===0) cctx.moveTo(xy[0],xy[1]); else cctx.lineTo(xy[0],xy[1]); } }); cctx.stroke(); });
  }
  cctx.strokeStyle = isTerrain ? 'rgba(56,189,248,0.94)' : (state.mapMode === 'satellite' ? 'rgba(56,189,248,0.45)' : 'rgba(56,189,248,0.34)');
  cctx.lineWidth = Math.max(0.95 * invK, isTerrain ? 1.9 : 1.0);
  REAL_WORLD_RIVERS.forEach(pts => { cctx.beginPath(); pts.forEach((pt,i) => { const xy = projection(pt); if (xy) { if (i===0) cctx.moveTo(xy[0],xy[1]); else cctx.lineTo(xy[0],xy[1]); } }); cctx.stroke(); });
  cctx.restore();
}

function drawStaticGraticuleAndSeaZones(cctx, invK, vpBounds) {
  if (graticulePath) {
    cctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    cctx.lineWidth = 0.7 * invK;
    cctx.stroke(graticulePath);
  }

  cctx.save();
  cctx.setLineDash([4 * invK, 4 * invK]);
  cctx.strokeStyle = 'rgba(56, 189, 248, 0.17)';
  cctx.lineWidth = 0.8 * invK;
  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.cellPath2d) continue;
    if (sz.centroid && !isPointInViewport(sz.centroid[0], sz.centroid[1], {
      x0: vpBounds.x0 - 220, y0: vpBounds.y0 - 220, x1: vpBounds.x1 + 220, y1: vpBounds.y1 + 220
    })) continue;
    cctx.fillStyle = 'rgba(14, 116, 144, 0.11)';
    cctx.fill(sz.cellPath2d);
    cctx.stroke(sz.cellPath2d);
  }
  cctx.restore();
}

function drawStaticCoastlineGlow(cctx, invK, vpBounds) {
  cctx.save();
  cctx.lineWidth = 5.5 * invK;
  cctx.strokeStyle = 'rgba(14, 165, 233, 0.14)';
  for (let c = 0; c < state.countries.length; c++) {
    const country = state.countries[c];
    if (!country || country.isMicro || !country.path2d) continue;
    if (!isCountryBoundsInViewport(country.bounds, vpBounds)) continue;
    cctx.stroke(country.path2d);
  }
  cctx.lineWidth = 2.4 * invK;
  cctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
  for (let c = 0; c < state.countries.length; c++) {
    const country = state.countries[c];
    if (!country || country.isMicro || !country.path2d) continue;
    if (!isCountryBoundsInViewport(country.bounds, vpBounds)) continue;
    cctx.stroke(country.path2d);
  }
  cctx.restore();
}

function drawStaticTerrainMicroHint(cctx, p, invK) {
  if (!RENDER_CONFIG.enableTerrainHints || transform.k < 2.2) return;
  if (!p || !p.centroid) return;
  const [px, py] = p.centroid;
  if (p.terrain === 'mountain') {
    cctx.save();
    cctx.strokeStyle = 'rgba(255,255,255,0.14)';
    cctx.lineWidth = 0.8 * invK;
    const s = 4.2 * invK;
    cctx.beginPath();
    cctx.moveTo(px - s, py + s * 0.5);
    cctx.lineTo(px, py - s * 0.7);
    cctx.lineTo(px + s, py + s * 0.5);
    cctx.stroke();
    cctx.restore();
  } else if (p.terrain === 'forest') {
    cctx.save();
    cctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    cctx.beginPath();
    cctx.arc(px - 5 * invK, py + 4 * invK, 2.1 * invK, 0, Math.PI * 2);
    cctx.arc(px + 5 * invK, py + 4 * invK, 1.8 * invK, 0, Math.PI * 2);
    cctx.fill();
    cctx.restore();
  }
}

function drawStaticCountriesAndProvinces(cctx, invK, vpBounds) {
  let drawnCount = 0;
  let culledCount = 0;

  for (let c = 0; c < state.countries.length; c++) {
    const country = state.countries[c];
    if (!country || !country.path2d) continue;
    if (!isCountryBoundsInViewport(country.bounds, vpBounds)) {
      culledCount += country.provIndices.length;
      continue;
    }

    cctx.save();
    cctx.clip(country.path2d);

    for (let j = 0; j < country.provIndices.length; j++) {
      const p = state.provinces[country.provIndices[j]];
      if (!p || !p.cellPath2d) continue;
      drawnCount++;

      cctx.fillStyle = getProvinceFill(p);
      cctx.fill(p.cellPath2d);

      const secTint = getProvinceSecondaryTint(p);
      if (secTint) {
        cctx.fillStyle = secTint;
        cctx.fill(p.cellPath2d);
      }

      drawStaticTerrainMicroHint(cctx, p, invK);

      if (country.provIndices.length > 1) {
        cctx.lineWidth = 0.65 * invK;
        cctx.strokeStyle = 'rgba(8, 12, 22, 0.56)';
        cctx.stroke(p.cellPath2d);
      }
    }
    cctx.restore();

    cctx.lineWidth = (country.isMicro ? 1.35 : 1.15) * invK;
    cctx.strokeStyle = country.isMicro ? 'rgba(253, 224, 71, 0.62)' : 'rgba(6, 10, 18, 0.92)';
    cctx.stroke(country.path2d);
  }

  renderMetrics.drawnProvinces = drawnCount;
  renderMetrics.culledProvinces = culledCount;
}

function drawStaticCapitals(cctx, invK, vpBounds) {
  if (transform.k < 1.35) return;
  cctx.save();
  cctx.textAlign = 'center';
  cctx.textBaseline = 'middle';

  const nations = Object.values(state.nations);
  for (let i = 0; i < nations.length; i++) {
    const n = nations[i];
    if (!n || n.capitalIdx === null || !state.provinces[n.capitalIdx]) continue;
    const cp = state.provinces[n.capitalIdx];
    if (!cp.centroid || !isPointInViewport(cp.centroid[0], cp.centroid[1], vpBounds)) continue;

    const sx = cp.centroid[0];
    const sy = cp.centroid[1] - 11 * invK;

    if (transform.k >= 2.0) {
      cctx.beginPath();
      cctx.arc(sx, sy, 5.2 * invK, 0, Math.PI * 2);
      cctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      cctx.fill();
      cctx.lineWidth = 0.8 * invK;
      cctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
      cctx.stroke();
    }

    cctx.font = `${9 * invK}px sans-serif`;
    cctx.fillStyle = '#fde047';
    cctx.fillText('★', sx, sy);
  }
  cctx.restore();
}

function drawStaticNationLabels(cctx, invK, vpBounds) {
  const nationClusters = {};
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i]; if (!p || p.isSea || !p.centroid) continue;
    let cl = nationClusters[p.owner];
    if (!cl) cl = nationClusters[p.owner] = { sumX:0, sumY:0, sumXX:0, sumYY:0, sumXY:0, area:0, count:0, minX:Infinity, maxX:-Infinity, minY:Infinity, maxY:-Infinity };
    const w = Math.max(10, p.areaShare || 10), x = p.centroid[0], y = p.centroid[1];
    cl.sumX += x*w; cl.sumY += y*w; cl.sumXX += x*x*w; cl.sumYY += y*y*w; cl.sumXY += x*y*w; cl.area += w; cl.count++;
    if (x < cl.minX) cl.minX = x; if (x > cl.maxX) cl.maxX = x; if (y < cl.minY) cl.minY = y; if (y > cl.maxY) cl.maxY = y;
  }
  cctx.save(); cctx.textAlign = 'center'; cctx.textBaseline = 'middle';
  Object.keys(nationClusters).forEach(nid => {
    const cl = nationClusters[nid], n = state.nations[nid]; if (!n || cl.area <= 0) return;
    const cx = cl.sumX / cl.area, cy = cl.sumY / cl.area;
    if (!isPointInViewport(cx, cy, { x0: vpBounds.x0 - 180, y0: vpBounds.y0 - 180, x1: vpBounds.x1 + 180, y1: vpBounds.y1 + 180 })) return;
    const span = Math.max(Math.sqrt(cl.area) * 1.55, Math.hypot(Math.max(1, cl.maxX - cl.minX), Math.max(1, cl.maxY - cl.minY)) * 0.55);
    if (span * transform.k < 15) return;
    let angle = -0.14;
    if (cl.count >= 2) {
      const covXX = (cl.sumXX / cl.area) - cx*cx, covYY = (cl.sumYY / cl.area) - cy*cy, covXY = (cl.sumXY / cl.area) - cx*cy;
      if (Math.abs(covXY) > 0.5 || Math.abs(covXX - covYY) > 1.0) { angle = Math.max(-0.52, Math.min(0.52, 0.5 * Math.atan2(2 * covXY, covXX - covYY))); if (Math.abs(angle) < 0.05) angle = -0.12; }
    }
    const showName = span * transform.k >= 28;
    const flagSize = Math.min(22 * invK, Math.max(7.5 * invK, span * 0.12));
    cctx.font = `${flagSize}px sans-serif`; cctx.fillText(n.flag || '🏳️', cx, cy - (showName ? flagSize * 0.85 : 0));
    if (showName) {
      const label = getNationName(nid).toUpperCase();
      const boost = 1 + Math.min(0.55, Math.log1p(Math.max(0, cl.count - 1)) * 0.14);
      const baseSize = Math.sqrt(cl.area) * 0.21 * boost;
      const fSize = Math.min(34 * invK, Math.max(6.2 * invK, Math.min(baseSize, Math.max(baseSize * 0.72, (span * 0.85) / Math.max(3.2, label.length * 0.58)))));
      cctx.save(); cctx.translate(cx, cy + flagSize * 0.2); cctx.rotate(angle);
      cctx.font = `italic 800 ${fSize}px Cinzel, Cairo, Georgia, serif`; cctx.lineJoin = 'round'; cctx.miterLimit = 2;
      cctx.lineWidth = Math.max(1.8 * invK, fSize * 0.19); cctx.strokeStyle = 'rgba(2,6,23,0.90)'; cctx.strokeText(label, 0, 0);
      const isPlayer = nid === state.playerId;
      cctx.fillStyle = isPlayer ? 'rgba(254,240,138,0.98)' : 'rgba(248,250,252,0.95)'; cctx.fillText(label, 0, 0);
      if (span * transform.k >= 52) {
        const lineW = Math.min(54 * invK, Math.max(16 * invK, label.length * fSize * 0.38));
        cctx.strokeStyle = isPlayer ? 'rgba(253,224,71,0.72)' : 'rgba(226,232,240,0.32)';
        cctx.lineWidth = (isPlayer ? 1.3 : 0.85) * invK;
        cctx.beginPath(); cctx.moveTo(-lineW*0.5, fSize*0.62); cctx.lineTo(lineW*0.5, fSize*0.62); cctx.stroke();
      }
      cctx.restore();
    }
  });
  cctx.restore();
}

function drawStaticSeaLabels(cctx, invK, vpBounds) {
  if (transform.k < 1.6) return;
  cctx.save();
  cctx.textAlign = 'center';
  cctx.textBaseline = 'middle';
  cctx.font = `600 ${7.5 * invK}px Cairo, sans-serif`;
  cctx.fillStyle = 'rgba(125, 211, 252, 0.48)';
  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.centroid || !isPointInViewport(sz.centroid[0], sz.centroid[1], vpBounds)) continue;
    cctx.fillText('🌊 ' + getProvName(sz), sz.centroid[0], sz.centroid[1] + 10 * invK);
  }
  cctx.restore();
}

let cacheTransform = { x: 0, y: 0, k: 1 };
function rebuildStaticMapCache() {
  state.dirtyMap = false;
  state.lastCacheTime = performance.now();
  renderMetrics.cacheBuilds++;
  cacheTransform = { x: transform.x, y: transform.y, k: Math.max(0.01, transform.k || 1) };

  const cctx = cacheCtx;
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const vpBounds = getViewportWorldBounds(120);

  cctx.save();
  cctx.setTransform(1, 0, 0, 1, 0, 0);
  cctx.clearRect(0, 0, cacheCanvas.width, cacheCanvas.height);
  cctx.scale(dpr, dpr);

  drawStaticOceanBackdrop(cctx, vw, vh);

  cctx.translate(transform.x, transform.y);
  cctx.scale(transform.k, transform.k);
  const invK = 1 / Math.max(0.1, transform.k);

  if (window.satelliteImg && window.satelliteImg.complete && window.satelliteImg.naturalWidth > 0) {
    const cal = window.SAT_CALIBRATION || { ix: 46.4, iy: -28.6, iw: 1956.6, ih: 1040.3 };
    const dx = cal.ix + (window.satUserOffsetX || 0), dy = cal.iy + (window.satUserOffsetY || 0);
    cctx.save(); cctx.imageSmoothingEnabled = true; cctx.imageSmoothingQuality = 'high';
    cctx.globalAlpha = state.mapMode === 'satellite' ? 0.98 : (state.mapMode === 'terrain' ? 0.35 : (state.mapMode === 'political' ? 0.24 : 0));
    if (cctx.globalAlpha > 0) {
      if (dx > 0) {
        const sw = Math.max(4, Math.round((dx / cal.iw) * window.satelliteImg.naturalWidth));
        cctx.drawImage(window.satelliteImg, window.satelliteImg.naturalWidth - sw, 0, sw, window.satelliteImg.naturalHeight, 0, dy, dx + 1, cal.ih);
      }
      cctx.drawImage(window.satelliteImg, dx, dy, cal.iw, cal.ih);
    }
    cctx.restore();
  }
  drawStaticGraticuleAndSeaZones(cctx, invK, vpBounds);
  if (state.mapMode !== 'satellite') drawModernBathymetryLayer(cctx, invK, vpBounds);
  drawStaticCoastlineGlow(cctx, invK, vpBounds);
  drawStaticCountryContinentalShadow(cctx, invK, vpBounds);
  drawStaticCountriesAndProvinces(cctx, invK, vpBounds);
  drawModernCountrySatinOverlay(cctx, invK, vpBounds);
  drawModernCountryRimHighlight(cctx, invK, vpBounds);
  drawModernTerrainMicroPatterns(cctx, invK, vpBounds);
  drawRealWorldRivers(cctx, invK);
  drawStaticCapitals(cctx, invK, vpBounds);
  drawModernFlagMedallionsLayer(cctx, invK, vpBounds);
  drawStaticNationLabels(cctx, invK, vpBounds);
  // Integrated tilted underline in drawStaticNationLabels.
  drawStaticSeaLabels(cctx, invK, vpBounds);

  cctx.restore();
}

// ==================== DYNAMIC MAP OVERLAYS & FRONTLINES ====================
function drawCaptureFlashesLayer(invK, vpBounds) {
  if (!state.captureFlashes || state.captureFlashes.length === 0) return;
  for (let i = 0; i < state.captureFlashes.length; i++) {
    const cf = state.captureFlashes[i];
    const p = state.provinces[cf.pIdx];
    if (!p || !p.cellPath2d) continue;
    if (p.centroid && !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    ctx.save();
    if (!p.isSea && p.cIdx >= 0 && state.countries[p.cIdx]) {
      ctx.clip(state.countries[p.cIdx].path2d);
    }
    ctx.fillStyle = `rgba(250, 204, 21, ${rcClamp(cf.life * 0.45, 0, 0.65)})`;
    ctx.fill(p.cellPath2d);
    ctx.lineWidth = 3 * invK;
    ctx.strokeStyle = '#fde047';
    ctx.stroke(p.cellPath2d);
    ctx.restore();
  }
}

function drawUnrestOverlayLayer(invK, pulse, vpBounds) {
  const showIcons = transform.k >= 1.4;
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    if (!isProvinceVisible(p)) continue;

    const risk = typeof calcProvinceRevoltRisk === 'function' ? calcProvinceRevoltRisk(p) : 0;
    if (risk >= 24) {
      ctx.save();
      if (p.cIdx >= 0 && state.countries[p.cIdx]) ctx.clip(state.countries[p.cIdx].path2d);
      ctx.fillStyle = `rgba(220, 38, 38, ${(0.14 + pulse * 0.18).toFixed(3)})`;
      ctx.fill(p.cellPath2d);
      ctx.restore();

      if (showIcons) {
        ctx.save();
        ctx.font = `${10 * invK}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔥', p.centroid[0] + 14 * invK, p.centroid[1] - 10 * invK);
        ctx.restore();
      }
    }
  }
}

function drawWarFrontlineHighlights(invK, pulse, vpBounds) {
  if (!RENDER_CONFIG.enableFrontlineGlow || renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || !playerN.wars || playerN.wars.size === 0) return;

  ctx.save();
  ctx.lineWidth = 2.1 * invK;
  ctx.strokeStyle = `rgba(239, 68, 68, ${(0.32 + pulse * 0.25).toFixed(3)})`;

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    let touchesEnemy = false;
    for (let nIdx = 0; nIdx < p.neighbors.length; nIdx++) {
      const nb = state.provinces[p.neighbors[nIdx]];
      if (nb && !nb.isSea && playerN.wars.has(nb.owner)) {
        touchesEnemy = true;
        break;
      }
    }
    if (touchesEnemy && p.cellPath2d) {
      ctx.save();
      if (p.cIdx >= 0 && state.countries[p.cIdx]) ctx.clip(state.countries[p.cIdx].path2d);
      ctx.stroke(p.cellPath2d);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawSelectionAndTargetsLayer(invK, pulse) {
  if (state.selectedProvIdx !== null && state.provinces[state.selectedProvIdx]) {
    const p = state.provinces[state.selectedProvIdx];
    ctx.save();
    if (!p.isSea && p.cIdx >= 0 && state.countries[p.cIdx]) ctx.clip(state.countries[p.cIdx].path2d);
    ctx.fillStyle = p.isSea
      ? `rgba(56,189,248,${(0.22 + pulse * 0.08).toFixed(3)})`
      : `rgba(255,255,255,${(0.18 + pulse * 0.08).toFixed(3)})`;
    ctx.fill(p.cellPath2d);
    ctx.lineWidth = 2.1 * invK;
    ctx.strokeStyle = p.isSea ? '#38bdf8' : '#fde047';
    ctx.stroke(p.cellPath2d);
    ctx.restore();
  }

  const targetNeighbors = (state.targetingFromIdx !== null && state.provinces[state.targetingFromIdx])
    ? state.provinces[state.targetingFromIdx].neighbors
    : [];

  for (let i = 0; i < targetNeighbors.length; i++) {
    const p = state.provinces[targetNeighbors[i]];
    if (!p || !p.cellPath2d) continue;
    ctx.save();
    if (!p.isSea && p.cIdx >= 0 && state.countries[p.cIdx]) ctx.clip(state.countries[p.cIdx].path2d);
    ctx.fillStyle = p.isSea
      ? 'rgba(14,165,233,0.42)'
      : (p.owner === state.playerId ? 'rgba(34,197,94,0.38)' : 'rgba(239,68,68,0.44)');
    ctx.fill(p.cellPath2d);
    ctx.lineWidth = 1.4 * invK;
    ctx.strokeStyle = p.isSea ? '#7dd3fc' : (p.owner === state.playerId ? '#86efac' : '#fca5a5');
    ctx.stroke(p.cellPath2d);
    ctx.restore();
  }
}

function drawBuildingsAndSectorsLayer(invK, pulse, vpBounds) {
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    if (p.buildings && p.buildings.watchtower > 0 && p.owner === state.playerId) {
      ctx.beginPath();
      ctx.arc(p.centroid[0], p.centroid[1], rcSafeRadius((14 + pulse * 14) * invK), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(56,189,248,${(0.45 - pulse * 0.25).toFixed(3)})`;
      ctx.lineWidth = 1.4 * invK;
      ctx.stroke();
    }
    if (p.buildings && p.buildings.port > 0 && isProvinceVisible(p) && transform.k >= 1.5) {
      ctx.save();
      ctx.font = `${9 * invK}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚓', p.centroid[0] - 14 * invK, p.centroid[1] - 10 * invK);
      ctx.restore();
    }
    if (p.buildings && p.buildings.fort > 0 && isProvinceVisible(p) && transform.k >= 2.0) {
      ctx.save();
      ctx.font = `${8.5 * invK}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏰', p.centroid[0] - 14 * invK, p.centroid[1] + 10 * invK);
      ctx.restore();
    }
  }

  if (state.sectors && state.sectors.length > 0) {
    for (let i = 0; i < state.sectors.length; i++) {
      const sec = state.sectors[i];
      if (!sec || !sec.points || sec.points.length < 3) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sec.points[0][0], sec.points[0][1]);
      for (let j = 1; j < sec.points.length; j++) ctx.lineTo(sec.points[j][0], sec.points[j][1]);
      ctx.closePath();
      ctx.fillStyle = sec.color + '33';
      ctx.fill();
      ctx.lineWidth = 2 * invK;
      ctx.setLineDash([6 * invK, 4 * invK]);
      ctx.strokeStyle = sec.color;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  if (state.drawingPoints && state.drawingPoints.length > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(state.drawingPoints[0][0], state.drawingPoints[0][1]);
    for (let j = 1; j < state.drawingPoints.length; j++) ctx.lineTo(state.drawingPoints[j][0], state.drawingPoints[j][1]);
    ctx.lineWidth = 2.5 * invK;
    ctx.strokeStyle = '#22d3ee';
    ctx.stroke();
    ctx.restore();
  }
}

// ==================== UNIT BADGES & FLEET STACKS ====================
function drawTroopAndFleetBadgesLayer(invK, vpBounds) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let drawnBadges = 0;
  const k = Math.max(0.1, transform.k || 1);
  const minAreaForZoomedOut = (RENDER_CONFIG.enableBadgeLod && k < 1.15) ? 45 : 0;

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    if (p.isSea) {
      if (!isProvinceVisible(p)) continue;
      const fleetOwners = Object.keys(p.fleets || {}).filter(fid => p.fleets[fid] > 0);
      for (let fIdx = 0; fIdx < fleetOwners.length; fIdx++) {
        const fid = fleetOwners[fIdx];
        const [cx, cy] = p.centroid;
        const fy = cy + fIdx * 16 * invK;
        const bw = 42 * invK;
        const bh = 15 * invK;
        const n = state.nations[fid];

        ctx.fillStyle = 'rgba(7, 30, 54, 0.94)';
        ctx.strokeStyle = fid === state.playerId ? '#38bdf8' : '#f87171';
        ctx.lineWidth = 1.1 * invK;
        ctx.beginPath();
        ctx.roundRect(cx - bw / 2, fy - bh / 2, bw, bh, 3 * invK);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = (n && n.color) || '#0284c7';
        ctx.fillRect(cx - bw / 2 + 1 * invK, fy - bh / 2 + 1 * invK, 3.5 * invK, bh - 2 * invK);

        ctx.fillStyle = '#e0f2fe';
        ctx.font = `bold ${8.5 * invK}px Inter, sans-serif`;
        ctx.fillText('⛵' + fmtNum(p.fleets[fid]), cx + 2 * invK, fy + 0.5 * invK);
        drawnBadges++;
      }
      continue;
    }

    if (!(p.troops > 0) || !isProvinceVisible(p)) continue;
    if (minAreaForZoomedOut > 0 && p.owner !== state.playerId && (p.areaShare || 0) < minAreaForZoomedOut && p.troops < 3500) {
      continue;
    }

    const [cx, cy] = p.centroid;
    const bw = 36 * invK;
    const bh = 14 * invK;
    const n = state.nations[p.owner];
    const isPlayer = p.owner === state.playerId;

    ctx.fillStyle = 'rgba(10, 16, 28, 0.92)';
    ctx.strokeStyle = isPlayer ? '#eab308' : '#f87171';
    ctx.lineWidth = (isPlayer ? 1.15 : 1.0) * invK;
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 2.5 * invK);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = (n && n.color) || '#64748b';
    ctx.fillRect(cx - bw / 2 + 1 * invK, cy - bh / 2 + 1 * invK, 3.5 * invK, bh - 2 * invK);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `bold ${8.5 * invK}px Inter, sans-serif`;
    ctx.fillText(fmtNum(p.troops), cx + 1.5 * invK, cy + 0.5 * invK);
    drawnBadges++;
  }

  renderMetrics.drawnBadges = drawnBadges;
  ctx.restore();
}

// ==================== MARCHING ARROWS, COMBAT & PARTICLES ====================
function drawAoH2Arrow(x1, y1, x2, y2, color, invK, progress = 1) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const curve = Math.min(18 * invK, len * 0.14);
  const cx = (x1 + x2) / 2 + nx * curve;
  const cy = (y1 + y2) / 2 + ny * curve;

  const t = Math.max(0.05, Math.min(1, progress));
  const qx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * cx + t * t * x2;
  const qy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * cy + t * t * y2;
  const dtx = 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx);
  const dty = 2 * (1 - t) * (cy - y1) + 2 * t * (y2 - cy);
  const ang = Math.atan2(dty, dtx);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, qx, qy);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.lineWidth = 5.4 * invK;
  ctx.stroke();

  ctx.setLineDash([7 * invK, 4 * invK]);
  ctx.lineDashOffset = -(state.animClock * 28 * invK);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, qx, qy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.0 * invK;
  ctx.stroke();
  ctx.setLineDash([]);

  const hl = 10 * invK;
  ctx.beginPath();
  ctx.moveTo(qx, qy);
  ctx.lineTo(qx - hl * Math.cos(ang - 0.46), qy - hl * Math.sin(ang - 0.46));
  ctx.lineTo(qx - hl * 0.65 * Math.cos(ang), qy - hl * 0.65 * Math.sin(ang));
  ctx.lineTo(qx - hl * Math.cos(ang + 0.46), qy - hl * Math.sin(ang + 0.46));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1 * invK;
  ctx.stroke();
  ctx.restore();
}

function drawQueuedAndActiveMarchesLayer(invK, pulse) {
  if (state.queuedMarches && state.queuedMarches.length > 0) {
    for (let i = 0; i < state.queuedMarches.length; i++) {
      const qm = state.queuedMarches[i];
      const fP = state.provinces[qm.fromIdx];
      const tP = state.provinces[qm.toIdx];
      if (!fP || !tP) continue;
      const col = tP.isSea ? '#38bdf8' : (tP.owner === qm.owner ? '#4ade80' : '#fbbf24');
      drawAoH2Arrow(fP.centroid[0], fP.centroid[1], tP.centroid[0], tP.centroid[1], col, invK, 0.85);
    }
  }

  if (!state.marches || state.marches.length === 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < state.marches.length; i++) {
    const m = state.marches[i];
    const fromP = state.provinces[m.fromIdx];
    const toP = state.provinces[m.toIdx];
    if (!fromP || !toP) continue;
    // Keep active marches visible smoothly while panning across edges

    const nObj = state.nations[m.owner];
    const nColor = (nObj && nObj.color) || '#ef4444';
    const arrowCol = m.isNaval ? '#38bdf8' : (toP.owner === m.owner ? '#4ade80' : '#ef4444');

    drawAoH2Arrow(
      fromP.centroid[0], fromP.centroid[1],
      toP.centroid[0], toP.centroid[1],
      arrowCol, invK, Math.min(1, m.progress + 0.15)
    );

    if (toP.owner === state.playerId && m.owner !== state.playerId) {
      ctx.beginPath();
      ctx.arc(toP.centroid[0], toP.centroid[1], rcSafeRadius((16 + pulse * 10) * invK), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.lineWidth = 2.5 * invK;
      ctx.stroke();
    }

    const bw = 48 * invK;
    const bh = 17 * invK;
    ctx.fillStyle = m.isNaval ? '#0369a1' : nColor;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5 * invK;
    ctx.beginPath();
    ctx.roundRect(m.x - bw / 2, m.y - bh / 2, bw, bh, 3 * invK);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${9 * invK}px Inter, sans-serif`;
    ctx.fillText(`${nObj ? nObj.flag : ''}${m.isNaval ? '⛵' : '⚔'}${fmtNum(m.troops)}`, m.x, m.y);
  }
  ctx.restore();
}

function drawClashesAndSparksLayer(invK, pulse, vpBounds) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (state.clashes && state.clashes.length > 0) {
    for (let i = 0; i < state.clashes.length; i++) {
      const cl = state.clashes[i];
      if (!isPointInViewport(cl.x, cl.y, vpBounds)) continue;
      const bounce = Math.sin(state.animClock * 24) * 2.5 * invK;
      ctx.font = `bold ${18 * invK}px sans-serif`;
      ctx.globalAlpha = rcClamp(cl.life, 0, 1);
      ctx.fillText(cl.isNaval ? '⚓💥' : '⚔️', cl.x + bounce, cl.y - bounce);
    }
    ctx.globalAlpha = 1;
  }

  if (state.sparks && state.sparks.length > 0) {
    for (let i = 0; i < state.sparks.length; i++) {
      const sp = state.sparks[i];
      if (!isPointInViewport(sp.x, sp.y, vpBounds)) continue;
      if (sp.isNuke) {
        const prog = Math.max(0.02, 1.5 - sp.life);
        const rInner = rcSafeRadius(prog * 48 * invK);
        const rOuter = rcSafeRadius(prog * 90 * invK);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rInner, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(254, 240, 138, ${rcClamp(sp.life * 0.48, 0, 1)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rOuter, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(249, 115, 22, ${rcClamp(sp.life, 0, 1)})`;
        ctx.lineWidth = 4.5 * invK;
        ctx.stroke();
      } else {
        const rSpark = rcSafeRadius((1.4 - sp.life) * 28 * invK);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, rSpark, 0, Math.PI * 2);
        ctx.strokeStyle = sp.color || `rgba(249, 115, 22, ${rcClamp(sp.life, 0, 1)})`;
        ctx.lineWidth = 2.4 * invK;
        ctx.stroke();
      }
    }
  }

  for (let i = 0; i < state.provinces.length; i++) {
    const fp = state.provinces[i];
    if (!fp || fp.isSea || !(fp.fallout > 0) || !fp.centroid) continue;
    if (!isPointInViewport(fp.centroid[0], fp.centroid[1], vpBounds)) continue;
    ctx.beginPath();
    ctx.arc(fp.centroid[0], fp.centroid[1], rcSafeRadius((16 + pulse * 7) * invK), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.85)';
    ctx.lineWidth = 2.2 * invK;
    ctx.stroke();
    ctx.font = `bold ${13 * invK}px sans-serif`;
    ctx.fillText('☢️', fp.centroid[0], fp.centroid[1] - 11 * invK);
  }

  if (state.hazards && state.hazards.length > 0) {
    for (let i = 0; i < state.hazards.length; i++) {
      const hz = state.hazards[i];
      const pr = state.provinces[hz.pIdx];
      if (!pr || !pr.centroid || !isPointInViewport(pr.centroid[0], pr.centroid[1], vpBounds)) continue;
      ctx.beginPath();
      ctx.arc(pr.centroid[0], pr.centroid[1], rcSafeRadius((14 + pulse * 8) * invK), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.lineWidth = 2.2 * invK;
      ctx.stroke();
      ctx.font = `bold ${15 * invK}px sans-serif`;
      ctx.fillText(hz.icon || '⚠️', pr.centroid[0], pr.centroid[1] - 12 * invK);
    }
  }

  if (state.floats && state.floats.length > 0) {
    for (let i = 0; i < state.floats.length; i++) {
      const fl = state.floats[i];
      if (!isPointInViewport(fl.x, fl.y, vpBounds)) continue;
      ctx.font = `bold ${12.5 * invK}px Cairo, sans-serif`;
      ctx.fillStyle = fl.color || '#ffffff';
      ctx.globalAlpha = rcClamp(fl.life, 0, 1);
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// ==================== AMBIENT OCEAN, COMPASS & VIGNETTE ====================
function drawOceanAmbientLayer(invK, vpBounds) {
  if (typeof state !== 'undefined' && state && state.perfMode) return;
  if (!RENDER_CONFIG.enableOceanAmbient || renderMetrics.lowPerfMode || transform.k < 1.3) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
  ctx.lineWidth = 0.9 * invK;
  const phase = state.animClock * 0.9;

  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.centroid || !isPointInViewport(sz.centroid[0], sz.centroid[1], vpBounds)) continue;
    const [cx, cy] = sz.centroid;
    const waveX = cx + Math.sin(phase + i) * 6 * invK;
    const waveY = cy - 12 * invK;
    ctx.beginPath();
    ctx.moveTo(waveX - 10 * invK, waveY);
    ctx.quadraticCurveTo(waveX - 4 * invK, waveY - 2.5 * invK, waveX, waveY);
    ctx.quadraticCurveTo(waveX + 4 * invK, waveY + 2.5 * invK, waveX + 10 * invK, waveY);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScreenVignetteAndCompass() {
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);

  if (RENDER_CONFIG.enableVignette && !renderMetrics.lowPerfMode) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vig = ctx.createRadialGradient(
      vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.36,
      vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2, 6, 16, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, vw, vh);
    ctx.restore();
  }

  if (RENDER_CONFIG.enableCompassRose && !renderMetrics.lowPerfMode) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const isSmall = vw < 640;
    const cx = isSmall ? 22 : 34;
    const cy = isSmall ? vh - 26 : vh - 34;
    const r = isSmall ? 11 : 16;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(10, 17, 30, 0.65)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(204, 164, 78, 0.45)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 3);
    ctx.lineTo(cx + 3.2, cy);
    ctx.lineTo(cx, cy + r - 3);
    ctx.lineTo(cx - 3.2, cy);
    ctx.closePath();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
    ctx.fill();

    ctx.font = 'bold 8px Cinzel, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde047';
    ctx.fillText('N', cx, cy - r - 6);
    ctx.restore();
  }
}

// ==================== MAIN RENDER FRAME & LOOP ====================
function renderFrame() {
  if (state.dirtyMap && performance.now() - state.lastCacheTime > RENDER_CONFIG.cacheRebuildDelayMs) {
    rebuildStaticMapCache();
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (cacheTransform && cacheTransform.k > 0 && Math.abs(cacheTransform.k - transform.k) < 1e-4 && Math.abs(cacheTransform.x - transform.x) < 0.25 && Math.abs(cacheTransform.y - transform.y) < 0.25) {
    ctx.drawImage(cacheCanvas, 0, 0);
  } else if (cacheTransform && cacheTransform.k > 0) {
    const sc = transform.k / cacheTransform.k;
    const dx = (transform.x - cacheTransform.x * sc) * dpr;
    const dy = (transform.y - cacheTransform.y * sc) * dpr;
    ctx.translate(dx, dy);
    ctx.scale(sc, sc);
    ctx.drawImage(cacheCanvas, 0, 0);
  } else {
    ctx.drawImage(cacheCanvas, 0, 0);
  }
  ctx.restore();

  ctx.save();
  ctx.scale(dpr, dpr);
  if (state.shakeTime > 0) {
    const mag = Math.min(10, 4 + state.shakeTime * 12);
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  ctx.translate(transform.x, transform.y);
  ctx.scale(transform.k, transform.k);

  const invK = 1 / Math.max(0.1, transform.k);
  const pulse = 0.5 + 0.5 * Math.sin(state.animClock * 4.5);
  const vpBounds = getViewportWorldBounds(RENDER_CONFIG.viewportPaddingWorld);

  const fastPerf = !!(state && state.perfMode);
  if (!fastPerf) {
    AtmosphereRenderer.drawWorldAtmosphere(invK);
    drawModernSunlightAtmosphere(invK);
    drawModernTacticalOceanGrid(invK, vpBounds);
    drawOceanAmbientLayer(invK, vpBounds);
  }
  drawSeaRouteLanesLayer(invK, vpBounds);
  if (!fastPerf) drawAnimatedSeaCargoDots(invK, vpBounds);
  drawHoverProvinceHighlight(invK);
  drawCaptureFlashesLayer(invK, vpBounds);
  if (!fastPerf) drawConquestGloryRingsLayer(invK, vpBounds);
  drawUnrestOverlayLayer(invK, pulse, vpBounds);
  if (!fastPerf) {
    drawPlayerOwnedProvinceInnerGlow(invK, pulse, vpBounds);
    drawPlayerNationEpicBorderLayer(invK, pulse, vpBounds);
    drawPlayerModernImperialGlow(invK, pulse, vpBounds);
    drawModernWarzoneEmbers(invK, pulse, vpBounds);
  }
  drawWarFrontlineHighlights(invK, pulse, vpBounds);
  drawDiplomaticAllyBordersLayer(invK, vpBounds);
  if (!fastPerf) drawModernDiplomaticTensionArcs(invK, pulse, vpBounds);
  drawCapitalSupplyLinesLayer(invK, vpBounds);
  drawEncircledProvincesLayer(invK, pulse, vpBounds);
  drawSelectionAndTargetsLayer(invK, pulse);
  if (!fastPerf) {
    drawSelectionTacticalReticle(invK, pulse);
    drawCapitalStarburstRays(invK, pulse, vpBounds);
    drawPlayerCapitalEpicHalo(invK, pulse, vpBounds);
    drawPlayerCapitalGuardRings(invK, pulse, vpBounds);
    drawPlayerCapitalFlagPulse(invK, pulse, vpBounds);
    drawPlayerCapitalRibbonTag(invK, pulse, vpBounds);
  }
  drawBuildingsAndSectorsLayer(invK, pulse, vpBounds);
  if (!fastPerf) {
    drawPlayerPortBeaconsLayer(invK, pulse, vpBounds);
    drawPlayerFortressBastionsLayer(invK, pulse, vpBounds);
    drawPlayerFleetPatrolRingsLayer(invK, pulse, vpBounds);
    drawPlayerWatchtowerSweepLayer(invK, vpBounds);
  }
  drawEconomicHubsLayer(invK, pulse, vpBounds);
  drawOilAndResourceNodesLayer(invK, vpBounds);
  drawFarmAndWheatNodesLayer(invK, vpBounds);
  if (!fastPerf) drawModernCapitalCityRing(invK, pulse, vpBounds);
  drawNuclearTargetReticle(invK, pulse);
  if (!fastPerf) drawModernFalloutGeigerRing(invK, pulse, vpBounds);
  drawTroopAndFleetBadgesLayer(invK, vpBounds);
  if (!fastPerf) drawModernTroopPowerAccent(invK, vpBounds);
  if (!fastPerf) drawModernAirPatrolTrails(invK, vpBounds);
  if (!fastPerf) drawMarchWakeAndTrailsLayer(invK, vpBounds);
  drawTacticalTargetLinePreview(invK, pulse);
  drawQueuedAndActiveMarchesLayer(invK, pulse);
  if (!fastPerf) drawAdvancedBattleAuraLayer(invK, pulse, vpBounds);
  drawClashesAndSparksLayer(invK, pulse, vpBounds);
  if (!fastPerf) {
    drawAmbientParticlesLayer(invK, vpBounds);
    drawShockwavesLayer(invK, vpBounds);
    drawVictoryConfettiLayer(invK, vpBounds);
    drawModernDriftingClouds(invK, vpBounds);
  }

  ctx.restore();

  drawScreenVignetteAndCompass();
  if (!fastPerf) drawModernScreenHudFrame();
  drawModernZoomTierBadge();
  drawCartographicScaleBar();
  drawMapModeLegendOverlay();
  drawTacticalMinimap();
  drawPlayerNationCanvasWatermark();
}

function startRenderLoop() {
  lastFrameTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    state.animClock += dt;
    rcTrackFps(dt);

    try {
      updateMarches(dt);
      updateAmbientParticles(dt, getViewportWorldBounds(RENDER_CONFIG.viewportPaddingWorld));
      updateShockwaves(dt);
      CameraController.updateShake(dt);
      updateVictoryConfetti(dt);
    } catch (err) {
      console.error('Update error:', err);
    }

    if (state.speed > 0 && !state.collapsed && !state.resolvingTurn) {
      liveTickAccum += dt * state.speed;
      if (liveTickAccum >= 2.6) {
        liveTickAccum = 0;
        advanceTurn();
      }
    }

    const vw = Math.max(320, window.innerWidth || 800);
    const vh = Math.max(320, window.innerHeight || 600);
    if (canvas.width !== Math.floor(vw * dpr) || canvas.height !== Math.floor(vh * dpr)) {
      resizeCanvas();
    }

    try {
      renderFrame();
    } catch (err) {
      console.error('Render error:', err);
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ==================== CAMERA, ZOOM & HIT-TESTING ====================
function setupZoom() {
  zoomBehavior = d3.zoom()
    .scaleExtent([RENDER_CONFIG.minZoom, RENDER_CONFIG.maxZoom])
    .on('zoom', (e) => {
      if (state.drawMode) return;
      if (!e || !e.transform) return;
      if (!Number.isFinite(e.transform.x) || !Number.isFinite(e.transform.y) || !Number.isFinite(e.transform.k)) return;
      transform = e.transform;
      state.dirtyMap = true;
      const zr = document.getElementById('zoom-readout');
      if (zr) zr.textContent = transform.k.toFixed(1) + 'x';
    })
    .on('end', () => {
      state.dirtyMap = true;
      rebuildStaticMapCache();
    });

  d3.select(canvas).call(zoomBehavior);
}

function focusOnPoint(wx, wy, k = RENDER_CONFIG.focusDefaultZoom) {
  if (!Number.isFinite(wx) || !Number.isFinite(wy) || !Number.isFinite(k) || k <= 0) {
    return resetCamera();
  }
  const clampedK = rcClamp(k, RENDER_CONFIG.minZoom, RENDER_CONFIG.maxZoom);
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  d3.select(canvas)
    .transition()
    .duration(RENDER_CONFIG.focusDurationMs)
    .call(zoomBehavior.transform, d3.zoomIdentity.translate(vw / 2 - wx * clampedK, vh / 2 - wy * clampedK).scale(clampedK));
}

function resetCamera() {
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const k = Math.max(RENDER_CONFIG.minZoom, Math.min(vw / WORLD_W, vh / WORLD_H) * 1.1);
  d3.select(canvas)
    .transition()
    .duration(RENDER_CONFIG.resetDurationMs)
    .call(zoomBehavior.transform, d3.zoomIdentity.translate((vw - WORLD_W * k) / 2, (vh - WORLD_H * k) / 2).scale(k));
}

function screenToWorld(sx, sy) {
  const k = Math.max(0.01, transform.k || 1);
  return [(sx - transform.x) / k, (sy - transform.y) / k];
}


function findProvinceAt(sx, sy) {
  const [wx, wy] = screenToWorld(sx, sy);
  const k = Math.max(0.1, transform.k || 1);
  const geo = projection ? projection.invert([wx, wy]) : null;

  for (let c = 0; c < state.countries.length; c++) {
    const co = state.countries[c];
    const microR = Math.max((co && co.microRadius ? co.microRadius : 2) + 2, 16 / k);
    if (co && co.isMicro && co.labelPos && Math.hypot(co.labelPos[0] - wx, co.labelPos[1] - wy) <= microR) {
      return co.provIndices[0];
    }
  }

  if (geo && !isNaN(geo[0]) && !isNaN(geo[1])) {
    for (let c = 0; c < state.countries.length; c++) {
      const co = state.countries[c];
      if (!co || co.isMicro || !co.feature || !co.bounds) continue;
      const b = co.bounds;
      if (wx >= b[0][0] && wx <= b[1][0] && wy >= b[0][1] && wy <= b[1][1] && d3.geoContains(co.feature, geo)) {
        let bestIdx = co.provIndices[0];
        let bestD = Infinity;
        for (let j = 0; j < co.provIndices.length; j++) {
          const pIdx = co.provIndices[j];
          const prov = state.provinces[pIdx];
          if (!prov || !prov.seed) continue;
          const s = prov.seed;
          const d = (s[0] - wx) * (s[0] - wx) + (s[1] - wy) * (s[1] - wy);
          if (d < bestD) {
            bestD = d;
            bestIdx = pIdx;
          }
        }
        return bestIdx;
      }
    }
  }

  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (sz && sz.centroid && Math.hypot(sz.centroid[0] - wx, sz.centroid[1] - wy) <= sz.radius) {
      return sz.idx;
    }
  }

  return -1;
}

// ==================== POINTER, TOUCH & SECTOR DRAWING ====================
canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  pointerMoveDist = 0;
  if (state.drawMode) {
    state.drawingPoints = [screenToWorld(e.clientX, e.clientY)];
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (pointerDownPos) {
    pointerMoveDist = Math.max(pointerMoveDist, Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y));
  }
  if (state.drawMode && state.drawingPoints && state.drawingPoints.length > 0) {
    const pt = screenToWorld(e.clientX, e.clientY);
    const last = state.drawingPoints[state.drawingPoints.length - 1];
    if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 5 / Math.max(0.1, transform.k)) {
      state.drawingPoints.push(pt);
    }
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (state.drawMode && state.drawingPoints) {
    if (state.drawingPoints.length >= 4) finishSectorDraw(state.drawingPoints);
    state.drawingPoints = null;
    return;
  }

  if (!pointerDownPos || Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 14) {
    return;
  }

  const now = performance.now();
  const isDoubleTap = lastTapPos && (now - lastTapTime < 320) && Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y) < 18;
  lastTapTime = now;
  lastTapPos = { x: e.clientX, y: e.clientY };

  if (tryHandleMinimapTap(e.clientX, e.clientY)) return;

  const idx = findProvinceAt(e.clientX, e.clientY);
  if (idx === -1) {
    if (state.targetingFromIdx !== null) cancelTargeting();
    return;
  }

  playSound('click');

  if (state.targetingFromIdx !== null) {
    const fromP = state.provinces[state.targetingFromIdx];
    if (fromP && fromP.neighbors && fromP.neighbors.includes(idx)) {
      openSendTroopsModal(state.targetingFromIdx, idx);
    } else {
      toast(t('pickTargetMove'), 'err');
    }
    return;
  }

  state.selectedProvIdx = idx;
  openProvincePanel(idx);

  if (isDoubleTap && state.provinces[idx] && state.provinces[idx].centroid) {
    const [wx, wy] = state.provinces[idx].centroid;
    focusOnPoint(wx, wy, Math.max(transform.k, 3.2));
  }
});

canvas.addEventListener('pointercancel', () => {
  pointerDownPos = null;
  if (state.drawMode) state.drawingPoints = null;
});

function finishSectorDraw(pts) {
  const xs = pts.map(p => p[0]);
  const ys = pts.map(p => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  let pop = 0;
  let econ = 0;
  let cnt = 0;
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    if (p.centroid[0] >= minX && p.centroid[0] <= maxX && p.centroid[1] >= minY && p.centroid[1] <= maxY) {
      pop += p.pop;
      econ += p.econ;
      cnt++;
    }
  }

  const colors = ['#22d3ee', '#f472b6', '#a78bfa', '#34d399', '#fbbf24'];
  state.sectors.push({
    id: Date.now(),
    points: pts,
    color: colors[state.sectors.length % colors.length]
  });

  const clrBtn = document.getElementById('btn-clear-sectors');
  if (clrBtn) clrBtn.classList.remove('hidden');

  playSound('coin');
  toast(`${t('sectorTitle')} #${state.sectors.length}: ${cnt} ${lang === 'ar' ? 'محافظات' : 'provinces'} | 👥 ${fmtNum(pop)} | 💰 ${fmtNum(econ)}`, 'ok');
}


// ==================== TACTICAL SUPPLY, ENCIRCLEMENT & DIPLOMACY HALOS ====================
function drawEncircledProvincesLayer(invK, pulse, vpBounds) {
  if (transform.k < 1.25 || renderMetrics.lowPerfMode) return;
  if (typeof isProvinceEncircled !== 'function') return;

  ctx.save();
  ctx.lineWidth = 1.6 * invK;
  ctx.setLineDash([4 * invK, 3 * invK]);
  ctx.strokeStyle = `rgba(251, 146, 60, ${(0.45 + pulse * 0.35).toFixed(3)})`;

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid || !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    if (!isProvinceVisible(p)) continue;
    if (p.owner !== state.playerId && !state.nations[state.playerId]?.wars?.has(p.owner)) continue;

    if (isProvinceEncircled(p)) {
      ctx.beginPath();
      ctx.arc(p.centroid[0], p.centroid[1], rcSafeRadius(12 * invK), 0, Math.PI * 2);
      ctx.stroke();

      if (transform.k >= 1.8) {
        ctx.font = `bold ${8 * invK}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fb923c';
        ctx.fillText('⚠️', p.centroid[0] + 15 * invK, p.centroid[1] + 9 * invK);
      }
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawCapitalSupplyLinesLayer(invK, vpBounds) {
  if (transform.k < 2.2 || renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;
  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid) return;

  ctx.save();
  ctx.lineWidth = 0.9 * invK;
  ctx.setLineDash([3 * invK, 5 * invK]);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.16)';

  let drawn = 0;
  for (let i = 0; i < state.provinces.length && drawn < 24; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.idx === cap.idx || p.owner !== state.playerId || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    const dist = Math.hypot(p.centroid[0] - cap.centroid[0], p.centroid[1] - cap.centroid[1]);
    if (dist > 260) continue;

    ctx.beginPath();
    ctx.moveTo(cap.centroid[0], cap.centroid[1]);
    ctx.lineTo(p.centroid[0], p.centroid[1]);
    ctx.stroke();
    drawn++;
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawDiplomaticAllyBordersLayer(invK, vpBounds) {
  if (state.mapMode !== 'political' || transform.k < 1.35 || renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || !playerN.allies || playerN.allies.size === 0) return;

  ctx.save();
  ctx.lineWidth = 1.6 * invK;
  ctx.setLineDash([5 * invK, 4 * invK]);
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.42)';

  for (let c = 0; c < state.countries.length; c++) {
    const co = state.countries[c];
    if (!co || !co.path2d || !isCountryBoundsInViewport(co.bounds, vpBounds)) continue;
    const p0 = state.provinces[co.provIndices[0]];
    if (p0 && playerN.allies.has(p0.owner)) {
      ctx.stroke(co.path2d);
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}

// ==================== LIGHTWEIGHT AMBIENT PARTICLES ====================
const rcAmbientParticles = [];
const RC_MAX_PARTICLES = 36;

function updateAmbientParticles(dt, vpBounds) {
  if (renderMetrics.lowPerfMode || transform.k < 1.8) {
    if (rcAmbientParticles.length > 0) rcAmbientParticles.length = 0;
    return;
  }

  for (let i = rcAmbientParticles.length - 1; i >= 0; i--) {
    const pt = rcAmbientParticles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life <= 0) rcAmbientParticles.splice(i, 1);
  }

  if (rcAmbientParticles.length < RC_MAX_PARTICLES && state.clashes && state.clashes.length > 0) {
    const cl = state.clashes[Math.floor(Math.random() * state.clashes.length)];
    if (cl && isPointInViewport(cl.x, cl.y, vpBounds)) {
      rcAmbientParticles.push({
        x: cl.x + (Math.random() - 0.5) * 6,
        y: cl.y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 10,
        vy: -6 - Math.random() * 10,
        life: 0.7 + Math.random() * 0.6,
        maxLife: 1.3,
        size: 1.8 + Math.random() * 1.5,
        color: '#94a3b8'
      });
    }
  }
}

function drawAmbientParticlesLayer(invK, vpBounds) {
  if (typeof state !== 'undefined' && state && state.perfMode) return;
  if (rcAmbientParticles.length === 0 || renderMetrics.lowPerfMode) return;
  ctx.save();
  for (let i = 0; i < rcAmbientParticles.length; i++) {
    const pt = rcAmbientParticles[i];
    if (!isPointInViewport(pt.x, pt.y, vpBounds)) continue;
    const alpha = rcClamp(pt.life / pt.maxLife, 0, 0.55);
    ctx.fillStyle = rcRgbToCss(rcHexToRgb(pt.color), alpha);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, rcSafeRadius(pt.size * invK), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ==================== MAP MODE LEGEND & CARTOGRAPHIC SCALE ====================
const MAP_MODE_LEGENDS = {
  diplomacy: {
    ar: 'الدبلوماسية',
    en: 'Diplomacy',
    items: [
      { color: '#2c5b8c', ar: 'دولتك', en: 'You' },
      { color: '#2e6f40', ar: 'حليف', en: 'Ally' },
      { color: '#2c6e7a', ar: 'عدم اعتداء', en: 'NAP' },
      { color: '#9e2a2b', ar: 'حرب', en: 'At War' }
    ]
  },
  infrastructure: {
    ar: 'البنية التحتية',
    en: 'Infrastructure',
    items: [
      { color: '#334155', ar: 'مستوى 1', en: 'Lvl 1' },
      { color: '#3b82f6', ar: 'مستوى 2', en: 'Lvl 2' },
      { color: '#6366f1', ar: 'مستوى 3', en: 'Lvl 3' },
      { color: '#a855f7', ar: 'مستوى 4', en: 'Lvl 4' },
      { color: '#eab308', ar: 'مستوى 5', en: 'Lvl 5' },
      { color: '#0284c7', ar: 'ميناء', en: 'Port' }
    ]
  },
  unrest: {
    ar: 'الاضطرابات',
    en: 'Unrest',
    items: [
      { color: '#2e6f40', ar: 'مستقر', en: 'Stable' },
      { color: '#b45309', ar: 'توتر', en: 'Tensions' },
      { color: '#991b1b', ar: 'خطر ثورة', en: 'Revolt Risk' }
    ]
  },
  ideology: {
    ar: 'الأيديولوجيا',
    en: 'Ideology',
    items: [
      { color: '#2c5b8c', ar: 'ديمقراطية', en: 'Democracy' },
      { color: '#a8842c', ar: 'ملكية', en: 'Monarchy' },
      { color: '#2e6e68', ar: 'جمهورية', en: 'Republic' },
      { color: '#8f3026', ar: 'شيوعية', en: 'Communism' },
      { color: '#484852', ar: 'فاشية', en: 'Fascism' }
    ]
  },
  terrain: {
    ar: 'التضاريس',
    en: 'Terrain',
    items: [
      { color: '#446b26', ar: 'سهول', en: 'Plains' },
      { color: '#234f2c', ar: 'غابات', en: 'Forest' },
      { color: '#a67232', ar: 'صحراء', en: 'Desert' },
      { color: '#524e4a', ar: 'جبال', en: 'Mountain' },
      { color: '#8ab4cc', ar: 'قطبي', en: 'Arctic' }
    ]
  }
};

function drawCartographicScaleBar() {
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const isSmall = vw < 640;

  const pxWidth = isSmall ? 46 : 70;
  const worldUnits = pxWidth / Math.max(0.1, transform.k || 1);
  const approxKm = Math.max(10, Math.round((worldUnits * 20) / 10) * 10);

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const x = isSmall ? 42 : 62;
  const y = isSmall ? vh - 20 : vh - 22;

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y - 4);
  ctx.lineTo(x, y);
  ctx.lineTo(x + pxWidth, y);
  ctx.lineTo(x + pxWidth, y - 4);
  ctx.stroke();

  ctx.font = '600 9px Inter, Cairo, sans-serif';
  ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`~${approxKm} km`, x + pxWidth * 0.5, y - 3);
  ctx.restore();
}

function drawMapModeLegendOverlay() {
  const spec = MAP_MODE_LEGENDS[state.mapMode];
  if (!spec) return;
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const isSmall = vw < 640;

  const isAr = typeof lang !== 'undefined' && lang === 'ar';
  const boxW = isSmall ? 108 : 132;
  const rowH = isSmall ? 13 : 16;
  const boxH = (isSmall ? 22 : 26) + spec.items.length * rowH;
  const bx = isSmall ? 10 : 14;
  const by = isSmall ? vh - boxH - 76 : vh - boxH - 64;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = 'rgba(10, 17, 30, 0.84)';
  ctx.strokeStyle = 'rgba(204, 164, 78, 0.42)';
  ctx.lineWidth = 1;
  maRoundRect(ctx, bx, by, boxW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 10px Cairo, Inter, sans-serif';
  ctx.fillStyle = '#fbbf24';
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(isAr ? spec.ar : spec.en, isAr ? bx + boxW - 10 : bx + 10, by + 13);

  for (let i = 0; i < spec.items.length; i++) {
    const it = spec.items[i];
    const ry = by + 28 + i * rowH;
    const sx = isAr ? bx + boxW - 20 : bx + 10;

    ctx.fillStyle = it.color;
    ctx.fillRect(sx, ry - 4, 10, 8);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(sx, ry - 4, 10, 8);

    ctx.font = '500 9.5px Cairo, Inter, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillText(isAr ? it.ar : it.en, isAr ? sx - 6 : sx + 15, ry);
  }

  ctx.restore();
}

// ==================== TACTICAL MINIMAP OVERLAY (DESKTOP) ====================
function getMinimapRect() {
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  if (vw < 640) {
    const w = 96;
    const h = 48;
    return { x: vw - w - 10, y: vh - h - 12, w, h, vw, vh };
  }
  if (vw < 960) {
    const w = 122;
    const h = 61;
    return { x: vw - w - 12, y: vh - h - 14, w, h, vw, vh };
  }
  const w = 152;
  const h = 76;
  return { x: vw - w - 16, y: vh - h - 16, w, h, vw, vh };
}

function drawTacticalMinimap() {
  if (renderMetrics.lowPerfMode) return;
  if (!state.provinces || state.provinces.length === 0) return;

  const rect = getMinimapRect();
  const sx = rect.w / WORLD_W;
  const sy = rect.h / WORLD_H;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = 'rgba(6, 15, 30, 0.86)';
  ctx.strokeStyle = 'rgba(204, 164, 78, 0.52)';
  ctx.lineWidth = 1.1;
  maRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  maRoundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 5);
  ctx.clip();

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    const n = state.nations[p.owner];
    ctx.fillStyle = (n && n.color) || '#64748b';
    const px = rect.x + p.centroid[0] * sx;
    const py = rect.y + p.centroid[1] * sy;
    ctx.fillRect(px - 1.1, py - 1.1, 2.2, 2.2);
  }

  const vp = getViewportWorldBounds(0);
  const vx0 = rect.x + rcClamp(vp.x0, 0, WORLD_W) * sx;
  const vy0 = rect.y + rcClamp(vp.y0, 0, WORLD_H) * sy;
  const vx1 = rect.x + rcClamp(vp.x1, 0, WORLD_W) * sx;
  const vy1 = rect.y + rcClamp(vp.y1, 0, WORLD_H) * sy;

  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(vx0, vy0, Math.max(4, vx1 - vx0), Math.max(4, vy1 - vy0));

  ctx.restore();
  ctx.restore();
}

// ==================== CAMERA HELPERS & KEYBOARD NAVIGATION ====================
function zoomByFactor(factor) {
  if (!zoomBehavior || !Number.isFinite(factor) || factor <= 0) return;
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const nextK = rcClamp(transform.k * factor, RENDER_CONFIG.minZoom, RENDER_CONFIG.maxZoom);
  const [wx, wy] = screenToWorld(vw * 0.5, vh * 0.5);
  d3.select(canvas)
    .transition()
    .duration(220)
    .call(zoomBehavior.transform, d3.zoomIdentity.translate(vw * 0.5 - wx * nextK, vh * 0.5 - wy * nextK).scale(nextK));
}

function panByScreenOffset(dx, dy) {
  if (!zoomBehavior) return;
  const nextX = transform.x + dx;
  const nextY = transform.y + dy;
  d3.select(canvas)
    .transition()
    .duration(140)
    .call(zoomBehavior.transform, d3.zoomIdentity.translate(nextX, nextY).scale(transform.k));
}

function frameNationTerritory(nationId) {
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== nationId || !p.centroid) continue;
    sumX += p.centroid[0];
    sumY += p.centroid[1];
    count++;
  }
  if (count === 0) return resetCamera();
  focusOnPoint(sumX / count, sumY / count, count > 12 ? 2.1 : 3.0);
}

window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!zoomBehavior) return;

  const panStep = 95;
  if (e.key === 'ArrowUp') { panByScreenOffset(0, panStep); }
  else if (e.key === 'ArrowDown') { panByScreenOffset(0, -panStep); }
  else if (e.key === 'ArrowLeft') { panByScreenOffset(panStep, 0); }
  else if (e.key === 'ArrowRight') { panByScreenOffset(-panStep, 0); }
  else if (e.key === '+' || e.key === '=') { zoomByFactor(1.25); }
  else if (e.key === '-' || e.key === '_') { zoomByFactor(0.8); }
  else if (e.key === '0') { resetCamera(); }
});


// ==================== SEA TRADE LANES, HOVER & SHOCKWAVE FX ====================
let hoveredProvIdx = -1;
let lastHoverCheckTime = 0;
const rcShockwaves = [];
const RC_MAX_SHOCKWAVES = 16;

function triggerShockwave(wx, wy, color = '#fbbf24', maxRadius = 26) {
  if (!Number.isFinite(wx) || !Number.isFinite(wy) || renderMetrics.lowPerfMode) return;
  if (rcShockwaves.length >= RC_MAX_SHOCKWAVES) rcShockwaves.shift();
  rcShockwaves.push({
    x: wx,
    y: wy,
    r: 2,
    maxR: Math.max(8, maxRadius),
    life: 0.75,
    maxLife: 0.75,
    color
  });
}

function updateShockwaves(dt) {
  if (rcShockwaves.length === 0) return;
  for (let i = rcShockwaves.length - 1; i >= 0; i--) {
    const sw = rcShockwaves[i];
    sw.life -= dt;
    const progress = 1 - rcClamp(sw.life / sw.maxLife, 0, 1);
    sw.r = rcLerp(2, sw.maxR, rcSmoothstep(0, 1, progress));
    if (sw.life <= 0) rcShockwaves.splice(i, 1);
  }
}

function drawShockwavesLayer(invK, vpBounds) {
  if (rcShockwaves.length === 0 || renderMetrics.lowPerfMode) return;
  ctx.save();
  for (let i = 0; i < rcShockwaves.length; i++) {
    const sw = rcShockwaves[i];
    if (!isPointInViewport(sw.x, sw.y, vpBounds)) continue;
    const alpha = rcClamp(sw.life / sw.maxLife, 0, 0.75);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, rcSafeRadius(sw.r * invK), 0, Math.PI * 2);
    ctx.strokeStyle = rcRgbToCss(rcHexToRgb(sw.color), alpha);
    ctx.lineWidth = 2.0 * invK;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSeaRouteLanesLayer(invK, vpBounds) {
  if (transform.k < 1.55 || renderMetrics.lowPerfMode) return;
  if (!state.seaZones || state.seaZones.length === 0) return;

  ctx.save();
  ctx.lineWidth = 0.85 * invK;
  ctx.setLineDash([3 * invK, 6 * invK]);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.14)';

  const drawnPairs = new Set();
  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.centroid || !sz.neighbors) continue;
    if (!isPointInViewport(sz.centroid[0], sz.centroid[1], vpBounds)) continue;

    for (let j = 0; j < sz.neighbors.length; j++) {
      const nbIdx = sz.neighbors[j];
      const nb = state.provinces[nbIdx];
      if (!nb || !nb.isSea || !nb.centroid) continue;

      const a = Math.min(sz.idx, nb.idx);
      const b = Math.max(sz.idx, nb.idx);
      const key = `${a}_${b}`;
      if (drawnPairs.has(key)) continue;
      drawnPairs.add(key);

      ctx.beginPath();
      ctx.moveTo(sz.centroid[0], sz.centroid[1]);
      ctx.lineTo(nb.centroid[0], nb.centroid[1]);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawHoverProvinceHighlight(invK) {
  if (hoveredProvIdx < 0 || hoveredProvIdx === state.selectedProvIdx) return;
  const p = state.provinces[hoveredProvIdx];
  if (!p || !p.cellPath2d) return;

  ctx.save();
  if (!p.isSea && p.cIdx >= 0 && state.countries[p.cIdx]) {
    ctx.clip(state.countries[p.cIdx].path2d);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill(p.cellPath2d);
  ctx.lineWidth = 1.25 * invK;
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.stroke(p.cellPath2d);
  ctx.restore();
}

function tryHandleMinimapTap(sx, sy) {
  if (renderMetrics.lowPerfMode) return false;

  const rect = getMinimapRect();
  if (sx < rect.x || sx > rect.x + rect.w || sy < rect.y || sy > rect.y + rect.h) return false;

  const wx = ((sx - rect.x) / rect.w) * WORLD_W;
  const wy = ((sy - rect.y) / rect.h) * WORLD_H;
  focusOnPoint(wx, wy, Math.max(transform.k, 1.8));
  return true;
}

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || state.drawMode || pointerDownPos) return;
  const now = performance.now();
  if (now - lastHoverCheckTime < 75) return;
  lastHoverCheckTime = now;

  const idx = findProvinceAt(e.clientX, e.clientY);
  if (idx !== hoveredProvIdx) {
    hoveredProvIdx = idx;
  }
});

canvas.addEventListener('pointerleave', () => {
  hoveredProvIdx = -1;
});

function getRendererDiagnostics() {
  return {
    fps: renderMetrics.fps,
    frameTimeMs: Number(renderMetrics.frameTimeMs.toFixed(1)),
    lowPerfMode: renderMetrics.lowPerfMode,
    dpr,
    zoom: Number((transform.k || 1).toFixed(2)),
    drawnProvinces: renderMetrics.drawnProvinces,
    culledProvinces: renderMetrics.culledProvinces,
    drawnBadges: renderMetrics.drawnBadges,
    cacheBuilds: renderMetrics.cacheBuilds
  };
}


// ==================== ECONOMIC HUBS & TERRAIN CONTOUR DETAILS ====================
function drawEconomicHubsLayer(invK, pulse, vpBounds) {
  if (transform.k < 2.1 || renderMetrics.lowPerfMode) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid || !(p.econ >= 4500)) continue;
    if (p.owner !== state.playerId || !isProvinceVisible(p) || !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    const [cx, cy] = p.centroid;
    const tierRadius = p.econ >= 15000 ? 13 : 10;
    ctx.beginPath();
    ctx.arc(cx, cy, rcSafeRadius((tierRadius + pulse * 1.6) * invK), 0, Math.PI * 2);
    ctx.strokeStyle = p.econ >= 15000 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(52, 211, 153, 0.25)';
    ctx.lineWidth = 0.9 * invK;
    ctx.stroke();

    if (transform.k >= 2.8 && p.buildings && ((p.buildings.factory || 0) + (p.buildings.workshop || 0)) > 0) {
      ctx.font = `${8 * invK}px sans-serif`;
      ctx.fillText('🏭', cx + 14 * invK, cy + 10 * invK);
    }
  }
  ctx.restore();
}

function drawNuclearTargetReticle(invK, pulse) {
  if (state.selectedProvIdx === null || !state.provinces[state.selectedProvIdx]) return;
  const p = state.provinces[state.selectedProvIdx];
  if (!p || p.isSea || !p.centroid || !(p.fallout > 0)) return;

  const [cx, cy] = p.centroid;
  const r = rcSafeRadius((20 + pulse * 4) * invK);
  ctx.save();
  ctx.strokeStyle = 'rgba(163, 230, 53, 0.65)';
  ctx.lineWidth = 1.2 * invK;
  ctx.setLineDash([4 * invK, 3 * invK]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}


// ==================== OIL & RESOURCE NODE INDICATORS ====================
function drawOilAndResourceNodesLayer(invK, vpBounds) {
  if (transform.k < 2.2 || renderMetrics.lowPerfMode) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    if (p.owner !== state.playerId || !isProvinceVisible(p) || !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    const hasOil = (p.oil > 0) || (p.buildings && ((p.buildings.oilRefinery || 0) + (p.buildings.refinery || 0)) > 0);
    if (!hasOil) continue;

    const [cx, cy] = p.centroid;
    ctx.font = `${8 * invK}px sans-serif`;
    ctx.fillText('🛢️', cx - 14 * invK, cy);
  }
  ctx.restore();
}


function drawFarmAndWheatNodesLayer(invK, vpBounds) {
  if (transform.k < 2.5 || renderMetrics.lowPerfMode) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    if (p.owner !== state.playerId || !isProvinceVisible(p) || !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    if (!p.buildings || !p.buildings.farm) continue;

    const [cx, cy] = p.centroid;
    ctx.font = `${7.5 * invK}px sans-serif`;
    ctx.fillText('🌾', cx + 14 * invK, cy);
  }
  ctx.restore();
}


// ==================== LEGENDARY PLAYER NATION ANIMATION ENGINE ====================
const EPIC_NATION_ANIM = {
  enabled: true,
  borderPulseSpeed: 2.2,
  shimmerSpeed: 18,
  capitalOrbitSpeed: 1.35,
  enableTacticalReticle: true,
  enableMarchWakes: true,
  enableCapitalBeacon: true
};


function drawPlayerNationEpicBorderLayer(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN) return;

  const baseColor = playerN.color || '#eab308';
  const brightGold = '#fde047';
  const shimmerOffset = -(state.animClock * EPIC_NATION_ANIM.shimmerSpeed * invK);

  ctx.save();
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId || !p.cellPath2d) continue;
    if (p.centroid && !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    let isOuterBorder = false;
    if (p.neighbors) {
      for (let n = 0; n < p.neighbors.length; n++) {
        const nb = state.provinces[p.neighbors[n]];
        if (!nb || nb.isSea || nb.owner !== state.playerId) {
          isOuterBorder = true;
          break;
        }
      }
    }
    if (!isOuterBorder) continue;

    ctx.save();
    if (p.cIdx >= 0 && state.countries[p.cIdx]) {
      ctx.clip(state.countries[p.cIdx].path2d);
    }

    // Soft outer royal aura
    ctx.lineWidth = (3.4 + pulse * 1.4) * invK;
    ctx.strokeStyle = rcShadeHex(baseColor, 0.35, 0.22 + pulse * 0.14);
    ctx.stroke(p.cellPath2d);

    // Crisp traveling golden shimmer along the player's outer frontier
    ctx.setLineDash([8 * invK, 14 * invK]);
    ctx.lineDashOffset = shimmerOffset;
    ctx.lineWidth = 1.45 * invK;
    ctx.strokeStyle = rcRgbToCss(rcHexToRgb(brightGold), 0.55 + pulse * 0.25);
    ctx.stroke(p.cellPath2d);
    ctx.setLineDash([]);

    ctx.restore();
  }
  ctx.restore();
}

function drawPlayerCapitalEpicHalo(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || !EPIC_NATION_ANIM.enableCapitalBeacon) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;

  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) return;

  const [cx, cy] = cap.centroid;
  const sy = cy - 11 * invK;
  const rot = state.animClock * EPIC_NATION_ANIM.capitalOrbitSpeed;

  ctx.save();

  // Expanding royal pulse ring
  const ringPhase = (state.animClock * 0.65) % 1;
  const ringR = rcSafeRadius((7 + ringPhase * 15) * invK);
  ctx.beginPath();
  ctx.arc(cx, sy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - ringPhase) * 0.65})`;
  ctx.lineWidth = 1.4 * invK;
  ctx.stroke();

  // Rotating orbital segments around the capital star
  if (!renderMetrics.lowPerfMode && transform.k >= 1.2) {
    const orbitR = rcSafeRadius(9.5 * invK);
    ctx.lineWidth = 1.2 * invK;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
    for (let s = 0; s < 3; s++) {
      const a0 = rot + (s * Math.PI * 2) / 3;
      const a1 = a0 + 0.72;
      ctx.beginPath();
      ctx.arc(cx, sy, orbitR, a0, a1);
      ctx.stroke();
    }

    // Orbiting tiny jewel spark
    const jx = cx + Math.cos(rot * 1.5) * orbitR;
    const jy = sy + Math.sin(rot * 1.5) * orbitR;
    ctx.beginPath();
    ctx.arc(jx, jy, rcSafeRadius(1.6 * invK), 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
  }

  // Crown glow behind the capital star
  const glowR = rcSafeRadius((8 + pulse * 3) * invK);
  const grad = ctx.createRadialGradient(cx, sy, 0.5 * invK, cx, sy, glowR);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
  grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, sy, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ==================== TACTICAL SELECTION RETICLE & MARCH WAKES ====================
function drawSelectionTacticalReticle(invK, pulse) {
  if (!EPIC_NATION_ANIM.enableTacticalReticle || state.selectedProvIdx === null) return;
  const p = state.provinces[state.selectedProvIdx];
  if (!p || !p.centroid) return;

  const [cx, cy] = p.centroid;
  const size = (19 + pulse * 2.5) * invK;
  const arm = 6 * invK;
  const isPlayer = p.owner === state.playerId;
  const col = p.isSea ? '#38bdf8' : (isPlayer ? '#fde047' : '#f87171');

  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 1.6 * invK;
  ctx.lineCap = 'round';

  // Top-left bracket
  ctx.beginPath();
  ctx.moveTo(cx - size, cy - size + arm);
  ctx.lineTo(cx - size, cy - size);
  ctx.lineTo(cx - size + arm, cy - size);
  ctx.stroke();

  // Top-right bracket
  ctx.beginPath();
  ctx.moveTo(cx + size - arm, cy - size);
  ctx.lineTo(cx + size, cy - size);
  ctx.lineTo(cx + size, cy - size + arm);
  ctx.stroke();

  // Bottom-left bracket
  ctx.beginPath();
  ctx.moveTo(cx - size, cy + size - arm);
  ctx.lineTo(cx - size, cy + size);
  ctx.lineTo(cx - size + arm, cy + size);
  ctx.stroke();

  // Bottom-right bracket
  ctx.beginPath();
  ctx.moveTo(cx + size - arm, cy + size);
  ctx.lineTo(cx + size, cy + size);
  ctx.lineTo(cx + size, cy + size - arm);
  ctx.stroke();

  ctx.restore();
}

function drawMarchWakeAndTrailsLayer(invK, vpBounds) {
  if (!EPIC_NATION_ANIM.enableMarchWakes || renderMetrics.lowPerfMode) return;
  if (!state.marches || state.marches.length === 0) return;

  ctx.save();
  for (let i = 0; i < state.marches.length; i++) {
    const m = state.marches[i];
    if (!m || !isPointInViewport(m.x, m.y, vpBounds)) continue;
    const fromP = state.provinces[m.fromIdx];
    const toP = state.provinces[m.toIdx];
    if (!fromP || !toP) continue;

    const dx = toP.centroid[0] - fromP.centroid[0];
    const dy = toP.centroid[1] - fromP.centroid[1];
    const ang = Math.atan2(dy, dx);

    if (m.isNaval) {
      // V-shaped sea wake behind naval fleet
      const wakeLen = 18 * invK;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1.2 * invK;
      ctx.beginPath();
      ctx.moveTo(m.x - Math.cos(ang - 0.45) * wakeLen, m.y - Math.sin(ang - 0.45) * wakeLen);
      ctx.lineTo(m.x, m.y);
      ctx.lineTo(m.x - Math.cos(ang + 0.45) * wakeLen, m.y - Math.sin(ang + 0.45) * wakeLen);
      ctx.stroke();
    } else if (m.owner === state.playerId) {
      // Subtle golden vanguard chevrons for player armies
      const chevDist = 16 * invK;
      const cx = m.x + Math.cos(ang) * chevDist;
      const cy = m.y + Math.sin(ang) * chevDist;
      const sz = 5 * invK;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 1.3 * invK;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(ang - 0.6) * sz, cy - Math.sin(ang - 0.6) * sz);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - Math.cos(ang + 0.6) * sz, cy - Math.sin(ang + 0.6) * sz);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ==================== CINEMATIC CAMERA & PERFORMANCE CONTROLLER ====================
const CameraController = {
  shakeDecayRate: 2.5,
  maxShakeMagnitude: 9,
  smoothZoomDurationMs: 220,
  panStepPx: 95,

  triggerShake(durationSec = 0.35) {
    if (!Number.isFinite(durationSec) || durationSec <= 0) return;
    state.shakeTime = Math.max(state.shakeTime || 0, Math.min(1.2, durationSec));
  },

  updateShake(dt) {
    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt * this.shakeDecayRate);
    }
  },

  getLodLevel() {
    const k = transform.k || 1;
    if (k < 1.1) return 0; // Global overview
    if (k < 2.0) return 1; // Regional
    if (k < 3.5) return 2; // Tactical
    return 3;              // Close-up
  },

  centerOnPlayerCapital() {
    const playerN = state.nations[state.playerId];
    if (!playerN || playerN.capitalIdx === null) {
      return frameNationTerritory(state.playerId);
    }
    const cap = state.provinces[playerN.capitalIdx];
    if (!cap || !cap.centroid) return resetCamera();
    focusOnPoint(cap.centroid[0], cap.centroid[1], 3.1);
  },

  getScreenCenterWorld() {
    const vw = Math.max(320, window.innerWidth || 800);
    const vh = Math.max(320, window.innerHeight || 600);
    return screenToWorld(vw * 0.5, vh * 0.5);
  }
};

// ==================== BORDER & PROVINCE GEOMETRY UTILITIES ====================


// ==================== PLAYER NATION STATUS BANNER ON CANVAS ====================
function drawPlayerNationCanvasWatermark() {
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  if (renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN) return;
  const isSmall = vw < 640;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = isSmall ? '700 8px Cinzel, Cairo, sans-serif' : '700 10px Cinzel, Cairo, sans-serif';
  ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  const fpsLabel = `${renderMetrics.fps} FPS`;
  ctx.fillText(`${playerN.flag || ''} ${getNationName(state.playerId)} • ${fpsLabel}`, isSmall ? 42 : 62, isSmall ? vh - 6 : vh - 8);
  ctx.restore();
}


// ==================== IMPERIAL CREST, STARBURST & HARBOR BEACONS ====================
function drawCapitalStarburstRays(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || renderMetrics.lowPerfMode || transform.k < 1.6) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;

  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) return;

  const [cx, cy] = cap.centroid;
  const sy = cy - 11 * invK;
  const rot = state.animClock * 0.45;
  const rayCount = 8;
  const innerR = 6 * invK;
  const outerR = (12 + pulse * 3.5) * invK;

  ctx.save();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.32)';
  ctx.lineWidth = 0.9 * invK;
  for (let i = 0; i < rayCount; i++) {
    const a = rot + (i * Math.PI * 2) / rayCount;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * innerR, sy + Math.sin(a) * innerR);
    ctx.lineTo(cx + Math.cos(a) * outerR, sy + Math.sin(a) * outerR);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerPortBeaconsLayer(invK, pulse, vpBounds) {
  if (transform.k < 1.7 || renderMetrics.lowPerfMode) return;
  ctx.save();
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId || !p.centroid) continue;
    if (!p.buildings || !(p.buildings.port > 0)) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    const px = p.centroid[0] - 14 * invK;
    const py = p.centroid[1] - 10 * invK;
    const phase = (state.animClock * 0.8 + i * 0.13) % 1;
    const r = rcSafeRadius((3 + phase * 8) * invK);

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - phase) * 0.55})`;
    ctx.lineWidth = 1.0 * invK;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerFortressBastionsLayer(invK, pulse, vpBounds) {
  if (transform.k < 1.9 || renderMetrics.lowPerfMode) return;
  ctx.save();
  ctx.strokeStyle = `rgba(250, 204, 21, ${(0.35 + pulse * 0.25).toFixed(3)})`;
  ctx.lineWidth = 1.1 * invK;

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId || !p.centroid) continue;
    if (!p.buildings || !(p.buildings.fort > 0)) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    const [cx, cy] = p.centroid;
    const r = 13 * invK;
    ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
}

function drawAdvancedBattleAuraLayer(invK, pulse, vpBounds) {
  if (!state.clashes || state.clashes.length === 0 || renderMetrics.lowPerfMode) return;
  ctx.save();
  for (let i = 0; i < state.clashes.length; i++) {
    const cl = state.clashes[i];
    if (!isPointInViewport(cl.x, cl.y, vpBounds)) continue;
    const alpha = rcClamp(cl.life * 0.45, 0, 0.5);
    const r = rcSafeRadius((11 + pulse * 7) * invK);
    ctx.beginPath();
    ctx.arc(cl.x, cl.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = cl.isNaval
      ? `rgba(56, 189, 248, ${alpha})`
      : `rgba(239, 68, 68, ${alpha})`;
    ctx.lineWidth = 1.6 * invK;
    ctx.stroke();
  }
  ctx.restore();
}

// ==================== ATMOSPHERE & CARTOGRAPHIC GRID ENHANCEMENTS ====================
const AtmosphereRenderer = {
  enablePolarFrostSheen: true,
  enableEquatorialGlow: false,

  drawWorldAtmosphere(invK) {
    if (renderMetrics.lowPerfMode || !this.enablePolarFrostSheen) return;
    if (transform.k > 2.2) return;

    ctx.save();
    const northGrad = ctx.createLinearGradient(0, 0, 0, 120);
    northGrad.addColorStop(0, 'rgba(186, 230, 253, 0.08)');
    northGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = northGrad;
    ctx.fillRect(0, 0, WORLD_W, 120);

    const southGrad = ctx.createLinearGradient(0, WORLD_H - 110, 0, WORLD_H);
    southGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
    southGrad.addColorStop(1, 'rgba(186, 230, 253, 0.08)');
    ctx.fillStyle = southGrad;
    ctx.fillRect(0, WORLD_H - 110, WORLD_W, 110);
    ctx.restore();
  }
};

// ==================== CONQUEST & NATION GLORY FLASHES ====================
function drawConquestGloryRingsLayer(invK, vpBounds) {
  if (!state.captureFlashes || state.captureFlashes.length === 0 || renderMetrics.lowPerfMode) return;
  ctx.save();
  for (let i = 0; i < state.captureFlashes.length; i++) {
    const cf = state.captureFlashes[i];
    const p = state.provinces[cf.pIdx];
    if (!p || !p.centroid || !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    const progress = 1 - rcClamp(cf.life / 1.5, 0, 1);
    const r = rcSafeRadius((8 + progress * 26) * invK);
    const alpha = rcClamp((1 - progress) * 0.75, 0, 0.75);
    ctx.beginPath();
    ctx.arc(p.centroid[0], p.centroid[1], r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
    ctx.lineWidth = 2.0 * invK;
    ctx.stroke();
  }
  ctx.restore();
}

// ==================== CAMERA PRESETS & VIEWPORT SNAPSHOTS ====================

// ==================== PLAYER NATION ANIMATION PRESET TOGGLES ====================
function setEpicNationAnimEnabled(enabled) {
  EPIC_NATION_ANIM.enabled = Boolean(enabled);
  state.dirtyMap = true;
}

function setRenderQualityMode(mode) {
  if (mode === 'performance') {
    if (typeof renderMetrics !== 'undefined') renderMetrics.lowPerfMode = true;
    RENDER_CONFIG.enableOceanAmbient = false;
    RENDER_CONFIG.enableFrontlineGlow = false;
    RENDER_CONFIG.enableVignette = false;
    EPIC_NATION_ANIM.enableMarchWakes = false;
  } else if (mode === 'epic') {
    if (typeof renderMetrics !== 'undefined') renderMetrics.lowPerfMode = false;
    RENDER_CONFIG.enableOceanAmbient = true;
    RENDER_CONFIG.enableFrontlineGlow = true;
    RENDER_CONFIG.enableVignette = true;
    EPIC_NATION_ANIM.enableMarchWakes = true;
  }
  state.dirtyMap = true;
}

// ==================== EXTENDED VECTOR & COLOR PALETTE HELPERS ====================


// ==================== LAYER ORDERING & DIAGNOSTIC SUMMARY ====================


// ==================== VICTORY CELEBRATION & NATION BANNER FX ====================
const rcVictoryConfetti = [];
const RC_MAX_CONFETTI = 48;

function triggerNationCelebration(wx, wy) {
  if (renderMetrics.lowPerfMode) return;
  const palette = ['#fde047', '#38bdf8', '#4ade80', '#f472b6', '#fb923c'];
  for (let i = 0; i < 24; i++) {
    if (rcVictoryConfetti.length >= RC_MAX_CONFETTI) rcVictoryConfetti.shift();
    const angle = Math.random() * Math.PI * 2;
    const speed = 15 + Math.random() * 45;
    rcVictoryConfetti.push({
      x: wx,
      y: wy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      life: 1.6 + Math.random() * 0.8,
      maxLife: 2.4,
      size: 2.2 + Math.random() * 2.2,
      color: palette[i % palette.length],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 8
    });
  }
}

function updateVictoryConfetti(dt) {
  if (rcVictoryConfetti.length === 0) return;
  for (let i = rcVictoryConfetti.length - 1; i >= 0; i--) {
    const c = rcVictoryConfetti[i];
    c.life -= dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 28 * dt;
    c.rot += c.vRot * dt;
    if (c.life <= 0) rcVictoryConfetti.splice(i, 1);
  }
}

function drawVictoryConfettiLayer(invK, vpBounds) {
  if (rcVictoryConfetti.length === 0 || renderMetrics.lowPerfMode) return;
  ctx.save();
  for (let i = 0; i < rcVictoryConfetti.length; i++) {
    const c = rcVictoryConfetti[i];
    if (!isPointInViewport(c.x, c.y, vpBounds)) continue;
    const alpha = rcClamp(c.life / c.maxLife, 0, 0.9);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = rcRgbToCss(rcHexToRgb(c.color), alpha);
    const sz = c.size * invK;
    ctx.fillRect(-sz * 0.5, -sz * 0.3, sz, sz * 0.6);
    ctx.restore();
  }
  ctx.restore();
}

// ==================== PLAYER CAPITAL IMPERIAL FLAG RIBBON ====================
function drawPlayerCapitalRibbonTag(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || transform.k < 2.2 || renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;
  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) return;

  const [cx, cy] = cap.centroid;
  const tagY = cy - 22 * invK;
  const label = `${playerN.flag || ''} ${getNationName(state.playerId)}`;

  ctx.save();
  ctx.font = `700 ${7.5 * invK}px Cairo, Inter, sans-serif`;
  const textW = ctx.measureText(label).width;
  const padX = 6 * invK;
  const boxW = textW + padX * 2;
  const boxH = 12 * invK;

  ctx.fillStyle = 'rgba(10, 17, 30, 0.85)';
  ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + pulse * 0.3).toFixed(3)})`;
  ctx.lineWidth = 0.9 * invK;
  ctx.beginPath();
  ctx.roundRect(cx - boxW * 0.5, tagY - boxH * 0.5, boxW, boxH, 3 * invK);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, tagY + 0.5 * invK);
  ctx.restore();
}

// ==================== EASING CURVES & CAMERA ANIMATION MATH ====================

// ==================== TOUCH GESTURE & ZOOM CLAMP HELPERS ====================


// ==================== PLAYER PROVINCE BORDER FLASH UTILITY ====================


// ==================== CANVAS STATE RESET & CLEANUP ====================


// ==================== PLAYER NATION CAPITAL GUARD & BORDER SPOTLIGHT ====================
function drawPlayerCapitalGuardRings(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || renderMetrics.lowPerfMode || transform.k < 1.5) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;
  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) return;

  const [cx, cy] = cap.centroid;
  const baseR = rcSafeRadius((15 + pulse * 2.5) * invK);
  const rot = -state.animClock * 0.7;

  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = 1.0 * invK;
  for (let i = 0; i < 4; i++) {
    const a0 = rot + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, a0, a0 + 0.45);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerOwnedProvinceInnerGlow(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || renderMetrics.lowPerfMode || transform.k < 2.0) return;
  if (state.mapMode !== 'political') return;

  ctx.save();
  const alpha = 0.035 + pulse * 0.025;
  ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(4)})`;

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId || !p.cellPath2d) continue;
    if (p.centroid && !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    if (p.idx === state.selectedProvIdx) continue;

    ctx.save();
    if (p.cIdx >= 0 && state.countries[p.cIdx]) ctx.clip(state.countries[p.cIdx].path2d);
    ctx.fill(p.cellPath2d);
    ctx.restore();
  }
  ctx.restore();
}

function drawTacticalTargetLinePreview(invK, pulse) {
  if (state.targetingFromIdx === null || hoveredProvIdx < 0) return;
  const fromP = state.provinces[state.targetingFromIdx];
  const toP = state.provinces[hoveredProvIdx];
  if (!fromP || !toP || !fromP.centroid || !toP.centroid) return;
  if (!fromP.neighbors || !fromP.neighbors.includes(hoveredProvIdx)) return;

  const col = toP.isSea ? '#38bdf8' : (toP.owner === state.playerId ? '#4ade80' : '#f87171');
  ctx.save();
  ctx.globalAlpha = 0.55 + pulse * 0.25;
  drawAoH2Arrow(fromP.centroid[0], fromP.centroid[1], toP.centroid[0], toP.centroid[1], col, invK, 1);
  ctx.restore();
}


// ==================== RENDERER PUBLIC API SUMMARY ====================


// ==================== PLAYER FLEET PATROL RINGS & RADAR SWEEP ====================
function drawPlayerFleetPatrolRingsLayer(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || renderMetrics.lowPerfMode || transform.k < 1.5) return;
  if (!state.seaZones || state.seaZones.length === 0) return;

  ctx.save();
  ctx.lineWidth = 1.0 * invK;
  ctx.strokeStyle = `rgba(56, 189, 248, ${(0.28 + pulse * 0.22).toFixed(3)})`;

  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.centroid || !sz.fleets) continue;
    if (!(sz.fleets[state.playerId] > 0)) continue;
    if (!isPointInViewport(sz.centroid[0], sz.centroid[1], vpBounds)) continue;

    const r = rcSafeRadius((24 + pulse * 4) * invK);
    ctx.setLineDash([4 * invK, 4 * invK]);
    ctx.beginPath();
    ctx.arc(sz.centroid[0], sz.centroid[1], r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawPlayerWatchtowerSweepLayer(invK, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || renderMetrics.lowPerfMode || transform.k < 2.0) return;
  const sweepAngle = (state.animClock * 1.8) % (Math.PI * 2);

  ctx.save();
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId || !p.centroid) continue;
    if (!p.buildings || !(p.buildings.watchtower > 0)) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    const [cx, cy] = p.centroid;
    const r = rcSafeRadius(22 * invK);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, sweepAngle, sweepAngle + 0.55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.fill();
  }
  ctx.restore();
}


function drawPlayerCapitalFlagPulse(invK, pulse, vpBounds) {
  if (!EPIC_NATION_ANIM.enabled || renderMetrics.lowPerfMode || transform.k < 1.35) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;
  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) return;

  const [cx, cy] = cap.centroid;
  const r = rcSafeRadius((18 + pulse * 5) * invK);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy - 11 * invK, r, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(250, 204, 21, ${(0.18 + pulse * 0.12).toFixed(3)})`;
  ctx.lineWidth = 0.85 * invK;
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// MODERN ATLAS 2026 — 20 NEW VISUAL, CARTOGRAPHIC & NATION STYLING FEATURES
// (100% Additive — Zero existing features removed or altered)
// ============================================================================

const MODERN_ATLAS_CONFIG = {
  enabled: true,
  bathymetryGlow: true,
  continentalShadow: true,
  satinCountryShading: true,
  doubleRimBorders: true,
  biomeMicroPatterns: true,
  flagMedallions: true,
  nationTitlePlates: true,
  playerImperialGlow: true,
  tacticalOceanGrid: true,
  seaCargoFlow: true,
  troopPowerBars: true,
  airPatrolTrails: true,
  diplomaticArcs: true,
  driftingClouds: true,
  sunlightSheen: true,
  capitalCityRings: true,
  warzoneEmbers: true,
  falloutGeigerRing: true,
  screenHudFrame: true,
  zoomTierBadge: true
};

// Shared seeded pseudo-random helper for consistent non-flickering patterns
function maHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Helper for rounded rectangle fallback
function maRoundRect(c, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  c.beginPath();
  if (typeof c.roundRect === 'function') {
    c.roundRect(x, y, w, h, rr);
  } else {
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }
}

// Cached cloud puffs (initialized once)
const _maClouds = (() => {
  const arr = [];
  for (let i = 0; i < 14; i++) {
    arr.push({
      x: maHash(i + 1) * 1600,
      y: 60 + maHash(i + 17) * 760,
      rX: 46 + maHash(i + 31) * 75,
      rY: 16 + maHash(i + 47) * 24,
      speed: 3.5 + maHash(i + 61) * 6.5,
      alpha: 0.025 + maHash(i + 79) * 0.032
    });
  }
  return arr;
})();

// Feature 1: Multi-tier Modern Bathymetric Coastal Shelf
function drawModernBathymetryLayer(cctx, invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.bathymetryGlow) return;
  if (!state || !state.countries) return;
  cctx.save();
  cctx.lineJoin = 'round';
  cctx.lineCap = 'round';

  const tiers = [
    { width: 14, color: 'rgba(14, 116, 144, 0.08)' },
    { width: 8.5, color: 'rgba(6, 182, 212, 0.11)' },
    { width: 4.0, color: 'rgba(56, 189, 248, 0.14)' }
  ];

  for (let t = 0; t < tiers.length; t++) {
    cctx.lineWidth = tiers[t].width * invK;
    cctx.strokeStyle = tiers[t].color;
    for (let c = 0; c < state.countries.length; c++) {
      const country = state.countries[c];
      if (!country || country.isMicro || !country.path2d) continue;
      if (!isCountryBoundsInViewport(country.bounds, vpBounds)) continue;
      cctx.stroke(country.path2d);
    }
  }
  cctx.restore();
}

// Feature 2: 3D Continental Drop Shadow (Lifts Nations Off the Ocean)
function drawStaticCountryContinentalShadow(cctx, invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.continentalShadow) return;
  if (!state || !state.countries) return;
  cctx.save();
  const ox = 2.6 * invK;
  const oy = 3.2 * invK;
  cctx.translate(ox, oy);
  cctx.fillStyle = 'rgba(2, 6, 18, 0.42)';
  for (let c = 0; c < state.countries.length; c++) {
    const country = state.countries[c];
    if (!country || !country.path2d) continue;
    if (!isCountryBoundsInViewport(country.bounds, vpBounds)) continue;
    cctx.fill(country.path2d);
  }
  cctx.restore();
}

// Feature 3: Modern Diagonal Satin / Elevation Gradient Overlay on Countries
function drawModernCountrySatinOverlay(cctx, invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.satinCountryShading) return;
  if (!state || !state.countries || state.mapMode !== 'political') return;

  cctx.save();
  for (let c = 0; c < state.countries.length; c++) {
    const country = state.countries[c];
    if (!country || country.isMicro || !country.path2d || !country.bounds) continue;
    if (!isCountryBoundsInViewport(country.bounds, vpBounds)) continue;

    const b = country.bounds;
    const x0 = b[0][0], y0 = b[0][1];
    const x1 = b[1][0], y1 = b[1][1];
    if (!Number.isFinite(x0) || !Number.isFinite(x1)) continue;

    const grad = cctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(0.48, 'rgba(255, 255, 255, 0.02)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.24)');

    cctx.fillStyle = grad;
    cctx.fill(country.path2d);
  }
  cctx.restore();
}

// Feature 4: Modern Glowing Double-Rim Vector Borders
function drawModernCountryRimHighlight(cctx, invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.doubleRimBorders) return;
  if (!state || !state.countries) return;

  cctx.save();
  cctx.lineJoin = 'round';
  for (let c = 0; c < state.countries.length; c++) {
    const country = state.countries[c];
    if (!country || !country.path2d) continue;
    if (!isCountryBoundsInViewport(country.bounds, vpBounds)) continue;

    const p0 = (country.provIndices && country.provIndices.length > 0)
      ? state.provinces[country.provIndices[0]]
      : null;
    const n = (p0 && state.nations) ? state.nations[p0.owner] : null;
    const col = (n && n.color) || '#94a3b8';

    // Crisp inner rim highlight clipped to the country silhouette
    cctx.save();
    cctx.clip(country.path2d);
    cctx.lineWidth = (country.isMicro ? 2.4 : 2.6) * invK;
    cctx.strokeStyle = rcShadeHex(col, 0.45, 0.55);
    cctx.stroke(country.path2d);
    cctx.restore();

    // Sleek dark razor outline on top
    cctx.lineWidth = (country.isMicro ? 1.1 : 0.95) * invK;
    cctx.strokeStyle = country.isMicro ? 'rgba(254, 240, 138, 0.85)' : 'rgba(2, 6, 18, 0.88)';
    cctx.stroke(country.path2d);
  }
  cctx.restore();
}

// Feature 5: Modern Topographic Biome Micro-Patterns
function drawModernTerrainMicroPatterns(cctx, invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.biomeMicroPatterns) return;
  if (!state || !state.provinces || transform.k < 2.0) return;

  cctx.save();
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    const [cx, cy] = p.centroid;

    if (p.terrain === 'desert') {
      // Stylized sand dune curves
      cctx.strokeStyle = 'rgba(254, 243, 199, 0.16)';
      cctx.lineWidth = 0.7 * invK;
      cctx.beginPath();
      cctx.moveTo(cx - 8 * invK, cy + 7 * invK);
      cctx.quadraticCurveTo(cx - 3 * invK, cy + 4 * invK, cx + 2 * invK, cy + 7 * invK);
      cctx.quadraticCurveTo(cx + 6 * invK, cy + 9.5 * invK, cx + 10 * invK, cy + 6.5 * invK);
      cctx.stroke();
    } else if (p.terrain === 'arctic') {
      // Minimalist ice crystal cross
      cctx.strokeStyle = 'rgba(224, 242, 254, 0.28)';
      cctx.lineWidth = 0.65 * invK;
      const s = 3.2 * invK;
      cctx.beginPath();
      cctx.moveTo(cx - s, cy + 7 * invK);
      cctx.lineTo(cx + s, cy + 7 * invK);
      cctx.moveTo(cx, cy + 7 * invK - s);
      cctx.lineTo(cx, cy + 7 * invK + s);
      cctx.stroke();
    } else if (p.terrain === 'plains') {
      // Subtle modern grid dots
      cctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      cctx.beginPath();
      cctx.arc(cx - 7 * invK, cy + 6 * invK, 0.9 * invK, 0, Math.PI * 2);
      cctx.arc(cx + 7 * invK, cy + 6 * invK, 0.9 * invK, 0, Math.PI * 2);
      cctx.fill();
    }
  }
  cctx.restore();
}

// Feature 6: Modern Glassmorphic Flag Medallion Shields behind Country Flags
function drawModernFlagMedallionsLayer(cctx, invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.flagMedallions) return;
  if (!state || !state.provinces || transform.k < 1.15) return;

  const clusters = {};
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    let cl = clusters[p.owner];
    if (!cl) cl = clusters[p.owner] = { sumX: 0, sumY: 0, area: 0, minX: Infinity, maxX: -Infinity };
    const w = Math.max(10, p.areaShare || 10);
    cl.sumX += p.centroid[0] * w;
    cl.sumY += p.centroid[1] * w;
    cl.area += w;
    if (p.centroid[0] < cl.minX) cl.minX = p.centroid[0];
    if (p.centroid[0] > cl.maxX) cl.maxX = p.centroid[0];
  }

  cctx.save();
  const keys = Object.keys(clusters);
  for (let i = 0; i < keys.length; i++) {
    const nid = keys[i];
    const cl = clusters[nid];
    const n = state.nations[nid];
    if (!n || cl.area <= 0) continue;

    const cx = cl.sumX / cl.area;
    const cy = cl.sumY / cl.area;
    if (!isPointInViewport(cx, cy, vpBounds)) continue;

    const span = Math.max(Math.sqrt(cl.area) * 1.4, (cl.maxX - cl.minX) * 0.75);
    if (span * transform.k < 24) continue;

    const showName = span * transform.k >= 34;
    const flagSize = Math.min(20 * invK, Math.max(7.5 * invK, span * 0.14));
    const fy = cy - (showName ? flagSize * 0.65 : 0);
    const rad = flagSize * 0.85;

    cctx.beginPath();
    cctx.arc(cx, fy, rcSafeRadius(rad), 0, Math.PI * 2);
    cctx.fillStyle = 'rgba(7, 13, 27, 0.72)';
    cctx.fill();
    cctx.lineWidth = (nid === state.playerId ? 1.6 : 1.0) * invK;
    cctx.strokeStyle = nid === state.playerId ? '#fde047' : rcShadeHex(n.color || '#64748b', 0.35, 0.75);
    cctx.stroke();
  }
  cctx.restore();
}

// Feature 7: Modern Rounded Title Plates & Gold Accent Line Under Major Nation Names
function drawModernNationTitlePlates(cctx, invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.nationTitlePlates) return;
  if (!state || !state.provinces || transform.k < 1.35) return;

  const clusters = {};
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !p.centroid) continue;
    let cl = clusters[p.owner];
    if (!cl) cl = clusters[p.owner] = { sumX: 0, sumY: 0, area: 0, count: 0, minX: Infinity, maxX: -Infinity };
    const w = Math.max(10, p.areaShare || 10);
    cl.sumX += p.centroid[0] * w;
    cl.sumY += p.centroid[1] * w;
    cl.area += w;
    cl.count++;
    if (p.centroid[0] < cl.minX) cl.minX = p.centroid[0];
    if (p.centroid[0] > cl.maxX) cl.maxX = p.centroid[0];
  }

  cctx.save();
  const keys = Object.keys(clusters);
  for (let i = 0; i < keys.length; i++) {
    const nid = keys[i];
    const cl = clusters[nid];
    const n = state.nations[nid];
    if (!n || cl.area <= 0) continue;

    const span = Math.max(Math.sqrt(cl.area) * 1.4, (cl.maxX - cl.minX) * 0.75);
    if (span * transform.k < 46) continue;

    const cx = cl.sumX / cl.area;
    const cy = cl.sumY / cl.area;
    if (!isPointInViewport(cx, cy, vpBounds)) continue;

    const flagSize = Math.min(20 * invK, Math.max(7.5 * invK, span * 0.14));
    const fSize = Math.min(26 * invK, Math.max(5.5 * invK, Math.sqrt(cl.area) * 0.19));
    const ly = cy + flagSize * 0.45;
    const lineW = Math.min(44 * invK, Math.max(14 * invK, fSize * 3.0));

    cctx.strokeStyle = nid === state.playerId
      ? 'rgba(253, 224, 71, 0.78)'
      : rcShadeHex(n.color || '#38bdf8', 0.4, 0.42);
    cctx.lineWidth = (nid === state.playerId ? 1.5 : 0.9) * invK;
    cctx.beginPath();
    cctx.moveTo(cx - lineW * 0.5, ly + fSize * 0.62);
    cctx.lineTo(cx + lineW * 0.5, ly + fSize * 0.62);
    cctx.stroke();
  }
  cctx.restore();
}

// Feature 8: Modern Imperial Energy Horizon Glow Around Player Empire
function drawPlayerModernImperialGlow(invK, pulse, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.playerImperialGlow) return;
  if (!state || !state.nations || renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;
  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) return;

  const [cx, cy] = cap.centroid;
  ctx.save();
  const rOuter = rcSafeRadius((36 + pulse * 10) * invK);
  const g = ctx.createRadialGradient(cx, cy, 4 * invK, cx, cy, rOuter);
  g.addColorStop(0, 'rgba(253, 224, 71, 0.13)');
  g.addColorStop(0.55, rcShadeHex(playerN.color || '#eab308', 0.25, 0.06));
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Feature 9: Animated Tactical Sonar/Grid Ocean Sheen
function drawModernTacticalOceanGrid(invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.tacticalOceanGrid) return;
  if (renderMetrics.lowPerfMode) return;

  const sweepY = ((state.animClock * 42) % (WORLD_H + 160)) - 80;
  ctx.save();
  const grad = ctx.createLinearGradient(0, sweepY - 50, 0, sweepY + 50);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.055)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(vpBounds.x0, sweepY - 50, vpBounds.x1 - vpBounds.x0, 100);
  ctx.restore();
}

// Feature 10: Animated Sea Cargo Dots Gliding Along Maritime Routes
function drawAnimatedSeaCargoDots(invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.seaCargoFlow) return;
  if (transform.k < 1.35 || renderMetrics.lowPerfMode || !state.seaZones) return;

  ctx.save();
  const drawn = new Set();
  const baseT = state.animClock * 0.22;

  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.centroid || !sz.neighbors) continue;
    if (!isPointInViewport(sz.centroid[0], sz.centroid[1], vpBounds)) continue;

    for (let j = 0; j < sz.neighbors.length; j++) {
      const nb = state.provinces[sz.neighbors[j]];
      if (!nb || !nb.isSea || !nb.centroid) continue;
      const a = Math.min(sz.idx, nb.idx), b = Math.max(sz.idx, nb.idx);
      const key = `${a}_${b}`;
      if (drawn.has(key)) continue;
      drawn.add(key);

      const t = (baseT + maHash(a * 13 + b)) % 1;
      const dx = sz.centroid[0] + (nb.centroid[0] - sz.centroid[0]) * t;
      const dy = sz.centroid[1] + (nb.centroid[1] - sz.centroid[1]) * t;

      ctx.beginPath();
      ctx.arc(dx, dy, rcSafeRadius(1.7 * invK), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.fill();
    }
  }
  ctx.restore();
}

// Feature 11: Modern Troop Strength Micro Power-Bars
function drawModernTroopPowerAccent(invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.troopPowerBars) return;
  if (transform.k < 1.4 || renderMetrics.lowPerfMode) return;

  ctx.save();
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !(p.troops > 0) || !p.centroid) continue;
    if (!isProvinceVisible(p) || !isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;

    const [cx, cy] = p.centroid;
    const bw = 34 * invK;
    const ratio = rcClamp(Math.log10(Math.max(10, p.troops)) / 5.2, 0.12, 1);
    const barY = cy + 7.2 * invK;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(cx - bw * 0.5, barY, bw, 2.0 * invK);

    ctx.fillStyle = p.owner === state.playerId
      ? (ratio > 0.7 ? '#facc15' : '#4ade80')
      : (ratio > 0.7 ? '#ef4444' : '#f97316');
    ctx.fillRect(cx - bw * 0.5, barY, bw * ratio, 2.0 * invK);
  }
  ctx.restore();
}

// Feature 12: Animated Airspace Jet Patrol Contrails Over Player Territory
function drawModernAirPatrolTrails(invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.airPatrolTrails) return;
  if (transform.k < 1.65 || renderMetrics.lowPerfMode) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;
  const cap = state.provinces[playerN.capitalIdx];
  if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) return;

  const [cx, cy] = cap.centroid;
  const orbitRx = 34 * invK;
  const orbitRy = 18 * invK;
  const angle = state.animClock * 0.85;

  ctx.save();
  // Two graceful patrol jets
  for (let j = 0; j < 2; j++) {
    const a = angle + j * Math.PI;
    const jx = cx + Math.cos(a) * orbitRx;
    const jy = cy + Math.sin(a) * orbitRy;
    const tailA = a - 0.55;
    const tx = cx + Math.cos(tailA) * orbitRx;
    const ty = cy + Math.sin(tailA) * orbitRy;

    // Soft contrail arc
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      cx + Math.cos((a + tailA) * 0.5) * orbitRx * 1.03,
      cy + Math.sin((a + tailA) * 0.5) * orbitRy * 1.03,
      jx, jy
    );
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.34)';
    ctx.lineWidth = 1.1 * invK;
    ctx.stroke();

    // Blinking jet wing beacon
    ctx.beginPath();
    ctx.arc(jx, jy, rcSafeRadius(1.6 * invK), 0, Math.PI * 2);
    ctx.fillStyle = (Math.sin(state.animClock * 10 + j) > 0) ? '#38bdf8' : '#fef08a';
    ctx.fill();
  }
  ctx.restore();
}

// Feature 13: Modern Curved Diplomatic Tension & Alliance Arcs
function drawModernDiplomaticTensionArcs(invK, pulse, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.diplomaticArcs) return;
  if (renderMetrics.lowPerfMode || !state.nations) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || playerN.capitalIdx === null) return;
  const pCap = state.provinces[playerN.capitalIdx];
  if (!pCap || !pCap.centroid) return;

  ctx.save();
  const drawArc = (otherId, color, dash, width) => {
    const other = state.nations[otherId];
    if (!other || other.capitalIdx === null) return;
    const oCap = state.provinces[other.capitalIdx];
    if (!oCap || !oCap.centroid) return;
    if (!isPointInViewport(pCap.centroid[0], pCap.centroid[1], vpBounds) &&
        !isPointInViewport(oCap.centroid[0], oCap.centroid[1], vpBounds)) return;

    const x1 = pCap.centroid[0], y1 = pCap.centroid[1];
    const x2 = oCap.centroid[0], y2 = oCap.centroid[1];
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5 - Math.min(75, Math.hypot(x2 - x1, y2 - y1) * 0.22);

    ctx.beginPath();
    ctx.setLineDash(dash.map(v => v * invK));
    ctx.lineDashOffset = -(state.animClock * 16 * invK);
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width * invK;
    ctx.stroke();
  };

  if (playerN.allies) {
    playerN.allies.forEach(aid => drawArc(aid, 'rgba(74, 222, 128, 0.32)', [6, 5], 1.2));
  }
  if (playerN.wars) {
    playerN.wars.forEach(wid => drawArc(wid, `rgba(239, 68, 68, ${(0.35 + pulse * 0.25).toFixed(3)})`, [5, 4], 1.5));
  }
  ctx.setLineDash([]);
  ctx.restore();
}

// Feature 14: Modern Soft Drifting Atmospheric Clouds
function drawModernDriftingClouds(invK, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.driftingClouds) return;
  if (renderMetrics.lowPerfMode || transform.k > 3.2) return;

  ctx.save();
  for (let i = 0; i < _maClouds.length; i++) {
    const cl = _maClouds[i];
    const cx = (cl.x + state.animClock * cl.speed) % (WORLD_W + 240) - 120;
    const cy = cl.y;
    if (cx + cl.rX < vpBounds.x0 || cx - cl.rX > vpBounds.x1 || cy + cl.rY < vpBounds.y0 || cy - cl.rY > vpBounds.y1) {
      continue;
    }
    ctx.fillStyle = `rgba(226, 232, 240, ${cl.alpha.toFixed(4)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rcSafeRadius(cl.rX), rcSafeRadius(cl.rY), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - cl.rX * 0.35, cy + cl.rY * 0.15, rcSafeRadius(cl.rX * 0.55), rcSafeRadius(cl.rY * 0.7), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Feature 15: Modern Diagonal Sunlight Glint & Atmosphere Depth
function drawModernSunlightAtmosphere(invK) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.sunlightSheen) return;
  if (renderMetrics.lowPerfMode || transform.k > 2.4) return;

  ctx.save();
  const sun = ctx.createRadialGradient(WORLD_W * 0.18, WORLD_H * 0.15, 20, WORLD_W * 0.18, WORLD_H * 0.15, WORLD_W * 0.65);
  sun.addColorStop(0, 'rgba(254, 243, 199, 0.065)');
  sun.addColorStop(0.5, 'rgba(56, 189, 248, 0.02)');
  sun.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.restore();
}

// Feature 16: Modern Capital City Concentric Crosshair Halo
function drawModernCapitalCityRing(invK, pulse, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.capitalCityRings) return;
  if (transform.k < 2.2 || renderMetrics.lowPerfMode || !state.nations) return;

  ctx.save();
  const nations = Object.values(state.nations);
  for (let i = 0; i < nations.length; i++) {
    const n = nations[i];
    if (!n || n.capitalIdx === null) continue;
    const cap = state.provinces[n.capitalIdx];
    if (!cap || !cap.centroid || !isPointInViewport(cap.centroid[0], cap.centroid[1], vpBounds)) continue;
    const [cx, cy] = cap.centroid;
    const sy = cy - 11 * invK;
    const r = rcSafeRadius((8.5 + pulse * 1.5) * invK);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.lineWidth = 0.75 * invK;
    ctx.beginPath();
    ctx.arc(cx, sy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Mini cardinal ticks
    ctx.beginPath();
    ctx.moveTo(cx - r - 2.5 * invK, sy); ctx.lineTo(cx - r + 1 * invK, sy);
    ctx.moveTo(cx + r - 1 * invK, sy);   ctx.lineTo(cx + r + 2.5 * invK, sy);
    ctx.stroke();
  }
  ctx.restore();
}

// Feature 17: Modern Active Warzone Flickering Ember Glow
function drawModernWarzoneEmbers(invK, pulse, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.warzoneEmbers) return;
  if (renderMetrics.lowPerfMode || !state.nations) return;
  const playerN = state.nations[state.playerId];
  if (!playerN || !playerN.wars || playerN.wars.size === 0) return;

  ctx.save();
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    let isFront = false;
    if (p.neighbors) {
      for (let j = 0; j < p.neighbors.length; j++) {
        const nb = state.provinces[p.neighbors[j]];
        if (nb && !nb.isSea && playerN.wars.has(nb.owner)) { isFront = true; break; }
      }
    }
    if (!isFront) continue;

    const flicker = 0.5 + 0.5 * Math.sin(state.animClock * 9 + i * 2.1);
    const ex = p.centroid[0] + Math.sin(state.animClock * 2.5 + i) * 5 * invK;
    const ey = p.centroid[1] - ((state.animClock * 10 + i * 7) % 14) * invK;
    ctx.fillStyle = `rgba(251, 146, 60, ${(0.35 + flicker * 0.45).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, rcSafeRadius(1.5 * invK), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Feature 18: Modern Rotating Nuclear Fallout Geiger Ring
function drawModernFalloutGeigerRing(invK, pulse, vpBounds) {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.falloutGeigerRing) return;
  if (renderMetrics.lowPerfMode) return;
  const rot = state.animClock * 1.1;

  ctx.save();
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !(p.fallout > 0) || !p.centroid) continue;
    if (!isPointInViewport(p.centroid[0], p.centroid[1], vpBounds)) continue;
    const [cx, cy] = p.centroid;
    const r = rcSafeRadius((22 + pulse * 3) * invK);

    ctx.strokeStyle = 'rgba(163, 230, 53, 0.55)';
    ctx.lineWidth = 1.6 * invK;
    for (let s = 0; s < 3; s++) {
      const a0 = rot + s * ((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + 0.85);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Feature 19: Modern Ultra-Thin Cartographic HUD Corner Brackets
function drawModernScreenHudFrame() {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.screenHudFrame) return;
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const isSmall = vw < 640;

  const pad = isSmall ? 5 : 8;
  const arm = isSmall ? 12 : 18;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
  ctx.lineWidth = 1.4;

  // Top-left
  ctx.beginPath(); ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad); ctx.stroke();
  // Top-right
  ctx.beginPath(); ctx.moveTo(vw - pad - arm, pad); ctx.lineTo(vw - pad, pad); ctx.lineTo(vw - pad, pad + arm); ctx.stroke();
  // Bottom-left
  ctx.beginPath(); ctx.moveTo(pad, vh - pad - arm); ctx.lineTo(pad, vh - pad); ctx.lineTo(pad + arm, vh - pad); ctx.stroke();
  // Bottom-right
  ctx.beginPath(); ctx.moveTo(vw - pad - arm, vh - pad); ctx.lineTo(vw - pad, vh - pad); ctx.lineTo(vw - pad, vh - pad - arm); ctx.stroke();
  ctx.restore();
}

// Feature 20: Modern Floating Zoom-Tier & Map-Mode Glass Status Pill
function drawModernZoomTierBadge() {
  if (!MODERN_ATLAS_CONFIG.enabled || !MODERN_ATLAS_CONFIG.zoomTierBadge) return;
  const vw = Math.max(320, window.innerWidth || 800);
  const vh = Math.max(320, window.innerHeight || 600);
  const isSmall = vw < 640;

  const k = transform.k || 1;
  const tier = k < 1.15 ? 'GLOBAL' : (k < 2.0 ? 'REGIONAL' : (k < 3.4 ? 'TACTICAL' : 'CLOSE-UP'));
  const modeLabel = String((state && state.mapMode) || 'political').toUpperCase();
  const text = isSmall ? `${tier} • ${k.toFixed(1)}x` : `${tier} • ${modeLabel} • ${k.toFixed(1)}x`;

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = isSmall ? '700 8.5px Inter, Cairo, sans-serif' : '700 9.5px Inter, Cairo, sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + (isSmall ? 22 : 26);
  const bh = isSmall ? 18 : 20;
  const bx = (vw - bw) * 0.5;
  const by = isSmall ? vh - 68 : vh - 32;

  ctx.fillStyle = 'rgba(7, 13, 27, 0.78)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.36)';
  ctx.lineWidth = 1;
  maRoundRect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.stroke();

  // Tiny live emerald pulse dot
  const p = 0.5 + 0.5 * Math.sin((state ? state.animClock : 0) * 5);
  ctx.beginPath();
  ctx.arc(bx + 10, by + bh * 0.5, 2.6 + p * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = '#34d399';
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + 18, by + bh * 0.5 + 0.5);
  ctx.restore();
}