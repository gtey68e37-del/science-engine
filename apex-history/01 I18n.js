'use strict';

  const I18N = {
    ar: {
      loadingTitle: 'Apex History — جاري تحميل خريطة العالم...',
      loadingDesc: 'يتم الآن تقسيم المحافظات والدول الصغيرة ومناطق البحار وبناء شبكة الجوار.',
      retry: 'إعادة المحاولة',
      startSubtitle: 'تابعة لموقع Epex Science Engine • اختر الحقبة والدولة',
      chooseScenario: '1. اختر السيناريو والحقبة التاريخية:', chooseNation: '2. اختر أي دولة في العالم (بما فيها الدول الصغيرة):',
      scenModern: 'العالم الحديث', scen1960: 'الحرب الباردة', scen1936: 'ما قبل الحرب', scen1914: 'الحرب العالمية 1',
      scen1812: 'عصر نابليون', scen1444: 'الإمبراطوريات', scen1200: 'المغول والأيوبيون', scen100BC: 'العصور القديمة',
      nuclearModLabel: 'مود النووي والأسلحة الاستراتيجية:', enabled: 'مفعّل',
      loadSaved: '📂 استكمال الحفظ', nextTurn: 'التالي ⏭', menuBtn: '☰ القائمة',
      resolvingPhase: 'جاري تنفيذ المعارك وتحركات الجيوش...',
      nationCommandTitle: '🏛️ لوحة قيادة الدولة', gameSpeed: 'السرعة:', mapModeLabel: 'وضع الخريطة:',
      sciencePts: 'نقاط العلوم', techLvl: 'مستوى التقنية', happy: 'السعادة',
      budgetShort: 'الاقتصاد والبورصة', wheatShort: 'القمح والتموين', techShort: 'العلوم', cultureShort: 'التطور الحضاري',
      nukeShort: 'النووي', worldShort: 'ترتيب العالم', searchShort: 'بحث', drawShort: 'رسم قطاع', fogShort: 'ضباب الحرب', saveShort: 'حفظ', newShort: 'حملة جديدة',
      modeSatellite: '🛰️ قمر صناعي + حدود', modePolitical: '🗺️ سياسي', modeDiplomacy: '🤝 دبلوماسي', modeInfra: '🛣️ البنية التحتية والموانئ', modeCulture: '🏛️ التطور الحضاري',
      modePopulation: '👥 السكان', modeEconomy: '💰 الاقتصاد', modeUnrest: '🔥 التمرد والثورات (المضطربة)', modeIdeology: '⚖️ الأيديولوجيا', modeTerrain: '⛰️ التضاريس',
      cancel: 'إلغاء', done: 'تم', drawBannerText: 'اسحب على الخريطة لرسم قطاع مخصص',
      troops: 'الجيش', population: 'السكان', economy: 'الاقتصاد', terrain: 'التضاريس', infra: 'البنية التحتية', defense: 'الدفاع',
      moveAttack: '⚔️ تحرك / هجوم', recruit: '🪖 تجنيد', investEcon: '📈 استثمار مقابل', build: '🏗️ بناء المنشآت',
      seaMoveBtn: '⛵ تحريك الأسطول / غزو بحري',
      infraBtn: '🛣️ بنية', assimilate: '🏳️ دمج', festival: '🎉 مهرجان', disband: '🔻 تسريح',
      recruitAmount: 'عدد الجنود:', confirmRecruit: 'تأكيد التجنيد',
      farm: 'مزرعة قمح', workshop: 'شبكة صناعية', fort: 'قلعة حصينة', university: 'جامعة وأبحاث', port: 'ميناء بحري', watchtower: 'منارة / برج مراقبة', depot: 'مركز تموين', oilRefinery: 'مصفاة بترول', provDevelopBtn: '🏙️ تطوير شامل للمحافظة', manpowerPool: 'القوة البشرية المتاحة:',
      relation: 'العلاقة:', diplomacy: '🤝 دبلوماسية', declareWar: '⚔️ إعلان حرب', buyProv: '💰 شراء المحافظة', plunder: '💰 نهب', nukeStrike: '☢️ ضربة نووية',
      worldLog: '📜 الأحداث الحية', ownedBy: 'مملوكة لـ:', neutral: 'محايد', atWar: 'في حالة حرب', allied: 'حليف',
      turnLabel: 'دور', months: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
      terrains: { plains: 'سهل', desert: 'صحراء', mountain: 'جبال', forest: 'غابات', arctic: 'قطبي', sea: 'بحر مفتوح' },
      pickTargetMove: 'اختر محافظة أو منطقة بحر مجاورة (أخضر للنقل، أزرق للبحر، أحمر للهجوم)',
      notEnoughGold: 'الذهب لا يكفي!', notEnoughMP: 'انتهت خطوات الهجوم لهذا الدور! اضغط «التالي ⏭» للدور القادم',
      notEnoughDP: 'نقاط الدبلوماسية (🕊️) لا تكفي!', notEnoughPop: 'السكان لا يكفي!',
      mustDeclareWar: 'يجب إعلان الحرب أولاً!',
      sectorTitle: 'قطاع مخصص', startGame: 'PLAY • ابدأ ⚔️',
      budgetTitle: 'الميزانية التفصيلية، المصانع والبورصة', techTitle: 'شجرة العلوم والتكنولوجيا',
      cultureTitle: '🏛️ التطور الحضاري والثقافي للدولة',
      wheatTitle: '🌾 مخزون القمح والتموين الغذائي', nukeTitle: '☢️ الترسانة النووية والأبحاث',
      worldTitle: 'تصنيف القوى العظمى والحروب', diplomacyTitle: 'الدبلوماسية مع',
      sendTroopsTitle: 'إرسال القوات إلى', confirmSend: 'تأكيد المسير ⚔️',
      peaceTreaty: 'معاهدة سلام', alliance: 'تحالف دفاعي', napPact: 'ميثاق عدم اعتداء', vassalize: 'طلب التبعية',
      improveRel: 'تحسين العلاقات (💰 2,500)', tradeAg: 'اتفاقية تجارة (💰 5,000)',
      giftGold: 'إرسال منحة (💰 5,000)', ultimatum: 'إنذار نهائي', supportRebels: 'تمويل ثورة (💰 5,000+)',
      ideologies: {
        democracy: { ar: 'ديمقراطية', en: 'Democracy', icon: '🗳️' },
        monarchy: { ar: 'ملكية', en: 'Monarchy', icon: '👑' },
        republic: { ar: 'جمهورية', en: 'Republic', icon: '🏛️' },
        communism: { ar: 'شيوعية', en: 'Communism', icon: '☭' },
        fascism: { ar: 'فاشية', en: 'Fascism', icon: '🦅' }
      }
    },
    en: {
      loadingTitle: 'Apex History — Loading World Map...',
      loadingDesc: 'Generating provinces, microstates, sea zones, and adjacency networks.',
      retry: 'Retry',
      startSubtitle: 'Choose a historical scenario and any nation to lead',
      chooseScenario: '1. Select Historical Scenario:', chooseNation: '2. Choose Any Nation (including small states):',
      scenModern: 'Modern World', scen1960: 'Cold War', scen1936: 'WW2 Eve', scen1914: 'World War I',
      scen1812: 'Napoleon', scen1444: 'Empires', scen1200: 'Mongols & Crusades', scen100BC: 'Antiquity',
      nuclearModLabel: 'Nuclear Weapons Mod:', enabled: 'Enabled',
      loadSaved: '📂 Resume Saved', nextTurn: 'Next ⏭', menuBtn: '☰ Menu',
      resolvingPhase: 'Resolving Turn Battles & Army Marches...',
      nationCommandTitle: '🏛️ Nation Command', gameSpeed: 'Speed:', mapModeLabel: 'Map Mode:',
      sciencePts: 'Science Pts', techLvl: 'Tech Level', happy: 'Happiness',
      budgetShort: 'Economy & Stocks', wheatShort: 'Wheat & Food', techShort: 'Science', cultureShort: 'Civilization',
      nukeShort: 'Nuclear', worldShort: 'World Rank', searchShort: 'Search', drawShort: 'Draw Sector', fogShort: 'Fog of War', saveShort: 'Save', newShort: 'New Game',
      modeSatellite: '🛰️ Satellite + Borders', modePolitical: '🗺️ Political', modeDiplomacy: '🤝 Diplomacy', modeInfra: '🛣️ Infra & Ports', modeCulture: '🏛️ Civilization',
      modePopulation: '👥 Population', modeEconomy: '💰 Economy', modeUnrest: '🔥 Unrest & Revolts', modeIdeology: '⚖️ Ideology', modeTerrain: '⛰️ Terrain',
      cancel: 'Cancel', done: 'Done', drawBannerText: 'Drag on map to draw a custom sector',
      troops: 'Army', population: 'Population', economy: 'Economy', terrain: 'Terrain', infra: 'Infra', defense: 'Defense',
      moveAttack: '⚔️ Move / Attack', recruit: '🪖 Recruit', investEcon: '📈 Invest (ROI)', build: '🏗️ Build Facilities',
      seaMoveBtn: '⛵ Move Fleet / Naval Invasion',
      infraBtn: '🛣️ Infra', assimilate: '🏳️ Assimilate', festival: '🎉 Festival', disband: '🔻 Disband',
      recruitAmount: 'Troops:', confirmRecruit: 'Confirm Recruit',
      farm: 'Wheat Farm', workshop: 'Industrial Net', fort: 'Fortress', university: 'University', port: 'Sea Port', watchtower: 'Watchtower', depot: 'Supply Depot', oilRefinery: 'Oil Refinery', provDevelopBtn: '🏙️ Comprehensive Upgrade', manpowerPool: 'Recruitable Manpower:',
      relation: 'Relations:', diplomacy: '🤝 Diplomacy', declareWar: '⚔️ Declare War', buyProv: '💰 Buy Province', plunder: '💰 Plunder', nukeStrike: '☢️ Nuke Strike',
      worldLog: '📜 Live Events', ownedBy: 'Controlled by:', neutral: 'Neutral', atWar: 'At War', allied: 'Allied',
      turnLabel: 'Turn', months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      terrains: { plains: 'Plains', desert: 'Desert', mountain: 'Mountain', forest: 'Forest', arctic: 'Arctic', sea: 'Open Sea' },
      pickTargetMove: 'Select an adjacent province or sea zone (green=move, blue=sea, red=attack)',
      notEnoughGold: 'Not enough Gold!', notEnoughMP: 'No movement steps left this turn! Click Next ⏭ for the next round',
      notEnoughDP: 'Not enough Diplomacy Points!', notEnoughPop: 'Not enough population!',
      mustDeclareWar: 'Declare war first!',
      sectorTitle: 'Custom Sector', startGame: 'PLAY ⚔️',
      budgetTitle: 'Economic Ledger, Industry & Stock Market', techTitle: 'Science & Technology Tree',
      cultureTitle: '🏛️ Civilizational & Cultural Development',
      wheatTitle: '🌾 Wheat & Food Supply', nukeTitle: '☢️ Nuclear Arsenal',
      worldTitle: 'World Powers & Wars', diplomacyTitle: 'Diplomacy with',
      sendTroopsTitle: 'Send Forces to', confirmSend: 'Queue March ⚔️',
      peaceTreaty: 'Peace Treaty', alliance: 'Defensive Alliance', napPact: 'Non-Aggression Pact', vassalize: 'Demand Vassalage',
      improveRel: 'Improve Relations (💰 2,500)', tradeAg: 'Trade Agreement (💰 5,000)',
      giftGold: 'Send Aid (💰 5,000)', ultimatum: 'Ultimatum', supportRebels: 'Fund Revolution (💰 5,000+)',
      ideologies: {
        democracy: { ar: 'ديمقراطية', en: 'Democracy', icon: '🗳️' },
        monarchy: { ar: 'ملكية', en: 'Monarchy', icon: '👑' },
        republic: { ar: 'جمهورية', en: 'Republic', icon: '🏛️' },
        communism: { ar: 'شيوعية', en: 'Communism', icon: '☭' },
        fascism: { ar: 'فاشية', en: 'Fascism', icon: '🦅' }
      }
    }
  };
  let lang = 'ar';
  function t(k) { return (I18N[lang] && I18N[lang][k]) || k; }

// ============================================================================
// SECTION 2: ERA-SPECIFIC COLORS, EMBLEM SHAPES & DYNAMIC BORDER PALETTES
// ============================================================================
const ERA_SHAPE_PALETTES = {
  '-100': {
    eraId: '-100',
    labelAr: 'العصر الكلاسيكي',
    labelEn: 'Classical Antiquity',
    borderStyle: 'marble-gold',
    seaTint: '#0b253a',
    nations: {
      '818': { ar: 'مصر البطلمية', en: 'Ptolemaic Egypt', color: '#c29b27', borderColor: '#fde047', shape: 'ankh-crown', flag: '🏺', capitalLon: 29.92, capitalLat: 31.20 },
      '380': { ar: 'الجمهورية الرومانية', en: 'Roman Republic', color: '#8b1e24', borderColor: '#fca5a5', shape: 'aquila-shield', flag: '🦅', capitalLon: 12.50, capitalLat: 41.90 },
      '364': { ar: 'الإمبراطورية الفرثية', en: 'Parthian Empire', color: '#3b7355', borderColor: '#86efac', shape: 'crescent-sun', flag: '🦁', capitalLon: 44.52, capitalLat: 33.10 },
      '156': { ar: 'سلالة هان', en: 'Han Dynasty', color: '#9c2b2b', borderColor: '#fdba74', shape: 'dragon-seal', flag: '🐉', capitalLon: 108.94, capitalLat: 34.34 },
      '300': { ar: 'المدن اليونانية', en: 'Greek Leagues', color: '#2b5f8c', borderColor: '#93c5fd', shape: 'corinthian-helm', flag: '🏛️', capitalLon: 23.73, capitalLat: 37.98 }
    }
  },
  '1200': {
    eraId: '1200',
    labelAr: 'عصر المغول والأيوبيين',
    labelEn: 'Mongol & Ayyubid Era',
    borderStyle: 'steppe-iron',
    seaTint: '#0a2236',
    nations: {
      '818': { ar: 'الدولة الأيوبية', en: 'Ayyubid Sultanate', color: '#c28b1a', borderColor: '#fde047', shape: 'saladin-eagle', flag: '🦅', capitalLon: 31.24, capitalLat: 30.04 },
      '496': { ar: 'إمبراطورية المغول', en: 'Mongol Empire', color: '#2b4c7e', borderColor: '#93c5fd', shape: 'horse-banner', flag: '🐎', capitalLon: 102.84, capitalLat: 47.20 },
      '792': { ar: 'سلاجقة الروم', en: 'Sultanate of Rum', color: '#9e2a2b', borderColor: '#fca5a5', shape: 'double-eagle', flag: '⚔️', capitalLon: 32.48, capitalLat: 37.87 },
      '250': { ar: 'مملكة فرنسا', en: 'Kingdom of France', color: '#1e3a8a', borderColor: '#bfdbfe', shape: 'fleur-de-lis', flag: '⚜️', capitalLon: 2.35, capitalLat: 48.86 },
      '826': { ar: 'مملكة إنجلترا', en: 'Kingdom of England', color: '#8e2430', borderColor: '#fecdd3', shape: 'three-lions', flag: '🦁', capitalLon: -0.13, capitalLat: 51.51 }
    }
  },
  '1444': {
    eraId: '1444',
    labelAr: 'عصر المماليك والإمبراطوريات',
    labelEn: 'Mamluk & Renaissance Era',
    borderStyle: 'imperial-gold',
    seaTint: '#091f33',
    nations: {
      '818': { ar: 'سلطنة المماليك', en: 'Mamluk Sultanate', color: '#d49a1a', borderColor: '#fef08a', shape: 'mamluk-crescent-eagle', flag: '🦅', capitalLon: 31.24, capitalLat: 30.04 },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', color: '#8b1a1a', borderColor: '#fca5a5', shape: 'ottoman-crescent', flag: '☪️', capitalLon: 26.56, capitalLat: 41.67 },
      '276': { ar: 'الإمبراطورية الرومانية المقدسة', en: 'Holy Roman Empire', color: '#6b6f75', borderColor: '#e2e8f0', shape: 'imperial-eagle', flag: '🦅', capitalLon: 16.37, capitalLat: 48.21 },
      '643': { ar: 'دوقية موسكو', en: 'Grand Duchy of Moscow', color: '#2e5c31', borderColor: '#86efac', shape: 'muscovy-crest', flag: '🛡️', capitalLon: 37.62, capitalLat: 55.75 },
      '156': { ar: 'سلالة مينغ', en: 'Ming Dynasty', color: '#a8201a', borderColor: '#fdba74', shape: 'ming-sun', flag: '🐉', capitalLon: 116.41, capitalLat: 39.90 }
    }
  },
  '1812': {
    eraId: '1812',
    labelAr: 'عصر نابليون',
    labelEn: 'Napoleonic Era',
    borderStyle: 'cannon-brass',
    seaTint: '#081d30',
    nations: {
      '250': { ar: 'الإمبراطورية الفرنسية', en: 'First French Empire', color: '#1d3963', borderColor: '#93c5fd', shape: 'napoleon-eagle', flag: '⚜️', capitalLon: 2.35, capitalLat: 48.86 },
      '818': { ar: 'مصر في عهد محمد علي', en: 'Muhammad Ali Egypt', color: '#b5892e', borderColor: '#fde047', shape: 'crescent-star', flag: '🦅', capitalLon: 31.24, capitalLat: 30.04 },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', color: '#8b1a1a', borderColor: '#fca5a5', shape: 'ottoman-crescent', flag: '☪️', capitalLon: 28.98, capitalLat: 41.01 },
      '826': { ar: 'الإمبراطورية البريطانية', en: 'British Empire', color: '#8e3b46', borderColor: '#fecdd3', shape: 'royal-crown', flag: '👑', capitalLon: -0.13, capitalLat: 51.51 },
      '643': { ar: 'الإمبراطورية الروسية', en: 'Russian Empire', color: '#284d2a', borderColor: '#86efac', shape: 'tsar-eagle', flag: '🦅', capitalLon: 30.34, capitalLat: 59.93 }
    }
  },
  '1914': {
    eraId: '1914',
    labelAr: 'الحرب العالمية الأولى',
    labelEn: 'World War I',
    borderStyle: 'trench-steel',
    seaTint: '#071a2c',
    nations: {
      '276': { ar: 'الإمبراطورية الألمانية', en: 'German Empire', color: '#454a54', borderColor: '#cbd5e1', shape: 'iron-cross', flag: '🦅', capitalLon: 13.40, capitalLat: 52.52 },
      '792': { ar: 'الدولة العثمانية', en: 'Ottoman Empire', color: '#8b1a1a', borderColor: '#fca5a5', shape: 'ottoman-crescent', flag: '☪️', capitalLon: 28.98, capitalLat: 41.01 },
      '643': { ar: 'الإمبراطورية الروسية', en: 'Russian Empire', color: '#284d2a', borderColor: '#86efac', shape: 'tsar-eagle', flag: '🦅', capitalLon: 30.34, capitalLat: 59.93 },
      '818': { ar: 'السلطنة المصرية', en: 'Sultanate of Egypt', color: '#b5892e', borderColor: '#fde047', shape: 'three-crescents', flag: '🇪🇬', capitalLon: 31.24, capitalLat: 30.04 }
    }
  },
  '1936': {
    eraId: '1936',
    labelAr: 'عشية الحرب العالمية الثانية',
    labelEn: 'WW2 Eve',
    borderStyle: 'armored-line',
    seaTint: '#061829',
    nations: {
      '276': { ar: 'ألمانيا (1936)', en: 'Germany (1936)', color: '#40444c', borderColor: '#94a3b8', shape: 'steel-wing', flag: '🦅', capitalLon: 13.40, capitalLat: 52.52 },
      '643': { ar: 'الاتحاد السوفيتي', en: 'Soviet Union', color: '#8f2424', borderColor: '#fca5a5', shape: 'red-star', flag: '🚩', capitalLon: 37.62, capitalLat: 55.75 },
      '818': { ar: 'المملكة المصرية', en: 'Kingdom of Egypt', color: '#b5892e', borderColor: '#fde047', shape: 'royal-crescent', flag: '👑', capitalLon: 31.24, capitalLat: 30.04 }
    }
  },
  '1960': {
    eraId: '1960',
    labelAr: 'الحرب الباردة',
    labelEn: 'Cold War',
    borderStyle: 'radar-grid',
    seaTint: '#051526',
    nations: {
      '643': { ar: 'الاتحاد السوفيتي', en: 'Soviet Union', color: '#8f2424', borderColor: '#fca5a5', shape: 'red-star', flag: '🚩', capitalLon: 37.62, capitalLat: 55.75 },
      '818': { ar: 'الجمهورية العربية المتحدة', en: 'United Arab Republic', color: '#b5892e', borderColor: '#fde047', shape: 'two-stars-eagle', flag: '🦅', capitalLon: 31.24, capitalLat: 30.04 },
      '840': { ar: 'الولايات المتحدة', en: 'United States', color: '#335c81', borderColor: '#93c5fd', shape: 'stars-stripes', flag: '🇺🇸', capitalLon: -77.04, capitalLat: 38.91 }
    }
  },
  'modern': {
    eraId: 'modern',
    labelAr: 'العصر الحديث',
    labelEn: 'Modern World',
    borderStyle: 'satellite-clean',
    seaTint: '#071b2e',
    nations: {
      '818': { ar: 'مصر', en: 'Egypt', color: '#b5892e', borderColor: '#fde047', shape: 'golden-eagle', flag: '🇪🇬', capitalLon: 31.24, capitalLat: 30.04 },
      '682': { ar: 'السعودية', en: 'Saudi Arabia', color: '#2e6f40', borderColor: '#86efac', shape: 'palm-sword', flag: '🇸🇦', capitalLon: 46.72, capitalLat: 24.71 },
      '792': { ar: 'تركيا', en: 'Turkey', color: '#9e2a2b', borderColor: '#fca5a5', shape: 'crescent-star', flag: '🇹🇷', capitalLon: 32.86, capitalLat: 39.93 }
    }
  }
};

function atlasGetNationVisualForEra(nationId, scenario) {
  const sc = String(scenario || 'modern');
  const pal = ERA_SHAPE_PALETTES[sc] || ERA_SHAPE_PALETTES.modern;
  const ov = pal.nations && pal.nations[String(nationId)];
  if (ov) return ov;
  return {
    ar: null,
    en: null,
    color: null,
    borderColor: '#94a3b8',
    shape: 'standard-polygon',
    flag: null,
    capitalLon: 0,
    capitalLat: 0
  };
}


// ============================================================================
// SECTION 3: REALISTIC SEAS, GULFS, STRAITS & COASTAL PROXIMITY COORDINATES
// ============================================================================
const SEA_REALISTIC_GRID = [
  { id: 'SEA_EMED', ar: 'شرق البحر المتوسط', en: 'East Mediterranean', lon: 27.0, lat: 34.0, radius: 24, depthM: 1850, coastalCountries: ['818','275','422','760','792','300','196'] },
  { id: 'SEA_WMED', ar: 'غرب البحر المتوسط', en: 'West Mediterranean', lon: 6.0, lat: 38.5, radius: 24, depthM: 2400, coastalCountries: ['724','250','380','012','788','504'] },
  { id: 'SEA_AEGEAN', ar: 'بحر إيجة', en: 'Aegean Sea', lon: 25.2, lat: 38.0, radius: 14, depthM: 900, coastalCountries: ['300','792'] },
  { id: 'SEA_ADRIATIC', ar: 'البحر الأدرياتيكي', en: 'Adriatic Sea', lon: 16.0, lat: 42.5, radius: 14, depthM: 700, coastalCountries: ['380','191'] },
  { id: 'SEA_TYRRHENIAN', ar: 'البحر التيراني', en: 'Tyrrhenian Sea', lon: 12.2, lat: 39.8, radius: 13, depthM: 2100, coastalCountries: ['380','250'] },
  { id: 'SEA_IONIAN', ar: 'البحر الأيوني', en: 'Ionian Sea', lon: 18.5, lat: 37.5, radius: 14, depthM: 3200, coastalCountries: ['380','300'] },
  { id: 'SEA_LEV_SUEZ', ar: 'خليج السويس وبورسعيد', en: 'Gulf of Suez & Port Said', lon: 32.5, lat: 29.8, radius: 10, depthM: 65, coastalCountries: ['818'] },
  { id: 'SEA_AQABA', ar: 'خليج العقبة', en: 'Gulf of Aqaba', lon: 34.8, lat: 28.8, radius: 9, depthM: 850, coastalCountries: ['818','400','682'] },
  { id: 'SEA_RED_N', ar: 'شمال البحر الأحمر', en: 'North Red Sea', lon: 35.5, lat: 25.0, radius: 16, depthM: 1200, coastalCountries: ['818','682'] },
  { id: 'SEA_RED_S', ar: 'جنوب البحر الأحمر', en: 'South Red Sea', lon: 40.5, lat: 16.5, radius: 16, depthM: 1100, coastalCountries: ['729','682','887','232','262'] },
  { id: 'SEA_ADEN', ar: 'خليج عدن وباب المندب', en: 'Gulf of Aden', lon: 47.0, lat: 12.5, radius: 17, depthM: 1900, coastalCountries: ['887','706','262'] },
  { id: 'SEA_GULF', ar: 'الخليج العربي', en: 'Arabian Gulf', lon: 51.5, lat: 26.5, radius: 16, depthM: 55, coastalCountries: ['682','414','634','048','784','512','364','368'] },
  { id: 'SEA_OMAN', ar: 'خليج عمان ومضيق هرمز', en: 'Gulf of Oman', lon: 57.8, lat: 24.5, radius: 14, depthM: 1800, coastalCountries: ['512','364','784'] },
  { id: 'SEA_ARAB', ar: 'بحر العرب', en: 'Arabian Sea', lon: 62.0, lat: 15.0, radius: 28, depthM: 3400, coastalCountries: ['512','887','706','586','356'] },
  { id: 'SEA_BLACK', ar: 'البحر الأسود', en: 'Black Sea', lon: 34.0, lat: 43.3, radius: 18, depthM: 1250, coastalCountries: ['792','100','642','804','643','268'] },
  { id: 'SEA_AZOV', ar: 'بحر آزوف', en: 'Sea of Azov', lon: 36.8, lat: 46.0, radius: 9, depthM: 14, coastalCountries: ['804','643'] },
  { id: 'SEA_MARMARA', ar: 'بحر مرمرة والبوسفور', en: 'Sea of Marmara', lon: 28.4, lat: 40.7, radius: 8, depthM: 450, coastalCountries: ['792'] },
  { id: 'SEA_CASPIAN', ar: 'بحر قزوين', en: 'Caspian Sea', lon: 50.5, lat: 41.5, radius: 16, depthM: 400, coastalCountries: ['643','398','795','364','031'] },
  { id: 'SEA_NORTH', ar: 'بحر الشمال', en: 'North Sea', lon: 3.0, lat: 56.0, radius: 22, depthM: 95, coastalCountries: ['826','578','208','276','528','056'] },
  { id: 'SEA_CHANNEL', ar: 'القناة الإنجليزية', en: 'English Channel', lon: -2.0, lat: 50.1, radius: 12, depthM: 65, coastalCountries: ['826','250'] },
  { id: 'SEA_IRISH', ar: 'البحر الأيرلندي', en: 'Irish Sea', lon: -4.8, lat: 53.5, radius: 10, depthM: 80, coastalCountries: ['826','372'] },
  { id: 'SEA_BISCAY', ar: 'خليج بسكاي', en: 'Bay of Biscay', lon: -4.5, lat: 45.5, radius: 14, depthM: 2200, coastalCountries: ['250','724'] },
  { id: 'SEA_BALTIC', ar: 'بحر البلطيق', en: 'Baltic Sea', lon: 19.5, lat: 58.0, radius: 18, depthM: 60, coastalCountries: ['752','246','233','428','440','616','276','208'] },
  { id: 'SEA_NORW', ar: 'البحر النرويجي', en: 'Norwegian Sea', lon: 2.0, lat: 66.5, radius: 26, depthM: 2600, coastalCountries: ['578','352','826'] },
  { id: 'SEA_BARENTS', ar: 'بحر بارنتس', en: 'Barents Sea', lon: 38.0, lat: 72.5, radius: 22, depthM: 230, coastalCountries: ['578','643'] },
  { id: 'SEA_WHITE', ar: 'البحر الأبيض', en: 'White Sea', lon: 38.0, lat: 65.5, radius: 11, depthM: 60, coastalCountries: ['643'] },
  { id: 'SEA_NATL', ar: 'المحيط الأطلسي الشمالي', en: 'North Atlantic', lon: -35.0, lat: 36.0, radius: 44, depthM: 4200, coastalCountries: ['840','124','620','724','504','352'] },
  { id: 'SEA_SATL', ar: 'المحيط الأطلسي الجنوبي', en: 'South Atlantic', lon: -16.0, lat: -22.0, radius: 44, depthM: 4400, coastalCountries: ['076','032','858','710','516','024'] },
  { id: 'SEA_GUINEA', ar: 'خليج غينيا', en: 'Gulf of Guinea', lon: 2.0, lat: 1.5, radius: 24, depthM: 3100, coastalCountries: ['566','288','384','120','266'] },
  { id: 'SEA_CARIB', ar: 'البحر الكاريبي', en: 'Caribbean Sea', lon: -74.0, lat: 16.0, radius: 24, depthM: 2800, coastalCountries: ['192','332','214','170','862','591'] },
  { id: 'SEA_MEX', ar: 'خليج المكسيك', en: 'Gulf of Mexico', lon: -90.0, lat: 25.0, radius: 20, depthM: 1600, coastalCountries: ['840','484','192'] },
  { id: 'SEA_HUDSON', ar: 'خليج هدسون', en: 'Hudson Bay', lon: -85.0, lat: 60.0, radius: 18, depthM: 120, coastalCountries: ['124'] },
  { id: 'SEA_LABRADOR', ar: 'بحر لابرادور', en: 'Labrador Sea', lon: -56.0, lat: 57.0, radius: 18, depthM: 2500, coastalCountries: ['124','304'] },
  { id: 'SEA_MOZ', ar: 'قناة موزمبيق', en: 'Mozambique Channel', lon: 41.5, lat: -17.0, radius: 24, depthM: 2400, coastalCountries: ['508','450','834','174'] },
  { id: 'SEA_IND', ar: 'المحيط الهندي', en: 'Indian Ocean', lon: 78.0, lat: -12.0, radius: 42, depthM: 4300, coastalCountries: ['356','144','462','480','690','036','360'] },
  { id: 'SEA_BENGAL', ar: 'خليج البنغال', en: 'Bay of Bengal', lon: 88.5, lat: 14.0, radius: 24, depthM: 2600, coastalCountries: ['356','050','104','144','764'] },
  { id: 'SEA_ANDAMAN', ar: 'بحر أندامان', en: 'Andaman Sea', lon: 96.0, lat: 11.0, radius: 14, depthM: 1400, coastalCountries: ['104','764','458','360'] },
  { id: 'SEA_MALACCA', ar: 'مضيق ملقا', en: 'Strait of Malacca', lon: 100.5, lat: 3.5, radius: 10, depthM: 40, coastalCountries: ['458','360','702'] },
  { id: 'SEA_JAVA', ar: 'بحر جاوة', en: 'Java Sea', lon: 111.0, lat: -5.0, radius: 14, depthM: 46, coastalCountries: ['360'] },
  { id: 'SEA_SCS', ar: 'بحر الصين الجنوبي', en: 'South China Sea', lon: 114.0, lat: 12.0, radius: 26, depthM: 2100, coastalCountries: ['156','704','608','458','096','158'] },
  { id: 'SEA_ECS', ar: 'بحر الصين الشرقي', en: 'East China Sea', lon: 126.0, lat: 29.0, radius: 22, depthM: 950, coastalCountries: ['156','392','410','158'] },
  { id: 'SEA_YELLOW', ar: 'البحر الأصفر', en: 'Yellow Sea', lon: 123.5, lat: 36.0, radius: 12, depthM: 44, coastalCountries: ['156','410','408'] },
  { id: 'SEA_JAP', ar: 'بحر اليابان', en: 'Sea of Japan', lon: 135.0, lat: 40.0, radius: 20, depthM: 1750, coastalCountries: ['392','410','408','643'] },
  { id: 'SEA_OKHOTSK', ar: 'بحر أوخوتسك', en: 'Sea of Okhotsk', lon: 148.0, lat: 53.0, radius: 18, depthM: 1200, coastalCountries: ['643','392'] },
  { id: 'SEA_BERING', ar: 'بحر بيرينغ', en: 'Bering Sea', lon: -175.0, lat: 58.0, radius: 24, depthM: 1500, coastalCountries: ['643','840'] },
  { id: 'SEA_CORAL', ar: 'بحر المرجان', en: 'Coral Sea', lon: 155.0, lat: -18.0, radius: 20, depthM: 2600, coastalCountries: ['036','598','090'] },
  { id: 'SEA_TASMAN', ar: 'بحر تسمان', en: 'Tasman Sea', lon: 160.0, lat: -35.0, radius: 26, depthM: 3800, coastalCountries: ['036','554'] },
  { id: 'SEA_ARAFURA', ar: 'بحر أرافورا', en: 'Arafura Sea', lon: 135.0, lat: -9.5, radius: 14, depthM: 70, coastalCountries: ['036','360','598'] },
  { id: 'SEA_WPAC', ar: 'المحيط الهادئ الغربي', en: 'West Pacific', lon: 155.0, lat: 15.0, radius: 42, depthM: 5100, coastalCountries: ['392','608','360'] },
  { id: 'SEA_EPAC', ar: 'المحيط الهادئ الشرقي', en: 'East Pacific', lon: -125.0, lat: 20.0, radius: 44, depthM: 4600, coastalCountries: ['840','484','170','604'] },
  { id: 'SEA_SPAC', ar: 'المحيط الهادئ الجنوبي', en: 'South Pacific', lon: -115.0, lat: -26.0, radius: 44, depthM: 4500, coastalCountries: ['152','604','554'] },
];


function seaGetNearbyForCountry(countryId) {
  const cid = String(countryId);
  return SEA_REALISTIC_GRID.filter(s => s.coastalCountries.includes(cid));
}

function seaFindClosestByLonLat(lon, lat) {
  let best = null, bestD = Infinity;
  for (let i = 0; i < SEA_REALISTIC_GRID.length; i++) {
    const s = SEA_REALISTIC_GRID[i];
    const d = Math.hypot((s.lon - lon) * Math.cos((lat * Math.PI) / 180), s.lat - lat);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

function renderRealisticSeaGrid(ctxRef, projFn, camTransform) {
  if (!ctxRef || typeof projFn !== 'function') return 0;
  let drawn = 0;
  const k = (camTransform && camTransform.k) || 1;
  ctxRef.save();
  for (let i = 0; i < SEA_REALISTIC_GRID.length; i++) {
    const s = SEA_REALISTIC_GRID[i];
    const pt = projFn([s.lon, s.lat]);
    if (!pt || isNaN(pt[0]) || isNaN(pt[1])) continue;
    const r = Math.max(4, Math.min(28, s.radius * 0.65));
    ctxRef.beginPath();
    ctxRef.arc(pt[0], pt[1], r, 0, Math.PI * 2);
    ctxRef.fillStyle = s.depthM > 2000 ? 'rgba(14, 116, 144, 0.14)' : 'rgba(56, 189, 248, 0.16)';
    ctxRef.fill();
    ctxRef.strokeStyle = 'rgba(125, 211, 252, 0.28)';
    ctxRef.lineWidth = Math.max(0.4, 1.0 / k);
    ctxRef.stroke();
    drawn++;
  }
  ctxRef.restore();
  return drawn;
}


// ============================================================================
// SECTION 5: UNIFIED ATLAS, SHAPE, COLOR & SEA COORDINATES API (ApexAtlas)
// ============================================================================
const ApexAtlas = {
  version: '6.0.0',
  eraPalettes: ERA_SHAPE_PALETTES,
  realisticSeas: SEA_REALISTIC_GRID,
  getNationVisualForEra: atlasGetNationVisualForEra,
  getNearbySeasForCountry: seaGetNearbyForCountry,
  findClosestSeaByLonLat: seaFindClosestByLonLat,
  renderRealisticSeaGrid: renderRealisticSeaGrid
};

// ==================== PERFORMANCE & STRATEGIC UI LABELS ====================
if (typeof I18N !== 'undefined' && I18N.ar && I18N.en) {
  I18N.ar.perfModeOn = '⚡ وضع الأداء السريع: مفعّل (تقليل التهنيج)';
  I18N.en.perfModeOn = '⚡ Performance Mode: ON (Low Lag)';
  I18N.ar.perfModeOff = '✨ وضع الرسومات الكاملة: مفعّل';
  I18N.en.perfModeOff = '✨ Full Graphics Mode: ON';
  I18N.ar.supplyCut = '⚠️ مقاطعة معزولة عن الإمداد';
  I18N.en.supplyCut = '⚠️ Province Cut Off From Supply';
  I18N.ar.continentBonusLabel = '🌍 مكافأة السيطرة الإقليمية';
  I18N.en.continentBonusLabel = '🌍 Regional Dominance Bonus';
}
