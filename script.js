// Global Error Safety Net
window.onerror = function(msg, src, line) {
    try {
        var b = document.getElementById('activeToolBadge');
        if (b) b.textContent = 'ERR L' + line + ': ' + msg;
    } catch (e) {}
    return false;
};

// Particle System Background Animation
let bgCanvas = null;
let bgCtx = null;
let particles = [];

function resizeBg() {
    if (!bgCanvas) return;
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeBg);

for (let i = 0; i < 45; i++) {
    particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        r: Math.random() * 2 + 1
    });
}
let animFrameId = null;
function animBg() {
    if (document.body.classList.contains('lite-mode')) {
        animFrameId = null;
        return;
    }
    if (!bgCtx) return;
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    bgCtx.fillStyle = getComputedStyle(document.body).getPropertyValue('--primary').trim() || '#00f0ff';
    bgCtx.strokeStyle = 'rgba(0, 240, 255, 0.08)';

    particles.forEach((p, idx) => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > bgCanvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > bgCanvas.height) p.vy *= -1;

        bgCtx.beginPath();
        bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        bgCtx.fill();

        for (let j = idx + 1; j < particles.length; j++) {
            let p2 = particles[j];
            let dist = Math.hypot(p.x - p2.x, p.y - p2.y);
            if (dist < 110) {
                bgCtx.beginPath();
                bgCtx.moveTo(p.x, p.y);
                bgCtx.lineTo(p2.x, p2.y);
                bgCtx.stroke();
            }
        }
    });
    animFrameId = requestAnimationFrame(animBg);
}

// Tool Registry for All 51 Tools (Used by Hamburger Drawer & Tab Manager)
const TOOL_CATALOG = [
    { id: 'algebra', name: 'Algebra', cat: 'Core Classics' },
    { id: 'calculus', name: 'Calculus', cat: 'Core Classics' },
    { id: 'physics', name: 'Physics', cat: 'Core Classics' },
    { id: 'graph', name: 'Graph 2D', cat: 'Core Classics' },
    { id: 'matrix', name: 'Matrix', cat: 'Core Classics' },
    { id: 'converter', name: 'Converter', cat: 'Core Classics' },
    { id: 'stats', name: 'Statistics', cat: 'Core Classics' },
    { id: 'notes', name: 'Smart Notes', cat: 'Core Classics' },
    { id: 'motion', name: 'Physics Motion', cat: 'Core Classics' },
    { id: 'calculator', name: 'Calculator 🧮', cat: 'Core Classics' },
    { id: 'geometry', name: 'Geometry 📐', cat: 'Core Classics' },

    { id: 'linearSys', name: 'Linear 2x2', cat: 'Math & Number Theory' },
    { id: 'cubic', name: 'Cubic Solver', cat: 'Math & Number Theory' },
    { id: 'complex', name: 'Complex Num', cat: 'Math & Number Theory' },
    { id: 'vectors', name: '3D Vectors', cat: 'Math & Number Theory' },
    { id: 'prime', name: 'Prime Lab', cat: 'Math & Number Theory' },
    { id: 'gcdlcm', name: 'GCD & LCM', cat: 'Math & Number Theory' },
    { id: 'combinatorics', name: 'nCr & nPr', cat: 'Math & Number Theory' },
    { id: 'sequences', name: 'Sequences', cat: 'Math & Number Theory' },
    { id: 'logarithm', name: 'Log & Exp', cat: 'Math & Number Theory' },
    { id: 'polyEval', name: 'Poly Roots', cat: 'Math & Number Theory' },

    { id: 'projectile', name: 'Projectile', cat: 'Physics & Astronomy' },
    { id: 'optics', name: 'Optics & Lens', cat: 'Physics & Astronomy' },
    { id: 'waves', name: 'Waves & Sound', cat: 'Physics & Astronomy' },
    { id: 'thermo', name: 'Thermo Gas', cat: 'Physics & Astronomy' },
    { id: 'gravity', name: 'Gravity Orbit', cat: 'Physics & Astronomy' },
    { id: 'relativity', name: 'Relativity', cat: 'Physics & Astronomy' },
    { id: 'pendulum', name: 'Pendulum SHM', cat: 'Physics & Astronomy' },
    { id: 'fluid', name: 'Fluids', cat: 'Physics & Astronomy' },
    { id: 'nuclear', name: 'Nuclear Decay', cat: 'Physics & Astronomy' },
    { id: 'astro', name: 'Astrophysics', cat: 'Physics & Astronomy' },

    { id: 'ohms', name: "Ohm's Law", cat: 'Engineering & Electronics' },
    { id: 'resistors', name: 'Resistors', cat: 'Engineering & Electronics' },
    { id: 'rcCircuit', name: 'RC / RL / LC', cat: 'Engineering & Electronics' },
    { id: 'beam', name: 'Beam Load', cat: 'Engineering & Electronics' },
    { id: 'dbGain', name: 'dB & Signal', cat: 'Engineering & Electronics' },
    { id: 'logicGates', name: 'Logic Gates', cat: 'Engineering & Electronics' },

    { id: 'molar', name: 'Molarity', cat: 'Chemistry & Biology' },
    { id: 'phCalc', name: 'pH & pOH', cat: 'Chemistry & Biology' },
    { id: 'chemBalance', name: 'Molar Mass', cat: 'Chemistry & Biology' },
    { id: 'nernst', name: 'Electrochem', cat: 'Chemistry & Biology' },
    { id: 'dnaTool', name: 'DNA & RNA', cat: 'Chemistry & Biology' },
    { id: 'enzyme', name: 'Enzymes', cat: 'Chemistry & Biology' },

    { id: 'baseConv', name: 'Base Conv', cat: 'Computer Science' },
    { id: 'bitwise', name: 'Bitwise Lab', cat: 'Computer Science' },
    { id: 'subnet', name: 'IPv4 Subnet', cat: 'Computer Science' },
    { id: 'colorLab', name: 'Color Lab', cat: 'Computer Science' },
    { id: 'cryptoHash', name: 'Cipher & Hash', cat: 'Computer Science' },

    { id: 'compound', name: 'Compound ROI', cat: 'Finance & Converters' },
    { id: 'loan', name: 'Loan EMI', cat: 'Finance & Converters' },
    { id: 'unitPro', name: 'Unit Pro', cat: 'Finance & Converters' }
];

let currentActiveTool = 'algebra';


var calcHistoryLog = [];
function addHistoryEntry(toolName, summary) {
    calcHistoryLog.unshift({ tool: toolName, summary: summary, time: new Date().toLocaleTimeString() });
    if (calcHistoryLog.length > 12) calcHistoryLog.pop();
}
function showHistoryToast() {
    if (!calcHistoryLog.length) {
        showToast('📜 السجل فارغ حالياً');
        return;
    }
    var latest = calcHistoryLog.slice(0, 3).map(function(h) { return h.tool + ' (' + h.time + ')'; }).join(' | ');
    showToast('📜 ' + latest);
}

// Helper to render step cards cleanly
function stepCard(title, formula, body, isError = false) {
    const borderStyle = isError ? ' style="border-left-color:#f50f0f;"' : '';
    const headerStyle = isError ? ' style="color:#f50f0f;"' : '';
    return `<div class="step-item"${borderStyle}><div class="step-header"${headerStyle}><span>${title}</span><span>${formula}</span></div><div class="step-code">${body}</div></div>`;
}

// Hamburger Drawer Controls
function toggleDrawer(forceState) {
    const drawer = document.getElementById('sideDrawer');
    const overlay = document.getElementById('drawerOverlay');
    if (!drawer || !overlay) return;
    const isOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
    drawer.classList.toggle('open', isOpen);
    overlay.classList.toggle('open', isOpen);
    if (isOpen) {
        const search = document.getElementById('drawerSearch');
        if (search) setTimeout(() => search.focus(), 120);
    }
}

function renderDrawerList(filter = '') {
    const list = document.getElementById('drawerList');
    if (!list) return;
    const q = filter.trim().toLowerCase();
    const groups = {};
    TOOL_CATALOG.forEach(t => {
        if (q && !t.name.toLowerCase().includes(q) && !t.cat.toLowerCase().includes(q) && !t.id.toLowerCase().includes(q)) return;
        if (!groups[t.cat]) groups[t.cat] = [];
        groups[t.cat].push(t);
    });

    let html = '';
    Object.keys(groups).forEach(cat => {
        html += `<div><div class="drawer-cat-title">${cat} (${groups[cat].length})</div><div class="drawer-cat-items">`;
        groups[cat].forEach(t => {
            const activeCls = t.id === currentActiveTool ? ' active' : '';
            html += `<button class="drawer-item${activeCls}" onclick="selectFromDrawer('${t.id}')"><span>${t.name}</span><span style="opacity:0.6;font-size:10px;">→</span></button>`;
        });
        html += `</div></div>`;
    });

    if (!html) {
        html = `<div style="color:var(--text-sub);font-size:12px;text-align:center;padding:20px;">No tools match "${filter}"</div>`;
    }
    list.innerHTML = html;
}

function filterDrawerTools(val) {
    renderDrawerList(val);
}

function selectFromDrawer(id) {
    const btn = Array.from(document.querySelectorAll('#navGrid .tab-btn')).find(b => {
        const oc = b.getAttribute('onclick') || '';
        return oc.includes(`'${id}'`);
    });
    openTab(id, btn || null);
    toggleDrawer(false);
    const panel = document.getElementById(id + 'Panel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const THEME_CLASSES = ['theme-purple', 'theme-orange', 'theme-green', 'theme-gold', 'theme-red', 'theme-yellow'];
let sfxEnabled = false;
let audioCtx = null;

function playUiClick(freq = 520) {
    if (!sfxEnabled) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.07);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.07);
    } catch (e) {}
}

function showToast(msg) {
    const el = document.getElementById('toastMsg');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2200);
}

// Theme Switcher + Sync Neon Accent (Preserves light-mode & lite-mode!)
function setTheme(cls) {
    playUiClick(640);
    THEME_CLASSES.forEach(c => document.body.classList.remove(c));
    if (cls) document.body.classList.add(cls);
    try { localStorage.setItem('apexThemeClass', cls || ''); } catch (e) {}

    const currentPrimary = getComputedStyle(document.body).getPropertyValue('--primary').trim() || '#00f0ff';
    try { localStorage.setItem('apexNeonColor', currentPrimary); } catch (e) {}

    document.querySelectorAll('.more-info-link').forEach((link) => {
        link.style.color = currentPrimary;
        link.style.borderBottomColor = currentPrimary;
    });
    setTimeout(drawGraph, 50);
}

function toggleLightMode() {
    playUiClick(580);
    const active = document.body.classList.toggle('light-mode');
    var _bl = document.getElementById('btnLightMode'); if (_bl) _bl.classList.toggle('active', active);
    var _tl = document.getElementById('topLightBtn'); if (_tl) _tl.classList.toggle('active', active);
    try { localStorage.setItem('apexLightMode', active ? '1' : '0'); } catch (e) {}
    showToast(active ? '☀️ تم تفعيل الوضع الأبيض' : '🌙 تم تفعيل الوضع الداكن');
}

function toggleLiteMode() {
    playUiClick(480);
    const active = document.body.classList.toggle('lite-mode');
    var _bp = document.getElementById('btnLiteMode'); if (_bp) _bp.classList.toggle('active', active);
    var _tp = document.getElementById('topLiteBtn'); if (_tp) _tp.classList.toggle('active', active);
    try { localStorage.setItem('apexLiteMode', active ? '1' : '0'); } catch (e) {}
    if (!active && !animFrameId) animBg();
    showToast(active ? '⚡ تم تفعيل الوضع المخفف السريع' : '✨ تم تفعيل الوضع الكامل');
}

function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    var _bs = document.getElementById('btnSfxMode'); if (_bs) _bs.classList.toggle('active', sfxEnabled);
    try { localStorage.setItem('apexSfxMode', sfxEnabled ? '1' : '0'); } catch (e) {}
    if (sfxEnabled) playUiClick(740);
    showToast(sfxEnabled ? '🔊 تم تشغيل صوت الأزرار' : '🔇 تم كتم صوت الأزرار');
}

function filterGridTools(val) {
    const q = (val || '').trim().toLowerCase();
    const btns = document.querySelectorAll('#navGrid .tab-btn');
    let visibleCount = 0;
    btns.forEach(btn => {
        const txt = btn.textContent.toLowerCase();
        const oc = (btn.getAttribute('onclick') || '').toLowerCase();
        const match = !q || txt.includes(q) || oc.includes(q);
        btn.classList.toggle('hidden', !match);
        if (match) visibleCount++;
    });
    const hint = document.getElementById('gridCountHint');
    if (hint) hint.textContent = `${visibleCount} أداة ↓`;
}

function fallbackCopyText(text) {
    try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('📋 تم نسخ النتيجة بنجاح!');
    } catch (e) {
        showToast('📋 النتيجة جاهزة للتحديد والنسخ');
    }
}

function copyActiveResult() {
    playUiClick(700);
    const activePanel = document.getElementById(currentActiveTool + 'Panel');
    if (!activePanel) return;
    const steps = activePanel.querySelector('.steps-wrapper');
    const text = steps ? steps.innerText.trim() : '';
    if (!text) { showToast('لا توجد نتيجة لنسخها بعد'); return; }
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function() {
            showToast('📋 تم نسخ النتيجة بنجاح!');
        }).catch(function() {
            fallbackCopyText(text);
        });
    } else {
        fallbackCopyText(text);
    }
}

function openRandomTool() {
    playUiClick(680);
    const pick = TOOL_CATALOG[Math.floor(Math.random() * TOOL_CATALOG.length)];
    if (pick) selectFromDrawer(pick.id);
    showToast(`🎲 ${pick.name}`);
}

function clearSavedEngineData() {
    try {
        localStorage.removeItem('ahmedStudioNotes');
        localStorage.removeItem('apexThemeClass');
        localStorage.removeItem('apexLightMode');
        localStorage.removeItem('apexLiteMode');
        localStorage.removeItem('apexSfxMode');
    } catch (e) {}
    const notesBox = document.getElementById('userNotes');
    if (notesBox) notesBox.value = '';
    showToast('🗑️ تم مسح البيانات المحفوظة');
}

// Tabs Manager (All 51 Panels)
function openTab(name, btn) {
    playUiClick(520);
    currentActiveTool = name;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) {
        btn.classList.add('active');
    } else {
        const matched = Array.from(document.querySelectorAll('#navGrid .tab-btn')).find(b => (b.getAttribute('onclick') || '').includes(`'${name}'`));
        if (matched) matched.classList.add('active');
    }

    TOOL_CATALOG.forEach(t => {
        const panel = document.getElementById(t.id + 'Panel');
        if (panel) panel.classList.add('hidden');
    });

    const targetPanel = document.getElementById(name + 'Panel');
    if (targetPanel) targetPanel.classList.remove('hidden');

    const toolInfo = TOOL_CATALOG.find(t => t.id === name);
    const badge = document.getElementById('activeToolBadge');
    if (badge && toolInfo) {
        badge.textContent = `51 TOOLS • ${toolInfo.name.replace(/[^\w\s&/+.-]/g, '').trim().toUpperCase()}`;
    }

    var _ds = document.getElementById('drawerSearch'); renderDrawerList(_ds ? _ds.value : '');

    if (name === 'graph') setTimeout(drawGraph, 50);
}

// ==================== ORIGINAL 11 TOOLS ====================

// 1. Algebra Solver
function runAlgebra() {
    let a = parseFloat(document.getElementById('algA').value);
    let b = parseFloat(document.getElementById('algB').value);
    let c = parseFloat(document.getElementById('algC').value);
    if (isNaN(a)) a = 0; if (isNaN(b)) b = 0; if (isNaN(c)) c = 0;

    let wrap = document.getElementById('algSteps');
    if (a === 0) {
        if (b === 0) {
            wrap.innerHTML = stepCard('Invalid Equation', '0 = 0', c === 0 ? 'Infinite Solutions (0 = 0)' : 'No Solution (Invalid)');
        } else {
            let xLinear = -c / b;
            wrap.innerHTML = stepCard('Linear Equation (a = 0)', 'bx + c = 0', `x = -c / b = -(${c}) / ${b} = ${xLinear.toFixed(4)}`);
        }
        return;
    }
    let disc = b * b - 4 * a * c;
    let html = stepCard('Step 1: Coefficients', 'ax² + bx + c = 0', `a = ${a}, b = ${b}, c = ${c}`)
             + stepCard('Step 2: Discriminant', 'Δ = b² - 4ac', `Δ = (${b})² - 4(${a})(${c}) = ${disc.toFixed(2)}`);

    if (disc > 0) {
        let x1 = (-b + Math.sqrt(disc)) / (2 * a);
        let x2 = (-b - Math.sqrt(disc)) / (2 * a);
        html += stepCard('Step 3: Real Roots', 'x = (-b ± √Δ)/2a', `x₁ = ${x1.toFixed(4)}, x₂ = ${x2.toFixed(4)}`);
    } else if (disc === 0) {
        let x = -b / (2 * a);
        html += stepCard('Step 3: Single Root', 'x = -b/2a', `x = ${x.toFixed(4)}`);
    } else {
        let real = (-b / (2 * a)).toFixed(2);
        let imag = Math.abs(Math.sqrt(-disc) / (2 * a)).toFixed(2);
        html += stepCard('Step 3: Complex Roots', 'Discriminant < 0', `x = ${real} ± ${imag}i`);
    }
    wrap.innerHTML = html;
}

// 2. Calculus
function runCalculus() {
    let exp = document.getElementById('calcExp').value.trim();
    let wrap = document.getElementById('calcSteps');
    try {
        let normalized = exp.replace(/\s+/g, '').replace(/-/g, '+-');
        let terms = normalized.split('+').filter(t => t.length > 0);
        let derivTerms = [];
        let integTerms = [];

        terms.forEach(term => {
            if (!term.includes('x')) {
                let c = parseFloat(term);
                if (!isNaN(c) && c !== 0) integTerms.push(`${c}x`);
                return;
            }
            let parts = term.split(/\*?x\^?/);
            let coefStr = parts[0];
            let coef = (coefStr === '' || coefStr === '+') ? 1 : (coefStr === '-' ? -1 : parseFloat(coefStr));
            let power = parts[1] !== undefined && parts[1] !== '' ? parseFloat(parts[1]) : 1;

            let dCoef = coef * power;
            let dPow = power - 1;
            if (dCoef !== 0) {
                if (dPow === 0) derivTerms.push(`${dCoef}`);
                else if (dPow === 1) derivTerms.push(`${dCoef}x`);
                else derivTerms.push(`${dCoef}x^${dPow}`);
            }
            let iPow = power + 1;
            let iCoef = +(coef / iPow).toFixed(3);
            integTerms.push(`${iCoef}x^${iPow}`);
        });

        let derivativeStr = derivTerms.length ? derivTerms.join(' + ').replace(/\+\s*-/g, '- ') : '0';
        let integralStr = (integTerms.length ? integTerms.join(' + ').replace(/\+\s*-/g, '- ') : '0') + ' + C';

        wrap.innerHTML = stepCard('Step 1: Target Function', 'f(x)', `f(x) = ${exp}`)
                       + stepCard("Step 2: First Derivative f'(x)", 'd/dx [xⁿ] = n·xⁿ⁻¹', `f'(x) = ${derivativeStr}`)
                       + stepCard('Step 3: Indefinite Integral', '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C', `∫ f(x) dx = ${integralStr}`);
    } catch (e) {
        wrap.innerHTML = stepCard('Input Format', 'Polynomials', 'Use format like: 2x^3 - 4x^2 + 5x - 1', true);
    }
}

// 3. Physics
function runPhysics() {
    let m = parseFloat(document.getElementById('physM').value) || 0;
    let a = parseFloat(document.getElementById('physA').value) || 0;
    let wrap = document.getElementById('physSteps');
    let f = m * a;
    let p = m * (a * 2);
    let ke = 0.5 * m * Math.pow(a * 2, 2);

    wrap.innerHTML = stepCard('Step 1: Net Force (F)', 'F = m × a', `F = ${m} kg × ${a} m/s² = ${f.toFixed(2)} N`)
                   + stepCard('Step 2: Momentum (p)', 'p = m × v (at t=2s)', `p = ${p.toFixed(2)} kg·m/s`)
                   + stepCard('Step 3: Kinetic Energy (KE)', 'KE = ½ m v²', `KE = ${ke.toFixed(2)} Joules (J)`);
}

// 4. Graph Studio
function drawGraph() {
    const cvs = document.getElementById('graphCanvas');
    if (!cvs) return;
    let rect = cvs.getBoundingClientRect();
    if (rect.width > 0) cvs.width = rect.width;

    const ctx = cvs.getContext('2d');
    const exp = document.getElementById('graphExp').value;
    ctx.clearRect(0, 0, cvs.width, cvs.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < cvs.width; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, cvs.height); ctx.stroke(); }
    for (let y = 0; y < cvs.height; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cvs.width, y); ctx.stroke(); }

    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cvs.width / 2, 0); ctx.lineTo(cvs.width / 2, cvs.height);
    ctx.moveTo(0, cvs.height / 2); ctx.lineTo(cvs.width, cvs.height / 2);
    ctx.stroke();

    let primaryColor = getComputedStyle(document.body).getPropertyValue('--primary').trim() || '#00f0ff';
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    let scale = 18, cx = cvs.width / 2, cy = cvs.height / 2, isFirst = true;
    for (let px = 0; px < cvs.width; px += 2) {
        let x = (px - cx) / scale;
        try {
            let clean = exp.replace(/(\d)x/g, '$1*x').replace(/x/g, '(' + x + ')').replace(/\^/g, '**');
            let y = Function('"use strict";return (' + clean + ')')();
            if (!isNaN(y) && isFinite(y)) {
                let py = cy - (y * scale);
                if (isFirst) { ctx.moveTo(px, py); isFirst = false; }
                else { ctx.lineTo(px, py); }
            } else { isFirst = true; }
        } catch (e) { isFirst = true; }
    }
    ctx.stroke();
}

// 5. Matrix Engine
function runMatrix() {
    let m11 = parseFloat(document.getElementById('m11').value) || 0;
    let m12 = parseFloat(document.getElementById('m12').value) || 0;
    let m21 = parseFloat(document.getElementById('m21').value) || 0;
    let m22 = parseFloat(document.getElementById('m22').value) || 0;
    let wrap = document.getElementById('matSteps');
    let det = (m11 * m22) - (m12 * m21);
    let html = stepCard('Step 1: Determinant (|A|)', 'ad - bc', `|A| = (${m11} × ${m22}) - (${m12} × ${m21}) = ${det}`);
    if (det !== 0) {
        html += stepCard('Step 2: Inverse Matrix (A⁻¹)', '1/|A| × adj(A)', `[ ${(m22 / det).toFixed(2)}, ${(-m12 / det).toFixed(2)} ]<br>[ ${(-m21 / det).toFixed(2)}, ${(m11 / det).toFixed(2)} ]`);
    } else {
        html += stepCard('Step 2: Inverse', 'Singular Matrix', 'Matrix is not invertible (det = 0).');
    }
    wrap.innerHTML = html;
}

// 6. Unit Converter
function runConverter() {
    let m = parseFloat(document.getElementById('unitMeters').value) || 0;
    document.getElementById('convSteps').innerHTML =
        stepCard('Kilometers (km)', 'm / 1000', `${(m / 1000).toFixed(4)} km`) +
        stepCard('Miles (mi)', 'm × 0.000621371', `${(m * 0.000621371).toFixed(4)} mi`) +
        stepCard('Feet (ft)', 'm × 3.28084', `${(m * 3.28084).toFixed(2)} ft`);
}

// 7. Statistics Calculator
function runStatistics() {
    let inputVal = document.getElementById('statsInput').value;
    let wrap = document.getElementById('statsSteps');
    let numbers = inputVal.split(',').map(num => parseFloat(num.trim())).filter(n => !isNaN(n));
    if (numbers.length === 0) {
        wrap.innerHTML = stepCard('Error', 'Invalid Input', 'Please enter valid numbers separated by commas.', true);
        return;
    }
    let count = numbers.length;
    let sum = numbers.reduce((a, b) => a + b, 0);
    let mean = sum / count;
    let variance = numbers.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / count;
    let stdDev = Math.sqrt(variance);
    let sorted = numbers.slice().sort(function(a, b) { return a - b; });
    let median = count % 2 === 0 ? (sorted[count / 2 - 1] + sorted[count / 2]) / 2 : sorted[Math.floor(count / 2)];

    wrap.innerHTML =
        stepCard('Count & Sum', 'Total Elements', `Count: ${count} | Sum: ${sum.toFixed(2)}`) +
        stepCard('Mean & Median', 'Central Tendency', `Mean: ${mean.toFixed(4)} | Median: ${median.toFixed(4)}`) +
        stepCard('Std Dev & Extremes', 'σ & Range', `σ = ${stdDev.toFixed(4)} | Max: ${sorted[count - 1]} | Min: ${sorted[0]}`);
}

// 8. Smart Notes
function saveNotes() {
    let notesText = document.getElementById('userNotes').value;
    localStorage.setItem('ahmedStudioNotes', notesText);
    document.getElementById('notesStatus').innerHTML = stepCard('Success', 'Local Storage', 'Notes saved successfully! ✅');
}

// 9. Physics Motion
function runMotionPhysics() {
    let v0 = parseFloat(document.getElementById('v0Input').value) || 0;
    let a = parseFloat(document.getElementById('accelInput').value) || 0;
    let t = parseFloat(document.getElementById('timeInput').value) || 0;
    let finalVelocity = v0 + (a * t);
    let distance = (v0 * t) + (0.5 * a * t * t);
    document.getElementById('motionSteps').innerHTML =
        stepCard('Final Velocity (v)', 'v = v₀ + at', `v = ${finalVelocity.toFixed(2)} m/s`) +
        stepCard('Distance (d)', 'd = v₀t + ½at²', `Distance = ${distance.toFixed(2)} meters`);
}

// 10. Scientific Calculator
let calcExpression = "";
function calcAppend(val) {
    if (calcExpression === "0" && val !== '.') calcExpression = "";
    calcExpression += val;
    let screen = document.getElementById('calcScreen');
    if (screen) screen.value = calcExpression;
}
function calcClear() {
    calcExpression = "0";
    let screen = document.getElementById('calcScreen');
    if (screen) screen.value = calcExpression;
    let resBox = document.getElementById('calcResultBox');
    if (resBox) resBox.innerHTML = "";
}
function calcCompute() {
    try {
        let safeExp = calcExpression
            .replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**')
            .replace(/π/g, '(' + Math.PI + ')')
            .replace(/√\(/g, 'Math.sqrt(').replace(/∛\(/g, 'Math.cbrt(')
            .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
        let res = Function('"use strict";return (' + safeExp + ')')();
        if (typeof res === 'number' && !isNaN(res) && isFinite(res)) res = Number(res.toFixed(8));
        document.getElementById('calcScreen').value = res;
        document.getElementById('calcResultBox').innerHTML = stepCard('Computation Result', 'Success', `${calcExpression} = ${res}`);
        calcExpression = res.toString();
    } catch (e) {
        document.getElementById('calcResultBox').innerHTML = stepCard('Syntax Error', 'Invalid', 'Invalid expression syntax.', true);
    }
}
function calcBackspace() {
    calcExpression = calcExpression.length > 1 ? calcExpression.slice(0, -1) : "0";
    document.getElementById('calcScreen').value = calcExpression;
}

// 11. Geometry & Trig
function updateGeoFields() {
    const shape = document.getElementById('geoShape').value;
    const lbl1 = document.getElementById('geoLabel1');
    const grp2 = document.getElementById('geoGroup2');
    if (shape === 'triangle') { lbl1.textContent = 'Base b:'; grp2.classList.remove('hidden'); }
    else if (shape === 'trig') { lbl1.textContent = 'Angle θ (Degrees):'; grp2.classList.add('hidden'); }
    else { lbl1.textContent = 'Radius r:'; grp2.classList.add('hidden'); }
    runGeometry();
}
function runGeometry() {
    const shape = document.getElementById('geoShape').value;
    const v1 = parseFloat(document.getElementById('geoVal1').value) || 0;
    const v2 = parseFloat(document.getElementById('geoVal2').value) || 0;
    const wrap = document.getElementById('geoSteps');
    if (!wrap) return;
    if (shape === 'circle') {
        wrap.innerHTML = stepCard('Circle Area', 'A = πr²', `A = ${(Math.PI * v1 * v1).toFixed(4)} sq units`) +
                         stepCard('Circumference', 'C = 2πr', `C = ${(2 * Math.PI * v1).toFixed(4)} units`);
    } else if (shape === 'triangle') {
        wrap.innerHTML = stepCard('Triangle Area', 'A = ½ × b × h', `A = ${(0.5 * v1 * v2).toFixed(4)} sq units`) +
                         stepCard('Right Hypotenuse', 'c = √(b² + h²)', `c = ${Math.hypot(v1, v2).toFixed(4)} units`);
    } else if (shape === 'sphere') {
        wrap.innerHTML = stepCard('Surface Area', 'S = 4πr²', `S = ${(4 * Math.PI * v1 * v1).toFixed(4)} sq units`) +
                         stepCard('Sphere Volume', 'V = (4/3)πr³', `V = ${((4 / 3) * Math.PI * Math.pow(v1, 3)).toFixed(4)} cubic units`);
    } else if (shape === 'trig') {
        const rad = v1 * (Math.PI / 180);
        wrap.innerHTML = stepCard('Radians', 'rad = θ × π/180', `${rad.toFixed(4)} rad`) +
                         stepCard('sin(θ) & cos(θ)', 'Unit Circle', `sin(${v1}°) = ${Math.sin(rad).toFixed(4)} | cos(${v1}°) = ${Math.cos(rad).toFixed(4)}`) +
                         stepCard('tan(θ)', 'sin(θ) / cos(θ)', `tan(${v1}°) = ${Math.abs(Math.cos(rad)) < 1e-10 ? 'Undefined' : Math.tan(rad).toFixed(4)}`);
    }
}

// ==================== 40 NEW TOOLS (12..51) ====================

// 12. Linear 2x2 System
function runLinearSys() {
    const a1 = +document.getElementById('lsA1').value || 0, b1 = +document.getElementById('lsB1').value || 0, c1 = +document.getElementById('lsC1').value || 0;
    const a2 = +document.getElementById('lsA2').value || 0, b2 = +document.getElementById('lsB2').value || 0, c2 = +document.getElementById('lsC2').value || 0;
    const D = a1 * b2 - a2 * b1;
    const Dx = c1 * b2 - c2 * b1;
    const Dy = a1 * c2 - a2 * c1;
    const wrap = document.getElementById('linearSysSteps');
    let html = stepCard('Determinants', "Cramer's Rule", `D = ${D} | Dₓ = ${Dx} | Dᵧ = ${Dy}`);
    if (D !== 0) {
        html += stepCard('Unique Solution', 'x = Dₓ/D, y = Dᵧ/D', `x = ${(Dx / D).toFixed(4)} | y = ${(Dy / D).toFixed(4)}`);
    } else {
        html += stepCard('Degenerate System', 'D = 0', Dx === 0 && Dy === 0 ? 'Infinite solutions (coincident lines).' : 'No solution (parallel lines).', true);
    }
    wrap.innerHTML = html;
}

// 13. Cubic Solver
function runCubic() {
    const a = +document.getElementById('cubA').value, b = +document.getElementById('cubB').value || 0;
    const c = +document.getElementById('cubC').value || 0, d = +document.getElementById('cubD').value || 0;
    const wrap = document.getElementById('cubicSteps');
    if (!a || isNaN(a)) { wrap.innerHTML = stepCard('Error', 'a ≠ 0', 'Leading coefficient a must be non-zero.', true); return; }
    const p = (3 * a * c - b * b) / (3 * a * a);
    const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
    const disc = (q * q) / 4 + (p * p * p) / 27;
    const shift = -b / (3 * a);
    let html = stepCard('Depressed Cubic', 't³ + pt + q = 0', `p = ${p.toFixed(4)}, q = ${q.toFixed(4)}, Δ = ${disc.toFixed(5)}`);
    if (disc > 1e-12) {
        const u = Math.cbrt(-q / 2 + Math.sqrt(disc));
        const v = Math.cbrt(-q / 2 - Math.sqrt(disc));
        const x1 = u + v + shift;
        const re = -(u + v) / 2 + shift;
        const im = (Math.sqrt(3) / 2) * Math.abs(u - v);
        html += stepCard('1 Real & 2 Complex Roots', 'Δ > 0', `x₁ = ${x1.toFixed(4)}<br>x₂,₃ = ${re.toFixed(4)} ± ${im.toFixed(4)}i`);
    } else if (Math.abs(disc) <= 1e-12) {
        const u = Math.cbrt(-q / 2);
        const x1 = 2 * u + shift;
        const x2 = -u + shift;
        html += stepCard('Multiple Real Roots', 'Δ = 0', `x₁ = ${x1.toFixed(4)} | x₂ = x₃ = ${x2.toFixed(4)}`);
    } else {
        const r = 2 * Math.sqrt(-p / 3);
        const phi = Math.acos((-q / 2) / Math.sqrt(-Math.pow(p / 3, 3)));
        const x1 = r * Math.cos(phi / 3) + shift;
        const x2 = r * Math.cos((phi + 2 * Math.PI) / 3) + shift;
        const x3 = r * Math.cos((phi + 4 * Math.PI) / 3) + shift;
        html += stepCard('3 Distinct Real Roots', 'Δ < 0', `x₁ = ${x1.toFixed(4)} | x₂ = ${x2.toFixed(4)} | x₃ = ${x3.toFixed(4)}`);
    }
    wrap.innerHTML = html;
}

// 14. Complex Numbers
function runComplex() {
    const a = +document.getElementById('c1Re').value || 0, b = +document.getElementById('c1Im').value || 0;
    const c = +document.getElementById('c2Re').value || 0, d = +document.getElementById('c2Im').value || 0;
    const fmt = (re, im) => `${re.toFixed(3)} ${im >= 0 ? '+' : '-'} ${Math.abs(im).toFixed(3)}i`;
    const denom = c * c + d * d;
    const divStr = denom === 0 ? 'Undefined (z₂ = 0)' : fmt((a * c + b * d) / denom, (b * c - a * d) / denom);
    const mag1 = Math.hypot(a, b), ang1 = (Math.atan2(b, a) * 180 / Math.PI).toFixed(2);
    document.getElementById('complexSteps').innerHTML =
        stepCard('Sum & Difference', 'z₁ ± z₂', `z₁ + z₂ = ${fmt(a + c, b + d)}<br>z₁ - z₂ = ${fmt(a - c, b - d)}`) +
        stepCard('Product & Quotient', 'z₁ × z₂ , z₁ / z₂', `z₁ · z₂ = ${fmt(a * c - b * d, a * d + b * c)}<br>z₁ / z₂ = ${divStr}`) +
        stepCard('Polar Form of z₁', 'r ∠ θ', `|z₁| = ${mag1.toFixed(4)} | θ = ${ang1}°`);
}

// 15. 3D Vectors
function runVectors() {
    const ax = +document.getElementById('vAx').value || 0, ay = +document.getElementById('vAy').value || 0, az = +document.getElementById('vAz').value || 0;
    const bx = +document.getElementById('vBx').value || 0, by = +document.getElementById('vBy').value || 0, bz = +document.getElementById('vBz').value || 0;
    const dot = ax * bx + ay * by + az * bz;
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    const magA = Math.hypot(ax, ay, az), magB = Math.hypot(bx, by, bz);
    const angle = (magA && magB) ? (Math.acos(Math.max(-1, Math.min(1, dot / (magA * magB)))) * 180 / Math.PI).toFixed(2) + '°' : 'N/A';
    document.getElementById('vectorsSteps').innerHTML =
        stepCard('Dot Product & Angle', 'A · B & θ', `A · B = ${dot.toFixed(3)} | Angle θ = ${angle}`) +
        stepCard('Cross Product', 'A × B', `(${cx.toFixed(2)}, ${cy.toFixed(2)}, ${cz.toFixed(2)})`) +
        stepCard('Magnitudes', '|A|, |B|', `|A| = ${magA.toFixed(4)} | |B| = ${magB.toFixed(4)}`);
}

// 16. Prime Lab
function runPrime() {
    let n = Math.floor(Math.abs(+document.getElementById('primeN').value || 0));
    const wrap = document.getElementById('primeSteps');
    if (n < 2) { wrap.innerHTML = stepCard('Result', 'n < 2', `${n} is neither prime nor composite.`); return; }
    let temp = n, factors = {}, d = 2;
    while (d * d <= temp) {
        while (temp % d === 0) { factors[d] = (factors[d] || 0) + 1; temp /= d; }
        d++;
    }
    if (temp > 1) factors[temp] = (factors[temp] || 0) + 1;
    const keys = Object.keys(factors).map(Number);
    const isPrime = keys.length === 1 && factors[keys[0]] === 1;
    const factorStr = keys.map(k => factors[k] > 1 ? `${k}^${factors[k]}` : `${k}`).join(' × ');
    let divisors = 1, totient = n;
    keys.forEach(p => { divisors *= (factors[p] + 1); totient -= Math.floor(totient / p); });
    wrap.innerHTML =
        stepCard('Primality Status', `n = ${n}`, isPrime ? '✅ Prime Number' : 'Composite Number') +
        stepCard('Prime Factorization', 'Canonical Form', factorStr) +
        stepCard("Divisors & Euler's φ(n)", 'τ(n) & φ(n)', `Total Divisors: ${divisors} | φ(${n}) = ${totient}`);
}

// 17. GCD & LCM
function runGcdLcm() {
    let a = Math.abs(Math.floor(+document.getElementById('gcdA').value || 0));
    let b = Math.abs(Math.floor(+document.getElementById('gcdB').value || 0));
    if (a === 0 && b === 0) { document.getElementById('gcdlcmSteps').innerHTML = stepCard('Error', '0, 0', 'Both integers cannot be zero.', true); return; }
    let x = a, y = b, trace = [];
    while (y !== 0) {
        trace.push(`${x} = ${Math.floor(x / y)}×${y} + ${x % y}`);
        [x, y] = [y, x % y];
    }
    const gcd = x;
    const lcm = gcd === 0 ? 0 : (a * b) / gcd;
    document.getElementById('gcdlcmSteps').innerHTML =
        stepCard('GCD & LCM', 'Results', `GCD(${a}, ${b}) = ${gcd}<br>LCM(${a}, ${b}) = ${lcm}`) +
        stepCard('Euclidean Steps', 'a = q·b + r', trace.join('<br>') || 'Direct');
}

// 18. Combinatorics
function runCombinatorics() {
    const n = Math.floor(+document.getElementById('combN').value || 0);
    const r = Math.floor(+document.getElementById('combR').value || 0);
    const p = +document.getElementById('combP').value;
    const wrap = document.getElementById('combinatoricsSteps');
    if (n < 0 || r < 0 || r > n || n > 170) {
        wrap.innerHTML = stepCard('Range Error', '0 ≤ r ≤ n ≤ 170', 'Ensure 0 ≤ r ≤ n ≤ 170.', true); return;
    }
    const fact = k => { let res = 1; for (let i = 2; i <= k; i++) res *= i; return res; };
    const nPr = fact(n) / fact(n - r);
    const nCr = nPr / fact(r);
    const binom = (!isNaN(p) && p >= 0 && p <= 1) ? nCr * Math.pow(p, r) * Math.pow(1 - p, n - r) : NaN;
    wrap.innerHTML =
        stepCard('Factorial & Permutations', 'n! & nPr', `${n}! = ${fact(n).toPrecision(6)}<br>P(${n}, ${r}) = ${nPr.toLocaleString()}`) +
        stepCard('Combinations', 'nCr', `C(${n}, ${r}) = ${nCr.toLocaleString()}`) +
        stepCard('Binomial Probability', 'P(X = r)', isNaN(binom) ? 'Enter p in [0, 1]' : `P(X=${r}) = ${(binom * 100).toFixed(4)}% (${binom.toFixed(6)})`);
}

// 19. Sequences
function runSequences() {
    const a1 = +document.getElementById('seqA1').value || 0;
    const d = +document.getElementById('seqD').value || 0;
    const n = Math.max(1, Math.floor(+document.getElementById('seqN').value || 1));
    const arithNth = a1 + (n - 1) * d;
    const arithSum = (n / 2) * (a1 + arithNth);
    const geoNth = a1 * Math.pow(d, n - 1);
    const geoSum = d === 1 ? a1 * n : a1 * (1 - Math.pow(d, n)) / (1 - d);
    document.getElementById('sequencesSteps').innerHTML =
        stepCard('Arithmetic Progression', `d = ${d}`, `a_${n} = ${arithNth.toFixed(4)} | S_${n} = ${arithSum.toFixed(4)}`) +
        stepCard('Geometric Progression', `r = ${d}`, `a_${n} = ${geoNth.toPrecision(6)} | S_${n} = ${geoSum.toPrecision(6)}`);
}

// 20. Logarithm & Exponent
function runLogarithm() {
    const x = +document.getElementById('logX').value;
    const b = +document.getElementById('logB').value;
    const wrap = document.getElementById('logarithmSteps');
    if (x <= 0 || b <= 0 || b === 1 || isNaN(x) || isNaN(b)) {
        wrap.innerHTML = stepCard('Domain Error', 'x > 0, b > 0, b ≠ 1', 'Logarithm requires x > 0 and base b > 0 (b ≠ 1).', true); return;
    }
    wrap.innerHTML =
        stepCard(`Log Base ${b}`, `log_${b}(${x})`, `log_${b}(${x}) = ${(Math.log(x) / Math.log(b)).toFixed(6)}`) +
        stepCard('Natural & Common Log', 'ln(x) & log₁₀(x)', `ln(${x}) = ${Math.log(x).toFixed(6)} | log₁₀(${x}) = ${Math.log10(x).toFixed(6)}`) +
        stepCard('Exponentials', 'bˣ & eˣ', `${b}^${x} = ${Math.pow(b, x).toPrecision(6)} | e^${x} = ${Math.exp(x).toPrecision(6)}`);
}

// 21. Polynomial Evaluator & Newton Root
function runPolyEval() {
    const exp = document.getElementById('polyExp').value;
    const xVal = +document.getElementById('polyX').value || 0;
    let xRoot = +document.getElementById('polyGuess').value || 0;
    const wrap = document.getElementById('polyEvalSteps');
    const evalFn = x => {
        let clean = exp.replace(/(\d)x/g, '$1*x').replace(/x/g, '(' + x + ')').replace(/\^/g, '**');
        return Function('"use strict";return (' + clean + ')')();
    };
    try {
        const y = evalFn(xVal);
        const h = 1e-6;
        let iter = 0;
        for (; iter < 40; iter++) {
            const fx = evalFn(xRoot);
            if (Math.abs(fx) < 1e-9) break;
            const dfx = (evalFn(xRoot + h) - evalFn(xRoot - h)) / (2 * h);
            if (Math.abs(dfx) < 1e-12) break;
            xRoot = xRoot - fx / dfx;
        }
        wrap.innerHTML =
            stepCard(`Evaluate P(${xVal})`, 'Direct Value', `P(${xVal}) = ${Number(y).toFixed(6)}`) +
            stepCard('Newton-Raphson Root', `${iter} iterations`, `Root x ≈ ${xRoot.toFixed(7)} (P(x) = ${evalFn(xRoot).toExponential(2)})`);
    } catch (e) {
        wrap.innerHTML = stepCard('Syntax Error', 'P(x)', 'Use valid JS/math polynomial like x^3 - 2*x - 5', true);
    }
}

// 22. Projectile Motion
function runProjectile() {
    const v = +document.getElementById('projV').value || 0;
    const ang = +document.getElementById('projAngle').value || 0;
    const g = +document.getElementById('projG').value || 9.81;
    const rad = ang * Math.PI / 180;
    const vx = v * Math.cos(rad), vy = v * Math.sin(rad);
    const tof = (2 * vy) / g;
    const hMax = (vy * vy) / (2 * g);
    const range = vx * tof;
    document.getElementById('projectileSteps').innerHTML =
        stepCard('Velocity Components', 'vₓ, vᵧ', `vₓ = ${vx.toFixed(2)} m/s | vᵧ = ${vy.toFixed(2)} m/s`) +
        stepCard('Time of Flight & Max Height', 'T & H_max', `T = ${tof.toFixed(3)} s | H_max = ${hMax.toFixed(3)} m`) +
        stepCard('Horizontal Range', 'R = vₓ × T', `Range = ${range.toFixed(3)} meters`);
}

// 23. Optics & Snell's Law
function runOptics() {
    const f = +document.getElementById('optF').value;
    const doDist = +document.getElementById('optDo').value;
    const n1 = +document.getElementById('optN1').value || 1;
    const th1 = (+document.getElementById('optTh1').value || 0) * Math.PI / 180;
    const di = (doDist === f) ? Infinity : 1 / ((1 / f) - (1 / doDist));
    const mag = isFinite(di) ? -di / doDist : Infinity;
    const sinTh2 = (n1 / 1.5) * Math.sin(th1);
    const snell = Math.abs(sinTh2) <= 1 ? (Math.asin(sinTh2) * 180 / Math.PI).toFixed(2) + '°' : 'Total Internal Reflection!';
    document.getElementById('opticsSteps').innerHTML =
        stepCard('Image Distance (dᵢ)', '1/f = 1/dₒ + 1/dᵢ', isFinite(di) ? `dᵢ = ${di.toFixed(3)} cm (${di > 0 ? 'Real' : 'Virtual'})` : 'Image at Infinity') +
        stepCard('Magnification (M)', 'M = -dᵢ/dₒ', isFinite(mag) ? `M = ${mag.toFixed(3)}x (${mag < 0 ? 'Inverted' : 'Upright'})` : 'Infinite') +
        stepCard("Snell's Law (to n₂=1.5)", 'n₁sinθ₁ = n₂sinθ₂', `Refracted θ₂ = ${snell}`);
}

// 24. Waves & Sound
function runWaves() {
    const f = +document.getElementById('wavF').value || 1;
    const v = +document.getElementById('wavV').value || 343;
    const vs = +document.getElementById('wavVs').value || 0;
    const lambda = v / f;
    const T = 1 / f;
    const E = 6.62607015e-34 * f;
    const dopplerApp = v > vs ? f * (v / (v - vs)) : Infinity;
    document.getElementById('wavesSteps').innerHTML =
        stepCard('Wavelength & Period', 'λ = v/f , T = 1/f', `λ = ${lambda.toFixed(4)} m | T = ${T.toExponential(3)} s`) +
        stepCard('Photon Energy', 'E = hf', `E = ${E.toExponential(4)} J`) +
        stepCard('Doppler Shift (Approaching)', "f' = f·v/(v - vₛ)", isFinite(dopplerApp) ? `f' = ${dopplerApp.toFixed(2)} Hz` : 'Sonic Boom (vₛ ≥ v)');
}

// 25. Ideal Gas & Carnot
function runThermo() {
    const n = +document.getElementById('thN').value || 0;
    const Th = +document.getElementById('thTh').value || 1;
    const V = +document.getElementById('thV').value || 1;
    const Tc = +document.getElementById('thTc').value || 0;
    const P = (n * 0.082057 * Th) / V;
    const eff = Th > 0 ? (1 - Tc / Th) * 100 : 0;
    document.getElementById('thermoSteps').innerHTML =
        stepCard('Ideal Gas Pressure', 'P = nRT / V', `P = ${P.toFixed(4)} atm (${(P * 101.325).toFixed(2)} kPa)`) +
        stepCard('Carnot Max Efficiency', 'η = 1 - T_c / T_h', `η = ${eff.toFixed(2)}%`);
}

// 26. Gravity & Orbits
function runGravity() {
    const M = parseFloat(document.getElementById('gravM').value) || 0;
    const r = parseFloat(document.getElementById('gravR').value) || 1;
    const G = 6.67430e-11;
    const vOrb = Math.sqrt((G * M) / r);
    const vEsc = Math.sqrt(2) * vOrb;
    const gLocal = (G * M) / (r * r);
    const period = (2 * Math.PI * r) / vOrb;
    document.getElementById('gravitySteps').innerHTML =
        stepCard('Orbital & Escape Velocity', 'v_orb, v_esc', `v_orb = ${(vOrb / 1000).toFixed(3)} km/s | v_esc = ${(vEsc / 1000).toFixed(3)} km/s`) +
        stepCard('Local Gravity & Period', 'g & T', `g = ${gLocal.toFixed(3)} m/s² | T = ${(period / 60).toFixed(2)} min`);
}

// 27. Special Relativity
function runRelativity() {
    const beta = Math.min(0.99999999, Math.max(0, +document.getElementById('relBeta').value || 0));
    const t0 = +document.getElementById('relTime').value || 0;
    const gamma = 1 / Math.sqrt(1 - beta * beta);
    const tDilated = gamma * t0;
    const lengthFactor = (1 / gamma) * 100;
    document.getElementById('relativitySteps').innerHTML =
        stepCard('Lorentz Factor (γ)', '1 / √(1 - β²)', `γ = ${gamma.toFixed(6)}`) +
        stepCard('Time Dilation & Contraction', 'Δt = γΔt₀', `Dilated Time: ${tDilated.toFixed(4)} yrs | Length: ${lengthFactor.toFixed(2)}% of L₀`);
}

// 28. Pendulum & SHM
function runPendulum() {
    const L = +document.getElementById('penL').value || 0;
    const m = +document.getElementById('penM').value || 0;
    const k = +document.getElementById('penK').value || 1;
    const Tp = 2 * Math.PI * Math.sqrt(L / 9.80665);
    const Ts = 2 * Math.PI * Math.sqrt(m / k);
    document.getElementById('pendulumSteps').innerHTML =
        stepCard('Simple Pendulum', 'T = 2π√(L/g)', `Period T = ${Tp.toFixed(4)} s | Freq = ${(1 / Tp).toFixed(4)} Hz`) +
        stepCard('Spring-Mass System', 'T = 2π√(m/k)', `Period T = ${Ts.toFixed(4)} s | Freq = ${(1 / Ts).toFixed(4)} Hz`);
}

// 29. Fluid Mechanics
function runFluid() {
    const rho = +document.getElementById('flRho').value || 0;
    const h = +document.getElementById('flH').value || 0;
    const v = +document.getElementById('flV').value || 0;
    const pGauge = rho * 9.80665 * h;
    const pDyn = 0.5 * rho * v * v;
    const vEfflux = Math.sqrt(2 * 9.80665 * h);
    document.getElementById('fluidSteps').innerHTML =
        stepCard('Hydrostatic Pressure', 'P = ρgh', `P_gauge = ${(pGauge / 1000).toFixed(3)} kPa (${(pGauge / 101325).toFixed(3)} atm)`) +
        stepCard('Dynamic & Torricelli', '½ρv² & √(2gh)', `Dynamic P = ${pDyn.toFixed(2)} Pa | Efflux v = ${vEfflux.toFixed(3)} m/s`);
}

// 30. Nuclear Decay
function runNuclear() {
    const N0 = +document.getElementById('nucN0').value || 0;
    const half = +document.getElementById('nucHalf').value || 1;
    const t = +document.getElementById('nucT').value || 0;
    const lambda = Math.LN2 / half;
    const Nt = N0 * Math.exp(-lambda * t);
    document.getElementById('nuclearSteps').innerHTML =
        stepCard('Decay Constant (λ)', 'ln(2) / t½', `λ = ${lambda.toFixed(6)} per unit time`) +
        stepCard('Remaining Mass N(t)', 'N₀ e^(-λt)', `N(${t}) = ${Nt.toFixed(4)} g (${((Nt / N0) * 100).toFixed(2)}% remaining)`);
}

// 31. Astrophysics
function runAstro() {
    const solarM = +document.getElementById('astMass').value || 0;
    const T = +document.getElementById('astTemp').value || 1;
    const M = solarM * 1.98847e30;
    const Rs = (2 * 6.67430e-11 * M) / Math.pow(299792458, 2);
    const lambdaMaxNm = (2.89777e-3 / T) * 1e9;
    document.getElementById('astroSteps').innerHTML =
        stepCard('Schwarzschild Radius', 'R_s = 2GM / c²', `R_s = ${(Rs / 1000).toFixed(3)} km`) +
        stepCard("Wien's Peak Wavelength", 'λ_max = b / T', `λ_max = ${lambdaMaxNm.toFixed(1)} nm`);
}

// 32. Ohm's Law
function runOhms() {
    const V = +document.getElementById('ohmV').value || 0;
    const R = +document.getElementById('ohmR').value;
    const wrap = document.getElementById('ohmsSteps');
    if (R === 0) { wrap.innerHTML = stepCard('Short Circuit', 'R = 0 Ω', 'Resistance cannot be zero.', true); return; }
    const I = V / R;
    const P = V * I;
    wrap.innerHTML =
        stepCard('Current (I)', 'I = V / R', `I = ${I.toFixed(4)} A (${(I * 1000).toFixed(2)} mA)`) +
        stepCard('Power & Hourly Energy', 'P = V × I', `P = ${P.toFixed(3)} W | Energy (1h) = ${P.toFixed(3)} Wh`);
}

// 33. Resistors
function runResistors() {
    const vals = document.getElementById('resList').value.split(',').map(x => parseFloat(x.trim())).filter(x => !isNaN(x) && x > 0);
    const wrap = document.getElementById('resistorsSteps');
    if (!vals.length) { wrap.innerHTML = stepCard('Error', 'Invalid R', 'Enter positive resistor values separated by commas.', true); return; }
    const rSeries = vals.reduce((a, b) => a + b, 0);
    const rParallel = 1 / vals.reduce((a, b) => a + (1 / b), 0);
    wrap.innerHTML =
        stepCard('Series Equivalent', 'Σ Rᵢ', `R_series = ${rSeries.toFixed(3)} Ω`) +
        stepCard('Parallel Equivalent', '(Σ 1/Rᵢ)⁻¹', `R_parallel = ${rParallel.toFixed(3)} Ω`);
}

// 34. RC / RL / LC
function runRcCircuit() {
    const R = +document.getElementById('rcR').value || 1;
    const C = (+document.getElementById('rcC').value || 1) * 1e-6;
    const L = (+document.getElementById('rcL').value || 1) * 1e-3;
    const tauRC = R * C;
    const fc = 1 / (2 * Math.PI * tauRC);
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    document.getElementById('rcCircuitSteps').innerHTML =
        stepCard('RC Time Constant & Cutoff', 'τ = RC , f_c', `τ = ${(tauRC * 1000).toFixed(4)} ms | f_c = ${fc.toFixed(2)} Hz`) +
        stepCard('LC Resonant Frequency', 'f₀ = 1/(2π√LC)', `f₀ = ${f0.toFixed(2)} Hz`);
}

// 35. Beam Load
function runBeam() {
    const L = +document.getElementById('beamL').value || 0;
    const P = +document.getElementById('beamP').value || 0;
    const R = P / 2;
    const Mmax = (P * L) / 4;
    document.getElementById('beamSteps').innerHTML =
        stepCard('Support Reactions & Shear', 'R_A = R_B = P/2', `R_A = R_B = ${R.toFixed(2)} kN | V_max = ${R.toFixed(2)} kN`) +
        stepCard('Max Bending Moment', 'M_max = PL / 4', `M_max = ${Mmax.toFixed(2)} kN·m`);
}

// 36. dB & Signal
function runDbGain() {
    const ratio = +document.getElementById('dbRatio').value;
    const freqMHz = +document.getElementById('dbFreq').value || 1;
    const dbP = ratio > 0 ? 10 * Math.log10(ratio) : NaN;
    const dbV = ratio > 0 ? 20 * Math.log10(ratio) : NaN;
    const lambda = 299792458 / (freqMHz * 1e6);
    document.getElementById('dbGainSteps').innerHTML =
        stepCard('Decibel Gain', '10log₁₀(P) / 20log₁₀(V)', isNaN(dbP) ? 'Ratio must be > 0' : `Power: ${dbP.toFixed(3)} dB | Voltage: ${dbV.toFixed(3)} dB`) +
        stepCard('RF Wavelength', 'λ = c / f', `λ = ${lambda.toFixed(4)} m (${(lambda * 100).toFixed(2)} cm)`);
}

// 37. Logic Gates
function runLogicGates() {
    const a = +document.getElementById('lgA').value;
    const b = +document.getElementById('lgB').value;
    const gate = document.getElementById('lgGate').value;
    const res = {
        AND: a & b, OR: a | b, XOR: a ^ b,
        NAND: (a & b) ? 0 : 1, NOR: (a | b) ? 0 : 1, XNOR: (a ^ b) ? 0 : 1
    };
    const wrap = document.getElementById('logicGatesSteps');
    if (gate === 'ALL') {
        wrap.innerHTML = stepCard(`Inputs A=${a}, B=${b}`, 'All 6 Gates',
            Object.keys(res).map(function(k) { return k + ': <strong>' + res[k] + '</strong>'; }).join(' | '));
    } else {
        wrap.innerHTML = stepCard(`${gate} Gate`, `A=${a}, B=${b}`, `Output = <strong>${res[gate]}</strong>`);
    }
}

// 38. Molarity
function runMolar() {
    const m = +document.getElementById('molMass').value || 0;
    const mm = +document.getElementById('molMM').value || 1;
    const V = +document.getElementById('molV').value || 1;
    const moles = m / mm;
    const molarity = moles / V;
    document.getElementById('molarSteps').innerHTML =
        stepCard('Moles (n)', 'n = m / M', `n = ${moles.toFixed(5)} mol`) +
        stepCard('Molarity (M)', 'C = n / V', `M = ${molarity.toFixed(5)} mol/L (M)`);
}

// 39. pH & pOH
function runPhCalc() {
    const mode = document.getElementById('phMode').value;
    const val = parseFloat(document.getElementById('phVal').value);
    const wrap = document.getElementById('phCalcSteps');
    let ph;
    if (mode === 'ph') ph = val;
    else if (mode === 'h') ph = val > 0 ? -Math.log10(val) : NaN;
    else ph = val > 0 ? 14 + Math.log10(val) : NaN;
    if (isNaN(ph)) { wrap.innerHTML = stepCard('Error', 'Invalid Input', 'Enter a valid positive concentration or pH.', true); return; }
    const poh = 14 - ph;
    const H = Math.pow(10, -ph), OH = Math.pow(10, -poh);
    const nature = ph < 6.99 ? 'Acidic 🧪' : (ph > 7.01 ? 'Basic / Alkaline 🧼' : 'Neutral 💧');
    wrap.innerHTML =
        stepCard('pH & pOH', nature, `pH = ${ph.toFixed(3)} | pOH = ${poh.toFixed(3)}`) +
        stepCard('Ion Concentrations', '[H⁺] & [OH⁻]', `[H⁺] = ${H.toExponential(3)} M | [OH⁻] = ${OH.toExponential(3)} M`);
}

// 40. Chemical Molar Mass Parser
const ATOMIC_MASS = {
    H:1.008, He:4.0026, Li:6.94, Be:9.0122, B:10.81, C:12.011, N:14.007, O:15.999, F:18.998, Ne:20.18,
    Na:22.99, Mg:24.305, Al:26.982, Si:28.085, P:30.974, S:32.06, Cl:35.45, Ar:39.948, K:39.098, Ca:40.078,
    Fe:55.845, Cu:63.546, Zn:65.38, Br:79.904, Ag:107.87, I:126.9, Ba:137.33, Au:196.97, Hg:200.59, Pb:207.2
};
function runChemBalance() {
    const f = document.getElementById('chemFormula').value.trim();
    const wrap = document.getElementById('chemBalanceSteps');
    try {
        let stack = [{}], i = 0;
        while (i < f.length) {
            if (f[i] === '(') { stack.push({}); i++; }
            else if (f[i] === ')') {
                i++;
                let num = '';
                while (i < f.length && /\d/.test(f[i])) num += f[i++];
                const mult = num ? parseInt(num, 10) : 1;
                const top = stack.pop();
                Object.keys(top).forEach(el => { stack[stack.length - 1][el] = (stack[stack.length - 1][el] || 0) + top[el] * mult; });
            } else if (/[A-Z]/.test(f[i])) {
                let el = f[i++];
                while (i < f.length && /[a-z]/.test(f[i])) el += f[i++];
                let num = '';
                while (i < f.length && /\d/.test(f[i])) num += f[i++];
                const cnt = num ? parseInt(num, 10) : 1;
                if (!ATOMIC_MASS[el]) throw new Error(`Unknown element: ${el}`);
                stack[stack.length - 1][el] = (stack[stack.length - 1][el] || 0) + cnt;
            } else { i++; }
        }
        const counts = stack[0];
        let total = 0;
        Object.keys(counts).forEach(el => { total += ATOMIC_MASS[el] * counts[el]; });
        if (total === 0) throw new Error('Empty formula');
        const breakdown = Object.keys(counts).map(el => {
            const m = ATOMIC_MASS[el] * counts[el];
            return `${el}×${counts[el]}: ${m.toFixed(2)} g/mol (${((m / total) * 100).toFixed(1)}%)`;
        }).join('<br>');
        wrap.innerHTML =
            stepCard('Total Molar Mass', f, `<strong>${total.toFixed(3)} g/mol</strong>`) +
            stepCard('Elemental Composition', '% by Mass', breakdown);
    } catch (e) {
        wrap.innerHTML = stepCard('Parse Error', 'Formula', e.message, true);
    }
}

// 41. Nernst Equation
function runNernst() {
    const E0 = +document.getElementById('nerE0').value || 0;
    const n = Math.max(1, +document.getElementById('nerN').value || 1);
    const Q = +document.getElementById('nerQ').value;
    const wrap = document.getElementById('nernstSteps');
    if (Q <= 0 || isNaN(Q)) { wrap.innerHTML = stepCard('Error', 'Q > 0', 'Reaction quotient Q must be > 0.', true); return; }
    const E = E0 - (0.05916 / n) * Math.log10(Q);
    const dG = -n * 96.485 * E;
    wrap.innerHTML =
        stepCard('Cell Potential (E)', 'Nernst at 298K', `E = ${E.toFixed(4)} V`) +
        stepCard('Gibbs Free Energy (ΔG)', '-nFE', `ΔG = ${dG.toFixed(2)} kJ/mol (${dG < 0 ? 'Spontaneous ✅' : 'Non-spontaneous'})`);
}

// 42. DNA & RNA Bio-Tool
function runDnaTool() {
    const seq = document.getElementById('dnaSeq').value.toUpperCase().replace(/[^ATCG]/g, '');
    const wrap = document.getElementById('dnaToolSteps');
    if (!seq) { wrap.innerHTML = stepCard('Error', 'A, T, C, G', 'Enter a valid DNA sequence.', true); return; }
    const compMap = { A: 'T', T: 'A', C: 'G', G: 'C' };
    const comp = seq.split('').map(function(b) { return compMap[b]; }).join('');
    const mrna = comp.replace(/T/g, 'U');
    const gc = (seq.split('').filter(function(b) { return b === 'G' || b === 'C'; }).length / seq.length) * 100;
    wrap.innerHTML =
        stepCard('Length & GC Content', `${seq.length} bp`, `GC% = ${gc.toFixed(2)}% | AT% = ${(100 - gc).toFixed(2)}%`) +
        stepCard('Complement & mRNA', '3′→5′ & mRNA', `Comp: ${comp}<br>mRNA: ${mrna}`);
}

// 43. Michaelis-Menten
function runEnzyme() {
    const vmax = +document.getElementById('enzVmax').value || 0;
    const km = +document.getElementById('enzKm').value || 0;
    const S = +document.getElementById('enzS').value || 0;
    const v = (km + S) > 0 ? (vmax * S) / (km + S) : 0;
    const sat = vmax > 0 ? (v / vmax) * 100 : 0;
    document.getElementById('enzymeSteps').innerHTML =
        stepCard('Reaction Velocity (v)', 'V_max[S]/(K_m+[S])', `v = ${v.toFixed(4)} (${sat.toFixed(1)}% of V_max)`) +
        stepCard('Lineweaver-Burk', '1/v & 1/[S]', `1/v = ${v ? (1 / v).toFixed(5) : '∞'} | 1/[S] = ${S ? (1 / S).toFixed(5) : '∞'}`);
}

// 44. Base Converter
function runBaseConv() {
    const from = parseInt(document.getElementById('baseFrom').value, 10);
    const raw = document.getElementById('baseVal').value.trim();
    const num = parseInt(raw, from);
    const wrap = document.getElementById('baseConvSteps');
    if (isNaN(num)) { wrap.innerHTML = stepCard('Invalid Number', `Base ${from}`, 'Enter a valid number for the selected base.', true); return; }
    wrap.innerHTML =
        stepCard('Decimal & Binary', 'DEC & BIN', `DEC: ${num}<br>BIN: ${num.toString(2)}`) +
        stepCard('Hex & Octal', 'HEX & OCT', `HEX: 0x${num.toString(16).toUpperCase()}<br>OCT: 0o${num.toString(8)}`);
}

// 45. Bitwise Lab
function runBitwise() {
    const a = parseInt(document.getElementById('bitA').value, 10) || 0;
    const b = parseInt(document.getElementById('bitB').value, 10) || 0;
    const k = Math.max(0, Math.min(16, parseInt(document.getElementById('bitShift').value, 10) || 0));
    const bin8 = function(n) { var s = (n >>> 0).toString(2); while (s.length < 8) s = '0' + s; return s; };
    document.getElementById('bitwiseSteps').innerHTML =
        stepCard('AND / OR / XOR', 'Bitwise Ops', `A & B = ${a & b} (${bin8(a & b)})<br>A | B = ${a | b} (${bin8(a | b)})<br>A ^ B = ${a ^ b} (${bin8(a ^ b)})`) +
        stepCard(`Shifts (k=${k})`, '<< and >>', `A << ${k} = ${a << k} | A >> ${k} = ${a >> k}`);
}

// 46. IPv4 Subnet
function runSubnet() {
    const ipStr = document.getElementById('subIp').value.trim();
    const cidr = Math.max(0, Math.min(32, parseInt(document.getElementById('subCidr').value, 10) || 0));
    const parts = ipStr.split('.').map(Number);
    const wrap = document.getElementById('subnetSteps');
    if (parts.length !== 4 || parts.some(p => isNaN(p) || p < 0 || p > 255)) {
        wrap.innerHTML = stepCard('Invalid IPv4', 'x.x.x.x', 'Enter a valid IPv4 address.', true); return;
    }
    const ipInt = ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
    const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
    const net = (ipInt & mask) >>> 0;
    const bcast = (net | (~mask >>> 0)) >>> 0;
    const toIp = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    const hosts = cidr >= 31 ? (cidr === 32 ? 1 : 2) : Math.pow(2, 32 - cidr) - 2;
    wrap.innerHTML =
        stepCard('Network & Broadcast', `/${cidr}`, `Network: ${toIp(net)}<br>Broadcast: ${toIp(bcast)}<br>Mask: ${toIp(mask)}`) +
        stepCard('Usable Hosts', `${hosts.toLocaleString()} hosts`, cidr >= 31 ? `${toIp(net)} – ${toIp(bcast)}` : `${toIp(net + 1)} – ${toIp(bcast - 1)}`);
}

// 47. Color Lab
function runColorLab() {
    let hex = document.getElementById('colorHex').value.trim().replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const wrap = document.getElementById('colorLabSteps');
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
        wrap.innerHTML = stepCard('Invalid HEX', '#RRGGBB', 'Enter a 6-digit HEX color.', true); return;
    }
    const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    const lum = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
    const cWhite = (1.05) / (L + 0.05), cBlack = (L + 0.05) / 0.05;
    const prev = document.getElementById('colorPreview');
    if (prev) {
        prev.style.background = '#' + hex;
        prev.style.color = cBlack > cWhite ? '#05070f' : '#ffffff';
        prev.textContent = '#' + hex.toUpperCase();
    }
    const comp = [255 - r, 255 - g, 255 - b].map(v => ('0' + v.toString(16)).slice(-2)).join('').toUpperCase();
    wrap.innerHTML =
        stepCard('RGB & Complementary', 'Color Values', `rgb(${r}, ${g}, ${b}) | Complement: #${comp}`) +
        stepCard('WCAG Contrast', 'Luminance', `vs White: ${cWhite.toFixed(2)}:1 | vs Black: ${cBlack.toFixed(2)}:1`);
}

// 48. Cipher & SHA-256 Hash
function runCryptoHash() {
    const txt = document.getElementById('crypText').value;
    const shift = ((parseInt(document.getElementById('crypShift').value, 10) || 0) % 26 + 26) % 26;
    const caesar = txt.replace(/[a-zA-Z]/g, function(ch) {
        const base = ch <= 'Z' ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + shift) % 26) + base);
    });
    const b64 = btoa(unescape(encodeURIComponent(txt)));
    const wrap = document.getElementById('cryptoHashSteps');
    const render = function(sha) {
        if (!wrap) return;
        wrap.innerHTML =
            stepCard('Caesar (+' + shift + ') & Base64', 'Encoded', 'Caesar: ' + caesar + '<br>Base64: ' + b64) +
            stepCard('SHA-256 Digest', '256-bit Hash', sha);
    };
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
        try {
            crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function(buf) {
                const sha = Array.from(new Uint8Array(buf)).map(function(b) {
                    return ('0' + b.toString(16)).slice(-2);
                }).join('');
                render(sha);
            }).catch(function() {
                render('Requires HTTPS/localhost');
            });
            return;
        } catch (e) {}
    }
    render('Requires HTTPS/localhost');
}

// 49. Compound ROI
function runCompound() {
    const P = +document.getElementById('cmpP').value || 0;
    const r = (+document.getElementById('cmpR').value || 0) / 100;
    const t = +document.getElementById('cmpT').value || 0;
    const annual = P * Math.pow(1 + r, t);
    const monthly = P * Math.pow(1 + r / 12, 12 * t);
    const cont = P * Math.exp(r * t);
    const roi = P > 0 ? ((monthly - P) / P) * 100 : 0;
    document.getElementById('compoundSteps').innerHTML =
        stepCard('Compounding Totals', `P=$${P}, r=${(r * 100).toFixed(1)}%, t=${t}y`, `Annual: $${annual.toFixed(2)}<br>Monthly: $${monthly.toFixed(2)}<br>Continuous: $${cont.toFixed(2)}`) +
        stepCard('Monthly Profit & ROI', 'Return', `Profit: $${(monthly - P).toFixed(2)} | ROI: ${roi.toFixed(2)}%`);
}

// 50. Loan EMI
function runLoan() {
    const P = +document.getElementById('loanP').value || 0;
    const r = ((+document.getElementById('loanR').value || 0) / 100) / 12;
    const n = (+document.getElementById('loanY').value || 1) * 12;
    const emi = r === 0 ? P / n : P * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const total = emi * n;
    document.getElementById('loanSteps').innerHTML =
        stepCard('Monthly Payment (EMI)', `${n} months`, `$${emi.toFixed(2)} / month`) +
        stepCard('Total Payoff & Interest', 'Amortized', `Total Paid: $${total.toFixed(2)} | Total Interest: $${(total - P).toFixed(2)}`);
}

// 51. Multi-Category Unit Pro
function runUnitPro() {
    const cat = document.getElementById('uProCat').value;
    const v = +document.getElementById('uProVal').value || 0;
    let html = '';
    if (cat === 'temp') {
        html = stepCard('Temperature', `${v} °C`, `${(v * 9 / 5 + 32).toFixed(2)} °F | ${(v + 273.15).toFixed(2)} K`);
    } else if (cat === 'mass') {
        html = stepCard('Mass', `${v} kg`, `${(v * 2.20462).toFixed(4)} lb | ${(v * 35.274).toFixed(2)} oz | ${(v * 1000).toFixed(1)} g`);
    } else if (cat === 'speed') {
        html = stepCard('Speed', `${v} km/h`, `${(v / 3.6).toFixed(3)} m/s | ${(v * 0.621371).toFixed(3)} mph | Mach ${(v / 1234.8).toFixed(4)}`);
    } else if (cat === 'energy') {
        html = stepCard('Energy', `${v} J`, `${(v / 1000).toFixed(5)} kJ | ${(v / 4.184).toFixed(3)} cal | ${(v / 3600).toExponential(3)} Wh | ${(v / 1.60218e-19).toExponential(3)} eV`);
    } else if (cat === 'data') {
        html = stepCard('Digital Data', `${v} GB`, `${(v * 1000).toFixed(1)} MB | ${(v * 0.931323).toFixed(4)} GiB | ${(v * 8e9).toExponential(3)} bits`);
    }
    document.getElementById('unitProSteps').innerHTML = html;
}

// Safe Initialization on DOMContentLoaded (Never blocked by external CDNs)
function initEngine() {
    bgCanvas = document.getElementById('bg-canvas');
    bgCtx = bgCanvas && bgCanvas.getContext ? bgCanvas.getContext('2d') : null;
    try { resizeBg(); } catch (e) {}
    try {
        const savedTheme = localStorage.getItem('apexThemeClass');
        if (savedTheme) document.body.classList.add(savedTheme);
        if (localStorage.getItem('apexLightMode') === '1') {
            document.body.classList.add('light-mode');
            var _bl2 = document.getElementById('btnLightMode'); if (_bl2) _bl2.classList.add('active');
            var _tl2 = document.getElementById('topLightBtn'); if (_tl2) _tl2.classList.add('active');
        }
        if (localStorage.getItem('apexLiteMode') === '1') {
            document.body.classList.add('lite-mode');
            var _bp2 = document.getElementById('btnLiteMode'); if (_bp2) _bp2.classList.add('active');
            var _tp2 = document.getElementById('topLiteBtn'); if (_tp2) _tp2.classList.add('active');
        }
        if (localStorage.getItem('apexSfxMode') === '1') {
            sfxEnabled = true;
            var _bs2 = document.getElementById('btnSfxMode'); if (_bs2) _bs2.classList.add('active');
        }
        const savedNotes = localStorage.getItem('ahmedStudioNotes');
        if (savedNotes) {
            const notesBox = document.getElementById('userNotes');
            if (notesBox) notesBox.value = savedNotes;
        }
    } catch (e) {}

    if (!document.body.classList.contains('lite-mode')) {
        try { animBg(); } catch (e) {}
    }

    const initFns = [
        renderDrawerList, runAlgebra, runCalculus, runPhysics, runConverter,
        runStatistics, runGeometry, drawGraph, runLinearSys, runCubic,
        runComplex, runVectors, runPrime, runGcdLcm, runCombinatorics,
        runSequences, runLogarithm, runPolyEval, runProjectile, runOptics,
        runWaves, runThermo, runGravity, runRelativity, runPendulum,
        runFluid, runNuclear, runAstro, runOhms, runResistors,
        runRcCircuit, runBeam, runDbGain, runLogicGates, runMolar,
        runPhCalc, runChemBalance, runNernst, runDnaTool, runEnzyme,
        runBaseConv, runBitwise, runSubnet, runColorLab, runCryptoHash,
        runCompound, runLoan, runUnitPro
    ];
    initFns.forEach(fn => { try { fn(); } catch (e) {} });

    document.addEventListener('keydown', function(ev) {
        if (ev.key === 'Escape') toggleDrawer(false);
        if (ev.key === 'Enter' && ev.target && ev.target.classList && ev.target.classList.contains('input-box') && ev.target.tagName !== 'TEXTAREA') {
            var panel = document.getElementById(currentActiveTool + 'Panel');
            var btn = panel ? panel.querySelector('.btn-action') : null;
            if (btn) btn.click();
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEngine);
} else {
    initEngine();
}