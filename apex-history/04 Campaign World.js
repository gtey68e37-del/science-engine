'use strict';

  async function loadWorldMap() {
    const overlay = document.getElementById('loading-overlay'), retryBtn = document.getElementById('retry-load-btn');
    retryBtn.classList.add('hidden');
    try {
      const urls = [
        'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json',
        'https://fastly.jsdelivr.net/npm/world-atlas@2/countries-110m.json',
        'https://unpkg.com/world-atlas@2/countries-110m.json',
        'https://raw.githubusercontent.com/topojson/world-atlas/master/countries-110m.json'
      ];
      let loaded = null;
      for (const u of urls) {
        try {
          const ctrl = new AbortController();
          const tid = setTimeout(() => ctrl.abort(), 8000);
          const r = await fetch(u, { signal: ctrl.signal });
          clearTimeout(tid);
          if (r.ok) { loaded = await r.json(); break; }
        } catch (e) {}
      }
      if (!loaded) throw new Error('World map CDN unreachable');
      topologyData = loaded;
      initCampaign('modern', '818', true);
      overlay.classList.add('hidden');
      openStartScreen();
      startRenderLoop();
    } catch (err) {
      retryBtn.classList.remove('hidden'); toast('تعذر تحميل خريطة العالم', 'err');
    }
  }

  let pendingStartScenario = 'modern', pendingStartNation = '818';
  function openStartScreen() {
    document.getElementById('start-screen').classList.remove('hidden');
    try {
      const raw = localStorage.getItem('apex_history_save_v1') || localStorage.getItem('aoh2_world_save');
      const btn = document.getElementById('btn-load-save');
      btn.classList.toggle('hidden', !raw);
      if (raw) {
        const d = JSON.parse(raw);
        const sn = (d.nations && d.nations[d.playerId]) || state.nations[d.playerId];
        const sName = sn ? (lang === 'ar' ? sn.nameAr : sn.nameEn) : d.playerId;
        const sFlag = sn ? sn.flag : '⚔️';
        document.getElementById('save-preview-sub').textContent = `${sFlag} ${sName} • ${lang === 'ar' ? 'الدور' : 'Turn'} ${d.turn || 1} • ${d.year || 2026}`;
      }
    } catch (e) {}
    renderStartNationGrid('');
  }

  function renderStartNationGrid(query) {
    const grid = document.getElementById('start-nation-grid'), q = query.trim().toLowerCase();
    const allIds = Object.keys(state.nations).filter(id => id !== 'SEA' && !state.nations[id].isRebel && (!q || state.nations[id].nameAr.toLowerCase().includes(q) || state.nations[id].nameEn.toLowerCase().includes(q)));
    allIds.sort((a, b) => {
      const ap = NATION_PRESETS[a] ? 1 : 0, bp = NATION_PRESETS[b] ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return (lang === 'ar' ? state.nations[a].nameAr : state.nations[a].nameEn).localeCompare(lang === 'ar' ? state.nations[b].nameAr : state.nations[b].nameEn);
    });
    grid.innerHTML = allIds.map(id => {
      const n = state.nations[id], active = id === pendingStartNation;
      return `<button class="start-nat-btn flex items-center gap-2 p-2 rounded-xl border text-start transition ${active ? 'border-amber-400 bg-amber-500/20' : 'border-slate-800 bg-slate-900/80 hover:border-slate-600'}" data-nid="${id}">
        <span class="text-xl">${n.flag}</span><span class="text-xs font-bold truncate">${lang === 'ar' ? n.nameAr : n.nameEn}</span>
      </button>`;
    }).join('');
    grid.querySelectorAll('.start-nat-btn').forEach(btn => btn.addEventListener('click', () => {
      pendingStartNation = btn.dataset.nid;
      const n = state.nations[pendingStartNation], provCount = state.provinces.filter(p => !p.isSea && p.owner === pendingStartNation).length;
      document.getElementById('start-prev-flag').textContent = n.flag;
      document.getElementById('start-prev-name').textContent = lang === 'ar' ? n.nameAr : n.nameEn;
      const idObj = I18N[lang].ideologies[n.ideology] || I18N[lang].ideologies.republic;
      document.getElementById('start-prev-info').textContent = `${idObj.icon} ${lang === 'ar' ? idObj.ar : idObj.en} • ${provCount} ${lang === 'ar' ? 'محافظة' : 'Provinces'}`;
      renderStartNationGrid(document.getElementById('start-nation-search').value);
    }));
  }

  // ==================== BUILD CAMPAIGN ====================
  function getNationTechLevel(n) {
    if (!n) return 0.30;
    const pts = n.tech.ind + n.tech.agr + n.tech.econ + n.tech.mil + n.tech.pop + n.tech.log;
    return Math.min(1.50, n.baseTech + pts * 0.012);
  }
  function makeCirclePath(cx, cy, r) { const p = new Path2D(); p.arc(cx, cy, r, 0, Math.PI * 2); return p; }
  function makeRealisticMicrostatePath(msId, cx, cy, r) {
    const shapes = {
      '634': [[-0.35,-1.25],[0.20,-1.15],[0.55,-0.55],[0.62,0.15],[0.40,0.95],[0.05,1.25],[-0.38,1.05],[-0.58,0.40],[-0.62,-0.35],[-0.50,-0.95]],
      '048': [[-0.18,-1.20],[0.28,-0.95],[0.38,-0.25],[0.25,0.65],[0.0,1.22],[-0.30,0.95],[-0.42,0.20],[-0.32,-0.65]],
      '414': [[-1.05,-0.45],[-0.20,-0.88],[0.78,-0.65],[1.08,-0.05],[0.75,0.45],[0.15,0.92],[-0.65,0.85],[-1.12,0.28]],
      '422': [[-0.45,-1.18],[0.38,-1.05],[0.58,-0.35],[0.35,0.45],[0.10,1.18],[-0.42,1.10],[-0.55,0.25],[-0.62,-0.55]],
      '470': [[-1.10,-0.25],[-0.45,-0.75],[0.35,-0.45],[1.05,0.10],[0.88,0.62],[0.12,0.78],[-0.68,0.42]],
      '196': [[-1.25,0.15],[-0.75,-0.48],[0.22,-0.42],[1.28,-0.88],[1.05,-0.30],[0.65,0.25],[-0.15,0.65],[-0.95,0.58]],
      '702': [[-1.18,-0.10],[-0.35,-0.62],[0.58,-0.48],[1.22,0.05],[0.75,0.55],[-0.10,0.68],[-0.92,0.38]],
      '442': [[-0.45,-1.15],[0.35,-1.00],[0.78,-0.25],[0.68,0.75],[0.08,1.12],[-0.65,0.92],[-0.82,0.05],[-0.68,-0.72]],
      '438': [[-0.22,-1.28],[0.32,-1.02],[0.45,-0.15],[0.35,0.82],[-0.05,1.25],[-0.42,0.75],[-0.45,-0.35]],
      '096': [[-1.08,0.32],[-0.45,-0.45],[0.35,-0.65],[1.15,-0.35],[0.95,0.38],[0.22,0.68],[-0.62,0.62]],
      '262': [[-0.85,-0.78],[0.18,-1.02],[0.95,-0.55],[0.55,0.15],[0.92,0.62],[0.12,1.02],[-0.78,0.72],[-1.05,-0.05]],
      '275': [[-0.55,-1.22],[-0.08,-1.18],[0.38,-0.72],[0.58,-0.05],[0.35,0.68],[-0.05,1.22],[-0.48,1.08],[-0.72,0.35],[-0.68,-0.45]],
      '462': [[-0.18,-1.35],[0.22,-1.10],[0.15,-0.35],[0.32,0.35],[0.12,1.28],[-0.25,1.05],[-0.32,0.20],[-0.18,-0.60]]
    };
    let pts = shapes[String(msId)];
    if (!pts) {
      let seed = 0, s = String(msId || '1');
      for (let i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) % 997;
      pts = [];
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const wob = 0.72 + 0.42 * Math.sin(ang * 3 + seed) + 0.16 * Math.cos(ang * 5 - seed * 0.5);
        pts.push([Math.cos(ang) * wob * 1.12, Math.sin(ang) * wob * 0.88]);
      }
    }
    const p = new Path2D();
    for (let i = 0; i < pts.length; i++) {
      const x = cx + pts[i][0] * r, y = cy + pts[i][1] * r;
      if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
    }
    p.closePath();
    return p;
  }
  function makeHexPath(cx, cy, r) {
    let d = '';
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      d += (i === 0 ? 'M' : 'L') + (cx + Math.cos(a) * r).toFixed(1) + ',' + (cy + Math.sin(a) * r).toFixed(1);
    }
    return new Path2D(d + 'Z');
  }

  function createNationEntry(ownerId, nameAr, nameEn, flag, color, ideo, tier, baseTech, playerId) {
    return {
      id: ownerId, originId: ownerId, nameAr, nameEn, flag, color, ideology: ideo,
      gold: 24000 + tier * 7000, wheat: 1400 + tier * 400, oil: 25 + tier * 10, rations: 'normal', nukes: 0, formed: false,
      mp: 5, maxMp: 5, dp: 6, loan: 0, investLevel: 0, cultureLevel: 1, culturePts: 25,
      sciencePoints: 32, researchProgress: 0, baseTech, vassalOf: null,
      tech: { ind: 0, agr: 0, econ: 0, mil: 0, pop: 0, log: 0 },
      taxRate: 22, researchRate: 14, goodsRate: 15, investRate: 10,
      relations: {}, wars: new Set(), allies: new Set(), nap: new Set(), trade: new Set(), access: new Set(),
      warScore: {}, capitalIdx: null, isAI: ownerId !== playerId, isRebel: false
    };
  }


  const ERA_POP_MULTIPLIER = {
    '-100': 0.04, '1200': 0.055, '1444': 0.065, '1812': 0.13,
    '1914': 0.22, '1936': 0.28, '1960': 0.38, 'modern': 1.0
  };
  const REAL_MODERN_POP_M = {
    '818': 114, '356': 1440, '156': 1410, '840': 336, '360': 279, '586': 245, '566': 229, '076': 217,
    '050': 173, '643': 144, '484': 130, '231': 129, '392': 123, '608': 116, '180': 105, '704': 100,
    '364': 90, '792': 86, '276': 84, '764': 72, '826': 68, '250': 66, '834': 68, '710': 63,
    '380': 59, '404': 56, '170': 52, '410': 52, '724': 48, '729': 50, '012': 46, '368': 46,
    '032': 46, '004': 43, '124': 41, '504': 38, '616': 38, '804': 37, '682': 37, '604': 34,
    '036': 27, '788': 12, '434': 7, '760': 24, '400': 11, '887': 35, '784': 10, '300': 10, '620': 10,
    '040': 9, '756': 9, '528': 18, '056': 12, '752': 11, '578': 6, '208': 6, '246': 6, '642': 19
  };
  const EXPANDED_ERA_CIVILIZATIONS = {
    '-100': {
      '818': { ar: 'المملكة البطلمية في مصر', en: 'Ptolemaic Egypt', color: '#c29b27', flag: '🏛️', ideo: 'monarchy' },
      '380': { ar: 'الجمهورية الرومانية', en: 'Roman Republic', color: '#8f2222', flag: '🦅', ideo: 'republic' },
      '300': { ar: 'الدول الهلنستية اليونانية', en: 'Hellenistic Greece', color: '#2b5f8c', flag: '🏺', ideo: 'republic' },
      '364': { ar: 'الإمبراطورية البارثية', en: 'Parthian Empire', color: '#6b3fa0', flag: '🦁', ideo: 'monarchy' },
      '156': { ar: 'سلالة هان العظيمة', en: 'Han Dynasty', color: '#b53a2a', flag: '🐉', ideo: 'monarchy' },
      '788': { ar: 'مقاطعة قرطاج الرومانية', en: 'Carthage / Africa', color: '#8c3b5c', flag: '⚓', ideo: 'mercantilism' },
      '012': { ar: 'مملكة نوميديا', en: 'Kingdom of Numidia', color: '#9c6e2f', flag: '🐎', ideo: 'monarchy' },
      '729': { ar: 'مملكة كوش النوبية', en: 'Kingdom of Kush', color: '#6c3b1e', flag: '🏹', ideo: 'monarchy' },
      '231': { ar: 'مملكة أكسوم', en: 'Kingdom of Aksum', color: '#2e6f56', flag: '⚜️', ideo: 'theocracy' },
      '356': { ar: 'إمبراطورية شونغا الهندية', en: 'Shunga Empire', color: '#c8732a', flag: '🪷', ideo: 'monarchy' },
      '276': { ar: 'القبائل الجرمانية', en: 'Germanic Tribes', color: '#475569', flag: '🪓', ideo: 'fascism' },
      '250': { ar: 'بلاد الغال', en: 'Gaul', color: '#3b5998', flag: '🛡️', ideo: 'monarchy' },
      '724': { ar: 'إيبيريا الرومانية', en: 'Roman Hispania', color: '#a83232', flag: '⚔️', ideo: 'republic' },
      '826': { ar: 'بريطانيا الكلتية', en: 'Celtic Britain', color: '#2b5f7e', flag: '🛡️', ideo: 'monarchy' },
      '682': { ar: 'مملكة الأنباط وسبأ', en: 'Nabatea & Saba', color: '#b8862b', flag: '🏜️', ideo: 'mercantilism' },
      '887': { ar: 'مملكة حمير وسبأ', en: 'Himyar & Saba', color: '#9c6e1f', flag: '👑', ideo: 'monarchy' },
      '760': { ar: 'الإمبراطورية السلوقية', en: 'Seleucid Empire', color: '#6b3fa0', flag: '🐘', ideo: 'monarchy' },
      '368': { ar: 'بابل البارثية', en: 'Parthian Babylon', color: '#58308a', flag: '🦁', ideo: 'monarchy' },
      '392': { ar: 'فترة يايوي اليابانية', en: 'Yayoi Japan', color: '#9e2a2b', flag: '🌅', ideo: 'monarchy' },
      '504': { ar: 'مملكة موريطانيا القديمة', en: 'Ancient Mauretania', color: '#a65e2e', flag: '🐎', ideo: 'monarchy' }
    },
    '1200': {
      '818': { ar: 'السلطنة الأيوبية', en: 'Ayyubid Sultanate', color: '#c9971c', flag: '🦅', ideo: 'monarchy' },
      '760': { ar: 'إمارة دمشق الأيوبية', en: 'Ayyubid Damascus', color: '#b8861b', flag: '⚔️', ideo: 'monarchy' },
      '368': { ar: 'الخلافة العباسية', en: 'Abbasid Caliphate', color: '#1e293b', flag: '☪️', ideo: 'theocracy' },
      '496': { ar: 'الإمبراطورية المغولية', en: 'Mongol Empire', color: '#1e3a5f', flag: '🏹', ideo: 'fascism' },
      '792': { ar: 'سلطنة الروم السلجوقية', en: 'Sultanate of Rum', color: '#2e6f40', flag: '🌙', ideo: 'monarchy' },
      '300': { ar: 'الإمبراطورية البيزنطية', en: 'Byzantine Empire', color: '#6a2c70', flag: '☦️', ideo: 'monarchy' },
      '250': { ar: 'مملكة فرنسا', en: 'Kingdom of France', color: '#2c5b8c', flag: '⚜️', ideo: 'monarchy' },
      '826': { ar: 'مملكة إنجلترا', en: 'Kingdom of England', color: '#9e2a2b', flag: '🦁', ideo: 'monarchy' },
      '276': { ar: 'الإمبراطورية الرومانية المقدسة', en: 'Holy Roman Empire', color: '#b0892a', flag: '👑', ideo: 'monarchy' },
      '356': { ar: 'سلطنة دلهي', en: 'Delhi Sultanate', color: '#1f6f50', flag: '☪️', ideo: 'monarchy' },
      '156': { ar: 'سلالة سونغ', en: 'Song Dynasty', color: '#b85028', flag: '🐉', ideo: 'technocracy' },
      '364': { ar: 'الدولة الخوارزمية', en: 'Khwarazmian Empire', color: '#2e6f56', flag: '☪️', ideo: 'monarchy' },
      '724': { ar: 'مملكة قشتالة وليون', en: 'Kingdom of Castile', color: '#c48f2a', flag: '🏰', ideo: 'monarchy' },
      '504': { ar: 'الدولة الموحدية', en: 'Almohad Caliphate', color: '#b53a2a', flag: '🌙', ideo: 'theocracy' },
      '012': { ar: 'المغرب الأوسط الموحدي', en: 'Almohad Algeria', color: '#a03a2a', flag: '🌙', ideo: 'theocracy' },
      '788': { ar: 'إفريقية الحفصية', en: 'Hafsid Ifriqiya', color: '#8f2e2e', flag: '🌙', ideo: 'monarchy' },
      '643': { ar: 'إمارات الروس / كييف', en: 'Kievan Rus', color: '#3b6e4c', flag: '🛡️', ideo: 'monarchy' },
      '392': { ar: 'شوغونية كاماكورا', en: 'Kamakura Shogunate', color: '#9e2a2b', flag: '⛩️', ideo: 'monarchy' },
      '466': { ar: 'مملكة مالي الناشئة', en: 'Mali Empire', color: '#b8861b', flag: '👑', ideo: 'monarchy' },
      '231': { ar: 'سلالة زاغوي الحبشية', en: 'Zagwe Ethiopia', color: '#2e6f40', flag: '✝️', ideo: 'theocracy' }
    },
    '1444': {
      '818': { ar: 'السلطنة المملوكية', en: 'Mamluk Sultanate', color: '#d4a017', flag: '🦅', ideo: 'monarchy' },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', color: '#2e6f40', flag: '☪️', ideo: 'monarchy' },
      '156': { ar: 'إمبراطورية مينغ', en: 'Ming Dynasty', color: '#c0392b', flag: '🐉', ideo: 'monarchy' },
      '364': { ar: 'الدولة التيمورية', en: 'Timurid Empire', color: '#3b4f9c', flag: '💠', ideo: 'monarchy' },
      '724': { ar: 'تاج قشتالة وأراغون', en: 'Castile & Aragon', color: '#c9a227', flag: '🏰', ideo: 'monarchy' },
      '643': { ar: 'دوقية موسكو الكبرى', en: 'Grand Duchy of Moscow', color: '#3b6e4c', flag: '🐻', ideo: 'monarchy' },
      '380': { ar: 'جمهورية البندقية', en: 'Republic of Venice', color: '#a82c3a', flag: '🦁', ideo: 'mercantilism' },
      '484': { ar: 'إمبراطورية الأزتك', en: 'Aztec Empire', color: '#1f7a6e', flag: '🦅', ideo: 'theocracy' },
      '604': { ar: 'إمبراطورية الإنكا', en: 'Inca Empire', color: '#b56e1f', flag: '☀️', ideo: 'theocracy' },
      '250': { ar: 'مملكة فرنسا', en: 'Kingdom of France', color: '#2c5b8c', flag: '⚜️', ideo: 'monarchy' },
      '826': { ar: 'مملكة إنجلترا', en: 'Kingdom of England', color: '#9e2a2b', flag: '🦁', ideo: 'monarchy' },
      '616': { ar: 'الكومنولث البولندي الليتواني', en: 'Poland-Lithuania', color: '#a8324a', flag: '🦅', ideo: 'monarchy' },
      '620': { ar: 'مملكة البرتغال', en: 'Kingdom of Portugal', color: '#2b5f8c', flag: '⚓', ideo: 'mercantilism' },
      '504': { ar: 'الدولة المرينية بالمغرب', en: 'Marinid Sultanate', color: '#9e2a2b', flag: '🌙', ideo: 'monarchy' },
      '760': { ar: 'الشام المملوكي', en: 'Mamluk Levant', color: '#c49017', flag: '🦅', ideo: 'monarchy' },
      '368': { ar: 'عراق الخروف الأسود', en: 'Qara Qoyunlu Iraq', color: '#3b4a5e', flag: '🐏', ideo: 'monarchy' },
      '682': { ar: 'الحجاز المملوكي ونجد', en: 'Hejaz & Najd', color: '#2e6f40', flag: '☪️', ideo: 'theocracy' },
      '356': { ar: 'إمبراطورية فيجاياناغارا', en: 'Vijayanagara Empire', color: '#c97b28', flag: '🪷', ideo: 'monarchy' },
      '392': { ar: 'شوغونية أشيكاغا', en: 'Ashikaga Shogunate', color: '#a82c3a', flag: '⛩️', ideo: 'monarchy' }
    },
    '1812': {
      '250': { ar: 'الإمبراطورية الفرنسية', en: 'French Empire', color: '#1d4ed8', flag: '🦅', ideo: 'fascism' },
      '818': { ar: 'مصر المحمدية (محمد علي)', en: 'Egypt of Muhammad Ali', color: '#9e2a2b', flag: '🌙', ideo: 'monarchy' },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', color: '#2e6f40', flag: '☪️', ideo: 'monarchy' },
      '643': { ar: 'الإمبراطورية الروسية', en: 'Russian Empire', color: '#2e5c3e', flag: '👑', ideo: 'monarchy' },
      '364': { ar: 'الدولة القاجارية', en: 'Qajar Iran', color: '#226b48', flag: '🦁', ideo: 'monarchy' },
      '040': { ar: 'الإمبراطورية النمساوية', en: 'Austrian Empire', color: '#d4a017', flag: '🦅', ideo: 'monarchy' },
      '156': { ar: 'إمبراطورية تشينغ', en: 'Qing Dynasty', color: '#c9a227', flag: '🐉', ideo: 'monarchy' },
      '826': { ar: 'الإمبراطورية البريطانية', en: 'British Empire', color: '#9e2a2b', flag: '🇬🇧', ideo: 'monarchy' },
      '724': { ar: 'مملكة إسبانيا', en: 'Kingdom of Spain', color: '#c48f2a', flag: '🇪🇸', ideo: 'monarchy' },
      '276': { ar: 'مملكة بروسيا', en: 'Kingdom of Prussia', color: '#334155', flag: '🦅', ideo: 'monarchy' },
      '682': { ar: 'الدولة السعودية الأولى (الدرعية)', en: 'First Saudi State', color: '#1f6f3c', flag: '⚔️', ideo: 'theocracy' },
      '840': { ar: 'الولايات المتحدة المبكرة', en: 'Early United States', color: '#1d4ed8', flag: '🇺🇸', ideo: 'republic' },
      '356': { ar: 'الهند البريطانية وإمارات المراثا', en: 'Maratha & British India', color: '#c8732a', flag: '🇮🇳', ideo: 'monarchy' },
      '392': { ar: 'شوغونية توكوغاوا', en: 'Tokugawa Shogunate', color: '#7f1d1d', flag: '⛩️', ideo: 'monarchy' }
    },
    '1914': {
      '276': { ar: 'الإمبراطورية الألمانية', en: 'German Empire', color: '#475569', flag: '🦅', ideo: 'monarchy' },
      '040': { ar: 'النمسا والمجر', en: 'Austria-Hungary', color: '#cbd5e1', flag: '👑', ideo: 'monarchy' },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', color: '#2e6f40', flag: '☪️', ideo: 'monarchy' },
      '643': { ar: 'الإمبراطورية الروسية', en: 'Russian Empire', color: '#2e5c3e', flag: '👑', ideo: 'monarchy' },
      '818': { ar: 'الخديوية المصرية', en: 'Khedivate of Egypt', color: '#a63434', flag: '🌙', ideo: 'monarchy' },
      '826': { ar: 'الإمبراطورية البريطانية', en: 'British Empire', color: '#9e2a2b', flag: '🇬🇧', ideo: 'monarchy' },
      '250': { ar: 'الجمهورية الفرنسية الثالثة', en: 'French Third Republic', color: '#2563eb', flag: '🇫🇷', ideo: 'republic' },
      '380': { ar: 'مملكة إيطاليا', en: 'Kingdom of Italy', color: '#15803d', flag: '🇮🇹', ideo: 'monarchy' },
      '156': { ar: 'جمهورية الصين (بييانغ)', en: 'Republic of China', color: '#b85028', flag: '🐉', ideo: 'republic' },
      '392': { ar: 'إمبراطورية اليابان', en: 'Empire of Japan', color: '#b91c1c', flag: '☀️', ideo: 'monarchy' }
    },
    '1936': {
      '276': { ar: 'الرايخ الألماني', en: 'German Reich', color: '#334155', flag: '⚫', ideo: 'fascism' },
      '643': { ar: 'الاتحاد السوفييتي', en: 'Soviet Union', color: '#991b1b', flag: '☭', ideo: 'communism' },
      '380': { ar: 'مملكة إيطاليا', en: 'Kingdom of Italy', color: '#166534', flag: '👑', ideo: 'fascism' },
      '392': { ar: 'إمبراطورية اليابان', en: 'Empire of Japan', color: '#b91c1c', flag: '☀️', ideo: 'fascism' },
      '818': { ar: 'المملكة المصرية', en: 'Kingdom of Egypt', color: '#1e6b3c', flag: '🌙', ideo: 'monarchy' },
      '724': { ar: 'الجمهورية الإسبانية الثانية', en: 'Spanish Republic', color: '#c48f2a', flag: '🇪🇸', ideo: 'republic' },
      '616': { ar: 'الجمهورية البولندية الثانية', en: 'Second Polish Republic', color: '#a8324a', flag: '🇵🇱', ideo: 'republic' },
      '792': { ar: 'الجمهورية التركية (أتاتورك)', en: 'Turkish Republic', color: '#b91c1c', flag: '🇹🇷', ideo: 'republic' },
      '364': { ar: 'الدولة البهلوية (إيران)', en: 'Pahlavi Iran', color: '#166534', flag: '🦁', ideo: 'monarchy' },
      '156': { ar: 'جمهورية الصين القومية', en: 'Nationalist China', color: '#1d4ed8', flag: '☀️', ideo: 'republic' }
    },
    '1960': {
      '818': { ar: 'الجمهورية العربية المتحدة', en: 'United Arab Republic', color: '#15803d', flag: '🦅', ideo: 'republic' },
      '643': { ar: 'الاتحاد السوفييتي', en: 'Soviet Union', color: '#991b1b', flag: '☭', ideo: 'communism' },
      '276': { ar: 'ألمانيا الغربية', en: 'West Germany', color: '#475569', flag: '🇩🇪', ideo: 'democracy' },
      '760': { ar: 'الإقليم الشمالي (الجمهورية العربية المتحدة)', en: 'UAR Syria', color: '#15803d', flag: '🦅', ideo: 'republic' },
      '368': { ar: 'الجمهورية العراقية الأولى', en: 'Iraqi Republic', color: '#1e293b', flag: '🇮🇶', ideo: 'republic' },
      '434': { ar: 'المملكة الليبية المتحدة', en: 'Kingdom of Libya', color: '#1f6f3c', flag: '🌙', ideo: 'monarchy' },
      '364': { ar: 'الدولة الإمبراطورية الإيرانية', en: 'Imperial Iran', color: '#166534', flag: '🦁', ideo: 'monarchy' },
      '616': { ar: 'جمهورية بولندا الشعبية', en: "Polish People's Republic", color: '#991b1b', flag: '🇵🇱', ideo: 'communism' }
    }
  };

  function applyHistoricalPopAndCivs(scenario) {
    const eraMult = ERA_POP_MULTIPLIER[String(scenario)] || 1.0;
    const eraCivs = EXPANDED_ERA_CIVILIZATIONS[String(scenario)] || {};
    // Apply authentic historical names, colors, flags, and ideologies
    Object.keys(eraCivs).forEach(nid => {
      const n = state.nations[nid];
      const ov = eraCivs[nid];
      if (!n || !ov) return;
      if (ov.ar) n.nameAr = ov.ar;
      if (ov.en) n.nameEn = ov.en;
      if (ov.color) n.color = ov.color;
      if (ov.flag) n.flag = ov.flag;
      if (ov.ideo) n.ideology = ov.ideo;
    });
    // Normalize each nation's real-world population * historical era multiplier
    const byOwner = {};
    state.provinces.forEach(p => {
      if (!p || p.isSea) return;
      (byOwner[p.owner] = byOwner[p.owner] || []).push(p);
    });
    Object.keys(byOwner).forEach(nid => {
      const provs = byOwner[nid];
      const modernM = REAL_MODERN_POP_M[String(nid)];
      if (!modernM || !provs.length) return;
      const targetPop = Math.max(40000, Math.round(modernM * 1000000 * eraMult));
      const weights = provs.map(p => (p.terrain === 'fertile' || p.terrain === 'river') ? 2.6 : (p.terrain === 'desert' || p.terrain === 'arctic' ? 0.35 : 1.0));
      const sumW = weights.reduce((a, b) => a + b, 0) || 1;
      provs.forEach((p, idx) => {
        p.pop = Math.max(12000, Math.round(targetPop * (weights[idx] / sumW)));
      });
    });
  }

  function classifyRealBiome(pLon, pLat, rawId, pNameEn) {
    const nm = String(pNameEn || '').toLowerCase();
    if (pLat > 63 || pLat < -57 || rawId === '304') return 'arctic';
    const isNileName = /cairo|giza|alex|delta|mansoura|tanta|zagazig|damietta|qalyub|sharq|gharbi|menouf|beheira|kafr|faiyum|fayoum|beni suef|minya|assiut|asyut|sohag|qena|luxor|aswan|khartoum|nile|port said|ismailia|suez/.test(nm);
    if ((pLat >= 22.0 && pLat <= 31.8 && pLon >= 29.7 && pLon <= 32.8 && (rawId === '818' || isNileName)) || (rawId === '818' && isNileName)) return 'fertile';
    if (rawId === '818' && /sinai|new valley|wadi|matruh|matrouh|red sea|desert|siwa/.test(nm)) return 'desert';
    if (rawId === '818') {
      if (pLat > 29.9 && pLon >= 29.9 && pLon <= 32.2) return 'fertile';
      if (pLat >= 23.8 && pLat <= 30.0 && Math.abs(pLon - (31.2 - (30.0 - pLat) * 0.08 + (pLat < 26.8 ? 1.2 : 0))) < 0.72) return 'fertile';
      return 'desert';
    }
    if ((pLat >= 29.5 && pLat <= 36.2 && pLon >= 41.0 && pLon <= 48.2 && ['368','760'].includes(rawId)) ||
        (pLat >= 21.8 && pLat <= 29.8 && pLon >= 76.0 && pLon <= 90.5) ||
        (pLat >= 29.0 && pLat <= 33.5 && pLon >= 111.0 && pLon <= 122.0)) return 'fertile';
    if (['756','040','524','064','004','604','152','578','364','068'].includes(rawId)) return 'mountain';
    if ((pLat >= 27.5 && pLat <= 38.0 && pLon >= 72.0 && pLon <= 104.0) ||
        (pLat >= 44.5 && pLat <= 47.8 && pLon >= 5.5 && pLon <= 15.5) ||
        (pLat >= 32.0 && pLat <= 36.5 && pLon >= -8.0 && pLon <= 7.0) ||
        (pLat >= 36.0 && pLat <= 49.0 && pLon >= -118.0 && pLon <= -104.0) ||
        (pLat >= -52.0 && pLat <= 10.0 && pLon >= -78.0 && pLon <= -66.0)) return 'mountain';
    if ((pLat >= 15.5 && pLat <= 33.2 && pLon >= -17.0 && pLon <= 60.0) ||
        (pLat >= 37.5 && pLat <= 45.0 && pLon >= 76.0 && pLon <= 112.0) ||
        (pLat >= -31.5 && pLat <= -19.0 && pLon >= 114.0 && pLon <= 142.0) ||
        (pLat >= -29.0 && pLat <= -18.0 && pLon >= 14.0 && pLon <= 26.0) ||
        (pLat >= 26.0 && pLat <= 36.5 && pLon >= -117.0 && pLon <= -106.0)) return 'desert';
    if ((pLat >= -12.0 && pLat <= 5.5 && pLon >= -74.0 && pLon <= -48.0) ||
        (pLat >= -6.0 && pLat <= 5.5 && pLon >= 11.0 && pLon <= 29.0) ||
        (pLat >= -8.5 && pLat <= 12.0 && pLon >= 96.0 && pLon <= 148.0)) return 'jungle';
    if (pLat >= 48.0 && pLat <= 63.0 && (pLon <= -55.0 || pLon >= 5.0)) return 'forest';
    if ((pLat >= 40.0 && pLat <= 52.0 && pLon >= 44.0 && pLon <= 92.0) ||
        (pLat >= -18.0 && pLat <= 14.0 && pLon >= -16.0 && pLon <= 46.0)) return 'steppe';
    return 'plains';
  }

  function initCampaign(scenario, playerId, silent = false) {
    state.scenario = scenario; state.playerId = playerId;
    state.turn = 1; state.month = 0; state.collapsed = false; state.resolvingTurn = false;
    state.year = scenario === '1444' ? 1444 : (scenario === '1812' ? 1812 : (scenario === '1914' ? 1914 : (scenario === '1936' ? 1936 : (scenario === '1960' ? 1960 : (scenario === '1200' ? 1200 : (scenario === '-100' ? -100 : 2026))))));
    state.speed = 0; state.marches = []; state.queuedMarches = []; state.clashes = []; state.captureFlashes = []; state.sparks = []; state.floats = []; state.sectors = []; state.events = []; state.pendingOffers = []; state.hazards = [];
    state.lastDisasterTurn = 0;
    state.selectedProvIdx = null; state.targetingFromIdx = null;
    state.countries = []; state.provinces = []; state.seaZones = []; state.nations = {};
    state.dirtyMap = true;
    document.getElementById('turn-phase-pill').classList.add('hidden');

    const baseTech = scenario === 'modern' ? 0.35 : (scenario === '1960' ? 0.30 : (scenario === '1936' ? 0.26 : (scenario === '1914' ? 0.22 : 0.16)));
    const geometries = topologyData.objects.countries.geometries;
    const features = topojson.feature(topologyData, topologyData.objects.countries).features;
    const rawNeighbors = topojson.neighbors(geometries);
    const origToCIdx = {}, idToCIndices = {};

    features.forEach((f, origIdx) => {
      const rawId = String(f.id || ('X' + origIdx));
      if (rawId === '010') return;
      const pathStr = pathGen(f);
      if (!pathStr) return;
      const bounds = pathGen.bounds(f), pxArea = Math.max(1, pathGen.area(f));
      if (!pathStr || !Number.isFinite(bounds[0][0]) || !Number.isFinite(bounds[1][0]) || !Number.isFinite(pxArea)) return;
      const cIdx = state.countries.length;

      let ownerId = (typeof geoResolveEraOwner === 'function') ? geoResolveEraOwner(rawId, scenario) : rawId;

      if (!state.nations[ownerId]) {
        const fallbackName = (f.properties && f.properties.name) || ownerId;
        const eraProf = (typeof geoGetEraNationProfile === 'function')
          ? geoGetEraNationProfile(ownerId, scenario, fallbackName)
          : null;
        const vis = (typeof atlasGetNationVisualForEra === 'function')
          ? atlasGetNationVisualForEra(ownerId, scenario)
          : null;
        const np = NATION_PRESETS[ownerId];
        const nameAr = (vis && vis.ar) || (eraProf && eraProf.ar) || (np ? np.ar : fallbackName);
        const nameEn = (vis && vis.en) || (eraProf && eraProf.en) || (np ? np.en : fallbackName);
        const ideo = (eraProf && eraProf.ideo) || (np ? np.ideo : 'republic');
        const tier = (eraProf && eraProf.tier) || (np ? np.tier : 2);
        const finalFlag = (vis && vis.flag) || (eraProf && eraProf.flag) || (np ? np.flag : '🌍');
        const finalColor = (vis && vis.color) || (eraProf && eraProf.color) || (np ? np.color : hashColor(ownerId));
        const nEntry = createNationEntry(ownerId, nameAr, nameEn, finalFlag, finalColor, ideo, tier, baseTech, playerId);
        if (vis && vis.borderColor) nEntry.borderColor = vis.borderColor;
        if (vis && vis.shape) nEntry.shape = vis.shape;
        state.nations[ownerId] = nEntry;
      }

      const presetProvs = NATION_PRESETS[rawId] && NATION_PRESETS[rawId].provs;
      let numProvs = presetProvs ? presetProvs.length :
        (pxArea > 3500 ? 14 : pxArea > 1400 ? 9 : pxArea > 500 ? 6 : pxArea > 180 ? 4 : pxArea > 65 ? 2 : 1);

      const countryObj = { cIdx, origIdx, id: rawId, feature: f, path2d: new Path2D(pathStr), bounds, pxArea, provIndices: [], labelPos: pathGen.centroid(f) };
      origToCIdx[origIdx] = cIdx; idToCIndices[rawId] = idToCIndices[rawId] || []; idToCIndices[rawId].push(cIdx);
      state.countries.push(countryObj);

      const rand = mulberry32(Number(rawId.replace(/\D/g,'')) + origIdx * 97 + 13), seeds = [];
      const minX = bounds[0][0], minY = bounds[0][1], maxX = bounds[1][0], maxY = bounds[1][1];
      let hasGeoSeeds = false;
      if (numProvs === 1) {
        const cen = pathGen.centroid(f); seeds.push((cen && !isNaN(cen[0])) ? cen : [(minX + maxX) / 2, (minY + maxY) / 2]);
      } else if (presetProvs && presetProvs[0] && presetProvs[0].length >= 4) {
        hasGeoSeeds = true;
        presetProvs.forEach(pp => {
          const pt = projection([pp[2], pp[3]]);
          if (pt && !isNaN(pt[0])) seeds.push(pt);
        });
      } else {
        let attempts = 0;
        while (seeds.length < numProvs && attempts < numProvs * 80) {
          attempts++;
          const wx = minX + rand() * (maxX - minX), wy = minY + rand() * (maxY - minY), geo = projection.invert([wx, wy]);
          if (!geo || isNaN(geo[0]) || !d3.geoContains(f, geo)) continue;
          const minDist = Math.sqrt(pxArea / numProvs) * 0.52;
          if (seeds.every(s => Math.hypot(s[0] - wx, s[1] - wy) >= minDist)) seeds.push([wx, wy]);
        }
        if (seeds.length === 0) { const cen = pathGen.centroid(f); seeds.push((cen && !isNaN(cen[0])) ? cen : [(minX + maxX) / 2, (minY + maxY) / 2]); }
      }

      let voronoi = d3.Delaunay.from(seeds).voronoi([minX - 4, minY - 4, maxX + 4, maxY + 4]);
      if (!hasGeoSeeds && seeds.length > 2) {
        for (let iter = 0; iter < 2; iter++) {
          for (let k = 0; k < seeds.length; k++) {
            const poly = voronoi.cellPolygon(k);
            if (!poly || poly.length < 3) continue;
            let sx = 0, sy = 0;
            poly.forEach(pt => { sx += pt[0]; sy += pt[1]; });
            const nx = sx / poly.length, ny = sy / poly.length, geo = projection.invert([nx, ny]);
            if (geo && !isNaN(geo[0]) && d3.geoContains(f, geo)) seeds[k] = [nx, ny];
          }
          voronoi = d3.Delaunay.from(seeds).voronoi([minX - 4, minY - 4, maxX + 4, maxY + 4]);
        }
      }
      const baseNameAr = NATION_PRESETS[rawId] ? NATION_PRESETS[rawId].ar : (f.properties.name || rawId);
      const baseNameEn = NATION_PRESETS[rawId] ? NATION_PRESETS[rawId].en : (f.properties.name || rawId);
      const tier = (NATION_PRESETS[ownerId] && NATION_PRESETS[ownerId].tier) || 2;
      const geoCenter = d3.geoCentroid(f) || [0, 0], baseLat = Math.abs(geoCenter[1]), baseLon = geoCenter[0];
      let terrain = 'plains';
      if (baseLat > 62) terrain = 'arctic';
      else if (baseLat > 14 && baseLat < 33 && baseLon > -15 && baseLon < 60) terrain = 'desert';
      else if (pxArea > 800 && baseLat > 45) terrain = 'forest';
      else if (['756','040','524','004','604','152','578','364'].includes(rawId)) terrain = 'mountain';

      const isCountryCoastal = NATION_PRESETS[rawId] ? !!NATION_PRESETS[rawId].coastal : (pxArea > 90);
      const dirAr = ['شمال', 'جنوب', 'شرق', 'غرب', 'وسط', 'شمال شرق', 'شمال غرب', 'جنوب شرق', 'جنوب غرب'];
      const dirEn = ['North', 'South', 'East', 'West', 'Central', 'NE', 'NW', 'SE', 'SW'];

      const localProvIndices = [];
      for (let k = 0; k < seeds.length; k++) {
        const cellPoly = voronoi.cellPolygon(k);
        let cellPath = countryObj.path2d;
        if (seeds.length > 1 && cellPoly && cellPoly.length >= 3) {
          cellPath = new Path2D('M' + cellPoly.map(pt => pt[0].toFixed(1) + ',' + pt[1].toFixed(1)).join('L') + 'Z');
        }
        let pNameAr = baseNameAr, pNameEn = baseNameEn;
        if (seeds.length > 1) {
          if (presetProvs && presetProvs[k]) { pNameAr = presetProvs[k][0]; pNameEn = presetProvs[k][1]; }
          else { const dIdx = k % dirAr.length; pNameAr = `${dirAr[dIdx]} ${baseNameAr}`; pNameEn = `${dirEn[dIdx]} ${baseNameEn}`; }
        }
        const areaPerProv = pxArea / seeds.length;
        const popShare = Math.round((380000 + Math.sqrt(areaPerProv) * 160000 + Math.min(areaPerProv, 450) * 3200) * (0.55 + tier * 0.35));
        const econShare = Math.round((1400 + Math.sqrt(areaPerProv) * 320 + Math.min(areaPerProv, 450) * 6) * (0.65 + tier * 0.30));
        const troopsShare = Math.round(econShare * (scenario === '1936' || scenario === '1914' ? 1.15 : 0.85));
        const provCoastal = isCountryCoastal && (seeds.length === 1 || k % 2 === 1 || k === 0);

        const oilCountries = ['682','368','364','784','414','634','048','434','012','643','840','578','566','818','124'];
        const resPool = ['wheat', 'iron', 'trade', 'tech'];
        let resource = (presetProvs && presetProvs[k] && presetProvs[k][4]) ? presetProvs[k][4]
          : (oilCountries.includes(rawId) && k % 3 === 1 ? 'oil' : (provCoastal && k % 2 === 0 ? 'trade' : resPool[(k + rawId.charCodeAt(0)) % resPool.length]));
        const pIdx = state.provinces.length;
        state.provinces.push({
          idx: pIdx, cIdx, id: rawId + '_' + k, origCountryId: rawId, name: pNameAr, nameEn: pNameEn,
          cellPath2d: cellPath, centroid: seeds[k], seed: seeds[k], areaShare: pxArea / seeds.length,
          neighbors: [], coastal: provCoastal, isSea: false, isMicro: false, resource,
          owner: ownerId, coreOwner: ownerId, troops: troopsShare, pop: popShare, econ: econShare,
          infra: 1, stability: 92, culture: 1,
          terrain: (function() {
            const pg = projection.invert(seeds[k]);
            return (pg && !isNaN(pg[0])) ? classifyRealBiome(pg[0], pg[1], rawId, pNameEn) : terrain;
          })(),
          buildings: { farm: 0, workshop: 0, oilRefinery: 0, fort: 0, university: 0, port: 0, watchtower: 0, depot: 0 }
        });
        if (state.nations[ownerId].capitalIdx === null) state.nations[ownerId].capitalIdx = pIdx;
        countryObj.provIndices.push(pIdx); localProvIndices.push(pIdx);
      }

      for (let k = 0; k < seeds.length; k++) {
        for (const nbK of voronoi.neighbors(k)) {
          const pA = localProvIndices[k], pB = localProvIndices[nbK];
          if (pA !== undefined && pB !== undefined && pA !== pB && !state.provinces[pA].neighbors.includes(pB)) state.provinces[pA].neighbors.push(pB);
        }
      }
    });

    state.countries.forEach(cA => {
      (rawNeighbors[cA.origIdx] || []).forEach(nOrig => {
        const cBIdx = origToCIdx[nOrig];
        if (cBIdx === undefined || cBIdx === cA.cIdx) return;
        const cB = state.countries[cBIdx], pairs = [];
        cA.provIndices.forEach(pa => cB.provIndices.forEach(pb => {
          pairs.push({ pa, pb, d: Math.hypot(state.provinces[pa].seed[0] - state.provinces[pb].seed[0], state.provinces[pa].seed[1] - state.provinces[pb].seed[1]) });
        }));
        pairs.sort((x, y) => x.d - y.d);
        pairs.slice(0, 2).forEach(({ pa, pb }) => {
          if (!state.provinces[pa].neighbors.includes(pb)) state.provinces[pa].neighbors.push(pb);
          if (!state.provinces[pb].neighbors.includes(pa)) state.provinces[pb].neighbors.push(pa);
        });
      });
    });

    MICROSTATES.forEach(ms => {
      if (idToCIndices[ms.id]) return;
      const pt = projection([ms.lon, ms.lat]);
      if (!pt || isNaN(pt[0])) return;
      const circle = makeRealisticMicrostatePath(ms.id, pt[0], pt[1], ms.r * 1.15);
      const cIdx = state.countries.length;
      const cObj = { cIdx, origIdx: -1, id: ms.id, feature: null, path2d: circle, bounds: [[pt[0] - ms.r, pt[1] - ms.r], [pt[0] + ms.r, pt[1] + ms.r]], pxArea: Math.PI * ms.r * ms.r, provIndices: [], labelPos: pt, isMicro: true, microRadius: ms.r };
      state.countries.push(cObj);
      idToCIndices[ms.id] = [cIdx];

      if (!state.nations[ms.id]) state.nations[ms.id] = createNationEntry(ms.id, ms.ar, ms.en, ms.flag, ms.color, ms.ideo, 2, baseTech, playerId);
      const pIdx = state.provinces.length;
      state.provinces.push({
        idx: pIdx, cIdx, id: ms.id + '_0', origCountryId: ms.id, name: ms.ar, nameEn: ms.en,
        cellPath2d: circle, centroid: pt, seed: pt, areaShare: 35,
        neighbors: [], coastal: ms.coastal, isSea: false, isMicro: true, microRadius: ms.r,
        owner: ms.id, coreOwner: ms.id, troops: 1400, pop: 650000, econ: 1800,
        infra: 2, stability: 94, culture: 1, terrain: 'plains',
        resource: ['048','634','414'].includes(ms.id) ? 'oil' : 'trade',
        buildings: { farm: 0, workshop: 0, oilRefinery: 0, fort: 0, university: 0, port: ms.coastal ? 1 : 0, watchtower: 0, depot: 0 }
      });
      state.nations[ms.id].capitalIdx = pIdx;
      cObj.provIndices.push(pIdx);

      ms.land.forEach(nid => {
        const targetC = idToCIndices[nid] && state.countries[idToCIndices[nid][0]];
        if (targetC && targetC.provIndices.length) {
          let bestP = targetC.provIndices[0], bestD = Infinity;
          targetC.provIndices.forEach(tp => {
            const d = Math.hypot(state.provinces[tp].seed[0] - pt[0], state.provinces[tp].seed[1] - pt[1]);
            if (d < bestD) { bestD = d; bestP = tp; }
          });
          if (!state.provinces[pIdx].neighbors.includes(bestP)) state.provinces[pIdx].neighbors.push(bestP);
          if (!state.provinces[bestP].neighbors.includes(pIdx)) state.provinces[bestP].neighbors.push(pIdx);
        }
      });
    });

    const seaIdToIdx = {};
    const seaSourceList = (typeof SEA_REALISTIC_GRID !== 'undefined' && Array.isArray(SEA_REALISTIC_GRID) && SEA_REALISTIC_GRID.length > 0)
      ? SEA_REALISTIC_GRID
      : SEA_ZONES_DEF;
    seaSourceList.forEach(sz => {
      const pt = projection([sz.lon, sz.lat]);
      if (!pt || isNaN(pt[0])) return;
      const rVal = sz.r || sz.radius || 18;
      const pIdx = state.provinces.length;
      const szObj = {
        idx: pIdx, cIdx: -1, id: sz.id, origCountryId: sz.id, name: sz.ar, nameEn: sz.en,
        cellPath2d: makeHexPath(pt[0], pt[1], rVal), centroid: pt, seed: pt, areaShare: rVal * rVal, radius: rVal,
        neighbors: [], coastal: false, isSea: true, owner: 'SEA', coreOwner: 'SEA',
        troops: 0, pop: 0, econ: 0, infra: 1, stability: 100, culture: 0, terrain: 'sea',
        buildings: {}, fleets: {}, lon: sz.lon, lat: sz.lat
      };
      state.provinces.push(szObj);
      state.seaZones.push(szObj);
      seaIdToIdx[sz.id] = pIdx;
    });

    seaSourceList.forEach(sz => {
      const a = seaIdToIdx[sz.id];
      if (a === undefined) return;
      if (Array.isArray(sz.links)) {
        sz.links.forEach(lid => {
          const b = seaIdToIdx[lid];
          if (b !== undefined && !state.provinces[a].neighbors.includes(b)) {
            state.provinces[a].neighbors.push(b);
            state.provinces[b].neighbors.push(a);
          }
        });
      } else {
        // Connect each realistic sea zone to its closest 3 neighboring sea zones
        const nearby = state.seaZones
          .filter(other => other.idx !== a)
          .map(other => ({ idx: other.idx, d: Math.hypot(other.centroid[0] - state.provinces[a].centroid[0], other.centroid[1] - state.provinces[a].centroid[1]) }))
          .sort((x, y) => x.d - y.d)
          .slice(0, 3);
        nearby.forEach(nb => {
          if (nb.d < 360 && !state.provinces[a].neighbors.includes(nb.idx)) {
            state.provinces[a].neighbors.push(nb.idx);
            state.provinces[nb.idx].neighbors.push(a);
          }
        });
      }
    });

    state.provinces.forEach(p => {
      if (p.isSea || !p.coastal) return;
      const dists = state.seaZones.map(sz => ({ idx: sz.idx, d: Math.hypot(sz.centroid[0] - p.centroid[0], sz.centroid[1] - p.centroid[1]) }));
      dists.sort((a, b) => a.d - b.d);
      if (dists.length > 0 && dists[0].d < 340) { p.neighbors.push(dists[0].idx); state.provinces[dists[0].idx].neighbors.push(p.idx); }
      if (dists.length > 1 && dists[1].d < 190) { p.neighbors.push(dists[1].idx); state.provinces[dists[1].idx].neighbors.push(p.idx); }
    });

    window.globalCostMultiplier = 1.0;
    applyHistoricalPopAndCivs(scenario);
    if (typeof worldApplyEraDiplomacy === 'function') {
      worldApplyEraDiplomacy(scenario);
    } else {
      if (scenario === '1936') { setWar('276', '616'); setAlliance('826', '250'); setAlliance('276', '380'); }
      if (scenario === '1914') { setWar('276', '250'); setWar('276', '643'); setAlliance('276', '792'); setAlliance('826', '250'); }
    }
    if (typeof window.updateUltimateEraBadge === 'function') window.updateUltimateEraBadge();

    state.dirtyMap = true;
    if (!silent) {
      const pProvs = state.provinces.filter(p => !p.isSea && p.owner === state.playerId);
      if (pProvs.length > 0) focusOnPoint(pProvs[0].centroid[0], pProvs[0].centroid[1], 2.8);
      else resetCamera();
      updateSpeedButtons(); updateHUD();
      logEvent(lang === 'ar' ? `بدأت الحملة! تقود ${getNationName(state.playerId)}.` : `Campaign started! Leading ${getNationName(state.playerId)}.`);
    }
  }

  function getNationName(nid) {
    if (nid === 'SEA') return lang === 'ar' ? 'بحر مفتوح (محايد)' : 'Open Sea (Neutral)';
    const n = state.nations[nid]; return n ? (lang === 'ar' ? n.nameAr : n.nameEn) : nid;
  }
  function getProvName(p) { return lang === 'ar' ? p.name : p.nameEn; }

  function setWar(a, b) {
    if (!state.nations[a] || !state.nations[b] || a === b || a === 'SEA' || b === 'SEA') return;
    state.nations[a].wars.add(b); state.nations[b].wars.add(a);
    state.nations[a].allies.delete(b); state.nations[b].allies.delete(a);
    state.nations[a].nap.delete(b); state.nations[b].nap.delete(a);
    state.nations[a].relations[b] = -85; state.nations[b].relations[a] = -85;
  }
  function setAlliance(a, b) {
    if (!state.nations[a] || !state.nations[b] || a === b) return;
    state.nations[a].allies.add(b); state.nations[b].allies.add(a);
    state.nations[a].relations[b] = 80; state.nations[b].relations[a] = 80;
  }

  function isProvinceVisible(p) {
    if (!state.fogOfWar) return true;
    if (p.isSea) {
      if (p.fleets && p.fleets[state.playerId] > 0) return true;
      return p.neighbors.some(ni => { const nb = state.provinces[ni]; return nb && (nb.owner === state.playerId || (nb.isSea && nb.fleets && nb.fleets[state.playerId] > 0)); });
    }
    if (p.owner === state.playerId) return true;
    for (let i = 0; i < p.neighbors.length; i++) {
      const nb = state.provinces[p.neighbors[i]];
      if (nb.owner === state.playerId || (nb.isSea && nb.fleets && nb.fleets[state.playerId] > 0)) return true;
      for (let j = 0; j < nb.neighbors.length; j++) {
        const nb2 = state.provinces[nb.neighbors[j]];
        if (!nb2.isSea && nb2.owner === state.playerId && nb2.buildings.watchtower > 0) return true;
      }
    }
    return false;
  }

  function isProvinceEncircled(p) {
    if (p.isSea) return false;
    const n = state.nations[p.owner];
    if (!n || p.idx === n.capitalIdx || p.buildings.port > 0) return false;
    return !p.neighbors.some(ni => { const nb = state.provinces[ni]; return !nb.isSea && nb.owner === p.owner; });
  }

  // ==================== LOGICAL ECONOMY, INFRASTRUCTURE-UNREST & DIPLOMACY ====================


// ============================================================================
// SECTION 2: ERA DIPLOMACY, HISTORICAL ALLIANCES & CAMPAIGN INITIALIZERS
// ============================================================================
const WORLD_ERA_DIPLOMACY_MATRIX = {
  '-100': {
    wars: [['380', '818'], ['380', '364']],
    alliances: [['818', '300']],
    trades: [['818', '356'], ['380', '300']]
  },
  '1200': {
    wars: [['496', '364'], ['818', '250']],
    alliances: [['818', '792']],
    trades: [['818', '356'], ['818', '380']]
  },
  '1444': {
    wars: [['792', '348']],
    alliances: [['818', '682'], ['792', '012']],
    trades: [['818', '380'], ['818', '356'], ['792', '250']]
  },
  '1812': {
    wars: [['250', '826'], ['250', '643']],
    alliances: [['826', '643'], ['826', '620']],
    trades: [['818', '250'], ['826', '356']]
  },
  '1914': {
    wars: [['276', '250'], ['276', '643'], ['040', '643']],
    alliances: [['276', '792'], ['276', '040'], ['826', '250'], ['250', '643']],
    trades: [['840', '826'], ['840', '250']]
  },
  '1936': {
    wars: [['276', '616']],
    alliances: [['826', '250'], ['276', '380']],
    trades: [['840', '826'], ['840', '124']]
  },
  '1960': {
    wars: [],
    alliances: [['840', '826'], ['840', '250'], ['840', '276'], ['643', '156']],
    trades: [['840', '276'], ['840', '392'], ['818', '356']]
  },
  'modern': {
    wars: [],
    alliances: [['818', '682'], ['818', '784'], ['840', '826']],
    trades: [['818', '682'], ['818', '276'], ['840', '124'], ['156', '643']]
  }
};

function worldApplyEraDiplomacy(scenario) {
  const cfg = WORLD_ERA_DIPLOMACY_MATRIX[String(scenario || 'modern')] || WORLD_ERA_DIPLOMACY_MATRIX.modern;
  if (!state || !state.nations) return 0;
  let applied = 0;
  (cfg.alliances || []).forEach(pair => {
    if (state.nations[pair[0]] && state.nations[pair[1]]) {
      setAlliance(pair[0], pair[1]);
      applied++;
    }
  });
  (cfg.trades || []).forEach(pair => {
    const a = state.nations[pair[0]], b = state.nations[pair[1]];
    if (a && b && a.trade && b.trade) {
      a.trade.add(pair[1]);
      b.trade.add(pair[0]);
      applied++;
    }
  });
  (cfg.wars || []).forEach(pair => {
    if (state.nations[pair[0]] && state.nations[pair[1]]) {
      setWar(pair[0], pair[1]);
      applied++;
    }
  });
  return applied;
}

function worldVerifyAdjacencyGraph() {
  if (!state || !state.provinces) return { ok: false, totalProvs: 0, isolatedLand: 0, isolatedSea: 0 };
  let isolatedLand = 0, isolatedSea = 0;
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p) continue;
    if (!p.neighbors || p.neighbors.length === 0) {
      if (p.isSea) isolatedSea++;
      else isolatedLand++;
    }
  }
  return {
    ok: true,
    totalProvs: state.provinces.length,
    landProvs: state.provinces.filter(p => p && !p.isSea).length,
    seaZones: state.seaZones ? state.seaZones.length : 0,
    isolatedLand,
    isolatedSea
  };
}

function worldFindShortestRoute(fromIdx, toIdx, allowSea) {
  if (!state || !state.provinces || !state.provinces[fromIdx] || !state.provinces[toIdx]) return [];
  if (fromIdx === toIdx) return [fromIdx];
  const visited = new Set([fromIdx]);
  const parent = {};
  const queue = [fromIdx];
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr === toIdx) {
      const path = [];
      let step = toIdx;
      while (step !== undefined) {
        path.push(step);
        step = parent[step];
      }
      return path.reverse();
    }
    const nbs = state.provinces[curr].neighbors || [];
    for (let i = 0; i < nbs.length; i++) {
      const nbIdx = nbs[i];
      if (visited.has(nbIdx)) continue;
      const nb = state.provinces[nbIdx];
      if (!nb) continue;
      if (!allowSea && nb.isSea) continue;
      visited.add(nbIdx);
      parent[nbIdx] = curr;
      queue.push(nbIdx);
    }
  }
  return [];
}

function worldComputeNationGeographySummary(nid) {
  if (!state || !state.provinces) return null;
  const owned = state.provinces.filter(p => p && !p.isSea && p.owner === nid);
  if (owned.length === 0) return { nationId: nid, provCount: 0, coastalCount: 0, coreCount: 0, avgInfra: 0 };
  let coastalCount = 0, coreCount = 0, infraSum = 0;
  for (let i = 0; i < owned.length; i++) {
    if (owned[i].coastal) coastalCount++;
    if (owned[i].coreOwner === nid) coreCount++;
    infraSum += (owned[i].infra || 1);
  }
  return {
    nationId: nid,
    provCount: owned.length,
    coastalCount,
    coreCount,
    avgInfra: Number((infraSum / owned.length).toFixed(2))
  };
}


// World Theater Module 1: Nile Delta Theater
const WORLD_CFG_THEATERNILEDELTA = {
  id: 'TheaterNileDelta',
  nameAr: 'مسرح دلتا النيل',
  nameEn: 'Nile Delta Theater',
  anchorCountryId: '818',
  adjacentSeaId: 'SEA_EMED',
  supplyWeight: 1.05,
  fortificationPriority: 50
};


// World Theater Module 2: Upper Nile Theater
const WORLD_CFG_THEATERUPPERNILE = {
  id: 'TheaterUpperNile',
  nameAr: 'مسرح صعيد النيل',
  nameEn: 'Upper Nile Theater',
  anchorCountryId: '818',
  adjacentSeaId: 'SEA_RED_N',
  supplyWeight: 1.10,
  fortificationPriority: 60
};


// World Theater Module 3: Sinai-Levant Theater
const WORLD_CFG_THEATERSINAILEVANT = {
  id: 'TheaterSinaiLevant',
  nameAr: 'مسرح سيناء والشام',
  nameEn: 'Sinai-Levant Theater',
  anchorCountryId: '818',
  adjacentSeaId: 'SEA_EMED',
  supplyWeight: 1.15,
  fortificationPriority: 70
};


// World Theater Module 4: Hejaz Red Sea Theater
const WORLD_CFG_THEATERHEJAZCOAST = {
  id: 'TheaterHejazCoast',
  nameAr: 'مسرح الحجاز والبحر الأحمر',
  nameEn: 'Hejaz Red Sea Theater',
  anchorCountryId: '682',
  adjacentSeaId: 'SEA_RED_N',
  supplyWeight: 1.20,
  fortificationPriority: 80
};


// World Theater Module 5: Najd Interior Theater
const WORLD_CFG_THEATERNAJDINTERIOR = {
  id: 'TheaterNajdInterior',
  nameAr: 'مسرح نجد واليمامة',
  nameEn: 'Najd Interior Theater',
  anchorCountryId: '682',
  adjacentSeaId: 'SEA_GULF',
  supplyWeight: 1.00,
  fortificationPriority: 90
};


// World Theater Module 6: Gulf & Hormuz Theater
const WORLD_CFG_THEATERGULFHORMUZ = {
  id: 'TheaterGulfHormuz',
  nameAr: 'مسرح الخليج وهرمز',
  nameEn: 'Gulf & Hormuz Theater',
  anchorCountryId: '682',
  adjacentSeaId: 'SEA_GULF',
  supplyWeight: 1.05,
  fortificationPriority: 40
};


// World Theater Module 7: Tigris-Euphrates Theater
const WORLD_CFG_THEATERTIGRISEUPHRATES = {
  id: 'TheaterTigrisEuphrates',
  nameAr: 'مسرح دجلة والفرات',
  nameEn: 'Tigris-Euphrates Theater',
  anchorCountryId: '368',
  adjacentSeaId: 'SEA_GULF',
  supplyWeight: 1.10,
  fortificationPriority: 50
};


// World Theater Module 8: West Anatolia & Aegean
const WORLD_CFG_THEATERANATOLIAWEST = {
  id: 'TheaterAnatoliaWest',
  nameAr: 'مسرح غرب الأناضول وبحر إيجة',
  nameEn: 'West Anatolia & Aegean',
  anchorCountryId: '792',
  adjacentSeaId: 'SEA_AEGEAN',
  supplyWeight: 1.15,
  fortificationPriority: 60
};


// World Theater Module 9: East Anatolia & Caucasus
const WORLD_CFG_THEATERANATOLIAEAST = {
  id: 'TheaterAnatoliaEast',
  nameAr: 'مسرح شرق الأناضول والقوقاز',
  nameEn: 'East Anatolia & Caucasus',
  anchorCountryId: '792',
  adjacentSeaId: 'SEA_BLACK',
  supplyWeight: 1.20,
  fortificationPriority: 70
};


// World Theater Module 10: Bosphorus & Marmara
const WORLD_CFG_THEATERBOSPHORUSMARMARA = {
  id: 'TheaterBosphorusMarmara',
  nameAr: 'مسرح البوسفور ومرمرة',
  nameEn: 'Bosphorus & Marmara',
  anchorCountryId: '792',
  adjacentSeaId: 'SEA_MARMARA',
  supplyWeight: 1.00,
  fortificationPriority: 80
};


// World Theater Module 11: Greece & Aegean Islands
const WORLD_CFG_THEATERGREECEISLANDS = {
  id: 'TheaterGreeceIslands',
  nameAr: 'مسرح اليونان والجزر',
  nameEn: 'Greece & Aegean Islands',
  anchorCountryId: '300',
  adjacentSeaId: 'SEA_AEGEAN',
  supplyWeight: 1.05,
  fortificationPriority: 90
};


// World Theater Module 12: Balkans & Danube
const WORLD_CFG_THEATERBALKANSDANUBE = {
  id: 'TheaterBalkansDanube',
  nameAr: 'مسرح البلقان والدانوب',
  nameEn: 'Balkans & Danube',
  anchorCountryId: '688',
  adjacentSeaId: 'SEA_BLACK',
  supplyWeight: 1.10,
  fortificationPriority: 40
};


// World Theater Module 13: Italian Peninsula
const WORLD_CFG_THEATERITALIANBOOT = {
  id: 'TheaterItalianBoot',
  nameAr: 'مسرح شبه الجزيرة الإيطالية',
  nameEn: 'Italian Peninsula',
  anchorCountryId: '380',
  adjacentSeaId: 'SEA_TYRRHENIAN',
  supplyWeight: 1.15,
  fortificationPriority: 50
};


// World Theater Module 14: Sicily-Tunis Narrows
const WORLD_CFG_THEATERSICILYTUNIS = {
  id: 'TheaterSicilyTunis',
  nameAr: 'مسرح صقلية وتونس',
  nameEn: 'Sicily-Tunis Narrows',
  anchorCountryId: '788',
  adjacentSeaId: 'SEA_WMED',
  supplyWeight: 1.20,
  fortificationPriority: 60
};


// World Theater Module 15: Central Maghreb Coast
const WORLD_CFG_THEATERMAGHREBALGIERS = {
  id: 'TheaterMaghrebAlgiers',
  nameAr: 'مسرح الجزائر والوسط',
  nameEn: 'Central Maghreb Coast',
  anchorCountryId: '012',
  adjacentSeaId: 'SEA_WMED',
  supplyWeight: 1.00,
  fortificationPriority: 70
};


// World Theater Module 16: Atlas & Gibraltar
const WORLD_CFG_THEATERATLASMOROCCO = {
  id: 'TheaterAtlasMorocco',
  nameAr: 'مسرح المغرب وجبل طارق',
  nameEn: 'Atlas & Gibraltar',
  anchorCountryId: '504',
  adjacentSeaId: 'SEA_WMED',
  supplyWeight: 1.05,
  fortificationPriority: 80
};


// World Theater Module 17: Iberian Heartland
const WORLD_CFG_THEATERIBERIACASTILE = {
  id: 'TheaterIberiaCastile',
  nameAr: 'مسرح أيبيريا وقشتالة',
  nameEn: 'Iberian Heartland',
  anchorCountryId: '724',
  adjacentSeaId: 'SEA_NATL',
  supplyWeight: 1.10,
  fortificationPriority: 90
};


// World Theater Module 18: Atlantic Portugal
const WORLD_CFG_THEATERATLANTICPORTUGAL = {
  id: 'TheaterAtlanticPortugal',
  nameAr: 'مسرح البرتغال والأطلسي',
  nameEn: 'Atlantic Portugal',
  anchorCountryId: '620',
  adjacentSeaId: 'SEA_NATL',
  supplyWeight: 1.15,
  fortificationPriority: 40
};


// World Theater Module 19: Seine & Northern France
const WORLD_CFG_THEATERFRANCESEINE = {
  id: 'TheaterFranceSeine',
  nameAr: 'مسرح فرنسا ونهر السين',
  nameEn: 'Seine & Northern France',
  anchorCountryId: '250',
  adjacentSeaId: 'SEA_CHANNEL',
  supplyWeight: 1.20,
  fortificationPriority: 50
};


// World Theater Module 20: Rhone & Mediterranean
const WORLD_CFG_THEATERFRANCERHONE = {
  id: 'TheaterFranceRhone',
  nameAr: 'مسرح الرون والمتوسط',
  nameEn: 'Rhone & Mediterranean',
  anchorCountryId: '250',
  adjacentSeaId: 'SEA_WMED',
  supplyWeight: 1.00,
  fortificationPriority: 60
};


// World Theater Module 21: British Isles & Channel
const WORLD_CFG_THEATERBRITISHCHANNEL = {
  id: 'TheaterBritishChannel',
  nameAr: 'مسرح بريطانيا والقنال',
  nameEn: 'British Isles & Channel',
  anchorCountryId: '826',
  adjacentSeaId: 'SEA_CHANNEL',
  supplyWeight: 1.05,
  fortificationPriority: 70
};


// World Theater Module 22: North Sea & Scotland
const WORLD_CFG_THEATERNORTHSEASCOTLAND = {
  id: 'TheaterNorthSeaScotland',
  nameAr: 'مسرح بحر الشمال واسكتلندا',
  nameEn: 'North Sea & Scotland',
  anchorCountryId: '826',
  adjacentSeaId: 'SEA_NORTH',
  supplyWeight: 1.10,
  fortificationPriority: 80
};


// World Theater Module 23: Low Countries & Rhine
const WORLD_CFG_THEATERLOWCOUNTRIESRHINE = {
  id: 'TheaterLowCountriesRhine',
  nameAr: 'مسرح الأراضي المنخفضة والراين',
  nameEn: 'Low Countries & Rhine',
  anchorCountryId: '528',
  adjacentSeaId: 'SEA_NORTH',
  supplyWeight: 1.15,
  fortificationPriority: 90
};


// World Theater Module 24: Germanic Heartland
const WORLD_CFG_THEATERGERMANHEARTLAND = {
  id: 'TheaterGermanHeartland',
  nameAr: 'مسرح ألمانيا الوسطى',
  nameEn: 'Germanic Heartland',
  anchorCountryId: '276',
  adjacentSeaId: 'SEA_NORTH',
  supplyWeight: 1.20,
  fortificationPriority: 40
};


// World Theater Module 25: Bavaria & Alpine Passes
const WORLD_CFG_THEATERBAVARIAALPS = {
  id: 'TheaterBavariaAlps',
  nameAr: 'مسرح بافاريا والألب',
  nameEn: 'Bavaria & Alpine Passes',
  anchorCountryId: '276',
  adjacentSeaId: 'SEA_ADRIATIC',
  supplyWeight: 1.00,
  fortificationPriority: 50
};


// World Theater Module 26: Vienna & Danube Basin
const WORLD_CFG_THEATERDANUBEVIENNA = {
  id: 'TheaterDanubeVienna',
  nameAr: 'مسرح فيينا والدانوب',
  nameEn: 'Vienna & Danube Basin',
  anchorCountryId: '040',
  adjacentSeaId: 'SEA_ADRIATIC',
  supplyWeight: 1.05,
  fortificationPriority: 60
};


// World Theater Module 27: Poland & Vistula Plain
const WORLD_CFG_THEATERPOLANDVISTULA = {
  id: 'TheaterPolandVistula',
  nameAr: 'مسرح بولندا وفيستولا',
  nameEn: 'Poland & Vistula Plain',
  anchorCountryId: '616',
  adjacentSeaId: 'SEA_BALTIC',
  supplyWeight: 1.10,
  fortificationPriority: 70
};


// World Theater Module 28: Baltic & Sweden
const WORLD_CFG_THEATERBALTICSWEDEN = {
  id: 'TheaterBalticSweden',
  nameAr: 'مسرح البلطيق والسويد',
  nameEn: 'Baltic & Sweden',
  anchorCountryId: '752',
  adjacentSeaId: 'SEA_BALTIC',
  supplyWeight: 1.15,
  fortificationPriority: 80
};


// World Theater Module 29: Norwegian Fjords
const WORLD_CFG_THEATERNORWAYFJORDS = {
  id: 'TheaterNorwayFjords',
  nameAr: 'مسرح النرويج والبحر النرويجي',
  nameEn: 'Norwegian Fjords',
  anchorCountryId: '578',
  adjacentSeaId: 'SEA_NORW',
  supplyWeight: 1.20,
  fortificationPriority: 90
};


// World Theater Module 30: Ukrainian Pontic Steppe
const WORLD_CFG_THEATERUKRAINESTEPPE = {
  id: 'TheaterUkraineSteppe',
  nameAr: 'مسرح سهوب أوكرانيا',
  nameEn: 'Ukrainian Pontic Steppe',
  anchorCountryId: '804',
  adjacentSeaId: 'SEA_BLACK',
  supplyWeight: 1.00,
  fortificationPriority: 40
};


// World Theater Module 31: Crimea & Sea of Azov
const WORLD_CFG_THEATERCRIMEAAZOV = {
  id: 'TheaterCrimeaAzov',
  nameAr: 'مسرح القرم وبحر آزوف',
  nameEn: 'Crimea & Sea of Azov',
  anchorCountryId: '804',
  adjacentSeaId: 'SEA_AZOV',
  supplyWeight: 1.05,
  fortificationPriority: 50
};


// World Theater Module 32: Muscovy Heartland
const WORLD_CFG_THEATERMUSCOVYCORE = {
  id: 'TheaterMuscovyCore',
  nameAr: 'مسرح موسكو التاريخي',
  nameEn: 'Muscovy Heartland',
  anchorCountryId: '643',
  adjacentSeaId: 'SEA_WHITE',
  supplyWeight: 1.10,
  fortificationPriority: 60
};


// World Theater Module 33: Volga & Caspian Basin
const WORLD_CFG_THEATERVOLGACASPIAN = {
  id: 'TheaterVolgaCaspian',
  nameAr: 'مسرح الفولغا وقزوين',
  nameEn: 'Volga & Caspian Basin',
  anchorCountryId: '643',
  adjacentSeaId: 'SEA_CASPIAN',
  supplyWeight: 1.15,
  fortificationPriority: 70
};


// World Theater Module 34: Ural Industrial Belt
const WORLD_CFG_THEATERURALSINDUSTRY = {
  id: 'TheaterUralsIndustry',
  nameAr: 'مسرح جبال الأورال',
  nameEn: 'Ural Industrial Belt',
  anchorCountryId: '643',
  adjacentSeaId: 'SEA_BARENTS',
  supplyWeight: 1.20,
  fortificationPriority: 80
};


// World Theater Module 35: West Siberian Oilfields
const WORLD_CFG_THEATERWESTSIBERIAOIL = {
  id: 'TheaterWestSiberiaOil',
  nameAr: 'مسرح نفط سيبيريا الغربية',
  nameEn: 'West Siberian Oilfields',
  anchorCountryId: '643',
  adjacentSeaId: 'SEA_BARENTS',
  supplyWeight: 1.00,
  fortificationPriority: 90
};


// World Theater Module 36: Eastern Siberia
const WORLD_CFG_THEATEREASTSIBERIA = {
  id: 'TheaterEastSiberia',
  nameAr: 'مسرح سيبيريا الشرقية',
  nameEn: 'Eastern Siberia',
  anchorCountryId: '643',
  adjacentSeaId: 'SEA_OKHOTSK',
  supplyWeight: 1.05,
  fortificationPriority: 40
};


// World Theater Module 37: Far East & Sea of Japan
const WORLD_CFG_THEATERRUSSIANFAREAST = {
  id: 'TheaterRussianFarEast',
  nameAr: 'مسرح الشرق الأقصى وبحر اليابان',
  nameEn: 'Far East & Sea of Japan',
  anchorCountryId: '643',
  adjacentSeaId: 'SEA_JAP',
  supplyWeight: 1.10,
  fortificationPriority: 50
};


// World Theater Module 38: Persia & Zagros
const WORLD_CFG_THEATERPERSIAZAGROS = {
  id: 'TheaterPersiaZagros',
  nameAr: 'مسرح فارس وزاغروس',
  nameEn: 'Persia & Zagros',
  anchorCountryId: '364',
  adjacentSeaId: 'SEA_GULF',
  supplyWeight: 1.15,
  fortificationPriority: 60
};


// World Theater Module 39: Khorasan Silk Road
const WORLD_CFG_THEATERKHORASANSILK = {
  id: 'TheaterKhorasanSilk',
  nameAr: 'مسرح خراسان وطريق الحرير',
  nameEn: 'Khorasan Silk Road',
  anchorCountryId: '364',
  adjacentSeaId: 'SEA_CASPIAN',
  supplyWeight: 1.20,
  fortificationPriority: 70
};


// World Theater Module 40: Transoxiana Corridor
const WORLD_CFG_THEATERTRANSOXIANA = {
  id: 'TheaterTransoxiana',
  nameAr: 'مسرح ما وراء النهر',
  nameEn: 'Transoxiana Corridor',
  anchorCountryId: '860',
  adjacentSeaId: 'SEA_CASPIAN',
  supplyWeight: 1.00,
  fortificationPriority: 80
};


// World Theater Module 41: Mongol Orkhon Steppe
const WORLD_CFG_THEATERMONGOLORKHON = {
  id: 'TheaterMongolOrkhon',
  nameAr: 'مسرح السهوب المنغولية',
  nameEn: 'Mongol Orkhon Steppe',
  anchorCountryId: '496',
  adjacentSeaId: 'SEA_YELLOW',
  supplyWeight: 1.05,
  fortificationPriority: 90
};


// World Theater Module 42: North China & Beijing
const WORLD_CFG_THEATERNORTHCHINABEIJING = {
  id: 'TheaterNorthChinaBeijing',
  nameAr: 'مسرح شمال الصين وبكين',
  nameEn: 'North China & Beijing',
  anchorCountryId: '156',
  adjacentSeaId: 'SEA_YELLOW',
  supplyWeight: 1.10,
  fortificationPriority: 40
};


// World Theater Module 43: Yangtze & Shanghai
const WORLD_CFG_THEATERYANGTZESHANGHAI = {
  id: 'TheaterYangtzeShanghai',
  nameAr: 'مسرح اليانغتسي وشنغهاي',
  nameEn: 'Yangtze & Shanghai',
  anchorCountryId: '156',
  adjacentSeaId: 'SEA_ECS',
  supplyWeight: 1.15,
  fortificationPriority: 50
};


// World Theater Module 44: South China & Canton
const WORLD_CFG_THEATERSOUTHCHINACANTON = {
  id: 'TheaterSouthChinaCanton',
  nameAr: 'مسرح جنوب الصين',
  nameEn: 'South China & Canton',
  anchorCountryId: '156',
  adjacentSeaId: 'SEA_SCS',
  supplyWeight: 1.20,
  fortificationPriority: 60
};


// World Theater Module 45: Xinjiang Tarim Basin
const WORLD_CFG_THEATERXINJIANGTARIM = {
  id: 'TheaterXinjiangTarim',
  nameAr: 'مسرح شينجيانغ وتاريم',
  nameEn: 'Xinjiang Tarim Basin',
  anchorCountryId: '156',
  adjacentSeaId: 'SEA_ARAB',
  supplyWeight: 1.00,
  fortificationPriority: 70
};


// World Theater Module 46: Tibetan Plateau
const WORLD_CFG_THEATERTIBETPLATEAU = {
  id: 'TheaterTibetPlateau',
  nameAr: 'مسرح هضبة التبت',
  nameEn: 'Tibetan Plateau',
  anchorCountryId: '156',
  adjacentSeaId: 'SEA_BENGAL',
  supplyWeight: 1.05,
  fortificationPriority: 80
};


// World Theater Module 47: Manchuria & Amur
const WORLD_CFG_THEATERMANCHURIAAMUR = {
  id: 'TheaterManchuriaAmur',
  nameAr: 'مسرح منشوريا والأمور',
  nameEn: 'Manchuria & Amur',
  anchorCountryId: '156',
  adjacentSeaId: 'SEA_JAP',
  supplyWeight: 1.10,
  fortificationPriority: 90
};


// World Theater Module 48: Korean Peninsula
const WORLD_CFG_THEATERKOREANSTRAIT = {
  id: 'TheaterKoreanStrait',
  nameAr: 'مسرح كوريا والمضيق',
  nameEn: 'Korean Peninsula',
  anchorCountryId: '410',
  adjacentSeaId: 'SEA_JAP',
  supplyWeight: 1.15,
  fortificationPriority: 40
};


// World Theater Module 49: Tokyo & Honshu
const WORLD_CFG_THEATERTOKYOHONSHU = {
  id: 'TheaterTokyoHonshu',
  nameAr: 'مسرح طوكيو وهونشو',
  nameEn: 'Tokyo & Honshu',
  anchorCountryId: '392',
  adjacentSeaId: 'SEA_ECS',
  supplyWeight: 1.20,
  fortificationPriority: 50
};


// World Theater Module 50: Hokkaido & North Seas
const WORLD_CFG_THEATERHOKKAIDONORTH = {
  id: 'TheaterHokkaidoNorth',
  nameAr: 'مسرح هوكايدو وأوخوتسك',
  nameEn: 'Hokkaido & North Seas',
  anchorCountryId: '392',
  adjacentSeaId: 'SEA_OKHOTSK',
  supplyWeight: 1.00,
  fortificationPriority: 60
};


// World Theater Module 51: Indus & Karachi Coast
const WORLD_CFG_THEATERINDUSKARACHI = {
  id: 'TheaterIndusKarachi',
  nameAr: 'مسرح السند وكراتشي',
  nameEn: 'Indus & Karachi Coast',
  anchorCountryId: '586',
  adjacentSeaId: 'SEA_ARAB',
  supplyWeight: 1.05,
  fortificationPriority: 70
};


// World Theater Module 52: Delhi & Ganges Plain
const WORLD_CFG_THEATERDELHIGANGES = {
  id: 'TheaterDelhiGanges',
  nameAr: 'مسرح دلهي والغانج',
  nameEn: 'Delhi & Ganges Plain',
  anchorCountryId: '356',
  adjacentSeaId: 'SEA_BENGAL',
  supplyWeight: 1.10,
  fortificationPriority: 80
};


// World Theater Module 53: Mumbai & Arabian Sea
const WORLD_CFG_THEATERMUMBAIARABIAN = {
  id: 'TheaterMumbaiArabian',
  nameAr: 'مسرح مومباي وبحر العرب',
  nameEn: 'Mumbai & Arabian Sea',
  anchorCountryId: '356',
  adjacentSeaId: 'SEA_ARAB',
  supplyWeight: 1.15,
  fortificationPriority: 90
};


// World Theater Module 54: Bengal & Bay Coast
const WORLD_CFG_THEATERBENGALBAY = {
  id: 'TheaterBengalBay',
  nameAr: 'مسرح البنغال والخليج',
  nameEn: 'Bengal & Bay Coast',
  anchorCountryId: '356',
  adjacentSeaId: 'SEA_BENGAL',
  supplyWeight: 1.20,
  fortificationPriority: 40
};


// World Theater Module 55: Vietnam & Mekong
const WORLD_CFG_THEATERVIETNAMMEKONG = {
  id: 'TheaterVietnamMekong',
  nameAr: 'مسرح فيتنام والميكونغ',
  nameEn: 'Vietnam & Mekong',
  anchorCountryId: '704',
  adjacentSeaId: 'SEA_SCS',
  supplyWeight: 1.00,
  fortificationPriority: 50
};


// World Theater Module 56: Thailand & Siam Gulf
const WORLD_CFG_THEATERTHAILANDSIAM = {
  id: 'TheaterThailandSiam',
  nameAr: 'مسرح تايلاند وخليج سيام',
  nameEn: 'Thailand & Siam Gulf',
  anchorCountryId: '764',
  adjacentSeaId: 'SEA_ANDAMAN',
  supplyWeight: 1.05,
  fortificationPriority: 60
};


// World Theater Module 57: Malacca Strait Hub
const WORLD_CFG_THEATERMALACCASINGAPORE = {
  id: 'TheaterMalaccaSingapore',
  nameAr: 'مسرح ملقا وسنغافورة',
  nameEn: 'Malacca Strait Hub',
  anchorCountryId: '458',
  adjacentSeaId: 'SEA_MALACCA',
  supplyWeight: 1.10,
  fortificationPriority: 70
};


// World Theater Module 58: Java & Sumatra Arc
const WORLD_CFG_THEATERJAVASUMATRA = {
  id: 'TheaterJavaSumatra',
  nameAr: 'مسرح جاوة وسومطرة',
  nameEn: 'Java & Sumatra Arc',
  anchorCountryId: '360',
  adjacentSeaId: 'SEA_JAVA',
  supplyWeight: 1.15,
  fortificationPriority: 80
};


// World Theater Module 59: Philippines & Luzon
const WORLD_CFG_THEATERPHILIPPINESLUZON = {
  id: 'TheaterPhilippinesLuzon',
  nameAr: 'مسرح الفلبين ولوزون',
  nameEn: 'Philippines & Luzon',
  anchorCountryId: '608',
  adjacentSeaId: 'SEA_SCS',
  supplyWeight: 1.20,
  fortificationPriority: 90
};


// World Theater Module 60: Sydney & Tasman Sea
const WORLD_CFG_THEATERSYDNEYTASMAN = {
  id: 'TheaterSydneyTasman',
  nameAr: 'مسرح سيدني وبحر تسمان',
  nameEn: 'Sydney & Tasman Sea',
  anchorCountryId: '036',
  adjacentSeaId: 'SEA_TASMAN',
  supplyWeight: 1.00,
  fortificationPriority: 40
};


// World Theater Module 61: Perth & Indian Ocean
const WORLD_CFG_THEATERPERTHINDIAN = {
  id: 'TheaterPerthIndian',
  nameAr: 'مسرح بيرث والمحيط الهندي',
  nameEn: 'Perth & Indian Ocean',
  anchorCountryId: '036',
  adjacentSeaId: 'SEA_IND',
  supplyWeight: 1.05,
  fortificationPriority: 50
};


// World Theater Module 62: US Atlantic Seaboard
const WORLD_CFG_THEATERNEWENGLANDUS = {
  id: 'TheaterNewEnglandUS',
  nameAr: 'مسرح الساحل الشرقي الأمريكي',
  nameEn: 'US Atlantic Seaboard',
  anchorCountryId: '840',
  adjacentSeaId: 'SEA_NATL',
  supplyWeight: 1.10,
  fortificationPriority: 60
};


// World Theater Module 63: Texas & Gulf of Mexico
const WORLD_CFG_THEATERTEXASGULFUS = {
  id: 'TheaterTexasGulfUS',
  nameAr: 'مسرح تكساس وخليج المكسيك',
  nameEn: 'Texas & Gulf of Mexico',
  anchorCountryId: '840',
  adjacentSeaId: 'SEA_MEX',
  supplyWeight: 1.15,
  fortificationPriority: 70
};


// World Theater Module 64: US Midwest Plains
const WORLD_CFG_THEATERMIDWESTPLAINSUS = {
  id: 'TheaterMidwestPlainsUS',
  nameAr: 'مسرح السهول الوسطى الأمريكية',
  nameEn: 'US Midwest Plains',
  anchorCountryId: '840',
  adjacentSeaId: 'SEA_MEX',
  supplyWeight: 1.20,
  fortificationPriority: 80
};


// World Theater Module 65: California & Pacific
const WORLD_CFG_THEATERCALIFORNIAPACIFICUS = {
  id: 'TheaterCaliforniaPacificUS',
  nameAr: 'مسرح كاليفورنيا والهادئ',
  nameEn: 'California & Pacific',
  anchorCountryId: '840',
  adjacentSeaId: 'SEA_EPAC',
  supplyWeight: 1.00,
  fortificationPriority: 90
};


// World Theater Module 66: Alaska & Bering Sea
const WORLD_CFG_THEATERALASKABERING = {
  id: 'TheaterAlaskaBering',
  nameAr: 'مسرح ألاسكا وبيرينغ',
  nameEn: 'Alaska & Bering Sea',
  anchorCountryId: '840',
  adjacentSeaId: 'SEA_BERING',
  supplyWeight: 1.05,
  fortificationPriority: 40
};


// World Theater Module 67: Ontario & St. Lawrence
const WORLD_CFG_THEATERONTARIOQUEBEC = {
  id: 'TheaterOntarioQuebec',
  nameAr: 'مسرح أونتاريو وكيبيك',
  nameEn: 'Ontario & St. Lawrence',
  anchorCountryId: '124',
  adjacentSeaId: 'SEA_LABRADOR',
  supplyWeight: 1.10,
  fortificationPriority: 50
};


// World Theater Module 68: Alberta Oil Prairies
const WORLD_CFG_THEATERALBERTAPRAIRIES = {
  id: 'TheaterAlbertaPrairies',
  nameAr: 'مسرح ألبرتا والسهول الكندية',
  nameEn: 'Alberta Oil Prairies',
  anchorCountryId: '124',
  adjacentSeaId: 'SEA_HUDSON',
  supplyWeight: 1.15,
  fortificationPriority: 60
};


// World Theater Module 69: Mexico Valley & Gulf
const WORLD_CFG_THEATERMEXICOVALLEY = {
  id: 'TheaterMexicoValley',
  nameAr: 'مسرح المكسيك والخليج',
  nameEn: 'Mexico Valley & Gulf',
  anchorCountryId: '484',
  adjacentSeaId: 'SEA_MEX',
  supplyWeight: 1.20,
  fortificationPriority: 70
};


// World Theater Module 70: Caribbean Basin
const WORLD_CFG_THEATERCARIBBEANISLANDS = {
  id: 'TheaterCaribbeanIslands',
  nameAr: 'مسرح البحر الكاريبي',
  nameEn: 'Caribbean Basin',
  anchorCountryId: '192',
  adjacentSeaId: 'SEA_CARIB',
  supplyWeight: 1.00,
  fortificationPriority: 80
};


// World Theater Module 71: Colombia & Panama
const WORLD_CFG_THEATERCOLOMBIAPANAMA = {
  id: 'TheaterColombiaPanama',
  nameAr: 'مسرح كولومبيا وبنما',
  nameEn: 'Colombia & Panama',
  anchorCountryId: '170',
  adjacentSeaId: 'SEA_CARIB',
  supplyWeight: 1.05,
  fortificationPriority: 90
};


// World Theater Module 72: Peru & Central Andes
const WORLD_CFG_THEATERPERUANDES = {
  id: 'TheaterPeruAndes',
  nameAr: 'مسرح بيرو والأنديز',
  nameEn: 'Peru & Central Andes',
  anchorCountryId: '604',
  adjacentSeaId: 'SEA_EPAC',
  supplyWeight: 1.10,
  fortificationPriority: 40
};


// World Theater Module 73: Chile & South Pacific
const WORLD_CFG_THEATERCHILECOAST = {
  id: 'TheaterChileCoast',
  nameAr: 'مسرح تشيلي والهادئ الجنوبي',
  nameEn: 'Chile & South Pacific',
  anchorCountryId: '152',
  adjacentSeaId: 'SEA_SPAC',
  supplyWeight: 1.15,
  fortificationPriority: 50
};


// World Theater Module 74: Argentina & Pampas
const WORLD_CFG_THEATERARGENTINAPAMPAS = {
  id: 'TheaterArgentinaPampas',
  nameAr: 'مسرح الأرجنتين والبامباس',
  nameEn: 'Argentina & Pampas',
  anchorCountryId: '032',
  adjacentSeaId: 'SEA_SATL',
  supplyWeight: 1.20,
  fortificationPriority: 60
};


// World Theater Module 75: Brazil Atlantic Coast
const WORLD_CFG_THEATERBRAZILSAOPAULO = {
  id: 'TheaterBrazilSaoPaulo',
  nameAr: 'مسرح البرازيل وساو باولو',
  nameEn: 'Brazil Atlantic Coast',
  anchorCountryId: '076',
  adjacentSeaId: 'SEA_SATL',
  supplyWeight: 1.00,
  fortificationPriority: 70
};


// World Theater Module 76: Amazon Interior
const WORLD_CFG_THEATERBRAZILAMAZON = {
  id: 'TheaterBrazilAmazon',
  nameAr: 'مسرح حوض الأمازون',
  nameEn: 'Amazon Interior',
  anchorCountryId: '076',
  adjacentSeaId: 'SEA_NATL',
  supplyWeight: 1.05,
  fortificationPriority: 80
};


// World Theater Module 77: Horn of Africa
const WORLD_CFG_THEATERHORNETHIOPIA = {
  id: 'TheaterHornEthiopia',
  nameAr: 'مسرح القرن الأفريقي',
  nameEn: 'Horn of Africa',
  anchorCountryId: '231',
  adjacentSeaId: 'SEA_ADEN',
  supplyWeight: 1.10,
  fortificationPriority: 90
};


// World Theater Module 78: Sudan & Nubia
const WORLD_CFG_THEATERSUDANNUBIA = {
  id: 'TheaterSudanNubia',
  nameAr: 'مسرح السودان والنوبة',
  nameEn: 'Sudan & Nubia',
  anchorCountryId: '729',
  adjacentSeaId: 'SEA_RED_S',
  supplyWeight: 1.15,
  fortificationPriority: 40
};


// World Theater Module 79: Libya & Cyrenaica
const WORLD_CFG_THEATERLIBYATRIPOLI = {
  id: 'TheaterLibyaTripoli',
  nameAr: 'مسرح ليبيا وبرقة',
  nameEn: 'Libya & Cyrenaica',
  anchorCountryId: '434',
  adjacentSeaId: 'SEA_EMED',
  supplyWeight: 1.20,
  fortificationPriority: 50
};


// World Theater Module 80: Nigeria & Guinea Gulf
const WORLD_CFG_THEATERNIGERIAGUINEA = {
  id: 'TheaterNigeriaGuinea',
  nameAr: 'مسرح نيجيريا وخليج غينيا',
  nameEn: 'Nigeria & Guinea Gulf',
  anchorCountryId: '566',
  adjacentSeaId: 'SEA_GUINEA',
  supplyWeight: 1.00,
  fortificationPriority: 60
};


// World Theater Module 81: Cape of Good Hope
const WORLD_CFG_THEATERCAPEGOODHOPE = {
  id: 'TheaterCapeGoodHope',
  nameAr: 'مسرح رأس الرجاء الصالح',
  nameEn: 'Cape of Good Hope',
  anchorCountryId: '710',
  adjacentSeaId: 'SEA_SATL',
  supplyWeight: 1.05,
  fortificationPriority: 70
};


// ============================================================================
// SECTION 4: UNIFIED WORLD CAMPAIGN API (ApexWorld)
// ============================================================================
const WORLD_ALL_THEATERS = [
  WORLD_CFG_THEATERNILEDELTA,
  WORLD_CFG_THEATERUPPERNILE,
  WORLD_CFG_THEATERSINAILEVANT,
  WORLD_CFG_THEATERHEJAZCOAST,
  WORLD_CFG_THEATERNAJDINTERIOR,
  WORLD_CFG_THEATERGULFHORMUZ,
  WORLD_CFG_THEATERTIGRISEUPHRATES,
  WORLD_CFG_THEATERANATOLIAWEST,
  WORLD_CFG_THEATERANATOLIAEAST,
  WORLD_CFG_THEATERBOSPHORUSMARMARA,
  WORLD_CFG_THEATERGREECEISLANDS,
  WORLD_CFG_THEATERBALKANSDANUBE,
  WORLD_CFG_THEATERITALIANBOOT,
  WORLD_CFG_THEATERSICILYTUNIS,
  WORLD_CFG_THEATERMAGHREBALGIERS,
  WORLD_CFG_THEATERATLASMOROCCO,
  WORLD_CFG_THEATERIBERIACASTILE,
  WORLD_CFG_THEATERATLANTICPORTUGAL,
  WORLD_CFG_THEATERFRANCESEINE,
  WORLD_CFG_THEATERFRANCERHONE,
  WORLD_CFG_THEATERBRITISHCHANNEL,
  WORLD_CFG_THEATERNORTHSEASCOTLAND,
  WORLD_CFG_THEATERLOWCOUNTRIESRHINE,
  WORLD_CFG_THEATERGERMANHEARTLAND,
  WORLD_CFG_THEATERBAVARIAALPS,
  WORLD_CFG_THEATERDANUBEVIENNA,
  WORLD_CFG_THEATERPOLANDVISTULA,
  WORLD_CFG_THEATERBALTICSWEDEN,
  WORLD_CFG_THEATERNORWAYFJORDS,
  WORLD_CFG_THEATERUKRAINESTEPPE,
  WORLD_CFG_THEATERCRIMEAAZOV,
  WORLD_CFG_THEATERMUSCOVYCORE,
  WORLD_CFG_THEATERVOLGACASPIAN,
  WORLD_CFG_THEATERURALSINDUSTRY,
  WORLD_CFG_THEATERWESTSIBERIAOIL,
  WORLD_CFG_THEATEREASTSIBERIA,
  WORLD_CFG_THEATERRUSSIANFAREAST,
  WORLD_CFG_THEATERPERSIAZAGROS,
  WORLD_CFG_THEATERKHORASANSILK,
  WORLD_CFG_THEATERTRANSOXIANA,
  WORLD_CFG_THEATERMONGOLORKHON,
  WORLD_CFG_THEATERNORTHCHINABEIJING,
  WORLD_CFG_THEATERYANGTZESHANGHAI,
  WORLD_CFG_THEATERSOUTHCHINACANTON,
  WORLD_CFG_THEATERXINJIANGTARIM,
  WORLD_CFG_THEATERTIBETPLATEAU,
  WORLD_CFG_THEATERMANCHURIAAMUR,
  WORLD_CFG_THEATERKOREANSTRAIT,
  WORLD_CFG_THEATERTOKYOHONSHU,
  WORLD_CFG_THEATERHOKKAIDONORTH,
  WORLD_CFG_THEATERINDUSKARACHI,
  WORLD_CFG_THEATERDELHIGANGES,
  WORLD_CFG_THEATERMUMBAIARABIAN,
  WORLD_CFG_THEATERBENGALBAY,
  WORLD_CFG_THEATERVIETNAMMEKONG,
  WORLD_CFG_THEATERTHAILANDSIAM,
  WORLD_CFG_THEATERMALACCASINGAPORE,
  WORLD_CFG_THEATERJAVASUMATRA,
  WORLD_CFG_THEATERPHILIPPINESLUZON,
  WORLD_CFG_THEATERSYDNEYTASMAN,
  WORLD_CFG_THEATERPERTHINDIAN,
  WORLD_CFG_THEATERNEWENGLANDUS,
  WORLD_CFG_THEATERTEXASGULFUS,
  WORLD_CFG_THEATERMIDWESTPLAINSUS,
  WORLD_CFG_THEATERCALIFORNIAPACIFICUS,
  WORLD_CFG_THEATERALASKABERING,
  WORLD_CFG_THEATERONTARIOQUEBEC,
  WORLD_CFG_THEATERALBERTAPRAIRIES,
  WORLD_CFG_THEATERMEXICOVALLEY,
  WORLD_CFG_THEATERCARIBBEANISLANDS,
  WORLD_CFG_THEATERCOLOMBIAPANAMA,
  WORLD_CFG_THEATERPERUANDES,
  WORLD_CFG_THEATERCHILECOAST,
  WORLD_CFG_THEATERARGENTINAPAMPAS,
  WORLD_CFG_THEATERBRAZILSAOPAULO,
  WORLD_CFG_THEATERBRAZILAMAZON,
  WORLD_CFG_THEATERHORNETHIOPIA,
  WORLD_CFG_THEATERSUDANNUBIA,
  WORLD_CFG_THEATERLIBYATRIPOLI,
  WORLD_CFG_THEATERNIGERIAGUINEA,
  WORLD_CFG_THEATERCAPEGOODHOPE
];

function worldGetTheaterDiagnostics() {
  return {
    version: '4.0.0',
    theatersCount: WORLD_ALL_THEATERS.length,
    adjacency: worldVerifyAdjacencyGraph()
  };
}

const ApexWorld = {
  version: '4.0.0',
  eraDiplomacy: WORLD_ERA_DIPLOMACY_MATRIX,
  theaters: WORLD_ALL_THEATERS,
  applyEraDiplomacy: worldApplyEraDiplomacy,
  verifyAdjacencyGraph: worldVerifyAdjacencyGraph,
  findShortestRoute: worldFindShortestRoute,
  computeNationGeographySummary: worldComputeNationGeographySummary,
  getDiagnostics: worldGetTheaterDiagnostics
};

// ==================== SUPPLY LINE CONNECTIVITY CHECK ====================
function isProvinceSupplied(provIdx, nid) {
  if (typeof state === 'undefined' || !state || !state.provinces) return true;
  const p = state.provinces[provIdx];
  if (!p || p.isSea || p.owner !== nid) return true;
  const n = state.nations && state.nations[nid];
  if (!n || n.capitalIdx === null || n.capitalIdx === undefined) return true;
  if (provIdx === n.capitalIdx) return true;
  // Fast BFS limited to friendly provinces or friendly ports
  const visited = new Set([n.capitalIdx]);
  const queue = [n.capitalIdx];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    if (cur === provIdx) return true;
    const cp = state.provinces[cur];
    if (!cp || !cp.neighbors) continue;
    for (let i = 0; i < cp.neighbors.length; i++) {
      const nbIdx = cp.neighbors[i];
      if (visited.has(nbIdx)) continue;
      const np = state.provinces[nbIdx];
      if (!np || np.isSea) continue;
      if (np.owner === nid || (n.access && n.access.has(np.owner))) {
        visited.add(nbIdx);
        queue.push(nbIdx);
      }
    }
  }
  return !!(p.buildings && p.buildings.port > 0);
}