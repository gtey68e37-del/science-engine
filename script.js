/* =========================================================================
   Apex Science Engine v110 — Comprehensive Audited Engine (110 Tools)
   Zero-Error Focus: Strict validation, safe math parser, offline SHA-256,
   XSS-safe rendering, balanced-paren chemistry parser, full edge-case guards.
   ========================================================================= */

// Global Error Safety Net
window.onerror = function (msg, src, line) {
    try {
        var b = document.getElementById('activeToolBadge');
        if (b) b.textContent = 'ERR L' + line + ': ' + String(msg).slice(0, 40);
    } catch (e) {}
    return false;
};

// -------------------- Core Utilities --------------------
function getEl(id) {
    return document.getElementById(id);
}

function valStr(id, fallback) {
    var el = getEl(id);
    if (!el || el.value === undefined || el.value === null) return fallback || '';
    return String(el.value);
}

function valNum(id, fallback) {
    var raw = valStr(id, '').trim();
    if (raw === '') return fallback !== undefined ? fallback : NaN;
    var n = Number(raw);
    return isFinite(n) ? n : (fallback !== undefined ? fallback : NaN);
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function setHtml(id, html) {
    var el = getEl(id);
    if (el) el.innerHTML = html;
}

function fmtNum(n, digits) {
    if (typeof n !== 'number' || !isFinite(n)) return 'Undefined';
    var d = digits !== undefined ? digits : 4;
    if (Math.abs(n) < 1e-12) return (0).toFixed(d);
    if (Math.abs(n) >= 1e9 || (Math.abs(n) > 0 && Math.abs(n) < 1e-5)) {
        return n.toExponential(4);
    }
    return Number(n.toFixed(d)).toString();
}

function stepCard(title, formula, body, isError) {
    var borderStyle = isError ? ' style="border-left-color:#f50f0f;"' : '';
    var headerStyle = isError ? ' style="color:#f50f0f;"' : '';
    return '<div class="step-item"' + borderStyle + '>' +
        '<div class="step-header"' + headerStyle + '><span>' + title + '</span><span>' + formula + '</span></div>' +
        '<div class="step-code">' + body + '</div></div>';
}

// Safe Math Expression Compiler & Evaluator (cached compile, scientific notation & unary-minus safe)
function compileMathFn(expr, withX) {
    if (typeof expr !== 'string') throw new Error('Invalid expression');
    var s = expr.trim();
    if (!s) throw new Error('Empty expression');
    if (/[;{}[\]=<>\\`'"$|&~]|__|constructor|prototype|window|document|eval|Function|fetch/i.test(s)) {
        throw new Error('Unsupported syntax');
    }

    // Replace math symbols
    s = s.replace(/×/g, '*')
         .replace(/÷/g, '/')
         .replace(/−/g, '-')
         .replace(/π/g, 'PI')
         .replace(/√\(/g, 'sqrt(')
         .replace(/∛\(/g, 'cbrt(');

    // Protect scientific notation (e.g. 1e-5, 2.5E+3) before implicit multiply & e->Math.E
    var sciLiterals = [];
    s = s.replace(/\b\d+(?:\.\d+)?[eE][+-]?\d+\b/g, function (m) {
        var idx = sciLiterals.length;
        sciLiterals.push(m);
        return '__SCI' + idx + '__';
    });

    // Handle percentages like 50% -> (50/100)
    s = s.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');

    // Implicit multiplication: 2x -> 2*x, 2( -> 2*(, )x -> )*x, )( -> )*(, x( -> x*(
    s = s.replace(/(\d)\s*([a-zA-Z(])/g, '$1*$2')
         .replace(/\)\s*(\d|[a-zA-Z(])/g, ')*$1')
         .replace(/\b(x)\s*\(/g, '$1*(');

    // Protect known function/constant tokens
    var tokens = {
        '__ASINH__': 'Math.asinh', '__ACOSH__': 'Math.acosh', '__ATANH__': 'Math.atanh',
        '__ASIN__': 'Math.asin', '__ACOS__': 'Math.acos', '__ATAN__': 'Math.atan',
        '__SINH__': 'Math.sinh', '__COSH__': 'Math.cosh', '__TANH__': 'Math.tanh',
        '__SIN__': 'Math.sin', '__COS__': 'Math.cos', '__TAN__': 'Math.tan',
        '__SQRT__': 'Math.sqrt', '__CBRT__': 'Math.cbrt', '__ABS__': 'Math.abs',
        '__EXP__': 'Math.exp', '__LOG10__': 'Math.log10', '__LOG2__': 'Math.log2',
        '__LOG__': 'Math.log10', '__LN__': 'Math.log',
        '__FLOOR__': 'Math.floor', '__CEIL__': 'Math.ceil', '__ROUND__': 'Math.round',
        '__POW__': 'Math.pow', '__MIN__': 'Math.min', '__MAX__': 'Math.max',
        '__PI__': 'Math.PI', '__E__': 'Math.E'
    };

    s = s.replace(/\b(asinh|acosh|atanh|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|sqrt|cbrt|abs|exp|log10|log2|log|ln|floor|ceil|round|pow|min|max|pi|PI)\b/gi, function (m) {
        var key = '__' + m.toUpperCase() + '__';
        return tokens[key] ? key : m;
    });
    s = s.replace(/\be\b/g, '__E__');

    // Fix unary minus before exponentiation (e.g. -x^2 -> -(x^2), -2^3 -> -(2^3))
    // Use ** operator and wrap unary minus base cleanly so JS never throws SyntaxError
    s = s.replace(/\^/g, '**');
    s = s.replace(/(^|[+(,*/\s])-(\s*(?:[a-zA-Z0-9_.]+|\([^()]+\))\s*\*\*\s*(?:[+-]?[a-zA-Z0-9_.]+|\([^()]+\)))/g, '$1-($2)');

    // Restore Math.* tokens & scientific literals
    Object.keys(tokens).forEach(function (k) {
        s = s.split(k).join(tokens[k]);
    });
    for (var si = 0; si < sciLiterals.length; si++) {
        s = s.split('__SCI' + si + '__').join('(' + sciLiterals[si] + ')');
    }

    // Verify balanced parentheses
    var depth = 0;
    for (var i = 0; i < s.length; i++) {
        if (s[i] === '(') depth++;
        else if (s[i] === ')') depth--;
        if (depth < 0) throw new Error('Unbalanced parentheses');
    }
    if (depth !== 0) throw new Error('Unbalanced parentheses');

    // Final strict whitelist check
    var stripped = s.replace(/Math\.[a-zA-Z0-9]+/g, '');
    if (withX) stripped = stripped.replace(/\bx\b/g, '');
    if (/[^0-9+\-*/().,\seE]/.test(stripped)) {
        throw new Error('Unknown identifier in expression');
    }

    return withX
        ? new Function('x', '"use strict"; return (' + s + ');')
        : new Function('"use strict"; return (' + s + ');');
}

function safeEvalMath(expr, xVal) {
    var fn = compileMathFn(expr, xVal !== undefined);
    return xVal !== undefined ? fn(Number(xVal)) : fn();
}

// Helper for pure numeric CSV parsing
function parseNumberList(raw) {
    if (!raw || !raw.trim()) return [];
    return raw.split(',')
        .map(function (t) { return t.trim(); })
        .filter(function (t) { return t.length > 0; })
        .map(Number)
        .filter(function (n) { return isFinite(n); });
}

// Helper for GCD
function gcdInt(a, b) {
    a = Math.abs(Math.floor(a));
    b = Math.abs(Math.floor(b));
    while (b !== 0) {
        var t = b;
        b = a % b;
        a = t;
    }
    return a;
}

// Pure-JS Offline SHA-256 (precomputed constants for fast offline hashing)
var _sha256InitH = null, _sha256K = null;
function _initSha256Constants() {
    if (_sha256InitH && _sha256K) return;
    var mathPow = Math.pow, maxWord = mathPow(2, 32);
    var hash = [], k = [], primeCounter = 0, isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
        if (!isComposite[candidate]) {
            for (var i = 0; i < 313; i += candidate) isComposite[i] = candidate;
            hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
            k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
        }
    }
    _sha256InitH = hash;
    _sha256K = k;
}
function sha256Pure(ascii) {
    _initSha256Constants();
    function rightRotate(value, amount) {
        return (value >>> amount) | (value << (32 - amount));
    }
    var maxWord = Math.pow(2, 32);
    var lengthProperty = 'length';
    var i, j, result = '', words = [];
    var utf8 = unescape(encodeURIComponent(ascii));
    var asciiBitLength = utf8[lengthProperty] * 8;
    var hash = _sha256InitH.slice(0);
    var k = _sha256K;
    utf8 += '\x80';
    while (utf8[lengthProperty] % 64 - 56) utf8 += '\x00';
    for (i = 0; i < utf8[lengthProperty]; i++) {
        j = utf8.charCodeAt(i);
        if (j >> 8) return '';
        words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
    words[words[lengthProperty]] = (asciiBitLength);
    for (j = 0; j < words[lengthProperty];) {
        var w = words.slice(j, j += 16);
        var oldHash = hash.slice(0);
        hash = hash.slice(0, 8);
        for (i = 0; i < 64; i++) {
            var w15 = w[i - 15], w2 = w[i - 2];
            var a = hash[0], e = hash[4];
            var temp1 = hash[7]
                + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
                + ((e & hash[5]) ^ ((~e) & hash[6]))
                + k[i]
                + (w[i] = (i < 16) ? w[i] : (
                    w[i - 16]
                    + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
                    + w[i - 7]
                    + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
                ) | 0);
            var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
                + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
            hash = [(temp1 + temp2) | 0].concat(hash);
            hash[4] = (hash[4] + temp1) | 0;
        }
        for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
        for (j = 3; j + 1; j--) {
            var b = (hash[i] >> (j * 8)) & 255;
            result += ((b < 16) ? '0' : '') + b.toString(16);
        }
    }
    return result;
}

// Normal CDF (Abramowitz & Stegun approximation)
function normalCdf(z) {
    var sign = z < 0 ? -1 : 1;
    var x = Math.abs(z) / Math.sqrt(2);
    var t = 1 / (1 + 0.3275911 * x);
    var a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741, a4 = -1.453152027, a5 = 1.061405429;
    var erf = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
    return 0.5 * (1 + sign * erf);
}

// -------------------- Background Particles --------------------
var bgCanvas = null;
var bgCtx = null;
var particles = [];
var animFrameId = null;
var cachedPrimaryColor = '#00f0ff';
function refreshPrimaryColor() { try { cachedPrimaryColor = getComputedStyle(document.body).getPropertyValue('--primary').trim() || '#00f0ff'; } catch (e) {} return cachedPrimaryColor; }

function resizeBg() {
    if (!bgCanvas) return;
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeBg);

(function seedParticles() {
    var w = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : 800;
    var h = (typeof window !== 'undefined' && window.innerHeight) ? window.innerHeight : 600;
    for (var i = 0; i < 42; i++) {
        particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.7,
            vy: (Math.random() - 0.5) * 0.7,
            r: Math.random() * 2 + 1
        });
    }
})();

function animBg() {
    if (!document.body || document.body.classList.contains('lite-mode')) {
        animFrameId = null;
        return;
    }
    if (!bgCtx || !bgCanvas) return;
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    bgCtx.fillStyle = cachedPrimaryColor || '#00f0ff';
    bgCtx.strokeStyle = 'rgba(0, 240, 255, 0.08)';

    for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > bgCanvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > bgCanvas.height) p.vy *= -1;
        bgCtx.beginPath();
        bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        bgCtx.fill();
        for (var j = i + 1; j < particles.length; j++) {
            var p2 = particles[j];
            var dist = Math.hypot(p.x - p2.x, p.y - p2.y);
            if (dist < 105) {
                bgCtx.beginPath();
                bgCtx.moveTo(p.x, p.y);
                bgCtx.lineTo(p2.x, p2.y);
                bgCtx.stroke();
            }
        }
    }
    if (typeof requestAnimationFrame === 'function') {
        animFrameId = requestAnimationFrame(animBg);
    }
}

// -------------------- 110 Tool Catalog --------------------
var TOOL_CATALOG = [
    // Core Classics (11)
    { id: 'algebra', name: 'Algebra', cat: 'Core Classics' },
    { id: 'calculus', name: 'Calculus', cat: 'Core Classics' },
    { id: 'physics', name: 'Physics', cat: 'Core Classics' },
    { id: 'graph', name: 'Graph 2D', cat: 'Core Classics' },
    { id: 'matrix', name: 'Matrix 2x2', cat: 'Core Classics' },
    { id: 'converter', name: 'Converter', cat: 'Core Classics' },
    { id: 'stats', name: 'Statistics', cat: 'Core Classics' },
    { id: 'notes', name: 'Smart Notes', cat: 'Core Classics' },
    { id: 'motion', name: 'Motion', cat: 'Core Classics' },
    { id: 'calculator', name: 'Calculator 🧮', cat: 'Core Classics' },
    { id: 'geometry', name: 'Geometry 📐', cat: 'Core Classics' },

    // Math & Number Theory (22)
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
    { id: 'matrix3', name: 'Matrix 3x3', cat: 'Math & Number Theory' },
    { id: 'linear3', name: 'Linear 3x3', cat: 'Math & Number Theory' },
    { id: 'fraction', name: 'Fractions', cat: 'Math & Number Theory' },
    { id: 'percentage', name: 'Percentage', cat: 'Math & Number Theory' },
    { id: 'ratio', name: 'Ratio Solver', cat: 'Math & Number Theory' },
    { id: 'fibonacci', name: 'Fibonacci', cat: 'Math & Number Theory' },
    { id: 'modArith', name: 'Modulo Lab', cat: 'Math & Number Theory' },
    { id: 'numIntegral', name: 'Num Integral', cat: 'Math & Number Theory' },
    { id: 'taylor', name: 'Taylor Series', cat: 'Math & Number Theory' },
    { id: 'coord2d', name: '2D Line', cat: 'Math & Number Theory' },
    { id: 'circleEq', name: 'Circle Eq', cat: 'Math & Number Theory' },
    { id: 'romanNum', name: 'Roman Num', cat: 'Math & Number Theory' },

    // Physics & Astronomy (20)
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
    { id: 'coulomb', name: 'Coulomb Law', cat: 'Physics & Astronomy' },
    { id: 'capacitor', name: 'Capacitor', cat: 'Physics & Astronomy' },
    { id: 'magnetic', name: 'Lorentz Mag', cat: 'Physics & Astronomy' },
    { id: 'workPower', name: 'Work & Power', cat: 'Physics & Astronomy' },
    { id: 'collision', name: '1D Collision', cat: 'Physics & Astronomy' },
    { id: 'torque', name: 'Torque & Rot', cat: 'Physics & Astronomy' },
    { id: 'buoyancy', name: 'Buoyancy', cat: 'Physics & Astronomy' },
    { id: 'blackbody', name: 'Blackbody', cat: 'Physics & Astronomy' },
    { id: 'kepler', name: 'Kepler 3rd', cat: 'Physics & Astronomy' },
    { id: 'deBroglie', name: 'de Broglie', cat: 'Physics & Astronomy' },

    // Engineering & Electronics (16)
    { id: 'ohms', name: "Ohm's Law", cat: 'Engineering & Electronics' },
    { id: 'resistors', name: 'Resistors', cat: 'Engineering & Electronics' },
    { id: 'rcCircuit', name: 'RC / RL / LC', cat: 'Engineering & Electronics' },
    { id: 'beam', name: 'Beam Load', cat: 'Engineering & Electronics' },
    { id: 'dbGain', name: 'dB & Signal', cat: 'Engineering & Electronics' },
    { id: 'logicGates', name: 'Logic Gates', cat: 'Engineering & Electronics' },
    { id: 'voltDivider', name: 'Volt Divider', cat: 'Engineering & Electronics' },
    { id: 'ledResistor', name: 'LED Resistor', cat: 'Engineering & Electronics' },
    { id: 'acImpedance', name: 'AC RLC Z', cat: 'Engineering & Electronics' },
    { id: 'transformer', name: 'Transformer', cat: 'Engineering & Electronics' },
    { id: 'opAmp', name: 'Op-Amp Gain', cat: 'Engineering & Electronics' },
    { id: 'batteryLife', name: 'Battery Life', cat: 'Engineering & Electronics' },
    { id: 'awgWire', name: 'Wire Resist', cat: 'Engineering & Electronics' },
    { id: 'stressStrain', name: 'Stress/Strain', cat: 'Engineering & Electronics' },
    { id: 'reynolds', name: 'Reynolds #', cat: 'Engineering & Electronics' },
    { id: 'heatTransfer', name: 'Heat Flux', cat: 'Engineering & Electronics' },

    // Chemistry & Biology (14)
    { id: 'molar', name: 'Molarity', cat: 'Chemistry & Biology' },
    { id: 'phCalc', name: 'pH & pOH', cat: 'Chemistry & Biology' },
    { id: 'chemBalance', name: 'Molar Mass', cat: 'Chemistry & Biology' },
    { id: 'nernst', name: 'Electrochem', cat: 'Chemistry & Biology' },
    { id: 'dnaTool', name: 'DNA & RNA', cat: 'Chemistry & Biology' },
    { id: 'enzyme', name: 'Enzymes', cat: 'Chemistry & Biology' },
    { id: 'dilution', name: 'Dilution', cat: 'Chemistry & Biology' },
    { id: 'gasStoich', name: 'STP Gas', cat: 'Chemistry & Biology' },
    { id: 'arrhenius', name: 'Arrhenius', cat: 'Chemistry & Biology' },
    { id: 'bufferPh', name: 'Buffer pH', cat: 'Chemistry & Biology' },
    { id: 'halfLifeBio', name: 'Bio Half-Life', cat: 'Chemistry & Biology' },
    { id: 'punnett', name: 'Punnett Sq', cat: 'Chemistry & Biology' },
    { id: 'bmiBmr', name: 'BMI & BMR', cat: 'Chemistry & Biology' },
    { id: 'osmotic', name: 'Osmotic P', cat: 'Chemistry & Biology' },

    // Computer Science (15)
    { id: 'baseConv', name: 'Base Conv', cat: 'Computer Science' },
    { id: 'bitwise', name: 'Bitwise Lab', cat: 'Computer Science' },
    { id: 'subnet', name: 'IPv4 Subnet', cat: 'Computer Science' },
    { id: 'colorLab', name: 'Color Lab', cat: 'Computer Science' },
    { id: 'cryptoHash', name: 'Cipher & Hash', cat: 'Computer Science' },
    { id: 'regexTest', name: 'Regex Tester', cat: 'Computer Science' },
    { id: 'jsonFmt', name: 'JSON Tool', cat: 'Computer Science' },
    { id: 'urlCodec', name: 'URL Codec', cat: 'Computer Science' },
    { id: 'jwtDecode', name: 'JWT Decoder', cat: 'Computer Science' },
    { id: 'chmodCalc', name: 'Chmod Calc', cat: 'Computer Science' },
    { id: 'timestamp', name: 'Unix Time', cat: 'Computer Science' },
    { id: 'passwordGen', name: 'Pass Gen', cat: 'Computer Science' },
    { id: 'bandwidth', name: 'Bandwidth', cat: 'Computer Science' },
    { id: 'textStats', name: 'Text Stats', cat: 'Computer Science' },
    { id: 'morseCode', name: 'Morse Code', cat: 'Computer Science' },

    // Statistics, Finance & Utils (12)
    { id: 'compound', name: 'Compound ROI', cat: 'Statistics, Finance & Utils' },
    { id: 'loan', name: 'Loan EMI', cat: 'Statistics, Finance & Utils' },
    { id: 'unitPro', name: 'Unit Pro', cat: 'Statistics, Finance & Utils' },
    { id: 'zScore', name: 'Z-Score', cat: 'Statistics, Finance & Utils' },
    { id: 'linearReg', name: 'Linear Reg', cat: 'Statistics, Finance & Utils' },
    { id: 'correlation', name: 'Pearson r', cat: 'Statistics, Finance & Utils' },
    { id: 'npvIrr', name: 'NPV Calc', cat: 'Statistics, Finance & Utils' },
    { id: 'breakEven', name: 'Break-Even', cat: 'Statistics, Finance & Utils' },
    { id: 'discountTax', name: 'Discount/VAT', cat: 'Statistics, Finance & Utils' },
    { id: 'dateDiff', name: 'Date Diff', cat: 'Statistics, Finance & Utils' },
    { id: 'tipSplit', name: 'Bill Split', cat: 'Statistics, Finance & Utils' },
    { id: 'angleUnit', name: 'Angle/Press', cat: 'Statistics, Finance & Utils' }
];

var currentActiveTool = 'algebra';
var currentCategoryFilter = 'ALL';
var THEME_CLASSES = ['theme-purple', 'theme-orange', 'theme-green', 'theme-gold', 'theme-red', 'theme-yellow'];
var sfxEnabled = false;
var audioCtx = null;

// -------------------- UI / Drawer / Theme Controls --------------------
function playUiClick(freq) {
    if (!sfxEnabled) return;
    try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq || 520, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.07);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.07);
    } catch (e) {}
}

function showToast(msg) {
    var el = getEl('toastMsg');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () { el.classList.remove('show'); }, 2200);
}

function toggleDrawer(forceState) {
    var drawer = getEl('sideDrawer');
    var overlay = getEl('drawerOverlay');
    if (!drawer || !overlay) return;
    var isOpen = typeof forceState === 'boolean' ? forceState : !drawer.classList.contains('open');
    drawer.classList.toggle('open', isOpen);
    overlay.classList.toggle('open', isOpen);
    if (isOpen) {
        var search = getEl('drawerSearch');
        if (search) setTimeout(function () { search.focus(); }, 120);
    }
}

function renderDrawerList(filter) {
    var list = getEl('drawerList');
    if (!list) return;
    var q = (filter || '').trim().toLowerCase();
    var groups = {};
    TOOL_CATALOG.forEach(function (t) {
        if (q && t.name.toLowerCase().indexOf(q) === -1 && t.cat.toLowerCase().indexOf(q) === -1 && t.id.toLowerCase().indexOf(q) === -1) return;
        if (!groups[t.cat]) groups[t.cat] = [];
        groups[t.cat].push(t);
    });
    var html = '';
    Object.keys(groups).forEach(function (cat) {
        html += '<div><div class="drawer-cat-title">' + escapeHtml(cat) + ' (' + groups[cat].length + ')</div><div class="drawer-cat-items">';
        groups[cat].forEach(function (t) {
            var activeCls = t.id === currentActiveTool ? ' active' : '';
            html += '<button type="button" class="drawer-item' + activeCls + '" onclick="selectFromDrawer(\'' + t.id + '\')">' +
                '<span>' + escapeHtml(t.name) + '</span><span style="opacity:0.6;font-size:10px;">→</span></button>';
        });
        html += '</div></div>';
    });
    if (!html) {
        html = '<div style="color:var(--text-sub);font-size:12px;text-align:center;padding:20px;">No tools match "' + escapeHtml(filter || '') + '"</div>';
    }
    list.innerHTML = html;
}

function filterDrawerTools(val) {
    renderDrawerList(val);
}

function selectFromDrawer(id) {
    var nav = getEl('navGrid');
    var btn = null;
    if (nav) {
        var btns = nav.querySelectorAll('.tab-btn');
        for (var i = 0; i < btns.length; i++) {
            var oc = btns[i].getAttribute('onclick') || '';
            if (oc.indexOf("'" + id + "'") !== -1) { btn = btns[i]; break; }
        }
    }
    openTab(id, btn);
    toggleDrawer(false);
    var panel = getEl(id + 'Panel');
    if (panel && typeof panel.scrollIntoView === 'function') {
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function setTheme(cls) {
    playUiClick(640);
    THEME_CLASSES.forEach(function (c) { document.body.classList.remove(c); });
    if (cls) document.body.classList.add(cls);
    try { localStorage.setItem('apexThemeClass', cls || ''); } catch (e) {}
    var currentPrimary = refreshPrimaryColor();
    try { localStorage.setItem('apexNeonColor', currentPrimary); } catch (e) {}
    document.querySelectorAll('.more-info-link').forEach(function (link) {
        if (!link.classList.contains('ok')) {
            link.style.color = currentPrimary;
            link.style.borderBottomColor = currentPrimary;
        }
    });
    setTimeout(drawGraph, 40);
}

function toggleLightMode() {
    playUiClick(580);
    var active = document.body.classList.toggle('light-mode');
    var bl = getEl('btnLightMode'); if (bl) bl.classList.toggle('active', active);
    var tl = getEl('topLightBtn'); if (tl) tl.classList.toggle('active', active);
    try { localStorage.setItem('apexLightMode', active ? '1' : '0'); } catch (e) {}
    refreshPrimaryColor();
    showToast(active ? '☀️ تم تفعيل الوضع الأبيض' : '🌙 تم تفعيل الوضع الداكن');
    setTimeout(drawGraph, 40);
}

function toggleLiteMode() {
    playUiClick(480);
    var active = document.body.classList.toggle('lite-mode');
    var bp = getEl('btnLiteMode'); if (bp) bp.classList.toggle('active', active);
    var tp = getEl('topLiteBtn'); if (tp) tp.classList.toggle('active', active);
    try { localStorage.setItem('apexLiteMode', active ? '1' : '0'); } catch (e) {}
    if (!active && !animFrameId) animBg();
    showToast(active ? '⚡ تم تفعيل الوضع المخفف السريع' : '✨ تم تفعيل الوضع الكامل');
}

function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    var bs = getEl('btnSfxMode'); if (bs) bs.classList.toggle('active', sfxEnabled);
    try { localStorage.setItem('apexSfxMode', sfxEnabled ? '1' : '0'); } catch (e) {}
    if (sfxEnabled) playUiClick(740);
    showToast(sfxEnabled ? '🔊 تم تشغيل صوت الأزرار' : '🔇 تم كتم صوت الأزرار');
}

function filterByCategory(cat, chipBtn) {
    currentCategoryFilter = cat || 'ALL';
    document.querySelectorAll('.cat-chip').forEach(function (c) { c.classList.remove('active'); });
    if (chipBtn) chipBtn.classList.add('active');
    var qs = getEl('quickToolSearch');
    filterGridTools(qs ? qs.value : '');
}

function filterGridTools(val) {
    var q = (val || '').trim().toLowerCase();
    var btns = document.querySelectorAll('#navGrid .tab-btn');
    var visibleCount = 0;
    btns.forEach(function (btn) {
        var txt = (btn.textContent || '').toLowerCase();
        var oc = (btn.getAttribute('onclick') || '').toLowerCase();
        var cat = btn.getAttribute('data-cat') || '';
        var catMatch = currentCategoryFilter === 'ALL' || cat === currentCategoryFilter;
        var textMatch = !q || txt.indexOf(q) !== -1 || oc.indexOf(q) !== -1 || cat.toLowerCase().indexOf(q) !== -1;
        var match = catMatch && textMatch;
        btn.classList.toggle('hidden', !match);
        if (match) visibleCount++;
    });
    var hint = getEl('gridCountHint');
    if (hint) hint.textContent = visibleCount + ' أداة ↓';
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
    var activePanel = getEl(currentActiveTool + 'Panel');
    if (!activePanel) return;
    var steps = activePanel.querySelector('.steps-wrapper');
    var text = steps ? (steps.innerText || steps.textContent || '').trim() : '';
    if (!text) { showToast('لا توجد نتيجة لنسخها بعد'); return; }
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
            showToast('📋 تم نسخ النتيجة بنجاح!');
        }).catch(function () {
            fallbackCopyText(text);
        });
    } else {
        fallbackCopyText(text);
    }
}

function openRandomTool() {
    playUiClick(680);
    var pick = TOOL_CATALOG[Math.floor(Math.random() * TOOL_CATALOG.length)];
    if (pick) {
        selectFromDrawer(pick.id);
        showToast('🎲 ' + pick.name);
    }
}

function clearSavedEngineData() {
    try {
        localStorage.removeItem('ahmedStudioNotes');
        localStorage.removeItem('apexThemeClass');
        localStorage.removeItem('apexLightMode');
        localStorage.removeItem('apexLiteMode');
        localStorage.removeItem('apexSfxMode');
        localStorage.removeItem('apexNeonColor');
    } catch (e) {}
    var notesBox = getEl('userNotes');
    if (notesBox) notesBox.value = '';
    showToast('🗑️ تم مسح البيانات المحفوظة');
}

function openTab(name, btn) {
    playUiClick(520);
    currentActiveTool = name;
    document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
    if (btn) {
        btn.classList.add('active');
    } else {
        var btns = document.querySelectorAll('#navGrid .tab-btn');
        for (var i = 0; i < btns.length; i++) {
            if ((btns[i].getAttribute('onclick') || '').indexOf("'" + name + "'") !== -1) {
                btns[i].classList.add('active');
                break;
            }
        }
    }
    TOOL_CATALOG.forEach(function (t) {
        var panel = getEl(t.id + 'Panel');
        if (panel) panel.classList.add('hidden');
    });
    var targetPanel = getEl(name + 'Panel');
    if (targetPanel) targetPanel.classList.remove('hidden');

    var toolInfo = null;
    for (var j = 0; j < TOOL_CATALOG.length; j++) {
        if (TOOL_CATALOG[j].id === name) { toolInfo = TOOL_CATALOG[j]; break; }
    }
    var badge = getEl('activeToolBadge');
    if (badge && toolInfo) {
        badge.textContent = TOOL_CATALOG.length + ' TOOLS • ' + toolInfo.name.replace(/[^\w\s&/+.-]/g, '').trim().toUpperCase();
    }
    var ds = getEl('drawerSearch');
    renderDrawerList(ds ? ds.value : '');
    if (name === 'graph') setTimeout(drawGraph, 40);
}

// =========================================================================
// CATEGORY 1: CORE CLASSICS (1..11)
// =========================================================================

// 1. Algebra Solver
function runAlgebra() {
    var a = valNum('algA', 0), b = valNum('algB', 0), c = valNum('algC', 0);
    if (a === 0) {
        if (b === 0) {
            setHtml('algSteps', stepCard('Degenerate Equation', '0 = 0', c === 0 ? 'Infinite Solutions (0 = 0)' : 'No Solution (' + c + ' ≠ 0)', c !== 0));
        } else {
            var xL = -c / b;
            setHtml('algSteps', stepCard('Linear Equation (a = 0)', 'bx + c = 0', 'x = -c / b = ' + fmtNum(xL, 5)));
        }
        return;
    }
    var disc = b * b - 4 * a * c;
    var h = -b / (2 * a);
    var k = a * h * h + b * h + c;
    var html = stepCard('Step 1: Discriminant & Vertex', 'Δ = b² - 4ac', 'Δ = ' + fmtNum(disc, 4) + ' | Vertex: (' + fmtNum(h, 3) + ', ' + fmtNum(k, 3) + ')');
    html += stepCard("Vieta's Formulas", 'r₁+r₂ , r₁·r₂', 'Sum = ' + fmtNum(-b / a, 4) + ' | Product = ' + fmtNum(c / a, 4));
    if (disc > 1e-12) {
        var x1 = (-b + Math.sqrt(disc)) / (2 * a);
        var x2 = (-b - Math.sqrt(disc)) / (2 * a);
        html += stepCard('Step 2: Real Roots', 'x = (-b ± √Δ)/2a', 'x₁ = <strong>' + fmtNum(x1, 5) + '</strong> | x₂ = <strong>' + fmtNum(x2, 5) + '</strong>');
    } else if (Math.abs(disc) <= 1e-12) {
        html += stepCard('Step 2: Repeated Real Root', 'x = -b/2a', 'x = <strong>' + fmtNum(h, 5) + '</strong>');
    } else {
        var imag = Math.abs(Math.sqrt(-disc) / (2 * a));
        html += stepCard('Step 2: Complex Conjugate Roots', 'Δ < 0', 'x = <strong>' + fmtNum(h, 4) + ' ± ' + fmtNum(imag, 4) + 'i</strong>');
    }
    setHtml('algSteps', html);
}

// 2. Calculus (Symbolic Polynomial Derivative & Integral)
function runCalculus() {
    var exp = valStr('calcExp', '').trim();
    if (!exp) { setHtml('calcSteps', stepCard('Error', 'Empty Input', 'Enter a polynomial like x^3 - 3*x + 2.', true)); return; }
    try {
        var normalized = exp.replace(/\s+/g, '');
        if (/sin|cos|tan|log|ln|exp|sqrt/i.test(normalized)) {
            throw new Error('Symbolic parser handles polynomials (e.g. 2x^3 - 4x + 5x^-1).');
        }
        // Split cleanly by + or - without breaking negative exponents like x^-2
        var tokens = normalized.replace(/\^-/g, '^__NEG__').replace(/-/g, '+-').split('+').filter(Boolean);
        var derivTerms = [];
        var integTerms = [];
        tokens.forEach(function (rawTerm) {
            var term = rawTerm.replace(/\^__NEG__/g, '^-');
            if (term.indexOf('x') === -1 && term.indexOf('X') === -1) {
                var cn = Number(term);
                if (isNaN(cn)) throw new Error('Invalid constant term: ' + term);
                if (cn !== 0) integTerms.push(fmtNum(cn, 3) + 'x');
                return;
            }
            var parts = term.replace(/X/g, 'x').split(/\*?x(?:\^)?/);
            var coefStr = parts[0];
            var coef = (coefStr === '' || coefStr === '+') ? 1 : (coefStr === '-' ? -1 : Number(coefStr));
            var power = (parts[1] !== undefined && parts[1] !== '') ? Number(parts[1]) : 1;
            if (isNaN(coef) || isNaN(power)) throw new Error('Invalid term: ' + term);

            var dCoef = coef * power;
            var dPow = power - 1;
            if (dCoef !== 0) {
                if (dPow === 0) derivTerms.push(fmtNum(dCoef, 3));
                else if (dPow === 1) derivTerms.push(fmtNum(dCoef, 3) + 'x');
                else derivTerms.push(fmtNum(dCoef, 3) + 'x^' + fmtNum(dPow, 3));
            }
            if (Math.abs(power + 1) < 1e-12) {
                integTerms.push(fmtNum(coef, 3) + '·ln|x|');
            } else {
                var iPow = power + 1;
                integTerms.push(fmtNum(coef / iPow, 3) + 'x^' + fmtNum(iPow, 3));
            }
        });
        var dStr = derivTerms.length ? derivTerms.join(' + ').replace(/\+\s*-/g, '- ') : '0';
        var iStr = (integTerms.length ? integTerms.join(' + ').replace(/\+\s*-/g, '- ') : '0') + ' + C';
        setHtml('calcSteps',
            stepCard('Step 1: Function f(x)', 'Input', 'f(x) = ' + escapeHtml(exp)) +
            stepCard("Step 2: First Derivative f'(x)", 'Power Rule', "f'(x) = <strong>" + dStr + '</strong>') +
            stepCard('Step 3: Indefinite Integral', '∫ f(x) dx', '∫ f(x) dx = <strong>' + iStr + '</strong>')
        );
    } catch (e) {
        setHtml('calcSteps', stepCard('Input Format', 'Polynomials', escapeHtml(e.message), true));
    }
}

// 3. Physics (Newton's 2nd Law)
function runPhysics() {
    var m = valNum('physM', 0), a = valNum('physA', 0), t = valNum('physT', 2);
    var f = m * a;
    var v = a * t;
    var p = m * v;
    var ke = 0.5 * m * v * v;
    setHtml('physSteps',
        stepCard('Step 1: Net Force (F)', 'F = m × a', 'F = <strong>' + fmtNum(f, 3) + ' N</strong>') +
        stepCard('Step 2: Velocity & Momentum', 'at t = ' + fmtNum(t, 2) + ' s', 'v = ' + fmtNum(v, 3) + ' m/s | p = ' + fmtNum(p, 3) + ' kg·m/s') +
        stepCard('Step 3: Kinetic Energy (KE)', 'KE = ½mv²', 'KE = <strong>' + fmtNum(ke, 3) + ' J</strong>')
    );
}

// 4. Graph 2D
function drawGraph() {
    var cvs = getEl('graphCanvas');
    if (!cvs || !cvs.getContext) return;
    try {
        var rect = cvs.getBoundingClientRect ? cvs.getBoundingClientRect() : { width: 460 };
        if (rect && rect.width > 0) cvs.width = Math.round(rect.width);
    } catch (e) {}
    var ctx = cvs.getContext('2d');
    var exp = valStr('graphExp', 'x^2 - 4');
    var scale = Math.max(4, Math.min(100, valNum('graphScale', 18)));
    var stepPx = Math.max(1, Math.min(10, Math.floor(valNum('graphStep', 2))));
    var isLight = document.body && document.body.classList.contains('light-mode');

    ctx.clearRect(0, 0, cvs.width, cvs.height);
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (var gx = 0; gx < cvs.width; gx += scale) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, cvs.height); ctx.stroke();
    }
    for (var gy = 0; gy < cvs.height; gy += scale) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cvs.width, gy); ctx.stroke();
    }
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cvs.width / 2, 0); ctx.lineTo(cvs.width / 2, cvs.height);
    ctx.moveTo(0, cvs.height / 2); ctx.lineTo(cvs.width, cvs.height / 2);
    ctx.stroke();

    ctx.strokeStyle = cachedPrimaryColor || '#00f0ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();

    var cx = cvs.width / 2, cy = cvs.height / 2, isFirst = true, validPts = 0, lastErr = null;
    var compiledFn = null;
    try { compiledFn = compileMathFn(exp, true); } catch (ce) { lastErr = ce.message; }
    if (compiledFn) {
        for (var px = 0; px <= cvs.width; px += stepPx) {
            var x = (px - cx) / scale;
            try {
                var y = compiledFn(x);
                if (typeof y === 'number' && isFinite(y) && Math.abs(y) < 1e6) {
                    var py = cy - y * scale;
                    if (isFirst || Math.abs(py - cy) > cvs.height * 4) {
                        ctx.moveTo(px, py);
                        isFirst = false;
                    } else {
                        ctx.lineTo(px, py);
                    }
                    validPts++;
                } else {
                    isFirst = true;
                }
            } catch (err) {
                isFirst = true;
            }
        }
    }
    ctx.stroke();
    if (lastErr && validPts === 0) {
        setHtml('graphSteps', stepCard('Plot Error', 'Syntax', escapeHtml(lastErr), true));
    } else {
        setHtml('graphSteps', stepCard('Graph Status', 'f(x) = ' + escapeHtml(exp), 'Plotted ' + validPts + ' points safely | Scale: ' + scale + ' px/unit'));
    }
}

// 5. Matrix 2x2
function runMatrix() {
    var m11 = valNum('m11', 0), m12 = valNum('m12', 0), m21 = valNum('m21', 0), m22 = valNum('m22', 0);
    var det = m11 * m22 - m12 * m21;
    var trace = m11 + m22;
    var html = stepCard('Determinant & Trace', 'ad - bc | tr(A)', '|A| = <strong>' + fmtNum(det, 4) + '</strong> | Trace = ' + fmtNum(trace, 4));
    if (Math.abs(det) > 1e-12) {
        html += stepCard('Inverse Matrix (A⁻¹)', '1/|A| · adj(A)',
            '[ ' + fmtNum(m22 / det, 4) + ', ' + fmtNum(-m12 / det, 4) + ' ]<br>[ ' + fmtNum(-m21 / det, 4) + ', ' + fmtNum(m11 / det, 4) + ' ]');
    } else {
        html += stepCard('Inverse Matrix', 'Singular', 'Matrix is not invertible (det = 0).', true);
    }
    setHtml('matSteps', html);
}

// 6. Length Converter
function runConverter() {
    var m = valNum('unitMeters', 0);
    setHtml('convSteps',
        stepCard('Metric Units', 'SI Length', fmtNum(m / 1000, 5) + ' km | ' + fmtNum(m * 100, 2) + ' cm | ' + fmtNum(m * 1000, 1) + ' mm') +
        stepCard('Imperial Units', 'US/UK', fmtNum(m * 0.000621371, 5) + ' mi | ' + fmtNum(m * 1.09361, 4) + ' yd | ' + fmtNum(m * 3.28084, 3) + ' ft | ' + fmtNum(m * 39.3701, 2) + ' in')
    );
}

// 7. Statistics
function runStatistics() {
    var nums = parseNumberList(valStr('statsInput', ''));
    if (!nums.length) {
        setHtml('statsSteps', stepCard('Error', 'Invalid Input', 'Enter valid numbers separated by commas.', true));
        return;
    }
    var n = nums.length;
    var sum = nums.reduce(function (a, b) { return a + b; }, 0);
    var mean = sum / n;
    var popVar = nums.reduce(function (a, v) { return a + Math.pow(v - mean, 2); }, 0) / n;
    var sampVar = n > 1 ? (popVar * n) / (n - 1) : 0;
    var sorted = nums.slice().sort(function (a, b) { return a - b; });
    var median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
    var freq = {}, maxFreq = 0;
    nums.forEach(function (v) { freq[v] = (freq[v] || 0) + 1; if (freq[v] > maxFreq) maxFreq = freq[v]; });
    var modes = maxFreq > 1 ? Object.keys(freq).filter(function (k) { return freq[k] === maxFreq; }).join(', ') : 'None';
    setHtml('statsSteps',
        stepCard('Count, Sum & Mean', 'Central Tendency', 'n = ' + n + ' | Sum = ' + fmtNum(sum, 3) + ' | Mean = <strong>' + fmtNum(mean, 4) + '</strong>') +
        stepCard('Median, Mode & Range', 'Order Stats', 'Median = ' + fmtNum(median, 4) + ' | Mode = ' + modes + ' | Range = ' + fmtNum(sorted[n - 1] - sorted[0], 4)) +
        stepCard('Variance & Std Dev', 'Population / Sample', 'σ = ' + fmtNum(Math.sqrt(popVar), 4) + ' (Var=' + fmtNum(popVar, 3) + ') | s = ' + fmtNum(Math.sqrt(sampVar), 4))
    );
}

// 8. Smart Notes
function saveNotes() {
    var txt = valStr('userNotes', '');
    try {
        localStorage.setItem('ahmedStudioNotes', txt);
        setHtml('notesStatus', stepCard('Saved', 'Local Storage', 'Notes saved (' + txt.length + ' characters). ✅'));
    } catch (e) {
        setHtml('notesStatus', stepCard('Storage Warning', 'Local Storage', 'Browser blocked localStorage.', true));
    }
}

// 9. Kinematics Motion
function runMotionPhysics() {
    var v0 = valNum('v0Input', 0), a = valNum('accelInput', 0), t = valNum('timeInput', 0);
    var v = v0 + a * t;
    var d = v0 * t + 0.5 * a * t * t;
    var vAvg = (v0 + v) / 2;
    setHtml('motionSteps',
        stepCard('Final & Average Velocity', 'v = v₀ + at', 'v = <strong>' + fmtNum(v, 3) + ' m/s</strong> | v_avg = ' + fmtNum(vAvg, 3) + ' m/s') +
        stepCard('Displacement (d)', 'd = v₀t + ½at²', 'd = <strong>' + fmtNum(d, 3) + ' m</strong>')
    );
}

// 10. Scientific Calculator
var calcExpression = '';
function calcAppend(val) {
    if (calcExpression === '0' && val !== '.' && val !== '+' && val !== '-' && val !== '×' && val !== '÷' && val !== '^') {
        calcExpression = '';
    }
    calcExpression += val;
    var scr = getEl('calcScreen');
    if (scr) scr.value = calcExpression;
}
function calcClear() {
    calcExpression = '0';
    var scr = getEl('calcScreen'); if (scr) scr.value = '0';
    setHtml('calcResultBox', '');
}
function calcBackspace() {
    calcExpression = calcExpression.length > 1 ? calcExpression.slice(0, -1) : '0';
    var scr = getEl('calcScreen'); if (scr) scr.value = calcExpression;
}
function calcCompute() {
    var expr = calcExpression || valStr('calcScreen', '0');
    try {
        var res = safeEvalMath(expr);
        if (typeof res !== 'number' || !isFinite(res)) throw new Error('Math error (∞ or NaN)');
        var out = Number(res.toFixed(10)).toString();
        var scr = getEl('calcScreen'); if (scr) scr.value = out;
        setHtml('calcResultBox', stepCard('Result', 'Success', escapeHtml(expr) + ' = <strong>' + out + '</strong>'));
        calcExpression = out;
    } catch (e) {
        setHtml('calcResultBox', stepCard('Syntax Error', 'Invalid', escapeHtml(e.message), true));
    }
}

// 11. Geometry & Trig
function updateGeoFields() {
    var shape = valStr('geoShape', 'circle');
    var lbl1 = getEl('geoLabel1'), lbl2 = getEl('geoLabel2'), grp2 = getEl('geoGroup2');
    if (!lbl1 || !grp2) return;
    if (shape === 'triangle') { lbl1.textContent = 'Base b:'; if (lbl2) lbl2.textContent = 'Height h:'; grp2.classList.remove('hidden'); }
    else if (shape === 'rectangle') { lbl1.textContent = 'Width w:'; if (lbl2) lbl2.textContent = 'Height h:'; grp2.classList.remove('hidden'); }
    else if (shape === 'cylinder') { lbl1.textContent = 'Radius r:'; if (lbl2) lbl2.textContent = 'Height h:'; grp2.classList.remove('hidden'); }
    else if (shape === 'trig') { lbl1.textContent = 'Angle θ (Degrees):'; grp2.classList.add('hidden'); }
    else { lbl1.textContent = 'Radius r:'; grp2.classList.add('hidden'); }
    runGeometry();
}
function runGeometry() {
    var shape = valStr('geoShape', 'circle');
    var v1 = valNum('geoVal1', 0), v2 = valNum('geoVal2', 0);
    if (shape === 'circle') {
        setHtml('geoSteps', stepCard('Circle Area', 'A = πr²', 'A = ' + fmtNum(Math.PI * v1 * v1, 4)) +
            stepCard('Circumference & Diameter', '2πr & 2r', 'C = ' + fmtNum(2 * Math.PI * v1, 4) + ' | D = ' + fmtNum(2 * v1, 4)));
    } else if (shape === 'triangle') {
        setHtml('geoSteps', stepCard('Triangle Area', '½bh', 'A = ' + fmtNum(0.5 * v1 * v2, 4)) +
            stepCard('Right Hypotenuse', '√(b² + h²)', 'c = ' + fmtNum(Math.hypot(v1, v2), 4)));
    } else if (shape === 'rectangle') {
        setHtml('geoSteps', stepCard('Area & Perimeter', 'w·h & 2(w+h)', 'Area = ' + fmtNum(v1 * v2, 4) + ' | P = ' + fmtNum(2 * (v1 + v2), 4)) +
            stepCard('Diagonal', '√(w² + h²)', 'd = ' + fmtNum(Math.hypot(v1, v2), 4)));
    } else if (shape === 'sphere') {
        setHtml('geoSteps', stepCard('Surface Area', '4πr²', 'S = ' + fmtNum(4 * Math.PI * v1 * v1, 4)) +
            stepCard('Volume', '⁴⁄₃πr³', 'V = ' + fmtNum((4 / 3) * Math.PI * Math.pow(v1, 3), 4)));
    } else if (shape === 'cylinder') {
        setHtml('geoSteps', stepCard('Total Surface Area', '2πr(r + h)', 'S = ' + fmtNum(2 * Math.PI * v1 * (v1 + v2), 4)) +
            stepCard('Volume', 'πr²h', 'V = ' + fmtNum(Math.PI * v1 * v1 * v2, 4)));
    } else {
        var rad = v1 * Math.PI / 180;
        var tanVal = Math.abs(Math.cos(rad)) < 1e-10 ? 'Undefined' : fmtNum(Math.tan(rad), 5);
        setHtml('geoSteps', stepCard('Radians', 'θ·π/180', fmtNum(rad, 5) + ' rad') +
            stepCard('Trig Ratios', 'sin, cos, tan', 'sin = ' + fmtNum(Math.sin(rad), 5) + ' | cos = ' + fmtNum(Math.cos(rad), 5) + ' | tan = ' + tanVal));
    }
}

// =========================================================================
// CATEGORY 2: MATH & NUMBER THEORY (12..33)
// =========================================================================

// 12. Linear 2x2
function runLinearSys() {
    var a1 = valNum('lsA1', 0), b1 = valNum('lsB1', 0), c1 = valNum('lsC1', 0);
    var a2 = valNum('lsA2', 0), b2 = valNum('lsB2', 0), c2 = valNum('lsC2', 0);
    var D = a1 * b2 - a2 * b1, Dx = c1 * b2 - c2 * b1, Dy = a1 * c2 - a2 * c1;
    var html = stepCard('Determinants', "Cramer's Rule", 'D = ' + fmtNum(D, 4) + ' | Dₓ = ' + fmtNum(Dx, 4) + ' | Dᵧ = ' + fmtNum(Dy, 4));
    if (Math.abs(D) > 1e-12) {
        html += stepCard('Unique Solution', '(x, y)', 'x = <strong>' + fmtNum(Dx / D, 5) + '</strong> | y = <strong>' + fmtNum(Dy / D, 5) + '</strong>');
    } else {
        html += stepCard('Degenerate System', 'D = 0', (Math.abs(Dx) < 1e-12 && Math.abs(Dy) < 1e-12) ? 'Infinite solutions (coincident lines).' : 'No solution (parallel lines).', true);
    }
    setHtml('linearSysSteps', html);
}

// 13. Cubic Solver
function runCubic() {
    var a = valNum('cubA', 0), b = valNum('cubB', 0), c = valNum('cubC', 0), d = valNum('cubD', 0);
    if (Math.abs(a) < 1e-12) { setHtml('cubicSteps', stepCard('Error', 'a ≠ 0', 'Leading coefficient a must be non-zero.', true)); return; }
    var p = (3 * a * c - b * b) / (3 * a * a);
    var q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
    var disc = (q * q) / 4 + (p * p * p) / 27;
    var shift = -b / (3 * a);
    var html = stepCard('Depressed Cubic', 't³ + pt + q = 0', 'p = ' + fmtNum(p, 4) + ' | q = ' + fmtNum(q, 4) + ' | Δ = ' + fmtNum(disc, 5));
    if (disc > 1e-12) {
        var u = Math.cbrt(-q / 2 + Math.sqrt(disc));
        var v = Math.cbrt(-q / 2 - Math.sqrt(disc));
        var x1 = u + v + shift, re = -(u + v) / 2 + shift, im = (Math.sqrt(3) / 2) * Math.abs(u - v);
        html += stepCard('1 Real & 2 Complex', 'Δ > 0', 'x₁ = ' + fmtNum(x1, 5) + '<br>x₂,₃ = ' + fmtNum(re, 4) + ' ± ' + fmtNum(im, 4) + 'i');
    } else if (Math.abs(disc) <= 1e-12) {
        var u0 = Math.cbrt(-q / 2);
        html += stepCard('Multiple Real Roots', 'Δ = 0', 'x₁ = ' + fmtNum(2 * u0 + shift, 5) + ' | x₂ = x₃ = ' + fmtNum(-u0 + shift, 5));
    } else {
        var r = 2 * Math.sqrt(-p / 3);
        var arg = Math.max(-1, Math.min(1, (-q / 2) / Math.sqrt(-Math.pow(p / 3, 3))));
        var phi = Math.acos(arg);
        html += stepCard('3 Distinct Real Roots', 'Δ < 0',
            'x₁ = ' + fmtNum(r * Math.cos(phi / 3) + shift, 5) +
            ' | x₂ = ' + fmtNum(r * Math.cos((phi + 2 * Math.PI) / 3) + shift, 5) +
            ' | x₃ = ' + fmtNum(r * Math.cos((phi + 4 * Math.PI) / 3) + shift, 5));
    }
    setHtml('cubicSteps', html);
}

// 14. Complex Numbers
function runComplex() {
    var a = valNum('c1Re', 0), b = valNum('c1Im', 0), c = valNum('c2Re', 0), d = valNum('c2Im', 0);
    var fmtC = function (re, im) {
        var r = Math.abs(re) < 1e-12 ? 0 : re;
        var m = Math.abs(im) < 1e-12 ? 0 : im;
        return fmtNum(r, 3) + (m >= 0 ? ' + ' : ' - ') + fmtNum(Math.abs(m), 3) + 'i';
    };
    var denom = c * c + d * d;
    var divStr = denom === 0 ? 'Undefined (z₂ = 0)' : fmtC((a * c + b * d) / denom, (b * c - a * d) / denom);
    setHtml('complexSteps',
        stepCard('Sum & Difference', 'z₁ ± z₂', 'z₁ + z₂ = ' + fmtC(a + c, b + d) + '<br>z₁ - z₂ = ' + fmtC(a - c, b - d)) +
        stepCard('Product & Quotient', 'z₁ × z₂ , z₁ / z₂', 'z₁ · z₂ = ' + fmtC(a * c - b * d, a * d + b * c) + '<br>z₁ / z₂ = ' + divStr) +
        stepCard('Polar Form', 'r ∠ θ', 'z₁: ' + fmtNum(Math.hypot(a, b), 4) + ' ∠ ' + fmtNum(Math.atan2(b, a) * 180 / Math.PI, 2) + '°<br>z₂: ' + fmtNum(Math.hypot(c, d), 4) + ' ∠ ' + fmtNum(Math.atan2(d, c) * 180 / Math.PI, 2) + '°')
    );
}

// 15. 3D Vectors
function runVectors() {
    var ax = valNum('vAx', 0), ay = valNum('vAy', 0), az = valNum('vAz', 0);
    var bx = valNum('vBx', 0), by = valNum('vBy', 0), bz = valNum('vBz', 0);
    var dot = ax * bx + ay * by + az * bz;
    var cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
    var mA = Math.hypot(ax, ay, az), mB = Math.hypot(bx, by, bz);
    var angle = (mA > 0 && mB > 0) ? fmtNum(Math.acos(Math.max(-1, Math.min(1, dot / (mA * mB)))) * 180 / Math.PI, 2) + '°' : 'Undefined (zero vector)';
    setHtml('vectorsSteps',
        stepCard('Dot Product & Angle', 'A · B , θ', 'A · B = ' + fmtNum(dot, 4) + ' | θ = ' + angle) +
        stepCard('Cross Product', 'A × B', '(' + fmtNum(cx, 3) + ', ' + fmtNum(cy, 3) + ', ' + fmtNum(cz, 3) + ')') +
        stepCard('Magnitudes', '|A|, |B|', '|A| = ' + fmtNum(mA, 4) + ' | |B| = ' + fmtNum(mB, 4))
    );
}

// 16. Prime Lab
function runPrime() {
    var n = Math.floor(Math.abs(valNum('primeN', 0)));
    if (n > 1e12) { setHtml('primeSteps', stepCard('Limit', 'n ≤ 10¹²', 'Enter an integer ≤ 1,000,000,000,000 to keep browser responsive.', true)); return; }
    if (n < 2) { setHtml('primeSteps', stepCard('Result', 'n < 2', n + ' is neither prime nor composite.')); return; }
    var temp = n, factors = {}, d = 2;
    while (d * d <= temp) {
        while (temp % d === 0) { factors[d] = (factors[d] || 0) + 1; temp = Math.floor(temp / d); }
        d = d === 2 ? 3 : d + 2;
    }
    if (temp > 1) factors[temp] = (factors[temp] || 0) + 1;
    var keys = Object.keys(factors).map(Number);
    var isPrime = keys.length === 1 && factors[keys[0]] === 1;
    var fStr = keys.map(function (k) { return factors[k] > 1 ? k + '^' + factors[k] : String(k); }).join(' × ');
    var divs = 1, tot = n;
    keys.forEach(function (p) { divs *= (factors[p] + 1); tot -= Math.floor(tot / p); });
    setHtml('primeSteps',
        stepCard('Primality', 'n = ' + n, isPrime ? '✅ Prime Number' : 'Composite Number') +
        stepCard('Factorization', 'Canonical', fStr) +
        stepCard("Divisors & Euler's φ", 'τ(n) & φ(n)', 'Divisors: ' + divs + ' | φ(' + n + ') = ' + tot)
    );
}

// 17. GCD & LCM
function runGcdLcm() {
    var a = Math.abs(Math.floor(valNum('gcdA', 0)));
    var b = Math.abs(Math.floor(valNum('gcdB', 0)));
    if (a === 0 && b === 0) { setHtml('gcdlcmSteps', stepCard('Error', '0, 0', 'Both integers cannot be zero.', true)); return; }
    var x = a, y = b, trace = [];
    while (y !== 0 && trace.length < 40) {
        trace.push(x + ' = ' + Math.floor(x / y) + '×' + y + ' + ' + (x % y));
        var t = x % y; x = y; y = t;
    }
    var g = gcdInt(a, b);
    var l = g === 0 ? 0 : (a / g) * b;
    setHtml('gcdlcmSteps',
        stepCard('GCD & LCM', 'Results', 'GCD(' + a + ', ' + b + ') = <strong>' + g + '</strong><br>LCM(' + a + ', ' + b + ') = <strong>' + l + '</strong>') +
        stepCard('Euclidean Steps', 'a = q·b + r', trace.join('<br>') || 'Direct')
    );
}

// 18. Combinatorics
function runCombinatorics() {
    var n = Math.floor(valNum('combN', 0)), r = Math.floor(valNum('combR', 0)), p = valNum('combP', NaN);
    if (n < 0 || r < 0 || r > n || n > 170) {
        setHtml('combinatoricsSteps', stepCard('Range Error', '0 ≤ r ≤ n ≤ 170', 'Ensure 0 ≤ r ≤ n ≤ 170.', true));
        return;
    }
    // Overflow-safe multiplicative nCr
    var k = Math.min(r, n - r);
    var nCr = 1;
    for (var i = 1; i <= k; i++) nCr = (nCr * (n - k + i)) / i;
    var nPr = 1;
    for (var j = 0; j < r; j++) nPr *= (n - j);
    var binom = (!isNaN(p) && p >= 0 && p <= 1) ? nCr * Math.pow(p, r) * Math.pow(1 - p, n - r) : NaN;
    setHtml('combinatoricsSteps',
        stepCard('Permutations & Combinations', 'nPr & nCr', 'P(' + n + ',' + r + ') = ' + fmtNum(nPr, 0) + '<br>C(' + n + ',' + r + ') = <strong>' + fmtNum(nCr, 0) + '</strong>') +
        stepCard('Binomial Probability', 'P(X = r)', isNaN(binom) ? 'Enter p in [0, 1]' : 'P(X=' + r + ') = ' + fmtNum(binom * 100, 4) + '% (' + binom.toExponential(4) + ')')
    );
}

// 19. Sequences
function runSequences() {
    var a1 = valNum('seqA1', 0), d = valNum('seqD', 0), n = Math.max(1, Math.min(1000, Math.floor(valNum('seqN', 1))));
    var aNth = a1 + (n - 1) * d;
    var aSum = (n / 2) * (a1 + aNth);
    var gNth = a1 * Math.pow(d, n - 1);
    var gSum = Math.abs(d - 1) < 1e-12 ? a1 * n : a1 * (1 - Math.pow(d, n)) / (1 - d);
    setHtml('sequencesSteps',
        stepCard('Arithmetic Progression', 'd = ' + d, 'a_' + n + ' = ' + fmtNum(aNth, 4) + ' | S_' + n + ' = ' + fmtNum(aSum, 4)) +
        stepCard('Geometric Progression', 'r = ' + d, 'a_' + n + ' = ' + (isFinite(gNth) ? fmtNum(gNth, 4) : 'Overflow') + ' | S_' + n + ' = ' + (isFinite(gSum) ? fmtNum(gSum, 4) : 'Overflow'))
    );
}

// 20. Logarithm & Exponent
function runLogarithm() {
    var x = valNum('logX', NaN), b = valNum('logB', NaN);
    if (!(x > 0) || !(b > 0) || Math.abs(b - 1) < 1e-12) {
        setHtml('logarithmSteps', stepCard('Domain Error', 'x>0, b>0, b≠1', 'Enter valid positive x and base b ≠ 1.', true));
        return;
    }
    setHtml('logarithmSteps',
        stepCard('Log Base ' + b, 'log_b(x)', 'log_' + b + '(' + x + ') = <strong>' + fmtNum(Math.log(x) / Math.log(b), 6) + '</strong>') +
        stepCard('Natural & Common Log', 'ln & log₁₀', 'ln(' + x + ') = ' + fmtNum(Math.log(x), 6) + ' | log₁₀(' + x + ') = ' + fmtNum(Math.log10(x), 6)) +
        stepCard('Exponentials', 'bˣ & eˣ', b + '^' + x + ' = ' + fmtNum(Math.pow(b, x), 4) + ' | e^' + x + ' = ' + fmtNum(Math.exp(x), 4))
    );
}

// 21. Polynomial / Function Evaluator & Newton Root
function runPolyEval() {
    var exp = valStr('polyExp', 'x^3 - 2*x - 5');
    var xVal = valNum('polyX', 2), xRoot = valNum('polyGuess', 2);
    try {
        var fnPoly = compileMathFn(exp, true);
        var y = fnPoly(xVal);
        var h = 1e-6, iter = 0, converged = false;
        for (; iter < 50; iter++) {
            var fx = fnPoly(xRoot);
            if (!isFinite(fx)) break;
            if (Math.abs(fx) < 1e-9) { converged = true; break; }
            var dfx = (fnPoly(xRoot + h) - fnPoly(xRoot - h)) / (2 * h);
            if (!isFinite(dfx) || Math.abs(dfx) < 1e-12) break;
            xRoot -= fx / dfx;
        }
        setHtml('polyEvalSteps',
            stepCard('Evaluate f(' + xVal + ')', 'Direct', 'f(' + xVal + ') = <strong>' + fmtNum(y, 6) + '</strong>') +
            stepCard('Newton-Raphson Root', iter + ' iterations', converged ? ('Root x ≈ <strong>' + fmtNum(xRoot, 7) + '</strong>') : ('Stopped at x ≈ ' + fmtNum(xRoot, 6) + ' (try another guess)'))
        );
    } catch (e) {
        setHtml('polyEvalSteps', stepCard('Syntax Error', 'f(x)', escapeHtml(e.message), true));
    }
}

// 22. Matrix 3x3
function det3(m) {
    return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
         - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
         + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
}
function runMatrix3() {
    var m = [
        [valNum('m3_00', 0), valNum('m3_01', 0), valNum('m3_02', 0)],
        [valNum('m3_10', 0), valNum('m3_11', 0), valNum('m3_12', 0)],
        [valNum('m3_20', 0), valNum('m3_21', 0), valNum('m3_22', 0)]
    ];
    var d = det3(m);
    var tr = m[0][0] + m[1][1] + m[2][2];
    var trans = '[ ' + m[0][0] + ', ' + m[1][0] + ', ' + m[2][0] + ' ]<br>' +
                '[ ' + m[0][1] + ', ' + m[1][1] + ', ' + m[2][1] + ' ]<br>' +
                '[ ' + m[0][2] + ', ' + m[1][2] + ', ' + m[2][2] + ' ]';
    setHtml('matrix3Steps',
        stepCard('Determinant & Trace', '3×3 Matrix', '|A| = <strong>' + fmtNum(d, 4) + '</strong> | Trace = ' + fmtNum(tr, 4) + (Math.abs(d) < 1e-12 ? ' (Singular)' : ' (Invertible)')) +
        stepCard('Transpose (Aᵀ)', 'Rows ↔ Cols', trans)
    );
}

// 23. Linear 3x3 System
function runLinear3() {
    var A = [
        [valNum('l3_00', 0), valNum('l3_01', 0), valNum('l3_02', 0)],
        [valNum('l3_10', 0), valNum('l3_11', 0), valNum('l3_12', 0)],
        [valNum('l3_20', 0), valNum('l3_21', 0), valNum('l3_22', 0)]
    ];
    var B = [valNum('l3_03', 0), valNum('l3_13', 0), valNum('l3_23', 0)];
    var D = det3(A);
    if (Math.abs(D) < 1e-12) {
        setHtml('linear3Steps', stepCard('Singular System', 'D = 0', 'No unique solution (parallel or dependent planes).', true));
        return;
    }
    var rep = function (col) {
        return A.map(function (row, i) { var r = row.slice(); r[col] = B[i]; return r; });
    };
    var x = det3(rep(0)) / D, y = det3(rep(1)) / D, z = det3(rep(2)) / D;
    setHtml('linear3Steps',
        stepCard('Determinant D', "Cramer's Rule", 'D = ' + fmtNum(D, 4)) +
        stepCard('Unique Solution', '(x, y, z)', 'x = <strong>' + fmtNum(x, 5) + '</strong> | y = <strong>' + fmtNum(y, 5) + '</strong> | z = <strong>' + fmtNum(z, 5) + '</strong>')
    );
}

// 24. Fractions
function runFraction() {
    var n1 = Math.round(valNum('frN1', 0)), d1 = Math.round(valNum('frD1', 1));
    var n2 = Math.round(valNum('frN2', 0)), d2 = Math.round(valNum('frD2', 1));
    if (d1 === 0 || d2 === 0) { setHtml('fractionSteps', stepCard('Error', 'd ≠ 0', 'Denominators cannot be zero.', true)); return; }
    var simp = function (num, den) {
        if (den === 0) return 'Undefined';
        if (den < 0) { num = -num; den = -den; }
        var g = gcdInt(num, den) || 1;
        return (num / g) + '/' + (den / g) + ' (' + fmtNum(num / den, 4) + ')';
    };
    setHtml('fractionSteps',
        stepCard('Add & Subtract', 'a/b ± c/d', 'Sum: ' + simp(n1 * d2 + n2 * d1, d1 * d2) + '<br>Diff: ' + simp(n1 * d2 - n2 * d1, d1 * d2)) +
        stepCard('Multiply & Divide', 'a/b × ÷ c/d', 'Prod: ' + simp(n1 * n2, d1 * d2) + '<br>Quot: ' + (n2 === 0 ? 'Undefined' : simp(n1 * d2, d1 * n2)))
    );
}

// 25. Percentage
function runPercentage() {
    var a = valNum('pctA', 0), b = valNum('pctB', 0);
    var chg = a !== 0 ? ((b - a) / a) * 100 : NaN;
    var aOfB = b !== 0 ? (a / b) * 100 : NaN;
    setHtml('percentageSteps',
        stepCard('Percentage Change', '(B - A) / A', isNaN(chg) ? 'A cannot be 0' : fmtNum(chg, 3) + '% (Delta: ' + fmtNum(b - a, 3) + ')') +
        stepCard('Relative Ratios', 'A/B & B% of A', 'A is ' + (isNaN(aOfB) ? 'Undefined' : fmtNum(aOfB, 3) + '%') + ' of B | ' + b + '% of A = ' + fmtNum(a * b / 100, 3))
    );
}

// 26. Ratio Solver
function runRatio() {
    var a = valNum('ratA', 0), b = valNum('ratB', 0), c = valNum('ratC', 0);
    if (a === 0) { setHtml('ratioSteps', stepCard('Error', 'A ≠ 0', 'Value A cannot be zero.', true)); return; }
    var x = (b * c) / a;
    var g = (Number.isInteger(a) && Number.isInteger(b)) ? (gcdInt(a, b) || 1) : 1;
    setHtml('ratioSteps',
        stepCard('Solved Proportion', 'A : B = C : X', 'X = <strong>' + fmtNum(x, 4) + '</strong>') +
        stepCard('Simplified A : B', 'Reduced Ratio', (a / g) + ' : ' + (b / g))
    );
}

// 27. Fibonacci
function runFibonacci() {
    var n = Math.max(1, Math.min(70, Math.floor(valNum('fibN', 15))));
    var seq = [0, 1];
    for (var i = 2; i < n; i++) seq.push(seq[i - 1] + seq[i - 2]);
    var out = seq.slice(0, n);
    var ratio = n >= 3 ? out[n - 1] / out[n - 2] : NaN;
    setHtml('fibonacciSteps',
        stepCard('Fibonacci Sequence', n + ' terms', out.join(', ')) +
        stepCard('Golden Ratio Approx', 'Fₙ / Fₙ₋₁', isNaN(ratio) ? 'Need n ≥ 3' : fmtNum(ratio, 7) + ' (φ ≈ 1.6180340)')
    );
}

// 28. Modular Arithmetic
function modPow(base, exp, mod) {
    if (mod === 1) return 0;
    var res = 1;
    base = ((base % mod) + mod) % mod;
    while (exp > 0) {
        if (exp % 2 === 1) res = (res * base) % mod;
        exp = Math.floor(exp / 2);
        base = (base * base) % mod;
    }
    return res;
}
function modInverse(a, m) {
    var m0 = m, x0 = 0, x1 = 1;
    a = ((a % m) + m) % m;
    if (gcdInt(a, m) !== 1) return null;
    while (a > 1) {
        var q = Math.floor(a / m);
        var t = m; m = a % m; a = t;
        t = x0; x0 = x1 - q * x0; x1 = t;
    }
    return x1 < 0 ? x1 + m0 : x1;
}
function runModArith() {
    var a = Math.floor(valNum('modA', 0)), k = Math.max(0, Math.floor(valNum('modK', 0))), m = Math.floor(valNum('modM', 1));
    if (m <= 0) { setHtml('modArithSteps', stepCard('Error', 'm > 0', 'Modulus must be a positive integer.', true)); return; }
    var powVal = modPow(a, k, m);
    var inv = modInverse(a, m);
    setHtml('modArithSteps',
        stepCard('Fast Modular Power', 'aᵏ mod m', a + '^' + k + ' mod ' + m + ' = <strong>' + powVal + '</strong>') +
        stepCard('Modular Inverse', 'a⁻¹ mod m', inv === null ? 'No inverse (gcd(' + a + ',' + m + ') ≠ 1)' : 'a⁻¹ ≡ <strong>' + inv + '</strong> (mod ' + m + ')')
    );
}

// 29. Numerical Integral (Simpson's Rule)
function runNumIntegral() {
    var exp = valStr('niExp', 'sin(x)');
    var a = valNum('niA', 0), b = valNum('niB', Math.PI);
    var n = Math.max(2, Math.min(10000, Math.floor(valNum('niN', 100))));
    if (n % 2 !== 0) n++;
    try {
        var fnNi = compileMathFn(exp, true);
        var h = (b - a) / n;
        var sum = fnNi(a) + fnNi(b);
        for (var i = 1; i < n; i++) {
            var y = fnNi(a + i * h);
            if (!isFinite(y)) throw new Error('Discontinuity encountered at x = ' + fmtNum(a + i * h, 4));
            sum += (i % 2 === 0 ? 2 : 4) * y;
        }
        var res = (h / 3) * sum;
        setHtml('numIntegralSteps', stepCard("Simpson's 1/3 Rule", n + ' intervals', '∫ f(x) dx ≈ <strong>' + fmtNum(res, 7) + '</strong>'));
    } catch (e) {
        setHtml('numIntegralSteps', stepCard('Integration Error', 'f(x)', escapeHtml(e.message), true));
    }
}

// 30. Taylor Series
function runTaylor() {
    var fn = valStr('tayFn', 'exp'), x = valNum('tayX', 0.5), terms = Math.max(1, Math.min(20, Math.floor(valNum('tayN', 6))));
    var approx = 0, exact = 0, fact = 1;
    if (fn === 'exp') {
        exact = Math.exp(x);
        for (var i = 0; i < terms; i++) { if (i > 0) fact *= i; approx += Math.pow(x, i) / fact; }
    } else if (fn === 'sin') {
        exact = Math.sin(x);
        for (var j = 0; j < terms; j++) {
            var p = 2 * j + 1, f = 1;
            for (var q = 2; q <= p; q++) f *= q;
            approx += (j % 2 === 0 ? 1 : -1) * Math.pow(x, p) / f;
        }
    } else if (fn === 'cos') {
        exact = Math.cos(x);
        for (var c = 0; c < terms; c++) {
            var p2 = 2 * c, f2 = 1;
            for (var q2 = 2; q2 <= p2; q2++) f2 *= q2;
            approx += (c % 2 === 0 ? 1 : -1) * Math.pow(x, p2) / f2;
        }
    } else {
        if (x <= -1) { setHtml('taylorSteps', stepCard('Domain Error', 'x > -1', 'ln(1+x) requires x > -1.', true)); return; }
        exact = Math.log1p(x);
        for (var k = 1; k <= terms; k++) approx += (k % 2 === 1 ? 1 : -1) * Math.pow(x, k) / k;
    }
    setHtml('taylorSteps',
        stepCard('Maclaurin Approx', terms + ' terms', 'Approx = <strong>' + fmtNum(approx, 8) + '</strong><br>Exact = ' + fmtNum(exact, 8)) +
        stepCard('Absolute Error', '|Exact - Approx|', Math.abs(exact - approx).toExponential(3))
    );
}

// 31. 2D Line & Distance
function runCoord2d() {
    var x1 = valNum('c2x1', 0), y1 = valNum('c2y1', 0), x2 = valNum('c2x2', 0), y2 = valNum('c2y2', 0);
    var dist = Math.hypot(x2 - x1, y2 - y1);
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var eq = Math.abs(x2 - x1) < 1e-12 ? ('Vertical: x = ' + fmtNum(x1, 3)) :
        ('y = ' + fmtNum((y2 - y1) / (x2 - x1), 4) + 'x + ' + fmtNum(y1 - ((y2 - y1) / (x2 - x1)) * x1, 4));
    var ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    setHtml('coord2dSteps',
        stepCard('Distance & Midpoint', '2D Segment', 'd = <strong>' + fmtNum(dist, 4) + '</strong> | Midpoint: (' + fmtNum(mx, 3) + ', ' + fmtNum(my, 3) + ')') +
        stepCard('Line Equation & Angle', 'y = mx + b', eq + ' | Angle = ' + fmtNum(ang, 2) + '°')
    );
}

// 32. Circle Equation
function runCircleEq() {
    var h = valNum('ceH', 0), k = valNum('ceK', 0), r = valNum('ceR', 0);
    if (r <= 0) { setHtml('circleEqSteps', stepCard('Error', 'r > 0', 'Radius must be positive.', true)); return; }
    var D = -2 * h, E = -2 * k, F = h * h + k * k - r * r;
    setHtml('circleEqSteps',
        stepCard('Standard Form', '(x-h)²+(y-k)²=r²', '(x - ' + fmtNum(h, 2) + ')² + (y - ' + fmtNum(k, 2) + ')² = ' + fmtNum(r * r, 3)) +
        stepCard('General Form & Area', 'x²+y²+Dx+Ey+F=0', 'D=' + fmtNum(D, 2) + ', E=' + fmtNum(E, 2) + ', F=' + fmtNum(F, 2) + '<br>Area = ' + fmtNum(Math.PI * r * r, 3) + ' | C = ' + fmtNum(2 * Math.PI * r, 3))
    );
}

// 33. Roman Numerals
function runRomanNum() {
    var raw = valStr('romInput', '').trim().toUpperCase();
    var vals = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
    if (/^\d+$/.test(raw)) {
        var n = parseInt(raw, 10);
        if (n < 1 || n > 3999) { setHtml('romanNumSteps', stepCard('Range Error', '1–3999', 'Enter an integer from 1 to 3999.', true)); return; }
        var out = '';
        vals.forEach(function (pair) { while (n >= pair[0]) { out += pair[1]; n -= pair[0]; } });
        setHtml('romanNumSteps', stepCard('Integer → Roman', raw, '<strong>' + out + '</strong>'));
    } else if (/^[MDCLXVI]+$/.test(raw)) {
        var map = { I:1, V:5, X:10, L:50, C:100, D:500, M:1000 }, total = 0;
        for (var i = 0; i < raw.length; i++) {
            var cur = map[raw[i]], nxt = map[raw[i + 1]] || 0;
            total += cur < nxt ? -cur : cur;
        }
        setHtml('romanNumSteps', stepCard('Roman → Integer', raw, '<strong>' + total + '</strong>'));
    } else {
        setHtml('romanNumSteps', stepCard('Invalid Input', 'Roman/Int', 'Enter 1–3999 or valid Roman letters (I,V,X,L,C,D,M).', true));
    }
}

// =========================================================================
// CATEGORY 3: PHYSICS & ASTRONOMY (34..53)
// =========================================================================

// 34. Projectile
function runProjectile() {
    var v = valNum('projV', 0), ang = valNum('projAngle', 0), g = valNum('projG', 9.81);
    if (!(g > 0)) { setHtml('projectileSteps', stepCard('Error', 'g > 0', 'Gravity g must be positive.', true)); return; }
    var rad = ang * Math.PI / 180, vx = v * Math.cos(rad), vy = v * Math.sin(rad);
    var tof = (2 * vy) / g, hMax = (vy * vy) / (2 * g), range = vx * tof;
    setHtml('projectileSteps',
        stepCard('Velocity Components', 'vₓ, vᵧ', 'vₓ = ' + fmtNum(vx, 3) + ' m/s | vᵧ = ' + fmtNum(vy, 3) + ' m/s') +
        stepCard('Time of Flight & Height', 'T & H_max', 'T = ' + fmtNum(tof, 3) + ' s | H_max = ' + fmtNum(hMax, 3) + ' m') +
        stepCard('Horizontal Range', 'R = vₓ·T', 'Range = <strong>' + fmtNum(range, 3) + ' m</strong>')
    );
}

// 35. Optics & Snell
function runOptics() {
    var f = valNum('optF', 0), doDist = valNum('optDo', 0), n1 = valNum('optN1', 1), n2 = valNum('optN2', 1.5);
    var th1 = valNum('optTh1', 0) * Math.PI / 180;
    if (f === 0 || doDist === 0 || n2 <= 0) {
        setHtml('opticsSteps', stepCard('Error', 'Non-Zero', 'f, dₒ, and n₂ must be non-zero (n₂ > 0).', true)); return;
    }
    var di = Math.abs(doDist - f) < 1e-12 ? Infinity : 1 / ((1 / f) - (1 / doDist));
    var mag = isFinite(di) ? -di / doDist : Infinity;
    var sin2 = (n1 / n2) * Math.sin(th1);
    var snell = Math.abs(sin2) <= 1 ? fmtNum(Math.asin(sin2) * 180 / Math.PI, 2) + '°' : 'Total Internal Reflection!';
    setHtml('opticsSteps',
        stepCard('Image Distance (dᵢ)', 'Thin Lens', isFinite(di) ? fmtNum(di, 3) + ' cm (' + (di > 0 ? 'Real' : 'Virtual') + ')' : 'At Infinity') +
        stepCard('Magnification (M)', '-dᵢ / dₒ', isFinite(mag) ? fmtNum(mag, 3) + '× (' + (mag < 0 ? 'Inverted' : 'Upright') + ')' : 'Infinite') +
        stepCard("Snell's Law", 'n₁sinθ₁ = n₂sinθ₂', 'θ₂ = <strong>' + snell + '</strong>')
    );
}

// 36. Waves & Sound
function runWaves() {
    var f = valNum('wavF', 0), v = valNum('wavV', 0), vs = valNum('wavVs', 0);
    if (!(f > 0) || !(v > 0)) { setHtml('wavesSteps', stepCard('Error', 'f, v > 0', 'Frequency and wave speed must be > 0.', true)); return; }
    var lam = v / f, T = 1 / f, E = 6.62607015e-34 * f;
    var dApp = v > vs ? fmtNum(f * v / (v - vs), 2) + ' Hz' : 'Sonic Boom!';
    var dRec = (v + vs) > 0 ? fmtNum(f * v / (v + vs), 2) + ' Hz' : 'Undefined';
    setHtml('wavesSteps',
        stepCard('Wavelength & Period', 'λ = v/f', 'λ = ' + fmtNum(lam, 4) + ' m | T = ' + T.toExponential(3) + ' s') +
        stepCard('Photon Energy', 'E = hf', E.toExponential(4) + ' J') +
        stepCard('Doppler Shift', 'Approach / Recede', 'App: ' + dApp + ' | Rec: ' + dRec)
    );
}

// 37. Thermo & Carnot
function runThermo() {
    var n = valNum('thN', 0), Th = valNum('thTh', 0), V = valNum('thV', 0), Tc = valNum('thTc', 0);
    if (!(V > 0) || !(Th > 0)) { setHtml('thermoSteps', stepCard('Error', 'V, T_hot > 0', 'Volume and hot temp (K) must be > 0.', true)); return; }
    var P = (n * 0.082057 * Th) / V;
    var eff = (1 - Tc / Th) * 100;
    setHtml('thermoSteps',
        stepCard('Ideal Gas Pressure', 'P = nRT/V', 'P = <strong>' + fmtNum(P, 4) + ' atm</strong> (' + fmtNum(P * 101.325, 2) + ' kPa)') +
        stepCard('Carnot Max Efficiency', '1 - T_c/T_h', 'η = <strong>' + fmtNum(eff, 2) + '%</strong>')
    );
}

// 38. Gravity & Orbits
function runGravity() {
    var M = valNum('gravM', 0), r = valNum('gravR', 0), G = 6.67430e-11;
    if (!(M > 0) || !(r > 0)) { setHtml('gravitySteps', stepCard('Error', 'M, r > 0', 'Mass and radius must be > 0.', true)); return; }
    var vOrb = Math.sqrt(G * M / r), vEsc = Math.SQRT2 * vOrb, gLoc = G * M / (r * r), period = (2 * Math.PI * r) / vOrb;
    setHtml('gravitySteps',
        stepCard('Orbital & Escape Speed', 'v_orb & v_esc', 'v_orb = ' + fmtNum(vOrb / 1000, 3) + ' km/s | v_esc = ' + fmtNum(vEsc / 1000, 3) + ' km/s') +
        stepCard('Local g & Period', 'g & T', 'g = ' + fmtNum(gLoc, 3) + ' m/s² | T = ' + fmtNum(period / 60, 2) + ' min')
    );
}

// 39. Special Relativity
function runRelativity() {
    var beta = Math.min(0.999999, Math.max(0, valNum('relBeta', 0))), t0 = valNum('relTime', 0);
    var gamma = 1 / Math.sqrt(1 - beta * beta);
    setHtml('relativitySteps',
        stepCard('Lorentz Factor (γ)', '1/√(1-β²)', 'γ = <strong>' + fmtNum(gamma, 6) + '</strong>') +
        stepCard('Time Dilation & Length', 'Δt = γΔt₀', 'Δt = ' + fmtNum(gamma * t0, 4) + ' yrs | L/L₀ = ' + fmtNum(100 / gamma, 3) + '%')
    );
}

// 40. Pendulum & Spring SHM
function runPendulum() {
    var L = valNum('penL', 0), m = valNum('penM', 0), k = valNum('penK', 0);
    if (L < 0 || m < 0 || !(k > 0)) { setHtml('pendulumSteps', stepCard('Error', 'L,m≥0, k>0', 'Ensure valid positive parameters.', true)); return; }
    var Tp = 2 * Math.PI * Math.sqrt(L / 9.80665), Ts = 2 * Math.PI * Math.sqrt(m / k);
    setHtml('pendulumSteps',
        stepCard('Simple Pendulum', '2π√(L/g)', 'T = ' + fmtNum(Tp, 4) + ' s | f = ' + (Tp > 0 ? fmtNum(1 / Tp, 4) : '∞') + ' Hz') +
        stepCard('Spring-Mass', '2π√(m/k)', 'T = ' + fmtNum(Ts, 4) + ' s | f = ' + (Ts > 0 ? fmtNum(1 / Ts, 4) : '∞') + ' Hz')
    );
}

// 41. Fluids
function runFluid() {
    var rho = valNum('flRho', 0), h = valNum('flH', 0), v = valNum('flV', 0);
    var pGauge = rho * 9.80665 * h, pDyn = 0.5 * rho * v * v, vEff = h >= 0 ? Math.sqrt(2 * 9.80665 * h) : NaN;
    setHtml('fluidSteps',
        stepCard('Hydrostatic Pressure', 'ρgh', fmtNum(pGauge / 1000, 3) + ' kPa (' + fmtNum(pGauge / 101325, 3) + ' atm)') +
        stepCard('Dynamic & Torricelli', '½ρv² & √(2gh)', 'P_dyn = ' + fmtNum(pDyn, 2) + ' Pa | v_eff = ' + (isNaN(vEff) ? 'N/A' : fmtNum(vEff, 3) + ' m/s'))
    );
}

// 42. Nuclear Decay
function runNuclear() {
    var N0 = valNum('nucN0', 0), half = valNum('nucHalf', 0), t = valNum('nucT', 0);
    if (!(half > 0) || !(N0 > 0)) { setHtml('nuclearSteps', stepCard('Error', 'N₀, t½ > 0', 'Initial mass and half-life must be > 0.', true)); return; }
    var lam = Math.LN2 / half, Nt = N0 * Math.exp(-lam * t);
    setHtml('nuclearSteps',
        stepCard('Decay Constant (λ)', 'ln(2)/t½', 'λ = ' + fmtNum(lam, 6)) +
        stepCard('Remaining Mass N(t)', 'N₀e^(-λt)', 'N(' + t + ') = <strong>' + fmtNum(Nt, 4) + ' g</strong> (' + fmtNum((Nt / N0) * 100, 2) + '%)')
    );
}

// 43. Astrophysics
function runAstro() {
    var sm = valNum('astMass', 0), T = valNum('astTemp', 0);
    if (sm < 0 || !(T > 0)) { setHtml('astroSteps', stepCard('Error', 'M≥0, T>0', 'Temperature must be positive Kelvin.', true)); return; }
    var Rs = (2 * 6.67430e-11 * sm * 1.98847e30) / Math.pow(299792458, 2);
    var lamNm = (2.89777e-3 / T) * 1e9;
    setHtml('astroSteps',
        stepCard('Schwarzschild Radius', '2GM/c²', 'R_s = <strong>' + fmtNum(Rs / 1000, 3) + ' km</strong>') +
        stepCard("Wien's Peak Wavelength", 'b / T', 'λ_max = <strong>' + fmtNum(lamNm, 2) + ' nm</strong>')
    );
}

// 44. Coulomb Law
function runCoulomb() {
    var q1 = valNum('colQ1', 0) * 1e-6, q2 = valNum('colQ2', 0) * 1e-6, r = valNum('colR', 0);
    if (!(r > 0)) { setHtml('coulombSteps', stepCard('Error', 'r > 0', 'Distance r must be positive.', true)); return; }
    var k = 8.98755e9, F = (k * Math.abs(q1 * q2)) / (r * r), E = (k * Math.abs(q1)) / (r * r), U = (k * q1 * q2) / r;
    setHtml('coulombSteps',
        stepCard('Electrostatic Force', 'k|q₁q₂|/r²', 'F = <strong>' + fmtNum(F, 4) + ' N</strong> (' + (q1 * q2 < 0 ? 'Attractive' : 'Repulsive') + ')') +
        stepCard('Field & Potential Energy', 'E₁ & U', 'E₁ = ' + fmtNum(E, 2) + ' N/C | U = ' + fmtNum(U, 5) + ' J')
    );
}

// 45. Capacitor
function runCapacitor() {
    var C = valNum('capC', 0) * 1e-6, V = valNum('capV', 0);
    var Q = C * V, E = 0.5 * C * V * V;
    setHtml('capacitorSteps',
        stepCard('Stored Charge (Q)', 'Q = CV', 'Q = ' + fmtNum(Q * 1000, 4) + ' mC (' + Q.toExponential(3) + ' C)') +
        stepCard('Stored Energy (E)', '½CV²', 'E = <strong>' + fmtNum(E * 1000, 4) + ' mJ</strong> (' + fmtNum(E, 6) + ' J)')
    );
}

// 46. Lorentz Magnetic Force
function runMagnetic() {
    var q = valNum('magQ', 0) * 1e-6, v = valNum('magV', 0), B = valNum('magB', 0), th = valNum('magTh', 90) * Math.PI / 180;
    var F = Math.abs(q) * v * B * Math.abs(Math.sin(th));
    setHtml('magneticSteps', stepCard('Magnetic Lorentz Force', '|q|vBsinθ', 'F = <strong>' + F.toExponential(4) + ' N</strong>'));
}

// 47. Work & Power
function runWorkPower() {
    var F = valNum('wpF', 0), d = valNum('wpD', 0), th = valNum('wpTh', 0) * Math.PI / 180, t = valNum('wpT', 0);
    if (!(t > 0)) { setHtml('workPowerSteps', stepCard('Error', 't > 0', 'Time must be positive.', true)); return; }
    var W = F * d * Math.cos(th), P = W / t;
    setHtml('workPowerSteps',
        stepCard('Work Done (W)', 'Fd·cosθ', 'W = <strong>' + fmtNum(W, 3) + ' J</strong>') +
        stepCard('Power (P)', 'W / t', 'P = ' + fmtNum(P, 3) + ' W (' + fmtNum(P / 745.7, 4) + ' hp)')
    );
}

// 48. 1D Collision
function runCollision() {
    var m1 = valNum('clM1', 0), v1 = valNum('clV1', 0), m2 = valNum('clM2', 0), v2 = valNum('clV2', 0);
    var M = m1 + m2;
    if (!(m1 > 0) || !(m2 > 0)) { setHtml('collisionSteps', stepCard('Error', 'm₁, m₂ > 0', 'Masses must be positive.', true)); return; }
    var v1f = ((m1 - m2) * v1 + 2 * m2 * v2) / M;
    var v2f = ((m2 - m1) * v2 + 2 * m1 * v1) / M;
    var vInel = (m1 * v1 + m2 * v2) / M;
    setHtml('collisionSteps',
        stepCard('Elastic Collision', 'Final v₁′, v₂′', 'v₁′ = <strong>' + fmtNum(v1f, 3) + '</strong> m/s | v₂′ = <strong>' + fmtNum(v2f, 3) + '</strong> m/s') +
        stepCard('Perfectly Inelastic', 'Stuck Together', 'v_f = ' + fmtNum(vInel, 3) + ' m/s')
    );
}

// 49. Torque
function runTorque() {
    var r = valNum('tqR', 0), F = valNum('tqF', 0), th = valNum('tqTh', 90) * Math.PI / 180;
    var tau = r * F * Math.sin(th);
    setHtml('torqueSteps', stepCard('Torque (τ)', 'rF·sinθ', 'τ = <strong>' + fmtNum(tau, 4) + ' N·m</strong> (' + fmtNum(tau * 0.737562, 4) + ' lb·ft)'));
}

// 50. Buoyancy
function runBuoyancy() {
    var rhoF = valNum('buRhoF', 0), rhoO = valNum('buRhoO', 0), V = valNum('buV', 0), g = 9.80665;
    if (!(rhoF > 0) || !(V > 0)) { setHtml('buoyancySteps', stepCard('Error', 'ρ_f, V > 0', 'Fluid density and volume must be > 0.', true)); return; }
    var Fb = rhoF * g * V, W = rhoO * g * V, subPct = Math.min(100, Math.max(0, (rhoO / rhoF) * 100));
    setHtml('buoyancySteps',
        stepCard('Forces', 'F_b vs Weight', 'Buoyant F_b = ' + fmtNum(Fb, 2) + ' N | Weight W = ' + fmtNum(W, 2) + ' N') +
        stepCard('Status', rhoO < rhoF ? 'Floats 🌊' : (rhoO > rhoF ? 'Sinks ⬇️' : 'Neutral'), 'Submerged: <strong>' + fmtNum(subPct, 2) + '%</strong>')
    );
}

// 51. Blackbody Radiation
function runBlackbody() {
    var T = valNum('bbT', 0), A = valNum('bbA', 0), eps = Math.max(0, Math.min(1, valNum('bbE', 1)));
    var sigma = 5.670374419e-8;
    var P = eps * sigma * A * Math.pow(T, 4);
    setHtml('blackbodySteps', stepCard('Radiated Power', 'ε·σ·A·T⁴', 'P = <strong>' + fmtNum(P, 3) + ' W</strong> (' + fmtNum(P / 1000, 3) + ' kW)'));
}

// 52. Kepler's 3rd Law
function runKepler() {
    var a = valNum('kepA', 0);
    if (!(a > 0)) { setHtml('keplerSteps', stepCard('Error', 'a > 0', 'Semi-major axis (AU) must be positive.', true)); return; }
    var T = Math.pow(a, 1.5);
    setHtml('keplerSteps',
        stepCard('Orbital Period', 'T = a^1.5', 'T = <strong>' + fmtNum(T, 4) + ' years</strong> (' + fmtNum(T * 365.25, 1) + ' days)') +
        stepCard('Mean Distance', '1 AU ≈ 1.496×10⁸ km', (a * 1.495978707e8 / 1e6).toFixed(2) + ' million km')
    );
}

// 53. de Broglie Wavelength
function runDeBroglie() {
    var m = valNum('dbM', 0), v = valNum('dbV', 0), h = 6.62607015e-34;
    if (!(m > 0) || !(v > 0)) { setHtml('deBroglieSteps', stepCard('Error', 'm, v > 0', 'Mass and velocity must be positive.', true)); return; }
    var lam = h / (m * v);
    setHtml('deBroglieSteps', stepCard('de Broglie Wavelength', 'λ = h / (mv)', 'λ = <strong>' + lam.toExponential(4) + ' m</strong> (' + (lam * 1e9).toExponential(3) + ' nm)'));
}

// =========================================================================
// CATEGORY 4: ENGINEERING & ELECTRONICS (54..69)
// =========================================================================

// 54. Ohm's Law
function runOhms() {
    var V = valNum('ohmV', 0), R = valNum('ohmR', 0);
    if (R === 0) { setHtml('ohmsSteps', stepCard('Short Circuit', 'R = 0 Ω', 'Resistance cannot be zero.', true)); return; }
    var I = V / R, P = V * I;
    setHtml('ohmsSteps',
        stepCard('Current (I)', 'V / R', 'I = <strong>' + fmtNum(I, 4) + ' A</strong> (' + fmtNum(I * 1000, 2) + ' mA)') +
        stepCard('Power & 1h Energy', 'V × I', 'P = ' + fmtNum(P, 3) + ' W | Energy = ' + fmtNum(P, 3) + ' Wh')
    );
}

// 55. Resistors
function runResistors() {
    var vals = parseNumberList(valStr('resList', '')).filter(function (x) { return x > 0; });
    if (!vals.length) { setHtml('resistorsSteps', stepCard('Error', 'Invalid R', 'Enter positive values separated by commas.', true)); return; }
    var rS = vals.reduce(function (a, b) { return a + b; }, 0);
    var rP = 1 / vals.reduce(function (a, b) { return a + 1 / b; }, 0);
    setHtml('resistorsSteps',
        stepCard('Series Equivalent', 'Σ Rᵢ', 'R_series = <strong>' + fmtNum(rS, 3) + ' Ω</strong>') +
        stepCard('Parallel Equivalent', '(Σ 1/Rᵢ)⁻¹', 'R_parallel = <strong>' + fmtNum(rP, 3) + ' Ω</strong>')
    );
}

// 56. RC / RL / LC
function runRcCircuit() {
    var R = valNum('rcR', 0), C = valNum('rcC', 0) * 1e-6, L = valNum('rcL', 0) * 1e-3;
    if (!(R > 0) || !(C > 0) || !(L > 0)) { setHtml('rcCircuitSteps', stepCard('Error', 'R,C,L > 0', 'All components must be > 0.', true)); return; }
    var tauRC = R * C, tauRL = L / R, fc = 1 / (2 * Math.PI * tauRC), f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    setHtml('rcCircuitSteps',
        stepCard('RC & RL Time Constants', 'τ = RC , L/R', 'τ_RC = ' + fmtNum(tauRC * 1000, 4) + ' ms | τ_RL = ' + fmtNum(tauRL * 1e6, 2) + ' µs') +
        stepCard('Cutoff & LC Resonance', 'f_c & f₀', 'f_c = ' + fmtNum(fc, 2) + ' Hz | f₀ = <strong>' + fmtNum(f0, 2) + ' Hz</strong>')
    );
}

// 57. Beam Load
function runBeam() {
    var L = valNum('beamL', 0), P = valNum('beamP', 0), R = P / 2, M = (P * L) / 4;
    setHtml('beamSteps',
        stepCard('Reactions & Shear', 'P / 2', 'R_A = R_B = ' + fmtNum(R, 3) + ' kN | V_max = ' + fmtNum(R, 3) + ' kN') +
        stepCard('Max Bending Moment', 'PL / 4', 'M_max = <strong>' + fmtNum(M, 3) + ' kN·m</strong>')
    );
}

// 58. dB & Signal
function runDbGain() {
    var ratio = valNum('dbRatio', 0), freqMHz = valNum('dbFreq', 0);
    var dbStr = ratio > 0 ? ('Power: ' + fmtNum(10 * Math.log10(ratio), 3) + ' dB | Voltage: ' + fmtNum(20 * Math.log10(ratio), 3) + ' dB') : 'Ratio must be > 0';
    var lamStr = freqMHz > 0 ? (fmtNum(299792458 / (freqMHz * 1e6), 4) + ' m') : 'Freq must be > 0';
    setHtml('dbGainSteps', stepCard('Decibel Gain', 'log₁₀', dbStr) + stepCard('RF Wavelength', 'c / f', lamStr));
}

// 59. Logic Gates
function runLogicGates() {
    var a = Number(valStr('lgA', '1')), b = Number(valStr('lgB', '0')), gate = valStr('lgGate', 'ALL');
    var res = { AND: a & b, OR: a | b, XOR: a ^ b, NAND: (a & b) ? 0 : 1, NOR: (a | b) ? 0 : 1, XNOR: (a ^ b) ? 0 : 1 };
    if (gate === 'ALL') {
        setHtml('logicGatesSteps', stepCard('Inputs A=' + a + ', B=' + b, 'All 6 Gates',
            Object.keys(res).map(function (k) { return k + ': <strong>' + res[k] + '</strong>'; }).join(' | ')));
    } else {
        setHtml('logicGatesSteps', stepCard(gate + ' Gate', 'A=' + a + ', B=' + b, 'Output = <strong>' + res[gate] + '</strong>'));
    }
}

// 60. Voltage Divider
function runVoltDivider() {
    var vin = valNum('vdVin', 0), r1 = valNum('vdR1', 0), r2 = valNum('vdR2', 0);
    if (!(r1 + r2 > 0)) { setHtml('voltDividerSteps', stepCard('Error', 'R₁+R₂ > 0', 'Total resistance must be > 0.', true)); return; }
    var vout = vin * (r2 / (r1 + r2)), I = vin / (r1 + r2);
    setHtml('voltDividerSteps',
        stepCard('Output Voltage', 'V_in·R₂/(R₁+R₂)', 'V_out = <strong>' + fmtNum(vout, 4) + ' V</strong>') +
        stepCard('Current & Dissipation', 'I & P', 'I = ' + fmtNum(I * 1000, 3) + ' mA | P = ' + fmtNum(vin * I * 1000, 2) + ' mW')
    );
}

// 61. LED Resistor
function runLedResistor() {
    var vs = valNum('ledVs', 0), vf = valNum('ledVf', 0), iMa = valNum('ledI', 0);
    if (!(iMa > 0) || vs <= vf) { setHtml('ledResistorSteps', stepCard('Error', 'V_s > V_f, I > 0', 'Supply voltage must exceed LED forward voltage.', true)); return; }
    var R = (vs - vf) / (iMa / 1000), P = (vs - vf) * (iMa / 1000);
    setHtml('ledResistorSteps',
        stepCard('Exact Series Resistor', '(V_s - V_f) / I', 'R = <strong>' + fmtNum(R, 1) + ' Ω</strong>') +
        stepCard('Power Rating', 'P = (V_s - V_f)·I', 'P = ' + fmtNum(P * 1000, 1) + ' mW (use ≥ ' + (P > 0.25 ? '0.5W' : '0.25W') + ')')
    );
}

// 62. AC RLC Impedance
function runAcImpedance() {
    var R = valNum('acR', 0), L = valNum('acL', 0) * 1e-3, C = valNum('acC', 0) * 1e-6, f = valNum('acF', 0);
    if (!(f > 0) || !(C > 0)) { setHtml('acImpedanceSteps', stepCard('Error', 'f, C > 0', 'Frequency and capacitance must be > 0.', true)); return; }
    var XL = 2 * Math.PI * f * L, XC = 1 / (2 * Math.PI * f * C), X = XL - XC;
    var Z = Math.hypot(R, X), phase = Math.atan2(X, R) * 180 / Math.PI, pf = Z > 0 ? R / Z : 1;
    setHtml('acImpedanceSteps',
        stepCard('Reactances', 'X_L & X_C', 'X_L = ' + fmtNum(XL, 2) + ' Ω | X_C = ' + fmtNum(XC, 2) + ' Ω') +
        stepCard('Impedance & Phase', '|Z|, φ, PF', '|Z| = <strong>' + fmtNum(Z, 2) + ' Ω</strong> | φ = ' + fmtNum(phase, 2) + '° | PF = ' + fmtNum(pf, 3))
    );
}

// 63. Transformer
function runTransformer() {
    var vp = valNum('trVp', 0), np = valNum('trNp', 0), ns = valNum('trNs', 0);
    if (!(np > 0) || !(ns > 0)) { setHtml('transformerSteps', stepCard('Error', 'N > 0', 'Turn counts must be positive.', true)); return; }
    var vs = vp * (ns / np), kind = ns > np ? 'Step-Up ⬆️' : (ns < np ? 'Step-Down ⬇️' : 'Isolation 1:1');
    setHtml('transformerSteps', stepCard('Secondary Voltage', kind, 'V_s = <strong>' + fmtNum(vs, 3) + ' V</strong> | Ratio = ' + fmtNum(np / ns, 3) + ':1'));
}

// 64. Op-Amp Gain
function runOpAmp() {
    var rin = valNum('oaRin', 0), rf = valNum('oaRf', 0), vin = valNum('oaVin', 0);
    if (!(rin > 0)) { setHtml('opAmpSteps', stepCard('Error', 'R_in > 0', 'Input resistor must be > 0.', true)); return; }
    var gInv = -rf / rin, gNon = 1 + rf / rin;
    setHtml('opAmpSteps',
        stepCard('Inverting Mode', '-R_f / R_in', 'Gain = ' + fmtNum(gInv, 3) + '× | V_out = ' + fmtNum(gInv * vin, 3) + ' V') +
        stepCard('Non-Inverting Mode', '1 + R_f / R_in', 'Gain = ' + fmtNum(gNon, 3) + '× | V_out = ' + fmtNum(gNon * vin, 3) + ' V')
    );
}

// 65. Battery Life
function runBatteryLife() {
    var cap = valNum('batCap', 0), load = valNum('batLoad', 0), eff = Math.max(0.1, Math.min(1, valNum('batEff', 85) / 100));
    if (!(load > 0)) { setHtml('batteryLifeSteps', stepCard('Error', 'Load > 0', 'Load current must be > 0 mA.', true)); return; }
    var hrs = (cap / load) * eff;
    setHtml('batteryLifeSteps', stepCard('Estimated Runtime', eff * 100 + '% derated', '<strong>' + fmtNum(hrs, 2) + ' hours</strong> (' + fmtNum(hrs / 24, 2) + ' days)'));
}

// 66. Wire Resistance
function runAwgWire() {
    var L = valNum('awgL', 0), A = valNum('awgA', 0) * 1e-6, I = valNum('awgI', 0);
    if (!(A > 0)) { setHtml('awgWireSteps', stepCard('Error', 'A > 0', 'Cross-section area must be > 0.', true)); return; }
    var rCu = 1.68e-8 * L / A, rAl = 2.82e-8 * L / A;
    setHtml('awgWireSteps',
        stepCard('Copper Wire', 'ρ = 1.68e-8 Ω·m', 'R = ' + fmtNum(rCu, 4) + ' Ω | 2-way V-drop = <strong>' + fmtNum(2 * I * rCu, 3) + ' V</strong>') +
        stepCard('Aluminum Wire', 'ρ = 2.82e-8 Ω·m', 'R = ' + fmtNum(rAl, 4) + ' Ω | 2-way V-drop = ' + fmtNum(2 * I * rAl, 3) + ' V')
    );
}

// 67. Stress & Strain
function runStressStrain() {
    var F = valNum('ssF', 0) * 1000, A = valNum('ssA', 0) * 1e-6, L = valNum('ssL', 0), E = valNum('ssE', 0) * 1e9;
    if (!(A > 0) || !(E > 0)) { setHtml('stressStrainSteps', stepCard('Error', 'A, E > 0', 'Area and modulus must be > 0.', true)); return; }
    var sig = F / A, eps = sig / E, dL = eps * L;
    setHtml('stressStrainSteps',
        stepCard('Axial Stress (σ)', 'F / A', 'σ = <strong>' + fmtNum(sig / 1e6, 3) + ' MPa</strong>') +
        stepCard('Strain & Elongation', 'ε = σ/E , ΔL', 'ε = ' + eps.toExponential(3) + ' | ΔL = ' + fmtNum(dL * 1000, 4) + ' mm')
    );
}

// 68. Reynolds Number
function runReynolds() {
    var rho = valNum('reRho', 0), v = valNum('reV', 0), D = valNum('reD', 0), mu = valNum('reMu', 0);
    if (!(mu > 0)) { setHtml('reynoldsSteps', stepCard('Error', 'µ > 0', 'Dynamic viscosity must be > 0.', true)); return; }
    var Re = (rho * v * D) / mu;
    var regime = Re < 2300 ? 'Laminar' : (Re <= 4000 ? 'Transitional' : 'Turbulent');
    setHtml('reynoldsSteps', stepCard('Reynolds Number', regime, 'Re = <strong>' + fmtNum(Re, 1) + '</strong> (' + regime + ' flow)'));
}

// 69. Fourier Heat Transfer
function runHeatTransfer() {
    var k = valNum('htK', 0), A = valNum('htA', 0), dT = valNum('htDT', 0), L = valNum('htL', 0);
    if (!(L > 0) || !(k > 0) || !(A > 0)) { setHtml('heatTransferSteps', stepCard('Error', 'k,A,L > 0', 'Parameters must be positive.', true)); return; }
    var Q = (k * A * dT) / L, Rth = L / (k * A);
    setHtml('heatTransferSteps', stepCard('Heat Transfer Rate', 'kAΔT/L', 'Q = <strong>' + fmtNum(Q, 3) + ' W</strong> | R_th = ' + fmtNum(Rth, 5) + ' K/W'));
}

// =========================================================================
// CATEGORY 5: CHEMISTRY & BIOLOGY (70..83)
// =========================================================================

// 70. Molarity
function runMolar() {
    var m = valNum('molMass', 0), mm = valNum('molMM', 0), V = valNum('molV', 0);
    if (!(mm > 0) || !(V > 0)) { setHtml('molarSteps', stepCard('Error', 'M, V > 0', 'Molar mass and volume must be > 0.', true)); return; }
    var n = m / mm, C = n / V;
    setHtml('molarSteps',
        stepCard('Moles (n)', 'm / M', 'n = ' + fmtNum(n, 5) + ' mol') +
        stepCard('Molarity (C)', 'n / V', 'C = <strong>' + fmtNum(C, 5) + ' mol/L (M)</strong>')
    );
}

// 71. pH & pOH
function runPhCalc() {
    var mode = valStr('phMode', 'ph'), val = valNum('phVal', NaN);
    var ph = mode === 'ph' ? val : (mode === 'h' ? (val > 0 ? -Math.log10(val) : NaN) : (val > 0 ? 14 + Math.log10(val) : NaN));
    if (isNaN(ph)) { setHtml('phCalcSteps', stepCard('Error', 'Invalid Input', 'Enter a valid pH or positive concentration.', true)); return; }
    var poh = 14 - ph;
    var nature = ph < 6.99 ? 'Acidic 🧪' : (ph > 7.01 ? 'Basic / Alkaline 🧼' : 'Neutral 💧');
    setHtml('phCalcSteps',
        stepCard('pH & pOH', nature, 'pH = <strong>' + fmtNum(ph, 3) + '</strong> | pOH = ' + fmtNum(poh, 3)) +
        stepCard('Ion Concentrations', '[H⁺] & [OH⁻]', '[H⁺] = ' + Math.pow(10, -ph).toExponential(3) + ' M | [OH⁻] = ' + Math.pow(10, -poh).toExponential(3) + ' M')
    );
}

// 72. Molar Mass Parser (Balanced-paren strict check + 60+ elements)
var ATOMIC_MASS = {
    H:1.008, He:4.0026, Li:6.94, Be:9.0122, B:10.81, C:12.011, N:14.007, O:15.999, F:18.998, Ne:20.18,
    Na:22.99, Mg:24.305, Al:26.982, Si:28.085, P:30.974, S:32.06, Cl:35.45, Ar:39.948, K:39.098, Ca:40.078,
    Sc:44.956, Ti:47.867, V:50.942, Cr:51.996, Mn:54.938, Fe:55.845, Co:58.933, Ni:58.693, Cu:63.546, Zn:65.38,
    Ga:69.723, Ge:72.63, As:74.922, Se:78.971, Br:79.904, Kr:83.798, Rb:85.468, Sr:87.62, Y:88.906, Zr:91.224,
    Mo:95.95, Ag:107.87, Cd:112.41, In:114.82, Sn:118.71, Sb:121.76, I:126.9, Xe:131.29, Cs:132.91, Ba:137.33,
    W:183.84, Pt:195.08, Au:196.97, Hg:200.59, Pb:207.2, Bi:208.98, Ra:226, U:238.03
};
function runChemBalance() {
    var f = valStr('chemFormula', '').trim();
    try {
        if (!f) throw new Error('Enter a chemical formula like H2SO4 or Ca(OH)2.');
        var stack = [{}], i = 0;
        while (i < f.length) {
            var ch = f[i];
            if (ch === '(') { stack.push({}); i++; }
            else if (ch === ')') {
                if (stack.length < 2) throw new Error('Mismatched closing parenthesis ")"');
                i++;
                var num = '';
                while (i < f.length && /\d/.test(f[i])) num += f[i++];
                var mult = num ? parseInt(num, 10) : 1;
                var top = stack.pop();
                var cur = stack[stack.length - 1];
                Object.keys(top).forEach(function (el) { cur[el] = (cur[el] || 0) + top[el] * mult; });
            } else if (/[A-Z]/.test(ch)) {
                var el = f[i++];
                while (i < f.length && /[a-z]/.test(f[i])) el += f[i++];
                var cntStr = '';
                while (i < f.length && /\d/.test(f[i])) cntStr += f[i++];
                var cnt = cntStr ? parseInt(cntStr, 10) : 1;
                if (!ATOMIC_MASS[el]) throw new Error('Unknown element: ' + el);
                var head = stack[stack.length - 1];
                head[el] = (head[el] || 0) + cnt;
            } else if (/\s/.test(ch)) {
                i++;
            } else {
                throw new Error('Unexpected character: "' + ch + '"');
            }
        }
        if (stack.length !== 1) throw new Error('Unclosed opening parenthesis "("');
        var counts = stack[0], total = 0;
        Object.keys(counts).forEach(function (el) { total += ATOMIC_MASS[el] * counts[el]; });
        if (total <= 0) throw new Error('No elements found');
        var bk = Object.keys(counts).map(function (el) {
            var mass = ATOMIC_MASS[el] * counts[el];
            return el + '×' + counts[el] + ': ' + fmtNum(mass, 3) + ' g/mol (' + fmtNum((mass / total) * 100, 1) + '%)';
        }).join('<br>');
        setHtml('chemBalanceSteps',
            stepCard('Total Molar Mass', escapeHtml(f), '<strong>' + fmtNum(total, 3) + ' g/mol</strong>') +
            stepCard('Elemental Breakdown', '% Mass', bk)
        );
    } catch (e) {
        setHtml('chemBalanceSteps', stepCard('Parse Error', 'Formula', escapeHtml(e.message), true));
    }
}

// 73. Nernst Equation
function runNernst() {
    var E0 = valNum('nerE0', 0), n = Math.max(1, valNum('nerN', 1)), Q = valNum('nerQ', 0);
    if (!(Q > 0)) { setHtml('nernstSteps', stepCard('Error', 'Q > 0', 'Reaction quotient Q must be > 0.', true)); return; }
    var E = E0 - (0.05916 / n) * Math.log10(Q);
    var dG = -n * 96.485 * E;
    setHtml('nernstSteps',
        stepCard('Cell Potential (E)', '298 K', 'E = <strong>' + fmtNum(E, 4) + ' V</strong>') +
        stepCard('Gibbs Energy (ΔG)', '-nFE', 'ΔG = ' + fmtNum(dG, 2) + ' kJ/mol (' + (dG < 0 ? 'Spontaneous ✅' : 'Non-spontaneous') + ')')
    );
}

// 74. DNA / RNA + Codon Translation
var CODON_TABLE = {
    AUG:'Met', UUU:'Phe', UUC:'Phe', UUA:'Leu', UUG:'Leu', CUU:'Leu', CUC:'Leu', CUA:'Leu', CUG:'Leu',
    AUU:'Ile', AUC:'Ile', AUA:'Ile', GUU:'Val', GUC:'Val', GUA:'Val', GUG:'Val',
    UCU:'Ser', UCC:'Ser', UCA:'Ser', UCG:'Ser', AGU:'Ser', AGC:'Ser',
    CCU:'Pro', CCC:'Pro', CCA:'Pro', CCG:'Pro', ACU:'Thr', ACC:'Thr', ACA:'Thr', ACG:'Thr',
    GCU:'Ala', GCC:'Ala', GCA:'Ala', GCG:'Ala', UAU:'Tyr', UAC:'Tyr',
    CAU:'His', CAC:'His', CAA:'Gln', CAG:'Gln', AAU:'Asn', AAC:'Asn', AAA:'Lys', AAG:'Lys',
    GAU:'Asp', GAC:'Asp', GAA:'Glu', GAG:'Glu', UGU:'Cys', UGC:'Cys', UGG:'Trp',
    CGU:'Arg', CGC:'Arg', CGA:'Arg', CGG:'Arg', AGA:'Arg', AGG:'Arg',
    GGU:'Gly', GGC:'Gly', GGA:'Gly', GGG:'Gly', UAA:'STOP', UAG:'STOP', UGA:'STOP'
};
function runDnaTool() {
    var seq = valStr('dnaSeq', '').toUpperCase().replace(/[^ATCG]/g, '');
    if (!seq) { setHtml('dnaToolSteps', stepCard('Error', 'A,T,C,G', 'Enter a valid DNA sequence.', true)); return; }
    var cmap = { A:'T', T:'A', C:'G', G:'C' };
    var comp = seq.split('').map(function (b) { return cmap[b]; }).join('');
    var mrna = seq.replace(/T/g, 'U');
    var gc = (seq.split('').filter(function (b) { return b === 'G' || b === 'C'; }).length / seq.length) * 100;
    var aa = [];
    for (var i = 0; i + 2 < mrna.length; i += 3) {
        var cod = mrna.slice(i, i + 3);
        aa.push(CODON_TABLE[cod] || '???');
    }
    setHtml('dnaToolSteps',
        stepCard('GC Content & Length', seq.length + ' bp', 'GC% = ' + fmtNum(gc, 2) + '% | AT% = ' + fmtNum(100 - gc, 2) + '%') +
        stepCard('Complement & mRNA', 'Coding → mRNA', 'Comp: ' + comp + '<br>mRNA: ' + mrna) +
        stepCard('Translated Protein', 'Codons', aa.join('-') || 'Need ≥ 3 bases')
    );
}

// 75. Michaelis-Menten
function runEnzyme() {
    var vmax = valNum('enzVmax', 0), km = valNum('enzKm', 0), S = valNum('enzS', 0);
    if (km + S <= 0) { setHtml('enzymeSteps', stepCard('Error', 'K_m+[S] > 0', 'Ensure K_m + [S] > 0.', true)); return; }
    var v = (vmax * S) / (km + S), sat = vmax > 0 ? (v / vmax) * 100 : 0;
    setHtml('enzymeSteps',
        stepCard('Velocity (v)', 'V_max[S]/(K_m+[S])', 'v = <strong>' + fmtNum(v, 4) + '</strong> (' + fmtNum(sat, 1) + '% saturation)') +
        stepCard('Lineweaver-Burk', '1/v & 1/[S]', '1/v = ' + (v > 0 ? fmtNum(1 / v, 5) : '∞') + ' | 1/[S] = ' + (S > 0 ? fmtNum(1 / S, 5) : '∞'))
    );
}

// 76. Dilution
function runDilution() {
    var c1 = valNum('dilC1', 0), c2 = valNum('dilC2', 0), v2 = valNum('dilV2', 0);
    if (!(c1 > 0) || c2 < 0 || c2 > c1) { setHtml('dilutionSteps', stepCard('Error', '0 ≤ C₂ ≤ C₁', 'Stock C₁ must be ≥ target C₂ > 0.', true)); return; }
    var v1 = (c2 * v2) / c1;
    setHtml('dilutionSteps', stepCard('Dilution Recipe', 'C₁V₁ = C₂V₂', 'Add <strong>' + fmtNum(v1, 2) + ' mL</strong> stock + <strong>' + fmtNum(v2 - v1, 2) + ' mL</strong> solvent'));
}

// 77. STP Gas Stoichiometry
function runGasStoich() {
    var n = valNum('gsN', 0), mm = valNum('gsM', 0);
    var vol = n * 22.414, mass = n * mm, dens = vol > 0 ? mass / vol : 0;
    setHtml('gasStoichSteps',
        stepCard('Volume at STP', '22.414 L/mol', 'V = <strong>' + fmtNum(vol, 3) + ' L</strong>') +
        stepCard('Mass & Density', 'm & ρ', 'm = ' + fmtNum(mass, 3) + ' g | ρ = ' + fmtNum(dens, 4) + ' g/L')
    );
}

// 78. Arrhenius
function runArrhenius() {
    var A = valNum('arrA', 0), Ea = valNum('arrEa', 0) * 1000, T = valNum('arrT', 0);
    if (!(T > 0)) { setHtml('arrheniusSteps', stepCard('Error', 'T > 0', 'Temperature (K) must be positive.', true)); return; }
    var k = A * Math.exp(-Ea / (8.31446 * T));
    setHtml('arrheniusSteps', stepCard('Rate Constant (k)', 'A·e^(-Ea/RT)', 'k = <strong>' + k.toExponential(4) + '</strong>'));
}

// 79. Buffer pH
function runBufferPh() {
    var pka = valNum('bufPka', 0), base = valNum('bufBase', 0), acid = valNum('bufAcid', 0);
    if (!(base > 0) || !(acid > 0)) { setHtml('bufferPhSteps', stepCard('Error', '[A⁻],[HA] > 0', 'Concentrations must be positive.', true)); return; }
    var ph = pka + Math.log10(base / acid);
    setHtml('bufferPhSteps', stepCard('Buffer pH', 'Henderson-Hasselbalch', 'pH = <strong>' + fmtNum(ph, 3) + '</strong> (ratio = ' + fmtNum(base / acid, 3) + ')'));
}

// 80. Bio Half-Life
function runHalfLifeBio() {
    var dose = valNum('hlDose', 0), half = valNum('hlTime', 0), elap = valNum('hlElap', 0);
    if (!(half > 0) || dose < 0) { setHtml('halfLifeBioSteps', stepCard('Error', 't½ > 0', 'Half-life must be positive.', true)); return; }
    var rem = dose * Math.pow(0.5, elap / half);
    var cleared = dose > 0 ? ((dose - rem) / dose) * 100 : 0;
    setHtml('halfLifeBioSteps', stepCard('Elimination Estimate', 't½ model', 'Remaining: <strong>' + fmtNum(rem, 2) + ' mg</strong> | Cleared: ' + fmtNum(cleared, 1) + '%'));
}

// 81. Punnett Square
function runPunnett() {
    var p1 = valStr('punP1', 'Aa').trim(), p2 = valStr('punP2', 'Aa').trim();
    if (p1.length !== 2 || p2.length !== 2) { setHtml('punnettSteps', stepCard('Error', '2 Alleles', 'Enter 2-letter genotypes like Aa or Bb.', true)); return; }
    var norm = function (a, b) {
        var pair = [a, b].sort(function (x, y) {
            if (x.toUpperCase() === y.toUpperCase()) return x < y ? -1 : (x > y ? 1 : 0);
            return x.toUpperCase() < y.toUpperCase() ? -1 : 1;
        });
        return pair.join('');
    };
    var cells = [
        [norm(p1[0], p2[0]), norm(p1[0], p2[1])],
        [norm(p1[1], p2[0]), norm(p1[1], p2[1])]
    ];
    var counts = {};
    cells.flat().forEach(function (g) { counts[g] = (counts[g] || 0) + 1; });
    var table = '<table class="punnett-table"><tr><th>×</th><th>' + escapeHtml(p2[0]) + '</th><th>' + escapeHtml(p2[1]) + '</th></tr>' +
        '<tr><th>' + escapeHtml(p1[0]) + '</th><td>' + escapeHtml(cells[0][0]) + '</td><td>' + escapeHtml(cells[0][1]) + '</td></tr>' +
        '<tr><th>' + escapeHtml(p1[1]) + '</th><td>' + escapeHtml(cells[1][0]) + '</td><td>' + escapeHtml(cells[1][1]) + '</td></tr></table>';
    var ratios = Object.keys(counts).map(function (k) { return escapeHtml(k) + ': ' + (counts[k] * 25) + '%'; }).join(' | ');
    setHtml('punnettSteps', stepCard('Offspring Grid', 'Monohybrid Cross', table) + stepCard('Genotype Ratios', '4 outcomes', ratios));
}

// 82. BMI & BMR
function runBmiBmr() {
    var w = valNum('bmW', 0), hCm = valNum('bmH', 0), age = valNum('bmA', 0), act = valNum('bmAct', 1.55);
    if (!(w > 0) || !(hCm > 0)) { setHtml('bmiBmrSteps', stepCard('Error', 'W, H > 0', 'Weight and height must be positive.', true)); return; }
    var hM = hCm / 100, bmi = w / (hM * hM);
    var cat = bmi < 18.5 ? 'Underweight' : (bmi < 25 ? 'Normal' : (bmi < 30 ? 'Overweight' : 'Obese'));
    var bmrM = 10 * w + 6.25 * hCm - 5 * age + 5;
    var bmrF = 10 * w + 6.25 * hCm - 5 * age - 161;
    setHtml('bmiBmrSteps',
        stepCard('BMI Ratio', cat, 'BMI = <strong>' + fmtNum(bmi, 1) + '</strong> (' + cat + ')') +
        stepCard('BMR & TDEE (Info)', 'Mifflin-St Jeor', 'BMR (M/F): ' + fmtNum(bmrM, 0) + ' / ' + fmtNum(bmrF, 0) + ' kcal<br>TDEE (M/F): ' + fmtNum(bmrM * act, 0) + ' / ' + fmtNum(bmrF * act, 0) + ' kcal/day')
    );
}

// 83. Osmotic Pressure
function runOsmotic() {
    var i = valNum('osmI', 1), M = valNum('osmM', 0), T = valNum('osmT', 0);
    if (!(T > 0)) { setHtml('osmoticSteps', stepCard('Error', 'T > 0', 'Temperature (K) must be positive.', true)); return; }
    var pi = i * M * 0.082057 * T;
    setHtml('osmoticSteps', stepCard('Osmotic Pressure (Π)', 'iMRT', 'Π = <strong>' + fmtNum(pi, 4) + ' atm</strong> (' + fmtNum(pi * 101.325, 2) + ' kPa)'));
}

// =========================================================================
// CATEGORY 6: COMPUTER SCIENCE (84..98)
// =========================================================================

// 84. Base Converter
function runBaseConv() {
    var from = parseInt(valStr('baseFrom', '10'), 10);
    var raw = valStr('baseVal', '').trim();
    var rxMap = { 2:/^-?[01]+$/, 8:/^-?[0-7]+$/, 10:/^-?[0-9]+$/, 16:/^-?(?:0x)?[0-9a-fA-F]+$/ };
    if (!raw || !rxMap[from] || !rxMap[from].test(raw)) {
        setHtml('baseConvSteps', stepCard('Invalid Number', 'Base ' + from, 'Digits do not match the selected base.', true)); return;
    }
    var num = parseInt(raw.replace(/^0x/i, ''), from);
    setHtml('baseConvSteps',
        stepCard('Decimal & Binary', 'DEC / BIN', 'DEC: <strong>' + num + '</strong><br>BIN: ' + num.toString(2)) +
        stepCard('Hex & Octal', 'HEX / OCT', 'HEX: 0x' + num.toString(16).toUpperCase() + '<br>OCT: 0o' + num.toString(8))
    );
}

// 85. Bitwise Lab
function runBitwise() {
    var a = Math.trunc(valNum('bitA', 0)), b = Math.trunc(valNum('bitB', 0));
    var k = Math.max(0, Math.min(16, Math.trunc(valNum('bitShift', 0))));
    var bin8 = function (n) { var s = (n >>> 0).toString(2); while (s.length < 8) s = '0' + s; return s; };
    setHtml('bitwiseSteps',
        stepCard('AND / OR / XOR', 'Bitwise', 'A & B = ' + (a & b) + ' (' + bin8(a & b) + ')<br>A | B = ' + (a | b) + ' (' + bin8(a | b) + ')<br>A ^ B = ' + (a ^ b) + ' (' + bin8(a ^ b) + ')') +
        stepCard('NOT & Shifts (k=' + k + ')', '~ , << , >>', '~A = ' + (~a) + ' | A<<' + k + ' = ' + (a << k) + ' | A>>' + k + ' = ' + (a >> k))
    );
}

// 86. IPv4 Subnet
function runSubnet() {
    var ipStr = valStr('subIp', '').trim();
    var cidr = Math.max(0, Math.min(32, Math.floor(valNum('subCidr', 24))));
    var octs = ipStr.split('.');
    if (octs.length !== 4 || octs.some(function (o) { return !/^\d+$/.test(o) || Number(o) < 0 || Number(o) > 255; })) {
        setHtml('subnetSteps', stepCard('Invalid IPv4', 'x.x.x.x', 'Enter 4 octets from 0 to 255.', true)); return;
    }
    var p = octs.map(Number);
    var ipInt = (((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0);
    var mask = cidr === 0 ? 0 : ((0xffffffff << (32 - cidr)) >>> 0);
    var wild = (~mask) >>> 0;
    var net = (ipInt & mask) >>> 0;
    var bcast = (net | wild) >>> 0;
    var toIp = function (n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); };
    var hosts = cidr === 32 ? 1 : (cidr === 31 ? 2 : Math.pow(2, 32 - cidr) - 2);
    setHtml('subnetSteps',
        stepCard('Network & Broadcast', '/' + cidr, 'Net: <strong>' + toIp(net) + '</strong><br>Bcast: ' + toIp(bcast) + '<br>Mask: ' + toIp(mask) + '<br>Wildcard: ' + toIp(wild)) +
        stepCard('Usable Hosts', hosts.toLocaleString() + ' hosts', cidr >= 31 ? (toIp(net) + ' – ' + toIp(bcast)) : (toIp(net + 1) + ' – ' + toIp(bcast - 1)))
    );
}

// 87. Color Lab
function runColorLab() {
    var hex = valStr('colorHex', '#00f0ff').trim().replace(/^#/, '');
    if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) { setHtml('colorLabSteps', stepCard('Invalid HEX', '#RRGGBB', 'Enter a 3 or 6 digit HEX color.', true)); return; }
    var r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    var lum = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
    var cW = 1.05 / (L + 0.05), cB = (L + 0.05) / 0.05;
    var prev = getEl('colorPreview');
    if (prev) {
        prev.style.background = '#' + hex;
        prev.style.color = cB > cW ? '#05070f' : '#ffffff';
        prev.textContent = '#' + hex.toUpperCase();
    }
    var comp = [255 - r, 255 - g, 255 - b].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('').toUpperCase();
    setHtml('colorLabSteps',
        stepCard('RGB & Complement', 'HEX #' + hex.toUpperCase(), 'rgb(' + r + ', ' + g + ', ' + b + ') | Complement: #' + comp) +
        stepCard('WCAG Contrast', 'Luminance', 'vs White: ' + fmtNum(cW, 2) + ':1 | vs Black: ' + fmtNum(cB, 2) + ':1')
    );
}

// 88. Cipher & Offline SHA-256 Hash
function runCryptoHash() {
    var txt = valStr('crypText', '');
    var shift = ((Math.trunc(valNum('crypShift', 3)) % 26) + 26) % 26;
    var caesar = txt.replace(/[a-zA-Z]/g, function (ch) {
        var base = ch <= 'Z' ? 65 : 97;
        return String.fromCharCode(((ch.charCodeAt(0) - base + shift) % 26) + base);
    });
    var b64 = '';
    try { b64 = btoa(unescape(encodeURIComponent(txt))); } catch (e) { b64 = 'Encoding error'; }
    var digest = sha256Pure(txt) || 'SHA-256 unavailable';
    setHtml('cryptoHashSteps',
        stepCard('Caesar (+' + shift + ') & Base64', 'Encoded', 'Caesar: ' + escapeHtml(caesar) + '<br>Base64: ' + escapeHtml(b64)) +
        stepCard('SHA-256 Digest', 'Offline 256-bit', '<span style="font-size:10px;">' + digest + '</span>')
    );
}

// 89. Regex Tester
function runRegexTest() {
    var pat = valStr('rgxPat', ''), flags = valStr('rgxFlags', 'g').replace(/[^gimsuy]/g, ''), txt = valStr('rgxText', '');
    try {
        var re = new RegExp(pat, flags);
        var matches = [];
        if (flags.indexOf('g') !== -1) {
            var m, guard = 0;
            while ((m = re.exec(txt)) !== null && guard++ < 50) {
                matches.push('"' + escapeHtml(m[0]) + '" @' + m.index);
                if (m[0].length === 0) re.lastIndex++;
            }
        } else {
            var one = re.exec(txt);
            if (one) matches.push('"' + escapeHtml(one[0]) + '" @' + one.index);
        }
        setHtml('regexTestSteps', stepCard('Matches Found', matches.length + ' match(es)', matches.length ? matches.join(' | ') : 'No matches found.'));
    } catch (e) {
        setHtml('regexTestSteps', stepCard('Regex Error', 'Invalid Pattern', escapeHtml(e.message), true));
    }
}

// 90. JSON Formatter
function runJsonFmt() {
    var raw = valStr('jsonIn', '');
    try {
        var obj = JSON.parse(raw);
        var pretty = JSON.stringify(obj, null, 2);
        var mini = JSON.stringify(obj);
        var keys = (obj && typeof obj === 'object') ? Object.keys(obj).length : 0;
        setHtml('jsonFmtSteps',
            stepCard('Valid JSON ✅', keys + ' top-level keys | ' + mini.length + ' bytes min', '<pre>' + escapeHtml(pretty) + '</pre>')
        );
    } catch (e) {
        setHtml('jsonFmtSteps', stepCard('Invalid JSON', 'Syntax Error', escapeHtml(e.message), true));
    }
}

// 91. URL Codec
function runUrlCodec() {
    var mode = valStr('urlMode', 'enc'), raw = valStr('urlIn', '');
    try {
        var out = mode === 'enc' ? encodeURIComponent(raw) : decodeURIComponent(raw);
        setHtml('urlCodecSteps', stepCard(mode === 'enc' ? 'Encoded URI' : 'Decoded URI', 'Result', escapeHtml(out)));
    } catch (e) {
        setHtml('urlCodecSteps', stepCard('Codec Error', 'Malformed URI', escapeHtml(e.message), true));
    }
}

// 92. JWT Decoder
function runJwtDecode() {
    var tok = valStr('jwtIn', '').trim();
    try {
        var parts = tok.split('.');
        if (parts.length < 2) throw new Error('JWT must contain at least header.payload');
        var b64u = function (s) {
            var p = s.replace(/-/g, '+').replace(/_/g, '/');
            while (p.length % 4) p += '=';
            return decodeURIComponent(escape(atob(p)));
        };
        var hdr = JSON.stringify(JSON.parse(b64u(parts[0])), null, 2);
        var pay = JSON.stringify(JSON.parse(b64u(parts[1])), null, 2);
        setHtml('jwtDecodeSteps',
            stepCard('Header', 'Offline Decode', '<pre>' + escapeHtml(hdr) + '</pre>') +
            stepCard('Payload', 'Not Signature-Verified', '<pre>' + escapeHtml(pay) + '</pre>')
        );
    } catch (e) {
        setHtml('jwtDecodeSteps', stepCard('JWT Error', 'Invalid Token', escapeHtml(e.message), true));
    }
}

// 93. Chmod Calculator
function runChmodCalc() {
    var oct = valStr('chmOct', '').trim().replace(/^0+/, '');
    if (!oct) oct = '0';
    if (!/^[0-7]{1,3}$/.test(oct)) { setHtml('chmodCalcSteps', stepCard('Error', 'Octal 0–7', 'Enter 3 octal digits like 755 or 644.', true)); return; }
    while (oct.length < 3) oct = '0' + oct;
    var sym = function (d) {
        var n = parseInt(d, 10);
        return ((n & 4) ? 'r' : '-') + ((n & 2) ? 'w' : '-') + ((n & 1) ? 'x' : '-');
    };
    setHtml('chmodCalcSteps',
        stepCard('Symbolic Mode', 'chmod ' + oct, '<strong>' + sym(oct[0]) + sym(oct[1]) + sym(oct[2]) + '</strong>') +
        stepCard('Breakdown', 'U / G / O', 'Owner: ' + sym(oct[0]) + ' | Group: ' + sym(oct[1]) + ' | Others: ' + sym(oct[2]))
    );
}

// 94. Unix Timestamp
function runTimestamp() {
    var raw = valNum('tsVal', NaN);
    if (isNaN(raw)) { setHtml('timestampSteps', stepCard('Error', 'Invalid', 'Enter a numeric Unix timestamp.', true)); return; }
    var ms = Math.abs(raw) > 1e12 ? raw : raw * 1000;
    var d = new Date(ms);
    if (isNaN(d.getTime())) { setHtml('timestampSteps', stepCard('Error', 'Out of Range', 'Timestamp out of JS Date range.', true)); return; }
    setHtml('timestampSteps',
        stepCard('UTC ISO-8601', Math.abs(raw) > 1e12 ? 'ms' : 'sec', '<strong>' + d.toISOString() + '</strong>') +
        stepCard('Local String', 'Device TZ', d.toUTCString())
    );
}

// 95. Password Generator & Entropy
function runPasswordGen() {
    var len = Math.max(6, Math.min(64, Math.floor(valNum('pwLen', 16))));
    var mode = valStr('pwMode', 'all');
    var pool = mode === 'digits' ? '0123456789' :
        (mode === 'alnum' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789' :
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+');
    var out = '';
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        var arr = new Uint32Array(len);
        crypto.getRandomValues(arr);
        for (var i = 0; i < len; i++) out += pool[arr[i] % pool.length];
    } else {
        for (var j = 0; j < len; j++) out += pool[Math.floor(Math.random() * pool.length)];
    }
    var entropy = len * Math.log2(pool.length);
    setHtml('passwordGenSteps',
        stepCard('Generated Password', len + ' chars', '<strong>' + escapeHtml(out) + '</strong>') +
        stepCard('Pool Entropy', 'Bits', fmtNum(entropy, 1) + ' bits (' + (entropy >= 80 ? 'Very Strong' : (entropy >= 60 ? 'Strong' : 'Moderate')) + ')')
    );
}

// 96. Bandwidth
function runBandwidth() {
    var gb = valNum('bwSize', 0), mbps = valNum('bwSpeed', 0);
    if (!(mbps > 0) || gb < 0) { setHtml('bandwidthSteps', stepCard('Error', 'Speed > 0', 'Enter positive bandwidth speed.', true)); return; }
    var sec = (gb * 8000) / mbps;
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
    setHtml('bandwidthSteps',
        stepCard('Transfer Time', gb + ' GB @ ' + mbps + ' Mbps', '<strong>' + h + 'h ' + m + 'm ' + s + 's</strong> (' + fmtNum(sec, 1) + ' s)') +
        stepCard('Effective Speed', 'MB/s', fmtNum(mbps / 8, 2) + ' MB/s')
    );
}

// 97. Text Stats
function runTextStats() {
    var t = valStr('txtIn', '');
    var trimmed = t.trim();
    var words = trimmed ? trimmed.split(/\s+/).length : 0;
    var chars = t.length, noSpaces = t.replace(/\s/g, '').length;
    var lines = t ? t.split(/\r?\n/).length : 0;
    var sentences = trimmed ? trimmed.split(/[.!?]+/).filter(Boolean).length : 0;
    setHtml('textStatsSteps',
        stepCard('Counts', 'Words & Chars', 'Words: <strong>' + words + '</strong> | Chars: ' + chars + ' (' + noSpaces + ' no-space)') +
        stepCard('Structure & Read Time', '200 WPM', 'Sentences: ' + sentences + ' | Lines: ' + lines + ' | ~' + fmtNum(words / 200, 2) + ' min')
    );
}

// 98. Morse Code
var MORSE_MAP = {
    A:'.-', B:'-...', C:'-.-.', D:'-..', E:'.', F:'..-.', G:'--.', H:'....', I:'..', J:'.---',
    K:'-.-', L:'.-..', M:'--', N:'-.', O:'---', P:'.--.', Q:'--.-', R:'.-.', S:'...', T:'-',
    U:'..-', V:'...-', W:'.--', X:'-..-', Y:'-.--', Z:'--..',
    '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.', ' ':'/'
};
var MORSE_REV = {};
Object.keys(MORSE_MAP).forEach(function (k) { MORSE_REV[MORSE_MAP[k]] = k; });
function runMorseCode() {
    var raw = valStr('mrsIn', '').trim();
    if (!raw) { setHtml('morseCodeSteps', stepCard('Error', 'Empty', 'Enter text or Morse code.', true)); return; }
    if (/^[.\-\s/]+$/.test(raw)) {
        var txt = raw.split(/\s+/).map(function (c) { return MORSE_REV[c] || '?'; }).join('');
        setHtml('morseCodeSteps', stepCard('Morse → Text', 'Decoded', '<strong>' + escapeHtml(txt) + '</strong>'));
    } else {
        var m = raw.toUpperCase().split('').map(function (c) { return MORSE_MAP[c] || ''; }).filter(Boolean).join(' ');
        setHtml('morseCodeSteps', stepCard('Text → Morse', 'Encoded', '<strong>' + escapeHtml(m) + '</strong>'));
    }
}

// =========================================================================
// CATEGORY 7: STATISTICS, FINANCE & UTILS (99..110)
// =========================================================================

// 99. Compound ROI
function runCompound() {
    var P = valNum('cmpP', 0), r = valNum('cmpR', 0) / 100, t = valNum('cmpT', 0);
    var ann = P * Math.pow(1 + r, t), mon = P * Math.pow(1 + r / 12, 12 * t), cont = P * Math.exp(r * t);
    var roi = P > 0 ? ((mon - P) / P) * 100 : 0;
    setHtml('compoundSteps',
        stepCard('Compounding Totals', 'P=$' + P + ', r=' + fmtNum(r * 100, 1) + '%, t=' + t + 'y',
            'Annual: $' + fmtNum(ann, 2) + '<br>Monthly: <strong>$' + fmtNum(mon, 2) + '</strong><br>Continuous: $' + fmtNum(cont, 2)) +
        stepCard('Profit & ROI', 'Monthly Basis', 'Profit: $' + fmtNum(mon - P, 2) + ' | ROI: ' + fmtNum(roi, 2) + '%')
    );
}

// 100. Loan EMI
function runLoan() {
    var P = valNum('loanP', 0), r = (valNum('loanR', 0) / 100) / 12, n = Math.max(1, Math.round(valNum('loanY', 1) * 12));
    var emi = r === 0 ? P / n : P * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    var total = emi * n;
    setHtml('loanSteps',
        stepCard('Monthly EMI', n + ' months', '<strong>$' + fmtNum(emi, 2) + ' / mo</strong>') +
        stepCard('Total Payoff & Interest', 'Amortized', 'Total: $' + fmtNum(total, 2) + ' | Interest: $' + fmtNum(total - P, 2))
    );
}

// 101. Unit Pro
function runUnitPro() {
    var cat = valStr('uProCat', 'temp'), v = valNum('uProVal', 0), html = '';
    if (cat === 'temp') html = stepCard('Temperature', v + ' °C', fmtNum(v * 9 / 5 + 32, 2) + ' °F | ' + fmtNum(v + 273.15, 2) + ' K');
    else if (cat === 'mass') html = stepCard('Mass', v + ' kg', fmtNum(v * 2.20462, 4) + ' lb | ' + fmtNum(v * 35.274, 2) + ' oz | ' + fmtNum(v * 1000, 1) + ' g');
    else if (cat === 'speed') html = stepCard('Speed', v + ' km/h', fmtNum(v / 3.6, 3) + ' m/s | ' + fmtNum(v * 0.621371, 3) + ' mph | Mach ' + fmtNum(v / 1234.8, 4));
    else if (cat === 'energy') html = stepCard('Energy', v + ' J', fmtNum(v / 1000, 5) + ' kJ | ' + fmtNum(v / 4.184, 3) + ' cal | ' + (v / 3600).toExponential(3) + ' Wh | ' + (v / 1.60218e-19).toExponential(3) + ' eV');
    else html = stepCard('Data', v + ' GB', fmtNum(v * 1000, 1) + ' MB | ' + fmtNum(v * 0.931323, 4) + ' GiB | ' + (v * 8e9).toExponential(3) + ' bits');
    setHtml('unitProSteps', html);
}

// 102. Z-Score & Normal CDF
function runZScore() {
    var x = valNum('zsX', 0), mu = valNum('zsMu', 0), sig = valNum('zsSig', 0);
    if (!(sig > 0)) { setHtml('zScoreSteps', stepCard('Error', 'σ > 0', 'Standard deviation must be > 0.', true)); return; }
    var z = (x - mu) / sig, cdf = normalCdf(z);
    setHtml('zScoreSteps',
        stepCard('Z-Score', '(x - µ) / σ', 'z = <strong>' + fmtNum(z, 4) + '</strong>') +
        stepCard('Normal CDF', 'P(Z ≤ z)', 'Percentile: <strong>' + fmtNum(cdf * 100, 3) + '%</strong> | Upper tail: ' + fmtNum((1 - cdf) * 100, 3) + '%')
    );
}

// 103. Linear Regression (OLS)
function runLinearReg() {
    var X = parseNumberList(valStr('lrX', '')), Y = parseNumberList(valStr('lrY', ''));
    if (X.length < 2 || X.length !== Y.length) {
        setHtml('linearRegSteps', stepCard('Error', 'Equal length ≥ 2', 'Enter matching comma-separated X and Y arrays.', true)); return;
    }
    var n = X.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (var i = 0; i < n; i++) { sx += X[i]; sy += Y[i]; sxx += X[i] * X[i]; sxy += X[i] * Y[i]; }
    var denom = n * sxx - sx * sx;
    if (Math.abs(denom) < 1e-12) { setHtml('linearRegSteps', stepCard('Error', 'Zero variance', 'X values cannot all be identical.', true)); return; }
    var m = (n * sxy - sx * sy) / denom, b = (sy - m * sx) / n;
    var yMean = sy / n, ssTot = 0, ssRes = 0;
    for (var j = 0; j < n; j++) { ssTot += Math.pow(Y[j] - yMean, 2); ssRes += Math.pow(Y[j] - (m * X[j] + b), 2); }
    var r2 = ssTot > 0 ? 1 - ssRes / ssTot : 1;
    setHtml('linearRegSteps',
        stepCard('OLS Fit Line', 'ŷ = mx + b', 'ŷ = <strong>' + fmtNum(m, 4) + 'x + ' + fmtNum(b, 4) + '</strong>') +
        stepCard('Goodness of Fit', 'R²', 'R² = <strong>' + fmtNum(r2, 5) + '</strong> (' + n + ' points)')
    );
}

// 104. Pearson Correlation
function runCorrelation() {
    var X = parseNumberList(valStr('corX', '')), Y = parseNumberList(valStr('corY', ''));
    if (X.length < 2 || X.length !== Y.length) {
        setHtml('correlationSteps', stepCard('Error', 'Equal length ≥ 2', 'Enter matching X and Y arrays.', true)); return;
    }
    var n = X.length, mx = X.reduce(function (a, b) { return a + b; }, 0) / n, my = Y.reduce(function (a, b) { return a + b; }, 0) / n;
    var num = 0, dx2 = 0, dy2 = 0;
    for (var i = 0; i < n; i++) { var dx = X[i] - mx, dy = Y[i] - my; num += dx * dy; dx2 += dx * dx; dy2 += dy * dy; }
    var denom = Math.sqrt(dx2 * dy2);
    if (denom === 0) { setHtml('correlationSteps', stepCard('Error', 'Zero Variance', 'Datasets must vary.', true)); return; }
    var r = num / denom, cov = num / (n - 1);
    setHtml('correlationSteps', stepCard('Pearson r & Covariance', 'Sample', 'r = <strong>' + fmtNum(r, 5) + '</strong> | Cov = ' + fmtNum(cov, 4)));
}

// 105. NPV Calculator
function runNpvIrr() {
    var cost = valNum('npvCost', 0), rate = valNum('npvRate', 0) / 100;
    var flows = parseNumberList(valStr('npvFlows', ''));
    if (!flows.length || rate <= -1) { setHtml('npvIrrSteps', stepCard('Error', 'Invalid Input', 'Enter cash flows and rate > -100%.', true)); return; }
    var pv = 0;
    flows.forEach(function (cf, idx) { pv += cf / Math.pow(1 + rate, idx + 1); });
    var npv = pv - cost, pi = cost > 0 ? pv / cost : NaN;
    setHtml('npvIrrSteps',
        stepCard('Net Present Value', npv >= 0 ? 'Accept ✅' : 'Reject ❌', 'NPV = <strong>$' + fmtNum(npv, 2) + '</strong>') +
        stepCard('PV & Profitability Index', 'PI = PV / Cost', 'PV = $' + fmtNum(pv, 2) + ' | PI = ' + (isNaN(pi) ? 'N/A' : fmtNum(pi, 3)))
    );
}

// 106. Break-Even
function runBreakEven() {
    var fixed = valNum('beFixed', 0), price = valNum('bePrice', 0), vCost = valNum('beVar', 0);
    var margin = price - vCost;
    if (!(margin > 0)) { setHtml('breakEvenSteps', stepCard('Error', 'Price > Var Cost', 'Unit price must exceed variable cost.', true)); return; }
    var units = Math.ceil(fixed / margin);
    setHtml('breakEvenSteps',
        stepCard('Break-Even Volume', 'Fixed / Margin', '<strong>' + units.toLocaleString() + ' units</strong> (exact: ' + fmtNum(fixed / margin, 2) + ')') +
        stepCard('Break-Even Revenue', 'Units × Price', '$' + fmtNum(units * price, 2) + ' | Margin: $' + fmtNum(margin, 2) + '/unit')
    );
}

// 107. Discount & VAT
function runDiscountTax() {
    var price = valNum('dtPrice', 0), disc = valNum('dtDisc', 0), tax = valNum('dtTax', 0);
    var afterDisc = price * (1 - disc / 100);
    var taxAmt = afterDisc * (tax / 100);
    var finalP = afterDisc + taxAmt;
    setHtml('discountTaxSteps',
        stepCard('After Discount', '-' + disc + '%', 'Subtotal: $' + fmtNum(afterDisc, 2) + ' (Saved $' + fmtNum(price - afterDisc, 2) + ')') +
        stepCard('Final Total w/ VAT', '+' + tax + '% Tax', '<strong>$' + fmtNum(finalP, 2) + '</strong> (Tax: $' + fmtNum(taxAmt, 2) + ')')
    );
}

// 108. Date Difference
function runDateDiff() {
    var s = valStr('ddStart', ''), e = valStr('ddEnd', '');
    var d1 = new Date(s + 'T00:00:00Z'), d2 = new Date(e + 'T00:00:00Z');
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) { setHtml('dateDiffSteps', stepCard('Error', 'Invalid Date', 'Select valid start and end dates.', true)); return; }
    var days = Math.abs((d2 - d1) / 86400000);
    setHtml('dateDiffSteps', stepCard('Elapsed Time', s + ' → ' + e, '<strong>' + fmtNum(days, 0) + ' days</strong> | ' + fmtNum(days / 7, 2) + ' weeks | ~' + fmtNum(days / 30.4375, 2) + ' months | ' + fmtNum(days / 365.25, 3) + ' years'));
}

// 109. Bill Split & Tip
function runTipSplit() {
    var bill = valNum('tsBill', 0), tip = valNum('tsTip', 0), ppl = Math.max(1, Math.floor(valNum('tsPeople', 1)));
    var tipAmt = bill * (tip / 100), total = bill + tipAmt;
    setHtml('tipSplitSteps',
        stepCard('Bill & Tip Total', '+' + tip + '%', 'Total: <strong>' + fmtNum(total, 2) + '</strong> (Tip: ' + fmtNum(tipAmt, 2) + ')') +
        stepCard('Per Person', ppl + ' people', '<strong>' + fmtNum(total / ppl, 2) + ' each</strong>')
    );
}

// 110. Angle, Pressure & Area Pro
function runAngleUnit() {
    var cat = valStr('auCat', 'angle'), v = valNum('auVal', 0);
    if (cat === 'angle') {
        setHtml('angleUnitSteps', stepCard('Angle', v + '°', fmtNum(v * Math.PI / 180, 5) + ' rad | ' + fmtNum(v * 10 / 9, 3) + ' grad | ' + fmtNum(v / 360, 5) + ' rev'));
    } else if (cat === 'pressure') {
        setHtml('angleUnitSteps', stepCard('Pressure', v + ' bar', fmtNum(v * 100, 2) + ' kPa | ' + fmtNum(v * 0.986923, 4) + ' atm | ' + fmtNum(v * 14.5038, 3) + ' psi'));
    } else {
        setHtml('angleUnitSteps', stepCard('Area', v + ' m²', fmtNum(v * 10.7639, 2) + ' ft² | ' + fmtNum(v / 4200.83, 4) + ' feddan | ' + fmtNum(v / 4046.86, 4) + ' acre'));
    }
}

// -------------------- Safe Engine Initialization --------------------
var ALL_RUNNERS = [
    renderDrawerList, runAlgebra, runCalculus, runPhysics, drawGraph, runMatrix,
    runConverter, runStatistics, runMotionPhysics, runGeometry,
    runLinearSys, runCubic, runComplex, runVectors, runPrime, runGcdLcm,
    runCombinatorics, runSequences, runLogarithm, runPolyEval, runMatrix3,
    runLinear3, runFraction, runPercentage, runRatio, runFibonacci,
    runModArith, runNumIntegral, runTaylor, runCoord2d, runCircleEq, runRomanNum,
    runProjectile, runOptics, runWaves, runThermo, runGravity, runRelativity,
    runPendulum, runFluid, runNuclear, runAstro, runCoulomb, runCapacitor,
    runMagnetic, runWorkPower, runCollision, runTorque, runBuoyancy, runBlackbody,
    runKepler, runDeBroglie, runOhms, runResistors, runRcCircuit, runBeam,
    runDbGain, runLogicGates, runVoltDivider, runLedResistor, runAcImpedance,
    runTransformer, runOpAmp, runBatteryLife, runAwgWire, runStressStrain,
    runReynolds, runHeatTransfer, runMolar, runPhCalc, runChemBalance, runNernst,
    runDnaTool, runEnzyme, runDilution, runGasStoich, runArrhenius, runBufferPh,
    runHalfLifeBio, runPunnett, runBmiBmr, runOsmotic, runBaseConv, runBitwise,
    runSubnet, runColorLab, runCryptoHash, runRegexTest, runJsonFmt, runUrlCodec,
    runJwtDecode, runChmodCalc, runTimestamp, runPasswordGen, runBandwidth,
    runTextStats, runMorseCode, runCompound, runLoan, runUnitPro, runZScore,
    runLinearReg, runCorrelation, runNpvIrr, runBreakEven, runDiscountTax,
    runDateDiff, runTipSplit, runAngleUnit
];

function initEngine() {
    bgCanvas = getEl('bg-canvas');
    bgCtx = (bgCanvas && bgCanvas.getContext) ? bgCanvas.getContext('2d') : null;
    try { resizeBg(); } catch (e) {}
    try {
        var savedTheme = localStorage.getItem('apexThemeClass');
        if (savedTheme) document.body.classList.add(savedTheme);
        refreshPrimaryColor();
        if (localStorage.getItem('apexLightMode') === '1') {
            document.body.classList.add('light-mode');
            var bl = getEl('btnLightMode'); if (bl) bl.classList.add('active');
            var tl = getEl('topLightBtn'); if (tl) tl.classList.add('active');
        }
        if (localStorage.getItem('apexLiteMode') === '1') {
            document.body.classList.add('lite-mode');
            var bp = getEl('btnLiteMode'); if (bp) bp.classList.add('active');
            var tp = getEl('topLiteBtn'); if (tp) tp.classList.add('active');
        }
        if (localStorage.getItem('apexSfxMode') === '1') {
            sfxEnabled = true;
            var bs = getEl('btnSfxMode'); if (bs) bs.classList.add('active');
        }
        var savedNotes = localStorage.getItem('ahmedStudioNotes');
        if (savedNotes) {
            var nb = getEl('userNotes');
            if (nb) nb.value = savedNotes;
        }
    } catch (e) {}

    if (document.body && !document.body.classList.contains('lite-mode')) {
        try { animBg(); } catch (e) {}
    }

    ALL_RUNNERS.forEach(function (fn) {
        try { fn(); } catch (e) {}
    });

    document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') toggleDrawer(false);
        if (ev.key === 'Enter' && ev.target && ev.target.classList && ev.target.classList.contains('input-box') && ev.target.tagName !== 'TEXTAREA') {
            var panel = getEl(currentActiveTool + 'Panel');
            var btn = panel ? panel.querySelector('.btn-action') : null;
            if (btn && typeof btn.click === 'function') btn.click();
        }
    });
}

if (typeof document !== 'undefined') {
    if (typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            if (animFrameId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(animFrameId);
            animFrameId = null;
        } else if (document.body && !document.body.classList.contains('lite-mode') && !animFrameId) {
            animBg();
        }
    });
}
if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEngine);
    } else {
        initEngine();
    }
}