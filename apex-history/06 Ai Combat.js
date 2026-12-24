'use strict';

// ============================================================================
// 06-ai-combat.js — Grand Strategy AI Engine, Construction, Diplomacy & Combat
// ============================================================================

const AI_CONFIG = {
  maxMovesPerNationPerTurn: 6,
  maxBuildsPerNationPerTurn: 3,
  maxRecruitsPerNationPerTurn: 2,
  minReserveGold: 1800,
  warDeclarationBaseChance: 0.007,
  peaceEvaluationChance: 0.04,
  allianceFormationChance: 0.012,
  techSpendChance: 0.85,
  navalInvasionMinTroops: 1400,
  reinforceThresholdTroops: 1400,
  attackMinTroops: 650,
  attackConfidenceRatio: 0.92,
  maxWarScoreForPeace: 45,
  enableAiNavalOps: true,
  enableAiDiplomacy: true,
  enableAiFortification: true,
  enableAiIndustrialization: true,
  enableAiOilDevelopment: true
};

const AI_PERSONALITIES = {
  expansionist: {
    id: 'expansionist',
    aggression: 1.45,
    buildWeight: 0.85,
    fortWeight: 0.75,
    econWeight: 0.95,
    navalWeight: 1.1,
    recruitWeight: 1.35,
    attackRatio: 0.86
  },
  industrialist: {
    id: 'industrialist',
    aggression: 0.7,
    buildWeight: 1.45,
    fortWeight: 1.05,
    econWeight: 1.5,
    navalWeight: 0.9,
    recruitWeight: 0.9,
    attackRatio: 1.05
  },
  defender: {
    id: 'defender',
    aggression: 0.65,
    buildWeight: 1.15,
    fortWeight: 1.65,
    econWeight: 1.1,
    navalWeight: 0.85,
    recruitWeight: 1.15,
    attackRatio: 1.12
  },
  maritime: {
    id: 'maritime',
    aggression: 1.0,
    buildWeight: 1.1,
    fortWeight: 0.95,
    econWeight: 1.2,
    navalWeight: 1.65,
    recruitWeight: 1.0,
    attackRatio: 0.95
  },
  opportunist: {
    id: 'opportunist',
    aggression: 1.25,
    buildWeight: 1.0,
    fortWeight: 0.9,
    econWeight: 1.05,
    navalWeight: 1.05,
    recruitWeight: 1.2,
    attackRatio: 0.88
  }
};

const AI_BUILDING_COSTS = {
  farm: 6000,
  factory: 11500,
  fort: 9500,
  port: 11000,
  oilRefinery: 15000,
  watchtower: 5200,
  university: 13000,
  infraUpgrade: 7200
};

const aiRuntimeMemory = {
  personalities: {},
  lastWarTurn: {},
  threatScores: {},
  targetFocus: {},
  buildCooldowns: {},
  combatStats: {
    totalLandBattles: 0,
    totalNavalBattles: 0,
    totalCaptures: 0,
    totalPlayerVictories: 0,
    totalAiMovesQueued: 0
  }
};

// ==================== SAFE UTILITY & PERSONALITY HELPERS ====================
function aiClamp(val, min, max) {
  if (!Number.isFinite(val)) return min;
  return val < min ? min : (val > max ? max : val);
}

function aiRandChoice(arr) {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function aiHashString(str) {
  const s = String(str || '0');
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getAiPersonality(nid, ownedProvs) {
  if (aiRuntimeMemory.personalities[nid]) {
    return aiRuntimeMemory.personalities[nid];
  }
  const n = state.nations[nid];
  let key = 'opportunist';
  if (n && n.ideology === 'fascism') key = 'expansionist';
  else if (n && n.ideology === 'democracy') key = 'industrialist';
  else if (n && n.ideology === 'monarchy') key = 'defender';
  else {
    const coastalCount = ownedProvs ? ownedProvs.filter(p => p.coastal).length : 0;
    if (ownedProvs && ownedProvs.length > 0 && coastalCount / ownedProvs.length >= 0.65) {
      key = 'maritime';
    } else {
      const keys = Object.keys(AI_PERSONALITIES);
      key = keys[aiHashString(nid) % keys.length];
    }
  }
  aiRuntimeMemory.personalities[nid] = AI_PERSONALITIES[key] || AI_PERSONALITIES.opportunist;
  return aiRuntimeMemory.personalities[nid];
}

function aiSafeSpendGold(n, amount) {
  if (!n || !Number.isFinite(amount) || amount <= 0) return false;
  if ((n.gold || 0) - amount < 0) return false;
  n.gold -= amount;
  return true;
}

function aiGetProvinceNeighbors(p) {
  if (!p || !Array.isArray(p.neighbors)) return [];
  const res = [];
  for (let i = 0; i < p.neighbors.length; i++) {
    const np = state.provinces[p.neighbors[i]];
    if (np) res.push(np);
  }
  return res;
}

function aiIsBorderProvince(p, nid) {
  if (!p || p.isSea || !Array.isArray(p.neighbors)) return false;
  for (let i = 0; i < p.neighbors.length; i++) {
    const np = state.provinces[p.neighbors[i]];
    if (np && !np.isSea && np.owner !== nid) return true;
  }
  return false;
}

function aiIsWarFrontProvince(p, n) {
  if (!p || p.isSea || !n || !n.wars || n.wars.size === 0) return false;
  for (let i = 0; i < p.neighbors.length; i++) {
    const np = state.provinces[p.neighbors[i]];
    if (np && !np.isSea && n.wars.has(np.owner)) return true;
  }
  return false;
}

function aiComputeLocalEnemyThreat(p, n) {
  if (!p || !n || !n.wars || n.wars.size === 0) return 0;
  let threat = 0;
  for (let i = 0; i < p.neighbors.length; i++) {
    const np = state.provinces[p.neighbors[i]];
    if (np && !np.isSea && n.wars.has(np.owner)) {
      threat += np.troops || 0;
    }
  }
  return threat;
}


// ==================== AI TECHNOLOGY & RESEARCH PLANNER ====================
function aiPlanTechnologyResearch(nid, n, personality, st) {
  if (!n || !(n.sciencePoints > 0)) return;
  if (Math.random() > AI_CONFIG.techSpendChance) return;

  const tech = n.tech || {};
  const weights = [
    { key: 'mil', w: (n.wars.size > 0 ? 4.0 : 1.5) * personality.aggression },
    { key: 'econ', w: 2.2 * personality.econWeight },
    { key: 'ind', w: 1.9 * personality.buildWeight },
    { key: 'agr', w: (st && st.wheatNet < 0) ? 4.5 : 1.2 },
    { key: 'pop', w: 1.3 },
    { key: 'log', w: (n.wars.size > 0 ? 2.4 : 1.1) * personality.aggression }
  ];

  const eligible = weights.filter(item => (tech[item.key] || 0) < 15);
  if (eligible.length === 0) return;

  let totalW = 0;
  for (let i = 0; i < eligible.length; i++) totalW += eligible[i].w;
  let roll = Math.random() * totalW;
  let chosen = eligible[0].key;
  for (let i = 0; i < eligible.length; i++) {
    roll -= eligible[i].w;
    if (roll <= 0) {
      chosen = eligible[i].key;
      break;
    }
  }

  n.tech[chosen] = (n.tech[chosen] || 0) + 1;
  n.sciencePoints = Math.max(0, n.sciencePoints - 1);
}

// ==================== AI CONSTRUCTION, INFRASTRUCTURE & ECONOMY ====================
function aiPickBestProvinceForBuilding(owned, predicate, scoreFn) {
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if (!p || p.isSea) continue;
    if (predicate && !predicate(p)) continue;
    const sc = scoreFn ? scoreFn(p) : (p.econ || 0);
    if (sc > bestScore) {
      bestScore = sc;
      best = p;
    }
  }
  return best;
}

function aiTryBuildOilRefinery(nid, n, owned) {
  if (!AI_CONFIG.enableAiOilDevelopment) return false;
  if ((n.gold || 0) < AI_BUILDING_COSTS.oilRefinery + AI_CONFIG.minReserveGold) return false;
  if (typeof getNationTechLevel === 'function' && getNationTechLevel(n) < 0.42) return false;
  if (!n.tech || (n.tech.ind || 0) < 2) return false;

  const oilP = aiPickBestProvinceForBuilding(
    owned,
    p => (p.resource === 'oil' || p.oil > 0) && ((p.buildings && p.buildings.oilRefinery) || 0) < 2,
    p => (p.econ || 0) + (p.oil || 1) * 500
  );
  if (!oilP) return false;
  if (!aiSafeSpendGold(n, AI_BUILDING_COSTS.oilRefinery)) return false;

  if (!oilP.buildings) oilP.buildings = {};
  oilP.buildings.oilRefinery = (oilP.buildings.oilRefinery || 0) + 1;
  oilP.econ = (oilP.econ || 0) + 160;
  return true;
}

function aiTryBuildFarm(nid, n, owned, st) {
  if ((n.gold || 0) < AI_BUILDING_COSTS.farm + 1000) return false;
  const needWheat = st && st.wheatNet < 0;
  const maxFarmCap = needWheat ? 3 : 2;

  const farmP = aiPickBestProvinceForBuilding(
    owned,
    p => ((p.buildings && p.buildings.farm) || 0) < maxFarmCap,
    p => (p.terrain === 'plains' ? 400 : 100) + (p.pop || 0) * 0.0001 - ((p.buildings && p.buildings.farm) || 0) * 250
  );
  if (!farmP) return false;
  if (!aiSafeSpendGold(n, AI_BUILDING_COSTS.farm)) return false;

  if (!farmP.buildings) farmP.buildings = {};
  farmP.buildings.farm = (farmP.buildings.farm || 0) + 1;
  return true;
}

function aiTryBuildFortress(nid, n, owned) {
  if (!AI_CONFIG.enableAiFortification) return false;
  if ((n.gold || 0) < AI_BUILDING_COSTS.fort + 1200) return false;

  const frontP = aiPickBestProvinceForBuilding(
    owned,
    p => ((p.buildings && p.buildings.fort) || 0) < 2 && (aiIsWarFrontProvince(p, n) || (n.capitalIdx === p.idx && n.wars.size > 0)),
    p => aiComputeLocalEnemyThreat(p, n) + (n.capitalIdx === p.idx ? 1200 : 0) - ((p.buildings && p.buildings.fort) || 0) * 800
  );
  if (!frontP) return false;
  if (!aiSafeSpendGold(n, AI_BUILDING_COSTS.fort)) return false;

  if (!frontP.buildings) frontP.buildings = {};
  frontP.buildings.fort = (frontP.buildings.fort || 0) + 1;
  return true;
}

function aiTryBuildPort(nid, n, owned, personality) {
  if ((n.gold || 0) < AI_BUILDING_COSTS.port + 1500) return false;
  if (typeof getNationTechLevel === 'function' && getNationTechLevel(n) < 0.42) return false;
  if (Math.random() > 0.45 * personality.navalWeight) return false;

  const coastalP = aiPickBestProvinceForBuilding(
    owned,
    p => p.coastal && ((p.buildings && p.buildings.port) || 0) === 0,
    p => (p.econ || 0) + (p.pop || 0) * 0.00005
  );
  if (!coastalP) return false;
  if (!aiSafeSpendGold(n, AI_BUILDING_COSTS.port)) return false;

  if (!coastalP.buildings) coastalP.buildings = {};
  coastalP.buildings.port = 1;
  return true;
}

function aiTryBuildFactory(nid, n, owned, personality) {
  if (!AI_CONFIG.enableAiIndustrialization) return false;
  if ((n.gold || 0) < AI_BUILDING_COSTS.factory + AI_CONFIG.minReserveGold) return false;
  if (Math.random() > 0.35 * personality.econWeight) return false;

  const facP = aiPickBestProvinceForBuilding(
    owned,
    p => ((p.buildings && p.buildings.factory) || 0) < 2 && !aiIsWarFrontProvince(p, n),
    p => (p.econ || 0) + (n.capitalIdx === p.idx ? 400 : 0) - ((p.buildings && p.buildings.factory) || 0) * 600
  );
  if (!facP) return false;
  if (!aiSafeSpendGold(n, AI_BUILDING_COSTS.factory)) return false;

  if (!facP.buildings) facP.buildings = {};
  facP.buildings.factory = (facP.buildings.factory || 0) + 1;
  facP.econ = (facP.econ || 0) + 260;
  return true;
}

function aiTryUpgradeInfrastructure(nid, n, owned, personality) {
  if ((n.gold || 0) < AI_BUILDING_COSTS.infraUpgrade + 2500) return false;
  if (Math.random() > 0.28 * personality.buildWeight) return false;

  const infraP = aiPickBestProvinceForBuilding(
    owned,
    p => (p.infra || 1) < 4,
    p => (p.econ || 0) + (n.capitalIdx === p.idx ? 500 : 0) - (p.infra || 1) * 300
  );
  if (!infraP) return false;
  if (!aiSafeSpendGold(n, AI_BUILDING_COSTS.infraUpgrade)) return false;

  infraP.infra = (infraP.infra || 1) + 1;
  infraP.econ = (infraP.econ || 0) + 120;
  return true;
}

function aiTryBuildWatchtowerOrUniversity(nid, n, owned, personality) {
  if ((n.gold || 0) < AI_BUILDING_COSTS.watchtower + 2000) return false;

  if (n.wars.size > 0 && Math.random() < 0.35 * personality.fortWeight) {
    const wtP = aiPickBestProvinceForBuilding(
      owned,
      p => aiIsBorderProvince(p, nid) && ((p.buildings && p.buildings.watchtower) || 0) === 0,
      p => aiComputeLocalEnemyThreat(p, n) + 100
    );
    if (wtP && aiSafeSpendGold(n, AI_BUILDING_COSTS.watchtower)) {
      if (!wtP.buildings) wtP.buildings = {};
      wtP.buildings.watchtower = 1;
      return true;
    }
  }

  if ((n.gold || 0) >= AI_BUILDING_COSTS.university + 3000 && Math.random() < 0.18 * personality.econWeight) {
    const uniP = aiPickBestProvinceForBuilding(
      owned,
      p => ((p.buildings && p.buildings.university) || 0) === 0 && !aiIsWarFrontProvince(p, n),
      p => (p.econ || 0) + (n.capitalIdx === p.idx ? 800 : 0)
    );
    if (uniP && aiSafeSpendGold(n, AI_BUILDING_COSTS.university)) {
      if (!uniP.buildings) uniP.buildings = {};
      uniP.buildings.university = 1;
      n.sciencePoints = (n.sciencePoints || 0) + 1;
      return true;
    }
  }
  return false;
}

function aiTryStabilizeUnrestProvinces(nid, n, owned) {
  if ((n.gold || 0) < 3500) return false;
  const troubled = owned.find(p => (p.unrest || 0) >= 24 || (p.stability !== undefined && p.stability < 45));
  if (!troubled) return false;
  if (!aiSafeSpendGold(n, 2200)) return false;
  troubled.unrest = Math.max(0, (troubled.unrest || 0) - 18);
  if (troubled.stability !== undefined) troubled.stability = Math.min(100, troubled.stability + 15);
  return true;
}

function aiPlanConstructionAndEconomy(nid, n, owned, st, personality) {
  if ((n.gold || 0) < 3500) return;
  if (Math.random() > 0.42 * personality.buildWeight) return;

  let built = 0;
  const maxBuilds = AI_CONFIG.maxBuildsPerNationPerTurn;

  if (st && st.wheatNet < 0 && built < maxBuilds) {
    if (aiTryBuildFarm(nid, n, owned, st)) built++;
  }
  if (built < maxBuilds && aiTryStabilizeUnrestProvinces(nid, n, owned)) built++;
  if (built < maxBuilds && aiTryBuildOilRefinery(nid, n, owned)) built++;
  if (built < maxBuilds && n.wars.size > 0 && aiTryBuildFortress(nid, n, owned)) built++;
  if (built < maxBuilds && aiTryBuildFactory(nid, n, owned, personality)) built++;
  if (built < maxBuilds && aiTryBuildPort(nid, n, owned, personality)) built++;
  if (built < maxBuilds && aiTryUpgradeInfrastructure(nid, n, owned, personality)) built++;
  if (built < maxBuilds && aiTryBuildWatchtowerOrUniversity(nid, n, owned, personality)) built++;
  if (built < maxBuilds && aiTryBuildFarm(nid, n, owned, st)) built++;
}

// ==================== AI RECRUITMENT & MANPOWER MANAGEMENT ====================
function aiPlanRecruitment(nid, n, owned, personality) {
  if ((n.gold || 0) < 4000) return;
  const recruitChance = aiClamp(0.55 * personality.recruitWeight + (n.wars.size > 0 ? 0.2 : 0), 0.25, 0.88);
  if (Math.random() > recruitChance) return;

  const borderProvs = [];
  const frontProvs = [];
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if (aiIsWarFrontProvince(p, n)) frontProvs.push(p);
    else if (aiIsBorderProvince(p, nid)) borderProvs.push(p);
  }

  const pool = frontProvs.length > 0 ? frontProvs : (borderProvs.length > 0 ? borderProvs : owned);
  if (pool.length === 0) return;

  const passes = (n.wars.size > 0 && (n.gold || 0) > 12000) ? AI_CONFIG.maxRecruitsPerNationPerTurn : 1;
  for (let r = 0; r < passes; r++) {
    if ((n.gold || 0) < 2500) break;
    const target = frontProvs.length > 0
      ? pool.slice().sort((a, b) => (a.troops || 0) - (b.troops || 0))[0]
      : aiRandChoice(pool);
    if (!target) break;

    const maxPopRec = Math.max(0, Math.floor((target.pop || 0) * 0.04));
    const maxGoldRec = Math.floor(((n.gold || 0) * 0.25) / 4);
    const amt = Math.min(2600, maxPopRec, maxGoldRec);
    if (amt >= 200 && aiSafeSpendGold(n, amt * 4)) {
      target.pop = Math.max(1000, (target.pop || 0) - amt);
      target.troops = (target.troops || 0) + amt;
    }
  }
}

// ==================== AI TACTICAL SCORING & MILITARY OPERATIONS ====================
function aiScoreAttackTarget(attackerProv, targetProv, n, personality) {
  if (!targetProv || targetProv.isSea) return Infinity;
  const defN = state.nations[targetProv.owner];
  const fortFactor = 1 + ((targetProv.buildings && targetProv.buildings.fort) || 0) * 0.25;
  const terrainFactor = targetProv.terrain === 'mountain'
    ? 1.32
    : (targetProv.terrain === 'forest' ? 1.14 : (targetProv.terrain === 'desert' ? 1.08 : 1.0));

  let effectiveTroops = (targetProv.troops || 0) * fortFactor * terrainFactor;
  if (typeof isProvinceEncircled === 'function' && isProvinceEncircled(targetProv)) {
    effectiveTroops *= 0.82;
  }

  let bonus = 0;
  if (targetProv.resource === 'oil' || targetProv.oil > 0) bonus += 380;
  if (defN && defN.capitalIdx === targetProv.idx) bonus += 550;
  if ((targetProv.econ || 0) >= 3500) bonus += 180;
  if (targetProv.coastal) bonus += 90 * personality.navalWeight;

  return effectiveTroops - bonus;
}

function aiPlanLandOffensivesAndDefense(nid, n, owned, personality, aiMarches, movesObj) {
  const maxMoves = AI_CONFIG.maxMovesPerNationPerTurn;

  // Sort owned provinces so frontline provinces with highest troops act first
  const activeProvs = owned.slice().sort((a, b) => (b.troops || 0) - (a.troops || 0));

  for (let i = 0; i < activeProvs.length && movesObj.count < maxMoves; i++) {
    const p = activeProvs[i];
    if (!p || (p.troops || 0) < AI_CONFIG.attackMinTroops) continue;

    const neighbors = aiGetProvinceNeighbors(p);
    const enemyNeighbors = [];
    for (let j = 0; j < neighbors.length; j++) {
      const np = neighbors[j];
      if (!np.isSea && n.wars.has(np.owner)) enemyNeighbors.push(np);
    }

    if (enemyNeighbors.length > 0) {
      enemyNeighbors.sort((a, b) => aiScoreAttackTarget(p, a, n, personality) - aiScoreAttackTarget(p, b, n, personality));
      const bestTarget = enemyNeighbors[0];
      const reqRatio = personality.attackRatio || AI_CONFIG.attackConfidenceRatio;
      const targetDefenseEst = (bestTarget.troops || 0) * (1 + ((bestTarget.buildings && bestTarget.buildings.fort) || 0) * 0.2);

      if ((p.troops || 0) > targetDefenseEst * reqRatio) {
        const sendFrac = (p.troops || 0) > targetDefenseEst * 1.6 ? 0.72 : 0.66;
        const sendAmt = Math.floor(p.troops * sendFrac);
        if (sendAmt >= 200) {
          movesObj.count++;
          aiRuntimeMemory.combatStats.totalAiMovesQueued++;
          aiMarches.push({
            fromIdx: p.idx,
            toIdx: bestTarget.idx,
            troops: sendAmt,
            owner: nid,
            involvesPlayer: bestTarget.owner === state.playerId
          });
          continue;
        }
      }

      // Threatened border: pull reinforcements from a safe interior neighbor
      if (movesObj.count < maxMoves) {
        const helper = neighbors.find(np =>
          !np.isSea &&
          np.owner === nid &&
          (np.troops || 0) > AI_CONFIG.reinforceThresholdTroops &&
          !aiIsWarFrontProvince(np, n)
        );
        if (helper) {
          movesObj.count++;
          aiRuntimeMemory.combatStats.totalAiMovesQueued++;
          aiMarches.push({
            fromIdx: helper.idx,
            toIdx: p.idx,
            troops: Math.floor(helper.troops * 0.65),
            owner: nid,
            involvesPlayer: false
          });
        }
      }
    } else if (AI_CONFIG.enableAiNavalOps && p.coastal && (p.troops || 0) > AI_CONFIG.navalInvasionMinTroops && Math.random() < 0.32 * personality.navalWeight) {
      const seaNb = neighbors.find(np => np.isSea);
      if (seaNb) {
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: p.idx,
          toIdx: seaNb.idx,
          troops: Math.floor(p.troops * 0.55),
          owner: nid,
          involvesPlayer: false
        });
      }
    } else if ((p.troops || 0) > 1700 && Math.random() < 0.42) {
      // Push interior troops toward active war frontlines
      const friendFront = neighbors.find(np => !np.isSea && np.owner === nid && aiIsWarFrontProvince(np, n));
      if (friendFront) {
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: p.idx,
          toIdx: friendFront.idx,
          troops: Math.floor(p.troops * 0.6),
          owner: nid,
          involvesPlayer: false
        });
      }
    }
  }
}

function aiPlanNavalOperations(nid, n, personality, aiMarches, movesObj) {
  if (!AI_CONFIG.enableAiNavalOps || !state.seaZones) return;
  const maxMoves = AI_CONFIG.maxMovesPerNationPerTurn;

  for (let i = 0; i < state.seaZones.length && movesObj.count < maxMoves; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.fleets || !sz.fleets[nid] || sz.fleets[nid] < 500) continue;

    const neighbors = aiGetProvinceNeighbors(sz);
    const enemyCoasts = [];
    for (let j = 0; j < neighbors.length; j++) {
      const np = neighbors[j];
      if (!np.isSea && n.wars.has(np.owner)) enemyCoasts.push(np);
    }

    if (enemyCoasts.length > 0) {
      enemyCoasts.sort((a, b) => (a.troops || 0) - (b.troops || 0));
      const landingTarget = enemyCoasts[0];
      if (sz.fleets[nid] > (landingTarget.troops || 0) * 0.8) {
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: sz.idx,
          toIdx: landingTarget.idx,
          troops: sz.fleets[nid],
          owner: nid,
          involvesPlayer: landingTarget.owner === state.playerId
        });
      }
    } else {
      const nextSea = neighbors.find(np => np.isSea);
      if (nextSea && Math.random() < 0.48 * personality.navalWeight) {
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: sz.idx,
          toIdx: nextSea.idx,
          troops: sz.fleets[nid],
          owner: nid,
          involvesPlayer: false
        });
      }
    }
  }
}

// ==================== AI DIPLOMACY, WAR & PEACE EVALUATION ====================
function aiEvaluatePeaceAndAlliances(nid, n, owned, st) {
  if (!AI_CONFIG.enableAiDiplomacy) return;

  // 1. Evaluate Peace if losing or exhausted
  if (n.wars.size > 0 && Math.random() < AI_CONFIG.peaceEvaluationChance) {
    const warList = Array.from(n.wars);
    const enemyId = aiRandChoice(warList);
    if (enemyId && enemyId !== state.playerId && state.nations[enemyId]) {
      const eSt = typeof calcNationStats === 'function' ? calcNationStats(enemyId) : { army: 1000 };
      if ((st.army || 0) < (eSt.army || 0) * 0.45 && (n.gold || 0) < 2500) {
        n.wars.delete(enemyId);
        state.nations[enemyId].wars.delete(nid);
        if (!n.nap) n.nap = new Set();
        if (!state.nations[enemyId].nap) state.nations[enemyId].nap = new Set();
        n.nap.add(enemyId);
        state.nations[enemyId].nap.add(nid);
        logEvent(lang === 'ar'
          ? `🕊️ وقّعت ${getNationName(nid)} معاهدة سلام مع ${getNationName(enemyId)}.`
          : `🕊️ ${getNationName(nid)} signed peace with ${getNationName(enemyId)}.`);
      }
    }
  }

  // 2. Evaluate Non-Aggression or Alliance with friendly neighbors
  if (n.wars.size === 0 && (n.allies ? n.allies.size : 0) < 2 && Math.random() < AI_CONFIG.allianceFormationChance) {
    const friendlyNeighbors = [];
    for (let i = 0; i < owned.length; i++) {
      const p = owned[i];
      for (let j = 0; j < p.neighbors.length; j++) {
        const np = state.provinces[p.neighbors[j]];
        if (!np || np.isSea || np.owner === nid || np.owner === state.playerId) continue;
        if (!n.wars.has(np.owner) && !n.allies.has(np.owner)) {
          friendlyNeighbors.push(np.owner);
        }
      }
    }
    const partner = aiRandChoice(friendlyNeighbors);
    if (partner && state.nations[partner] && state.nations[partner].ideology === n.ideology) {
      if (!n.nap) n.nap = new Set();
      n.nap.add(partner);
      if (state.nations[partner].nap) state.nations[partner].nap.add(nid);
    }
  }
}

function aiEvaluateWarDeclaration(nid, n, owned, st, personality) {
  const warChance = AI_CONFIG.warDeclarationBaseChance * personality.aggression;
  if (Math.random() >= warChance) return;
  if ((st.army || 0) < 6500 || (n.gold || 0) < 3000) return;

  const candidates = [];
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    for (let j = 0; j < p.neighbors.length; j++) {
      const np = state.provinces[p.neighbors[j]];
      if (!np || np.isSea || np.owner === nid) continue;
      if (n.allies && n.allies.has(np.owner)) continue;
      if (n.nap && n.nap.has(np.owner)) continue;
      candidates.push(np.owner);
    }
  }
  if (candidates.length === 0) return;

  const victim = aiRandChoice(candidates);
  if (!victim || !state.nations[victim]) return;
  const vSt = typeof calcNationStats === 'function' ? calcNationStats(victim) : { army: 1000 };

  if ((st.army || 0) > (vSt.army || 0) * 1.1) {
    setWar(nid, victim);
    aiRuntimeMemory.lastWarTurn[nid] = state.turn || 0;
    logEvent(lang === 'ar'
      ? `⚔️ أعلنت ${getNationName(nid)} الحرب على ${getNationName(victim)}!`
      : `⚔️ ${getNationName(nid)} declared war on ${getNationName(victim)}!`);
  }
}

// ==================== MAIN AI TURN ENTRYPOINT ====================
function collectAIMoves(nid, st, aiMarches) {
  const n = state.nations[nid];
  if (!n) return;
  const owned = state.provinces.filter(p => p && !p.isSea && p.owner === nid);
  if (owned.length === 0) return;

  const personality = getAiPersonality(nid, owned);
  const health = aiEvaluateEconomicHealth(nid, n, owned, st);
  const threatMap = aiComputeNationThreatMap(nid, n, owned);

  aiPlanTechnologyResearch(nid, n, personality, st);
  aiManageNationalRationsAndTax(nid, n, owned, st);
  aiBalanceBudgetAndArmySize(nid, n, owned, st);
  aiEvaluateAllianceUpgrades(nid, n, owned);
  aiExecuteEmergencyMeasures(nid, n, owned, st, health);
  aiTriggerHomelandDefenseProtocol(nid, n, owned);
  aiConvertSurplusGoldToBorderDefense(nid, n, owned);
  aiAssimilateAndStabilizeProvinces(nid, n, owned);
  aiRepairPostWarEconomy(nid, n, owned);
  aiAdaptToOilShortage(nid, n, owned);
  aiAdaptToGoldDeficit(nid, n, owned);
  aiApplyIdeologyBehavior(nid, n, owned, st);
  aiInvestInCoreEconomy(nid, n, owned, personality);
  aiInvestInCultureAndTech(nid, n, owned);
  aiHoldStabilityFestival(nid, n, owned);
  aiEnforceCapitalGarrisonFloor(nid, n);
  aiRecoverFromHeavyDefeat(nid, n, owned);
  aiReactToSuperpowerRise(nid, n, owned, threatMap);
  aiBuildCoastalDefenses(nid, n, owned, personality);
  aiPlanConstructionAndEconomy(nid, n, owned, st, personality);
  aiPlanRecruitment(nid, n, owned, personality);

  if (n.wars && n.wars.size > 0) {
    const movesObj = { count: 0 };
    aiProtectCapitalAndCore(nid, n, owned, aiMarches, movesObj);
    aiLaunchCounterAttack(nid, n, owned, aiMarches, movesObj);
    aiPrioritizeOilConquest(nid, n, owned, aiMarches, movesObj);
    aiExecutePincerOffensive(nid, n, owned, aiMarches, movesObj);
    aiPlanLandOffensivesAndDefense(nid, n, owned, personality, aiMarches, movesObj);
    aiRebalanceGarrisons(nid, n, owned, personality, aiMarches, movesObj);
    aiEvaluateDefensiveConsolidation(nid, n, owned, aiMarches, movesObj);
    aiStageAmphibiousReserve(nid, n, owned, personality, aiMarches, movesObj);
    aiSupportAlliedFronts(nid, n, owned, aiMarches, movesObj);
    aiAdvanceInteriorArmiesAlongPaths(nid, n, owned, aiMarches, movesObj);
    aiProtectOverseasProvinces(nid, n, owned, aiMarches, movesObj);
    aiPlanNavalOperations(nid, n, personality, aiMarches, movesObj);
    aiRunExtendedStrategicCycle(nid, n, owned, st, threatMap, personality, aiMarches, movesObj);
    aiEvaluatePeaceAndAlliances(nid, n, owned, st);
  } else {
    aiRunExtendedStrategicCycle(nid, n, owned, st, threatMap, personality, null, null);
    aiEvaluateCoalitionDefense(nid, n, owned, threatMap);
  aiOptimizeBuildingPortfolio(nid, n, owned, st, personality);
  aiBuildNuclearStockpile(nid, n);
    aiEvaluatePeaceAndAlliances(nid, n, owned, st);
    aiEvaluateWarDeclaration(nid, n, owned, st, personality);
    aiEvaluateStaleNonAggression(nid, n, owned, st, personality);
    aiEvaluateOpportunisticStrike(nid, n, owned, st, personality);
  }
}

// ==================== PLAYER & VISUAL MARCH QUEUEING ====================
function queuePlayerMarch(fromIdx, toIdx, amount) {
  const fromP = state.provinces[fromIdx];
  const toP = state.provinces[toIdx];
  const n = state.nations[state.playerId];
  if (!fromP || !toP || !n || amount <= 0) return;

  const avail = fromP.isSea
    ? (fromP.fleets[state.playerId] || 0)
    : (fromP.owner === state.playerId ? fromP.troops : 0);
  if (avail < amount) return;

  if (!toP.isSea && toP.owner !== state.playerId && !n.wars.has(toP.owner) && !n.access.has(toP.owner)) {
    return toast(t('mustDeclareWar'), 'err');
  }
  if (n.mp < 1) {
    const nextBtn = document.getElementById('btn-next-turn');
    if (nextBtn) nextBtn.classList.add('pulse-turn');
    return toast(t('notEnoughMP'), 'err');
  }

  n.mp -= 1;
  if (fromP.isSea) {
    fromP.fleets[state.playerId] -= amount;
    if (fromP.fleets[state.playerId] <= 0) delete fromP.fleets[state.playerId];
  } else {
    fromP.troops -= amount;
  }

  state.queuedMarches.push({
    fromIdx,
    toIdx,
    troops: amount,
    owner: state.playerId,
    isNaval: fromP.isSea || toP.isSea
  });

  playSound('war');
  updateHUD();

  if (n.mp === 0) {
    const nextBtn = document.getElementById('btn-next-turn');
    if (nextBtn) nextBtn.classList.add('pulse-turn');
    toast(t('notEnoughMP'), 'info');
  } else {
    toast(lang === 'ar'
      ? `${toP.isSea ? '⛵' : '⚔️'} تم تجهيز المسير (متبقي ${n.mp}/${n.maxMp})`
      : `⚔️ March queued (${n.mp}/${n.maxMp})`, 'ok');
  }
}

function getPlayerMarchSpeedBonus() {
  let bonus = 1.0;
  if (typeof strategicState !== 'undefined' && strategicState) {
    if (strategicState.fuelBoostTurns > 0) bonus += 0.25;
    if (strategicState.doctrine === 'blitzkrieg') bonus += 0.15;
    if (Array.isArray(strategicState.hiredGenerals) && strategicState.hiredGenerals.includes('armor_general')) {
      bonus += 0.15;
    }
  }
  return bonus;
}

function launchVisualMarch(fromIdx, toIdx, amount, ownerId, alreadyDeducted) {
  const fromP = state.provinces[fromIdx];
  const toP = state.provinces[toIdx];
  if (!fromP || !toP || amount <= 0) return;

  if (ownerId !== state.playerId && !alreadyDeducted) {
    if (fromP.isSea) {
      if (!fromP.fleets[ownerId] || fromP.fleets[ownerId] < amount) return;
      fromP.fleets[ownerId] -= amount;
      if (fromP.fleets[ownerId] <= 0) delete fromP.fleets[ownerId];
    } else {
      if (fromP.owner !== ownerId || fromP.troops < amount) return;
      fromP.troops -= amount;
    }
  }

  const dist = Math.max(20, Math.hypot(toP.centroid[0] - fromP.centroid[0], toP.centroid[1] - fromP.centroid[1]));
  const infraSpeed = 1 + ((fromP.infra || 1) - 1) * 0.22 + (fromP.buildings && fromP.buildings.port > 0 ? 0.2 : 0);
  const playerSpeedMult = ownerId === state.playerId ? getPlayerMarchSpeedBonus() : 1.0;
  const involvesPlayer = ownerId === state.playerId || toP.owner === state.playerId;

  const computedSpeed = involvesPlayer
    ? Math.min(0.95, Math.max(0.42, (52 * infraSpeed * playerSpeedMult) / dist))
    : Math.min(1.4, Math.max(0.65, (80 * infraSpeed) / dist));

  state.marches.push({
    id: Math.random().toString(36).slice(2),
    owner: ownerId,
    fromIdx,
    toIdx,
    troops: amount,
    isNaval: fromP.isSea || toP.isSea,
    involvesPlayer,
    progress: 0,
    speed: computedSpeed,
    x: fromP.centroid[0],
    y: fromP.centroid[1]
  });
}

// ==================== MARCH & VFX TICK UPDATER ====================
function updateMarches(dt) {
  const speedMult = state.speed === 0 ? 1 : state.speed;

  for (let i = state.marches.length - 1; i >= 0; i--) {
    const m = state.marches[i];
    const fromP = state.provinces[m.fromIdx];
    const toP = state.provinces[m.toIdx];
    if (!fromP || !toP) {
      state.marches.splice(i, 1);
      continue;
    }
    m.progress += m.speed * dt * speedMult;
    const p = Math.min(1, m.progress);
    m.x = fromP.centroid[0] + (toP.centroid[0] - fromP.centroid[0]) * p;
    m.y = fromP.centroid[1] + (toP.centroid[1] - fromP.centroid[1]) * p;
    if (m.progress >= 1) {
      resolveArrival(m);
      state.marches.splice(i, 1);
    }
  }

  for (let i = state.clashes.length - 1; i >= 0; i--) {
    state.clashes[i].life -= dt * 1.1;
    if (state.clashes[i].life <= 0) state.clashes.splice(i, 1);
  }
  for (let i = state.captureFlashes.length - 1; i >= 0; i--) {
    state.captureFlashes[i].life -= dt * 1.0;
    if (state.captureFlashes[i].life <= 0) state.captureFlashes.splice(i, 1);
  }
  for (let i = state.sparks.length - 1; i >= 0; i--) {
    state.sparks[i].life -= dt * (state.sparks[i].isNuke ? 0.52 : 1.3);
    if (state.sparks[i].life <= 0) state.sparks.splice(i, 1);
  }
  for (let i = state.floats.length - 1; i >= 0; i--) {
    state.floats[i].life -= dt * 0.8;
    state.floats[i].y -= dt * 12;
    if (state.floats[i].life <= 0) state.floats.splice(i, 1);
  }
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    state.hazards[i].life -= dt * 0.25;
    if (state.hazards[i].life <= 0) state.hazards.splice(i, 1);
  }
  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
}

// ==================== COMBAT MODIFIERS & BATTLE RESOLUTION ====================
function getStrategicCombatModifiers(ownerId, isDefense, isNaval) {
  let mult = 1.0;
  if (ownerId !== state.playerId || typeof strategicState === 'undefined' || !strategicState) {
    return mult;
  }

  if (typeof DOCTRINE_DEFS !== 'undefined' && DOCTRINE_DEFS[strategicState.doctrine]) {
    const doc = DOCTRINE_DEFS[strategicState.doctrine];
    mult *= isDefense ? (doc.defMult || 1.0) : (doc.atkMult || 1.0);
    if (isNaval && strategicState.doctrine === 'navalSupremacy') mult *= 1.18;
  }

  if (strategicState.fuelBoostTurns > 0 && !isDefense) mult *= 1.12;

  if (Array.isArray(strategicState.hiredGenerals)) {
    if (isDefense && strategicState.hiredGenerals.includes('infantry_marshal')) mult *= 1.1;
    if (!isDefense && strategicState.hiredGenerals.includes('armor_general')) mult *= 1.12;
    if (isNaval && strategicState.hiredGenerals.includes('naval_admiral')) mult *= 1.2;
  }

  return mult;
}

function resolveNavalArrival(m, toP, attN) {
  aiRuntimeMemory.combatStats.totalNavalBattles++;
  let survivors = m.troops;
  const attNavalMult = getStrategicCombatModifiers(m.owner, false, true);
  const enemiesInSea = Object.keys(toP.fleets || {}).filter(
    eid => eid !== m.owner && attN && attN.wars && attN.wars.has(eid) && toP.fleets[eid] > 0
  );

  for (let i = 0; i < enemiesInSea.length; i++) {
    const eid = enemiesInSea[i];
    const defF = toP.fleets[eid];
    const defNavalMult = getStrategicCombatModifiers(eid, true, true);

    state.clashes.push({ x: toP.centroid[0], y: toP.centroid[1], life: 1.4, isNaval: true });
    state.sparks.push({ x: toP.centroid[0], y: toP.centroid[1], life: 1.1, color: '#38bdf8' });
    if (typeof triggerShockwave === 'function') triggerShockwave(toP.centroid[0], toP.centroid[1], '#38bdf8', 22);
    if (m.owner === state.playerId || eid === state.playerId) playSound('battle');

    if (survivors * attNavalMult > defF * defNavalMult) {
      survivors = Math.max(20, Math.round(survivors - (defF * defNavalMult / Math.max(0.5, attNavalMult)) * 0.72));
      delete toP.fleets[eid];
      state.floats.push({ x: toP.centroid[0], y: toP.centroid[1], text: '⚓ انتصار بحري!', color: '#38bdf8', life: 1.5 });
    } else {
      toP.fleets[eid] = Math.max(20, Math.round(defF - (survivors * attNavalMult / Math.max(0.5, defNavalMult)) * 0.72));
      survivors = 0;
      state.floats.push({ x: toP.centroid[0], y: toP.centroid[1], text: '⚓ خسارة أسطول!', color: '#f87171', life: 1.5 });
    }
  }

  if (survivors > 0) {
    if (!toP.fleets) toP.fleets = {};
    toP.fleets[m.owner] = (toP.fleets[m.owner] || 0) + survivors;
  }

  updateHUD();
  if (state.selectedProvIdx === toP.idx) openProvincePanel(toP.idx);
}

function resolveLandArrival(m, toP, attN) {
  if (toP.owner === m.owner) {
    toP.troops = (toP.troops || 0) + m.troops;
    return;
  }

  aiRuntimeMemory.combatStats.totalLandBattles++;
  const defN = state.nations[toP.owner];
  const terrainMod = toP.terrain === 'mountain'
    ? 1.35
    : (toP.terrain === 'forest' ? 1.15 : (toP.terrain === 'desert' ? 1.1 : 1.0));
  const fortMod = 1 + ((toP.buildings && toP.buildings.fort) || 0) * 0.25;
  const encMod = (typeof isProvinceEncircled === 'function' && isProvinceEncircled(toP)) ? 0.85 : 1.0;
  const defBuff = defN ? getIdeologyBuffs(defN.ideology).def : 1.0;
  const attTech = 1 + (attN && attN.tech ? (attN.tech.mil || 0) * 0.05 : 0);
  const defTech = 1 + (defN && defN.tech ? (defN.tech.mil || 0) * 0.05 : 0);
  const rationBuff = attN && attN.rations === 'double' ? 1.15 : (attN && attN.rations === 'half' ? 0.9 : 1.0);

  const attStratMult = getStrategicCombatModifiers(m.owner, false, false);
  const defStratMult = getStrategicCombatModifiers(toP.owner, true, false);

  const attPower = m.troops * attTech * rationBuff * attStratMult;
  const defPower = (toP.troops || 0) * defTech * terrainMod * fortMod * defBuff * encMod * defStratMult;

  state.clashes.push({ x: toP.centroid[0], y: toP.centroid[1], life: 1.4, isCapture: attPower > defPower });
  state.sparks.push({ x: toP.centroid[0], y: toP.centroid[1], life: 1.1, color: '#f97316' });
  if (typeof triggerShockwave === 'function') {
    triggerShockwave(toP.centroid[0], toP.centroid[1], attPower > defPower ? '#fde047' : '#ef4444', 24);
  }
  if (m.owner === state.playerId || toP.owner === state.playerId) playSound('battle');

  recordBattleHistoryEntry(m.owner, toP.owner, toP.idx, attPower, defPower, attPower > defPower);
  applySiegeCollateralDamage(toP, attPower, defPower);

  aiUpdateNationPrestige(m.owner, attPower > defPower);
  aiRecordNationCombatResult(m.owner, attPower > defPower, 0);
  aiRecordNationCombatResult(toP.owner, attPower <= defPower, 0);
  aiUpdateNationPrestige(toP.owner, attPower <= defPower);

  if (attPower > defPower) {
    aiRuntimeMemory.combatStats.totalCaptures++;
    const ratio = defPower / Math.max(1, attPower);
    const survivors = Math.max(50, Math.round(m.troops * (1 - ratio * 0.7)));
    const oldOwner = toP.owner;

    toP.owner = m.owner;
    toP.troops = survivors;
    toP.stability = 50;
    toP.econ = Math.max(200, Math.round((toP.econ || 200) * 0.92));
    state.dirtyMap = true;

    state.captureFlashes.push({ pIdx: toP.idx, color: (attN && attN.color) || '#facc15', life: 1.4 });
    state.sparks.push({ x: toP.centroid[0], y: toP.centroid[1], life: 1.3, color: '#facc15' });
    state.floats.push({ x: toP.centroid[0], y: toP.centroid[1], text: `${attN ? attN.flag : '🚩'} احتلال!`, color: '#fde047', life: 1.7 });

    if (attN && attN.warScore) attN.warScore[oldOwner] = (attN.warScore[oldOwner] || 0) + 12;

    if (m.owner === state.playerId) {
      aiRuntimeMemory.combatStats.totalPlayerVictories++;
      playSound('capture');
      if (typeof addWarChronicle === 'function') {
        addWarChronicle('🚩', 'فتح محافظة جديدة', 'Province Captured', `سيطرت قواتك على ${getProvName(toP)}`, `Your forces captured ${getProvName(toP)}`);
      }
      logEvent(lang === 'ar' ? `🚩 سيطرت على ${getProvName(toP)}!` : `🚩 Captured ${getProvName(toP)}!`);
    } else if (oldOwner === state.playerId) {
      state.shakeTime = Math.max(state.shakeTime, 0.25);
      logEvent(lang === 'ar' ? `⚠️ احتل العدو ${getProvName(toP)}!` : `⚠️ Lost ${getProvName(toP)}!`);
    }

    const rem = state.provinces.filter(p => p && !p.isSea && p.owner === oldOwner).length;
    if (rem === 0) handleNationAnnexed(oldOwner, m.owner);
  } else {
    const ratio = attPower / Math.max(1, defPower);
    const lost = Math.round((toP.troops || 0) * ratio * 0.7);
    toP.troops = Math.max(0, (toP.troops || 0) - lost);
    state.floats.push({ x: toP.centroid[0], y: toP.centroid[1], text: `⚔️ -${fmtNum(lost)}`, color: '#f87171', life: 1.4 });
  }

  updateHUD();
  if (state.selectedProvIdx === toP.idx) openProvincePanel(toP.idx);
}

function resolveArrival(m) {
  const toP = state.provinces[m.toIdx];
  const attN = state.nations[m.owner];
  if (!toP) return;
  const prevOwnerId = toP.owner;
  if (toP.isSea) return resolveNavalArrival(m, toP, attN);
  const res = resolveLandArrival(m, toP, attN);
  aiPostBattleHooks(m, toP, attN, prevOwnerId);
  return res;
}

// ==================== AI STRATEGIC DIAGNOSTICS & TELEMETRY ====================


// ============================================================================
// SUBSYSTEM A: AI THREAT ASSESSMENT, CHOKEPOINTS & COALITION ENGINE
// ============================================================================

const AI_THREAT_WEIGHTS = {
  armyRatio: 1.4,
  borderExposure: 1.2,
  warActive: 2.5,
  capitalAdjacent: 1.8,
  oilTargetValue: 1.35,
  coastalVulnerability: 1.15
};


function aiGetNationTotalTroops(nid) {
  let total = 0;
  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (p && !p.isSea && p.owner === nid) total += p.troops || 0;
  }
  return total;
}


function aiComputeNationThreatMap(nid, n, owned) {
  const threatMap = {};
  if (!n || !owned || owned.length === 0) return threatMap;

  const myArmy = Math.max(1, aiGetNationTotalTroops(nid));
  const neighborNations = new Set();

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const nbs = aiGetProvinceNeighbors(p);
    for (let j = 0; j < nbs.length; j++) {
      const np = nbs[j];
      if (!np.isSea && np.owner && np.owner !== nid) {
        neighborNations.add(np.owner);
      }
    }
  }

  neighborNations.forEach(otherId => {
    const otherN = state.nations[otherId];
    if (!otherN) return;
    const otherArmy = aiGetNationTotalTroops(otherId);
    const ratio = otherArmy / myArmy;
    let score = ratio * 50 * AI_THREAT_WEIGHTS.armyRatio;

    if (n.wars && n.wars.has(otherId)) score *= AI_THREAT_WEIGHTS.warActive;
    if (n.allies && n.allies.has(otherId)) score *= 0.1;
    if (n.nap && n.nap.has(otherId)) score *= 0.45;

    let sharedBorders = 0;
    for (let i = 0; i < owned.length; i++) {
      const p = owned[i];
      for (let k = 0; k < p.neighbors.length; k++) {
        const np = state.provinces[p.neighbors[k]];
        if (np && !np.isSea && np.owner === otherId) {
          sharedBorders++;
          if (n.capitalIdx === p.idx) score += 35 * AI_THREAT_WEIGHTS.capitalAdjacent;
        }
      }
    }
    score += sharedBorders * 8 * AI_THREAT_WEIGHTS.borderExposure;
    threatMap[otherId] = Math.round(score);
  });

  aiRuntimeMemory.threatScores[nid] = threatMap;
  return threatMap;
}


function aiEvaluateCoalitionDefense(nid, n, owned, threatMap) {
  if (!AI_CONFIG.enableAiDiplomacy || !n || n.wars.size > 0) return;
  if (Math.random() > 0.015) return;

  let topThreatId = null;
  let topThreatVal = 0;
  const keys = Object.keys(threatMap);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (threatMap[k] > topThreatVal) {
      topThreatVal = threatMap[k];
      topThreatId = k;
    }
  }

  if (!topThreatId || topThreatVal < 130) return;

  // Seek a defensive NAP or alliance with another neighbor who also borders the threat
  const neighbors = new Set();
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    for (let j = 0; j < p.neighbors.length; j++) {
      const np = state.provinces[p.neighbors[j]];
      if (np && !np.isSea && np.owner !== nid && np.owner !== topThreatId && np.owner !== state.playerId) {
        neighbors.add(np.owner);
      }
    }
  }

  const candidateList = Array.from(neighbors);
  const allyId = aiRandChoice(candidateList);
  if (!allyId || !state.nations[allyId]) return;
  if (n.wars.has(allyId)) return;

  if (!n.nap) n.nap = new Set();
  if (!state.nations[allyId].nap) state.nations[allyId].nap = new Set();
  n.nap.add(allyId);
  state.nations[allyId].nap.add(nid);
}

// ============================================================================
// SUBSYSTEM B: AI GARRISON REBALANCER & INTERIOR LOGISTICS
// ============================================================================
function aiComputeIdealGarrison(p, nid, n, personality) {
  let ideal = 350;
  if (n.capitalIdx === p.idx) ideal += 950;
  if (aiIsWarFrontProvince(p, n)) ideal += 1100;
  else if (aiIsBorderProvince(p, nid)) ideal += 450;
  if (p.resource === 'oil' || p.oil > 0) ideal += 300;
  if (p.coastal && n.wars.size > 0) ideal += 250;
  return Math.round(ideal * (personality.fortWeight || 1.0));
}

function aiRebalanceGarrisons(nid, n, owned, personality, aiMarches, movesObj) {
  if (!owned || owned.length < 2) return;
  const maxMoves = AI_CONFIG.maxMovesPerNationPerTurn;
  if (movesObj.count >= maxMoves) return;

  const interiorSurplus = [];
  const needyBorders = [];

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const ideal = aiComputeIdealGarrison(p, nid, n, personality);
    const isFront = aiIsWarFrontProvince(p, n);
    const isBorder = aiIsBorderProvince(p, nid);

    if (!isFront && !isBorder && (p.troops || 0) > ideal + 900) {
      interiorSurplus.push({ prov: p, surplus: p.troops - ideal });
    } else if ((isFront || isBorder) && (p.troops || 0) < ideal) {
      needyBorders.push({ prov: p, deficit: ideal - (p.troops || 0) });
    }
  }

  if (interiorSurplus.length === 0 || needyBorders.length === 0) return;

  interiorSurplus.sort((a, b) => b.surplus - a.surplus);
  needyBorders.sort((a, b) => b.deficit - a.deficit);

  for (let i = 0; i < interiorSurplus.length && movesObj.count < maxMoves; i++) {
    const src = interiorSurplus[i].prov;
    const nbs = aiGetProvinceNeighbors(src);
    const stepTarget = nbs.find(np =>
      !np.isSea &&
      np.owner === nid &&
      (aiIsWarFrontProvince(np, n) || aiIsBorderProvince(np, nid))
    );
    if (stepTarget) {
      const sendAmt = Math.min(Math.floor(interiorSurplus[i].surplus * 0.7), Math.floor(src.troops * 0.6));
      if (sendAmt >= 250) {
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: src.idx,
          toIdx: stepTarget.idx,
          troops: sendAmt,
          owner: nid,
          involvesPlayer: false
        });
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM C: AI MULTI-WAVE PINCER, ENCIRCLEMENT & SIEGE TACTICS
// ============================================================================
function aiFindPincerTargets(nid, n, owned) {
  const targetMap = {};
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if ((p.troops || 0) < 550) continue;
    const nbs = aiGetProvinceNeighbors(p);
    for (let j = 0; j < nbs.length; j++) {
      const np = nbs[j];
      if (np.isSea || !n.wars.has(np.owner)) continue;
      if (!targetMap[np.idx]) {
        targetMap[np.idx] = { target: np, attackers: [], totalAttackerTroops: 0 };
      }
      targetMap[np.idx].attackers.push(p);
      targetMap[np.idx].totalAttackerTroops += p.troops || 0;
    }
  }

  const pincers = [];
  const keys = Object.keys(targetMap);
  for (let i = 0; i < keys.length; i++) {
    const entry = targetMap[keys[i]];
    if (entry.attackers.length >= 2 && entry.totalAttackerTroops > (entry.target.troops || 0) * 1.15) {
      pincers.push(entry);
    }
  }
  pincers.sort((a, b) => (b.totalAttackerTroops - (b.target.troops || 0)) - (a.totalAttackerTroops - (a.target.troops || 0)));
  return pincers;
}

function aiExecutePincerOffensive(nid, n, owned, aiMarches, movesObj) {
  if (!n.wars || n.wars.size === 0) return;
  const maxMoves = AI_CONFIG.maxMovesPerNationPerTurn;
  if (movesObj.count >= maxMoves) return;

  const pincers = aiFindPincerTargets(nid, n, owned);
  if (pincers.length === 0) return;

  const bestPincer = pincers[0];
  const target = bestPincer.target;
  let launched = 0;

  for (let i = 0; i < bestPincer.attackers.length && movesObj.count < maxMoves && launched < 2; i++) {
    const att = bestPincer.attackers[i];
    if ((att.troops || 0) < 600) continue;
    const sendAmt = Math.floor(att.troops * 0.62);
    if (sendAmt >= 250) {
      movesObj.count++;
      launched++;
      aiRuntimeMemory.combatStats.totalAiMovesQueued++;
      aiMarches.push({
        fromIdx: att.idx,
        toIdx: target.idx,
        troops: sendAmt,
        owner: nid,
        involvesPlayer: target.owner === state.playerId
      });
    }
  }
}

function aiEvaluateDefensiveConsolidation(nid, n, owned, aiMarches, movesObj) {
  if (!n.wars || n.wars.size === 0) return;
  const maxMoves = AI_CONFIG.maxMovesPerNationPerTurn;
  if (movesObj.count >= maxMoves) return;

  for (let i = 0; i < owned.length && movesObj.count < maxMoves; i++) {
    const p = owned[i];
    if (!aiIsWarFrontProvince(p, n)) continue;
    const threat = aiComputeLocalEnemyThreat(p, n);
    if (threat > (p.troops || 0) * 2.4 && (p.troops || 0) > 400) {
      const safeNeighbor = aiGetProvinceNeighbors(p).find(np =>
        !np.isSea && np.owner === nid && !aiIsWarFrontProvince(np, n)
      );
      if (safeNeighbor && Math.random() < 0.25) {
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: p.idx,
          toIdx: safeNeighbor.idx,
          troops: Math.floor(p.troops * 0.55),
          owner: nid,
          involvesPlayer: false
        });
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM D: AI ECONOMIC, OIL, WHEAT & INFRASTRUCTURE OPTIMIZER
// ============================================================================
function aiEvaluateEconomicHealth(nid, n, owned, st) {
  let totalEcon = 0;
  let totalPop = 0;
  let oilProvs = 0;
  let farms = 0;
  let factories = 0;
  let forts = 0;
  let ports = 0;

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    totalEcon += p.econ || 0;
    totalPop += p.pop || 0;
    if (p.resource === 'oil' || p.oil > 0) oilProvs++;
    if (p.buildings) {
      farms += p.buildings.farm || 0;
      factories += p.buildings.factory || 0;
      forts += p.buildings.fort || 0;
      ports += p.buildings.port || 0;
    }
  }

  return {
    totalEcon,
    totalPop,
    oilProvs,
    farms,
    factories,
    forts,
    ports,
    wheatDeficit: st ? (st.wheatNet < 0) : false,
    lowTreasury: (n.gold || 0) < 2000,
    richTreasury: (n.gold || 0) > 18000
  };
}

function aiExecuteEmergencyMeasures(nid, n, owned, st, health) {
  if (!n || !health) return;

  // Famine prevention: build farm immediately if wheat <= 0 and gold permits
  if ((n.wheat || 0) <= 0 && (n.gold || 0) >= AI_BUILDING_COSTS.farm) {
    const bestFarmProv = aiPickBestProvinceForBuilding(
      owned,
      p => ((p.buildings && p.buildings.farm) || 0) < 4,
      p => (p.terrain === 'plains' ? 300 : 50)
    );
    if (bestFarmProv && aiSafeSpendGold(n, AI_BUILDING_COSTS.farm)) {
      if (!bestFarmProv.buildings) bestFarmProv.buildings = {};
      bestFarmProv.buildings.farm = (bestFarmProv.buildings.farm || 0) + 1;
    }
  }

  // Peacetime core development if treasury is overflowing
  if (n.wars.size === 0 && health.richTreasury && Math.random() < 0.45) {
    const cap = n.capitalIdx !== null ? state.provinces[n.capitalIdx] : owned[0];
    if (cap && cap.owner === nid && (cap.infra || 1) < 5 && aiSafeSpendGold(n, AI_BUILDING_COSTS.infraUpgrade)) {
      cap.infra = (cap.infra || 1) + 1;
      cap.econ = (cap.econ || 0) + 180;
    }
  }
}

// ============================================================================
// SUBSYSTEM F: AI COASTAL DEFENSE & AMPHIBIOUS STAGING
// ============================================================================
function aiEvaluateCoastalThreat(nid, n, owned) {
  let coastalCount = 0;
  let undefendedCoasts = [];
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if (!p.coastal) continue;
    coastalCount++;
    if ((p.troops || 0) < 450) undefendedCoasts.push(p);
  }
  return { coastalCount, undefendedCoasts };
}

function aiBuildCoastalDefenses(nid, n, owned, personality) {
  if (!AI_CONFIG.enableAiFortification || (n.gold || 0) < 12000) return false;
  if (n.wars.size === 0 || Math.random() > 0.25 * personality.navalWeight) return false;

  const { undefendedCoasts } = aiEvaluateCoastalThreat(nid, n, owned);
  if (undefendedCoasts.length === 0) return false;

  const target = undefendedCoasts.find(p => p.buildings && p.buildings.port > 0) || undefendedCoasts[0];
  if (!target || ((target.buildings && target.buildings.fort) || 0) >= 2) return false;
  if (!aiSafeSpendGold(n, AI_BUILDING_COSTS.fort)) return false;

  if (!target.buildings) target.buildings = {};
  target.buildings.fort = (target.buildings.fort || 0) + 1;
  return true;
}

function aiStageAmphibiousReserve(nid, n, owned, personality, aiMarches, movesObj) {
  if (!AI_CONFIG.enableAiNavalOps || !n.wars || n.wars.size === 0) return;
  if (movesObj.count >= AI_CONFIG.maxMovesPerNationPerTurn) return;

  const portProvs = owned.filter(p => p.coastal && p.buildings && p.buildings.port > 0);
  if (portProvs.length === 0) return;

  for (let i = 0; i < portProvs.length && movesObj.count < AI_CONFIG.maxMovesPerNationPerTurn; i++) {
    const pp = portProvs[i];
    if ((pp.troops || 0) < 1600) continue;
    if (aiIsWarFrontProvince(pp, n)) continue;

    const seaNb = aiGetProvinceNeighbors(pp).find(np => np.isSea);
    if (seaNb && Math.random() < 0.28 * personality.navalWeight) {
      movesObj.count++;
      aiRuntimeMemory.combatStats.totalAiMovesQueued++;
      aiMarches.push({
        fromIdx: pp.idx,
        toIdx: seaNb.idx,
        troops: Math.floor(pp.troops * 0.52),
        owner: nid,
        involvesPlayer: false
      });
    }
  }
}

// ============================================================================
// SUBSYSTEM G: AI CAPITAL DEFENSE & WAR EXHAUSTION MANAGER
// ============================================================================
function aiProtectCapitalAndCore(nid, n, owned, aiMarches, movesObj) {
  if (typeof isProvinceSupplied === 'function' && owned.length > 1) {
    for (let i = 0; i < Math.min(owned.length, 6); i++) {
      if (!isProvinceSupplied(owned[i].idx, nid)) owned[i].unsupplied = true;
      else owned[i].unsupplied = false;
    }
  }
  if (!n || n.capitalIdx === null || movesObj.count >= AI_CONFIG.maxMovesPerNationPerTurn) return;
  const cap = state.provinces[n.capitalIdx];
  if (!cap || cap.owner !== nid) return;

  const capThreat = aiComputeLocalEnemyThreat(cap, n);
  if (capThreat <= 0 && !aiIsWarFrontProvince(cap, n)) return;

  if ((cap.troops || 0) < capThreat * 1.15) {
    const capNeighbors = aiGetProvinceNeighbors(cap);
    for (let i = 0; i < capNeighbors.length && movesObj.count < AI_CONFIG.maxMovesPerNationPerTurn; i++) {
      const nb = capNeighbors[i];
      if (!nb.isSea && nb.owner === nid && (nb.troops || 0) > 850) {
        const sendAmt = Math.floor(nb.troops * 0.68);
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: nb.idx,
          toIdx: cap.idx,
          troops: sendAmt,
          owner: nid,
          involvesPlayer: false
        });
      }
    }
  }
}


// ============================================================================
// SUBSYSTEM H: AI RESOURCE, OIL PRIORITY & RATION/TAX MANAGEMENT
// ============================================================================
function aiManageNationalRationsAndTax(nid, n, owned, st) {
  if (!n) return;
  if ((n.wheat || 0) <= 150 || (st && st.wheatNet < -40)) {
    n.rations = 'half';
  } else if (n.wars && n.wars.size > 0 && (n.wheat || 0) > 1200 && (st && st.wheatNet >= 0)) {
    n.rations = 'double';
  } else {
    n.rations = 'normal';
  }

  const avgUnrest = owned.length > 0
    ? owned.reduce((acc, p) => acc + (p.unrest || 0), 0) / owned.length
    : 0;

  if (avgUnrest > 20) n.taxRate = 14;
  else if ((n.gold || 0) < 1800 && avgUnrest < 10) n.taxRate = 28;
  else n.taxRate = 20;
}

function aiPrioritizeOilConquest(nid, n, owned, aiMarches, movesObj) {
  if (!n.wars || n.wars.size === 0 || movesObj.count >= AI_CONFIG.maxMovesPerNationPerTurn) return;

  for (let i = 0; i < owned.length && movesObj.count < AI_CONFIG.maxMovesPerNationPerTurn; i++) {
    const p = owned[i];
    if ((p.troops || 0) < 900) continue;
    const oilTarget = aiGetProvinceNeighbors(p).find(np =>
      !np.isSea &&
      n.wars.has(np.owner) &&
      (np.resource === 'oil' || np.oil > 0) &&
      (p.troops || 0) > (np.troops || 0) * 1.05
    );
    if (oilTarget) {
      movesObj.count++;
      aiRuntimeMemory.combatStats.totalAiMovesQueued++;
      aiMarches.push({
        fromIdx: p.idx,
        toIdx: oilTarget.idx,
        troops: Math.floor(p.troops * 0.72),
        owner: nid,
        involvesPlayer: oilTarget.owner === state.playerId
      });
    }
  }
}

// ============================================================================
// SUBSYSTEM I: AI OPPORTUNISTIC STRIKES & ALLIED SUPPORT
// ============================================================================
function aiEvaluateOpportunisticStrike(nid, n, owned, st, personality) {
  if (!AI_CONFIG.enableAiDiplomacy || n.wars.size > 0) return;
  if ((st.army || 0) < 5500 || (n.gold || 0) < 3000) return;
  if (Math.random() > 0.008 * personality.aggression) return;

  const neighbors = new Set();
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    for (let j = 0; j < p.neighbors.length; j++) {
      const np = state.provinces[p.neighbors[j]];
      if (!np || np.isSea || np.owner === nid) continue;
      if (n.allies && n.allies.has(np.owner)) continue;
      if (n.nap && n.nap.has(np.owner)) continue;
      neighbors.add(np.owner);
    }
  }

  let bestVictim = null;
  let bestScore = -Infinity;
  neighbors.forEach(vid => {
    const vn = state.nations[vid];
    if (!vn) return;
    const vSt = typeof calcNationStats === 'function' ? calcNationStats(vid) : { army: 1000 };
    if ((st.army || 0) < (vSt.army || 0) * 1.25) return;
    const distractedBonus = vn.wars ? vn.wars.size * 500 : 0;
    const score = ((st.army || 0) - (vSt.army || 0)) + distractedBonus;
    if (score > bestScore) {
      bestScore = score;
      bestVictim = vid;
    }
  });

  if (bestVictim) {
    setWar(nid, bestVictim);
    aiRuntimeMemory.lastWarTurn[nid] = state.turn || 0;
    logEvent(lang === 'ar'
      ? `⚔️ انتهزت ${getNationName(nid)} الفرصة وأعلنت الحرب على ${getNationName(bestVictim)}!`
      : `⚔️ ${getNationName(nid)} launched an opportunistic war on ${getNationName(bestVictim)}!`);
  }
}

function aiSupportAlliedFronts(nid, n, owned, aiMarches, movesObj) {
  if (!n.allies || n.allies.size === 0 || n.wars.size === 0) return;
  if (movesObj.count >= AI_CONFIG.maxMovesPerNationPerTurn) return;

  for (let i = 0; i < owned.length && movesObj.count < AI_CONFIG.maxMovesPerNationPerTurn; i++) {
    const p = owned[i];
    if ((p.troops || 0) < 1800 || aiIsWarFrontProvince(p, n)) continue;
    const allyFront = aiGetProvinceNeighbors(p).find(np =>
      !np.isSea &&
      n.allies.has(np.owner) &&
      aiIsWarFrontProvince(np, state.nations[np.owner])
    );
    if (allyFront && Math.random() < 0.22) {
      movesObj.count++;
      aiRuntimeMemory.combatStats.totalAiMovesQueued++;
      aiMarches.push({
        fromIdx: p.idx,
        toIdx: allyFront.idx,
        troops: Math.floor(p.troops * 0.45),
        owner: nid,
        involvesPlayer: allyFront.owner === state.playerId
      });
    }
  }
}

// ============================================================================
// SUBSYSTEM J: SIEGE ATTRITION, BATTLE HISTORY & TACTICAL ANALYTICS
// ============================================================================
const aiBattleHistory = [];
const AI_MAX_BATTLE_HISTORY = 60;

function recordBattleHistoryEntry(attOwner, defOwner, provIdx, attPower, defPower, captured) {
  if (aiBattleHistory.length >= AI_MAX_BATTLE_HISTORY) aiBattleHistory.shift();
  aiBattleHistory.push({
    turn: state.turn || 1,
    attOwner,
    defOwner,
    provIdx,
    attPower: Math.round(attPower),
    defPower: Math.round(defPower),
    captured: Boolean(captured)
  });
}

function applySiegeCollateralDamage(toP, attPower, defPower) {
  if (!toP || toP.isSea) return;
  if (attPower > defPower * 1.8 && toP.buildings && toP.buildings.fort > 0) {
    if (Math.random() < 0.35) {
      toP.buildings.fort = Math.max(0, toP.buildings.fort - 1);
    }
  }
  if (attPower > defPower * 2.2 && (toP.infra || 1) > 1 && Math.random() < 0.2) {
    toP.infra = Math.max(1, toP.infra - 1);
  }
}


// ============================================================================
// SUBSYSTEM K: AI BFS PATHFINDING & STRATEGIC CAMPAIGN PLANNER
// ============================================================================
function aiFindShortestPathToEnemy(startIdx, nid, n, maxDepth = 8) {
  const startP = state.provinces[startIdx];
  if (!startP || startP.isSea) return null;

  const visited = new Set([startIdx]);
  const queue = [{ idx: startIdx, firstStep: null, depth: 0 }];
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.depth >= maxDepth) continue;
    const cp = state.provinces[cur.idx];
    if (!cp || !Array.isArray(cp.neighbors)) continue;

    for (let i = 0; i < cp.neighbors.length; i++) {
      const nbIdx = cp.neighbors[i];
      if (visited.has(nbIdx)) continue;
      const nb = state.provinces[nbIdx];
      if (!nb || nb.isSea) continue;
      visited.add(nbIdx);

      const firstStep = cur.firstStep === null ? nbIdx : cur.firstStep;
      if (n.wars && n.wars.has(nb.owner)) {
        return { targetIdx: nbIdx, nextStepIdx: firstStep, distance: cur.depth + 1 };
      }
      if (nb.owner === nid) {
        queue.push({ idx: nbIdx, firstStep, depth: cur.depth + 1 });
      }
    }
  }
  return null;
}

function aiAdvanceInteriorArmiesAlongPaths(nid, n, owned, aiMarches, movesObj) {
  if (!n || !n.wars || n.wars.size === 0) return;
  if (movesObj.count >= AI_CONFIG.maxMovesPerNationPerTurn) return;

  let checked = 0;
  for (let i = 0; i < owned.length && movesObj.count < AI_CONFIG.maxMovesPerNationPerTurn && checked < 6; i++) {
    const p = owned[i];
    if (!p || (p.troops || 0) < 1600 || aiIsWarFrontProvince(p, n)) continue;
    checked++;

    const pathInfo = aiFindShortestPathToEnemy(p.idx, nid, n, 7);
    if (pathInfo && pathInfo.nextStepIdx !== null && pathInfo.nextStepIdx !== p.idx) {
      const nextP = state.provinces[pathInfo.nextStepIdx];
      if (nextP && nextP.owner === nid) {
        movesObj.count++;
        aiRuntimeMemory.combatStats.totalAiMovesQueued++;
        aiMarches.push({
          fromIdx: p.idx,
          toIdx: nextP.idx,
          troops: Math.floor(p.troops * 0.62),
          owner: nid,
          involvesPlayer: false
        });
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM L: AI NUCLEAR DETERRENCE & STRATEGIC RESERVE
// ============================================================================
const AI_NUKE_CONFIG = {
  minGoldThreshold: 420000,
  minMilTech: 10,
  nukeCost: 400000
};

function aiEvaluateNukeReadiness(nid, n) {
  if (!n || !n.tech) return { ready: false, reason: 'no_tech' };
  if ((n.tech.mil || 0) < AI_NUKE_CONFIG.minMilTech) return { ready: false, reason: 'low_mil_tech' };
  if ((n.gold || 0) < AI_NUKE_CONFIG.minGoldThreshold) return { ready: false, reason: 'low_gold' };
  return { ready: true, reason: 'ready' };
}

function aiBuildNuclearStockpile(nid, n) {
  if (!n || (n.nukes || 0) >= 2) return false;
  const status = aiEvaluateNukeReadiness(nid, n);
  if (!status.ready) return false;
  if (Math.random() > 0.08) return false;
  if (!aiSafeSpendGold(n, AI_NUKE_CONFIG.nukeCost)) return false;
  n.nukes = (n.nukes || 0) + 1;
  return true;
}

// ============================================================================
// SUBSYSTEM M: AI ECONOMIC ROI OPTIMIZER & OIL RESERVE MANAGER
// ============================================================================
function aiComputeProvinceBuildingRoi(p, buildingType, n, st) {
  if (!p || p.isSea) return -Infinity;
  const b = p.buildings || {};
  if (buildingType === 'farm') {
    const base = st && st.wheatNet < 0 ? 900 : 250;
    return base + (p.terrain === 'plains' ? 220 : 0) - (b.farm || 0) * 180;
  }
  if (buildingType === 'factory') {
    return 350 + (p.econ || 0) * 0.12 - (b.factory || 0) * 260 - (aiIsWarFrontProvince(p, n) ? 500 : 0);
  }
  if (buildingType === 'oilRefinery') {
    if (p.resource !== 'oil' && !(p.oil > 0)) return -Infinity;
    return 850 + (p.oil || 1) * 300 - (b.oilRefinery || 0) * 320;
  }
  if (buildingType === 'port') {
    if (!p.coastal || (b.port || 0) > 0) return -Infinity;
    return 420 + (p.econ || 0) * 0.08;
  }
  if (buildingType === 'fort') {
    if ((b.fort || 0) >= 3) return -Infinity;
    return (aiIsWarFrontProvince(p, n) ? 750 : 60) + (n.capitalIdx === p.idx ? 400 : 0) - (b.fort || 0) * 240;
  }
  return 0;
}

function aiOptimizeBuildingPortfolio(nid, n, owned, st, personality) {
  if (!n || (n.gold || 0) < 7500) return;
  if (Math.random() > 0.24 * personality.buildWeight) return;

  const types = ['farm', 'factory', 'oilRefinery', 'port', 'fort'];
  let bestType = null;
  let bestProv = null;
  let bestScore = 150;

  for (let tIdx = 0; tIdx < types.length; tIdx++) {
    const bType = types[tIdx];
    const cost = AI_BUILDING_COSTS[bType] || 10000;
    if ((n.gold || 0) < cost + AI_CONFIG.minReserveGold) continue;

    for (let i = 0; i < owned.length; i++) {
      const p = owned[i];
      const sc = aiComputeProvinceBuildingRoi(p, bType, n, st);
      if (sc > bestScore) {
        bestScore = sc;
        bestType = bType;
        bestProv = p;
      }
    }
  }

  if (bestType && bestProv && aiSafeSpendGold(n, AI_BUILDING_COSTS[bestType])) {
    if (!bestProv.buildings) bestProv.buildings = {};
    bestProv.buildings[bestType] = (bestProv.buildings[bestType] || 0) + 1;
    if (bestType === 'factory' || bestType === 'oilRefinery') {
      bestProv.econ = (bestProv.econ || 0) + 200;
    }
  }
}

// ============================================================================
// SUBSYSTEM N: AI DIPLOMATIC STANDING, STALE NAPs & ALLIANCE TRUST
// ============================================================================

function aiEvaluateStaleNonAggression(nid, n, owned, st, personality) {
  if (!AI_CONFIG.enableAiDiplomacy || !n || !n.nap || n.nap.size === 0) return;
  if (n.wars.size > 0 || (st.army || 0) < 9000) return;
  if (Math.random() > 0.004 * personality.aggression) return;

  const napList = Array.from(n.nap);
  const targetId = aiRandChoice(napList);
  if (!targetId || targetId === state.playerId || !state.nations[targetId]) return;

  const tSt = typeof calcNationStats === 'function' ? calcNationStats(targetId) : { army: 1000 };
  if ((st.army || 0) > (tSt.army || 0) * 1.8) {
    n.nap.delete(targetId);
    if (state.nations[targetId].nap) state.nations[targetId].nap.delete(nid);
  }
}

// ============================================================================
// SUBSYSTEM Q: AI REGIONAL RIVALRY & HEGEMONY TRACKER
// ============================================================================
function aiIdentifyClosestRival(nid, n, owned) {
  if (!n || !owned || owned.length === 0) return null;
  const rivalCounts = {};

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    for (let j = 0; j < p.neighbors.length; j++) {
      const np = state.provinces[p.neighbors[j]];
      if (!np || np.isSea || np.owner === nid) continue;
      rivalCounts[np.owner] = (rivalCounts[np.owner] || 0) + 1;
    }
  }

  let topRival = null;
  let topScore = -Infinity;
  const keys = Object.keys(rivalCounts);
  for (let i = 0; i < keys.length; i++) {
    const rid = keys[i];
    if (n.allies && n.allies.has(rid)) continue;
    const score = rivalCounts[rid] * 15 + (n.wars && n.wars.has(rid) ? 100 : 0);
    if (score > topScore) {
      topScore = score;
      topRival = rid;
    }
  }
  return topRival;
}

function aiReactToSuperpowerRise(nid, n, owned, threatMap) {
  if (!n || !threatMap || n.wars.size > 0) return;
  const rivalId = aiIdentifyClosestRival(nid, n, owned);
  if (!rivalId) return;

  const threatVal = threatMap[rivalId] || 0;
  if (threatVal > 140 && (n.gold || 0) >= AI_BUILDING_COSTS.fort + 1000 && Math.random() < 0.25) {
    const borderProv = owned.find(p =>
      ((p.buildings && p.buildings.fort) || 0) < 2 &&
      p.neighbors.some(ni => state.provinces[ni] && state.provinces[ni].owner === rivalId)
    );
    if (borderProv && aiSafeSpendGold(n, AI_BUILDING_COSTS.fort)) {
      if (!borderProv.buildings) borderProv.buildings = {};
      borderProv.buildings.fort = (borderProv.buildings.fort || 0) + 1;
    }
  }
}

// ============================================================================
// SUBSYSTEM R: AI EMERGENCY HOMELAND DEFENSE & MOBILIZATION
// ============================================================================
function aiTriggerHomelandDefenseProtocol(nid, n, owned) {
  if (!n || !n.wars || n.wars.size === 0) return false;
  if ((n.gold || 0) < 2800) return false;

  const cap = n.capitalIdx !== null ? state.provinces[n.capitalIdx] : null;
  if (!cap || cap.owner !== nid) return false;

  const threat = aiComputeLocalEnemyThreat(cap, n);
  if (threat <= (cap.troops || 0) * 1.1) return false;

  const maxDraft = Math.min(1800, Math.floor((cap.pop || 0) * 0.03), Math.floor((n.gold || 0) / 4));
  if (maxDraft >= 300 && aiSafeSpendGold(n, maxDraft * 4)) {
    cap.pop = Math.max(1000, (cap.pop || 0) - maxDraft);
    cap.troops = (cap.troops || 0) + maxDraft;
    return true;
  }
  return false;
}

function aiConvertSurplusGoldToBorderDefense(nid, n, owned) {
  if (!n || (n.gold || 0) < 22000 || n.wars.size === 0) return;
  const frontProvs = owned.filter(p => aiIsWarFrontProvince(p, n));
  if (frontProvs.length === 0) return;

  frontProvs.sort((a, b) => (a.troops || 0) - (b.troops || 0));
  const weakest = frontProvs[0];
  const amt = Math.min(2000, Math.floor((weakest.pop || 0) * 0.03));
  if (amt >= 250 && aiSafeSpendGold(n, amt * 4)) {
    weakest.pop = Math.max(1000, (weakest.pop || 0) - amt);
    weakest.troops = (weakest.troops || 0) + amt;
  }
}

// ============================================================================
// SUBSYSTEM S: AI NAVAL SUPREMACY & OVERSEAS PROTECTION
// ============================================================================
function aiProtectOverseasProvinces(nid, n, owned, aiMarches, movesObj) {
  if (!AI_CONFIG.enableAiNavalOps || !n.wars || n.wars.size === 0) return;
  if (movesObj.count >= AI_CONFIG.maxMovesPerNationPerTurn) return;

  for (let i = 0; i < state.seaZones.length && movesObj.count < AI_CONFIG.maxMovesPerNationPerTurn; i++) {
    const sz = state.seaZones[i];
    if (!sz || !sz.fleets || !(sz.fleets[nid] > 400)) continue;

    // Check if an enemy fleet is in an adjacent sea zone and engage if stronger
    const nbs = aiGetProvinceNeighbors(sz);
    const enemySea = nbs.find(np =>
      np.isSea &&
      np.fleets &&
      Object.keys(np.fleets).some(eid => n.wars.has(eid) && np.fleets[eid] > 0 && np.fleets[eid] < sz.fleets[nid] * 0.9)
    );
    if (enemySea) {
      movesObj.count++;
      aiRuntimeMemory.combatStats.totalAiMovesQueued++;
      aiMarches.push({
        fromIdx: sz.idx,
        toIdx: enemySea.idx,
        troops: sz.fleets[nid],
        owner: nid,
        involvesPlayer: Boolean(enemySea.fleets && enemySea.fleets[state.playerId] > 0)
      });
    }
  }
}

// ============================================================================
// SUBSYSTEM T: AI STABILITY, ASSIMILATION & POST-WAR RECOVERY
// ============================================================================
function aiAssimilateAndStabilizeProvinces(nid, n, owned) {
  if (!n || (n.gold || 0) < 3500 || Math.random() > 0.3) return;

  const unstable = owned.find(p => (p.stability !== undefined && p.stability < 65) || (p.unrest || 0) >= 18);
  if (!unstable) return;

  if (aiSafeSpendGold(n, 1800)) {
    unstable.unrest = Math.max(0, (unstable.unrest || 0) - 14);
    if (unstable.stability !== undefined) {
      unstable.stability = Math.min(100, unstable.stability + 18);
    }
  }
}

function aiRepairPostWarEconomy(nid, n, owned) {
  if (!n || n.wars.size > 0 || (n.gold || 0) < 9000 || Math.random() > 0.22) return;
  const damaged = owned.find(p => (p.econ || 0) < 900 && (p.infra || 1) < 3);
  if (!damaged) return;
  if (aiSafeSpendGold(n, 4500)) {
    damaged.econ = (damaged.econ || 0) + 180;
    damaged.infra = Math.min(5, (damaged.infra || 1) + 1);
  }
}

// ============================================================================
// SUBSYSTEM U: COMBINED ARMS, VETERANCY & PEACE REPARATIONS
// ============================================================================

function aiUpdateNationPrestige(nid, wonBattle) {
  const n = state.nations[nid];
  if (!n) return;
  if (typeof n.prestige !== 'number') n.prestige = 10;
  n.prestige = aiClamp(n.prestige + (wonBattle ? 2 : -1), 0, 500);
}

// ============================================================================
// SUBSYSTEM X: AI ECONOMIC MATRIX & BUDGET ALLOCATION
// ============================================================================


function aiBalanceBudgetAndArmySize(nid, n, owned, st) {
  if (!n || !st) return;
  const maxSustainableArmy = Math.max(3000, Math.round((st.income || 1000) * 6.5));
  if ((st.army || 0) > maxSustainableArmy && n.wars.size === 0) {
    // AI avoids over-recruiting during peacetime when army upkeep exceeds income
    aiRuntimeMemory.buildCooldowns[nid] = (state.turn || 0) + 2;
  }
}

// ============================================================================
// SUBSYSTEM Y: AI DIPLOMATIC SCORER & TREATY NEGOTIATOR
// ============================================================================
function aiScoreAllianceCandidate(nid, otherId) {
  const n = state.nations[nid];
  const o = state.nations[otherId];
  if (!n || !o || nid === otherId) return -999;
  if (n.wars && n.wars.has(otherId)) return -999;

  let score = 0;
  if (n.ideology === o.ideology) score += 35;
  if (n.nap && n.nap.has(otherId)) score += 20;

  // Common enemies boost alliance desirability
  if (n.wars && o.wars) {
    n.wars.forEach(wId => {
      if (o.wars.has(wId)) score += 65;
    });
  }
  return score;
}


function aiEvaluateAllianceUpgrades(nid, n, owned) {
  if (!AI_CONFIG.enableAiDiplomacy || !n || !n.nap || n.nap.size === 0) return;
  if ((n.allies ? n.allies.size : 0) >= 2 || Math.random() > 0.008) return;

  const napList = Array.from(n.nap);
  for (let i = 0; i < napList.length; i++) {
    const pid = napList[i];
    if (pid === state.playerId || !state.nations[pid]) continue;
    if (aiScoreAllianceCandidate(nid, pid) >= 50) {
      if (!n.allies) n.allies = new Set();
      if (!state.nations[pid].allies) state.nations[pid].allies = new Set();
      n.allies.add(pid);
      state.nations[pid].allies.add(nid);
      break;
    }
  }
}

// ============================================================================
// SUBSYSTEM AB: AI ECONOMY, CULTURE & CORE INVESTMENT
// ============================================================================
function aiInvestInCoreEconomy(nid, n, owned, personality) {
  if (!n || n.wars.size > 0 || (n.gold || 0) < 14000) return false;
  if (Math.random() > 0.25 * personality.econWeight) return false;

  const sorted = owned.slice().sort((a, b) => (b.econ || 0) - (a.econ || 0));
  const target = sorted[0];
  if (!target) return false;
  if (!aiSafeSpendGold(n, 4200)) return false;

  target.econ = (target.econ || 0) + 220;
  return true;
}

function aiInvestInCultureAndTech(nid, n, owned) {
  if (!n || n.wars.size > 0 || (n.gold || 0) < 16000 || Math.random() > 0.14) return false;
  if (!aiSafeSpendGold(n, 5000)) return false;

  n.culturePts = (n.culturePts || 0) + 50;
  n.sciencePoints = (n.sciencePoints || 0) + 1;
  return true;
}

function aiHoldStabilityFestival(nid, n, owned) {
  if (!n || (n.gold || 0) < 5000 || Math.random() > 0.22) return false;
  const unrested = owned.find(p => (p.unrest || 0) >= 20);
  if (!unrested) return false;
  if (!aiSafeSpendGold(n, 2500)) return false;

  unrested.unrest = Math.max(0, (unrested.unrest || 0) - 16);
  return true;
}

// ============================================================================
// SUBSYSTEM AD: GARRISON FLOOR PROTECTION & POST-DEFEAT RECOVERY
// ============================================================================
function aiEnforceCapitalGarrisonFloor(nid, n) {
  if (!n || n.capitalIdx === null) return;
  const cap = state.provinces[n.capitalIdx];
  if (!cap || cap.owner !== nid) return;
  if ((cap.troops || 0) < 300 && (n.gold || 0) >= 1600 && (cap.pop || 0) > 5000) {
    if (aiSafeSpendGold(n, 1200)) {
      cap.pop -= 300;
      cap.troops = (cap.troops || 0) + 300;
    }
  }
}

function aiRecoverFromHeavyDefeat(nid, n, owned) {
  if (!n || !owned || owned.length === 0) return;
  const totalTroops = owned.reduce((s, p) => s + (p.troops || 0), 0);
  if (totalTroops < 800 && (n.gold || 0) >= 2000) {
    const cap = (n.capitalIdx !== null && state.provinces[n.capitalIdx]?.owner === nid)
      ? state.provinces[n.capitalIdx]
      : owned[0];
    const amt = Math.min(800, Math.floor((n.gold || 0) / 4));
    if (cap && amt >= 200 && aiSafeSpendGold(n, amt * 4)) {
      cap.troops = (cap.troops || 0) + amt;
    }
  }
}

// ============================================================================
// SUBSYSTEM AF: AI COUNTER-ATTACK & FRONTLINE RESERVE ENGINE
// ============================================================================
function aiDetectBreachedBorders(nid, n, owned) {
  const vulnerable = [];
  if (!n || !n.wars || n.wars.size === 0) return vulnerable;

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if (!aiIsWarFrontProvince(p, n)) continue;
    const threat = aiComputeLocalEnemyThreat(p, n);
    if (threat > (p.troops || 0) * 1.4) {
      vulnerable.push({ prov: p, threat, deficit: threat - (p.troops || 0) });
    }
  }
  vulnerable.sort((a, b) => b.deficit - a.deficit);
  return vulnerable;
}

function aiLaunchCounterAttack(nid, n, owned, aiMarches, movesObj) {
  if (!n || !n.wars || n.wars.size === 0) return;
  if (movesObj.count >= AI_CONFIG.maxMovesPerNationPerTurn) return;

  const breached = aiDetectBreachedBorders(nid, n, owned);
  if (breached.length === 0) return;

  const topBreach = breached[0].prov;
  const nbs = aiGetProvinceNeighbors(topBreach);
  for (let i = 0; i < nbs.length && movesObj.count < AI_CONFIG.maxMovesPerNationPerTurn; i++) {
    const helper = nbs[i];
    if (!helper.isSea && helper.owner === nid && (helper.troops || 0) > 1200) {
      const sendAmt = Math.floor(helper.troops * 0.6);
      movesObj.count++;
      aiRuntimeMemory.combatStats.totalAiMovesQueued++;
      aiMarches.push({
        fromIdx: helper.idx,
        toIdx: topBreach.idx,
        troops: sendAmt,
        owner: nid,
        involvesPlayer: false
      });
      break;
    }
  }
}

// ============================================================================
// SUBSYSTEM AG: AI RESOURCE SHORTAGE & DEFICIT ADAPTATION
// ============================================================================
function aiAdaptToOilShortage(nid, n, owned) {
  if (!n || (n.oil || 0) >= 30) return false;
  const oilSite = owned.find(p => (p.resource === 'oil' || p.oil > 0) && ((p.buildings && p.buildings.oilRefinery) || 0) < 3);
  if (oilSite && (n.gold || 0) >= AI_BUILDING_COSTS.oilRefinery + 1000) {
    if (aiSafeSpendGold(n, AI_BUILDING_COSTS.oilRefinery)) {
      if (!oilSite.buildings) oilSite.buildings = {};
      oilSite.buildings.oilRefinery = (oilSite.buildings.oilRefinery || 0) + 1;
      return true;
    }
  }
  return false;
}

function aiAdaptToGoldDeficit(nid, n, owned) {
  if (!n || (n.gold || 0) >= 1200) return;
  n.taxRate = 28;
  if (n.rations === 'double') n.rations = 'normal';
}

// ============================================================================
// SUBSYSTEM AH: AI IDEOLOGY-DRIVEN BEHAVIOUR RULES
// ============================================================================
const AI_IDEOLOGY_RULES = {
  democracy: {
    id: 'democracy',
    warThresholdMult: 1.35,
    econPriority: 1.4,
    allianceTendency: 1.5
  },
  monarchy: {
    id: 'monarchy',
    warThresholdMult: 1.05,
    econPriority: 1.1,
    allianceTendency: 1.15
  },
  republic: {
    id: 'republic',
    warThresholdMult: 1.15,
    econPriority: 1.25,
    allianceTendency: 1.25
  },
  communism: {
    id: 'communism',
    warThresholdMult: 0.9,
    econPriority: 1.15,
    allianceTendency: 0.9
  },
  fascism: {
    id: 'fascism',
    warThresholdMult: 0.72,
    econPriority: 0.85,
    allianceTendency: 0.65
  }
};

function aiGetIdeologyRule(n) {
  const key = (n && n.ideology) || 'republic';
  return AI_IDEOLOGY_RULES[key] || AI_IDEOLOGY_RULES.republic;
}

function aiApplyIdeologyBehavior(nid, n, owned, st) {
  const rule = aiGetIdeologyRule(n);
  if (rule.id === 'democracy' && n.wars.size === 0 && (n.gold || 0) > 13000 && Math.random() < 0.22) {
    const p = owned[Math.floor(Math.random() * owned.length)];
    if (p && ((p.buildings && p.buildings.factory) || 0) < 2 && aiSafeSpendGold(n, AI_BUILDING_COSTS.factory)) {
      if (!p.buildings) p.buildings = {};
      p.buildings.factory = (p.buildings.factory || 0) + 1;
      p.econ = (p.econ || 0) + 240;
    }
  } else if (rule.id === 'fascism' && (n.gold || 0) > 5500 && Math.random() < 0.35) {
    const border = owned.find(p => aiIsBorderProvince(p, nid) && (p.pop || 0) > 8000);
    if (border && aiSafeSpendGold(n, 2400)) {
      border.pop -= 600;
      border.troops = (border.troops || 0) + 600;
    }
  }
}

// ============================================================================
// SUBSYSTEM AI: COASTAL LANDING & SEA CONTROL SCORING
// ============================================================================

function aiFindBestCoastalLandingTarget(sz, nid, n) {
  if (!sz || !sz.isSea || !n || !n.wars) return null;
  const nbs = aiGetProvinceNeighbors(sz);
  const targets = nbs.filter(np => !np.isSea && n.wars.has(np.owner));
  if (targets.length === 0) return null;
  targets.sort((a, b) => (a.troops || 0) - (b.troops || 0));
  return targets[0];
}

// ============================================================================
// SUBSYSTEM AJ: WAR-SCORE BALANCE & PER-NATION COMBAT TELEMETRY
// ============================================================================
const aiNationCombatTelemetry = {};

function aiRecordNationCombatResult(nid, won, troopsDelta) {
  if (!nid) return;
  if (!aiNationCombatTelemetry[nid]) {
    aiNationCombatTelemetry[nid] = {
      battles: 0,
      wins: 0,
      losses: 0,
      troopsLost: 0
    };
  }
  const rec = aiNationCombatTelemetry[nid];
  rec.battles++;
  if (won) rec.wins++;
  else rec.losses++;
  if (troopsDelta > 0) rec.troopsLost += troopsDelta;
}


function aiComputeWarScoreBalance(nid, enemyId) {
  const n = state.nations[nid];
  const e = state.nations[enemyId];
  if (!n || !e) return 0;
  const myScore = (n.warScore && n.warScore[enemyId]) || 0;
  const enemyScore = (e.warScore && e.warScore[nid]) || 0;
  return myScore - enemyScore;
}

// ============================================================================
// SHARED EXTENDED AI HELPERS (SEA ACCESS, ENEMY COUNTS & SAFE MARCH QUEUE)
// ============================================================================
function aiHasSeaAccess(p) {
  if (!p || p.isSea) return false;
  const nbs = aiGetProvinceNeighbors(p);
  for (let i = 0; i < nbs.length; i++) {
    if (nbs[i] && nbs[i].isSea) return true;
  }
  return false;
}

function aiCountEnemyNeighbors(p, nid) {
  if (!p || p.isSea || !nid) return 0;
  const n = state.nations[nid];
  if (!n || !n.wars) return 0;
  let count = 0;
  const nbs = aiGetProvinceNeighbors(p);
  for (let i = 0; i < nbs.length; i++) {
    const np = nbs[i];
    if (np && !np.isSea && np.owner && n.wars.has(np.owner)) {
      count++;
    }
  }
  return count;
}

function aiQueueMarchIfValid(nid, fromIdx, toIdx, amount, aiMarches, movesObj) {
  if (!aiMarches || !movesObj || amount <= 0) return false;
  const fromP = state.provinces[fromIdx];
  const toP = state.provinces[toIdx];
  if (!fromP || !toP) return false;
  if (fromP.isSea) {
    const avail = (fromP.fleets && fromP.fleets[nid]) || 0;
    if (avail < amount + 100) return false;
    fromP.fleets[nid] -= amount;
  } else {
    if (fromP.owner !== nid || (fromP.troops || 0) < amount + 400) return false;
    fromP.troops -= amount;
  }
  aiMarches.push({ fromIdx, toIdx, amount, owner: nid, alreadyDeducted: true, involvesPlayer: (toP.owner === state.playerId) });
  movesObj.count++;
  if (aiRuntimeMemory && aiRuntimeMemory.combatStats) {
    aiRuntimeMemory.combatStats.totalAiMovesQueued++;
  }
  return true;
}

// ============================================================================
// SUBSYSTEM AK: MULTI-TURN STRATEGIC CAMPAIGN PLANNER
// ============================================================================
const AI_CAMPAIGN_MODES = {
  CONSOLIDATE_CORE: {
    id: 'CONSOLIDATE_CORE',
    minTurns: 3,
    maxTurns: 7,
    offenseBias: 0.75,
    defenseBias: 1.35,
    econBias: 1.4
  },
  SEIZE_OIL_CORRIDOR: {
    id: 'SEIZE_OIL_CORRIDOR',
    minTurns: 4,
    maxTurns: 9,
    offenseBias: 1.35,
    defenseBias: 0.9,
    econBias: 1.0
  },
  ENCIRCLE_RIVAL: {
    id: 'ENCIRCLE_RIVAL',
    minTurns: 4,
    maxTurns: 10,
    offenseBias: 1.45,
    defenseBias: 0.85,
    econBias: 0.85
  },
  MARITIME_DOMINION: {
    id: 'MARITIME_DOMINION',
    minTurns: 5,
    maxTurns: 10,
    offenseBias: 1.15,
    defenseBias: 1.05,
    econBias: 1.15
  },
  DEFEND_HOMELAND: {
    id: 'DEFEND_HOMELAND',
    minTurns: 2,
    maxTurns: 6,
    offenseBias: 0.55,
    defenseBias: 1.65,
    econBias: 0.95
  }
};

const aiCampaignPlans = {};

function aiGetCampaignPlan(nid) {
  if (!aiCampaignPlans[nid]) {
    aiCampaignPlans[nid] = {
      mode: 'CONSOLIDATE_CORE',
      targetNationId: null,
      targetProvinces: [],
      turnsRemaining: 0,
      startedTurn: 0,
      capturesAchieved: 0
    };
  }
  return aiCampaignPlans[nid];
}

function aiSelectCampaignMode(nid, n, owned, threatMap, st) {
  const plan = aiGetCampaignPlan(nid);
  if (plan.turnsRemaining > 0 && plan.mode) {
    plan.turnsRemaining--;
    return plan;
  }

  let maxThreatId = null;
  let maxThreatScore = 0;
  for (const otherId in threatMap) {
    if (threatMap[otherId] > maxThreatScore) {
      maxThreatScore = threatMap[otherId];
      maxThreatId = otherId;
    }
  }

  const totalTroops = aiGetNationTotalTroops(nid);
  const coastalCount = owned.filter(p => aiHasSeaAccess(p)).length;
  const oilCount = owned.filter(p => (p.oil || 0) > 0 || (p.buildings && p.buildings.oilRefinery > 0)).length;

  let chosenMode = 'CONSOLIDATE_CORE';
  let targetId = maxThreatId;

  if (n.wars && n.wars.size > 0) {
    const enemyCapThreat = owned.some(p => p.idx === n.capitalIdx && aiCountEnemyNeighbors(p, nid) > 0);
    if (enemyCapThreat || maxThreatScore > 180) {
      chosenMode = 'DEFEND_HOMELAND';
    } else if (oilCount === 0 && totalTroops > 18000) {
      chosenMode = 'SEIZE_OIL_CORRIDOR';
    } else {
      chosenMode = 'ENCIRCLE_RIVAL';
    }
  } else if (coastalCount >= 2 && (n.gold || 0) > 9000 && Math.random() < 0.35) {
    chosenMode = 'MARITIME_DOMINION';
  } else if (oilCount === 0 && (n.gold || 0) > 7000 && totalTroops > 22000) {
    chosenMode = 'SEIZE_OIL_CORRIDOR';
  } else if (maxThreatScore > 130) {
    chosenMode = 'DEFEND_HOMELAND';
  }

  const def = AI_CAMPAIGN_MODES[chosenMode] || AI_CAMPAIGN_MODES.CONSOLIDATE_CORE;
  const span = def.minTurns + Math.floor(Math.random() * (def.maxTurns - def.minTurns + 1));

  const targetProvs = [];
  if (targetId && state.provinces) {
    for (let i = 0; i < state.provinces.length; i++) {
      const tp = state.provinces[i];
      if (!tp || tp.isSea || tp.owner !== targetId) continue;
      if (chosenMode === 'SEIZE_OIL_CORRIDOR' && (tp.oil || 0) > 0) {
        targetProvs.push(tp.idx);
      } else if (chosenMode === 'MARITIME_DOMINION' && aiHasSeaAccess(tp)) {
        targetProvs.push(tp.idx);
      } else if (targetProvs.length < 4 && aiIsBorderProvince(tp, targetId)) {
        targetProvs.push(tp.idx);
      }
    }
  }

  plan.mode = chosenMode;
  plan.targetNationId = targetId;
  plan.targetProvinces = targetProvs;
  plan.turnsRemaining = span;
  plan.startedTurn = (st && st.turn) || 0;
  plan.capturesAchieved = 0;
  return plan;
}

function aiExecuteCampaignDirective(nid, n, owned, plan, aiMarches, movesObj) {
  if (!plan || !n) return;
  if (plan.mode === 'CONSOLIDATE_CORE') {
    if ((n.gold || 0) > 8500 && owned.length > 0) {
      const core = owned.find(p => p.idx === n.capitalIdx) || owned[0];
      if (core && (!core.buildings || (core.buildings.factory || 0) < 3)) {
        if (aiSafeSpendGold(n, AI_BUILDING_COSTS.factory)) {
          if (!core.buildings) core.buildings = {};
          core.buildings.factory = (core.buildings.factory || 0) + 1;
          core.econ = (core.econ || 0) + 250;
        }
      }
    }
    return;
  }

  if (plan.mode === 'DEFEND_HOMELAND' && n.capitalIdx != null) {
    const cap = state.provinces[n.capitalIdx];
    if (cap && cap.owner === nid && (cap.troops || 0) < 9000) {
      const donors = owned.filter(p => p.idx !== cap.idx && (p.troops || 0) > 5500 && !aiIsBorderProvince(p, nid));
      for (let i = 0; i < donors.length && i < 2; i++) {
        const d = donors[i];
        const path = aiFindFriendlyBridgeStep(d.idx, cap.idx, nid);
        if (path != null) {
          const sendAmt = Math.floor((d.troops - 2500) * 0.55);
          if (sendAmt > 800) {
            aiQueueMarchIfValid(nid, d.idx, path, sendAmt, aiMarches, movesObj);
          }
        }
      }
    }
    return;
  }

  if ((plan.mode === 'SEIZE_OIL_CORRIDOR' || plan.mode === 'ENCIRCLE_RIVAL') && n.wars && n.wars.size > 0) {
    for (let i = 0; i < plan.targetProvinces.length; i++) {
      const tIdx = plan.targetProvinces[i];
      const tp = state.provinces[tIdx];
      if (!tp || tp.isSea || !n.wars.has(tp.owner)) continue;
      const nbs = aiGetProvinceNeighbors(tp);
      const attackers = nbs.filter(np => !np.isSea && np.owner === nid && (np.troops || 0) > (tp.troops || 0) * 1.15 + 1500);
      for (let j = 0; j < attackers.length && j < 2; j++) {
        const src = attackers[j];
        const sendAmt = Math.floor((src.troops - 1200) * 0.65);
        if (sendAmt > 900) {
          aiQueueMarchIfValid(nid, src.idx, tp.idx, sendAmt, aiMarches, movesObj);
        }
      }
    }
  }
}

function aiFindFriendlyBridgeStep(fromIdx, toIdx, nid) {
  const fromP = state.provinces[fromIdx];
  const toP = state.provinces[toIdx];
  if (!fromP || !toP) return null;
  if (fromP.neighbors && fromP.neighbors.includes(toIdx)) return toIdx;

  const visited = new Set([fromIdx]);
  const queue = [];
  const startNbs = fromP.neighbors || [];
  for (let i = 0; i < startNbs.length; i++) {
    const nb = state.provinces[startNbs[i]];
    if (nb && !nb.isSea && nb.owner === nid) {
      visited.add(nb.idx);
      queue.push({ idx: nb.idx, firstStep: nb.idx });
    }
  }
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.idx === toIdx) return cur.firstStep;
    const cp = state.provinces[cur.idx];
    const nbs = (cp && cp.neighbors) || [];
    for (let i = 0; i < nbs.length; i++) {
      const nIdx = nbs[i];
      if (visited.has(nIdx)) continue;
      const np = state.provinces[nIdx];
      if (np && !np.isSea && np.owner === nid) {
        visited.add(nIdx);
        queue.push({ idx: nIdx, firstStep: cur.firstStep });
      }
    }
  }
  return null;
}

// ============================================================================
// SUBSYSTEM AL: ECONOMIC SANCTIONS, TRADE EMBARGOES & RESOURCE DENIAL
// ============================================================================
const aiActiveEmbargoes = {};

function aiSetEmbargo(issuerId, targetId, active) {
  if (!aiActiveEmbargoes[issuerId]) aiActiveEmbargoes[issuerId] = new Set();
  if (active) aiActiveEmbargoes[issuerId].add(targetId);
  else aiActiveEmbargoes[issuerId].delete(targetId);
}

function aiIsEmbargoedBy(targetId, issuerId) {
  return !!(aiActiveEmbargoes[issuerId] && aiActiveEmbargoes[issuerId].has(targetId));
}

function aiEvaluateTradeSanctions(nid, n, threatMap) {
  if (!n) return;
  if (!aiActiveEmbargoes[nid]) aiActiveEmbargoes[nid] = new Set();

  for (const otherId in threatMap) {
    const threat = threatMap[otherId] || 0;
    const isAtWar = n.wars && n.wars.has(otherId);
    const isAlly = n.allies && n.allies.has(otherId);
    if (isAlly) {
      aiSetEmbargo(nid, otherId, false);
      continue;
    }
    if (isAtWar || threat >= 150) {
      aiSetEmbargo(nid, otherId, true);
    } else if (threat < 70 && Math.random() < 0.25) {
      aiSetEmbargo(nid, otherId, false);
    }
  }
}

function aiComputeEconomicDenialTargets(nid, n) {
  const targets = [];
  if (!n || !n.wars || n.wars.size === 0) return targets;

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || !n.wars.has(p.owner)) continue;
    let denialScore = 0;
    if ((p.oil || 0) > 0) denialScore += 90;
    if (p.buildings) {
      denialScore += (p.buildings.factory || 0) * 45;
      denialScore += (p.buildings.oilRefinery || 0) * 70;
      denialScore += (p.buildings.port || 0) * 50;
      denialScore += (p.buildings.university || 0) * 30;
    }
    if (denialScore > 0) {
      targets.push({ idx: p.idx, score: denialScore, troops: p.troops || 0 });
    }
  }
  targets.sort((a, b) => (b.score / Math.max(500, b.troops)) - (a.score / Math.max(500, a.troops)));
  return targets;
}

function aiExecuteResourceDenialStrikes(nid, n, owned, aiMarches, movesObj) {
  const targets = aiComputeEconomicDenialTargets(nid, n);
  if (targets.length === 0) return;

  let launched = 0;
  for (let i = 0; i < targets.length && launched < 2; i++) {
    const t = targets[i];
    const tp = state.provinces[t.idx];
    if (!tp) continue;
    const nbs = aiGetProvinceNeighbors(tp);
    for (let j = 0; j < nbs.length; j++) {
      const src = nbs[j];
      if (!src.isSea && src.owner === nid && (src.troops || 0) > (tp.troops || 0) * 1.2 + 1400) {
        const sendAmt = Math.floor((src.troops - 1100) * 0.62);
        if (sendAmt > 800 && aiQueueMarchIfValid(nid, src.idx, tp.idx, sendAmt, aiMarches, movesObj)) {
          launched++;
          break;
        }
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM AM: AMPHIBIOUS MULTI-WAVE INVASION PLANNER
// ============================================================================
const aiAmphibiousOperations = {};

function aiPlanAmphibiousWaves(nid, n, owned, personality, aiMarches, movesObj) {
  if (!n || !n.wars || n.wars.size === 0) return;
  const coastalOwned = owned.filter(p => aiHasSeaAccess(p));
  if (coastalOwned.length === 0) return;

  if (!aiAmphibiousOperations[nid]) {
    aiAmphibiousOperations[nid] = {
      stagingProvinceIdx: null,
      targetSeaIdx: null,
      targetLandingIdx: null,
      waveCount: 0,
      cooldown: 0
    };
  }
  const op = aiAmphibiousOperations[nid];
  if (op.cooldown > 0) {
    op.cooldown--;
    return;
  }

  let bestStaging = null;
  let bestSea = null;
  let bestLanding = null;
  let bestScore = -Infinity;

  for (let i = 0; i < coastalOwned.length; i++) {
    const cp = coastalOwned[i];
    if ((cp.troops || 0) < 4200) continue;
    const nbs = aiGetProvinceNeighbors(cp);
    for (let j = 0; j < nbs.length; j++) {
      const sz = nbs[j];
      if (!sz.isSea) continue;
      const myFleet = (sz.fleets && sz.fleets[nid]) || 0;
      const enemyFleet = aiGetEnemyFleetStrengthInSea(sz, nid, n);
      if (myFleet < enemyFleet + 500) continue;

      const landingTarget = aiFindBestCoastalLandingTarget(sz, nid, n);
      if (!landingTarget) continue;

      const score = (cp.troops || 0) - (landingTarget.troops || 0) * 1.1 + myFleet * 0.25;
      if (score > bestScore) {
        bestScore = score;
        bestStaging = cp;
        bestSea = sz;
        bestLanding = landingTarget;
      }
    }
  }

  if (bestStaging && bestSea && bestLanding && bestScore > 1500) {
    const waveTroops = Math.floor((bestStaging.troops - 1800) * 0.6);
    if (waveTroops >= 1400) {
      if (aiQueueMarchIfValid(nid, bestStaging.idx, bestSea.idx, waveTroops, aiMarches, movesObj)) {
        op.stagingProvinceIdx = bestStaging.idx;
        op.targetSeaIdx = bestSea.idx;
        op.targetLandingIdx = bestLanding.idx;
        op.waveCount++;
        op.cooldown = 2;
      }
    }
  }
}

function aiGetEnemyFleetStrengthInSea(sz, nid, n) {
  if (!sz || !sz.fleets || !n || !n.wars) return 0;
  let total = 0;
  for (const ownerId in sz.fleets) {
    if (ownerId !== nid && n.wars.has(ownerId)) {
      total += sz.fleets[ownerId] || 0;
    }
  }
  return total;
}

function aiReinforceCoastalBeachhead(nid, n, owned, aiMarches, movesObj) {
  if (!n || !n.wars || n.wars.size === 0) return;
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if (!aiHasSeaAccess(p)) continue;
    const enemyNeighbors = aiCountEnemyNeighbors(p, nid);
    if (enemyNeighbors > 0 && (p.troops || 0) < 3500) {
      const nbs = aiGetProvinceNeighbors(p);
      for (let j = 0; j < nbs.length; j++) {
        const sz = nbs[j];
        if (!sz.isSea) continue;
        const myFleet = (sz.fleets && sz.fleets[nid]) || 0;
        if (myFleet > 2600) {
          const reinforceAmt = Math.min(2400, Math.floor(myFleet * 0.4));
          if (reinforceAmt > 700) {
            aiQueueMarchIfValid(nid, sz.idx, p.idx, reinforceAmt, aiMarches, movesObj);
            break;
          }
        }
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM AN: COMBAT MORALE, FATIGUE & SUPPLY CUTOFF SIMULATION
// ============================================================================
const aiProvinceCombatState = {};

function aiGetProvinceCombatState(pIdx) {
  if (!aiProvinceCombatState[pIdx]) {
    aiProvinceCombatState[pIdx] = {
      morale: 1.0,
      siegeFatigue: 0,
      lastBattleTurn: -1,
      isolated: false
    };
  }
  return aiProvinceCombatState[pIdx];
}

function aiCheckProvinceSupplyIsolation(p, ownerId) {
  if (!p || p.isSea || !ownerId) return false;
  const nbs = aiGetProvinceNeighbors(p);
  for (let i = 0; i < nbs.length; i++) {
    const np = nbs[i];
    if (!np.isSea && np.owner === ownerId) return false;
    if (np.isSea && np.fleets && (np.fleets[ownerId] || 0) > 400) return false;
  }
  const n = state.nations[ownerId];
  if (n && n.capitalIdx === p.idx) return false;
  return true;
}

function aiUpdateCombatMoraleAndSupply(nid, n, owned, st) {
  const curTurn = (st && st.turn) || 0;
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const cs = aiGetProvinceCombatState(p.idx);
    cs.isolated = aiCheckProvinceSupplyIsolation(p, nid);

    if (cs.isolated) {
      cs.morale = Math.max(0.55, cs.morale - 0.08);
      if ((p.troops || 0) > 600) {
        p.troops = Math.max(400, Math.floor(p.troops * 0.94));
      }
    } else {
      const recovery = (n.wars && n.wars.size > 0) ? 0.03 : 0.07;
      cs.morale = Math.min(1.15, cs.morale + recovery);
    }

    if (curTurn - cs.lastBattleTurn > 2 && cs.siegeFatigue > 0) {
      cs.siegeFatigue = Math.max(0, cs.siegeFatigue - 1);
    }
  }
}


function aiRecordProvinceBattleFatigue(pIdx, attackerWon) {
  const cs = aiGetProvinceCombatState(pIdx);
  cs.lastBattleTurn = (state && state.turn) || 0;
  cs.siegeFatigue = Math.min(5, cs.siegeFatigue + 1);
  if (attackerWon) {
    cs.morale = 0.85;
  } else {
    cs.morale = Math.min(1.15, cs.morale + 0.05);
  }
}

// ============================================================================
// SUBSYSTEM AO: AI PEACE TREATIES, WAR REPARATIONS & TRUCE COOLDOWNS
// ============================================================================
const aiPeaceCooldowns = {};

function aiSetPeaceCooldown(nA, nB, turns) {
  const key = nA < nB ? `${nA}|${nB}` : `${nB}|${nA}`;
  aiPeaceCooldowns[key] = ((state && state.turn) || 0) + turns;
}


function aiEvaluateWarReparationsAndPeace(nid, n, owned, st) {
  if (!n || !n.wars || n.wars.size === 0) return;
  const curTurn = (st && st.turn) || 0;
  const myTroops = aiGetNationTotalTroops(nid);
  const myExhaustion = n.warExhaustion || 0;

  const enemies = Array.from(n.wars);
  for (let i = 0; i < enemies.length; i++) {
    const eid = enemies[i];
    if (eid === state.playerId) continue;
    const en = state.nations[eid];
    if (!en) continue;

    const enemyTroops = aiGetNationTotalTroops(eid);
    const wsBalance = aiComputeWarScoreBalance(nid, eid);
    const enemyExhaustion = en.warExhaustion || 0;

    const shouldSignPeace =
      (myExhaustion > 65 && enemyExhaustion > 50) ||
      (wsBalance > 35 && enemyTroops < myTroops * 0.45 && Math.random() < 0.4) ||
      (myTroops < 3500 && enemyTroops > 14000 && Math.random() < 0.55);

    if (shouldSignPeace) {
      n.wars.delete(eid);
      if (en.wars) en.wars.delete(nid);

      if (wsBalance > 20 && (en.gold || 0) > 2500) {
        const rep = Math.min(4500, Math.floor(en.gold * 0.25));
        en.gold -= rep;
        n.gold = (n.gold || 0) + rep;
      } else if (wsBalance < -20 && (n.gold || 0) > 2500) {
        const rep = Math.min(4500, Math.floor(n.gold * 0.25));
        n.gold -= rep;
        en.gold = (en.gold || 0) + rep;
      }

      n.warExhaustion = Math.max(0, (n.warExhaustion || 0) - 25);
      en.warExhaustion = Math.max(0, (en.warExhaustion || 0) - 25);
      aiSetPeaceCooldown(nid, eid, 6);
      aiSetEmbargo(nid, eid, false);
      aiSetEmbargo(eid, nid, false);

      if (typeof addWarChronicle === 'function') {
        addWarChronicle('🕊️', 'معاهدة سلام', 'Peace Treaty', `وقّعت ${n.nameAr || n.name || nid} و${en.nameAr || en.name || eid} معاهدة سلام (الدور ${curTurn})`, `${n.name || nid} & ${en.name || eid} signed a peace treaty (Turn ${curTurn}).`);
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM AP: BORDER FORTIFICATION BELT & CHOKEPOINT ENGINEER
// ============================================================================
function aiScoreChokepointValue(p, nid) {
  if (!p || p.isSea) return 0;
  let score = 0;
  const nbs = aiGetProvinceNeighbors(p);
  let enemyAdj = 0;
  let friendlyAdj = 0;
  for (let i = 0; i < nbs.length; i++) {
    const np = nbs[i];
    if (np.isSea) continue;
    if (np.owner === nid) friendlyAdj++;
    else enemyAdj++;
  }
  if (enemyAdj > 0) score += enemyAdj * 35;
  if (friendlyAdj <= 2 && enemyAdj > 0) score += 45;
  const n = state.nations[nid];
  if (n && n.capitalIdx === p.idx) score += 80;
  if ((p.oil || 0) > 0) score += 50;
  return score;
}

function aiBuildFortificationBelt(nid, n, owned) {
  if (!n || (n.gold || 0) < 4200 || owned.length === 0) return;

  const borderProvs = owned
    .filter(p => aiIsBorderProvince(p, nid))
    .map(p => ({ p, score: aiScoreChokepointValue(p, nid) }))
    .sort((a, b) => b.score - a.score);

  for (let i = 0; i < borderProvs.length && i < 2; i++) {
    const { p } = borderProvs[i];
    if (!p.buildings) p.buildings = {};
    const fortLvl = p.buildings.fort || 0;
    const towerLvl = p.buildings.watchtower || 0;

    if (fortLvl < 2 && aiSafeSpendGold(n, AI_BUILDING_COSTS.fort)) {
      p.buildings.fort = fortLvl + 1;
      break;
    } else if (towerLvl < 1 && aiSafeSpendGold(n, AI_BUILDING_COSTS.watchtower)) {
      p.buildings.watchtower = towerLvl + 1;
      break;
    }
  }
}

// ============================================================================
// SUBSYSTEM AQ: INTELLIGENCE, RECONNAISSANCE & COUNTER-ESPIONAGE AI
// ============================================================================
const aiIntelReports = {};

function aiRunBorderReconnaissance(nid, n, owned) {
  if (!n || owned.length === 0) return null;
  const report = {
    highestEnemyStack: 0,
    vulnerableEnemyProvinceIdx: null,
    vulnerableEnemyTroops: Infinity,
    threatenedBorderProvinceIdx: null,
    threatRatio: 0
  };

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const nbs = aiGetProvinceNeighbors(p);
    let adjEnemyTroops = 0;
    for (let j = 0; j < nbs.length; j++) {
      const np = nbs[j];
      if (np.isSea || np.owner === nid) continue;
      const isHostile = (n.wars && n.wars.has(np.owner)) || !(n.allies && n.allies.has(np.owner));
      if (!isHostile) continue;

      const et = np.troops || 0;
      adjEnemyTroops += et;
      if (et > report.highestEnemyStack) report.highestEnemyStack = et;

      if (n.wars && n.wars.has(np.owner) && et < report.vulnerableEnemyTroops) {
        report.vulnerableEnemyTroops = et;
        report.vulnerableEnemyProvinceIdx = np.idx;
      }
    }
    const ratio = adjEnemyTroops / Math.max(500, p.troops || 0);
    if (ratio > report.threatRatio) {
      report.threatRatio = ratio;
      report.threatenedBorderProvinceIdx = p.idx;
    }
  }

  aiIntelReports[nid] = report;
  return report;
}

function aiRespondToReconAlerts(nid, n, report) {
  if (!n || !report || report.threatRatio < 1.65) return;
  if (report.threatenedBorderProvinceIdx == null) return;
  const p = state.provinces[report.threatenedBorderProvinceIdx];
  if (!p || p.owner !== nid) return;

  if ((n.gold || 0) > 3200 && (p.pop || 0) > 5000 && aiSafeSpendGold(n, 2200)) {
    const draft = Math.min(900, Math.floor(p.pop * 0.1));
    p.pop -= draft;
    p.troops = (p.troops || 0) + draft;
  }
}

// ============================================================================
// SUBSYSTEM AR: SCORCHED EARTH & STRATEGIC WITHDRAWAL PROTOCOL
// ============================================================================
function aiEvaluateStrategicWithdrawal(nid, n, owned, aiMarches, movesObj) {
  if (!n || !n.wars || n.wars.size === 0) return;
  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if (p.idx === n.capitalIdx) continue;
    const myTroops = p.troops || 0;
    if (myTroops < 1200) continue;

    const nbs = aiGetProvinceNeighbors(p);
    let maxHostileAdj = 0;
    let fallbackFriendly = null;

    for (let j = 0; j < nbs.length; j++) {
      const np = nbs[j];
      if (np.isSea) continue;
      if (n.wars.has(np.owner)) {
        if ((np.troops || 0) > maxHostileAdj) maxHostileAdj = np.troops || 0;
      } else if (np.owner === nid) {
        if (!fallbackFriendly || (np.buildings && np.buildings.fort) || np.idx === n.capitalIdx) {
          fallbackFriendly = np;
        }
      }
    }

    if (fallbackFriendly && maxHostileAdj > myTroops * 3.4) {
      const retreatAmt = Math.floor(myTroops * 0.72);
      if (retreatAmt > 700 && aiQueueMarchIfValid(nid, p.idx, fallbackFriendly.idx, retreatAmt, aiMarches, movesObj)) {
        if ((p.econ || 0) > 200) {
          p.econ = Math.max(100, Math.floor(p.econ * 0.85));
        }
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM AS: POST-BATTLE LOOT, VETERANCY & CHRONICLE HOOKS
// ============================================================================
const aiUnitVeterancy = {};

function aiGrantBattleVeterancy(nid, amount) {
  if (!nid) return;
  const cur = aiUnitVeterancy[nid] || 1.0;
  aiUnitVeterancy[nid] = Math.min(1.35, cur + amount);
}


function aiApplyPostBattleEffects(m, toP, attN, captured) {
  if (!m || !toP) return;
  const attId = m.owner;
  aiRecordProvinceBattleFatigue(toP.idx, captured);
  aiRecordNationCombatResult(attId, captured, captured ? 0 : Math.floor((m.amount || 0) * 0.4));

  if (captured && attN) {
    aiGrantBattleVeterancy(attId, 0.015);
    const lootGold = Math.min(1200, Math.floor((toP.econ || 100) * 1.4));
    attN.gold = (attN.gold || 0) + lootGold;

    const plan = aiGetCampaignPlan(attId);
    if (plan && plan.targetProvinces && plan.targetProvinces.includes(toP.idx)) {
      plan.capturesAchieved = (plan.capturesAchieved || 0) + 1;
    }

    if (typeof addWarChronicle === 'function' && (toP.econ || 0) >= 600) {
      addWarChronicle('🚩', 'سقوط مقاطعة كبرى', 'Major Province Captured', `سيطرت ${attN.nameAr || attN.name || attId} على ${toP.nameAr || toP.name || ('مقاطعة #' + toP.idx)}`, `${attN.name || attId} captured ${toP.name || ('Province #' + toP.idx)}.`);
    }
  }
}

// ============================================================================
// SUBSYSTEM AT: EXTENDED AI CYCLE ORCHESTRATOR & DIAGNOSTICS
// ============================================================================
function aiRunExtendedStrategicCycle(nid, n, owned, st, threatMap, personality, aiMarches, movesObj) {
  if (!n || !owned || owned.length === 0) return;

  const plan = aiSelectCampaignMode(nid, n, owned, threatMap, st);
  aiUpdateCombatMoraleAndSupply(nid, n, owned, st);
  aiEvaluateTradeSanctions(nid, n, threatMap);

  const recon = aiRunBorderReconnaissance(nid, n, owned);
  aiRespondToReconAlerts(nid, n, recon);
  aiBuildFortificationBelt(nid, n, owned);

  if (n.wars && n.wars.size > 0 && aiMarches && movesObj) {
    aiExecuteCampaignDirective(nid, n, owned, plan, aiMarches, movesObj);
    aiExecuteResourceDenialStrikes(nid, n, owned, aiMarches, movesObj);
    aiPlanAmphibiousWaves(nid, n, owned, personality, aiMarches, movesObj);
    aiReinforceCoastalBeachhead(nid, n, owned, aiMarches, movesObj);
    aiEvaluateStrategicWithdrawal(nid, n, owned, aiMarches, movesObj);
    aiEvaluateWarReparationsAndPeace(nid, n, owned, st);
    aiRunFinalTurnPolish(nid, n, owned, aiMarches, movesObj);
  }
}


// ============================================================================
// SUBSYSTEM AU: DYNAMIC FRONTIER & BORDER PRESSURE BALANCER
// ============================================================================
function aiComputeProvinceBorderPressure(p, nid, n) {
  if (!p || p.isSea || !n) return 0;
  let pressure = 0;
  const nbs = aiGetProvinceNeighbors(p);
  for (let i = 0; i < nbs.length; i++) {
    const np = nbs[i];
    if (np.isSea || np.owner === nid) continue;
    const isWar = n.wars && n.wars.has(np.owner);
    const isAlly = n.allies && n.allies.has(np.owner);
    if (isAlly) continue;
    const weight = isWar ? 1.65 : 0.45;
    pressure += (np.troops || 0) * weight;
  }
  if (n.capitalIdx === p.idx) pressure *= 1.35;
  if ((p.oil || 0) > 0) pressure *= 1.2;
  return Math.round(pressure);
}

function aiBalanceFrontierPressure(nid, n, owned, aiMarches, movesObj) {
  if (!n || owned.length < 2 || !aiMarches || !movesObj) return;
  const pressureList = [];
  const surplusList = [];

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const pressure = aiComputeProvinceBorderPressure(p, nid, n);
    const myTroops = p.troops || 0;
    const desired = Math.max(1200, Math.floor(pressure * 0.65));

    if (pressure > 1000 && myTroops < desired * 0.8) {
      pressureList.push({ p, deficit: desired - myTroops });
    } else if (!aiIsBorderProvince(p, nid) && myTroops > 3200) {
      surplusList.push({ p, surplus: myTroops - 1600 });
    }
  }

  if (pressureList.length === 0 || surplusList.length === 0) return;
  pressureList.sort((a, b) => b.deficit - a.deficit);
  surplusList.sort((a, b) => b.surplus - a.surplus);

  let dispatched = 0;
  for (let i = 0; i < surplusList.length && dispatched < 3; i++) {
    const src = surplusList[i];
    const target = pressureList[i % pressureList.length];
    const step = aiFindFriendlyBridgeStep(src.p.idx, target.p.idx, nid);
    if (step != null) {
      const sendAmt = Math.min(src.surplus, Math.max(800, Math.floor(target.deficit * 0.65)));
      if (sendAmt > 750 && aiQueueMarchIfValid(nid, src.p.idx, step, sendAmt, aiMarches, movesObj)) {
        dispatched++;
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM AV: AI ARTILLERY & AIR SUPPRESSION SUPPORT
// ============================================================================
const AI_ARTILLERY_SUPPORT_CONFIG = {
  minTechLevel: 3,
  goldCostPerStrike: 1800,
  fortDamageRatio: 0.14,
  maxStrikesPerTurn: 2
};

function aiCanUseTacticalSuppression(n) {
  if (!n) return false;
  const tech = (n.tech && typeof n.tech === 'object') ? ((n.tech.mil || 0) + (n.tech.ind || 0)) : (Number(n.tech) || 1);
  return tech >= AI_ARTILLERY_SUPPORT_CONFIG.minTechLevel && (n.gold || 0) >= 6500;
}

function aiExecuteTacticalSuppression(nid, n, owned) {
  if (!aiCanUseTacticalSuppression(n) || !n.wars || n.wars.size === 0) return 0;
  let strikes = 0;

  for (let i = 0; i < owned.length && strikes < AI_ARTILLERY_SUPPORT_CONFIG.maxStrikesPerTurn; i++) {
    const p = owned[i];
    if ((p.troops || 0) < 2500) continue;
    const nbs = aiGetProvinceNeighbors(p);
    for (let j = 0; j < nbs.length; j++) {
      const np = nbs[j];
      if (!np.isSea && n.wars.has(np.owner) && (np.troops || 0) > 2200) {
        const hasFort = np.buildings && (np.buildings.fort || 0) > 0;
        if (hasFort || (np.troops || 0) > (p.troops || 0) * 0.9) {
          if (aiSafeSpendGold(n, AI_ARTILLERY_SUPPORT_CONFIG.goldCostPerStrike)) {
            const dmg = Math.max(250, Math.floor((np.troops || 0) * AI_ARTILLERY_SUPPORT_CONFIG.fortDamageRatio));
            np.troops = Math.max(400, (np.troops || 0) - dmg);
            strikes++;
            break;
          }
        }
      }
    }
  }
  return strikes;
}

// ============================================================================
// SUBSYSTEM AW: REGIONAL HEGEMONY & COALITION TARGETING
// ============================================================================


function aiCoordinateCoalitionFocus(nid, n, owned, aiMarches, movesObj) {
  if (!n || !n.allies || n.allies.size === 0 || !n.wars || n.wars.size === 0) return;
  let sharedTargetEnemy = null;
  n.wars.forEach(eid => {
    if (sharedTargetEnemy) return;
    n.allies.forEach(allyId => {
      const ally = state.nations[allyId];
      if (ally && ally.wars && ally.wars.has(eid)) {
        sharedTargetEnemy = eid;
      }
    });
  });
  if (!sharedTargetEnemy) return;

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    if ((p.troops || 0) < 3000) continue;
    const nbs = aiGetProvinceNeighbors(p);
    for (let j = 0; j < nbs.length; j++) {
      const np = nbs[j];
      if (!np.isSea && np.owner === sharedTargetEnemy && (p.troops || 0) > (np.troops || 0) * 1.1 + 1200) {
        const sendAmt = Math.floor((p.troops - 1100) * 0.6);
        if (sendAmt > 800) {
          aiQueueMarchIfValid(nid, p.idx, np.idx, sendAmt, aiMarches, movesObj);
          return;
        }
      }
    }
  }
}

// ============================================================================
// SUBSYSTEM AX: COMBAT RESOLUTION POST-HOOKS & FULL DIAGNOSTIC SUITE
// ============================================================================
function aiPostBattleHooks(m, toP, attN, prevOwnerId) {
  if (!m || !toP) return;
  const captured = !toP.isSea && toP.owner === m.owner && prevOwnerId !== m.owner;
  aiApplyPostBattleEffects(m, toP, attN, captured);
}

function aiRunFinalTurnPolish(nid, n, owned, aiMarches, movesObj) {
  if (!n || !owned || owned.length === 0) return;
  if (n.wars && n.wars.size > 0) {
    aiExecuteMobilizationWave(nid, n, owned);
    aiExecuteTacticalSuppression(nid, n, owned);
    aiSynchronizeMultiFrontTheaters(nid, n, owned, aiMarches, movesObj);
    aiBalanceFrontierPressure(nid, n, owned, aiMarches, movesObj);
    aiCoordinateCoalitionFocus(nid, n, owned, aiMarches, movesObj);
  }
}


// ============================================================================
// SUBSYSTEM AY: WAR-ECONOMY MOBILIZATION & EMERGENCY CONSCRIPTION
// ============================================================================
const AI_MOBILIZATION_TIERS = {
  PEACETIME: { id: 'PEACETIME', minReserveGold: 5000, draftRate: 0.04, maxDraftPerProv: 400 },
  ALERT: { id: 'ALERT', minReserveGold: 3000, draftRate: 0.08, maxDraftPerProv: 750 },
  TOTAL_WAR: { id: 'TOTAL_WAR', minReserveGold: 1200, draftRate: 0.14, maxDraftPerProv: 1300 }
};

function aiDetermineMobilizationTier(nid, n, owned) {
  if (!n) return AI_MOBILIZATION_TIERS.PEACETIME;
  if (n.wars && n.wars.size > 0) {
    const cap = n.capitalIdx != null ? state.provinces[n.capitalIdx] : null;
    const capThreat = cap && aiCountEnemyNeighbors(cap, nid) > 0;
    if (capThreat || n.wars.size >= 2 || (n.warExhaustion || 0) > 35) {
      return AI_MOBILIZATION_TIERS.TOTAL_WAR;
    }
    return AI_MOBILIZATION_TIERS.ALERT;
  }
  const hasHostileNeighbor = owned.some(p => aiCountEnemyNeighbors(p, nid) > 0);
  return hasHostileNeighbor ? AI_MOBILIZATION_TIERS.ALERT : AI_MOBILIZATION_TIERS.PEACETIME;
}

function aiExecuteMobilizationWave(nid, n, owned) {
  const tier = aiDetermineMobilizationTier(nid, n, owned);
  if ((n.gold || 0) < tier.minReserveGold) return 0;

  let draftedTotal = 0;
  const candidates = owned
    .filter(p => (p.pop || 0) > 6500 && (p.troops || 0) < 9500)
    .sort((a, b) => (b.pop || 0) - (a.pop || 0));

  for (let i = 0; i < candidates.length && i < 3; i++) {
    const p = candidates[i];
    const draft = Math.min(tier.maxDraftPerProv, Math.floor((p.pop || 0) * tier.draftRate));
    if (draft < 250) continue;
    const cost = Math.round(draft * 1.8);
    if (aiSafeSpendGold(n, cost)) {
      p.pop -= draft;
      p.troops = (p.troops || 0) + draft;
      draftedTotal += draft;
    }
  }
  return draftedTotal;
}

// ============================================================================
// SUBSYSTEM AZ: MULTI-FRONT THEATER COMMAND & RESERVE ALLOCATION
// ============================================================================
function aiIdentifyActiveTheaters(nid, n, owned) {
  const theaters = {};
  if (!n || !n.wars || n.wars.size === 0) return theaters;

  for (let i = 0; i < owned.length; i++) {
    const p = owned[i];
    const nbs = aiGetProvinceNeighbors(p);
    for (let j = 0; j < nbs.length; j++) {
      const np = nbs[j];
      if (np.isSea || !n.wars.has(np.owner)) continue;
      if (!theaters[np.owner]) {
        theaters[np.owner] = {
          enemyId: np.owner,
          myFrontProvs: [],
          enemyFrontProvs: [],
          myFrontTroops: 0,
          enemyFrontTroops: 0
        };
      }
      const th = theaters[np.owner];
      if (!th.myFrontProvs.includes(p.idx)) {
        th.myFrontProvs.push(p.idx);
        th.myFrontTroops += p.troops || 0;
      }
      if (!th.enemyFrontProvs.includes(np.idx)) {
        th.enemyFrontProvs.push(np.idx);
        th.enemyFrontTroops += np.troops || 0;
      }
    }
  }
  return theaters;
}

function aiSynchronizeMultiFrontTheaters(nid, n, owned, aiMarches, movesObj) {
  const theaters = aiIdentifyActiveTheaters(nid, n, owned);
  const keys = Object.keys(theaters);
  if (keys.length === 0) return;

  keys.sort((a, b) => {
    const rA = theaters[a].enemyFrontTroops / Math.max(1, theaters[a].myFrontTroops);
    const rB = theaters[b].enemyFrontTroops / Math.max(1, theaters[b].myFrontTroops);
    return rB - rA;
  });

  const priorityTheater = theaters[keys[0]];
  if (!priorityTheater || priorityTheater.myFrontProvs.length === 0) return;

  if (priorityTheater.myFrontTroops < priorityTheater.enemyFrontTroops * 0.9) {
    const targetFrontIdx = priorityTheater.myFrontProvs[0];
    const interiorDonors = owned.filter(
      p => !aiIsBorderProvince(p, nid) && (p.troops || 0) > 2800
    );
    for (let i = 0; i < interiorDonors.length && i < 2; i++) {
      const d = interiorDonors[i];
      const step = aiFindFriendlyBridgeStep(d.idx, targetFrontIdx, nid);
      if (step != null) {
        const sendAmt = Math.floor((d.troops - 1400) * 0.58);
        if (sendAmt > 700) {
          aiQueueMarchIfValid(nid, d.idx, step, sendAmt, aiMarches, movesObj);
        }
      }
    }
  }
}
