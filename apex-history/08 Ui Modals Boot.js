'use strict';

  function updateHUD() {
    const n = state.nations[state.playerId];
    if (!n) return;
    const st = calcNationStats(state.playerId), idObj = I18N[lang].ideologies[n.ideology] || I18N[lang].ideologies.republic;
    document.getElementById('hud-flag').textContent = n.flag;
    document.getElementById('hud-nation-name').textContent = getNationName(state.playerId);
    document.getElementById('hud-ideology').textContent = idObj.icon;
    const yrTxt = state.year < 0 ? `${Math.abs(state.year)} BC` : state.year;
    document.getElementById('hud-date').textContent = `${I18N[lang].months[state.month]} ${yrTxt} • T${state.turn}`;

    const goldEl = document.getElementById('hud-gold');
    goldEl.textContent = fmtNum(n.gold); goldEl.className = `font-bold ${n.gold < 0 ? 'text-rose-400' : 'text-amber-300'}`;
    const incEl = document.getElementById('hud-income');
    incEl.textContent = `(${st.net >= 0 ? '+' : ''}${fmtNum(st.net)})`; incEl.className = `text-[9.5px] font-semibold hidden sm:inline ${st.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    const whEl = document.getElementById('hud-wheat');
    whEl.textContent = fmtNum(n.wheat); whEl.className = `font-bold ${n.wheat <= 0 ? 'text-rose-400' : 'text-lime-300'}`;
    const oilEl = document.getElementById('hud-oil');
    if (oilEl) {
      oilEl.textContent = fmtNum(Math.floor(n.oil || 0));
      oilEl.className = `font-bold ${(n.oil || 0) <= 0 ? 'text-rose-400' : 'text-amber-200'}`;
    }
    const oilNetEl = document.getElementById('hud-oil-net');
    if (oilNetEl) {
      const oNet = Math.round(st.oilNet || 0);
      oilNetEl.textContent = `(${oNet >= 0 ? '+' : ''}${fmtNum(oNet)})`;
      oilNetEl.className = `text-[9.5px] font-semibold ${oNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    }

    document.getElementById('hud-army').textContent = fmtNum(st.army);
    document.getElementById('hud-mp').textContent = `${n.mp}/${n.maxMp}`;
    document.getElementById('hud-nukes').textContent = n.nukes;

    document.getElementById('cmd-sci').textContent = `🔬 ${n.sciencePoints}`;
    document.getElementById('cmd-sci-badge').textContent = n.sciencePoints;
    document.getElementById('cmd-tech').textContent = getNationTechLevel(n).toFixed(2);
    document.getElementById('cmd-happy').textContent = st.happy + '%';

    const formable = checkFormableEmpire(), formBtn = document.getElementById('btn-form-empire');
    if (formable) { formBtn.classList.remove('hidden'); formBtn.textContent = `👑 ${lang === 'ar' ? 'تشكيل' : 'Form'} ${lang === 'ar' ? formable.ar : formable.en}!`; }
    else formBtn.classList.add('hidden');

    const offBtn = document.getElementById('btn-pending-offers');
    if (state.pendingOffers.length > 0) { offBtn.classList.remove('hidden'); document.getElementById('offers-count').textContent = state.pendingOffers.length; }
    else offBtn.classList.add('hidden');
  }

  function updateSpeedButtons() {
    [0, 1, 2, 4].forEach(s => {
      const btn = document.getElementById('btn-speed-' + s);
      btn.classList.toggle('bg-amber-500', state.speed === s); btn.classList.toggle('text-slate-950', state.speed === s);
      btn.classList.toggle('bg-slate-800', state.speed !== s); btn.classList.toggle('text-slate-300', state.speed !== s);
    });
  }

  const RECRUIT_COST_PER_SOLDIER = 18; // FIXED every round (never inflated!)
  const BUILDING_DEFS = {
    watchtower: { icon: '🗼', cost: 20000, reqTech: 0.32, zone: 'any', ar: 'منارة / برج مراقبة', en: 'Watchtower' },
    farm:       { icon: '🌾', cost: 26000, reqTech: 0.25, zone: 'any', ar: 'مزرعة قمح', en: 'Wheat Farm' },
    port:       { icon: '⚓', cost: 50000, reqTech: 0.42, zone: 'coastal', ar: 'ميناء بحري (+6K دخل)', en: 'Sea Port (+6K Income)' },
    workshop:   { icon: '🏭', cost: 60000, reqTech: 0.38, reqInd: 2, zone: 'any', ar: 'شبكة صناعية', en: 'Industrial Net' },
    oilRefinery:{ icon: '🛢️', cost: 95000, reqTech: 0.42, reqInd: 2, zone: 'any', ar: 'مصفاة / مصنع بترول', en: 'Oil Refinery' },
    depot:      { icon: '📦', cost: 32000, reqTech: 0.36, reqLog: 1, zone: 'any', ar: 'مركز تموين', en: 'Supply Depot' },
    fort:       { icon: '🏰', cost: 42000, reqTech: 0.38, reqMil: 2, zone: 'any', ar: 'قلعة حصينة', en: 'Fortress' },
    university: { icon: '🎓', cost: 68000, reqTech: 0.40, zone: 'any', ar: 'جامعة وأبحاث', en: 'University' }
  };
  function getInflatedCost(baseCost) {
    return Math.round(baseCost * (window.globalCostMultiplier || 1.0));
  }

  function renderBuildDrawer(p, n) {
    const drawer = document.getElementById('build-drawer'), techLvl = getNationTechLevel(n);
    drawer.innerHTML = Object.keys(BUILDING_DEFS).map(bt => {
      const bd = BUILDING_DEFS[bt];
      const okTech = techLvl >= bd.reqTech && (!bd.reqInd || n.tech.ind >= bd.reqInd) && (!bd.reqLog || n.tech.log >= bd.reqLog) && (!bd.reqMil || n.tech.mil >= bd.reqMil);
      const okZone = bd.zone === 'any' || (bd.zone === 'coastal' && p.coastal);
      const canBuild = okTech && okZone;
      let lockReason = '';
      if (!okZone) lockReason = lang === 'ar' ? '🌊 للمقاطعات الساحلية فقط' : '🌊 Coastal only';
      else if (!okTech) lockReason = lang === 'ar' ? `🔒 يتطلب تقنية ${bd.reqTech.toFixed(2)}` : `🔒 Req Tech ${bd.reqTech.toFixed(2)}`;
      return `<button class="build-item-btn p-1.5 rounded-lg text-[10.5px] text-start border ${canBuild ? 'bg-slate-800 hover:bg-slate-700 border-slate-700' : 'bg-slate-900/60 border-slate-800 opacity-55'}" data-btype="${bt}" ${canBuild ? '' : 'disabled'}>
        <div class="font-bold">${bd.icon} ${lang === 'ar' ? bd.ar : bd.en}</div>
        <div class="${canBuild ? 'text-amber-400' : 'text-rose-400'}">${canBuild ? '💰 ' + fmtNum(getInflatedCost(bd.cost)) : lockReason}</div>
      </button>`;
    }).join('');
    drawer.querySelectorAll('.build-item-btn').forEach(btn => btn.addEventListener('click', () => {
      const bt = btn.dataset.btype, bd = BUILDING_DEFS[bt];
      if (!spendGold(n, getInflatedCost(bd.cost))) return; p.buildings[bt] = (p.buildings[bt] || 0) + 1;
      if (bt === 'port') state.dirtyMap = true;
      playSound('coin'); updateHUD(); openProvincePanel(p.idx);
      toast(`${bd.icon} ${lang === 'ar' ? 'تم البناء بنجاح!' : 'Built!'}`, 'ok');
    }));
  }

  function openProvincePanel(idx) {
    const p = state.provinces[idx];
    document.getElementById('province-panel').classList.remove('hidden');

    if (p.isSea) {
      document.getElementById('prov-flag').textContent = '🌊';
      document.getElementById('prov-name').textContent = getProvName(p);
      document.getElementById('prov-owner-line').textContent = lang === 'ar' ? 'منطقة بحرية محايدة — ممر للغزو البحري' : 'Neutral Sea Zone — Naval Corridor';
      document.getElementById('prov-stats-grid').classList.add('hidden');
      document.getElementById('prov-status-bar').classList.add('hidden');
      document.getElementById('prov-buildings').innerHTML = '';
      document.getElementById('prov-owned-actions').classList.add('hidden');
      document.getElementById('prov-foreign-actions').classList.add('hidden');
      document.getElementById('prov-sea-actions').classList.remove('hidden');

      const fList = document.getElementById('sea-fleets-list'), fleetIds = Object.keys(p.fleets).filter(k => p.fleets[k] > 0);
      fList.innerHTML = fleetIds.length
        ? fleetIds.map(fid => `<div class="flex justify-between"><span>${(state.nations[fid] && state.nations[fid].flag) || '⛵'} ${getNationName(fid)}</span><span class="font-bold text-cyan-300">⛵ ${fmtNum(p.fleets[fid])}</span></div>`).join('')
        : `<div class="text-slate-400 text-center">${lang === 'ar' ? 'لا توجد أساطيل حالياً — انقل جيشك من أي مقاطعة ساحلية!' : 'No fleets here — embark from a coastal province!'}</div>`;
      document.getElementById('btn-sea-move').classList.toggle('hidden', !(p.fleets[state.playerId] > 0));
      return;
    }

    document.getElementById('prov-stats-grid').classList.remove('hidden');
    document.getElementById('prov-status-bar').classList.remove('hidden');
    document.getElementById('prov-sea-actions').classList.add('hidden');

    const ownerN = state.nations[p.owner];
    document.getElementById('prov-flag').textContent = ownerN ? ownerN.flag : '🏳️';
    document.getElementById('prov-name').textContent = getProvName(p);
    document.getElementById('prov-owner-line').textContent = `${t('ownedBy')} ${getNationName(p.owner)}`;
    const vis = isProvinceVisible(p);
    document.getElementById('prov-troops').textContent = vis ? fmtNum(p.troops) : '? (ابنِ منارة)';
    document.getElementById('prov-pop').textContent = fmtNum(p.pop);
    document.getElementById('prov-econ').textContent = fmtNum(p.econ);
    document.getElementById('prov-terrain').textContent = I18N[lang].terrains[p.terrain] || p.terrain;
    document.getElementById('prov-infra').textContent = 'Lv.' + p.infra;
    document.getElementById('prov-def').textContent = `+${Math.round(((p.terrain === 'mountain' ? 35 : p.terrain === 'forest' ? 15 : 0) + p.buildings.fort * 25))}%`;

    p.stability = Math.max(0, Math.min(100, p.stability || 0));
    const risk = calcProvinceRevoltRisk(p);
    document.getElementById('prov-stab-txt').textContent = `${lang === 'ar' ? 'استقرار:' : 'Stab:'} ${Math.round(p.stability)}%`;
    document.getElementById('prov-zone-txt').textContent = p.coastal ? (lang === 'ar' ? '🌊 ساحلية' : '🌊 Coastal') : (lang === 'ar' ? '⛰️ داخلية' : '⛰️ Inland');
    const revEl = document.getElementById('prov-revolt-txt');
    revEl.textContent = `${lang === 'ar' ? 'ثورة:' : 'Revolt:'} ${risk}%`;
    revEl.className = risk > 22 ? 'text-rose-400 font-bold' : 'text-amber-300';
    const resMap = { oil: '🛢️ نفط وبترول', wheat: '🌾 سهول زراعية', iron: '⛏️ معادن وصناعة', trade: '⚓ مركز تجاري', tech: '🎓 مركز علمي' };
    const resMapEn = { oil: '🛢️ Oil Rich', wheat: '🌾 Agricultural', iron: '⛏️ Mining/Ind', trade: '⚓ Trade Hub', tech: '🎓 Tech Center' };
    document.getElementById('prov-resource-txt').textContent = lang === 'ar' ? (resMap[p.resource] || '🌾 زراعي') : (resMapEn[p.resource] || '🌾 Agri');
    const bSum = Object.values(p.buildings || {}).reduce((a, b) => a + b, 0);
    const devScore = p.infra + Math.floor(bSum / 2) + (p.econ > 4000 ? 1 : 0);
    const devTier = devScore >= 8 ? (lang === 'ar' ? '🏙️ حاضرة كبرى' : '🏙️ Metropolis') : devScore >= 5 ? (lang === 'ar' ? '🌆 متطورة' : '🌆 Developed') : devScore >= 3 ? (lang === 'ar' ? '🏘️ نامية' : '🏘️ Growing') : (lang === 'ar' ? '🌾 ريفية' : '🌾 Rural');
    document.getElementById('prov-tier-txt').textContent = devTier;

    const bBox = document.getElementById('prov-buildings'); bBox.innerHTML = '';
    Object.keys(p.buildings).forEach(k => {
      if (p.buildings[k] > 0 && BUILDING_DEFS[k]) bBox.innerHTML += `<span class="bg-slate-800 px-2 py-0.5 rounded border border-slate-700">${BUILDING_DEFS[k].icon} ${t(k)} Lv.${p.buildings[k]}</span>`;
    });

    const isOwned = p.owner === state.playerId;
    document.getElementById('prov-owned-actions').classList.toggle('hidden', !isOwned);
    document.getElementById('prov-foreign-actions').classList.toggle('hidden', isOwned);
    document.getElementById('recruit-drawer').classList.add('hidden');
    document.getElementById('build-drawer').classList.add('hidden');
    if (isOwned) {
      const pN = state.nations[state.playerId];
      renderBuildDrawer(p, pN);
      const maxRec = getRecruitableManpower(p, pN);
      const sl = document.getElementById('recruit-slider');
      sl.max = Math.max(100, Math.min(250000, maxRec));
      if (Number(sl.value) > Number(sl.max)) sl.value = sl.max;
      document.getElementById('recruit-cap-label').textContent = fmtNum(maxRec);
      document.getElementById('recruit-val-label').textContent = `${fmtNum(Number(sl.value))} (💰 ${fmtNum(Number(sl.value) * RECRUIT_COST_PER_SOLDIER)})`;
    }

    if (!isOwned) {
      const pN = state.nations[state.playerId], rel = pN.relations[p.owner] || 0;
      const badge = document.getElementById('prov-relation-val');
      if (pN.wars.has(p.owner)) { badge.textContent = t('atWar'); badge.className = 'font-bold text-rose-400'; }
      else if (pN.allies.has(p.owner)) { badge.textContent = `${t('allied')} (+${rel})`; badge.className = 'font-bold text-emerald-400'; }
      else { badge.textContent = `${t('neutral')} (${rel})`; badge.className = 'font-bold text-slate-300'; }
      document.getElementById('btn-quick-war').classList.toggle('hidden', pN.wars.has(p.owner));
      document.getElementById('btn-buy-prov').classList.toggle('hidden', pN.wars.has(p.owner));
      document.getElementById('btn-plunder').classList.toggle('hidden', !pN.wars.has(p.owner));
      document.getElementById('btn-nuke-strike').classList.toggle('hidden', !(state.nuclearMod && pN.nukes > 0 && pN.wars.has(p.owner)));
    }
  }

  function cancelTargeting() { state.targetingFromIdx = null; canvas.classList.remove('target-mode'); document.getElementById('target-banner').classList.add('hidden'); }
  function showModal(title, html) { document.getElementById('modal-title').textContent = title; document.getElementById('modal-body').innerHTML = html; document.getElementById('modal-backdrop').classList.remove('hidden'); }
  function closeModal() { document.getElementById('modal-backdrop').classList.add('hidden'); }

  function openOffersModal() {
    if (state.pendingOffers.length === 0) return closeModal();
    showModal(lang === 'ar' ? '📩 العروض الدبلوماسية الواردة' : '📩 Incoming Diplomatic Offers', `
      <div class="space-y-2.5">${state.pendingOffers.map((o, idx) => {
        const fn = state.nations[o.from];
        const landP = o.type === 'buy_land' ? state.provinces[o.pIdx] : null;
        const desc = o.type === 'peace'
          ? (lang === 'ar' ? `عرض معاهدة سلام (+${fmtNum(o.gold)} 💰 تعويض)` : `Peace Treaty Offer (+${fmtNum(o.gold)} 💰)`)
          : o.type === 'buy_land'
            ? (lang === 'ar' ? `عرض شراء محافظة ${landP ? getProvName(landP) : ''} مقابل ${fmtNum(o.gold)} 💰` : `Offer to buy ${landP ? getProvName(landP) : ''} for ${fmtNum(o.gold)} 💰`)
            : (lang === 'ar' ? 'عرض تحالف دفاعي مشترك 🤝' : 'Defensive Alliance Offer 🤝');
        return `<div class="bg-slate-900 p-3 rounded-xl border border-slate-700 flex items-center justify-between gap-2 text-xs">
          <div><div class="font-bold text-amber-300">${fn ? fn.flag : '🏳️'} ${getNationName(o.from)}</div><div class="text-slate-300">${desc}</div></div>
          <div class="flex gap-1.5">
            <button class="off-acc bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg" data-idx="${idx}">✓ ${lang === 'ar' ? 'قبول' : 'Accept'}</button>
            <button class="off-rej bg-rose-700 text-white font-bold px-3 py-1.5 rounded-lg" data-idx="${idx}">✕</button>
          </div>
        </div>`;
      }).join('')}</div>
    `);
    document.querySelectorAll('.off-acc').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.idx), o = state.pendingOffers[i], pN = state.nations[state.playerId], fN = state.nations[o.from];
      if (o.type === 'peace' && fN) { pN.wars.delete(o.from); fN.wars.delete(state.playerId); pN.gold += o.gold; pN.relations[o.from] = 0; fN.relations[state.playerId] = 0; playSound('capture'); }
      else if (o.type === 'buy_land' && fN) {
        const lp = state.provinces[o.pIdx];
        if (lp && lp.owner === state.playerId && fN.gold >= o.gold) {
          fN.gold -= o.gold; pN.gold += o.gold; lp.owner = o.from; lp.stability = 82;
          state.captureFlashes.push({ pIdx: lp.idx, color: fN.color, life: 1.4 });
          state.dirtyMap = true; playSound('capture');
          toast(lang === 'ar' ? `🤝 تم التنازل بالتوافق عن ${getProvName(lp)} مقابل ${fmtNum(o.gold)} 💰!` : `🤝 Sold ${getProvName(lp)}!`, 'ok');
        }
      }
      else if (o.type === 'alliance' && fN) { setAlliance(state.playerId, o.from); playSound('capture'); }
      state.pendingOffers.splice(i, 1); updateHUD(); openOffersModal();
    }));
    document.querySelectorAll('.off-rej').forEach(b => b.addEventListener('click', () => {
      state.pendingOffers.splice(Number(b.dataset.idx), 1); updateHUD(); openOffersModal();
    }));
  }

  function openTechModal() {
    const n = state.nations[state.playerId], techLvl = getNationTechLevel(n);
    const items = [
      { key: 'ind', icon: '🏭', ar: 'المصانع والشبكات الصناعية', en: 'Factories & Industrial Networks' },
      { key: 'agr', icon: '🌾', ar: 'الإنتاج الزراعي والقمح', en: 'Agriculture & Wheat' },
      { key: 'econ', icon: '💰', ar: 'الضرائب والتجارة', en: 'Taxation & Trade' },
      { key: 'mil', icon: '⚔️', ar: 'التكتيك العسكري', en: 'Military Tactics' },
      { key: 'pop', icon: '👥', ar: 'النمو السكاني والطب', en: 'Population & Medicine' },
      { key: 'log', icon: '🚚', ar: 'اللوجستيات والموانئ', en: 'Logistics & Ports' }
    ];
    showModal(t('techTitle'), `
      <div class="bg-slate-900 p-3 rounded-xl border border-purple-500/40 flex justify-between items-center text-xs">
        <div><div class="text-slate-400">${lang === 'ar' ? 'نقاط العلوم المتاحة:' : 'Science Points:'}</div><div class="text-2xl font-extrabold text-purple-300">🔬 ${n.sciencePoints}</div></div>
        <div class="text-end"><div class="text-slate-400">${lang === 'ar' ? 'التقدم للدور القادم:' : 'Next Point:'} ${Math.round(n.researchProgress)}%</div><div class="text-sm font-bold text-cyan-300">${lang === 'ar' ? 'المستوى العام:' : 'Tech Level:'} ${techLvl.toFixed(2)}</div></div>
      </div>
      <div class="space-y-2">${items.map(it => {
        const lv = n.tech[it.key], maxed = lv >= 15;
        return `<div class="flex items-center justify-between bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
          <div><div class="font-bold text-slate-100 text-xs sm:text-sm">${it.icon} ${lang === 'ar' ? it.ar : it.en}</div><div class="text-xs text-purple-300">Lv. ${lv} / 15 (+${lv * 5}%)</div></div>
          <button class="tech-up-btn ${(!maxed && n.sciencePoints > 0) ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} text-xs font-bold px-3 py-1.5 rounded-lg" data-tkey="${it.key}" ${maxed || n.sciencePoints <= 0 ? 'disabled' : ''}>${maxed ? 'MAX' : '+5% (🔬 1)'}</button>
        </div>`;
      }).join('')}</div>
      <div class="text-[11px] text-slate-400 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
        ${lang === 'ar' ? '🔓 شروط المنشآت: المنارة (0.32) • الشبكة الصناعية (0.38) • الميناء البحري (0.42 ساحلي) • النووي (0.70)' : '🔓 Unlocks: Tower (0.32) • Factory (0.38) • Sea Port (0.42 coastal) • Nukes (0.70)'}
      </div>
    `);
    document.querySelectorAll('.tech-up-btn').forEach(btn => btn.addEventListener('click', () => {
      const k = btn.dataset.tkey;
      if (n.sciencePoints <= 0 || n.tech[k] >= 15) return;
      n.sciencePoints -= 1; n.tech[k] += 1; playSound('coin'); updateHUD(); openTechModal();
    }));
  }

  function openCultureModal() {
    const n = state.nations[state.playerId], st = calcNationStats(state.playerId);
    const pct = Math.min(100, Math.round((n.culturePts / (100 * n.cultureLevel)) * 100));
    showModal(t('cultureTitle'), `
      <div class="bg-slate-900 p-3 rounded-xl border border-amber-500/40 flex justify-between items-center text-xs">
        <div><div class="text-slate-400">${lang === 'ar' ? 'المستوى الحضاري:' : 'Civilization Level:'}</div><div class="text-2xl font-extrabold text-amber-300">🏛️ Lv.${n.cultureLevel}</div></div>
        <div class="text-end"><div class="text-slate-400">${lang === 'ar' ? 'النمو كل دور:' : 'Gain/Turn:'} +${Math.round(st.cultureGain)}</div><div class="text-sm font-bold text-emerald-300">${pct}%</div></div>
      </div>
      <div class="grid grid-cols-2 gap-2 text-xs">
        <button id="btn-cult-monument" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl">🗿 ${lang === 'ar' ? 'بناء صرح حضاري (💰 9,000)' : 'Build Monument (💰 9,000)'}</button>
        <button id="btn-cult-golden" class="bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl">✨ ${lang === 'ar' ? 'احتفالية عصر ذهبي (💰 14,000)' : 'Golden Age Fest (💰 14,000)'}</button>
      </div>
    `);
    document.getElementById('btn-cult-monument').addEventListener('click', () => { if (!spendGold(n, getInflatedCost(48000))) return; n.culturePts += 55; playSound('coin'); updateHUD(); openCultureModal(); });
    document.getElementById('btn-cult-golden').addEventListener('click', () => { if (!spendGold(n, getInflatedCost(78000))) return; state.provinces.forEach(p => { if (!p.isSea && p.owner === state.playerId) p.stability = Math.min(100, p.stability + 10); }); n.culturePts += 70; playSound('victory'); updateHUD(); openCultureModal(); });
  }

  function openNukeModal() {
    const n = state.nations[state.playerId], techLvl = getNationTechLevel(n), unlocked = techLvl >= 0.70;
    showModal(t('nukeTitle'), `
      <div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
        <div><div class="text-xs text-slate-400">${lang === 'ar' ? 'الرؤوس النووية:' : 'Warheads:'}</div><div class="text-2xl font-extrabold text-yellow-400">☢️ ${n.nukes}</div></div>
        <div class="text-end text-xs"><div class="text-slate-400">${lang === 'ar' ? 'التقنية المطلوبة:' : 'Required Tech:'}</div><div class="font-bold ${unlocked ? 'text-emerald-400' : 'text-rose-400'}">${techLvl.toFixed(2)} / 0.70</div></div>
      </div>
      <button id="btn-build-nuke" class="w-full py-2.5 rounded-xl font-bold text-xs ${unlocked ? 'bg-yellow-500 hover:bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}">☢️ ${lang === 'ar' ? 'تصنيع قنبلة نووية (💰 ${fmtNum(getInflatedCost(850000))})' : 'Build Nuclear Warhead (💰 ${fmtNum(getInflatedCost(850000))})'}</button>
    `);
    if (unlocked) document.getElementById('btn-build-nuke').addEventListener('click', () => { if (!spendGold(n, getInflatedCost(850000))) return; n.nukes += 1; playSound('coin'); updateHUD(); openNukeModal(); });
  }

  function openWheatModal() {
    const n = state.nations[state.playerId], st = calcNationStats(state.playerId);
    showModal(t('wheatTitle'), `
      <div class="grid grid-cols-3 gap-2 text-center text-xs">
        <div class="bg-slate-900 p-2.5 rounded-xl border border-slate-800"><div class="text-slate-400">${lang === 'ar' ? 'المخزون' : 'Stock'}</div><div class="text-base font-bold ${n.wheat <= 0 ? 'text-rose-400' : 'text-lime-300'}">🌾 ${fmtNum(n.wheat)}</div></div>
        <div class="bg-slate-900 p-2.5 rounded-xl border border-slate-800"><div class="text-slate-400">${lang === 'ar' ? 'الإنتاج' : 'Prod'}</div><div class="text-base font-bold text-emerald-400">+${fmtNum(st.wheatProd)}</div></div>
        <div class="bg-slate-900 p-2.5 rounded-xl border border-slate-800"><div class="text-slate-400">${lang === 'ar' ? 'الاستهلاك' : 'Use'}</div><div class="text-base font-bold text-rose-400">-${fmtNum(st.wheatUse)}</div></div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button id="btn-buy-wheat" class="bg-lime-600 text-slate-950 font-bold py-2 rounded-xl text-xs">🌾 ${lang === 'ar' ? 'شراء 500 قمح (💰 4,500)' : 'Buy 500 Wheat (💰 4,500)'}</button>
        <button id="btn-sell-wheat" class="bg-amber-600 text-white font-bold py-2 rounded-xl text-xs">💰 ${lang === 'ar' ? 'بيع 500 قمح (+💰 3,200)' : 'Sell 500 Wheat (+💰 3,200)'}</button>
      </div>
      <div class="grid grid-cols-3 gap-2 text-xs">
        <button class="rat-btn py-2 rounded-lg border font-bold ${n.rations === 'half' ? 'border-amber-400 bg-amber-500/20 text-amber-300' : 'border-slate-700 bg-slate-800'}" data-rat="half">${lang === 'ar' ? 'نصف حصة' : 'Half'}</button>
        <button class="rat-btn py-2 rounded-lg border font-bold ${n.rations === 'normal' ? 'border-amber-400 bg-amber-500/20 text-amber-300' : 'border-slate-700 bg-slate-800'}" data-rat="normal">${lang === 'ar' ? 'عادي' : 'Normal'}</button>
        <button class="rat-btn py-2 rounded-lg border font-bold ${n.rations === 'double' ? 'border-amber-400 bg-amber-500/20 text-amber-300' : 'border-slate-700 bg-slate-800'}" data-rat="double">${lang === 'ar' ? 'مضاعف (+15%)' : 'Double'}</button>
      </div>
    `);
    document.getElementById('btn-buy-wheat').addEventListener('click', () => { if (!spendGold(n, getInflatedCost(34000))) return; n.wheat += 500; playSound('coin'); updateHUD(); openWheatModal(); });
    document.getElementById('btn-sell-wheat').addEventListener('click', () => { if (n.wheat >= 500) { n.wheat -= 500; n.gold += 3200; playSound('coin'); updateHUD(); openWheatModal(); } });
    document.querySelectorAll('.rat-btn').forEach(b => b.addEventListener('click', () => { n.rations = b.dataset.rat; updateHUD(); openWheatModal(); }));
  }

  function openSendTroopsModal(fromIdx, toIdx) {
    const fromP = state.provinces[fromIdx], toP = state.provinces[toIdx];
    if (!fromP || !toP) return;
    const isFriendly = !toP.isSea && toP.owner === state.playerId;
    const isSeaMove = !!toP.isSea;
    const maxT = Math.max(10, fromP.isSea ? (fromP.fleets[state.playerId] || 10) : fromP.troops), defT = Math.max(10, Math.floor(maxT * 0.65));
    const btnCls = isSeaMove ? 'bg-sky-600 hover:bg-sky-500' : (isFriendly ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500');
    const actionLabel = isSeaMove
      ? (lang === 'ar' ? '⛵ تحريك الأسطول' : '⛵ Move Fleet')
      : (isFriendly ? (lang === 'ar' ? '🟢 تعزيز القوات' : '🟢 Reinforce Province') : (lang === 'ar' ? '⚔️ تأكيد الهجوم' : '⚔️ Confirm Attack'));
    const titlePrefix = isSeaMove ? '⛵' : (isFriendly ? '🟢' : '⚔️');
    showModal(`${titlePrefix} ${t('sendTroopsTitle')} ${getProvName(toP)}`, `
      <div class="space-y-3">
        <div class="flex justify-between text-xs text-slate-300"><span>${getProvName(fromP)} (${fromP.isSea ? '⛵' : '⚔️'} ${fmtNum(maxT)})</span><span>➔</span><span>${getProvName(toP)} (${toP.isSea ? '🌊' : '⚔️ ' + (isProvinceVisible(toP) ? fmtNum(toP.troops) : '?')})</span></div>
        <div class="flex justify-between items-center"><span class="text-xs text-slate-400">${t('recruitAmount')}</span><span id="send-troops-val" class="text-lg font-extrabold text-amber-400">${fmtNum(defT)}</span></div>
        <input id="send-troops-slider" type="range" min="10" max="${maxT}" value="${defT}" class="w-full" />
        <button id="btn-exec-send" class="w-full ${btnCls} text-white font-bold py-2.5 rounded-xl">${actionLabel}</button>
      </div>
    `);
    const slider = document.getElementById('send-troops-slider'), lbl = document.getElementById('send-troops-val');
    slider.addEventListener('input', () => { lbl.textContent = fmtNum(Number(slider.value)); });
    document.getElementById('btn-exec-send').addEventListener('click', () => {
      closeModal(); cancelTargeting(); queuePlayerMarch(fromIdx, toIdx, Number(slider.value));
      if (state.selectedProvIdx === fromIdx) openProvincePanel(fromIdx);
    });
  }

  function openBudgetModal() {
    const n = state.nations[state.playerId], st = calcNationStats(state.playerId), ideos = Object.keys(I18N[lang].ideologies);
    showModal(t('budgetTitle'), `
      <div class="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-1.5 text-xs">
        <div class="flex justify-between"><span class="text-slate-400">${lang === 'ar' ? 'الضرائب:' : 'Taxes:'}</span><span class="text-emerald-400 font-bold">+${fmtNum(st.taxIncome)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">${lang === 'ar' ? 'الموانئ البحرية (⚓):' : 'Sea Ports:'}</span><span class="text-sky-400 font-bold">+${fmtNum(st.portIncome)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">${lang === 'ar' ? 'المصانع والشبكات (🏭):' : 'Factories:'}</span><span class="text-amber-300 font-bold">+${fmtNum(st.factoryIncome)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">${lang === 'ar' ? 'التجارة والاستثمار:' : 'Trade & ROI:'}</span><span class="text-emerald-300 font-bold">+${fmtNum(st.tradeIncome + st.investReturn)}</span></div>
        <div class="flex justify-between border-t border-slate-800 pt-1"><span class="text-slate-400">${lang === 'ar' ? 'تكلفة الجيش والصيانة:' : 'Upkeep & Maint:'}</span><span class="text-rose-400 font-bold">-${fmtNum(st.upkeep + st.buildingMaint)}</span></div>
        <div class="flex justify-between border-t border-slate-700 pt-1 font-extrabold text-sm"><span>${lang === 'ar' ? 'الصافي كل دور:' : 'Net / Turn:'}</span><span class="${st.net >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${st.net >= 0 ? '+' : ''}${fmtNum(st.net)}</span></div>
      </div>
      <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800 space-y-2">
        <div class="text-xs font-bold text-amber-400">📈 ${lang === 'ar' ? 'البورصة والأسهم:' : 'Stock Market:'}</div>
        ${Object.keys(state.stocks).map(sk => {
          const s = state.stocks[sk];
          return `<div class="flex items-center justify-between text-xs border-b border-slate-800/70 pb-1.5">
            <div><span class="font-bold">${lang === 'ar' ? s.nameAr : s.nameEn}</span> <span class="text-slate-400">(${s.owned})</span></div>
            <div class="flex items-center gap-1.5">
              <span class="font-bold ${s.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}">💰${s.price} (${s.delta >= 0 ? '+' : ''}${s.delta})</span>
              <button class="stk-buy bg-emerald-600 px-2 py-0.5 rounded text-[11px] font-bold" data-sk="${sk}">+</button>
              <button class="stk-sell bg-rose-600 px-2 py-0.5 rounded text-[11px] font-bold" data-sk="${sk}">-</button>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="space-y-2 bg-slate-900/70 p-3 rounded-xl border border-slate-800">
        <div><div class="flex justify-between text-xs"><span>${lang === 'ar' ? 'الضرائب' : 'Tax'}</span><span id="lbl-tax" class="text-amber-400 font-bold">${n.taxRate}%</span></div><input id="rng-tax" type="range" min="5" max="45" value="${n.taxRate}" class="w-full" /></div>
        <div><div class="flex justify-between text-xs"><span>${lang === 'ar' ? 'الاستثمارات' : 'Investments'}</span><span id="lbl-inv" class="text-emerald-400 font-bold">${n.investRate}%</span></div><input id="rng-inv" type="range" min="0" max="40" value="${n.investRate}" class="w-full" /></div>
        <div><div class="flex justify-between text-xs"><span>${lang === 'ar' ? 'الأبحاث العلمية' : 'Research'}</span><span id="lbl-res" class="text-purple-400 font-bold">${n.researchRate}%</span></div><input id="rng-res" type="range" min="0" max="40" value="${n.researchRate}" class="w-full" /></div>
      </div>
      <div class="flex flex-wrap gap-1.5">${ideos.map(k => { const obj = I18N[lang].ideologies[k]; return `<button class="ideo-btn px-2.5 py-1 rounded-lg text-xs font-bold border ${n.ideology === k ? 'border-amber-400 bg-amber-500/20 text-amber-300' : 'border-slate-700 bg-slate-800'}" data-ideo="${k}">${obj.icon} ${lang === 'ar' ? obj.ar : obj.en}</button>`; }).join('')}</div>
    `);
    const bind = (id, lblId, prop) => document.getElementById(id).addEventListener('input', (e) => { n[prop] = Number(e.target.value); document.getElementById(lblId).textContent = n[prop] + '%'; updateHUD(); });
    bind('rng-tax', 'lbl-tax', 'taxRate'); bind('rng-inv', 'lbl-inv', 'investRate'); bind('rng-res', 'lbl-res', 'researchRate');
    document.querySelectorAll('.stk-buy').forEach(b => b.addEventListener('click', () => { const s = state.stocks[b.dataset.sk]; if (!spendGold(n, s.price)) return; s.owned++; playSound('coin'); updateHUD(); openBudgetModal(); }));
    document.querySelectorAll('.stk-sell').forEach(b => b.addEventListener('click', () => { const s = state.stocks[b.dataset.sk]; if (s.owned > 0) { n.gold += s.price; s.owned--; playSound('coin'); updateHUD(); openBudgetModal(); } }));
    document.querySelectorAll('.ideo-btn').forEach(b => b.addEventListener('click', () => { n.ideology = b.dataset.ideo; playSound('capture'); updateHUD(); openBudgetModal(); }));
  }

  function openRankingsModal() {
    const list = Object.keys(state.nations).map(nid => ({ nid, n: state.nations[nid], st: calcNationStats(nid) }))
      .filter(x => x.st.provCount > 0).sort((a, b) => (b.st.econ + b.st.army) - (a.st.econ + a.st.army)).slice(0, 30);
    showModal(t('worldTitle'), `
      <div class="overflow-x-auto"><table class="w-full text-xs text-start">
        <thead class="text-amber-400 border-b border-slate-700"><tr><th class="py-2">#</th><th class="py-2 text-start">${lang === 'ar' ? 'الدولة' : 'Nation'}</th><th class="py-2">${lang === 'ar' ? 'محافظات' : 'Prov'}</th><th class="py-2">${t('economy')}</th><th class="py-2">${t('troops')}</th></tr></thead>
        <tbody class="divide-y divide-slate-800/70">${list.map((x, i) => `
          <tr class="${x.nid === state.playerId ? 'bg-amber-500/15 font-bold' : ''}">
            <td class="py-1.5 text-center">${i + 1}</td><td class="py-1.5">${x.n.flag} ${getNationName(x.nid)}</td>
            <td class="py-1.5 text-center">${x.st.provCount}</td><td class="py-1.5 text-center text-amber-300">${fmtNum(x.st.econ)}</td><td class="py-1.5 text-center text-rose-300">${fmtNum(x.st.army)}</td>
          </tr>`).join('')}</tbody>
      </table></div>`);
  }


  function openLandNegotiationModal(pIdx) {
    const p = state.provinces[pIdx], pN = state.nations[state.playerId], oN = state.nations[p.owner];
    if (!p || !oN || p.isSea) return;
    const rel = pN.relations[p.owner] || 0;
    const ownerProvs = state.provinces.filter(x => !x.isSea && x.owner === p.owner).length;
    const isCap = oN.capitalIdx === p.idx;
    if (rel < -25 || (isCap && ownerProvs > 1)) {
      return toast(lang === 'ar' ? (isCap ? '❌ الدولة ترفض بيع عاصمتها!' : '❌ الدولة ترفض التفاوض بسبب سوء العلاقات (-25)!') : 'Refused!', 'err');
    }
    const aiAskPrice = Math.round((Math.round((p.econ * 6.5 + 18000 + (p.resource === 'oil' ? 48000 : 0)) * (window.globalCostMultiplier || 1.0))) * (rel >= 25 ? 0.82 : 1.12));
    let minAccept = Math.round(aiAskPrice * 0.88);
    showModal(lang === 'ar' ? `🤝 مفاوضة أخذ الأرض — ${getProvName(p)}` : `🤝 Land Negotiation — ${getProvName(p)}`, `
      <div class="space-y-3 text-xs">
        <div class="bg-slate-900 p-2.5 rounded-xl border border-slate-800 space-y-1">
          <div class="flex justify-between"><span>${oN.flag} ${getNationName(p.owner)}</span><span class="text-sky-300">${lang === 'ar' ? 'العلاقة:' : 'Rel:'} ${rel}</span></div>
          <div class="text-amber-300 font-bold">${lang === 'ar' ? `السعر الذي تعرضه الدولة للتنازل: 💰 ${fmtNum(aiAskPrice)}` : `AI Asking Price: 💰 ${fmtNum(aiAskPrice)}`}</div>
        </div>
        <div class="space-y-1">
          <div class="flex justify-between"><span>${lang === 'ar' ? 'عرضك المالي:' : 'Your Offer:'}</span><span id="neg-offer-lbl" class="font-bold text-emerald-400">💰 ${fmtNum(aiAskPrice)}</span></div>
          <input id="neg-offer-slider" type="range" min="${Math.round(aiAskPrice * 0.5)}" max="${Math.round(aiAskPrice * 1.4)}" step="200" value="${aiAskPrice}" class="w-full" />
        </div>
        <div id="neg-ai-reply" class="text-[11px] text-slate-300 bg-slate-900/60 p-2 rounded-lg border border-slate-800">${lang === 'ar' ? 'بانتظار موافقة الطرفين لإتمام نقل السيادة...' : 'Awaiting mutual agreement...'}</div>
        <button id="neg-send-btn" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl">✅ ${lang === 'ar' ? 'تقديم العرض والموافقة المتبادلة' : 'Send Offer & Agree'}</button>
      </div>
    `);
    const sl = document.getElementById('neg-offer-slider'), lbl = document.getElementById('neg-offer-lbl'), rep = document.getElementById('neg-ai-reply');
    sl.oninput = () => { lbl.textContent = '💰 ' + fmtNum(Number(sl.value)); };
    document.getElementById('neg-send-btn').onclick = () => {
      const offer = Number(sl.value);
      if (pN.gold <= 0 || pN.gold < offer) { spendGold(pN, offer); return; }
      if (offer < minAccept) {
        minAccept = Math.max(minAccept - 250, Math.round(aiAskPrice * 0.85));
        rep.className = 'text-[11px] text-amber-300 bg-rose-950/40 p-2 rounded-lg border border-rose-700/60';
        rep.textContent = lang === 'ar' ? `❌ ${getNationName(p.owner)} ترفض ${fmtNum(offer)} وتعرض عليك التنازل مقابل 💰 ${fmtNum(minAccept)}!` : `Refused! Counter-offer: 💰 ${fmtNum(minAccept)}`;
        playSound('war');
        return;
      }
      if (!spendGold(pN, offer)) return; oN.gold += offer;
      const oldOwner = p.owner;
      p.owner = state.playerId; p.stability = 82;
      state.captureFlashes.push({ pIdx: p.idx, color: pN.color, life: 1.5 });
      state.dirtyMap = true; playSound('capture'); closeModal();
      toast(lang === 'ar' ? `🤝 تمت الموافقة المتبادلة! ضُمّت ${getProvName(p)} مقابل ${fmtNum(offer)} 💰` : `🤝 Mutual Agreement! Acquired ${getProvName(p)}`, 'ok');
      logEvent(lang === 'ar' ? `🤝 اتفاقية أراضي: ضم ${getProvName(p)} من ${getNationName(oldOwner)} مقابل ${fmtNum(offer)} 💰` : `🤝 Land Treaty: ${getProvName(p)}`);
      if (state.provinces.filter(x => !x.isSea && x.owner === oldOwner).length === 0) handleNationAnnexed(oldOwner, state.playerId);
      updateHUD(); openProvincePanel(p.idx);
    };
  }

  function openDiplomacyModal(targetId) {
    const pN = state.nations[state.playerId], tN = state.nations[targetId];
    if (!tN) return;
    if (!pN.relations) pN.relations = {};
    if (!tN.relations) tN.relations = {};
    if (!pN.warScore) pN.warScore = {};
    const atWar = !!(pN.wars && pN.wars.has(targetId)), ws = pN.warScore[targetId] || 0;
    const relVal = pN.relations[targetId] || 0;
    const relColor = relVal >= 20 ? 'text-emerald-400' : (relVal < 0 ? 'text-rose-400' : 'text-slate-300');
    const isProtected = pN.allies.has(targetId) || pN.nap.has(targetId);
    const warRiskPct = atWar ? 100 : (isProtected ? 0 : (relVal <= -50 ? 18 : (relVal < 0 ? 6 : (relVal <= 25 ? 1.5 : 0.1))));
    const riskColor = warRiskPct >= 15 ? 'text-rose-400' : (warRiskPct >= 5 ? 'text-amber-400' : 'text-emerald-400');
    showModal(`${t('diplomacyTitle')} ${tN.flag} ${getNationName(targetId)}`, `
      <div class="text-xs text-slate-300 mb-2 flex flex-wrap items-center justify-between gap-2 bg-slate-900 p-2.5 rounded-lg border border-slate-700">
        <span>${t('relation')} <b class="${relColor}">${relVal > 0 ? '+' + relVal : relVal}</b></span>
        ${atWar
          ? `<span class="text-amber-400 font-bold">War Score: ${ws}%</span>`
          : `<span class="${riskColor} font-bold">${lang === 'ar' ? `⚠️ خطر إعلان الحرب: ${warRiskPct}%/دور` : `⚠️ War Risk: ${warRiskPct}%/turn`}</span>`}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${atWar
          ? `<button id="dip-peace" class="bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs">🕊️ ${t('peaceTreaty')}</button>`
          : `<button id="dip-war" class="bg-rose-600 text-white font-bold py-2.5 rounded-xl text-xs">⚔️ ${t('declareWar')}</button>`}
        <button id="dip-improve" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs border border-emerald-400/50">💌 ${t('improveRel')} (+25)</button>
        <button id="dip-ally" class="bg-indigo-600 text-white font-bold py-2.5 rounded-xl text-xs">🤝 ${t('alliance')}</button>
        <button id="dip-nap" class="bg-cyan-700 text-white font-bold py-2.5 rounded-xl text-xs">📜 ${t('napPact')}</button>
        <button id="dip-trade" class="bg-amber-600 text-white font-bold py-2.5 rounded-xl text-xs">🚢 ${t('tradeAg')}</button>
        <button id="dip-gift" class="bg-teal-600 hover:bg-teal-500 text-white font-bold py-2.5 rounded-xl text-xs border border-teal-400/50">🎁 ${t('giftGold')} (+35)</button>
        <button id="dip-vassal" class="bg-purple-800 text-white font-bold py-2.5 rounded-xl text-xs">👑 ${t('vassalize')}</button>
        <button id="dip-ultimatum" class="bg-purple-600 text-white font-bold py-2.5 rounded-xl text-xs">⚡ ${t('ultimatum')}</button>
      </div>
      <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-800 space-y-2 mt-2">
        <div class="flex justify-between text-xs"><span class="text-orange-400 font-bold">🔥 ${t('supportRebels')}</span><span id="reb-amt-lbl" class="font-bold text-amber-300">💰 5,000</span></div>
        <input id="reb-amt-slider" type="range" min="3000" max="25000" step="1000" value="5000" class="w-full" />
        <button id="dip-rebels" class="w-full bg-orange-700 text-white font-bold py-2 rounded-xl text-xs">${lang === 'ar' ? 'إرسال المال لإشعال الثورة' : 'Spark Revolution'}</button>
      </div>
    `);
    const rebS = document.getElementById('reb-amt-slider'), rebL = document.getElementById('reb-amt-lbl');
    rebS.addEventListener('input', () => { rebL.textContent = '💰 ' + fmtNum(Number(rebS.value)); });
    const truceKey = (a, b) => [a, b].sort().join('__');
    window.peaceTruces = window.peaceTruces || {};
    window.peaceOfferCooldowns = window.peaceOfferCooldowns || {};
    const applyPeaceTruce = (a, b, turns = 4) => {
      window.peaceTruces[truceKey(a, b)] = state.turn + turns;
    };
    if (atWar) document.getElementById('dip-peace').addEventListener('click', () => {
      const offerCd = window.peaceOfferCooldowns[targetId] || 0;
      if (state.turn < offerCd) {
        return toast(lang === 'ar' ? `⏳ رفضت الدولة مؤخراً! انتظر ${offerCd - state.turn} دور قبل عرض سلام جديد` : `⏳ Peace offer on cooldown (${offerCd - state.turn} turns left)`, 'err');
      }
      // Probabilistic AI acceptance based on War Score!
      const acceptChance = ws >= 55 ? 0.90 : (ws >= 30 ? 0.70 : (ws >= 15 ? 0.45 : 0.20));
      const borderTarget = state.provinces.find(p => !p.isSea && p.owner === targetId && p.neighbors.some(ni => state.provinces[ni] && !state.provinces[ni].isSea && state.provinces[ni].owner === state.playerId));
      if (Math.random() >= acceptChance) {
        window.peaceOfferCooldowns[targetId] = state.turn + 1;
        playSound('click');
        return toast(lang === 'ar' ? `❌ رفضت ${getNationName(targetId)} معاهدة السلام! (احتمال القبول: ${Math.round(acceptChance * 100)}% — ارفع نسبة الانتصار في الحرب)` : `❌ ${getNationName(targetId)} rejected peace! (${Math.round(acceptChance * 100)}% chance)`, 'err');
      }
      if (ws >= 25 && borderTarget) {
        showModal(lang === 'ar' ? `🕊️ مفاوضات السلام — ${getNationName(targetId)}` : `🕊️ Peace Talks — ${getNationName(targetId)}`, `
          <div class="space-y-3 text-xs">
            <div class="bg-slate-900 p-2.5 rounded-xl border border-slate-800">${lang === 'ar' ? `وافقت الدولة على التفاوض! نسبة انتصارك: <b class="text-emerald-400">${ws}%</b> — سيتم فرض <b>هدنة 4 أدوار</b>.` : `War Score: <b>${ws}%</b> — 4-turn truce will apply.`}</div>
            <button id="peace-white" class="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 rounded-xl">🕊️ ${lang === 'ar' ? 'سلام عادل (+1,500 💰 تعويضات + هدنة 4 أدوار)' : 'Peace + 1,500 Gold (4-turn truce)'}</button>
            <button id="peace-land" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl">🗺️ ${lang === 'ar' ? `مطالبة بضم محافظة ${getProvName(borderTarget)} في المعاهدة` : `Demand ${getProvName(borderTarget)}`}</button>
          </div>
        `);
        document.getElementById('peace-white').onclick = () => {
          pN.wars.delete(targetId); tN.wars.delete(state.playerId); pN.gold += 1500; pN.relations[targetId] = 0; tN.relations[state.playerId] = 0;
          applyPeaceTruce(state.playerId, targetId, 4);
          playSound('capture'); closeModal(); updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(state.selectedProvIdx);
          toast(lang === 'ar' ? `🕊️ تم توقيع معاهدة السلام! هدنة إلزامية لمدة 4 أدوار.` : `🕊️ Peace treaty signed! 4-turn truce active.`, 'ok');
        };
        document.getElementById('peace-land').onclick = () => {
          borderTarget.owner = state.playerId; borderTarget.stability = 76;
          pN.wars.delete(targetId); tN.wars.delete(state.playerId); pN.relations[targetId] = -10; tN.relations[state.playerId] = -10;
          applyPeaceTruce(state.playerId, targetId, 4);
          state.captureFlashes.push({ pIdx: borderTarget.idx, color: pN.color, life: 1.5 });
          state.dirtyMap = true; playSound('capture'); closeModal();
          if (state.provinces.filter(x => !x.isSea && x.owner === targetId).length === 0) handleNationAnnexed(targetId, state.playerId);
          updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(borderTarget.idx);
          toast(lang === 'ar' ? `🕊️ تم توقيع السلام وضم ${getProvName(borderTarget)}! هدنة 4 أدوار.` : `🕊️ Peace & Annexed ${getProvName(borderTarget)}! 4-turn truce.`, 'ok');
        };
      } else {
        pN.wars.delete(targetId); tN.wars.delete(state.playerId); pN.relations[targetId] = 0; tN.relations[state.playerId] = 0;
        applyPeaceTruce(state.playerId, targetId, 4);
        playSound('capture'); closeModal(); updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(state.selectedProvIdx);
        toast(lang === 'ar' ? `🕊️ وافقت ${getNationName(targetId)} على السلام! هدنة إلزامية لمدة 4 أدوار.` : `🕊️ Peace accepted! 4-turn truce active.`, 'ok');
      }
    });
    else document.getElementById('dip-war').addEventListener('click', () => {
      const truceUntil = window.peaceTruces[truceKey(state.playerId, targetId)] || 0;
      if (state.turn < truceUntil) return toast(lang === 'ar' ? `🕊️ هدنة سلام سارية! انتظر ${truceUntil - state.turn} أدوار قبل إعلان الحرب مجدداً` : `🕊️ Truce active! Wait ${truceUntil - state.turn} turns`, 'err');
      if (pN.dp < 1) return toast(t('notEnoughDP'), 'err');
      pN.dp -= 1; setWar(state.playerId, targetId); playSound('war'); closeModal(); updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(state.selectedProvIdx);
    });
    document.getElementById('dip-improve').addEventListener('click', () => { if (pN.dp < 1) return toast(t('notEnoughDP'), 'err'); if (!spendGold(pN, getInflatedCost(18000))) return; pN.dp -= 1; const nr = Math.min(100, (pN.relations[targetId] || 0) + 25); pN.relations[targetId] = nr; tN.relations[state.playerId] = nr; playSound('coin'); updateHUD(); toast(lang === 'ar' ? '💚 تحسّنت العلاقات (+25)!' : '💚 Relations improved (+25)!', 'ok'); openDiplomacyModal(targetId); });
    document.getElementById('dip-ally').addEventListener('click', () => { if ((pN.relations[targetId] || 0) < 20) return toast(lang === 'ar' ? 'حسن العلاقات (+20)' : 'Improve relations first', 'err'); setAlliance(state.playerId, targetId); playSound('capture'); closeModal(); });
    document.getElementById('dip-nap').addEventListener('click', () => { if (atWar) return toast(lang === 'ar' ? '⚠️ لا يمكن توقيع عدم اعتداء أثناء الحرب!' : '⚠️ Cannot sign NAP during war!', 'err'); if ((pN.relations[targetId] || 0) < -20) return toast(lang === 'ar' ? '⚠️ العلاقات متوترة جداً! حسّنها أولاً (-20 على الأقل)' : '⚠️ Relations too hostile! Improve them first.', 'err'); if (pN.dp < 1) return toast(t('notEnoughDP'), 'err'); pN.dp -= 1; if (!pN.nap) pN.nap = new Set(); if (!tN.nap) tN.nap = new Set(); pN.nap.add(targetId); tN.nap.add(state.playerId); playSound('coin'); toast(lang === 'ar' ? 'تم توقيع ميثاق عدم الاعتداء!' : 'Non-Aggression Pact signed!', 'ok'); closeModal(); });
    document.getElementById('dip-trade').addEventListener('click', () => { if (atWar) return toast(lang === 'ar' ? '⚠️ لا يمكن توقيع تجارة أثناء الحرب!' : '⚠️ Cannot sign trade during war!', 'err'); if (!spendGold(pN, getInflatedCost(28000))) return; if (!pN.trade) pN.trade = new Set(); if (!tN.trade) tN.trade = new Set(); pN.trade.add(targetId); tN.trade.add(state.playerId); playSound('coin'); updateHUD(); toast(lang === 'ar' ? 'تمت اتفاقية التجارة في الاتجاهين!' : 'Trade Signed!', 'ok'); });
    document.getElementById('dip-gift').addEventListener('click', () => { const gc = getInflatedCost(35000); if (!spendGold(pN, gc)) return; tN.gold += gc; const nr = Math.min(100, (pN.relations[targetId] || 0) + 35); pN.relations[targetId] = nr; tN.relations[state.playerId] = nr; playSound('coin'); updateHUD(); toast(lang === 'ar' ? '🎁 تم إرسال الهدية وتحسين العلاقات (+35)!' : '🎁 Gift sent (+35 relations)!', 'ok'); openDiplomacyModal(targetId); });
    document.getElementById('dip-vassal').addEventListener('click', () => {
      const pSt = calcNationStats(state.playerId), tSt = calcNationStats(targetId);
      if (pSt.army > tSt.army * 2.0 && (pN.relations[targetId] || 0) >= 15) {
        tN.vassalOf = state.playerId; setAlliance(state.playerId, targetId);
        playSound('victory'); toast(lang === 'ar' ? `👑 أصبحت ${getNationName(targetId)} دولة تابعة لك!` : `👑 ${getNationName(targetId)} is now your Vassal!`, 'ok'); closeModal();
      } else toast(lang === 'ar' ? 'تحتاج جيشاً أقوى وعلاقات +15 لفرض التبعية!' : 'Need stronger army & +15 relations!', 'err');
    });
    document.getElementById('dip-rebels').addEventListener('click', () => {
      const amt = Number(rebS.value); if (!spendGold(pN, amt)) return;
      const targetProvs = state.provinces.filter(p => !p.isSea && p.owner === targetId);
      targetProvs.forEach(p => { p.stability = Math.max(10, p.stability - Math.round(amt / 120)); });
      if (targetProvs.length > 1 && Math.random() < Math.min(0.95, amt / 5500)) spawnRevolution(targetProvs[Math.floor(Math.random() * targetProvs.length)]);
      playSound('war'); updateHUD(); toast(lang === 'ar' ? 'تم تمويل الثوار!' : 'Funded!', 'ok');
    });
    document.getElementById('dip-ultimatum').addEventListener('click', () => {
      if (pN.dp < 2) return toast(lang === 'ar' ? '⚠️ الإنذار النهائي يتطلب 2 نقاط دبلوماسية (DP)!' : '⚠️ Ultimatum requires 2 DP!', 'err');
      window.ultimatumCooldowns = window.ultimatumCooldowns || {};
      const cdTurn = window.ultimatumCooldowns[targetId] || 0;
      if (state.turn < cdTurn) return toast(lang === 'ar' ? `⏳ يجب الانتظار ${cdTurn - state.turn} أدوار قبل إنذار هذه الدولة مجدداً` : `⏳ Wait ${cdTurn - state.turn} turns before another ultimatum`, 'err');
      if (!spendGold(pN, getInflatedCost(35000))) return;
      pN.dp -= 2;
      window.ultimatumCooldowns[targetId] = state.turn + 3;

      // Ultimatum ALWAYS severely drops relations with target (-45)!
      const nextRel = Math.max(-100, (pN.relations[targetId] || 0) - 45);
      pN.relations[targetId] = nextRel;
      tN.relations[state.playerId] = nextRel;

      const pSt = calcNationStats(state.playerId), tSt = calcNationStats(targetId);
      const borderP = state.provinces.find(p => !p.isSea && p.owner === targetId && p.neighbors.some(ni => state.provinces[ni] && !state.provinces[ni].isSea && state.provinces[ni].owner === state.playerId));
      // Only succeeds if overwhelmingly stronger (2.6x) AND target does not defy (55% chance)
      if (pSt.army > tSt.army * 2.6 && borderP && Math.random() < 0.55) {
        borderP.owner = state.playerId; borderP.stability = 48;
        state.dirtyMap = true; playSound('capture'); closeModal(); updateHUD();
        if (state.provinces.filter(p => !p.isSea && p.owner === targetId).length === 0) handleNationAnnexed(targetId, state.playerId);
        toast(lang === 'ar' ? `⚡ استسلمت ${getNationName(targetId)} تحت التهديد وتنازلت عن ${getProvName(borderP)} (-45 علاقات)!` : `⚡ ${getNationName(targetId)} ceded ${getProvName(borderP)} (-45 relations)!`, 'ok');
        return;
      }
      // Refused! Relations dropped -45, high chance of immediate war if negative
      if (nextRel <= -30 || Math.random() < 0.60) {
        setWar(state.playerId, targetId); playSound('war');
        toast(lang === 'ar' ? `🔥 رفضت ${getNationName(targetId)} الإنذار النهائي وأعلنت الحرب! (-45 علاقات)` : `🔥 Ultimatum rejected! War declared! (-45 relations)`, 'err');
      } else {
        playSound('click');
        toast(lang === 'ar' ? `⚡ رفضت ${getNationName(targetId)} الإنذار النهائي وساءت العلاقات (-45)!` : `⚡ Ultimatum rejected! Relations -45!`, 'err');
      }
      updateHUD(); closeModal();
    });
  }

  function openSearchModal() {
    showModal(lang === 'ar' ? '🔍 بحث عن دولة أو محافظة أو بحر' : '🔍 Search', `
      <input id="map-search-inp" type="text" placeholder="${lang === 'ar' ? 'اكتب الاسم...' : 'Search...'}" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white mb-2" />
      <div id="map-search-res" class="max-h-60 overflow-y-auto space-y-1"></div>
    `);
    const inp = document.getElementById('map-search-inp'), res = document.getElementById('map-search-res');
    const render = () => {
      const q = inp.value.trim().toLowerCase();
      const hits = state.provinces.filter(p => !q || p.name.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q)).slice(0, 35);
      res.innerHTML = hits.map(p => `<button class="srch-hit w-full flex justify-between items-center bg-slate-900/80 hover:bg-slate-800 px-3 py-1.5 rounded-lg text-xs" data-pidx="${p.idx}">
        <span>${p.isSea ? '🌊' : ((state.nations[p.owner] && state.nations[p.owner].flag) || '🏳️')} ${getProvName(p)}</span><span class="text-slate-400">${getNationName(p.owner)}</span>
      </button>`).join('');
      res.querySelectorAll('.srch-hit').forEach(b => b.addEventListener('click', () => {
        const idx = Number(b.dataset.pidx), p = state.provinces[idx]; closeModal(); focusOnPoint(p.centroid[0], p.centroid[1], 4.0); state.selectedProvIdx = idx; openProvincePanel(idx);
      }));
    };
    inp.addEventListener('input', render); render();
  }

  // ==================== WIRE UP ====================
  function applyI18n() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('btn-start-lang').textContent = lang === 'ar' ? 'EN' : 'AR';
    document.querySelectorAll('[data-i18n]').forEach(el => { const k = el.getAttribute('data-i18n'); if (I18N[lang][k]) el.textContent = I18N[lang][k]; });
    state.dirtyMap = true; updateHUD();
    if (state.selectedProvIdx !== null) openProvincePanel(state.selectedProvIdx);
  }


  function getRecruitableManpower(p, n) {
    if (!p || p.isSea || !p.pop || p.pop < 5000) return 0;
    const ideoProf = (typeof getIdeologyBuffs === 'function' && n) ? getIdeologyBuffs(n.ideology) : null;
    const baseRate = (ideoProf && ideoProf.manpowerRate) ? ideoProf.manpowerRate : 0.0165;
    const totalRate = Math.min(0.055, baseRate + (n && n.tech ? (n.tech.pop || 0) * 0.002 : 0));
    return Math.max(100, Math.min(250000, Math.floor(p.pop * totalRate)));
  }

  function processRandomEventsAndDisasters() {
    const pN = state.nations[state.playerId], pSt = calcNationStats(state.playerId);
    const owned = state.provinces.filter(p => !p.isSea && p.owner === state.playerId);
    if (!pN || owned.length === 0) return;

    // 1. Proportional Famine Risk (higher when poor, in debt, weak, or out of wheat!)
    let famineChance = 0.015;
    if (pN.gold < 0) famineChance += Math.min(0.28, Math.abs(pN.gold) / 14000);
    else if (pN.gold < -2000) famineChance += 0.06;
    if (pN.wheat <= 0) famineChance += 0.18;
    if (pN.wheat <= 0 && (pSt.provCount <= 2 || pSt.happy < 40)) famineChance += 0.05;
    const avgFarms = owned.reduce((s, x) => s + (x.buildings.farm || 0), 0) / owned.length;
    famineChance = (pN.wheat <= 0 || pN.gold < -2000) ? Math.max(0.02, famineChance - avgFarms * 0.02) : 0;

    if (Math.random() < famineChance) {
      const tp = owned[Math.floor(Math.random() * owned.length)];
      const sev = pN.wheat <= 0 ? 0.08 : 0.045;
      tp.pop = Math.max(60000, Math.round(tp.pop * (1 - sev)));
      tp.stability = Math.max(15, tp.stability - 8);
      state.hazards.push({ pIdx: tp.idx, icon: '🍞❌', life: 2.5 });
      state.floats.push({ x: tp.centroid[0], y: tp.centroid[1], text: lang === 'ar' ? 'مجاعة!' : 'Famine!', color: '#f97316', life: 2.0 });
      toast(lang === 'ar' ? `🍞❌ مجاعة تضرب ${getProvName(tp)} بسبب ضعف الموارد أو المال!` : `🍞❌ Famine struck ${getProvName(tp)}!`, 'err');
      logEvent(lang === 'ar' ? `🍞❌ مجاعة في ${getProvName(tp)} (-${Math.round(sev * 100)}% سكان)` : `🍞❌ Famine in ${getProvName(tp)}`);
      return;
    }

    // 2. Natural Disasters & Hazards (~3.5% per turn, with 4-turn cooldown)
    if ((state.turn - (state.lastDisasterTurn || 0)) >= 4 && Math.random() < 0.035) {
      state.lastDisasterTurn = state.turn;
      const tp = owned[Math.floor(Math.random() * owned.length)];
      const disasters = tp.coastal
        ? [{ icon: '🌊', ar: 'فيضان ساحلي عارم', en: 'Coastal Flood' }, { icon: '🌪️', ar: 'إعصار مدمر', en: 'Hurricane' }]
        : tp.terrain === 'mountain'
          ? [{ icon: '🌋', ar: 'زلزال قوي', en: 'Earthquake' }, { icon: '❄️', ar: 'عاصفة ثلجية', en: 'Blizzard' }]
          : [{ icon: '☀️', ar: 'موجة جفاف شديدة', en: 'Severe Drought' }, { icon: '🌋', ar: 'هزة أرضية', en: 'Tremor' }];
      const d = disasters[Math.floor(Math.random() * disasters.length)];
      const mit = tp.infra >= 4 ? 0.6 : 1.0;
      tp.econ = Math.max(150, Math.round(tp.econ * (1 - 0.14 * mit)));
      tp.pop = Math.max(50000, Math.round(tp.pop * (1 - 0.03 * mit)));
      if (tp.infra > 1 && Math.random() < 0.45 * mit) tp.infra--;
      state.hazards.push({ pIdx: tp.idx, icon: d.icon, life: 2.5 });
      state.shakeTime = 0.35;
      state.floats.push({ x: tp.centroid[0], y: tp.centroid[1], text: `${d.icon} ${lang === 'ar' ? d.ar : d.en}`, color: '#fb923c', life: 2.0 });
      toast(`${d.icon} ${lang === 'ar' ? `كارثة طبيعية (${d.ar}) في ${getProvName(tp)}!` : `${d.en} in ${getProvName(tp)}!`}`, 'err');
      logEvent(`${d.icon} ${lang === 'ar' ? d.ar : d.en} — ${getProvName(tp)}`);
      return;
    }

    // 3. Random Interactive National Campaigns (~7% per turn)
    if (Math.random() < 0.07 && document.getElementById('modal-backdrop').classList.contains('hidden')) {
      const tp = owned[Math.floor(Math.random() * owned.length)];
      const roll = Math.random();
      if (roll < 0.34) {
        showModal(lang === 'ar' ? '📣 حملة تعبئة وتبرعات وطنية' : '📣 National Mobilization Campaign', `
          <div class="space-y-3 text-xs">
            <p class="text-slate-300">${lang === 'ar' ? `انطلقت حملة شعبية في ${getProvName(tp)}! كيف ستستثمر هذا الحماس؟` : `A popular campaign started in ${getProvName(tp)}!`}</p>
            <div class="grid grid-cols-1 gap-2">
              <button id="camp-opt-1" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl">🪖 ${lang === 'ar' ? 'تجنيد متطوعين (+1,500 جندي مجاناً)' : 'Volunteer Army (+1,500 Troops)'}</button>
              <button id="camp-opt-2" class="bg-amber-600 hover:bg-amber-500 text-white font-bold py-2 rounded-xl">💰 ${lang === 'ar' ? 'سندات وطنية (+3,500 ذهب)' : 'War Bonds (+3,500 Gold)'}</button>
            </div>
          </div>
        `);
        document.getElementById('camp-opt-1').onclick = () => { tp.troops += 1500; closeModal(); updateHUD(); toast('🪖 +1,500', 'ok'); };
        document.getElementById('camp-opt-2').onclick = () => { pN.gold += 3500; closeModal(); updateHUD(); toast('💰 +3,500', 'ok'); };
      } else if (roll < 0.68) {
        tp.resource = 'oil'; tp.econ += 900; pN.oil = (pN.oil || 0) + 25;
        toast(lang === 'ar' ? `🛢️ اكتشاف حقل بترول جديد في ${getProvName(tp)}! (+900 اقتصاد و +25 بترول)` : `🛢️ New Oil Field in ${getProvName(tp)}!`, 'ok');
        logEvent(lang === 'ar' ? `🛢️ اكتشاف حقل بترول في ${getProvName(tp)}` : `🛢️ Oil discovered in ${getProvName(tp)}`);
      } else {
        owned.forEach(x => { x.stability = Math.min(100, x.stability + 6); });
        toast(lang === 'ar' ? '🎉 حملة وحدة وطنية رفعت الاستقرار في كل المحافظات!' : '🎉 National Unity Campaign (+6% Stability)!', 'ok');
      }
    }
  }

  function openProvinceDevelopModal(idx) {
    const p = state.provinces[idx], n = state.nations[state.playerId];
    if (!p || p.isSea || p.owner !== state.playerId) return;
    const pkgCost = 12000;
    const maxRec = getRecruitableManpower(p, n);
    showModal(lang === 'ar' ? `🏙️ التطوير الشامل — ${getProvName(p)}` : `🏙️ Province Development — ${getProvName(p)}`, `
      <div class="space-y-3 text-xs">
        <div class="grid grid-cols-2 gap-2 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
          <div><span class="text-slate-400">${lang === 'ar' ? 'السكان:' : 'Population:'}</span> <b class="text-sky-300">${fmtNum(p.pop)}</b></div>
          <div><span class="text-slate-400">${lang === 'ar' ? 'المتاح للتجنيد:' : 'Manpower:'}</span> <b class="text-emerald-300">${fmtNum(maxRec)}</b></div>
          <div><span class="text-slate-400">${lang === 'ar' ? 'البنية التحتية:' : 'Infra:'}</span> <b class="text-purple-300">Lv.${p.infra}/5</b></div>
          <div><span class="text-slate-400">${lang === 'ar' ? 'الاقتصاد:' : 'Economy:'}</span> <b class="text-amber-300">${fmtNum(p.econ)}</b></div>
        </div>
        <button id="btn-dev-pkg" class="w-full bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 font-extrabold py-2.5 rounded-xl">⚡ ${lang === 'ar' ? `باقة تطوير شامل فوري (بنية + اقتصاد + استقرار) — 💰 ${fmtNum(pkgCost)}` : `Instant Full Package — 💰 ${fmtNum(pkgCost)}`}</button>
        <div class="text-[11px] font-bold text-cyan-300">${lang === 'ar' ? 'بناء وتطوير المنشآت المتخصصة (بما فيها مصافي البترول):' : 'Build Specialized Facilities:'}</div>
        <div class="grid grid-cols-2 gap-1.5">${Object.keys(BUILDING_DEFS).map(bt => {
          const bd = BUILDING_DEFS[bt], cur = p.buildings[bt] || 0;
          return `<button class="dev-bld bg-slate-900 hover:bg-slate-800 border border-slate-700 p-2 rounded-xl text-start" data-b="${bt}">
            <div class="font-bold">${bd.icon} ${lang === 'ar' ? bd.ar : bd.en} (Lv.${cur})</div>
            <div class="text-amber-400">💰 ${fmtNum(bd.cost)}</div>
          </button>`;
        }).join('')}</div>
      </div>
    `);
    document.getElementById('btn-dev-pkg').onclick = () => {
      if (!spendGold(n, pkgCost)) return; p.infra = Math.min(5, p.infra + 1); p.econ += 800; p.stability = Math.min(100, p.stability + 12);
      state.dirtyMap = true; playSound('capture'); updateHUD(); openProvincePanel(p.idx); openProvinceDevelopModal(p.idx);
      toast(lang === 'ar' ? '🏙️ تم التطوير الشامل للمحافظة بنجاح!' : '🏙️ Province upgraded!', 'ok');
    };
    document.querySelectorAll('.dev-bld').forEach(b => b.onclick = () => {
      const bt = b.dataset.b, bd = BUILDING_DEFS[bt];
      if (!spendGold(n, bd.cost)) return;
      p.buildings[bt] = (p.buildings[bt] || 0) + 1;
      if (bt === 'port') state.dirtyMap = true;
      playSound('coin'); updateHUD(); openProvincePanel(p.idx); openProvinceDevelopModal(p.idx);
    });
  }


  function saveGameState(silent = false) {
    try {
      const nationsData = {};
      Object.keys(state.nations).forEach(nid => {
        const x = state.nations[nid];
        nationsData[nid] = {
          gold: x.gold, wheat: x.wheat, oil: x.oil || 0, nukes: x.nukes, formed: x.formed,
          nameAr: x.nameAr, nameEn: x.nameEn, flag: x.flag, color: x.color, ideology: x.ideology,
          sciencePoints: x.sciencePoints, researchProgress: x.researchProgress, tech: x.tech,
          cultureLevel: x.cultureLevel, culturePts: x.culturePts, vassalOf: x.vassalOf,
          taxRate: x.taxRate, goodsRate: x.goodsRate, researchRate: x.researchRate, investRate: x.investRate, investLevel: x.investLevel,
          wars: Array.from(x.wars), allies: Array.from(x.allies), nap: Array.from(x.nap), trade: Array.from(x.trade),
          relations: x.relations, warScore: x.warScore
        };
      });
      const payload = {
        scenario: state.scenario, playerId: state.playerId, turn: state.turn, year: state.year, month: state.month,
        nuclearMod: state.nuclearMod, events: state.events,
        nations: nationsData,
        provs: state.provinces.map(p => p.isSea ? { f: p.fleets } : {
          o: p.owner, c: p.coreOwner, t: p.troops, p: p.pop, e: p.econ, inf: p.infra, st: p.stability, res: p.resource, b: p.buildings
        })
      };
      localStorage.setItem('apex_history_save_v1', JSON.stringify(payload));
      if (!silent) toast(lang === 'ar' ? '💾 تم حفظ اللعبة وسجل الحروب بنجاح!' : '💾 Game & War History Saved!', 'ok');
    } catch (e) { if (!silent) toast('Save error', 'err'); }
  }

  function loadGameState() {
    try {
      const raw = localStorage.getItem('apex_history_save_v1') || localStorage.getItem('aoh2_world_save');
      if (!raw) return false;
      const data = JSON.parse(raw);
      state.nuclearMod = data.nuclearMod !== undefined ? data.nuclearMod : true;
      initCampaign(data.scenario || 'modern', data.playerId || '818', true);
      state.turn = data.turn || 1; state.year = data.year || 2026; state.month = data.month || 0;
      if (data.events) state.events = data.events;
      if (data.nations) {
        Object.keys(data.nations).forEach(nid => {
          const sn = data.nations[nid];
          if (!state.nations[nid]) state.nations[nid] = createNationEntry(nid, sn.nameAr, sn.nameEn, sn.flag, sn.color, sn.ideology, 2, 0.35, state.playerId);
          const tn = state.nations[nid];
          Object.assign(tn, sn);
          tn.wars = new Set(sn.wars || []);
          tn.allies = new Set(sn.allies || []);
          tn.nap = new Set(sn.nap || []);
          tn.trade = new Set(sn.trade || []);
        });
      }
      (data.provs || []).forEach((sp, i) => {
        if (!state.provinces[i]) return;
        if (sp.f) state.provinces[i].fleets = sp.f;
        else {
          state.provinces[i].owner = sp.o;
          if (sp.c) state.provinces[i].coreOwner = sp.c;
          state.provinces[i].troops = sp.t;
          if (sp.p) state.provinces[i].pop = sp.p;
          state.provinces[i].econ = sp.e;
          if (sp.inf) state.provinces[i].infra = sp.inf;
          if (sp.st !== undefined) state.provinces[i].stability = Math.max(0, Math.min(100, sp.st));
          if (sp.res) state.provinces[i].resource = sp.res;
          if (sp.b) state.provinces[i].buildings = sp.b;
        }
      });
      state.dirtyMap = true;
      document.getElementById('start-screen').classList.add('hidden');
      const pProvs = state.provinces.filter(p => !p.isSea && p.owner === state.playerId);
      if (pProvs.length > 0) focusOnPoint(pProvs[0].centroid[0], pProvs[0].centroid[1], 2.8);
      updateSpeedButtons(); updateHUD();
      toast(lang === 'ar' ? '▶️ تم استكمال الحرب واللعبة المحفوظة!' : '▶️ Saved Campaign Resumed!', 'ok');
      return true;
    } catch (e) { console.error(e); return false; }
  }

  function confirmStartNewGame(onConfirm) {
    let hasSave = false;
    try { hasSave = !!(localStorage.getItem('apex_history_save_v1') || localStorage.getItem('aoh2_world_save')); } catch (e) {}
    if (!hasSave) return onConfirm();
    showModal(lang === 'ar' ? '⚔️ لديك جيم محفوظ' : '⚔️ Saved Game Found', `
      <div class="space-y-3 text-center py-2">
        <div class="text-sm font-bold text-slate-200">${lang === 'ar' ? 'هل تريد أن تكمل الجيم المحفوظ أم تبدأ جيم جديد؟' : 'Do you want to continue your saved game or start a new game?'}</div>
        <div class="grid grid-cols-1 gap-2">
          <button id="confirm-cont-btn" class="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-2.5 rounded-xl text-xs">▶️ ${lang === 'ar' ? 'نعم، كمل الجيم المحفوظ' : 'Continue Saved Game'}</button>
          <button id="confirm-new-yes" class="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl text-xs">🆕 ${lang === 'ar' ? 'لا، ابدأ جيم جديد' : 'Start New Game'}</button>
          <button id="confirm-new-no" class="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 rounded-xl text-xs border border-slate-600">↩️ ${lang === 'ar' ? 'رجوع للقائمة' : 'Back'}</button>
        </div>
      </div>
    `);
    document.getElementById('confirm-cont-btn').onclick = () => { closeModal(); loadGameState(); };
    document.getElementById('confirm-new-yes').onclick = () => { closeModal(); onConfirm(); };
    document.getElementById('confirm-new-no').onclick = () => { closeModal(); };
  }

  function bindEvents() {
    window.addEventListener('resize', resizeCanvas);
    document.getElementById('retry-load-btn').addEventListener('click', loadWorldMap);

    const cmdDrawer = document.getElementById('command-drawer');
    document.getElementById('btn-command-menu').addEventListener('click', () => cmdDrawer.classList.toggle('hidden'));
    document.getElementById('btn-close-cmd').addEventListener('click', () => cmdDrawer.classList.add('hidden'));
    const closeCmd = () => cmdDrawer.classList.add('hidden');

    document.querySelectorAll('.scen-btn').forEach(b => b.addEventListener('click', () => {
      pendingStartScenario = b.dataset.scen;
      document.querySelectorAll('.scen-btn').forEach(x => { x.classList.remove('border-amber-400', 'bg-amber-500/15'); x.classList.add('border-slate-700', 'bg-slate-900/80'); });
      b.classList.add('border-amber-400', 'bg-amber-500/15'); b.classList.remove('border-slate-700', 'bg-slate-900/80');
      initCampaign(pendingStartScenario, pendingStartNation, true); renderStartNationGrid(document.getElementById('start-nation-search').value);
    }));
    document.getElementById('start-nation-search').addEventListener('input', (e) => renderStartNationGrid(e.target.value));
    document.getElementById('btn-start-campaign').addEventListener('click', () => {
      confirmStartNewGame(() => {
        state.nuclearMod = document.getElementById('chk-nuclear-mod').checked;
        document.getElementById('start-screen').classList.add('hidden');
        initCampaign(pendingStartScenario, pendingStartNation, false); playSound('capture');
      });
    });
    document.getElementById('btn-start-lang').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; applyI18n(); renderStartNationGrid(document.getElementById('start-nation-search').value); });
    document.getElementById('btn-load-save').addEventListener('click', () => { loadGameState(); });

    document.getElementById('btn-form-empire').addEventListener('click', () => {
      const formable = checkFormableEmpire(), n = state.nations[state.playerId];
      if (!formable || !n) return;
      n.nameAr = formable.ar; n.nameEn = formable.en; n.flag = formable.flag; n.color = formable.color;
      n.formed = true; n.tech.mil = Math.min(15, n.tech.mil + 3); n.tech.econ = Math.min(15, n.tech.econ + 3);
      state.dirtyMap = true; updateHUD();
      showVictoryBanner(`👑 ${lang === 'ar' ? formable.ar : formable.en}`, lang === 'ar' ? 'زادت قوتك العسكرية والاقتصادية!' : 'Power & Economy Boosted!', formable.flag);
    });
    document.getElementById('btn-pending-offers').addEventListener('click', openOffersModal);

    [0, 1, 2, 4].forEach(s => document.getElementById('btn-speed-' + s).addEventListener('click', () => { state.speed = s; updateSpeedButtons(); playSound('click'); }));
    document.getElementById('btn-next-turn').addEventListener('click', () => { playSound('click'); advanceTurn(); });
    document.getElementById('select-map-mode').addEventListener('change', (e) => { state.mapMode = e.target.value; state.dirtyMap = true; closeCmd(); });

    document.getElementById('btn-draw-sector').addEventListener('click', () => {
      closeCmd(); state.drawMode = !state.drawMode; canvas.classList.toggle('draw-mode', state.drawMode);
      document.getElementById('draw-banner').classList.toggle('hidden', !state.drawMode);
    });
    document.getElementById('btn-exit-draw').addEventListener('click', () => { state.drawMode = false; canvas.classList.remove('draw-mode'); document.getElementById('draw-banner').classList.add('hidden'); });
    document.getElementById('btn-clear-sectors').addEventListener('click', () => { state.sectors = []; document.getElementById('btn-clear-sectors').classList.add('hidden'); closeCmd(); });

    document.getElementById('btn-fog').addEventListener('click', () => {
      state.fogOfWar = !state.fogOfWar;
      const btn = document.getElementById('btn-fog');
      btn.classList.toggle('bg-amber-500/20', state.fogOfWar); btn.classList.toggle('text-amber-300', state.fogOfWar);
      toast(state.fogOfWar ? (lang === 'ar' ? 'ضباب الحرب مفعّل 👁️' : 'Fog ON') : (lang === 'ar' ? 'تم إيقاف ضباب الحرب' : 'Fog OFF'));
    });
    document.getElementById('btn-save-game').addEventListener('click', () => { saveGameState(false); playSound('coin'); closeCmd(); });

    document.getElementById('btn-open-nuke').addEventListener('click', () => { closeCmd(); openNukeModal(); });
    document.getElementById('btn-open-wheat').addEventListener('click', () => { closeCmd(); openWheatModal(); });
    document.getElementById('btn-open-budget').addEventListener('click', () => { closeCmd(); openBudgetModal(); });
    document.getElementById('btn-nation-overview').addEventListener('click', openBudgetModal);
    document.getElementById('btn-open-tech').addEventListener('click', () => { closeCmd(); openTechModal(); });
    document.getElementById('btn-open-culture').addEventListener('click', () => { closeCmd(); openCultureModal(); });
    document.getElementById('btn-open-rankings').addEventListener('click', () => { closeCmd(); openRankingsModal(); });
    document.getElementById('btn-open-history').addEventListener('click', () => {
      closeCmd();
      showModal(lang === 'ar' ? '📜 سجل الحروب والأحداث المحفوظ' : '📜 War & Campaign History', `
        <div class="max-h-72 overflow-y-auto space-y-1.5 text-xs">
          ${state.events.length ? state.events.map(e => `<div class="bg-slate-900/90 p-2 rounded-lg border border-slate-800"><span class="text-amber-400 font-bold">[T${e.turn}]</span> ${e.msg}</div>`).join('') : `<div class="text-slate-400 text-center py-4">${lang === 'ar' ? 'لا توجد حروب مسجلة بعد.' : 'No history yet.'}</div>`}
        </div>
      `);
    });
    document.getElementById('btn-search-map').addEventListener('click', () => { closeCmd(); openSearchModal(); });
    document.getElementById('btn-new-game').addEventListener('click', () => {
      closeCmd();
      saveGameState(true);
      state.speed = 0; updateSpeedButtons(); openStartScreen();
    });
    document.getElementById('btn-lang').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; applyI18n(); });
    document.getElementById('btn-sound').addEventListener('click', () => { soundEnabled = !soundEnabled; document.getElementById('btn-sound').textContent = soundEnabled ? '🔊' : '🔇'; });

    document.getElementById('btn-zoom-in').addEventListener('click', () => d3.select(canvas).transition().duration(200).call(zoomBehavior.scaleBy, 1.45));
    document.getElementById('btn-zoom-out').addEventListener('click', () => d3.select(canvas).transition().duration(200).call(zoomBehavior.scaleBy, 0.7));
    document.getElementById('btn-zoom-reset').addEventListener('click', resetCamera);

    document.getElementById('btn-close-prov').addEventListener('click', () => { document.getElementById('province-panel').classList.add('hidden'); state.selectedProvIdx = null; });
    document.getElementById('btn-cancel-target').addEventListener('click', cancelTargeting);
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop') closeModal(); });

    const startTargeting = () => {
      if (state.selectedProvIdx === null) return;
      const n = state.nations[state.playerId];
      if (n.mp < 1) { document.getElementById('btn-next-turn').classList.add('pulse-turn'); return toast(t('notEnoughMP'), 'err'); }
      state.targetingFromIdx = state.selectedProvIdx; canvas.classList.add('target-mode');
      document.getElementById('target-banner-text').textContent = t('pickTargetMove');
      document.getElementById('target-banner').classList.remove('hidden');
    };
    document.getElementById('btn-move-attack').addEventListener('click', startTargeting);
    document.getElementById('btn-sea-move').addEventListener('click', startTargeting);

    document.getElementById('btn-recruit').addEventListener('click', () => { document.getElementById('recruit-drawer').classList.toggle('hidden'); document.getElementById('build-drawer').classList.add('hidden'); });
    const recSlider = document.getElementById('recruit-slider');
    recSlider.addEventListener('input', () => { document.getElementById('recruit-val-label').textContent = `${fmtNum(Number(recSlider.value))} (💰 ${fmtNum(Number(recSlider.value) * RECRUIT_COST_PER_SOLDIER)})`; });
    document.getElementById('btn-confirm-recruit').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId], v = Number(recSlider.value);
      const maxRec = getRecruitableManpower(p, n);
      if (v > maxRec) return toast(lang === 'ar' ? `👥 الحد الأقصى للتجنيد من سكان المحافظة هو ${fmtNum(maxRec)}!` : `Max recruitable from population: ${fmtNum(maxRec)}`, 'err');
      if (!spendGold(n, v * RECRUIT_COST_PER_SOLDIER)) return; p.pop = Math.max(10000, p.pop - v); p.econ = Math.max(200, Math.round(p.econ - v * 0.04)); p.troops += v;
      playSound('coin'); updateHUD(); openProvincePanel(p.idx);
      toast(lang === 'ar' ? `🪖 تم تجنيد ${fmtNum(v)} جندي من سكان ${getProvName(p)}` : `🪖 Recruited ${fmtNum(v)}`, 'ok');
    });
    document.getElementById('btn-prov-develop').addEventListener('click', () => {
      if (state.selectedProvIdx !== null) openProvinceDevelopModal(state.selectedProvIdx);
    });
    document.getElementById('btn-invest').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, getInflatedCost(25000))) return; p.econ += 1450; playSound('coin'); updateHUD(); openProvincePanel(p.idx);
    });
    document.getElementById('btn-up-infra').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, getInflatedCost(32000))) return; p.infra = Math.min(5, p.infra + 1); state.dirtyMap = true;
      playSound('coin'); updateHUD(); openProvincePanel(p.idx);
      toast(`🛣️ ${lang === 'ar' ? 'تم تطوير البنية التحتية وتقليل خطر الثورة!' : 'Infrastructure upgraded!'}`, 'ok');
    });
    document.getElementById('btn-assimilate').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, getInflatedCost(24000))) return; p.coreOwner = state.playerId; p.stability = Math.min(100, p.stability + 15); playSound('coin'); updateHUD(); openProvincePanel(p.idx);
    });
    document.getElementById('btn-festival').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, getInflatedCost(19000))) return; p.stability = Math.min(100, p.stability + 14); p.culture++; playSound('coin'); updateHUD(); openProvincePanel(p.idx);
    });
    document.getElementById('btn-disband').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], cut = Math.floor(p.troops * 0.5);
      p.troops -= cut; p.pop += cut; updateHUD(); openProvincePanel(p.idx);
    });
    document.getElementById('btn-build-menu').addEventListener('click', () => { document.getElementById('build-drawer').classList.toggle('hidden'); document.getElementById('recruit-drawer').classList.add('hidden'); });
    document.getElementById('btn-open-diplomacy').addEventListener('click', () => { if (state.selectedProvIdx !== null) openDiplomacyModal(state.provinces[state.selectedProvIdx].owner); });
    document.getElementById('btn-buy-prov').addEventListener('click', () => {
      if (state.selectedProvIdx !== null) openLandNegotiationModal(state.selectedProvIdx);
    });
    document.getElementById('btn-quick-war').addEventListener('click', () => {
      if (state.selectedProvIdx === null || !state.provinces[state.selectedProvIdx]) return;
      const victim = state.provinces[state.selectedProvIdx].owner;
      window.peaceTruces = window.peaceTruces || {};
      const tk = [state.playerId, victim].sort().join('__');
      const truceUntil = window.peaceTruces[tk] || 0;
      if (state.turn < truceUntil) return toast(lang === 'ar' ? `🕊️ هدنة سلام سارية! انتظر ${truceUntil - state.turn} أدوار قبل إعلان الحرب مجدداً` : `🕊️ Truce active! Wait ${truceUntil - state.turn} turns`, 'err');
      setWar(state.playerId, victim); playSound('war');
      logEvent(`⚔️ ${getNationName(state.playerId)} declared war on ${getNationName(victim)}!`);
      openProvincePanel(state.selectedProvIdx);
    });
    document.getElementById('btn-plunder').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!p || !n || !Array.isArray(p.neighbors)) return;
      if (!p.neighbors.some(ni => state.provinces[ni] && state.provinces[ni].owner === state.playerId)) return toast(lang === 'ar' ? 'يجب أن تجاور المحافظة للنهب!' : 'Must border!', 'err');
      const loot = Math.min(2200, Math.round(p.econ * 0.6)); n.gold += loot; p.econ = Math.max(120, p.econ - loot);
      playSound('coin'); updateHUD(); openProvincePanel(p.idx); toast(`💰 +${fmtNum(loot)}`, 'ok');
    });
    document.getElementById('btn-nuke-strike').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (n.nukes < 1) return;
      n.nukes -= 1;
      p.troops = Math.round(p.troops * 0.15);
      p.econ = Math.max(100, Math.round(p.econ * 0.35));
      p.pop = Math.max(40000, Math.round(p.pop * 0.70));
      p.infra = 1;
      p.stability = Math.max(10, p.stability - 25);
      if (p.buildings) { p.buildings.fort = 0; p.buildings.workshop = Math.max(0, (p.buildings.workshop || 0) - 1); p.buildings.factory = Math.max(0, (p.buildings.factory || 0) - 1); }
      p.fallout = 5;
      if (p.owner && n.relations) {
        n.relations[p.owner] = (n.relations[p.owner] || 0) - 35;
        Object.keys(state.nations).forEach(oid => { if (oid !== state.playerId && oid !== 'SEA') n.relations[oid] = (n.relations[oid] || 0) - 8; });
      }
      state.shakeTime = 0.85;
      state.sparks.push({ x: p.centroid[0], y: p.centroid[1], life: 1.8, isNuke: true });
      state.floats.push({ x: p.centroid[0], y: p.centroid[1], text: '☢️ ضربة نووية وإشعاع!', color: '#fde047', life: 2.4 });
      state.dirtyMap = true;
      playSound('nuke');
      toast(lang === 'ar' ? `☢️ ضربة نووية مدمرة على ${getProvName(p)}! إشعاع لمدة 5 أدوار` : `☢️ Nuclear Strike on ${getProvName(p)}! Fallout 5 turns`, 'err');
      logEvent(lang === 'ar' ? `☢️ قصف نووي على ${getProvName(p)} (دمار شامل وإشعاع)` : `☢️ NUCLEAR STRIKE on ${getProvName(p)}!`);
      updateHUD(); openProvincePanel(p.idx);
    });
  }

  function bootGame() {
    if (!window.d3 || !window.topojson) {
      const btn = document.getElementById('retry-load-btn');
      if (btn) { btn.classList.remove('hidden'); btn.onclick = () => location.reload(); }
      return;
    }
    projection = d3.geoEquirectangular().scale(WORLD_W / (2 * Math.PI)).translate([WORLD_W / 2, WORLD_H / 2]);
    pathGen = d3.geoPath(projection);
    graticulePath = new Path2D(pathGen(d3.geoGraticule10()));
    transform = d3.zoomIdentity;
    resizeCanvas(); setupZoom(); bindEvents(); initStrategicExtensions(); loadWorldMap();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootGame);
  else bootGame();


// ============================================================================
// STRATEGIC COMMAND, OIL/GAS MARKET, WAR ROOM, INTEL & CABINET EXTENSIONS
// ============================================================================

const STRATEGIC_EXT_STORAGE_KEY = 'apex_strategic_ext_v1';

const strategicState = {
  gas: 120,
  steel: 80,
  oilPrice: 480,
  gasPrice: 36,
  wheatPrice: 22,
  steelPrice: 55,
  doctrine: 'balanced',
  fuelBoostTurns: 0,
  mobilizationCooldown: 0,
  counterIntelTurns: 0,
  activePolicies: {
    taxReform: false,
    agriSubsidy: false,
    freeTrade: false,
    warBonds: false,
    conscription: false
  },
  energyContracts: [],
  intelReports: {},
  warChronicles: [],
  lastTrackedTurn: -1
};

const DOCTRINE_DEFS = {
  balanced: {
    id: 'balanced',
    ar: 'العقيدة المتوازنة',
    en: 'Balanced Doctrine',
    descAr: 'توازن بين الهجوم والدفاع واستهلاك الوقود.',
    descEn: 'Balanced attack, defense, and fuel logistics.',
    cost: 0,
    atkMult: 1.0,
    defMult: 1.0,
    oilUseMult: 1.0
  },
  blitzkrieg: {
    id: 'blitzkrieg',
    ar: 'الحرب الخاطفة',
    en: 'Blitzkrieg Spearhead',
    descAr: '+20% قوة هجوم وسرعة زحف، مقابل +15% استهلاك نفط.',
    descEn: '+20% attack & march speed, +15% oil consumption.',
    cost: 58000,
    atkMult: 1.2,
    defMult: 0.95,
    oilUseMult: 1.15
  },
  deepDefense: {
    id: 'deepDefense',
    ar: 'الدفاع العميق والتحصين',
    en: 'Deep Defense',
    descAr: '+25% قوة دفاع للمحافظات والحصون، وتقليل خسائر القصف.',
    descEn: '+25% province & fort defense, reduced siege losses.',
    cost: 52000,
    atkMult: 0.95,
    defMult: 1.25,
    oilUseMult: 0.9
  },
  grandBattleplan: {
    id: 'grandBattleplan',
    ar: 'الخطة الشاملة',
    en: 'Grand Battleplan',
    descAr: '+15% هجوم ودفاع مع تنظيم إمداد متقدم.',
    descEn: '+15% attack & defense with structured logistics.',
    cost: 85000,
    atkMult: 1.15,
    defMult: 1.15,
    oilUseMult: 1.05
  },
  navalSupremacy: {
    id: 'navalSupremacy',
    ar: 'السيادة البحرية والإنزال',
    en: 'Naval Supremacy',
    descAr: '+25% قوة الأساطيل البحرية وخصم 20% على الموانئ.',
    descEn: '+25% naval fleet power and 20% cheaper ports.',
    cost: 64000,
    atkMult: 1.05,
    defMult: 1.05,
    oilUseMult: 1.1
  }
};

const POLICY_DEFS = [
  {
    id: 'taxReform',
    icon: '💰',
    ar: 'إصلاح ضريبي شامل',
    en: 'Tax Reform',
    descAr: '+12% دخل ذهب كل دور، مع زيادة طفيفة في التوتر.',
    descEn: '+12% gold income per turn, slight unrest rise.',
    cost: 42000
  },
  {
    id: 'agriSubsidy',
    icon: '🌾',
    ar: 'دعم المزارعين والقمح',
    en: 'Agricultural Subsidies',
    descAr: '+15% إنتاج قمح وتقليل خطر المجاعات.',
    descEn: '+15% wheat output and lower famine risk.',
    cost: 38000
  },
  {
    id: 'freeTrade',
    icon: '🚢',
    ar: 'اتفاقيات التجارة الحرة',
    en: 'Free Trade Pacts',
    descAr: 'زيادة أسعار بيع عقود الطاقة والنفط بنسبة 15%.',
    descEn: '+15% revenue from energy & oil export contracts.',
    cost: 52000
  },
  {
    id: 'warBonds',
    icon: '🎖️',
    ar: 'سندات المجهود الحربي',
    en: 'War Bonds',
    descAr: 'تمويل إضافي للجيش وتقليل تكلفة التجنيد 10%.',
    descEn: 'Extra army funding and 10% cheaper recruitment.',
    cost: 46000
  },
  {
    id: 'conscription',
    icon: '🪖',
    ar: 'التعبئة والتجنيد الإجباري',
    en: 'Mass Conscription',
    descAr: '+20% القوى البشرية المتاحة للتجنيد في المحافظات.',
    descEn: '+20% recruitable manpower across provinces.',
    cost: 64000
  }
];

function seIsAr() {
  return typeof lang !== 'undefined' && lang === 'ar';
}

function seTr(ar, en) {
  return seIsAr() ? ar : en;
}

function saveStrategicState() {
  try {
    localStorage.setItem(STRATEGIC_EXT_STORAGE_KEY, JSON.stringify(strategicState));
  } catch (e) {}
}

function loadStrategicState() {
  try {
    const raw = localStorage.getItem(STRATEGIC_EXT_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      Object.assign(strategicState, parsed);
      if (!strategicState.activePolicies) strategicState.activePolicies = {};
      if (!Array.isArray(strategicState.energyContracts)) strategicState.energyContracts = [];
      if (!strategicState.intelReports) strategicState.intelReports = {};
      if (!Array.isArray(strategicState.warChronicles)) strategicState.warChronicles = [];
    }
  } catch (e) {}
}

function addWarChronicle(icon, titleAr, titleEn, detailAr, detailEn) {
  strategicState.warChronicles.unshift({
    turn: state.turn || 1,
    icon,
    titleAr,
    titleEn,
    detailAr,
    detailEn,
    ts: Date.now()
  });
  if (strategicState.warChronicles.length > 25) {
    strategicState.warChronicles.length = 25;
  }
  saveStrategicState();
}

function getPlayerStrategicCounts() {
  let provs = 0;
  let oilSites = 0;
  let gasSites = 0;
  let factories = 0;
  let farms = 0;
  let ports = 0;
  let forts = 0;
  let totalPop = 0;
  let totalEcon = 0;
  let totalTroops = 0;

  for (let i = 0; i < state.provinces.length; i++) {
    const p = state.provinces[i];
    if (!p || p.isSea || p.owner !== state.playerId) continue;
    provs++;
    totalPop += p.pop || 0;
    totalEcon += p.econ || 0;
    totalTroops += p.troops || 0;
    if (p.oil > 0 || (p.buildings && ((p.buildings.oilRefinery || 0) + (p.buildings.refinery || 0)) > 0)) oilSites++;
    if (p.terrain === 'desert' || p.terrain === 'plains' || (p.buildings && ((p.buildings.factory || 0) + (p.buildings.workshop || 0)) > 0)) {
      if (p.econ >= 2000) gasSites++;
    }
    if (p.buildings) {
      if ((p.buildings.factory || 0) + (p.buildings.workshop || 0) > 0) factories += (p.buildings.factory || 0) + (p.buildings.workshop || 0);
      if (p.buildings.farm > 0) farms += p.buildings.farm;
      if (p.buildings.port > 0) ports += p.buildings.port;
      if (p.buildings.fort > 0) forts += p.buildings.fort;
    }
  }
  return { provs, oilSites, gasSites, factories, farms, ports, forts, totalPop, totalEcon, totalTroops };
}

function processStrategicTurnTick() {
  if (!state || !state.nations || !state.nations[state.playerId]) return;
  if (strategicState.lastTrackedTurn === state.turn) return;
  strategicState.lastTrackedTurn = state.turn;

  const pn = state.nations[state.playerId];
  const counts = getPlayerStrategicCounts();

  // Dynamic commodity price fluctuations (smooth bounded random walk)
  const _gMult = (window.globalCostMultiplier || 1.0); strategicState.oilPrice = Math.round(Math.max(240, Math.min(4500, strategicState.oilPrice * (1 + 0.012 + Math.random() * 0.018) + (Math.random() - 0.35) * 18 * Math.min(2.5, _gMult))));
  strategicState.gasPrice = Math.round(Math.max(20, Math.min(78, strategicState.gasPrice + (Math.random() - 0.48) * 5)));
  strategicState.wheatPrice = Math.round(Math.max(12, Math.min(48, strategicState.wheatPrice + (Math.random() - 0.5) * 3)));
  strategicState.steelPrice = Math.round(Math.max(32, Math.min(105, strategicState.steelPrice + (Math.random() - 0.49) * 5)));

  // Gas & Steel production per turn
  const gasProd = Math.max(4, counts.gasSites * 3 + counts.factories * 2);
  const steelProd = Math.max(3, counts.factories * 3 + Math.floor(counts.provs * 0.6));
  strategicState.gas += gasProd;
  strategicState.steel += steelProd;

  // Policy turn bonuses
  if (strategicState.activePolicies.taxReform) {
    pn.gold = (pn.gold || 0) + Math.round(Math.max(200, counts.totalEcon * 0.04));
  }
  if (strategicState.activePolicies.agriSubsidy) {
    pn.wheat = (pn.wheat || 0) + Math.round(Math.max(40, counts.farms * 18));
  }

  // Active energy export contracts
  if (strategicState.energyContracts.length > 0) {
    const tradeBonus = strategicState.activePolicies.freeTrade ? 1.15 : 1.0;
    for (let i = strategicState.energyContracts.length - 1; i >= 0; i--) {
      const ct = strategicState.energyContracts[i];
      if ((pn.oil || 0) >= ct.oilPerTurn && strategicState.gas >= ct.gasPerTurn) {
        pn.oil -= ct.oilPerTurn;
        strategicState.gas -= ct.gasPerTurn;
        pn.gold = (pn.gold || 0) + Math.round(ct.goldPerTurn * tradeBonus);
      }
      ct.turnsLeft--;
      if (ct.turnsLeft <= 0) {
        strategicState.energyContracts.splice(i, 1);
      }
    }
  }

  if (strategicState.fuelBoostTurns > 0) strategicState.fuelBoostTurns--;
  if (strategicState.mobilizationCooldown > 0) strategicState.mobilizationCooldown--;
  if (strategicState.counterIntelTurns > 0) strategicState.counterIntelTurns--;

  saveStrategicState();
}

// ==================== 1. OIL, GAS & ENERGY MARKET MODAL ====================
function openOilAndGasModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;
  const counts = getPlayerStrategicCounts();
  const oilStock = Math.floor(pn.oil || 0);
  const gasStock = Math.floor(strategicState.gas || 0);
  const steelStock = Math.floor(strategicState.steel || 0);

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="bg-slate-900/90 border border-amber-500/30 rounded-xl p-2">
          <div class="text-[11px] text-slate-400">🛢️ ${seTr('النفط الخام', 'Crude Oil')}</div>
          <div class="text-base font-extrabold text-amber-400">${fmtNum(oilStock)}</div>
          <div class="text-[10px] text-emerald-400">${strategicState.oilPrice} 💰 / ${seTr('وحدة', 'unit')}</div>
        </div>
        <div class="bg-slate-900/90 border border-cyan-500/30 rounded-xl p-2">
          <div class="text-[11px] text-slate-400">🔥 ${seTr('الغاز الطبيعي', 'Natural Gas')}</div>
          <div class="text-base font-extrabold text-cyan-400">${fmtNum(gasStock)}</div>
          <div class="text-[10px] text-emerald-400">${strategicState.gasPrice} 💰 / ${seTr('وحدة', 'unit')}</div>
        </div>
        <div class="bg-slate-900/90 border border-slate-600/50 rounded-xl p-2">
          <div class="text-[11px] text-slate-400">⚙️ ${seTr('الصلب الصناعي', 'Steel')}</div>
          <div class="text-base font-extrabold text-slate-200">${fmtNum(steelStock)}</div>
          <div class="text-[10px] text-emerald-400">${strategicState.steelPrice} 💰 / ${seTr('وحدة', 'unit')}</div>
        </div>
      </div>

      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-amber-300">${seTr('تجارة النفط والغاز الفورية', 'Spot Energy Trading')}</div>
        <div class="grid grid-cols-2 gap-2">
          <button id="se-buy-oil-100" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            +100 🛢️ (${fmtNum(strategicState.oilPrice * 100)} 💰)
          </button>
          <button id="se-sell-oil-100" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            ${seTr('بيع', 'Sell')} 100 🛢️ (+${fmtNum(Math.floor(strategicState.oilPrice * 90))} 💰)
          </button>
          <button id="se-buy-gas-100" class="btn-action bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            +100 🔥 (${fmtNum(strategicState.gasPrice * 100)} 💰)
          </button>
          <button id="se-sell-gas-100" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            ${seTr('بيع', 'Sell')} 100 🔥 (+${fmtNum(Math.floor(strategicState.gasPrice * 90))} 💰)
          </button>
        </div>
      </div>

      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-cyan-300">${seTr('مشاريع الطاقة والتنقيب', 'Energy & Drilling Projects')}</div>
        <div class="text-[11px] text-slate-300">
          ${seTr('مواقع النفط:', 'Oil Sites:')} <b>${counts.oilSites}</b> •
          ${seTr('حقول الغاز:', 'Gas Fields:')} <b>${counts.gasSites}</b> •
          ${seTr('عقود التصدير:', 'Export Contracts:')} <b>${strategicState.energyContracts.length}</b>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button id="se-drill-oil" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🛢️ ${seTr('حفر بئر نفط في محافظة (${fmtNum(getInflatedCost(68000))} 💰)', 'Drill Oil Well (${fmtNum(getInflatedCost(68000))} 💰)')}
          </button>
          <button id="se-sign-contract" class="btn-action bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            📜 ${seTr('توقيع عقد تصدير غاز/نفط (6 أدوار)', 'Sign Energy Export Contract (6 Turns)')}
          </button>
          <button id="se-fuel-boost" class="btn-action bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold py-2 px-2 rounded-lg sm:col-span-2">
            ⚡ ${seTr('ضخ وقود عسكري فائق (-80 🛢️، تعزيز معنويات الجيش)', 'Military Fuel Surge (-80 🛢️, Army Boost)')}
            ${strategicState.fuelBoostTurns > 0 ? `(${strategicState.fuelBoostTurns})` : ''}
          </button>
        </div>
      </div>
    </div>
  `;

  showModal(seTr('🛢️ سوق النفط والغاز والطاقة', '🛢️ Oil, Gas & Energy Market'), html);

  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.onclick = fn;
  };

  bind('se-buy-oil-100', () => {
    const cost = strategicState.oilPrice * 100;
    if (!spendGold(state.nations[state.playerId], cost)) return;
    pn.oil = (pn.oil || 0) + 100;
    playSound('coin');
    updateHUD();
    openOilAndGasModal();
  });

  bind('se-sell-oil-100', () => {
    if ((pn.oil || 0) < 100) {
      toast(seTr('لا يوجد نفط كافٍ للبيع', 'Not enough oil to sell'), 'err');
      return;
    }
    pn.oil -= 100;
    pn.gold = (pn.gold || 0) + Math.floor(strategicState.oilPrice * 90);
    playSound('coin');
    updateHUD();
    openOilAndGasModal();
  });

  bind('se-buy-gas-100', () => {
    const cost = strategicState.gasPrice * 100;
    if (!spendGold(state.nations[state.playerId], cost)) return;
    strategicState.gas += 100;
    playSound('coin');
    saveStrategicState();
    updateHUD();
    openOilAndGasModal();
  });

  bind('se-sell-gas-100', () => {
    if (strategicState.gas < 100) {
      toast(seTr('لا يوجد غاز كافٍ للبيع', 'Not enough gas to sell'), 'err');
      return;
    }
    strategicState.gas -= 100;
    pn.gold = (pn.gold || 0) + Math.floor(strategicState.gasPrice * 90);
    playSound('coin');
    saveStrategicState();
    updateHUD();
    openOilAndGasModal();
  });

  bind('se-drill-oil', () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(45000))) return;
    const myProvs = state.provinces.filter(p => p && !p.isSea && p.owner === state.playerId);
    if (myProvs.length === 0) return;
    const target = myProvs.find(p => !p.oil) || myProvs[Math.floor(Math.random() * myProvs.length)];
    target.oil = (target.oil || 0) + 2;
    target.econ = (target.econ || 0) + 280;
    pn.oil = (pn.oil || 0) + 60;
    state.dirtyMap = true;
    playSound('build');
    addWarChronicle('🛢️', 'اكتشاف حقل نفط جديد', 'New Oil Field Discovered', `تم حفر بئر نفط في ${getProvName(target)}`, `Drilled new oil well in ${getProvName(target)}`);
    toast(seTr(`تم حفر بئر نفط في ${getProvName(target)}!`, `Oil well drilled in ${getProvName(target)}!`), 'ok');
    updateHUD();
    openOilAndGasModal();
  });

  bind('se-sign-contract', () => {
    if (strategicState.energyContracts.length >= 3) {
      toast(seTr('الحد الأقصى 3 عقود تصدير نشطة في نفس الوقت', 'Max 3 active export contracts'), 'err');
      return;
    }
    strategicState.energyContracts.push({
      id: Date.now(),
      oilPerTurn: 15,
      gasPerTurn: 12,
      goldPerTurn: Math.round((strategicState.oilPrice * 15 + strategicState.gasPrice * 12) * 1.2),
      turnsLeft: 6
    });
    saveStrategicState();
    playSound('coin');
    toast(seTr('تم توقيع عقد تصدير طاقة لمدة 6 أدوار!', 'Signed 6-turn energy export contract!'), 'ok');
    openOilAndGasModal();
  });

  bind('se-fuel-boost', () => {
    if ((pn.oil || 0) < 80) {
      toast(seTr('تحتاج 80 وحدة نفط على الأقل', 'Need at least 80 oil units'), 'err');
      return;
    }
    pn.oil -= 80;
    strategicState.fuelBoostTurns = 4;
    saveStrategicState();
    playSound('war');
    toast(seTr('تم تفعيل ضخ الوقود العسكري لمدة 4 أدوار!', 'Military fuel surge activated for 4 turns!'), 'ok');
    updateHUD();
    openOilAndGasModal();
  });
}

// ==================== 2. WAR DOCTRINE & MOBILIZATION MODAL ====================
function openWarDoctrineModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;
  const currentDoc = DOCTRINE_DEFS[strategicState.doctrine] || DOCTRINE_DEFS.balanced;
  const activeWars = pn.wars ? Array.from(pn.wars) : [];

  const doctrineCards = Object.values(DOCTRINE_DEFS).map(doc => {
    const isSelected = doc.id === strategicState.doctrine;
    return `
      <div class="p-2.5 rounded-xl border ${isSelected ? 'border-amber-400 bg-amber-500/15' : 'border-slate-700 bg-slate-900/80'} flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-extrabold ${isSelected ? 'text-amber-300' : 'text-slate-100'}">${seTr(doc.ar, doc.en)}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">${seTr(doc.descAr, doc.descEn)}</div>
        </div>
        <button data-doc-id="${doc.id}" class="se-pick-doc shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 hover:bg-slate-600 text-white'}">
          ${isSelected ? seTr('مفعّلة', 'Active') : (doc.cost > 0 ? fmtNum(doc.cost) + ' 💰' : seTr('تفعيل', 'Select'))}
        </button>
      </div>
    `;
  }).join('');

  const warBadges = activeWars.length > 0
    ? activeWars.map(wid => {
      const wn = state.nations[wid];
      return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-950/90 border border-rose-500/40 text-rose-200 text-[11px]">${wn ? wn.flag : '🏳️'} ${getNationName(wid)}</span>`;
    }).join(' ')
    : `<span class="text-xs text-emerald-400">${seTr('لا توجد حروب نشطة حالياً — سلام كامل', 'No active wars — full peace')}</span>`;

  const html = `
    <div class="space-y-3">
      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5">
        <div class="text-xs font-bold text-rose-300 mb-1.5">⚔️ ${seTr('غرفة العمليات والحروب النشطة', 'Active Wars & Frontlines')}</div>
        <div class="flex flex-wrap gap-1.5">${warBadges}</div>
      </div>

      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-amber-300">🎖️ ${seTr('العقيدة العسكرية الحالية:', 'Current Doctrine:')} ${seTr(currentDoc.ar, currentDoc.en)}</span>
        </div>
        <div class="space-y-2">${doctrineCards}</div>
      </div>

      <div class="bg-slate-800/70 border border-rose-500/30 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-rose-300">🚨 ${seTr('التعبئة العامة الطارئة', 'Emergency General Mobilization')}</div>
        <div class="text-[11px] text-slate-300">${seTr('استدعاء قوات احتياطية فورية في جميع محافظاتك (+800 جندي لكل محافظة، بحد أقصى 6 محافظات).', 'Call up emergency reserves across your provinces (+800 troops per province, up to 6).')}</div>
        <button id="se-general-mobilize" class="w-full btn-action bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold py-2 rounded-lg">
          ${strategicState.mobilizationCooldown > 0
            ? seTr(`متاح بعد ${strategicState.mobilizationCooldown} أدوار`, `Available in ${strategicState.mobilizationCooldown} turns`)
            : seTr('تفعيل التعبئة العامة (${fmtNum(getInflatedCost(48000))} 💰 + 30 🔥)', 'Launch General Mobilization (${fmtNum(getInflatedCost(48000))} 💰 + 30 🔥)')}
        </button>
      </div>
    </div>
  `;

  showModal(seTr('⚔️ العقيدة العسكرية وغرفة الحرب', '⚔️ War Doctrine & Operations Room'), html);

  document.querySelectorAll('.se-pick-doc').forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-doc-id');
      const doc = DOCTRINE_DEFS[id];
      if (!doc || id === strategicState.doctrine) return;
      if (doc.cost > 0 && !spendGold(state.nations[state.playerId], getInflatedCost(doc.cost))) return;
      strategicState.doctrine = id;
      saveStrategicState();
      playSound('war');
      addWarChronicle('⚔️', 'تغيير العقيدة العسكرية', 'Military Doctrine Changed', `تم اعتماد ${doc.ar}`, `Adopted ${doc.en}`);
      toast(seTr(`تم اعتماد عقيدة: ${doc.ar}`, `Adopted doctrine: ${doc.en}`), 'ok');
      updateHUD();
      openWarDoctrineModal();
    };
  });

  const mobBtn = document.getElementById('se-general-mobilize');
  if (mobBtn) {
    mobBtn.onclick = () => {
      if (strategicState.mobilizationCooldown > 0) {
        toast(seTr('التعبئة العامة في فترة انتظار حالياً', 'Mobilization is on cooldown'), 'err');
        return;
      }
      if (strategicState.gas < 30) {
        toast(seTr('تحتاج 30 وحدة غاز طبيعي', 'Need 30 natural gas'), 'err');
        return;
      }
      if (!spendGold(state.nations[state.playerId], getInflatedCost(38000))) return;
      strategicState.gas -= 30;
      strategicState.mobilizationCooldown = 6;
      const myProvs = state.provinces.filter(p => p && !p.isSea && p.owner === state.playerId).slice(0, 6);
      myProvs.forEach(p => {
        p.troops = (p.troops || 0) + 800;
        if (p.centroid && state.floats) {
          state.floats.push({ x: p.centroid[0], y: p.centroid[1], text: '+800 🪖', color: '#4ade80', life: 1.4 });
        }
      });
      saveStrategicState();
      playSound('war');
      addWarChronicle('🚨', 'تعبئة عسكرية شاملة', 'General Mobilization', `تم تجنيد ${myProvs.length * 800} جندي احتياطي`, `Mobilized ${myProvs.length * 800} reserve troops`);
      toast(seTr(`تمت التعبئة العامة (+${fmtNum(myProvs.length * 800)} جندي)!`, `Mobilized +${fmtNum(myProvs.length * 800)} troops!`), 'ok');
      updateHUD();
      openWarDoctrineModal();
    };
  }
}

// ==================== 3. INTELLIGENCE & COVERT OPS MODAL ====================
function openIntelligenceModal() {
  const rivals = Object.keys(state.nations)
    .filter(nid => nid !== state.playerId && state.provinces.some(p => !p.isSea && p.owner === nid))
    .slice(0, 12);

  const optionsHtml = rivals.map(nid => {
    const n = state.nations[nid];
    return `<option value="${nid}">${n ? n.flag : ''} ${getNationName(nid)}</option>`;
  }).join('');

  const reportsHtml = Object.keys(strategicState.intelReports).map(nid => {
    const rep = strategicState.intelReports[nid];
    const n = state.nations[nid];
    if (!n || !rep) return '';
    return `
      <div class="p-2 rounded-lg bg-slate-900/90 border border-cyan-500/30 text-[11px] flex items-center justify-between">
        <span>${n.flag || ''} <b>${getNationName(nid)}</b></span>
        <span class="text-cyan-300">💰 ${fmtNum(rep.gold)} | 🛢️ ${fmtNum(rep.oil)} | 🔬 Lv.${rep.tech}</span>
      </div>
    `;
  }).join('');

  const html = `
    <div class="space-y-3">
      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-cyan-300">🕵️ ${seTr('اختر الدولة المستهدفة', 'Select Target Nation')}</div>
        <select id="se-intel-target" class="w-full bg-slate-900 border border-slate-600 rounded-lg px-2.5 py-2 text-xs text-slate-100">
          ${optionsHtml}
        </select>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button id="se-op-spy" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            📡 ${seTr('تجسس وكشف الموارد (${fmtNum(getInflatedCost(28000))} 💰)', 'Gather Intel (${fmtNum(getInflatedCost(28000))} 💰)')}
          </button>
          <button id="se-op-sabotage" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            💣 ${seTr('تخريب اقتصادي (62,000+ 💰)', 'Economic Sabotage (62,000+ 💰)')}
          </button>
          <button id="se-op-rebel" class="btn-action bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🔥 ${seTr('تحريض على التمرد (${fmtNum(getInflatedCost(48000))} 💰)', 'Incite Unrest (${fmtNum(getInflatedCost(48000))} 💰)')}
          </button>
          <button id="se-op-counter" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🛡️ ${seTr('مكافحة التجسس (${fmtNum(getInflatedCost(32000))} 💰)', 'Counter-Intel (${fmtNum(getInflatedCost(32000))} 💰)')}
          </button>
        </div>
      </div>

      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-1.5">
        <div class="text-xs font-bold text-amber-300">📂 ${seTr('ملفات المخابرات المكتشفة', 'Collected Intelligence Files')}</div>
        ${reportsHtml || `<div class="text-[11px] text-slate-400">${seTr('لا توجد تقارير استخباراتية بعد.', 'No intelligence reports yet.')}</div>`}
      </div>
    </div>
  `;

  showModal(seTr('🕵️ جهاز المخابرات والعمليات الخاصة', '🕵️ Intelligence & Covert Ops'), html);

  const getTarget = () => {
    const sel = document.getElementById('se-intel-target');
    return sel ? sel.value : null;
  };

  const spyBtn = document.getElementById('se-op-spy');
  if (spyBtn) spyBtn.onclick = () => {
    const tid = getTarget();
    if (!tid || !state.nations[tid]) return;
    if (!spendGold(state.nations[state.playerId], getInflatedCost(22000))) return;
    const tn = state.nations[tid];
    strategicState.intelReports[tid] = {
      gold: Math.round(tn.gold || 0),
      oil: Math.round(tn.oil || 0),
      tech: typeof getNationTechLevel === 'function' ? getNationTechLevel(tn).toFixed(2) : 1
    };
    saveStrategicState();
    playSound('click');
    toast(seTr(`تم كشف بيانات ${getNationName(tid)}!`, `Intel gathered on ${getNationName(tid)}!`), 'ok');
    openIntelligenceModal();
  };

  const sabBtn = document.getElementById('se-op-sabotage');
  if (sabBtn) sabBtn.onclick = () => {
    const tid = getTarget();
    if (!tid || !state.nations[tid]) return;
    if (!spendGold(state.nations[state.playerId], getInflatedCost(35000))) return;
    const tn = state.nations[tid];
    tn.gold = Math.max(0, (tn.gold || 0) - 3500);
    tn.oil = Math.max(0, (tn.oil || 0) - 60);
    playSound('explosion');
    addWarChronicle('💣', 'عملية تخريب ناجحة', 'Covert Sabotage', `تم ضرب اقتصاد ${getNationName(tid)}`, `Sabotaged ${getNationName(tid)} economy`);
    toast(seTr(`نجحت عملية التخريب في ${getNationName(tid)}!`, `Sabotage succeeded in ${getNationName(tid)}!`), 'ok');
    updateHUD();
  };

  const rebBtn = document.getElementById('se-op-rebel');
  if (rebBtn) rebBtn.onclick = () => {
    const tid = getTarget();
    if (!tid || !state.nations[tid]) return;
    if (!spendGold(state.nations[state.playerId], getInflatedCost(75000))) return;
    const tProvs = state.provinces.filter(p => !p.isSea && p.owner === tid);
    if (tProvs.length > 0) {
      const tp = tProvs[Math.floor(Math.random() * tProvs.length)];
      tp.unrest = (tp.unrest || 0) + 28;
      tp.troops = Math.max(100, Math.floor((tp.troops || 0) * 0.85));
      if (tp.centroid && typeof triggerShockwave === 'function') triggerShockwave(tp.centroid[0], tp.centroid[1], '#ef4444', 24);
    }
    playSound('war');
    toast(seTr(`تم إشعال اضطرابات داخل ${getNationName(tid)}!`, `Unrest incited in ${getNationName(tid)}!`), 'ok');
  };

  const cntBtn = document.getElementById('se-op-counter');
  if (cntBtn) cntBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(32000))) return;
    strategicState.counterIntelTurns = 8;
    saveStrategicState();
    playSound('coin');
    toast(seTr('تم تفعيل درع مكافحة التجسس لمدة 8 أدوار!', 'Counter-intelligence active for 8 turns!'), 'ok');
    updateHUD();
  };
}

// ==================== 4. CABINET & NATIONAL POLICIES MODAL ====================
function openCabinetPoliciesModal() {
  const rows = POLICY_DEFS.map(pol => {
    const active = Boolean(strategicState.activePolicies[pol.id]);
    return `
      <div class="p-2.5 rounded-xl border ${active ? 'border-emerald-400/60 bg-emerald-950/30' : 'border-slate-700 bg-slate-900/80'} flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-extrabold text-slate-100">${pol.icon} ${seTr(pol.ar, pol.en)}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">${seTr(pol.descAr, pol.descEn)}</div>
        </div>
        <button data-pol-id="${pol.id}" class="se-toggle-pol shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${active ? 'bg-rose-700 hover:bg-rose-600 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'}">
          ${active ? seTr('إلغاء', 'Repeal') : `${fmtNum(pol.cost)} 💰`}
        </button>
      </div>
    `;
  }).join('');

  const html = `
    <div class="space-y-2.5">
      <div class="text-[11px] text-slate-300 bg-slate-800/70 border border-slate-700 rounded-xl p-2.5">
        ${seTr('أصدر المراسيم الاقتصادية والعسكرية لتشكيل قوة دولتك الاستراتيجية.', 'Enact economic and military decrees to shape your nation.')}
      </div>
      ${rows}
    </div>
  `;

  showModal(seTr('🏛️ مجلس الوزراء والسياسات', '🏛️ Cabinet & National Policies'), html);

  document.querySelectorAll('.se-toggle-pol').forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-pol-id');
      const pol = POLICY_DEFS.find(x => x.id === id);
      if (!pol) return;
      if (strategicState.activePolicies[id]) {
        strategicState.activePolicies[id] = false;
        toast(seTr(`تم إلغاء: ${pol.ar}`, `Repealed: ${pol.en}`), 'ok');
      } else {
        if (!spendGold(state.nations[state.playerId], pol.cost)) return;
        strategicState.activePolicies[id] = true;
        playSound('coin');
        addWarChronicle(pol.icon, `مرسوم: ${pol.ar}`, `Decree: ${pol.en}`, 'تم إقرار السياسة في مجلس الوزراء', 'Policy enacted by cabinet');
        toast(seTr(`تم إقرار: ${pol.ar}`, `Enacted: ${pol.en}`), 'ok');
      }
      saveStrategicState();
      updateHUD();
      openCabinetPoliciesModal();
    };
  });
}

// ==================== 5. RESOURCE & INDUSTRIAL OVERVIEW MODAL ====================
function openResourceIndustryModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;
  const counts = getPlayerStrategicCounts();

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5">
          <div class="text-slate-400">🏭 ${seTr('المصانع', 'Factories')}</div>
          <div class="text-lg font-extrabold text-amber-300">${counts.factories}</div>
        </div>
        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5">
          <div class="text-slate-400">🌾 ${seTr('المزارع', 'Farms')}</div>
          <div class="text-lg font-extrabold text-emerald-300">${counts.farms}</div>
        </div>
        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5">
          <div class="text-slate-400">⚓ ${seTr('الموانئ', 'Ports')}</div>
          <div class="text-lg font-extrabold text-sky-300">${counts.ports}</div>
        </div>
        <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-2.5">
          <div class="text-slate-400">🏰 ${seTr('الحصون', 'Fortresses')}</div>
          <div class="text-lg font-extrabold text-purple-300">${counts.forts}</div>
        </div>
      </div>

      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-amber-300">⚙️ ${seTr('تحويل الموارد والإنتاج الصناعي', 'Industrial Conversion')}</div>
        <div class="grid grid-cols-1 gap-2">
          <button id="se-steel-to-gold" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2 rounded-lg">
            ⚙️ ${seTr('بيع 50 صلب صناعي', 'Sell 50 Steel')} (+${fmtNum(strategicState.steelPrice * 50)} 💰)
          </button>
          <button id="se-build-ind-drive" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 rounded-lg">
            🏭 ${seTr('حملة تصنيع وطنية (8,000 💰 -> +1 مصنع وتطوير الاقتصاد)', 'National Industrial Drive (8,000 💰)')}
          </button>
        </div>
      </div>
    </div>
  `;

  showModal(seTr('🏭 الموارد والصناعة الوطنية', '🏭 National Resources & Industry'), html);

  const sBtn = document.getElementById('se-steel-to-gold');
  if (sBtn) sBtn.onclick = () => {
    if (strategicState.steel < 50) {
      toast(seTr('تحتاج 50 وحدة صلب', 'Need 50 steel units'), 'err');
      return;
    }
    strategicState.steel -= 50;
    pn.gold = (pn.gold || 0) + strategicState.steelPrice * 50;
    saveStrategicState();
    playSound('coin');
    updateHUD();
    openResourceIndustryModal();
  };

  const iBtn = document.getElementById('se-build-ind-drive');
  if (iBtn) iBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], 8000)) return;
    const myProvs = state.provinces.filter(p => !p.isSea && p.owner === state.playerId);
    if (myProvs.length > 0) {
      const target = myProvs[Math.floor(Math.random() * myProvs.length)];
      if (!target.buildings) target.buildings = {};
      target.buildings.factory = (target.buildings.factory || 0) + 1;
      target.econ = (target.econ || 0) + 450;
      state.dirtyMap = true;
      toast(seTr(`تم إنشاء مصنع وتنمية الاقتصاد في ${getProvName(target)}!`, `Factory built in ${getProvName(target)}!`), 'ok');
    }
    playSound('build');
    updateHUD();
    openResourceIndustryModal();
  };
}

// ==================== 6. NATIONAL ANALYTICS & POWER COMPARISON ====================
function openNationalAnalyticsModal() {
  const scores = [];
  const nationIds = Object.keys(state.nations);
  for (let i = 0; i < nationIds.length; i++) {
    const nid = nationIds[i];
    let troops = 0;
    let econ = 0;
    let provs = 0;
    for (let j = 0; j < state.provinces.length; j++) {
      const p = state.provinces[j];
      if (!p || p.isSea || p.owner !== nid) continue;
      provs++;
      troops += p.troops || 0;
      econ += p.econ || 0;
    }
    if (provs > 0) {
      scores.push({ nid, provs, troops, econ, power: Math.round(troops * 0.5 + econ * 0.8 + provs * 200) });
    }
  }
  scores.sort((a, b) => b.power - a.power);
  const top = scores.slice(0, 8);
  const maxPower = Math.max(1, top[0] ? top[0].power : 1);

  const barsHtml = top.map((row, idx) => {
    const n = state.nations[row.nid];
    const pct = Math.max(6, Math.round((row.power / maxPower) * 100));
    const isMe = row.nid === state.playerId;
    return `
      <div class="space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="${isMe ? 'text-amber-300 font-extrabold' : 'text-slate-200'}">#${idx + 1} ${n ? n.flag : ''} ${getNationName(row.nid)}</span>
          <span class="text-slate-400 text-[11px]">⚔️ ${fmtNum(row.troops)} | 💰 ${fmtNum(row.econ)}</span>
        </div>
        <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div class="h-full ${isMe ? 'bg-amber-400' : 'bg-sky-500'}" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  showModal(seTr('📊 تقارير القوى العظمى', '📊 Great Power Analytics'), `<div class="space-y-2.5">${barsHtml}</div>`);
}

// ==================== 7. WAR CHRONICLES & MEDIA DISPATCH MODAL ====================
function openWarMediaArchiveModal() {
  const items = strategicState.warChronicles.map(ch => `
    <div class="p-2.5 rounded-xl bg-slate-900/90 border border-amber-500/25 flex items-start gap-2.5">
      <div class="text-xl shrink-0">${ch.icon}</div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-amber-300">${seTr(ch.titleAr, ch.titleEn)}</span>
          <span class="text-[10px] text-slate-500">T${ch.turn}</span>
        </div>
        <div class="text-[11px] text-slate-300 mt-0.5">${seTr(ch.detailAr, ch.detailEn)}</div>
      </div>
    </div>
  `).join('');

  const pn = state.nations[state.playerId];
  const html = `
    <div class="space-y-3">
      <div class="p-3 rounded-xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-amber-400/40 text-center">
        <div class="text-2xl">${pn ? pn.flag : '🏳️'}</div>
        <div class="text-sm font-extrabold text-amber-300 mt-1">${getNationName(state.playerId)}</div>
        <div class="text-[11px] text-slate-400">${seTr('الأرشيف العسكري ونشرة الأخبار الرسمية', 'Official War Chronicle & Dispatch')}</div>
      </div>
      <div class="space-y-2 max-h-64 overflow-y-auto">
        ${items || `<div class="text-xs text-slate-400 text-center py-4">${seTr('لا توجد أحداث مسجلة في الأرشيف بعد.', 'No recorded dispatches yet.')}</div>`}
      </div>
    </div>
  `;

  showModal(seTr('🎬 أرشيف الحرب والنشرات', '🎬 War Chronicle & Media'), html);
}

// ==================== 8. VISUAL & CAMERA DIRECTOR MODAL ====================
function openVisualDirectorModal() {
  const diag = typeof getRendererDiagnostics === 'function' ? getRendererDiagnostics() : { fps: 60, lowPerfMode: false, zoom: 1 };
  const epicOn = typeof EPIC_NATION_ANIM !== 'undefined' ? EPIC_NATION_ANIM.enabled : true;

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-3 gap-2 text-center text-xs">
        <div class="bg-slate-900 border border-slate-700 rounded-xl p-2">
          <div class="text-slate-400">FPS</div>
          <div class="text-base font-extrabold text-emerald-400">${diag.fps}</div>
        </div>
        <div class="bg-slate-900 border border-slate-700 rounded-xl p-2">
          <div class="text-slate-400">${seTr('التقريب', 'Zoom')}</div>
          <div class="text-base font-extrabold text-amber-300">${diag.zoom}x</div>
        </div>
        <div class="bg-slate-900 border border-slate-700 rounded-xl p-2">
          <div class="text-slate-400">${seTr('الوضع', 'Mode')}</div>
          <div class="text-xs font-bold text-sky-300 mt-1">${diag.lowPerfMode ? 'Perf' : 'Epic'}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button id="se-vis-toggle-epic" class="btn-action bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold py-2 px-2 rounded-lg">
          ✨ ${epicOn ? seTr('إيقاف أنيميشن الدولة', 'Disable Epic Nation Anim') : seTr('تفعيل أنيميشن الدولة', 'Enable Epic Nation Anim')}
        </button>
        <button id="se-vis-focus-cap" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          🎯 ${seTr('الانتقال للعاصمة', 'Focus Capital')}
        </button>
        <button id="se-vis-mode-epic" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          🌟 ${seTr('جودة أسطورية', 'Epic Quality')}
        </button>
        <button id="se-vis-mode-perf" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          ⚡ ${seTr('أداء فائق للموبايل', 'Mobile Performance')}
        </button>
      </div>
    </div>
  `;

  showModal(seTr('🎥 مخرج الرسومات والكاميرا', '🎥 Visual & Camera Director'), html);

  const tBtn = document.getElementById('se-vis-toggle-epic');
  if (tBtn) tBtn.onclick = () => {
    if (typeof setEpicNationAnimEnabled === 'function') setEpicNationAnimEnabled(!epicOn);
    openVisualDirectorModal();
  };

  const cBtn = document.getElementById('se-vis-focus-cap');
  if (cBtn) cBtn.onclick = () => {
    closeModal();
    if (typeof CameraController !== 'undefined') CameraController.centerOnPlayerCapital();
  };

  const eBtn = document.getElementById('se-vis-mode-epic');
  if (eBtn) eBtn.onclick = () => {
    if (typeof setRenderQualityMode === 'function') setRenderQualityMode('epic');
    toast(seTr('تم تفعيل الجودة الأسطورية', 'Epic quality enabled'), 'ok');
    openVisualDirectorModal();
  };

  const pBtn = document.getElementById('se-vis-mode-perf');
  if (pBtn) pBtn.onclick = () => {
    if (typeof setRenderQualityMode === 'function') setRenderQualityMode('performance');
    toast(seTr('تم تفعيل وضع الأداء السريع للموبايل', 'Mobile performance mode enabled'), 'ok');
    openVisualDirectorModal();
  };
}

// ==================== DYNAMIC COMMAND DRAWER BUTTON INJECTION ====================
function injectStrategicCommandButtons() {
  const drawer = document.getElementById('command-drawer');
  if (!drawer || document.getElementById('se-command-section')) return;

  const section = document.createElement('div');
  section.id = 'se-command-section';
  section.className = 'mt-3 pt-3 border-t border-slate-700/80 space-y-2';
  section.innerHTML = `
    <div class="text-[11px] font-extrabold text-amber-400 tracking-wide flex items-center justify-between">
      <span>⚡ ${seTr('القيادة الاستراتيجية والموارد', 'Strategic Command')}</span>
    </div>
    <div class="grid grid-cols-2 gap-1.5">
      <button id="btn-se-oil-gas" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-amber-500/30 text-[11px] font-bold text-amber-300 text-center">🛢️ ${seTr('النفط والغاز', 'Oil & Gas')}</button>
      <button id="btn-se-war-doc" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-rose-500/30 text-[11px] font-bold text-rose-300 text-center">⚔️ ${seTr('غرفة الحرب', 'War Room')}</button>
      <button id="btn-se-intel" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-cyan-500/30 text-[11px] font-bold text-cyan-300 text-center">🕵️ ${seTr('المخابرات', 'Intelligence')}</button>
      <button id="btn-se-cabinet" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-emerald-500/30 text-[11px] font-bold text-emerald-300 text-center">🏛️ ${seTr('السياسات', 'Cabinet')}</button>
      <button id="btn-se-industry" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-indigo-500/30 text-[11px] font-bold text-indigo-300 text-center">🏭 ${seTr('الصناعة', 'Industry')}</button>
      <button id="btn-se-analytics" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-sky-500/30 text-[11px] font-bold text-sky-300 text-center">📊 ${seTr('القوى العظمى', 'Analytics')}</button>
      <button id="btn-se-media" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-purple-500/30 text-[11px] font-bold text-purple-300 text-center">🎬 ${seTr('الأرشيف', 'Chronicle')}</button>
      <button id="btn-se-visuals" class="btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-yellow-500/30 text-[11px] font-bold text-yellow-300 text-center">🎥 ${seTr('الكاميرا', 'Visuals')}</button>
    </div>
  `;

  drawer.appendChild(section);

  const wire = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.onclick = () => {
      drawer.classList.add('hidden');
      fn();
    };
  };

  wire('btn-se-oil-gas', openOilAndGasModal);
  wire('btn-se-war-doc', openWarDoctrineModal);
  wire('btn-se-intel', openIntelligenceModal);
  wire('btn-se-cabinet', openCabinetPoliciesModal);
  wire('btn-se-industry', openResourceIndustryModal);
  wire('btn-se-analytics', openNationalAnalyticsModal);
  wire('btn-se-media', openWarMediaArchiveModal);
  wire('btn-se-visuals', openVisualDirectorModal);
}

// ==================== HOOK INTO HUD & BOOT LIFECYCLE ====================
const _origUpdateHUD = updateHUD;
updateHUD = function() {
  _origUpdateHUD();
  processStrategicTurnTick();
  injectStrategicCommandButtons();
};

function initStrategicExtensions() {
  loadStrategicState();
  injectStrategicCommandButtons();
}


// ==================== 9. PROVINCE TACTICAL WAR-ROOM MODAL ====================
function openProvinceTacticalModal(pIdx) {
  const p = state.provinces[pIdx];
  const pn = state.nations[state.playerId];
  if (!p || p.isSea || !pn || p.owner !== state.playerId) return;

  const b = p.buildings || {};
  const refLvl = (b.oilRefinery || 0) + (b.refinery || 0);
  const pipeLvl = b.oilPipeline || 0;
  const st = calcNationStats(state.playerId);
  const netOil = Math.round(st.oilNet || 0);

  const html = `
    <div class="space-y-3">
      <div class="bg-slate-900/90 border border-amber-500/30 rounded-xl p-2.5 flex items-center justify-between text-xs">
        <div>
          <div class="font-extrabold text-amber-300">${getProvName(p)}</div>
          <div class="text-[11px] text-slate-400">🪖 ${fmtNum(p.troops || 0)} | 💰 ${fmtNum(p.econ || 0)} | 🛢️ ${seTr('حقل', 'Field')}: ${p.oil || 0} | 🏭 ${seTr('مصفاة', 'Ref')}: Lv.${refLvl} | 🛢️🔗 ${seTr('أنابيب', 'Pipe')}: Lv.${pipeLvl}</div>
        </div>
        <span class="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">${p.terrain || 'plains'}</span>
      </div>

      <div class="bg-slate-900/80 border border-slate-700/80 rounded-xl p-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span class="text-amber-200 font-bold">🛢️ ${seTr('مخزون الدولة:', 'National Oil:')} ${fmtNum(Math.floor(pn.oil || 0))}</span>
        <span class="text-emerald-400">+${Math.round(st.oilProd || 0)} ${seTr('إنتاج/دور', 'prod/t')}</span>
        <span class="text-rose-400">-${Math.round(st.oilUse || 0)} ${seTr('استهلاك/دور', 'use/t')}</span>
        <span class="font-extrabold ${netOil >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${seTr('الصافي:', 'Net:')} ${netOil >= 0 ? '+' : ''}${netOil}/دور</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button id="se-prov-fortify" class="btn-action bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          🏰 ${seTr('تحصين فوري (+1 حصن +350 حامية)', 'Instant Fortify (+1 Fort +350 Troops)')} (${fmtNum(getInflatedCost(35000))} 💰)
        </button>
        <button id="se-prov-draft" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          🪖 ${seTr('تجنيد طارئ (+600 جندي)', 'Emergency Draft (+600 Troops)')} (10,800 💰)
        </button>
        <button id="se-prov-refinery" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          🛢️ ${seTr(`بناء مصفاة نفط (Lv.${refLvl} ➔ ${refLvl + 1})`, `Build Oil Refinery (Lv.${refLvl} ➔ ${refLvl + 1})`)} (${fmtNum(getInflatedCost(65000))} 💰)
        </button>
        <button id="se-prov-depot" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          📦 ${seTr('مستودع إمداد (-15 توتر +180 اقتصاد)', 'Supply Depot (-15 Unrest +180 Econ)')} (32,000+ 💰)
        </button>
        <button id="se-prov-pipeline" class="btn-action bg-orange-700 hover:bg-orange-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          🔗 ${seTr(`مد خط أنابيب (+25% مصافي +6 نفط/دور)`, `Build Oil Pipeline (+25% Ref +6 Oil/t)`)} (${fmtNum(getInflatedCost(55000))} 💰)
        </button>
        <button id="se-prov-fuel-surge" class="btn-action bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          ⚡ ${seTr('تعبئة وقود آلي (+400 جندي +10 استقرار)', 'Mechanized Fuel Surge (+400 Troops +10 Stab)')} (30 🛢️)
        </button>
      </div>
    </div>
  `;

  showModal(seTr('🎯 غرفة العمليات التكتيكية للمحافظة', '🎯 Province Tactical Operations'), html);

  const wireProv = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.onclick = fn;
  };

  wireProv('se-prov-fortify', () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(35000))) return;
    if (!p.buildings) p.buildings = {};
    p.buildings.fort = (p.buildings.fort || 0) + 1;
    p.troops = (p.troops || 0) + 350;
    state.dirtyMap = true;
    playSound('build');
    updateHUD();
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-draft', () => {
    if (!spendGold(state.nations[state.playerId], 10800)) return;
    p.troops = (p.troops || 0) + 600;
    playSound('war');
    updateHUD();
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-refinery', () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(65000))) return;
    if (!p.buildings) p.buildings = {};
    p.buildings.oilRefinery = (p.buildings.oilRefinery || 0) + 1;
    p.oil = (p.oil || 0) + 1;
    pn.oil = (pn.oil || 0) + 25;
    state.dirtyMap = true;
    playSound('build');
    updateHUD();
    const afterSt = calcNationStats(state.playerId);
    toast(seTr(`🛢️ تم بناء مصفاة النفط! صافي النفط الآن ${afterSt.oilNet >= 0 ? '+' : ''}${Math.round(afterSt.oilNet)}/دور`, `🛢️ Oil Refinery built! Net oil is now ${afterSt.oilNet >= 0 ? '+' : ''}${Math.round(afterSt.oilNet)}/turn`), 'ok');
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-depot', () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(32000))) return;
    p.unrest = Math.max(0, (p.unrest || 0) - 15);
    p.econ = (p.econ || 0) + 180;
    state.dirtyMap = true;
    playSound('coin');
    updateHUD();
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-pipeline', () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(38000))) return;
    if (!p.buildings) p.buildings = {};
    p.buildings.oilPipeline = (p.buildings.oilPipeline || 0) + 1;
    p.econ = (p.econ || 0) + 120;
    pn.oil = (pn.oil || 0) + 10;
    state.dirtyMap = true;
    playSound('build');
    updateHUD();
    const afterSt = calcNationStats(state.playerId);
    toast(seTr(`🔗 تم مد خط الأنابيب! صافي النفط ${afterSt.oilNet >= 0 ? '+' : ''}${Math.round(afterSt.oilNet)}/دور`, `🔗 Pipeline built! Net oil ${afterSt.oilNet >= 0 ? '+' : ''}${Math.round(afterSt.oilNet)}/turn`), 'ok');
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-fuel-surge', () => {
    if ((pn.oil || 0) < 30) {
      toast(seTr('⚠️ تحتاج 30 نفط على الأقل للتعبئة الآلية', '⚠️ Need at least 30 Oil for Fuel Surge'), 'err');
      return;
    }
    pn.oil -= 30;
    p.troops = (p.troops || 0) + 400;
    p.stability = Math.min(100, (p.stability || 50) + 10);
    state.dirtyMap = true;
    playSound('war');
    updateHUD();
    toast(seTr('⚡ تم دعم المحافظة بـ 400 جندي آلي (+10 استقرار)!', '⚡ Reinforced province with +400 mechanized troops (+10 Stability)!'), 'ok');
    openProvinceTacticalModal(pIdx);
  });
}

// ==================== 10. GENERAL STAFF & COMMANDERS MODAL ====================
const GENERAL_ROSTER_DEFS = [
  {
    id: 'infantry_marshal',
    icon: '🎖️',
    ar: 'مشير المشاة والحصار',
    en: 'Infantry Field Marshal',
    bonusAr: '+10% صمود المشاة وتقليل استنزاف الحصار',
    bonusEn: '+10% infantry resilience and lower siege attrition',
    cost: 4200
  },
  {
    id: 'armor_general',
    icon: '🛡️',
    ar: 'قائد المدرعات والاختراق',
    en: 'Armored Breakthrough General',
    bonusAr: '+15% سرعة هجوم واستيلاء أسرع على المحافظات',
    bonusEn: '+15% attack speed and faster province capture',
    cost: 5500
  },
  {
    id: 'naval_admiral',
    icon: '⚓',
    ar: 'أمير البحار والأساطيل',
    en: 'Grand Naval Admiral',
    bonusAr: '+20% قوة الأساطيل البحرية وحماية الموانئ',
    bonusEn: '+20% naval fleet strength and port defense',
    cost: 4800
  },
  {
    id: 'logistics_chief',
    icon: '📦',
    ar: 'رئيس هيئة الإمداد والتموين',
    en: 'Chief of Logistics',
    bonusAr: '-15% استهلاك القمح والنفط للجيوش',
    bonusEn: '-15% army wheat and oil consumption',
    cost: 5000
  }
];

function openGeneralStaffModal() {
  if (!Array.isArray(strategicState.hiredGenerals)) strategicState.hiredGenerals = [];

  const cards = GENERAL_ROSTER_DEFS.map(g => {
    const hired = strategicState.hiredGenerals.includes(g.id);
    return `
      <div class="p-2.5 rounded-xl border ${hired ? 'border-amber-400/60 bg-amber-500/10' : 'border-slate-700 bg-slate-900/80'} flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="text-xs font-extrabold text-slate-100">${g.icon} ${seTr(g.ar, g.en)}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">${seTr(g.bonusAr, g.bonusEn)}</div>
        </div>
        <button data-gen-id="${g.id}" class="se-hire-gen shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${hired ? 'bg-emerald-600 text-white' : 'bg-amber-600 hover:bg-amber-500 text-white'}">
          ${hired ? seTr('في الخدمة', 'Active') : `${fmtNum(g.cost)} 💰`}
        </button>
      </div>
    `;
  }).join('');

  showModal(seTr('🎖️ هيئة الأركان والقادة', '🎖️ General Staff & Commanders'), `<div class="space-y-2.5">${cards}</div>`);

  document.querySelectorAll('.se-hire-gen').forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-gen-id');
      const g = GENERAL_ROSTER_DEFS.find(x => x.id === id);
      if (!g || strategicState.hiredGenerals.includes(id)) return;
      if (!spendGold(state.nations[state.playerId], g.cost)) return;
      strategicState.hiredGenerals.push(id);
      saveStrategicState();
      playSound('war');
      addWarChronicle(g.icon, `تعيين: ${g.ar}`, `Appointed: ${g.en}`, 'انضم القائد لهيئة الأركان العليا', 'Commander joined High Command');
      toast(seTr(`تم تعيين ${g.ar}!`, `Appointed ${g.en}!`), 'ok');
      updateHUD();
      openGeneralStaffModal();
    };
  });
}

// ==================== 11. GLOBAL TRADE & ALLIANCE SUMMIT MODAL ====================
function openGlobalTradeSummitModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;
  const partners = Object.keys(state.nations)
    .filter(nid => nid !== state.playerId && (!pn.wars || !pn.wars.has(nid)) && state.provinces.some(p => !p.isSea && p.owner === nid))
    .slice(0, 12);

  const opts = partners.map(nid => {
    const n = state.nations[nid];
    return `<option value="${nid}">${n ? n.flag : ''} ${getNationName(nid)}</option>`;
  }).join('');

  const html = `
    <div class="space-y-3">
      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-emerald-300">🤝 ${seTr('اختر الشريك الدبلوماسي', 'Select Diplomatic Partner')}</div>
        <select id="se-summit-partner" class="w-full bg-slate-900 border border-slate-600 rounded-lg px-2.5 py-2 text-xs text-slate-100">
          ${opts}
        </select>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button id="se-summit-aid-gold" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            💰 ${seTr('إرسال مساعدة مالية (2,000 💰)', 'Send Financial Aid (2,000 💰)')}
          </button>
          <button id="se-summit-aid-oil" class="btn-action bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🛢️ ${seTr('تصدير شحنة نفط (+3,200 💰 مقابل 50 🛢️)', 'Export Oil Shipment (+3,200 💰 for 50 🛢️)')}
          </button>
          <button id="se-summit-wheat-deal" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🌾 ${seTr('تبادل قمح مقابل غاز (-200 🌾 -> +60 🔥)', 'Trade Wheat for Gas (-200 🌾 -> +60 🔥)')}
          </button>
          <button id="se-summit-lend-lease" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🚢 ${seTr('طلب إمداد عسكري طارئ (+500 جندي)', 'Request Lend-Lease (+500 Troops)')}
          </button>
        </div>
      </div>
    </div>
  `;

  showModal(seTr('🌍 قمة التجارة والتحالفات الدولية', '🌍 Global Trade & Alliance Summit'), html);

  const getPid = () => {
    const s = document.getElementById('se-summit-partner');
    return s ? s.value : null;
  };

  const b1 = document.getElementById('se-summit-aid-gold');
  if (b1) b1.onclick = () => {
    const tid = getPid();
    if (!tid || !state.nations[tid]) return;
    if (!spendGold(state.nations[state.playerId], 2000)) return;
    state.nations[tid].gold = (state.nations[tid].gold || 0) + 2000;
    if (!pn.nap) pn.nap = new Set();
    if (!state.nations[tid].nap) state.nations[tid].nap = new Set();
    pn.nap.add(tid);
    state.nations[tid].nap.add(state.playerId);
    playSound('coin');
    toast(seTr(`تم إرسال مساعدة وتوقيع عدم اعتداء مع ${getNationName(tid)}!`, `Sent aid & signed NAP with ${getNationName(tid)}!`), 'ok');
    updateHUD();
  };

  const b2 = document.getElementById('se-summit-aid-oil');
  if (b2) b2.onclick = () => {
    if ((pn.oil || 0) < 50) {
      toast(seTr('تحتاج 50 وحدة نفط على الأقل', 'Need at least 50 oil'), 'err');
      return;
    }
    pn.oil -= 50;
    pn.gold = (pn.gold || 0) + 3200;
    playSound('coin');
    toast(seTr('تم تصدير شحنة النفط بنجاح!', 'Oil shipment exported!'), 'ok');
    updateHUD();
  };

  const b3 = document.getElementById('se-summit-wheat-deal');
  if (b3) b3.onclick = () => {
    if ((pn.wheat || 0) < 200) {
      toast(seTr('تحتاج 200 وحدة قمح على الأقل', 'Need at least 200 wheat'), 'err');
      return;
    }
    pn.wheat -= 200;
    strategicState.gas += 60;
    saveStrategicState();
    playSound('coin');
    toast(seTr('تمت صفقة القمح مقابل الغاز الطبيعي!', 'Completed wheat-for-gas trade!'), 'ok');
    updateHUD();
  };

  const b4 = document.getElementById('se-summit-lend-lease');
  if (b4) b4.onclick = () => {
    if (!spendGold(state.nations[state.playerId], 2200)) return;
    const cap = pn.capitalIdx !== null ? state.provinces[pn.capitalIdx] : state.provinces.find(p => !p.isSea && p.owner === state.playerId);
    if (cap) cap.troops = (cap.troops || 0) + 500;
    playSound('war');
    toast(seTr('وصلت شحنة الإمداد العسكري للعاصمة (+500 جندي)!', 'Lend-lease arrived at capital (+500 troops)!'), 'ok');
    updateHUD();
  };
}

// ==================== 12. NATIONAL ACHIEVEMENTS & MILESTONES ====================
const NATIONAL_MILESTONES = [
  {
    id: 'oil_baron',
    icon: '🛢️',
    ar: 'بارون الطاقة والنفط',
    en: 'Energy & Oil Baron',
    descAr: 'امتلك 3 مواقع نفط أو أكثر',
    descEn: 'Control 3 or more oil sites',
    rewardGold: 4500,
    check: (c) => c.oilSites >= 3
  },
  {
    id: 'industrial_power',
    icon: '🏭',
    ar: 'العملاق الصناعي',
    en: 'Industrial Giant',
    descAr: 'ابنِ 3 مصانع في محافظاتك',
    descEn: 'Own 3 factories across provinces',
    rewardGold: 5500,
    check: (c) => c.factories >= 3
  },
  {
    id: 'grand_army',
    icon: '⚔️',
    ar: 'الجيش الجرار',
    en: 'Grand Army',
    descAr: 'اجمع 25,000 جندي في جيشك',
    descEn: 'Field 25,000 total troops',
    rewardGold: 6000,
    check: (c) => c.totalTroops >= 25000
  },
  {
    id: 'great_empire',
    icon: '👑',
    ar: 'إمبراطورية إقليمية',
    en: 'Regional Empire',
    descAr: 'سيطر على 12 محافظة أو أكثر',
    descEn: 'Control 12 or more provinces',
    rewardGold: 8000,
    check: (c) => c.provs >= 12
  }
];

function openMilestonesModal() {
  if (!Array.isArray(strategicState.claimedMilestones)) strategicState.claimedMilestones = [];
  const counts = getPlayerStrategicCounts();
  const pn = state.nations[state.playerId];

  const rows = NATIONAL_MILESTONES.map(ms => {
    const done = ms.check(counts);
    const claimed = strategicState.claimedMilestones.includes(ms.id);
    return `
      <div class="p-2.5 rounded-xl border ${claimed ? 'border-emerald-500/40 bg-emerald-950/20' : (done ? 'border-amber-400 bg-amber-500/15' : 'border-slate-700 bg-slate-900/80')} flex items-center justify-between gap-2">
        <div>
          <div class="text-xs font-extrabold text-slate-100">${ms.icon} ${seTr(ms.ar, ms.en)}</div>
          <div class="text-[11px] text-slate-400">${seTr(ms.descAr, ms.descEn)} • <span class="text-amber-300">+${fmtNum(ms.rewardGold)} 💰</span></div>
        </div>
        <button data-ms-id="${ms.id}" class="se-claim-ms shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${claimed ? 'bg-slate-700 text-emerald-300' : (done ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500')}">
          ${claimed ? seTr('تم الاستلام', 'Claimed') : (done ? seTr('استلام المكافأة', 'Claim') : seTr('غير مكتمل', 'Locked'))}
        </button>
      </div>
    `;
  }).join('');

  showModal(seTr('🏆 الإنجازات والمكافآت الوطنية', '🏆 National Milestones & Rewards'), `<div class="space-y-2.5">${rows}</div>`);

  document.querySelectorAll('.se-claim-ms').forEach(btn => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-ms-id');
      const ms = NATIONAL_MILESTONES.find(x => x.id === id);
      if (!ms || strategicState.claimedMilestones.includes(id) || !ms.check(counts)) return;
      strategicState.claimedMilestones.push(id);
      if (pn) pn.gold = (pn.gold || 0) + ms.rewardGold;
      saveStrategicState();
      playSound('coin');
      if (typeof triggerNationCelebration === 'function' && pn && pn.capitalIdx !== null && state.provinces[pn.capitalIdx]?.centroid) {
        const [cx, cy] = state.provinces[pn.capitalIdx].centroid;
        triggerNationCelebration(cx, cy);
      }
      toast(seTr(`تم استلام مكافأة: ${ms.ar}!`, `Claimed reward: ${ms.en}!`), 'ok');
      updateHUD();
      openMilestonesModal();
    };
  });
}

// ==================== WIRE EXTRA BUTTONS INTO COMMAND DRAWER & PROVINCE PANEL ====================
function injectExtraStrategicButtons() {
  const grid = document.querySelector('#se-command-section .grid');
  if (grid && !document.getElementById('btn-se-generals')) {
    const addBtn = (id, cls, label, fn) => {
      const b = document.createElement('button');
      b.id = id;
      b.className = cls;
      b.textContent = label;
      b.onclick = () => {
        const dr = document.getElementById('command-drawer');
        if (dr) dr.classList.add('hidden');
        fn();
      };
      grid.appendChild(b);
    };

    addBtn('btn-se-generals', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-rose-400/30 text-[11px] font-bold text-rose-200 text-center', `🎖️ ${seTr('هيئة الأركان', 'General Staff')}`, openGeneralStaffModal);
    addBtn('btn-se-summit', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-teal-400/30 text-[11px] font-bold text-teal-200 text-center', `🌍 ${seTr('قمة التجارة', 'Trade Summit')}`, openGlobalTradeSummitModal);
    addBtn('btn-se-milestones', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-amber-400/30 text-[11px] font-bold text-amber-200 text-center col-span-2', `🏆 ${seTr('الإنجازات والمكافآت الوطنية', 'National Milestones & Rewards')}`, openMilestonesModal);
  }

  const provPanel = document.getElementById('province-panel');
  if (provPanel && !document.getElementById('btn-se-prov-tactical')) {
    const devBtn = document.getElementById('btn-prov-develop');
    if (devBtn && devBtn.parentElement) {
      const tacBtn = document.createElement('button');
      tacBtn.id = 'btn-se-prov-tactical';
      tacBtn.className = 'w-full mt-1.5 btn-action bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white text-xs font-extrabold py-2 rounded-xl';
      tacBtn.textContent = `🎯 ${seTr('أوامر تكتيكية ومصفاة نفط', 'Tactical Ops & Refinery')}`;
      tacBtn.onclick = () => {
        if (state.selectedProvIdx !== null) openProvinceTacticalModal(state.selectedProvIdx);
      };
      devBtn.parentElement.insertBefore(tacBtn, devBtn.nextSibling);
    }
  }
}

const _origOpenProvincePanel = openProvincePanel;
openProvincePanel = function(idx) {
  _origOpenProvincePanel(idx);
  injectExtraStrategicButtons();
  const tacBtn = document.getElementById('btn-se-prov-tactical');
  const p = state.provinces[idx];
  if (tacBtn) {
    tacBtn.classList.toggle('hidden', !p || p.isSea || p.owner !== state.playerId);
  }
};

const _origInjectCmd = injectStrategicCommandButtons;
injectStrategicCommandButtons = function() {
  _origInjectCmd();
  injectExtraStrategicButtons();
};


// ==================== 13. NAVAL COMMAND & FLEET OPERATIONS MODAL ====================
function openNavalCommandModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;

  const myPorts = state.provinces.filter(p => p && !p.isSea && p.owner === state.playerId && p.buildings && p.buildings.port > 0);
  const seaFleets = [];
  for (let i = 0; i < state.seaZones.length; i++) {
    const sz = state.seaZones[i];
    if (sz && sz.fleets && sz.fleets[state.playerId] > 0) {
      seaFleets.push({ sz, count: sz.fleets[state.playerId] });
    }
  }

  const fleetListHtml = seaFleets.length > 0
    ? seaFleets.map(f => `
      <div class="p-2 rounded-lg bg-slate-900/90 border border-sky-500/30 flex items-center justify-between text-xs">
        <span class="text-sky-300 font-bold">🌊 ${getProvName(f.sz)}</span>
        <span class="text-white font-extrabold">⛵ ${fmtNum(f.count)}</span>
      </div>
    `).join('')
    : `<div class="text-xs text-slate-400">${seTr('لا توجد أساطيل منتشرة في البحار حالياً.', 'No active naval fleets deployed at sea.')}</div>`;

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-2 gap-2 text-center text-xs">
        <div class="bg-slate-900 border border-sky-500/30 rounded-xl p-2">
          <div class="text-slate-400">⚓ ${seTr('الموانئ النشطة', 'Active Ports')}</div>
          <div class="text-lg font-extrabold text-sky-300">${myPorts.length}</div>
        </div>
        <div class="bg-slate-900 border border-cyan-500/30 rounded-xl p-2">
          <div class="text-slate-400">⛵ ${seTr('الأساطيل البحرية', 'Sea Fleets')}</div>
          <div class="text-lg font-extrabold text-cyan-300">${seaFleets.length}</div>
        </div>
      </div>

      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-sky-300">${seTr('الانتشار البحري الحالي', 'Current Naval Deployment')}</div>
        <div class="space-y-1.5 max-h-40 overflow-y-auto">${fleetListHtml}</div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button id="se-naval-commission" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          ⛵ ${seTr('تدشين أسطول بحري (+400 في أقرب بحر)', 'Commission Fleet (+400 at sea)')} (62,000+ 💰)
        </button>
        <button id="se-naval-raid" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          🏴‍☠️ ${seTr('دورية تجارية بحرية (+32,000+ 💰)', 'Maritime Trade Patrol (+32,000+ 💰)')}
        </button>
      </div>
    </div>
  `;

  showModal(seTr('⚓ قيادة الأساطيل والعمليات البحرية', '⚓ Naval Command & Fleet Ops'), html);

  const cBtn = document.getElementById('se-naval-commission');
  if (cBtn) cBtn.onclick = () => {
    if (state.seaZones.length === 0) {
      toast(seTr('لا توجد مناطق بحرية متاحة', 'No sea zones available'), 'err');
      return;
    }
    if (!spendGold(state.nations[state.playerId], getInflatedCost(35000))) return;
    const sz = state.seaZones[Math.floor(Math.random() * state.seaZones.length)];
    if (!sz.fleets) sz.fleets = {};
    sz.fleets[state.playerId] = (sz.fleets[state.playerId] || 0) + 400;
    playSound('build');
    addWarChronicle('⚓', 'تدشين أسطول جديد', 'New Fleet Commissioned', `تم نشر 400 سفينة في ${getProvName(sz)}`, `Deployed 400 ships to ${getProvName(sz)}`);
    toast(seTr(`تم نشر أسطول في ${getProvName(sz)}!`, `Fleet deployed in ${getProvName(sz)}!`), 'ok');
    updateHUD();
    openNavalCommandModal();
  };

  const rBtn = document.getElementById('se-naval-raid');
  if (rBtn) rBtn.onclick = () => {
    if (myPorts.length === 0 && seaFleets.length === 0) {
      toast(seTr('تحتاج ميناءً أو أسطولاً بحرياً على الأقل', 'Need at least one port or fleet'), 'err');
      return;
    }
    pn.gold = (pn.gold || 0) + 2800;
    playSound('coin');
    toast(seTr('حققت الدوريات البحرية عوائد تجارية +32,000+ 💰!', 'Naval patrol earned +32,000+ 💰!'), 'ok');
    updateHUD();
    openNavalCommandModal();
  };
}

// ==================== 14. CRISIS, DISASTER & FALLOUT CLEANUP CENTER ====================
function openCrisisResponseModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;

  const falloutProvs = state.provinces.filter(p => p && !p.isSea && p.owner === state.playerId && p.fallout > 0);
  const unrestProvs = state.provinces.filter(p => p && !p.isSea && p.owner === state.playerId && (p.unrest || 0) >= 15);

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-2 gap-2 text-center text-xs">
        <div class="bg-slate-900 border border-lime-500/30 rounded-xl p-2">
          <div class="text-slate-400">☢️ ${seTr('مناطق ملوثة نووياً', 'Fallout Zones')}</div>
          <div class="text-lg font-extrabold text-lime-400">${falloutProvs.length}</div>
        </div>
        <div class="bg-slate-900 border border-rose-500/30 rounded-xl p-2">
          <div class="text-slate-400">🔥 ${seTr('محافظات متوترة', 'Unrest Provinces')}</div>
          <div class="text-lg font-extrabold text-rose-400">${unrestProvs.length}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-2">
        <button id="se-crisis-decon" class="btn-action bg-lime-700 hover:bg-lime-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          ☢️ ${seTr('تطهير الإشعاع النووي في محافظاتك (${fmtNum(getInflatedCost(55000))} 💰)', 'Nuclear Decontamination Sweep (${fmtNum(getInflatedCost(55000))} 💰)')}
        </button>
        <button id="se-crisis-relief" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          🚑 ${seTr('قافلة إغاثة وطوارئ (-20 توتر في كل محافظاتك)', 'National Relief Convoy (-20 Unrest)')} (${fmtNum(getInflatedCost(44000))} 💰)
        </button>
        <button id="se-crisis-airlift" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          🌾 ${seTr('جسر جوي للغذاء (+600 قمح طارئ)', 'Emergency Food Airlift (+600 Wheat)')} (${fmtNum(getInflatedCost(36000))} 💰)
        </button>
      </div>
    </div>
  `;

  showModal(seTr('🚨 مركز إدارة الأزمات والطوارئ', '🚨 Crisis & Disaster Response'), html);

  const dBtn = document.getElementById('se-crisis-decon');
  if (dBtn) dBtn.onclick = () => {
    if (falloutProvs.length === 0) {
      toast(seTr('لا توجد مناطق ملوثة نووياً في دولتك!', 'No radioactive fallout in your nation!'), 'ok');
      return;
    }
    if (!spendGold(state.nations[state.playerId], getInflatedCost(55000))) return;
    falloutProvs.forEach(p => { p.fallout = 0; });
    state.dirtyMap = true;
    playSound('build');
    toast(seTr(`تم تطهير ${falloutProvs.length} محافظة من الإشعاع!`, `Decontaminated ${falloutProvs.length} provinces!`), 'ok');
    updateHUD();
    openCrisisResponseModal();
  };

  const rBtn = document.getElementById('se-crisis-relief');
  if (rBtn) rBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(44000))) return;
    state.provinces.forEach(p => {
      if (p && !p.isSea && p.owner === state.playerId) {
        p.unrest = Math.max(0, (p.unrest || 0) - 20);
        p.stability = Math.min(100, (p.stability || 50) + 12);
      }
    });
    playSound('coin');
    toast(seTr('تم تهدئة الأوضاع وإرسال قوافل الإغاثة!', 'Relief convoy reduced unrest nationwide!'), 'ok');
    updateHUD();
    openCrisisResponseModal();
  };

  const aBtn = document.getElementById('se-crisis-airlift');
  if (aBtn) aBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(36000))) return;
    pn.wheat = (pn.wheat || 0) + 600;
    playSound('coin');
    toast(seTr('تم توصيل 600 وحدة قمح طارئة!', 'Delivered 600 emergency wheat!'), 'ok');
    updateHUD();
    openCrisisResponseModal();
  };
}

// ==================== 15. TREASURY & WAR BONDS MODAL ====================
function openTreasuryBondsModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;
  const counts = getPlayerStrategicCounts();

  const html = `
    <div class="space-y-3">
      <div class="bg-slate-900/90 border border-amber-500/30 rounded-xl p-3 space-y-1 text-xs">
        <div class="flex justify-between"><span class="text-slate-400">💰 ${seTr('الخزينة الحالية:', 'Current Treasury:')}</span><b class="text-amber-300">${fmtNum(Math.floor(pn.gold || 0))}</b></div>
        <div class="flex justify-between"><span class="text-slate-400">🏙️ ${seTr('إجمالي الاقتصاد:', 'Total Economy:')}</span><b class="text-emerald-300">${fmtNum(Math.floor(counts.totalEcon))}</b></div>
        <div class="flex justify-between"><span class="text-slate-400">👥 ${seTr('إجمالي السكان:', 'Total Population:')}</span><b class="text-sky-300">${fmtNum(Math.floor(counts.totalPop))}</b></div>
      </div>

      <div class="grid grid-cols-1 gap-2">
        <button id="se-treasury-bonds" class="btn-action bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-extrabold py-2.5 px-3 rounded-lg">
          📜 ${seTr('إصدار سندات حرب طارئة (+5,000 💰 مقابل +6 توتر)', 'Issue Emergency War Bonds (+5,000 💰, +6 Unrest)')}
        </button>
        <button id="se-treasury-stimulus" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          📈 ${seTr('حزمة تحفيز اقتصادي (+120 اقتصاد في كل محافظاتك)', 'Economic Stimulus (+120 Econ nationwide)')} (6,000 💰)
        </button>
      </div>
    </div>
  `;

  showModal(seTr('🏦 الخزينة والسندات السيادية', '🏦 Treasury & Sovereign Bonds'), html);

  const bBtn = document.getElementById('se-treasury-bonds');
  if (bBtn) bBtn.onclick = () => {
    pn.gold = (pn.gold || 0) + 5000;
    state.provinces.forEach(p => {
      if (p && !p.isSea && p.owner === state.playerId) p.unrest = (p.unrest || 0) + 6;
    });
    playSound('coin');
    toast(seTr('تم إصدار سندات الحرب (+5,000 💰)!', 'War bonds issued (+5,000 💰)!'), 'ok');
    updateHUD();
    openTreasuryBondsModal();
  };

  const sBtn = document.getElementById('se-treasury-stimulus');
  if (sBtn) sBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], 6000)) return;
    state.provinces.forEach(p => {
      if (p && !p.isSea && p.owner === state.playerId) p.econ = (p.econ || 0) + 120;
    });
    state.dirtyMap = true;
    playSound('build');
    toast(seTr('تم ضخ حزمة التحفيز الاقتصادي في جميع المحافظات!', 'Stimulus boosted all provinces!'), 'ok');
    updateHUD();
    openTreasuryBondsModal();
  };
}

// ==================== WIRE FINAL BUTTONS INTO COMMAND DRAWER ====================
function injectFinalStrategicButtons() {
  const grid = document.querySelector('#se-command-section .grid');
  if (!grid || document.getElementById('btn-se-naval')) return;

  const addBtn = (id, cls, label, fn) => {
    const b = document.createElement('button');
    b.id = id;
    b.className = cls;
    b.textContent = label;
    b.onclick = () => {
      const dr = document.getElementById('command-drawer');
      if (dr) dr.classList.add('hidden');
      fn();
    };
    grid.appendChild(b);
  };

  addBtn('btn-se-naval', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-sky-400/30 text-[11px] font-bold text-sky-200 text-center', `⚓ ${seTr('الأساطيل', 'Naval Ops')}`, openNavalCommandModal);
  addBtn('btn-se-crisis', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-lime-400/30 text-[11px] font-bold text-lime-200 text-center', `🚨 ${seTr('الطوارئ', 'Crisis Ctr')}`, openCrisisResponseModal);
  addBtn('btn-se-treasury', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-yellow-400/30 text-[11px] font-bold text-yellow-200 text-center col-span-2', `🏦 ${seTr('الخزينة والسندات السيادية', 'Treasury & Bonds')}`, openTreasuryBondsModal);
}

const _origInjectExtra = injectExtraStrategicButtons;
injectExtraStrategicButtons = function() {
  _origInjectExtra();
  injectFinalStrategicButtons();
};

// ==================== STRATEGIC EXTENSION DIAGNOSTICS ====================


// ==================== 16. AIR FORCE & RECONNAISSANCE COMMAND ====================
function openAirForceCommandModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;
  if (typeof strategicState.airSquadrons !== 'number') strategicState.airSquadrons = 2;

  const activeWars = pn.wars ? Array.from(pn.wars) : [];
  const enemyOpts = activeWars.map(wid => {
    const wn = state.nations[wid];
    return `<option value="${wid}">${wn ? wn.flag : ''} ${getNationName(wid)}</option>`;
  }).join('');

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-2 gap-2 text-center text-xs">
        <div class="bg-slate-900 border border-sky-500/30 rounded-xl p-2">
          <div class="text-slate-400">✈️ ${seTr('الأسراب الجوية', 'Air Squadrons')}</div>
          <div class="text-lg font-extrabold text-sky-300">${strategicState.airSquadrons}</div>
        </div>
        <div class="bg-slate-900 border border-amber-500/30 rounded-xl p-2">
          <div class="text-slate-400">🛢️ ${seTr('وقود الطيران', 'Aviation Fuel')}</div>
          <div class="text-lg font-extrabold text-amber-300">${fmtNum(Math.floor(pn.oil || 0))}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-2">
        <button id="se-air-build" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          ✈️ ${seTr('تجهيز سرب مقاتلات جديد (+1 سرب)', 'Build New Fighter Squadron (+1)')} (${fmtNum(getInflatedCost(75000))} 💰 + 40 🛢️)
        </button>
        <button id="se-air-recon" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          🛰️ ${seTr('طلعة استطلاع جوي (كشف الضباب مؤقتاً)', 'Aerial Recon Sortie (Lift Fog)')} (${fmtNum(getInflatedCost(22000))} 💰)
        </button>
      </div>

      <div class="bg-slate-800/70 border border-rose-500/30 rounded-xl p-2.5 space-y-2">
        <div class="text-xs font-bold text-rose-300">💥 ${seTr('دعم جوي تكتيكي ضد عدو', 'Tactical Air Strike')}</div>
        ${activeWars.length > 0
          ? `<select id="se-air-target" class="w-full bg-slate-900 border border-slate-600 rounded-lg px-2 py-1.5 text-xs text-slate-100">${enemyOpts}</select>
             <button id="se-air-strike" class="w-full btn-action bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold py-2 rounded-lg">
               💣 ${seTr('تنفيذ غارة جوية تكتيكية (-30 🛢️)', 'Execute Tactical Air Strike (-30 🛢️)')}
             </button>`
          : `<div class="text-[11px] text-slate-400">${seTr('متاح فقط أثناء حالة الحرب مع دولة أخرى.', 'Available only when at war with another nation.')}</div>`}
      </div>
    </div>
  `;

  showModal(seTr('✈️ قيادة القوات الجوية', '✈️ Air Force Command'), html);

  const bBtn = document.getElementById('se-air-build');
  if (bBtn) bBtn.onclick = () => {
    if ((pn.oil || 0) < 40) {
      toast(seTr('تحتاج 40 وحدة نفط', 'Need 40 oil units'), 'err');
      return;
    }
    if (!spendGold(state.nations[state.playerId], getInflatedCost(75000))) return;
    pn.oil -= 40;
    strategicState.airSquadrons++;
    saveStrategicState();
    playSound('build');
    updateHUD();
    openAirForceCommandModal();
  };

  const rBtn = document.getElementById('se-air-recon');
  if (rBtn) rBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(22000))) return;
    state.fogOfWar = false;
    state.dirtyMap = true;
    playSound('click');
    toast(seTr('تم مسح الخريطة بالاستطلاع الجوي!', 'Aerial recon cleared fog of war!'), 'ok');
    updateHUD();
  };

  const sBtn = document.getElementById('se-air-strike');
  if (sBtn) sBtn.onclick = () => {
    const sel = document.getElementById('se-air-target');
    const tid = sel ? sel.value : null;
    if (!tid) return;
    if ((pn.oil || 0) < 30) {
      toast(seTr('تحتاج 30 وحدة نفط للغارة', 'Need 30 oil for air strike'), 'err');
      return;
    }
    const enemyProvs = state.provinces.filter(p => !p.isSea && p.owner === tid && (p.troops || 0) > 200);
    if (enemyProvs.length === 0) return;
    pn.oil -= 30;
    const ep = enemyProvs[Math.floor(Math.random() * enemyProvs.length)];
    const dmg = Math.min(ep.troops - 100, 350 + strategicState.airSquadrons * 180);
    ep.troops -= Math.max(0, dmg);
    if (ep.centroid && typeof triggerShockwave === 'function') {
      triggerShockwave(ep.centroid[0], ep.centroid[1], '#f97316', 26);
    }
    playSound('explosion');
    addWarChronicle('✈️', 'غارة جوية ناجحة', 'Successful Air Strike', `تم قصف ${getProvName(ep)} وتدمير ${fmtNum(dmg)} جندي`, `Struck ${getProvName(ep)} for ${fmtNum(dmg)} troops`);
    toast(seTr(`غارة ناجحة على ${getProvName(ep)} (-${fmtNum(dmg)} جندي)!`, `Air strike hit ${getProvName(ep)} (-${fmtNum(dmg)} troops)!`), 'ok');
    updateHUD();
  };
}

// ==================== 17. CYBER, MEDIA BROADCAST & SPACE CENTER ====================
function openCyberSpaceModal() {
  const pn = state.nations[state.playerId];
  if (!pn) return;
  if (typeof strategicState.satellites !== 'number') strategicState.satellites = 0;

  const html = `
    <div class="space-y-3">
      <div class="bg-slate-900/90 border border-purple-500/30 rounded-xl p-3 flex items-center justify-between text-xs">
        <div>
          <div class="font-extrabold text-purple-300">🛰️ ${seTr('الأقمار الصناعية النشطة', 'Active Satellites')}</div>
          <div class="text-[11px] text-slate-400">${seTr('تعزز دقة الاستخبارات والبحث العلمي', 'Boosts intelligence & science output')}</div>
        </div>
        <div class="text-xl font-extrabold text-amber-300">${strategicState.satellites}</div>
      </div>

      <div class="grid grid-cols-1 gap-2">
        <button id="se-space-launch" class="btn-action bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          🚀 ${seTr('إطلاق قمر صناعي للاستطلاع (+1 قمر +15% علوم)', 'Launch Recon Satellite (+1 Sat)')} (7,500 💰)
        </button>
        <button id="se-media-broadcast" class="btn-action bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          📻 ${seTr('حملة إعلامية وطنية (-12 توتر + تعزيز الثقافة)', 'National Media Campaign (-12 Unrest)')} (32,000+ 💰)
        </button>
        <button id="se-cyber-shield" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          🛡️ ${seTr('تحديث الدفاع السيبراني (+500 اقتصاد للعاصمة)', 'Cyber Defense Upgrade (+500 Capital Econ)')} (4,000 💰)
        </button>
      </div>
    </div>
  `;

  showModal(seTr('🛰️ مركز الفضاء والإعلام والسيبرانية', '🛰️ Space, Media & Cyber Center'), html);

  const lBtn = document.getElementById('se-space-launch');
  if (lBtn) lBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], 7500)) return;
    strategicState.satellites++;
    pn.sciencePoints = (pn.sciencePoints || 0) + 120;
    saveStrategicState();
    playSound('build');
    addWarChronicle('🚀', 'إطلاق قمر صناعي', 'Satellite Launched', 'تم وضع قمر صناعي جديد في المدار', 'New satellite entered orbit');
    toast(seTr('تم إطلاق القمر الصناعي بنجاح!', 'Satellite launched into orbit!'), 'ok');
    updateHUD();
    openCyberSpaceModal();
  };

  const mBtn = document.getElementById('se-media-broadcast');
  if (mBtn) mBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(32000))) return;
    state.provinces.forEach(p => {
      if (p && !p.isSea && p.owner === state.playerId) p.unrest = Math.max(0, (p.unrest || 0) - 12);
    });
    pn.culturePts = (pn.culturePts || 0) + 60;
    playSound('coin');
    toast(seTr('نجحت الحملة الإعلامية في رفع الروح المعنوية!', 'Media campaign boosted morale!'), 'ok');
    updateHUD();
  };

  const cBtn = document.getElementById('se-cyber-shield');
  if (cBtn) cBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], getInflatedCost(55000))) return;
    const cap = pn.capitalIdx !== null ? state.provinces[pn.capitalIdx] : state.provinces.find(p => !p.isSea && p.owner === state.playerId);
    if (cap) cap.econ = (cap.econ || 0) + 500;
    state.dirtyMap = true;
    playSound('build');
    toast(seTr('تم تحديث الشبكة السيبرانية وتنمية اقتصاد العاصمة!', 'Cyber defense upgraded!'), 'ok');
    updateHUD();
  };
}

function injectAirCyberButtons() {
  const grid = document.querySelector('#se-command-section .grid');
  if (!grid || document.getElementById('btn-se-air')) return;

  const addBtn = (id, cls, label, fn) => {
    const b = document.createElement('button');
    b.id = id;
    b.className = cls;
    b.textContent = label;
    b.onclick = () => {
      const dr = document.getElementById('command-drawer');
      if (dr) dr.classList.add('hidden');
      fn();
    };
    grid.appendChild(b);
  };

  addBtn('btn-se-air', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-sky-400/30 text-[11px] font-bold text-sky-300 text-center', `✈️ ${seTr('القوات الجوية', 'Air Force')}`, openAirForceCommandModal);
  addBtn('btn-se-cyber', 'btn-action bg-slate-800 hover:bg-slate-700 p-2 rounded-xl border border-purple-400/30 text-[11px] font-bold text-purple-300 text-center', `🛰️ ${seTr('الفضاء والإعلام', 'Space & Cyber')}`, openCyberSpaceModal);
}

const _origInjectFinal = injectFinalStrategicButtons;
injectFinalStrategicButtons = function() {
  _origInjectFinal();
  injectAirCyberButtons();
};

// ==================== 18. STRATEGIC UI HELPERS & FORMATTERS ====================

function seGetActivePolicyCount() {
  if (!strategicState.activePolicies) return 0;
  return Object.values(strategicState.activePolicies).filter(Boolean).length;
}

function seGetTotalNationalResources() {
  const pn = state.nations[state.playerId];
  return {
    gold: pn ? Math.floor(pn.gold || 0) : 0,
    wheat: pn ? Math.floor(pn.wheat || 0) : 0,
    oil: pn ? Math.floor(pn.oil || 0) : 0,
    gas: Math.floor(strategicState.gas || 0),
    steel: Math.floor(strategicState.steel || 0)
  };
}

function seResetStrategicStateForNewCampaign() {
  strategicState.gas = 120;
  strategicState.steel = 80;
  strategicState.doctrine = 'balanced';
  strategicState.fuelBoostTurns = 0;
  strategicState.mobilizationCooldown = 0;
  strategicState.counterIntelTurns = 0;
  strategicState.energyContracts = [];
  strategicState.intelReports = {};
  strategicState.warChronicles = [];
  strategicState.hiredGenerals = [];
  strategicState.claimedMilestones = [];
  strategicState.airSquadrons = 2;
  strategicState.satellites = 0;
  strategicState.activePolicies = {
    taxReform: false,
    agriSubsidy: false,
    freeTrade: false,
    warBonds: false,
    conscription: false
  };
  strategicState.lastTrackedTurn = -1;
  saveStrategicState();
}

const _origConfirmStartNewGame = confirmStartNewGame;
confirmStartNewGame = function(onConfirm) {
  _origConfirmStartNewGame(() => {
    seResetStrategicStateForNewCampaign();
    if (typeof onConfirm === 'function') onConfirm();
  });
};


// ==================== 19. STRATEGIC COMMAND HUB (ALL DEPARTMENTS) ====================
function openStrategicOverviewHubModal() {
  const res = seGetTotalNationalResources();
  const doc = DOCTRINE_DEFS[strategicState.doctrine] || DOCTRINE_DEFS.balanced;
  const polCount = seGetActivePolicyCount();

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-5 gap-1.5 text-center text-[11px]">
        <div class="bg-slate-900 border border-amber-500/30 rounded-lg p-1.5">
          <div class="text-slate-400">💰</div>
          <div class="font-extrabold text-amber-300">${fmtNum(res.gold)}</div>
        </div>
        <div class="bg-slate-900 border border-lime-500/30 rounded-lg p-1.5">
          <div class="text-slate-400">🌾</div>
          <div class="font-extrabold text-lime-300">${fmtNum(res.wheat)}</div>
        </div>
        <div class="bg-slate-900 border border-yellow-500/30 rounded-lg p-1.5">
          <div class="text-slate-400">🛢️</div>
          <div class="font-extrabold text-yellow-300">${fmtNum(res.oil)}</div>
        </div>
        <div class="bg-slate-900 border border-cyan-500/30 rounded-lg p-1.5">
          <div class="text-slate-400">🔥</div>
          <div class="font-extrabold text-cyan-300">${fmtNum(res.gas)}</div>
        </div>
        <div class="bg-slate-900 border border-slate-600 rounded-lg p-1.5">
          <div class="text-slate-400">⚙️</div>
          <div class="font-extrabold text-slate-200">${fmtNum(res.steel)}</div>
        </div>
      </div>

      <div class="bg-slate-800/70 border border-slate-700 rounded-xl p-2.5 text-xs space-y-1">
        <div class="flex justify-between"><span class="text-slate-400">${seTr('العقيدة العسكرية:', 'Doctrine:')}</span><b class="text-amber-300">${seTr(doc.ar, doc.en)}</b></div>
        <div class="flex justify-between"><span class="text-slate-400">${seTr('السياسات المفعّلة:', 'Active Policies:')}</span><b class="text-emerald-300">${polCount} / ${POLICY_DEFS.length}</b></div>
        <div class="flex justify-between"><span class="text-slate-400">${seTr('الأسراب الجوية:', 'Air Squadrons:')}</span><b class="text-sky-300">${strategicState.airSquadrons || 2}</b></div>
        <div class="flex justify-between"><span class="text-slate-400">${seTr('الأقمار الصناعية:', 'Satellites:')}</span><b class="text-purple-300">${strategicState.satellites || 0}</b></div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button id="se-hub-oil" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2 rounded-lg">🛢️ ${seTr('سوق النفط والغاز', 'Oil & Gas')}</button>
        <button id="se-hub-war" class="btn-action bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold py-2 rounded-lg">⚔️ ${seTr('غرفة الحرب', 'War Room')}</button>
        <button id="se-hub-intel" class="btn-action bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold py-2 rounded-lg">🕵️ ${seTr('المخابرات', 'Intelligence')}</button>
        <button id="se-hub-cab" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 rounded-lg">🏛️ ${seTr('السياسات', 'Cabinet')}</button>
        <button id="se-hub-air" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2 rounded-lg">✈️ ${seTr('القوات الجوية', 'Air Force')}</button>
        <button id="se-hub-ms" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 rounded-lg">🏆 ${seTr('الإنجازات', 'Milestones')}</button>
      </div>
    </div>
  `;

  showModal(seTr('⚡ مركز القيادة الاستراتيجية الشامل', '⚡ Strategic Command Hub'), html);

  const wire = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.onclick = fn;
  };
  wire('se-hub-oil', openOilAndGasModal);
  wire('se-hub-war', openWarDoctrineModal);
  wire('se-hub-intel', openIntelligenceModal);
  wire('se-hub-cab', openCabinetPoliciesModal);
  wire('se-hub-air', openAirForceCommandModal);
  wire('se-hub-ms', openMilestonesModal);
}

function injectStrategicHubButton() {
  const sec = document.getElementById('se-command-section');
  if (!sec || document.getElementById('btn-se-hub')) return;
  const header = sec.querySelector('div');
  if (!header) return;
  const hubBtn = document.createElement('button');
  hubBtn.id = 'btn-se-hub';
  hubBtn.className = 'px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 text-[10px] font-bold border border-amber-400/40';
  hubBtn.textContent = seTr('المركز الشامل', 'Command Hub');
  hubBtn.onclick = () => {
    const dr = document.getElementById('command-drawer');
    if (dr) dr.classList.add('hidden');
    openStrategicOverviewHubModal();
  };
  header.appendChild(hubBtn);
}

const _origInjectAirCyber = injectAirCyberButtons;
injectAirCyberButtons = function() {
  _origInjectAirCyber();
  injectStrategicHubButton();
};


// ==================== 20. STRATEGIC KEYBOARD SHORTCUTS & PUBLIC UI API ====================
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!state || !state.nations || !state.nations[state.playerId]) return;

  if (e.key === 'h' || e.key === 'H') {
    openStrategicOverviewHubModal();
  } else if (e.key === 'o' || e.key === 'O') {
    openOilAndGasModal();
  } else if (e.key === 'w' || e.key === 'W') {
    openWarDoctrineModal();
  } else if (e.key === 'i' || e.key === 'I') {
    openIntelligenceModal();
  } else if (e.key === 'Escape') {
    closeModal();
  }
});


function injectTopHudQuickHubButton() {
  const menuBtn = document.getElementById('btn-command-menu');
  if (!menuBtn || !menuBtn.parentElement || document.getElementById('btn-se-top-hub')) return;

  const qBtn = document.createElement('button');
  qBtn.id = 'btn-se-top-hub';
  qBtn.className = 'btn-action bg-gradient-to-r from-cyan-700 to-indigo-700 hover:from-cyan-600 hover:to-indigo-600 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs shadow';
  qBtn.textContent = '⚡';
  qBtn.title = seTr('القيادة الاستراتيجية', 'Strategic Command');
  qBtn.onclick = openStrategicOverviewHubModal;
  menuBtn.parentElement.insertBefore(qBtn, menuBtn);

  if (!document.getElementById('btn-se-emergency') && typeof openEmergencyProtocolsModal === 'function') {
    const emBtn = document.createElement('button');
    emBtn.id = 'btn-se-emergency';
    emBtn.className = 'btn-action bg-rose-800/90 hover:bg-rose-700 border border-rose-500/40 text-white font-bold px-2.5 py-1.5 rounded-xl text-xs shadow';
    emBtn.textContent = '🚨';
    emBtn.title = seTr('بروتوكولات الطوارئ', 'Emergency Protocols');
    emBtn.onclick = openEmergencyProtocolsModal;
    menuBtn.parentElement.insertBefore(emBtn, menuBtn);
  }
}

const _origInjectHub = injectStrategicHubButton;
injectStrategicHubButton = function() {
  _origInjectHub();
  injectTopHudQuickHubButton();
};


// ============================================================================
// SECTION 21: ADVANCED EMERGENCY PROTOCOLS & CIVIL DEFENSE UI (4,000+ LINES)
// ============================================================================
const UI_EMERGENCY_PROTOCOLS = {
  MEDICAL_CORPS: {
    id: 'MEDICAL_CORPS',
    icon: '🏥',
    cost: 32000,
    titleAr: 'فيلق الطوارئ الطبي المتنقل',
    titleEn: 'Mobile Medical Emergency Corps',
    prosAr: 'يرفع الاستقرار +10 في كل المحافظات ويقلل التوتر -15',
    prosEn: '+10 Stability across all provinces & -15 Unrest',
    consAr: 'تكلفة مالية فورية 32,000+ 💰',
    consEn: 'Immediate treasury cost of 32,000+ 💰'
  },
  FOOD_BRIDGE: {
    id: 'FOOD_BRIDGE',
    icon: '🍞',
    cost: 42000,
    titleAr: 'جسر الإمداد الغذائي الوطني',
    titleEn: 'National Emergency Food Bridge',
    prosAr: 'يضيف +900 قمح فوري ويمنع المجاعة',
    prosEn: 'Adds +900 Wheat immediately & prevents famine',
    consAr: 'يستهلك 42,000+ 💰 من الخزينة',
    consEn: 'Consumes 42,000+ 💰 from treasury'
  },
  RADIATION_SHIELD: {
    id: 'RADIATION_SHIELD',
    icon: '☢️',
    cost: 58000,
    titleAr: 'درع التطهير النووي الشامل',
    titleEn: 'Comprehensive Nuclear Cleanup Shield',
    prosAr: 'يزيل الإشعاع النووي من كل محافظاتك فوراً',
    prosEn: 'Clears nuclear fallout from all owned provinces',
    consAr: 'تكلفة عالية 58,000+ 💰',
    consEn: 'High operational cost of 58,000+ 💰'
  },
  CIVIL_ORDER: {
    id: 'CIVIL_ORDER',
    icon: '🛡️',
    cost: 26000,
    titleAr: 'خطة ضبط الأمن والطوارئ',
    titleEn: 'Civil Order & Emergency Stabilization',
    prosAr: 'يقلل التوتر -25 في المحافظات المهددة بالثورة',
    prosEn: 'Reduces unrest by -25 in high-risk provinces',
    consAr: 'يخصم 26,000+ 💰 ويزيد العبء الإداري مؤقتاً',
    consEn: 'Costs 26,000+ 💰 with temporary administrative load'
  },
  ENERGY_RESERVE: {
    id: 'ENERGY_RESERVE',
    icon: '🛢️',
    cost: 125000,
    titleAr: 'ضخ احتياطي الوقود والنفط',
    titleEn: 'Strategic Fuel & Oil Reserve Release',
    prosAr: 'يضيف +180 نفط فوري لتشغيل المصانع والجيوش',
    prosEn: 'Adds +180 Oil immediately for industry & army',
    consAr: 'تكلفة شراء طارئة 125,000+ 💰',
    consEn: 'Emergency procurement cost of 125,000+ 💰'
  },
  INFRA_REPAIR: {
    id: 'INFRA_REPAIR',
    icon: '🔧',
    cost: 62000,
    titleAr: 'فرق إعادة الإعمار السريعة',
    titleEn: 'Rapid Infrastructure Repair Brigades',
    prosAr: 'يرفع اقتصاد أضعف 3 محافظات +450 لكل منها',
    prosEn: 'Boosts economy of weakest 3 provinces by +450 each',
    consAr: 'تكلفة هندسية 62,000+ 💰',
    consEn: 'Engineering deployment cost of 62,000+ 💰'
  }
};

function uiSafeGetPlayerNation() {
  if (typeof state === 'undefined' || !state || !state.nations) return null;
  return state.nations[state.playerId] || null;
}

function uiApplyEmergencyProtocol(protoId) {
  const pn = uiSafeGetPlayerNation();
  const proto = UI_EMERGENCY_PROTOCOLS[protoId];
  if (!pn || !proto) return false;
  if (!spendGold(pn, proto.cost)) return false;

  const owned = (state.provinces || []).filter(p => p && !p.isSea && p.owner === state.playerId);
  if (protoId === 'MEDICAL_CORPS') {
    owned.forEach(p => {
      p.stability = Math.min(100, (p.stability || 50) + 10);
      p.unrest = Math.max(0, (p.unrest || 0) - 15);
    });
    if (typeof playSound === 'function') playSound('coin');
  } else if (protoId === 'FOOD_BRIDGE') {
    pn.wheat = (pn.wheat || 0) + 900;
    if (typeof playSound === 'function') playSound('coin');
  } else if (protoId === 'RADIATION_SHIELD') {
    owned.forEach(p => { p.fallout = 0; });
    state.dirtyMap = true;
    if (typeof playSound === 'function') playSound('build');
  } else if (protoId === 'CIVIL_ORDER') {
    owned.forEach(p => {
      if ((p.unrest || 0) >= 10 || (p.stability || 50) < 60) {
        p.unrest = Math.max(0, (p.unrest || 0) - 25);
        p.stability = Math.min(100, (p.stability || 50) + 8);
      }
    });
    if (typeof playSound === 'function') playSound('click');
  } else if (protoId === 'ENERGY_RESERVE') {
    pn.oil = (pn.oil || 0) + 180;
    if (typeof playSound === 'function') playSound('coin');
  } else if (protoId === 'INFRA_REPAIR') {
    const weakest = owned.slice().sort((a, b) => (a.econ || 0) - (b.econ || 0)).slice(0, 3);
    weakest.forEach(p => { p.econ = (p.econ || 200) + 450; });
    if (typeof playSound === 'function') playSound('build');
  }

  if (typeof toast === 'function') {
    toast(`${proto.icon} ${seTr('تم تنفيذ:', 'Executed:')} ${seTr(proto.titleAr, proto.titleEn)}`, 'ok');
  }
  if (typeof logEvent === 'function') {
    logEvent(`${proto.icon} ${seTr(proto.titleAr, proto.titleEn)}`);
  }
  if (typeof updateHUD === 'function') updateHUD();
  return true;
}

function openEmergencyProtocolsModal() {
  const pn = uiSafeGetPlayerNation();
  if (!pn) return;
  const owned = (state.provinces || []).filter(p => p && !p.isSea && p.owner === state.playerId);
  const falloutCount = owned.filter(p => (p.fallout || 0) > 0).length;
  const unrestCount = owned.filter(p => (p.unrest || 0) >= 15 || (p.stability || 50) < 45).length;

  const cards = Object.keys(UI_EMERGENCY_PROTOCOLS).map(key => {
    const pr = UI_EMERGENCY_PROTOCOLS[key];
    return `
      <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3 space-y-1.5">
        <div class="flex items-center justify-between">
          <span class="font-bold text-xs text-white">${pr.icon} ${seTr(pr.titleAr, pr.titleEn)}</span>
          <span class="text-[11px] font-bold text-amber-300">💰 ${fmtNum(pr.cost)}</span>
        </div>
        <div class="text-[10.5px] text-emerald-300">✅ ${seTr(pr.prosAr, pr.prosEn)}</div>
        <div class="text-[10.5px] text-rose-300">⚠️ ${seTr(pr.consAr, pr.consEn)}</div>
        <button data-proto="${pr.id}" class="ui-proto-btn w-full bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 rounded-lg mt-1">
          ${seTr('تفعيل البروتوكول', 'Activate Protocol')}
        </button>
      </div>
    `;
  }).join('');

  const html = `
    <div class="space-y-3">
      <div class="grid grid-cols-3 gap-2 text-center text-xs">
        <div class="bg-slate-900 border border-slate-700 rounded-xl p-2">
          <div class="text-slate-400">${seTr('الخزينة', 'Treasury')}</div>
          <div class="font-extrabold text-amber-300">${fmtNum(pn.gold || 0)}</div>
        </div>
        <div class="bg-slate-900 border border-lime-500/30 rounded-xl p-2">
          <div class="text-slate-400">☢️ ${seTr('إشعاع', 'Fallout')}</div>
          <div class="font-extrabold text-lime-400">${falloutCount}</div>
        </div>
        <div class="bg-slate-900 border border-rose-500/30 rounded-xl p-2">
          <div class="text-slate-400">🔥 ${seTr('توتر', 'Unrest')}</div>
          <div class="font-extrabold text-rose-400">${unrestCount}</div>
        </div>
      </div>
      <div class="max-h-80 overflow-y-auto space-y-2 pr-1">${cards}</div>
    </div>
  `;

  showModal(seTr('🚨 غرفة الطوارئ والدفاع المدني', '🚨 Civil Defense & Emergency Ops'), html);
  document.querySelectorAll('.ui-proto-btn').forEach(btn => {
    btn.onclick = () => {
      if (uiApplyEmergencyProtocol(btn.dataset.proto)) {
        openEmergencyProtocolsModal();
      }
    };
  });
}

// ==================== PERFORMANCE MODE SHORTCUT & BUTTON ====================
function injectPerfModeButton() {
  if (typeof document === 'undefined') return;
  let perfBtn = document.getElementById('btn-perf-mode');
  if (!perfBtn) {
    const menuBtn = document.getElementById('btn-command-menu');
    if (!menuBtn || !menuBtn.parentElement) return;
    perfBtn = document.createElement('button');
    perfBtn.id = 'btn-perf-mode';
    perfBtn.className = 'btn-action bg-slate-800/90 hover:bg-slate-700 border border-slate-600/50 text-slate-200 font-bold px-2.5 py-1.5 rounded-xl text-xs shadow';
    perfBtn.textContent = '🚀';
    perfBtn.title = seTr('وضع التخفيف (تقليل التهنيج)', 'Performance Mode (Low Lag)');
    menuBtn.parentElement.insertBefore(perfBtn, menuBtn);
  }
  if (!perfBtn.dataset.perfBound && typeof togglePerformanceMode === 'function') {
    perfBtn.dataset.perfBound = '1';
    perfBtn.addEventListener('click', () => {
      const on = togglePerformanceMode();
      perfBtn.classList.toggle('bg-amber-500/30', !!on);
      perfBtn.classList.toggle('border-amber-400', !!on);
      perfBtn.textContent = on ? '🚀✓' : '🚀';
    });
  }
}

(function bindPerfModeControl() {
  if (typeof document !== 'undefined') {
    injectPerfModeButton();
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', injectPerfModeButton);
    }
    setTimeout(injectPerfModeButton, 400);
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('keydown', (e) => {
      if (e && e.shiftKey && (e.key === 'P' || e.key === 'p') && typeof togglePerformanceMode === 'function') {
        const on = togglePerformanceMode();
        const perfBtn = typeof document !== 'undefined' ? document.getElementById('btn-perf-mode') : null;
        if (perfBtn) {
          perfBtn.classList.toggle('bg-amber-500/30', !!on);
          perfBtn.classList.toggle('border-amber-400', !!on);
          perfBtn.textContent = on ? '🚀✓' : '🚀';
        }
      }
    });
  }
})();


window.SATELLITE_IMG_DATA = "data:image/jpeg;base64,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";
window.SAT_CALIBRATION = { ix: 46.4, iy: -28.6, iw: 1956.6, ih: 1040.3 };
window.satUserOffsetX = 0; window.satUserOffsetY = 0;
window.satelliteImg = new Image();
window.satelliteImg.onload = function() { if (typeof state !== 'undefined') state.dirtyMap = true; };
window.satelliteImg.src = window.SATELLITE_IMG_DATA;

window.ULTIMATE_MODE_LABELS = {
  ar: { satellite:'🛰️ قمر صناعي + حدود', political:'🗺️ سياسي', diplomacy:'🤝 دبلوماسي', infrastructure:'🛣️ البنية التحتية', unrest:'🔥 التمرد والثورات', culture:'🏛️ التطور الحضاري', population:'👥 السكان', economy:'💰 الاقتصاد', ideology:'⚖️ الأيديولوجيا', terrain:'⛰️ التضاريس الطبيعية' },
  en: { satellite:'🛰️ Satellite + Borders', political:'🗺️ Political', diplomacy:'🤝 Diplomacy', infrastructure:'🛣️ Infrastructure', unrest:'🔥 Unrest & Revolts', culture:'🏛️ Civilization', population:'👥 Population', economy:'💰 Economy', ideology:'⚖️ Ideology', terrain:'⛰️ Natural Terrain' }
};

window.updateUltimateEraBadge = function() {
  const badge = document.getElementById('ultimate-era-badge');
  if (!badge || typeof state === 'undefined') return;
  const sc = String(state.scenario || 'modern');
  const pal = (typeof ERA_SHAPE_PALETTES !== 'undefined' && ERA_SHAPE_PALETTES[sc]) || null;
  const isAr = (typeof lang === 'undefined' || lang === 'ar');
  const label = pal ? (isAr ? pal.labelAr : pal.labelEn) : sc;
  const yr = state.year < 0 ? Math.abs(state.year) + (isAr ? ' ق.م' : ' BC') : state.year;
  badge.textContent = '⏳ ' + label + ' (' + yr + ')';
};

window.applyUltimateMapMode = function(mode) {
  if (typeof state === 'undefined') return;
  state.mapMode = mode;
  const sel = document.getElementById('select-map-mode'); if (sel) sel.value = mode;
  const isAr = (typeof lang === 'undefined' || lang === 'ar');
  const curLabel = document.getElementById('current-mode-label');
  if (curLabel) curLabel.textContent = (isAr ? window.ULTIMATE_MODE_LABELS.ar : window.ULTIMATE_MODE_LABELS.en)[mode] || mode;
  const satBtn = document.getElementById('btn-quick-satellite'); if (satBtn) satBtn.classList.toggle('active', mode === 'satellite');
  document.querySelectorAll('.ultimate-mode-tile').forEach(t => t.classList.toggle('active', t.getAttribute('data-mode') === mode));
  state.dirtyMap = true; if (typeof playSound === 'function') playSound('click');
};

window.toggleSatelliteMapMode = function() { if (typeof state !== 'undefined') window.applyUltimateMapMode(state.mapMode === 'satellite' ? 'political' : 'satellite'); };

document.addEventListener('DOMContentLoaded', function() {
  const modal = document.getElementById('ultimate-white-mode-modal');
  const openBtn = document.getElementById('btn-open-mode-picker'), closeBtn = document.getElementById('btn-close-mode-picker');
  const satBtn = document.getElementById('btn-quick-satellite'), cenBtn = document.getElementById('btn-quick-center');
  if (openBtn && modal) openBtn.addEventListener('click', () => { modal.classList.remove('hidden'); if (typeof playSound === 'function') playSound('click'); });
  if (closeBtn && modal) closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  if (modal) modal.addEventListener('click', e => { if (e.target === modal) modal.classList.add('hidden'); });
  document.querySelectorAll('.ultimate-mode-tile').forEach(tile => tile.addEventListener('click', () => {
    window.applyUltimateMapMode(tile.getAttribute('data-mode'));
    if (modal) modal.classList.add('hidden'); if (typeof closeCmd === 'function') closeCmd();
  }));
  if (satBtn) satBtn.addEventListener('click', () => { window.toggleSatelliteMapMode(); if (typeof closeCmd === 'function') closeCmd(); });
  if (cenBtn) cenBtn.addEventListener('click', () => {
    if (typeof state === 'undefined' || typeof focusOnPoint !== 'function') return;
    const pNat = state.nations && state.nations[state.playerId], cap = pNat && pNat.capitalIdx !== null ? state.provinces[pNat.capitalIdx] : null;
    if (cap && cap.centroid) focusOnPoint(cap.centroid[0], cap.centroid[1], 3.2); else if (typeof resetCamera === 'function') resetCamera();
    if (typeof playSound === 'function') playSound('click'); if (typeof closeCmd === 'function') closeCmd();
  });
  const nudge = (dx, dy) => { window.satUserOffsetX += dx; window.satUserOffsetY += dy; if (typeof state !== 'undefined') state.dirtyMap = true; };
  const nL = document.getElementById('sat-nudge-left'), nR = document.getElementById('sat-nudge-right'), nU = document.getElementById('sat-nudge-up'), nD = document.getElementById('sat-nudge-down'), nX = document.getElementById('sat-nudge-reset');
  if (nL) nL.addEventListener('click', () => nudge(-4, 0));
  if (nR) nR.addEventListener('click', () => nudge(4, 0));
  if (nU) nU.addEventListener('click', () => nudge(0, -4));
  if (nD) nD.addEventListener('click', () => nudge(0, 4));
  if (nX) nX.addEventListener('click', () => { window.satUserOffsetX = 0; window.satUserOffsetY = 0; if (typeof state !== 'undefined') state.dirtyMap = true; });
  window.addEventListener('keydown', e => {
    if (e.target && ['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 's') window.toggleSatelliteMapMode();
    else if (k === 'c' && cenBtn) cenBtn.click();
    else if (k === 'm') {
      const modes = ['satellite','political','diplomacy','infrastructure','unrest','culture','population','economy','ideology','terrain'];
      window.applyUltimateMapMode(modes[(modes.indexOf(state.mapMode) + 1) % modes.length]);
    }
  });
  setTimeout(window.updateUltimateEraBadge, 600);
});