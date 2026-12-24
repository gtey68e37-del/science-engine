'use strict';

// ============================================================================
// APEX HISTORY - DYNAMIC ECONOMY, MACRO-FINANCE & TURN ENGINE (05-economy-turns.js)
// ============================================================================

// ============================================================================
// SECTION 1: IDEOLOGY & GOVERNMENT ECONOMIC DOCTRINES
// ============================================================================
const ECON_IDEOLOGY_PROFILES = {
  democracy: { id: 'democracy', labelAr: 'ديمقراطية', labelEn: 'Democracy', manpowerRate: 0.0125, tax: 1.14, armyCost: 1.0, tech: 1.18, def: 1.05, tradeBonus: 1.20, inflationControl: 1.12, revoltDampener: 0.84, creditBonus: 14, researchSynergy: 1.15 },
  republic:  { id: 'republic',  labelAr: 'جمهورية دستورية', labelEn: 'Republic', manpowerRate: 0.0165, tax: 1.08, armyCost: 0.95, tech: 1.08, def: 1.06, tradeBonus: 1.12, inflationControl: 1.06, revoltDampener: 0.90, creditBonus: 9, researchSynergy: 1.06 },
  monarchy:  { id: 'monarchy',  labelAr: 'ملكية', labelEn: 'Monarchy', manpowerRate: 0.020, tax: 1.06, armyCost: 0.92, tech: 1.0, def: 1.12, tradeBonus: 1.03, inflationControl: 1.0, revoltDampener: 0.93, creditBonus: 6, researchSynergy: 0.98 },
  communism: { id: 'communism', labelAr: 'اشتراكية شعبية', labelEn: 'Communism', manpowerRate: 0.026, tax: 0.94, armyCost: 0.80, tech: 1.06, def: 1.16, tradeBonus: 0.86, inflationControl: 0.94, revoltDampener: 0.91, creditBonus: -4, researchSynergy: 1.04 },
  fascism:   { id: 'fascism',   labelAr: 'قومية متشددة', labelEn: 'Fascism', manpowerRate: 0.030, tax: 0.96, armyCost: 0.72, tech: 0.95, def: 1.22, tradeBonus: 0.80, inflationControl: 0.86, revoltDampener: 1.08, creditBonus: -10, researchSynergy: 0.92 },
  theocracy: { id: 'theocracy', labelAr: 'ثيوقراطية / دينية', labelEn: 'Theocracy', manpowerRate: 0.023, tax: 1.02, armyCost: 0.88, tech: 0.94, def: 1.20, tradeBonus: 0.95, inflationControl: 0.98, revoltDampener: 0.86, creditBonus: 2, researchSynergy: 0.93 },
  technocracy: { id: 'technocracy', labelAr: 'تكنوقراطية علمية', labelEn: 'Technocracy', manpowerRate: 0.014, tax: 1.16, armyCost: 1.02, tech: 1.28, def: 1.08, tradeBonus: 1.15, inflationControl: 1.18, revoltDampener: 0.89, creditBonus: 16, researchSynergy: 1.26 },
  mercantilism: { id: 'mercantilism', labelAr: 'جمهورية تجارية', labelEn: 'Mercantilism', manpowerRate: 0.015, tax: 1.22, armyCost: 0.98, tech: 1.08, def: 1.03, tradeBonus: 1.32, inflationControl: 1.10, revoltDampener: 0.92, creditBonus: 18, researchSynergy: 1.05 }
};

function getIdeologyBuffs(ideo) {
  return ECON_IDEOLOGY_PROFILES[ideo] || ECON_IDEOLOGY_PROFILES.republic;
}

// ============================================================================
// SECTION 2: SEASONAL HARVEST CYCLES & CLIMATE DYNAMICS
// ============================================================================
const ECON_SEASONAL_CYCLES = [
  { id: 'winter', months: [11, 0, 1], wheatMult: 0.78, oilUseMult: 1.18, happyDelta: -3, attritionRisk: 0.04, labelAr: 'الشتاء', labelEn: 'Winter' },
  { id: 'spring', months: [2, 3, 4], wheatMult: 1.16, oilUseMult: 0.96, happyDelta: 3, attritionRisk: 0.0, labelAr: 'الربيع', labelEn: 'Spring' },
  { id: 'summer', months: [5, 6, 7], wheatMult: 1.24, oilUseMult: 1.04, happyDelta: 2, attritionRisk: 0.01, labelAr: 'الصيف', labelEn: 'Summer' },
  { id: 'autumn', months: [8, 9, 10], wheatMult: 1.08, oilUseMult: 1.0, happyDelta: 1, attritionRisk: 0.01, labelAr: 'الخريف', labelEn: 'Autumn' }
];

function econGetCurrentSeason(monthIdx) {
  const m = ((monthIdx || 0) % 12 + 12) % 12;
  for (let i = 0; i < ECON_SEASONAL_CYCLES.length; i++) {
    if (ECON_SEASONAL_CYCLES[i].months.includes(m)) return ECON_SEASONAL_CYCLES[i];
  }
  return ECON_SEASONAL_CYCLES[1];
}

// ============================================================================
// SECTION 3: GLOBAL COMMODITY MARKET, STOCK EXCHANGE & INFLATION ENGINE
// ============================================================================
const ECON_COMMODITIES = {
  oil: { id: 'oil', basePrice: 480, minPrice: 220, maxPrice: 4500, volatility: 0.14, warSensitivity: 0.12 },
  wheat: { id: 'wheat', basePrice: 145, minPrice: 65, maxPrice: 1800, volatility: 0.09, warSensitivity: 0.07 },
  steel: { id: 'steel', basePrice: 260, minPrice: 120, maxPrice: 2800, volatility: 0.09, warSensitivity: 0.11 },
  rareEarth: { id: 'rareEarth', basePrice: 420, minPrice: 190, maxPrice: 3800, volatility: 0.13, warSensitivity: 0.07 },
  freight: { id: 'freight', basePrice: 190, minPrice: 85, maxPrice: 2100, volatility: 0.10, warSensitivity: 0.09 }
};

const econMarketState = {
  prices: { oil: 480, wheat: 145, steel: 260, rareEarth: 420, freight: 190 },
  deltas: { oil: 0, wheat: 0, steel: 0, rareEarth: 0, freight: 0 },
  history: { oil: [], wheat: [], steel: [], rareEarth: [], freight: [] },
  globalWarCount: 0,
  globalTradeIndex: 1.0,
  globalInflation: 0.025,
  lastUpdatedTurn: -1
};

function econCountActiveGlobalWars() {
  if (!state || !state.nations) return 0;
  let pairs = 0;
  const seen = new Set();
  const ids = Object.keys(state.nations);
  for (let i = 0; i < ids.length; i++) {
    const nid = ids[i];
    const n = state.nations[nid];
    if (!n || !n.wars) continue;
    n.wars.forEach(eid => {
      const key = nid < eid ? nid + '|' + eid : eid + '|' + nid;
      if (!seen.has(key)) {
        seen.add(key);
        pairs++;
      }
    });
  }
  return pairs;
}

function econTickGlobalCommodities() {
  const curTurn = (state && state.turn) || 0;
  if (econMarketState.lastUpdatedTurn === curTurn) return econMarketState;
  econMarketState.lastUpdatedTurn = curTurn;

  const wars = econCountActiveGlobalWars();
  econMarketState.globalWarCount = wars;
  const season = econGetCurrentSeason((state && state.month) || 0);

  const warPressure = Math.min(0.45, wars * 0.04);
  econMarketState.globalTradeIndex = Math.max(0.62, Math.min(1.25, 1.06 - warPressure * 0.65));
  econMarketState.globalInflation = Math.max(0.01, Math.min(0.18, 0.022 + warPressure * 0.12));

  const keys = Object.keys(ECON_COMMODITIES);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const def = ECON_COMMODITIES[k];
    const prev = econMarketState.prices[k] || def.basePrice;
    const meanRev = (def.basePrice - prev) * 0.08;
    const randomShock = (Math.random() - 0.48) * prev * def.volatility;
    const warShock = wars * def.warSensitivity * 1.4;
    let seasonBias = 0;
    if (k === 'wheat' && season.id === 'winter') seasonBias = 2.6;
    if (k === 'wheat' && season.id === 'summer') seasonBias = -2.2;
    if (k === 'oil' && season.id === 'winter') seasonBias = 3.0;

    const next = Math.max(def.minPrice, Math.min(def.maxPrice, Math.round(prev + meanRev + randomShock + warShock + seasonBias)));
    econMarketState.deltas[k] = next - prev;
    econMarketState.prices[k] = next;
    if (!econMarketState.history[k]) econMarketState.history[k] = [];
    econMarketState.history[k].push(next);
    if (econMarketState.history[k].length > 24) econMarketState.history[k].shift();
  }
  return econMarketState;
}

function econTickStockExchange() {
  if (!state || !state.stocks) return;
  const warFactor = Math.min(0.25, (econMarketState.globalWarCount || 0) * 0.025);
  const tradeIdx = econMarketState.globalTradeIndex || 1.0;

  Object.keys(state.stocks).forEach(sk => {
    const s = state.stocks[sk];
    if (!s) return;
    const prev = s.price || 50;
    const sectorBias = (sk.includes('oil') || sk.includes('def') || sk.includes('arm')) ? warFactor * 8 : (tradeIdx - 1.0) * 10;
    const momentum = (s.delta || 0) * 0.18;
    const noise = (Math.random() - 0.46) * 14;
    const chg = Math.round(noise + momentum + sectorBias);
    s.delta = chg;
    s.price = Math.max(25, Math.min(950, prev + chg));
  });
}

function getGlobalMarketSnapshot() {
  return {
    prices: Object.assign({}, econMarketState.prices),
    deltas: Object.assign({}, econMarketState.deltas),
    globalWarCount: econMarketState.globalWarCount,
    globalTradeIndex: Number(econMarketState.globalTradeIndex.toFixed(2)),
    globalInflation: Number((econMarketState.globalInflation * 100).toFixed(2)),
    season: econGetCurrentSeason((state && state.month) || 0).id
  };
}

// ============================================================================
// SECTION 4: MACROECONOMIC CREDIT RATING, INFLATION & FISCAL TELEMETRY
// ============================================================================
const ECON_CREDIT_TIERS = [
  { rating: 'AAA', minScore: 85, loanRate: 0.025, investMult: 1.25 },
  { rating: 'AA',  minScore: 70, loanRate: 0.032, investMult: 1.15 },
  { rating: 'A',   minScore: 55, loanRate: 0.040, investMult: 1.05 },
  { rating: 'BBB', minScore: 40, loanRate: 0.052, investMult: 0.95 },
  { rating: 'BB',  minScore: 25, loanRate: 0.070, investMult: 0.85 },
  { rating: 'C',   minScore: 0,  loanRate: 0.095, investMult: 0.70 }
];

const econNationMacro = {};

function econGetMacroRecord(nid) {
  if (!econNationMacro[nid]) {
    econNationMacro[nid] = {
      gdp: 0,
      inflation: 0.025,
      creditRating: 'A',
      creditScore: 60,
      loanRate: 0.04,
      goldenAgeTurns: 0,
      recessionTurns: 0,
      tradeEfficiency: 1.0,
      lastNet: 0,
      fiscalStreak: 0
    };
  }
  return econNationMacro[nid];
}

function econEvaluateCreditRating(nid, n, owned, totalIncome, avgStab) {
  const macro = econGetMacroRecord(nid);
  if (!n) return macro;
  const buff = getIdeologyBuffs(n.ideology);
  let score = 52 + (buff.creditBonus || 0);

  if ((n.gold || 0) > 15000) score += 16;
  else if ((n.gold || 0) > 5000) score += 8;
  else if ((n.gold || 0) < 0) score -= Math.min(35, Math.abs(n.gold) / 250);

  const debtRatio = (n.loan || 0) / Math.max(1000, totalIncome);
  if (debtRatio > 3.0) score -= 24;
  else if (debtRatio > 1.5) score -= 12;
  else if (debtRatio === 0) score += 8;

  score += Math.round((avgStab - 70) * 0.25);
  if (n.wars && n.wars.size > 0) score -= n.wars.size * 6;
  score = Math.max(0, Math.min(100, score));

  let tier = ECON_CREDIT_TIERS[ECON_CREDIT_TIERS.length - 1];
  for (let i = 0; i < ECON_CREDIT_TIERS.length; i++) {
    if (score >= ECON_CREDIT_TIERS[i].minScore) {
      tier = ECON_CREDIT_TIERS[i];
      break;
    }
  }
  macro.creditScore = score;
  macro.creditRating = tier.rating;
  macro.loanRate = tier.loanRate;
  return macro;
}

function econComputeInflationForNation(nid, n, totalIncome, taxIncome, armyUpkeep) {
  const macro = econGetMacroRecord(nid);
  if (!n) return 0.025;
  const buff = getIdeologyBuffs(n.ideology);
  let inf = econMarketState.globalInflation || 0.025;

  if (n.wars && n.wars.size > 0) inf += n.wars.size * 0.012;
  if ((n.gold || 0) < -1000) inf += 0.028;
  if ((n.taxRate || 20) < 12) inf += 0.008;
  const militaryBurden = armyUpkeep / Math.max(500, totalIncome);
  if (militaryBurden > 0.45) inf += 0.018;

  inf = inf / (buff.inflationControl || 1.0);
  macro.inflation = Math.max(0.005, Math.min(0.28, Number(inf.toFixed(4))));
  return macro.inflation;
}

// ============================================================================
// SECTION 5: PROVINCE SPECIALIZATION, SUPPLY CHAINS & INFRASTRUCTURE SYNERGY
// ============================================================================
const ECON_PROVINCE_ROLES = {
  ENERGY_HUB: { id: 'ENERGY_HUB', econMult: 1.15, oilMult: 1.28, wheatMult: 0.95 },
  MARITIME_PORT: { id: 'MARITIME_PORT', econMult: 1.18, oilMult: 1.0, wheatMult: 1.02 },
  INDUSTRIAL: { id: 'INDUSTRIAL', econMult: 1.22, oilMult: 1.05, wheatMult: 0.92 },
  AGRARIAN: { id: 'AGRARIAN', econMult: 1.02, oilMult: 1.0, wheatMult: 1.24 },
  FORTRESS: { id: 'FORTRESS', econMult: 0.96, oilMult: 1.0, wheatMult: 0.95 },
  BALANCED: { id: 'BALANCED', econMult: 1.04, oilMult: 1.0, wheatMult: 1.04 }
};

function econClassifyProvinceRole(p) {
  if (!p || p.isSea) return ECON_PROVINCE_ROLES.BALANCED;
  const b = p.buildings || {};
  if (p.resource === 'oil' || ((b.oilRefinery || 0) + (b.refinery || 0)) >= 2 || (b.oilPipeline || 0) >= 1) return ECON_PROVINCE_ROLES.ENERGY_HUB;
  if ((b.port || 0) >= 2) return ECON_PROVINCE_ROLES.MARITIME_PORT;
  if ((b.workshop || 0) >= 2 || (b.factory || 0) >= 2) return ECON_PROVINCE_ROLES.INDUSTRIAL;
  if ((b.farm || 0) >= 2 || p.terrain === 'plains') return ECON_PROVINCE_ROLES.AGRARIAN;
  if ((b.fort || 0) >= 2) return ECON_PROVINCE_ROLES.FORTRESS;
  return ECON_PROVINCE_ROLES.BALANCED;
}

function econComputeSupplyChainBonus(p, nid) {
  if (!p || p.isSea || !p.neighbors || !state || !state.provinces) return 1.0;
  let friendlyLinks = 0;
  let portLinked = false;
  let highInfraAdj = 0;

  for (let i = 0; i < p.neighbors.length; i++) {
    const np = state.provinces[p.neighbors[i]];
    if (!np) continue;
    if (!np.isSea && np.owner === nid) {
      friendlyLinks++;
      if ((np.infra || 1) >= 3) highInfraAdj++;
      if (np.buildings && (np.buildings.port || 0) > 0) portLinked = true;
    } else if (np.isSea && np.fleets && (np.fleets[nid] || 0) > 200) {
      portLinked = true;
    }
  }

  let bonus = 1.0 + Math.min(0.18, friendlyLinks * 0.03) + Math.min(0.12, highInfraAdj * 0.04);
  if (portLinked) bonus += 0.07;
  if (friendlyLinks === 0) bonus *= 0.84;
  return bonus;
}

// ============================================================================
// SECTION 6: REVOLT RISK & INTERNAL STABILITY ENGINE
// ============================================================================
function calcProvinceRevoltRisk(p) {
  if (!p || p.isSea || typeof state === 'undefined' || !state || !state.nations) return 0;
  const n = state.nations[p.owner];
  if (!n) return 0;

  const buff = getIdeologyBuffs(n.ideology);
  let risk = Math.max(0, (72 - (p.stability || 50)) * 0.45);

  if ((p.infra || 1) <= 1) risk += 8;
  else if (p.infra === 2) risk += 3;
  else if (p.infra >= 4) risk = Math.max(0, risk - 5);

  if (p.owner !== p.coreOwner) risk += 8;
  if ((n.taxRate || 20) > 30) risk += (n.taxRate - 30) * 1.0;
  if ((n.gold || 0) < -1500) risk += Math.min(28, Math.abs(n.gold) / 260);
  if ((n.wheat || 0) <= 0) risk += 15;
  if ((n.warExhaustion || 0) > 40) risk += Math.min(18, (n.warExhaustion - 40) * 0.35);

  if ((p.troops || 0) >= 5000) risk = Math.max(0, risk - 6);
  else if ((p.troops || 0) < 600 && (p.stability || 50) < 55) risk += 5;

  if (p.neighbors && state.provinces) {
    let unrestNeighbors = 0;
    for (let i = 0; i < p.neighbors.length; i++) {
      const np = state.provinces[p.neighbors[i]];
      if (np && !np.isSea && np.owner === p.owner && (np.stability || 50) < 40) {
        unrestNeighbors++;
      }
    }
    risk += unrestNeighbors * 2.5;
  }

  risk *= (buff.revoltDampener || 1.0);
  return Math.min(85, Math.round(risk));
}

// ============================================================================
// SECTION 7: CORE NATION ECONOMIC & RESOURCE CALCULATOR (calcNationStats)
// ============================================================================
function calcNationStats(nid) {
  if (typeof state === 'undefined' || !state || !state.nations || !state.provinces) {
    return {
      pop: 0, econ: 0, army: 0,
      taxIncome: 0, portIncome: 0, factoryIncome: 0, tradeIncome: 0, investReturn: 0, investCost: 0,
      income: 0, upkeep: 0, buildingMaint: 0, net: 0,
      researchPtsGain: 0, cultureGain: 0, happy: 50, provCount: 0,
      wheatProd: 0, wheatUse: 0, wheatNet: 0, oilProd: 0, oilUse: 0, oilNet: 0,
      inflation: 0.025, creditRating: 'A', gdp: 0
    };
  }
  const n = state.nations[nid];
  const owned = state.provinces.filter(p => p && !p.isSea && p.owner === nid);
  if (!n || owned.length === 0) {
    return {
      pop: 0, econ: 0, army: 0,
      taxIncome: 0, portIncome: 0, factoryIncome: 0, tradeIncome: 0, investReturn: 0, investCost: 0,
      income: 0, upkeep: 0, buildingMaint: 0, net: 0,
      researchPtsGain: 0, cultureGain: 0, happy: 50, provCount: 0,
      wheatProd: 0, wheatUse: 0, wheatNet: 0, oilProd: 0, oilUse: 0, oilNet: 0,
      inflation: 0.025, creditRating: 'A', gdp: 0
    };
  }

  let pop = 0, econ = 0, army = 0, uniCount = 0, stabSum = 0;
  let wheatProd = 0, portLevels = 0, workshopLevels = 0;
  let refineryIncome = 0, oilProd = 0, depotCount = 0, cultSum = 0;

  const tech = n.tech || { ind: 0, agr: 0, econ: 0, log: 0, pop: 0 };
  const indMult = 1 + (tech.ind || 0) * 0.05;
  const agrMult = 1 + (tech.agr || 0) * 0.05;
  const econMult = 1 + (tech.econ || 0) * 0.05;
  const logMult = 1 + (tech.log || 0) * 0.05;
  const season = econGetCurrentSeason((state && state.month) || 0);
  const marketOilPrice = (econMarketState.prices && econMarketState.prices.oil) || 72;

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const b = p.buildings || {};
    const role = econClassifyProvinceRole(p);
    const supplyChain = econComputeSupplyChainBonus(p, nid);

    pop += (p.pop || 0);
    const ws = b.workshop || 0;
    const fac = b.factory || 0;
    const provEcon = (p.econ || 0) * (1 + ws * 0.22 * indMult + fac * 0.16 * indMult + ((p.infra || 1) - 1) * 0.12) * role.econMult * supplyChain;
    econ += provEcon;

    army += (p.troops || 0);
    uniCount += (b.university || 0);
    stabSum += (p.stability || 50);
    cultSum += (p.culture || 0);
    portLevels += (b.port || 0);
    workshopLevels += ws + fac;
    depotCount += (b.depot || 0);

    const refLvl = (b.oilRefinery || 0) + (b.refinery || 0);
    const pipeLvl = b.oilPipeline || 0;
    const provOilField = p.oil || 0;
    if (provOilField > 0 || p.resource === 'oil') {
      oilProd += provOilField * 2 + (p.resource === 'oil' ? 4 : 0);
    }
    if (refLvl > 0) {
      const isOilRich = p.resource === 'oil' || provOilField > 0;
      const pipeBoost = 1 + pipeLvl * 0.25;
      oilProd += refLvl * (isOilRich ? 32 : 18) * role.oilMult * pipeBoost;
      refineryIncome += refLvl * (isOilRich ? 4500 : 2800) * (marketOilPrice / 72) * pipeBoost;
    }
    if (pipeLvl > 0) {
      oilProd += pipeLvl * 6;
    }
    const terrainWheat = p.terrain === 'plains' ? 1.4 : (p.terrain === 'desert' ? 0.45 : 0.95);
    wheatProd += (140 + (b.farm || 0) * 220) * terrainWheat * agrMult * role.wheatMult * season.wheatMult;
  }

  if (state.seaZones) {
    for (let i = 0; i < state.seaZones.length; i++) {
      const sz = state.seaZones[i];
      if (sz && sz.fleets && sz.fleets[nid]) army += sz.fleets[nid];
    }
  }
  if (state.marches) {
    for (let i = 0; i < state.marches.length; i++) {
      const m = state.marches[i];
      if (m && m.owner === nid) army += (m.troops || m.amount || 0);
    }
  }
  if (state.queuedMarches) {
    for (let i = 0; i < state.queuedMarches.length; i++) {
      const m = state.queuedMarches[i];
      if (m && m.owner === nid) army += (m.troops || m.amount || 0);
    }
  }

  const rationMult = n.rations === 'double' ? 1.6 : (n.rations === 'half' ? 0.5 : 1.0);
  const depotSave = Math.max(0.65, 1 - depotCount * 0.04);
  const wheatUse = ((army * 0.012 * rationMult) + (owned.length * 18)) * depotSave;
  const wheatNet = wheatProd - wheatUse;

  const buff = getIdeologyBuffs(n.ideology);
  const adminEfficiency = Math.max(0.58, 1 - Math.max(0, owned.length - 12) * 0.015);
  const avgStab = stabSum / owned.length;

  const contBonus = (typeof getContinentBonus === 'function') ? getContinentBonus(nid) : 1.0;
  const taxIncome = econ * ((n.taxRate || 20) / 100) * 1.15 * econMult * buff.tax * adminEfficiency * contBonus;
  const tradeIndex = econMarketState.globalTradeIndex || 1.0;
  const portIncome = portLevels * 3000 * (1 + (tech.log || 0) * 0.04) * tradeIndex;
  const oilFuelMult = (n.oil || 0) > 0 ? 1.15 : 1.0;
  const factoryIncome = workshopLevels * 1800 * indMult * oilFuelMult + refineryIncome * indMult;

  let activeTradePartners = (n.trade && n.trade.size) || 0;
  if (typeof aiIsEmbargoedBy === 'function' && n.trade) {
    let penalized = 0;
    n.trade.forEach(partnerId => {
      if (aiIsEmbargoedBy(nid, partnerId)) penalized++;
    });
    activeTradePartners = Math.max(0, activeTradePartners - penalized * 0.5);
  }

  const tradeIncome = activeTradePartners * 1400 * econMult * (buff.tradeBonus || 1.0) * tradeIndex;
  const macroPre = econGetMacroRecord(nid);
  const investReturn = (n.investLevel || 0) * 450 * (macroPre.goldenAgeTurns > 0 ? 1.25 : 1.0);
  const oilExportIncome = Math.max(0, Math.min(n.oil || 0, 500) * (16 * (marketOilPrice / 72)));
  const totalIncome = taxIncome + portIncome + factoryIncome + tradeIncome + investReturn + oilExportIncome;

  const overextensionUpkeep = 1 + Math.max(0, owned.length - 10) * 0.022;
  const upkeep = ((army * 0.16) / logMult) * buff.armyCost * overextensionUpkeep;
  const buildingMaint = (portLevels * 250) + (uniCount * 300);

  const macro = econEvaluateCreditRating(nid, n, owned, totalIncome, avgStab);
  const inflation = econComputeInflationForNation(nid, n, totalIncome, taxIncome, upkeep);
  macro.gdp = Math.round(totalIncome * 12);

  const researchCost = totalIncome * ((n.researchRate || 0) / 100);
  const goodsCost = totalIncome * ((n.goodsRate || 0) / 100);
  const investCost = totalIncome * ((n.investRate || 0) / 100);
  const vassalTax = n.vassalOf ? totalIncome * 0.18 : 0;
  const debtInterest = (n.loan || 0) * (macro.loanRate || 0.04);
  const net = totalIncome - upkeep - buildingMaint - researchCost - goodsCost - investCost - vassalTax - debtInterest;
  macro.lastNet = net;

  const researchPtsGain = (12 + uniCount * 16 + ((n.researchRate || 0) * 0.7)) * buff.tech * (buff.researchSynergy || 1.0);
  const cultureGain = (5 + uniCount * 4 + cultSum * 0.5) * (1 + ((n.cultureLevel || 1) - 1) * 0.1);
  const debtPenalty = (n.gold || 0) < 0 ? Math.min(35, Math.abs(n.gold) / 300) : 0;
  const warsCount = (n.wars && n.wars.size) || 0;
  const happy = Math.max(
    5,
    Math.min(
      100,
      Math.round(
        (75 + (avgStab - 80) * 0.3) -
        ((n.taxRate || 20) - 20) * 1.2 +
        (n.goodsRate || 0) * 0.75 -
        warsCount * 5 -
        debtPenalty -
        ((n.wheat || 0) <= 0 ? 18 : 0) +
        (season.happyDelta || 0)
      )
    )
  );

  oilProd = Math.round(oilProd);
  const oilUse = Math.round((army * 0.00018 + owned.length * 0.35) * (season.oilUseMult || 1.0));
  const oilNet = oilProd - oilUse;

  return {
    pop, econ, army,
    taxIncome, portIncome, factoryIncome, tradeIncome, investReturn, investCost,
    income: totalIncome, upkeep, buildingMaint, net,
    researchPtsGain, cultureGain, happy, provCount: owned.length,
    wheatProd, wheatUse, wheatNet, oilProd, oilUse, oilNet,
    inflation, creditRating: macro.creditRating, gdp: macro.gdp
  };
}

// ============================================================================
// SECTION 8: ANNEXATION, REVOLUTIONS & FORMABLE EMPIRES
// ============================================================================
function handleNationAnnexed(victimId, victorId) {
  const vN = state.nations[victimId], attN = state.nations[victorId];
  if (vN) {
    if (vN.wars) {
      vN.wars.forEach(w => { if (state.nations[w] && state.nations[w].wars) state.nations[w].wars.delete(victimId); });
      vN.wars.clear();
    }
    if (state.seaZones) {
      state.seaZones.forEach(sz => { if (sz.fleets && sz.fleets[victimId]) delete sz.fleets[victimId]; });
    }
  }
  if (state.queuedMarches) {
    state.queuedMarches = state.queuedMarches.filter(qm => qm.owner !== victimId);
  }
  if (attN && vN) {
    const oilSpoils = Math.min(250, Math.round((vN.oil || 0) * 0.35));
    attN.oil = (attN.oil || 0) + oilSpoils;
  }
  if (victorId === state.playerId && attN) {
    const spoils = vN && vN.gold > 0 ? Math.min(8000, Math.round(vN.gold * 0.25)) : 2500;
    attN.gold += spoils;
    attN.sciencePoints += 1;
    showVictoryBanner(
      lang === 'ar' ? `🏆 تم احتلال ${getNationName(victimId)} بالكامل!` : `🏆 ${getNationName(victimId)} Annexed!`,
      lang === 'ar' ? `انتصار ساحق! غنائم +${fmtNum(spoils)} 💰 و +1 نقطة علوم 🔬` : `Total Victory! Spoils +${fmtNum(spoils)} 💰 & +1 Science 🔬`,
      attN.flag
    );
    const totalLand = state.provinces.filter(p => !p.isSea).length;
    const pOwned = state.provinces.filter(p => !p.isSea && p.owner === state.playerId).length;
    if (pOwned >= totalLand * 0.9) {
      setTimeout(() => showVictoryBanner(
        lang === 'ar' ? '👑 هيمنة عالمية!' : '👑 World Domination!',
        lang === 'ar' ? 'أصبحت الإمبراطورية الأعظم في التاريخ!' : 'Supreme Global Empire!',
        '👑'
      ), 3800);
    }
  }
}

function generateRevolutionIdentity(oldNation, prov) {
  const ideos = ['republic', 'democracy', 'communism', 'fascism', 'theocracy', 'technocracy', 'monarchy', 'mercantilism'];
  const pickIdeo = ideos[Math.floor(Math.random() * ideos.length)];
  const baseAr = (oldNation && oldNation.nameAr) ? oldNation.nameAr.replace(/^(جمهورية|إمبراطورية|مملكة|اتحاد|دولة|مجلس|جبهة|رابطة|ثوار)\s+/g, '').replace(/\s+(الحرة|الشعبية|الديمقراطية|الدستورية|المتحدة|الجديدة|الأعلى)$/g, '').trim() : prov.name;
  const baseEn = (oldNation && oldNation.nameEn) ? oldNation.nameEn.replace(/^(Republic of|Empire of|Kingdom of|Free|People's|United|New|Supreme)\s+/i, '').trim() : prov.nameEn;
  if (Math.random() < 0.28) return { nameAr: baseAr, nameEn: baseEn, ideology: pickIdeo, color: '#991b1b', flag: (oldNation && oldNation.flag) || '🚩' };
  const templates = {
    republic:     { ar: [`جمهورية ${baseAr} الحرة`, `جمهورية ${baseAr} الدستورية`], en: [`Free Republic of ${baseEn}`, `Constitutional ${baseEn}`], color: '#b91c1c' },
    democracy:    { ar: [`اتحاد ${baseAr} الديمقراطي`, `جمهورية ${baseAr} الديمقراطية`], en: [`Democratic Union of ${baseEn}`, `Democratic ${baseEn}`], color: '#1d4ed8' },
    communism:    { ar: [`جمهورية ${baseAr} الشعبية`, `جبهة ${baseAr} الاشتراكية`], en: [`People's Republic of ${baseEn}`, `Socialist ${baseEn}`], color: '#991b1b' },
    fascism:      { ar: [`إمبراطورية ${baseAr} الجديدة`, `دولة ${baseAr} القومية`], en: [`New Empire of ${baseEn}`, `National State of ${baseEn}`], color: '#3f3f46' },
    monarchy:     { ar: [`مملكة ${baseAr} المستعادة`, `تاج ${baseAr}`], en: [`Restored Kingdom of ${baseEn}`, `Crown of ${baseEn}`], color: '#7e22ce' },
    theocracy:    { ar: [`الدولة المقدسة في ${baseAr}`, `مجلس ${baseAr} الأعلى`], en: [`Sacred State of ${baseEn}`, `Supreme Council of ${baseEn}`], color: '#15803d' },
    technocracy:  { ar: [`اتحاد ${baseAr} العلمي`, `مجلس ${baseAr} التكنولوجي`], en: [`Technocratic Union of ${baseEn}`, `Scientific ${baseEn}`], color: '#0369a1' },
    mercantilism: { ar: [`رابطة ${baseAr} الحرة`, `جمهورية ${baseAr} التجارية`], en: [`Free League of ${baseEn}`, `Merchant Republic of ${baseEn}`], color: '#b45309' }
  };
  const tp = templates[pickIdeo] || templates.republic;
  const idx = Math.floor(Math.random() * tp.ar.length);
  return { nameAr: tp.ar[idx], nameEn: tp.en[idx], ideology: pickIdeo, color: tp.color, flag: '🚩' };
}

function spawnRevolution(p) {
  const oldOwner = p.owner, rebelId = 'REB_' + p.idx + '_' + state.turn;
  const rev = generateRevolutionIdentity(state.nations[oldOwner], p);
  state.nations[rebelId] = createNationEntry(rebelId, rev.nameAr, rev.nameEn, rev.flag, rev.color, rev.ideology, 1, 0.30, state.playerId);
  state.nations[rebelId].isAI = true;
  state.nations[rebelId].isRebel = true;
  state.nations[rebelId].formed = true;
  p.owner = rebelId;
  p.troops = Math.max(1500, Math.round(p.econ * 1.1));
  p.stability = 75;
  setWar(rebelId, oldOwner);
  state.dirtyMap = true;
  if (state.clashes) state.clashes.push({ x: p.centroid[0], y: p.centroid[1], life: 1.6, isCapture: true });
  if (state.floats) state.floats.push({ x: p.centroid[0], y: p.centroid[1], text: '🔥 ثورة!', color: '#ef4444', life: 1.9 });
  if (oldOwner === state.playerId) {
    if (typeof playSound === 'function') playSound('revolt');
    toast(lang === 'ar' ? `🔥 اندلعت ثورة في ${getProvName(p)}!` : `🔥 Revolution in ${getProvName(p)}!`, 'err');
  }
  if (typeof logEvent === 'function') {
    logEvent(lang === 'ar' ? `🔥 ثورة في ${getProvName(p)} ضد ${getNationName(oldOwner)}!` : `🔥 Revolution in ${getProvName(p)}!`);
  }
}

function checkFormableEmpire() {
  const n = state.nations[state.playerId];
  if (!n || n.formed) return null;
  const owned = state.provinces.filter(p => !p.isSea && p.owner === state.playerId);
  const preset = (typeof NATION_PRESETS !== 'undefined') ? NATION_PRESETS[n.originId] : null;
  if (preset && preset.form) {
    const hasReq = preset.form.req && preset.form.req.every(rc => owned.some(p => p.origCountryId === rc));
    if (hasReq || owned.length >= preset.form.min) return preset.form;
  }
  if (owned.length >= 16) {
    return { min: 16, ar: `${n.nameAr} العظمى`, en: `Great ${n.nameEn} Empire`, flag: '👑', color: '#9c7119' };
  }
  return null;
}

// ============================================================================
// SECTION 9: DYNAMIC FISCAL EVENTS, GOLDEN AGES & AUSTERITY RESPONSES
// ============================================================================
function econProcessNationGoldenAgeAndCrisis(nid, n, st, owned) {
  const macro = econGetMacroRecord(nid);
  if (!n) return;

  if (macro.goldenAgeTurns > 0) {
    macro.goldenAgeTurns--;
    n.gold += Math.round(st.income * 0.08);
    n.culturePts += 4;
  } else if (st.happy >= 86 && (n.gold || 0) > 12000 && (n.wars ? n.wars.size : 0) === 0 && Math.random() < 0.08) {
    macro.goldenAgeTurns = 4;
    if (nid === state.playerId) {
      toast(lang === 'ar' ? '✨ دخلت دولتك عصرًا ذهبيًا للازدهار (4 أدوار)!' : '✨ Your nation entered a Golden Age (4 turns)!', 'ok');
    }
  }

  if (st.net > 0) macro.fiscalStreak++;
  else macro.fiscalStreak = 0;

  econUpdateSovereignReserve(nid, st.net);

  if (n.isAI && (n.gold || 0) < -2500 && (n.taxRate || 20) < 34) {
    n.taxRate = Math.min(34, (n.taxRate || 20) + 4);
    n.goodsRate = Math.max(2, (n.goodsRate || 10) - 3);
  } else if (n.isAI && (n.gold || 0) > 16000 && st.happy < 62 && (n.taxRate || 20) > 18) {
    n.taxRate = Math.max(18, (n.taxRate || 20) - 3);
    n.goodsRate = Math.min(20, (n.goodsRate || 10) + 4);
  }
}

function econApplyProvinceGrowthAndDecay(nid, n, st, owned) {
  const tech = n.tech || { pop: 0, econ: 0 };
  const popRate = (n.wheat || 0) > 0 ? (0.012 + (tech.pop || 0) * 0.002) : 0;
  const econRate = 0.015 + (tech.econ || 0) * 0.002;
  const season = econGetCurrentSeason((state && state.month) || 0);

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const b = p.buildings || {};
    if (p.fallout && p.fallout > 0) {
      p.fallout--;
      p.troops = Math.max(0, Math.round(p.troops * 0.88));
      p.pop = Math.max(40000, Math.round(p.pop * 0.985));
    }
    if ((n.wheat || 0) > 0) {
      const farmBoost = 1 + Math.min(4, b.farm || 0) * 0.12;
      p.pop = Math.min(18000000, Math.round((p.pop || 50000) * (1 + popRate * farmBoost)));
      const provCap = Math.min(25000, Math.round((p.econ || 500) * 1.8));
      if (p.troops > 0 && p.troops < provCap) {
        const reinforce = Math.round(40 + Math.min(p.pop, 6000000) * 0.00004 * (1 + (tech.pop || 0) * 0.05));
        p.troops = Math.min(provCap, p.troops + reinforce);
      }
    }
    const infraBoost = 1 + ((p.infra || 1) - 1) * 0.08;
    p.econ = Math.min(85000, Math.round((p.econ || 100) * (1 + econRate * 0.40 * infraBoost)));

    if (p.owner === p.coreOwner && (n.gold || 0) >= 0 && (n.wheat || 0) > 0 && (p.stability || 50) < 95) {
      p.stability = Math.min(95, (p.stability || 50) + 0.8);
    }
    if (season.attritionRisk > 0 && (n.wars && n.wars.size > 0) && (p.troops || 0) > 3000 && Math.random() < season.attritionRisk) {
      p.troops = Math.max(2000, Math.round(p.troops * 0.98));
    }
    p.stability = Math.max(0, Math.min(100, p.stability || 50));

    const risk = calcProvinceRevoltRisk(p);
    if (risk >= 28 && p.stability < 68 && st.provCount > 1 && Math.random() * 100 < risk * 0.07) {
      spawnRevolution(p);
    }
  }
}

// ============================================================================
// SECTION 10: TURN RESOLUTION & SEQUENTIAL AoH2 BATTLE PLAYBACK
// ============================================================================

window.globalCostMultiplier = window.globalCostMultiplier || 1.0;

function processRelationBasedWarRisk() {
  if (typeof state === 'undefined' || !state.nations || !state.playerId) return;
  const pN = state.nations[state.playerId];
  if (!pN) return;
  // Only evaluate neighboring AI nations for fair, realistic border tension
  const borderNations = new Set();
  state.provinces.forEach(p => {
    if (!p || p.isSea || p.owner !== state.playerId || !p.neighbors) return;
    p.neighbors.forEach(ni => {
      const nb = state.provinces[ni];
      if (nb && !nb.isSea && nb.owner && nb.owner !== state.playerId && nb.owner !== 'SEA') {
        borderNations.add(nb.owner);
      }
    });
  });
  borderNations.forEach(nid => {
    const tN = state.nations[nid];
    const tk = [state.playerId, nid].sort().join('__'); if (!tN || tN.isRebel || (pN.wars && pN.wars.has(nid)) || (pN.allies && pN.allies.has(nid)) || (pN.nap && pN.nap.has(nid)) || (window.peaceTruces && state.turn < (window.peaceTruces[tk] || 0))) return;
    const rel = (pN.relations && pN.relations[nid]) || 0;
    // Negative relations -> high war risk; positive relations -> nearly 0%!
    const chance = rel <= -50 ? 0.18 : (rel < 0 ? 0.06 : (rel <= 25 ? 0.015 : 0.001));
    if (Math.random() < chance) {
      setWar(nid, state.playerId);
      if (typeof playSound === 'function') playSound('war');
      const isAr = (typeof lang === 'undefined' || lang === 'ar');
      if (typeof toast === 'function') toast(isAr ? `⚔️ بسبب سوء العلاقات (${rel}) أعلنت ${getNationName(nid)} الحرب عليك!` : `⚔️ ${getNationName(nid)} declared war due to poor relations (${rel})!`, 'err');
      if (typeof logEvent === 'function') logEvent(isAr ? `⚔️ إعلان حرب من ${getNationName(nid)} (علاقات: ${rel})` : `⚔️ War declared by ${getNationName(nid)} (rel: ${rel})`);
    }
  });
}

function applyGlobalInflationPerTurn() {
  if (typeof state === 'undefined' || !state.nations) return;
  let activeWars = 0, wealthSum = 0, natCount = 0;
  Object.values(state.nations).forEach(n => {
    if (!n) return;
    natCount++;
    if (n.wars) activeWars += n.wars.size;
    wealthSum += Math.max(0, n.gold || 0);
  });
  const avgWealth = natCount ? wealthSum / natCount : 0;
  const warPressure = Math.min(0.018, (activeWars / 2) * 0.0022);
  const wealthPressure = Math.min(0.012, avgWealth / 9000000);
  // Every round grows prices by ~0.9% to ~3.4% depending on global war & prosperity pressure (soldiers stay strictly fixed at 18!)
  const stepRate = 0.009 + warPressure + wealthPressure + Math.random() * 0.004;
  window.globalCostMultiplier = Math.min(8.5, Number(((window.globalCostMultiplier || 1.0) * (1 + stepRate)).toFixed(4)));

  if (typeof econMarketState !== 'undefined' && econMarketState.prices) {
    Object.keys(econMarketState.prices).forEach(k => {
      const cfg = ECON_COMMODITIES[k];
      if (!cfg) return;
      const oldP = econMarketState.prices[k] || cfg.basePrice;
      const extraWar = (k === 'oil' || k === 'steel' || k === 'freight') ? warPressure * 1.4 : warPressure * 0.6;
      const nextP = Math.min(cfg.maxPrice, Math.max(cfg.minPrice, Math.round(oldP * (1 + stepRate * 0.9 + extraWar))));
      econMarketState.deltas[k] = nextP - oldP;
      econMarketState.prices[k] = nextP;
    });
  }
  // Secret weapon power grows +20% every single round!
  window.secretWeaponPowerMult = Math.min(1000, Number(((window.secretWeaponPowerMult || 1.0) * 1.20).toFixed(3)));
  if (typeof state !== 'undefined' && state.nations) {
    Object.values(state.nations).forEach(n => {
      if (n && n.secretWeaponPower !== undefined) {
        n.secretWeaponPower = Math.min(100000, Math.round((n.secretWeaponPower || 100) * 1.20));
      }
    });
  }
  const infEl = document.getElementById('ultimate-inflation-badge');
  if (infEl) {
    const pct = Math.round((window.globalCostMultiplier - 1) * 100);
    const isAr = (typeof lang === 'undefined' || lang === 'ar');
    const swPct = Math.round(((window.secretWeaponPowerMult || 1.0) - 1) * 100); infEl.textContent = isAr ? `📈 تضخم: +${pct}% | 🕵️ سلاح خفي: +${swPct}% | 🪖 جندي: 18` : `📈 Inf: +${pct}% | 🕵️ Secret Wpn: +${swPct}% | 🪖 Soldier: 18`;
  }
}

function advanceTurn() {
  if (typeof state === 'undefined' || !state || state.collapsed || state.resolvingTurn) return;
  state.resolvingTurn = true;
  const phasePill = document.getElementById('turn-phase-pill');
  if (phasePill) phasePill.classList.remove('hidden');
  try {

  state.turn++;
  state.month++;
  applyGlobalInflationPerTurn();
  processRelationBasedWarRisk();
  if (state.month >= 12) {
    state.month = 0;
    state.year++;
  }

  const playerMarches = state.queuedMarches ? state.queuedMarches.splice(0) : [];
  playerMarches.forEach((m, idx) => {
    setTimeout(() => { if (typeof launchVisualMarch === 'function') launchVisualMarch(m.fromIdx, m.toIdx, m.troops, m.owner); }, idx * 130);
  });

  econTickGlobalCommodities();
  econTickStockExchange();
  econProcessWorldEconomicEvents();
  econSettleGlobalBilateralTrade();

  const aiMarches = [];
  Object.keys(state.nations).forEach(nid => {
    const n = state.nations[nid], st = calcNationStats(nid);
    if (st.provCount === 0) return;

    n.gold += st.net;
    if (n.vassalOf && state.nations[n.vassalOf]) {
      state.nations[n.vassalOf].gold += Math.round(st.income * 0.18);
    }
    n.wheat = Math.max(0, (n.wheat || 0) + st.wheatNet);
    n.oil = Math.max(0, (n.oil || 0) + (st.oilNet || 0));
    n.maxMp = 5 + Math.floor(((n.tech && n.tech.log) || 0) / 5);
    n.mp = n.maxMp;
    n.dp = Math.min(12, 5 + Math.floor(((n.tech && n.tech.econ) || 0) / 4));
    if (st.investCost > 0) n.investLevel = (n.investLevel || 0) + st.investCost * 0.0008;

    n.researchProgress = (n.researchProgress || 0) + st.researchPtsGain;
    if (n.researchProgress >= 100) {
      const gained = Math.floor(n.researchProgress / 100);
      n.researchProgress %= 100;
      n.sciencePoints = (n.sciencePoints || 0) + gained;
      if (nid === state.playerId) {
        toast(lang === 'ar' ? `🔬 حصلت على +${gained} نقطة علوم!` : `🔬 +${gained} Science Point!`, 'ok');
      }
    }

    n.culturePts = (n.culturePts || 0) + st.cultureGain;
    if (n.culturePts >= 100 * (n.cultureLevel || 1)) {
      n.culturePts = 0;
      n.cultureLevel = (n.cultureLevel || 1) + 1;
      if (nid === state.playerId) {
        toast(lang === 'ar' ? `🏛️ ارتفع التطور الحضاري للمستوى ${n.cultureLevel}!` : `🏛️ Civilization Level ${n.cultureLevel}!`, 'ok');
      }
    }

    const owned = state.provinces.filter(p => p && !p.isSea && p.owner === nid);

    if (n.gold < -3000) {
      for (let i = 0; i < owned.length; i++) {
        owned[i].stability = Math.max(10, owned[i].stability - 4);
        owned[i].troops = Math.max(0, Math.round(owned[i].troops * 0.92));
      }
    }
    if (n.wheat <= 0) {
      for (let i = 0; i < owned.length; i++) {
        owned[i].pop = Math.max(50000, Math.round(owned[i].pop * 0.992));
        owned[i].stability = Math.max(15, owned[i].stability - 3);
      }
    }

    econProcessNationGoldenAgeAndCrisis(nid, n, st, owned);
    econApplyProvinceGrowthAndDecay(nid, n, st, owned);
    econApplyRegionalEqualization(nid, n, owned);
    econProcessInternalMigration(nid, n, owned);

    if (n.isAI && typeof collectAIMoves === 'function') {
      collectAIMoves(nid, st, aiMarches);
    }
  });

  econRecordTurnSnapshot(state.turn);
  econUpdateTurnExecutionMetrics();
  generateAIDiplomaticOffers();
  if (typeof processRandomEventsAndDisasters === 'function') {
    processRandomEventsAndDisasters();
  }

  const playerDelay = playerMarches.length * 130 + 320;
  const playerTargetAttacks = aiMarches.filter(x => x.involvesPlayer);
  const otherMoves = aiMarches.filter(x => !x.involvesPlayer);
  if (state.clashes && state.clashes.length > 25) state.clashes.splice(0, state.clashes.length - 25);
  if (state.sparks && state.sparks.length > 25) state.sparks.splice(0, state.sparks.length - 25);
  if (state.floats && state.floats.length > 25) state.floats.splice(0, state.floats.length - 25);
  if (state.hazards && state.hazards.length > 15) state.hazards.splice(0, state.hazards.length - 15);

  otherMoves.forEach((m, idx) => {
    setTimeout(() => { if (typeof launchVisualMarch === 'function') launchVisualMarch(m.fromIdx, m.toIdx, m.troops || m.amount, m.owner, !!m.alreadyDeducted); }, playerDelay + Math.min(idx, 20) * 30);
  });
  playerTargetAttacks.forEach((m, idx) => {
    setTimeout(() => {
      const attN = state.nations[m.owner], toP = state.provinces[m.toIdx];
      if (typeof toast === 'function') toast(`⚠️ ${attN ? attN.flag : '⚔️'} ${getNationName(m.owner)} ${lang === 'ar' ? 'يهاجم' : 'attacks'} ${getProvName(toP)}!`, 'err');
      if (typeof launchVisualMarch === 'function') launchVisualMarch(m.fromIdx, m.toIdx, m.troops || m.amount, m.owner, !!m.alreadyDeducted);
    }, playerDelay + 220 + idx * 360);
  });

  const totalWait = Math.min(2800, playerDelay + 480 + playerTargetAttacks.length * 360);
  setTimeout(() => {
    state.resolvingTurn = false;
    if (phasePill) phasePill.classList.add('hidden');
    const pN = state.nations[state.playerId], pSt = calcNationStats(state.playerId);
    if (pSt.provCount === 0 || (pN && pN.gold < -10000 && pSt.happy <= 15)) {
      state.collapsed = true;
      state.speed = 0;
      if (typeof updateSpeedButtons === 'function') updateSpeedButtons();
      if (typeof showModal === 'function') {
        showModal(lang === 'ar' ? '💥 انهارت الدولة اقتصادياً وسياسياً!' : '💥 National Collapse!', `
          <div class="text-center space-y-3 py-2">
            <div class="text-4xl">🏚️</div>
            <p class="text-slate-300 text-sm">${lang === 'ar' ? 'تراكمت الديون وعمّت الثورات في المقاطعات.' : 'Debt and revolutions led to collapse.'}</p>
            <button id="btn-collapse-restart" class="bg-amber-500 text-slate-950 font-extrabold px-6 py-2.5 rounded-xl">${lang === 'ar' ? 'حملة جديدة 🔄' : 'New Campaign 🔄'}</button>
          </div>
        `);
        const restartBtn = document.getElementById('btn-collapse-restart');
        if (restartBtn) {
          restartBtn.addEventListener('click', () => { closeModal(); openStartScreen(); });
        }
      }
    }
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof saveGameState === 'function') saveGameState(true);
    if (state.selectedProvIdx !== null && typeof openProvincePanel === 'function') openProvincePanel(state.selectedProvIdx);
  }, totalWait);

  const nextBtn = document.getElementById('btn-next-turn');
  if (nextBtn) nextBtn.classList.remove('pulse-turn');
  if (typeof updateHUD === 'function') updateHUD();
  } catch (err) {
    console.error('advanceTurn error:', err);
    state.resolvingTurn = false;
    if (phasePill) phasePill.classList.add('hidden');
  }
}

// ============================================================================
// SECTION 11: INTELLIGENT DIPLOMATIC OFFERS GENERATOR
// ============================================================================
function generateAIDiplomaticOffers() {
  const pN = state.nations[state.playerId];
  if (!pN || !state.pendingOffers || state.pendingOffers.length >= 3) return;

  if (pN.wars) {
    pN.wars.forEach(wid => {
      const wN = state.nations[wid];
      if (!wN || wN.isRebel || state.pendingOffers.some(o => o.from === wid)) return;
      const ws = (pN.warScore && pN.warScore[wid]) || 0;
      if (ws >= 18 && Math.random() < 0.42) {
        const offerGold = Math.min(Math.max(1500, Math.round((wN.gold || 0) * 0.25)), 6500);
        state.pendingOffers.push({ id: Math.random().toString(36).slice(2), type: 'peace', from: wid, gold: offerGold });
      }
    });
  }

  if (Math.random() < 0.14 && pN.relations) {
    const friend = Object.keys(pN.relations).find(
      nid => (pN.relations[nid] || 0) >= 25 &&
        (!pN.allies || !pN.allies.has(nid)) &&
        (!pN.wars || !pN.wars.has(nid)) &&
        state.nations[nid] && !state.nations[nid].isRebel
    );
    if (friend && !state.pendingOffers.some(o => o.from === friend)) {
      state.pendingOffers.push({ id: Math.random().toString(36).slice(2), type: 'alliance', from: friend, gold: 0 });
    }
  }

  if (Math.random() < 0.10 && state.pendingOffers.length < 3) {
    const playerBorderProvs = state.provinces.filter(p => p && !p.isSea && p.owner === state.playerId && pN.capitalIdx !== p.idx);
    for (let i = 0; i < playerBorderProvs.length; i++) {
      const p = playerBorderProvs[i];
      const adjBuyer = (p.neighbors || [])
        .map(ni => state.provinces[ni])
        .find(np => np && !np.isSea && np.owner !== state.playerId && (!pN.wars || !pN.wars.has(np.owner)) && state.nations[np.owner] && !state.nations[np.owner].isRebel && (state.nations[np.owner].gold || 0) > 6000);
      if (adjBuyer && !state.pendingOffers.some(o => o.from === adjBuyer.owner)) {
        const offerPrice = Math.round((p.econ || 300) * 4.5 + 3200 + (p.resource === 'oil' ? 2500 : 0));
        if (state.nations[adjBuyer.owner].gold >= offerPrice) {
          state.pendingOffers.push({ id: Math.random().toString(36).slice(2), type: 'buy_land', from: adjBuyer.owner, pIdx: p.idx, gold: offerPrice });
          break;
        }
      }
    }
  }
}


// ============================================================================
// SECTION 21-50: ADVANCED ECONOMIC ENGINES
// ============================================================================


const econSovereignReserves = {};

function econUpdateSovereignReserve(nid, netIncome) {
  if (!econSovereignReserves[nid]) {
    econSovereignReserves[nid] = { balance: 0, peak: 0, withdrawals: 0 };
  }
  const rec = econSovereignReserves[nid];
  if (netIncome > 1500) {
    const deposit = Math.round(netIncome * 0.12);
    rec.balance += deposit;
    if (rec.balance > rec.peak) rec.peak = rec.balance;
  } else if (netIncome < -1000 && rec.balance > 0) {
    const draw = Math.min(rec.balance, Math.abs(Math.round(netIncome * 0.25)));
    rec.balance -= draw;
    rec.withdrawals += draw;
  }
  return rec;
}

const econTurnAuditLedger = [];

function econRecordTurnSnapshot(turnNum) {
  const market = getGlobalMarketSnapshot();
  econTurnAuditLedger.push({
    turn: turnNum,
    oilPrice: market.prices.oil,
    wheatPrice: market.prices.wheat,
    steelPrice: market.prices.steel,
    globalWars: market.globalWarCount,
    tradeIndex: market.globalTradeIndex
  });
  if (econTurnAuditLedger.length > 40) econTurnAuditLedger.shift();
}


const econActiveWorldEvent = { id: null, turnsRemaining: 0, oilMod: 1.0, wheatMod: 1.0, tradeMod: 1.0 };

const ECON_WORLD_EVENT_POOL = [
  { id: 'OIL_BOOM', oilMod: 1.25, wheatMod: 1.0, tradeMod: 1.04, duration: 3 },
  { id: 'BUMPER_HARVEST', oilMod: 1.0, wheatMod: 0.82, tradeMod: 1.08, duration: 3 },
  { id: 'SHIPPING_CRUNCH', oilMod: 1.12, wheatMod: 1.08, tradeMod: 0.86, duration: 2 },
  { id: 'INDUSTRIAL_SURGE', oilMod: 1.15, wheatMod: 1.0, tradeMod: 1.14, duration: 3 }
];

function econProcessWorldEconomicEvents() {
  if (econActiveWorldEvent.turnsRemaining > 0) {
    econActiveWorldEvent.turnsRemaining--;
    if (econActiveWorldEvent.turnsRemaining === 0) {
      econActiveWorldEvent.id = null;
      econActiveWorldEvent.oilMod = 1.0;
      econActiveWorldEvent.wheatMod = 1.0;
      econActiveWorldEvent.tradeMod = 1.0;
    }
    return econActiveWorldEvent;
  }
  if (Math.random() < 0.12) {
    const ev = ECON_WORLD_EVENT_POOL[Math.floor(Math.random() * ECON_WORLD_EVENT_POOL.length)];
    econActiveWorldEvent.id = ev.id;
    econActiveWorldEvent.turnsRemaining = ev.duration;
    econActiveWorldEvent.oilMod = ev.oilMod;
    econActiveWorldEvent.wheatMod = ev.wheatMod;
    econActiveWorldEvent.tradeMod = ev.tradeMod;
    econMarketState.prices.oil = Math.round(econMarketState.prices.oil * ev.oilMod);
    econMarketState.prices.wheat = Math.round(econMarketState.prices.wheat * ev.wheatMod);
    econMarketState.globalTradeIndex = Number((econMarketState.globalTradeIndex * ev.tradeMod).toFixed(2));
  }
  return econActiveWorldEvent;
}

function econApplyRegionalEqualization(nid, n, owned) {
  if (!n || owned.length < 3 || (n.gold || 0) < 4000) return;
  let maxEcon = 0, minProv = null;
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if ((p.econ || 0) > maxEcon) maxEcon = p.econ || 0;
    if (!minProv || (p.econ || 0) < (minProv.econ || 0)) minProv = p;
  }
  if (minProv && maxEcon > (minProv.econ || 100) * 3.2 && (minProv.stability || 50) > 45) {
    minProv.econ = Math.round((minProv.econ || 100) + 15);
  }
}


const econBilateralTradeLedger = {};

function econSettleGlobalBilateralTrade() {
  if (!state || !state.nations) return;
  const ids = Object.keys(state.nations);
  const oilPrice = econMarketState.prices.oil || 72;
  for (let i = 0; i < ids.length; i++) {
    const nid = ids[i];
    const n = state.nations[nid];
    if (!n || !n.trade || n.trade.size === 0) continue;
    n.trade.forEach(pid => {
      const pn = state.nations[pid];
      if (!pn || (n.wars && n.wars.has(pid))) return;
      if (typeof aiIsEmbargoedBy === 'function' && (aiIsEmbargoedBy(nid, pid) || aiIsEmbargoedBy(pid, nid))) return;
      if ((n.oil || 0) > 120 && (pn.oil || 0) < 35 && (pn.gold || 0) > 2500) {
        const qty = Math.min(12, Math.floor((n.oil - 100) * 0.2));
        const payment = Math.round(qty * oilPrice * 0.85);
        if (qty > 0 && pn.gold >= payment) {
          n.oil -= qty;
          pn.oil = (pn.oil || 0) + qty;
          pn.gold -= payment;
          n.gold = (n.gold || 0) + payment;
          econBilateralTradeLedger[nid] = (econBilateralTradeLedger[nid] || 0) + payment;
        }
      }
    });
  }
}

function econProcessInternalMigration(nid, n, owned) {
  if (!n || owned.length < 2 || (n.wheat || 0) <= 0) return 0;
  let source = null, dest = null, minStab = 101, maxScore = -1;
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const stVal = p.stability || 50;
    if (stVal < minStab && (p.pop || 0) > 80000) {
      minStab = stVal;
      source = p;
    }
    const appeal = stVal + ((p.infra || 1) * 15) + (((p.buildings && p.buildings.factory) || 0) * 12);
    if (appeal > maxScore) {
      maxScore = appeal;
      dest = p;
    }
  }
  if (source && dest && source.idx !== dest.idx && minStab < 55) {
    const migrants = Math.min(12000, Math.floor((source.pop || 0) * 0.015));
    if (migrants > 500) {
      source.pop -= migrants;
      dest.pop = (dest.pop || 0) + migrants;
      return migrants;
    }
  }
  return 0;
}

const econTurnMetrics = { totalTurnsResolved: 0, lastTurnActiveNations: 0, lastTurnGlobalGDP: 0 };

function econUpdateTurnExecutionMetrics() {
  econTurnMetrics.totalTurnsResolved++;
  let nationsCount = 0, globalGdp = 0;
  if (state && state.nations) {
    Object.keys(state.nations).forEach(nid => {
      const macro = econNationMacro[nid];
      if (macro && macro.gdp > 0) {
        nationsCount++;
        globalGdp += macro.gdp;
      }
    });
  }
  econTurnMetrics.lastTurnActiveNations = nationsCount;
  econTurnMetrics.lastTurnGlobalGDP = globalGdp;
  return econTurnMetrics;
}