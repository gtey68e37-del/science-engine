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

  const BUILDING_DEFS = {
    watchtower: { icon: '🗼', cost: 4500, reqTech: 0.32, zone: 'any', ar: 'منارة / برج مراقبة', en: 'Watchtower' },
    farm:       { icon: '🌾', cost: 6000, reqTech: 0.25, zone: 'any', ar: 'مزرعة قمح', en: 'Wheat Farm' },
    port:       { icon: '⚓', cost: 11000, reqTech: 0.42, zone: 'coastal', ar: 'ميناء بحري (+3K دخل)', en: 'Sea Port (+3K Income)' },
    workshop:   { icon: '🏭', cost: 12500, reqTech: 0.38, reqInd: 2, zone: 'any', ar: 'شبكة صناعية', en: 'Industrial Net' },
    oilRefinery:{ icon: '🛢️', cost: 15000, reqTech: 0.42, reqInd: 2, zone: 'any', ar: 'مصفاة / مصنع بترول', en: 'Oil Refinery' },
    depot:      { icon: '📦', cost: 7500, reqTech: 0.36, reqLog: 1, zone: 'any', ar: 'مركز تموين', en: 'Supply Depot' },
    fort:       { icon: '🏰', cost: 9500, reqTech: 0.38, reqMil: 2, zone: 'any', ar: 'قلعة حصينة', en: 'Fortress' },
    university: { icon: '🎓', cost: 14000, reqTech: 0.40, zone: 'any', ar: 'جامعة وأبحاث', en: 'University' }
  };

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
        <div class="${canBuild ? 'text-amber-400' : 'text-rose-400'}">${canBuild ? '💰 ' + fmtNum(bd.cost) : lockReason}</div>
      </button>`;
    }).join('');
    drawer.querySelectorAll('.build-item-btn').forEach(btn => btn.addEventListener('click', () => {
      const bt = btn.dataset.btype, bd = BUILDING_DEFS[bt];
      if (!spendGold(n, bd.cost)) return; p.buildings[bt] = (p.buildings[bt] || 0) + 1;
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
      sl.max = Math.max(100, Math.min(50000, maxRec));
      if (Number(sl.value) > Number(sl.max)) sl.value = sl.max;
      document.getElementById('recruit-cap-label').textContent = fmtNum(maxRec);
      document.getElementById('recruit-val-label').textContent = `${fmtNum(Number(sl.value))} (💰 ${fmtNum(Number(sl.value) * 4)})`;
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
    document.getElementById('btn-cult-monument').addEventListener('click', () => { if (!spendGold(n, 9000)) return; n.culturePts += 55; playSound('coin'); updateHUD(); openCultureModal(); });
    document.getElementById('btn-cult-golden').addEventListener('click', () => { if (!spendGold(n, 14000)) return; state.provinces.forEach(p => { if (!p.isSea && p.owner === state.playerId) p.stability = Math.min(100, p.stability + 10); }); n.culturePts += 70; playSound('victory'); updateHUD(); openCultureModal(); });
  }

  function openNukeModal() {
    const n = state.nations[state.playerId], techLvl = getNationTechLevel(n), unlocked = techLvl >= 0.70;
    showModal(t('nukeTitle'), `
      <div class="bg-slate-900 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
        <div><div class="text-xs text-slate-400">${lang === 'ar' ? 'الرؤوس النووية:' : 'Warheads:'}</div><div class="text-2xl font-extrabold text-yellow-400">☢️ ${n.nukes}</div></div>
        <div class="text-end text-xs"><div class="text-slate-400">${lang === 'ar' ? 'التقنية المطلوبة:' : 'Required Tech:'}</div><div class="font-bold ${unlocked ? 'text-emerald-400' : 'text-rose-400'}">${techLvl.toFixed(2)} / 0.70</div></div>
      </div>
      <button id="btn-build-nuke" class="w-full py-2.5 rounded-xl font-bold text-xs ${unlocked ? 'bg-yellow-500 hover:bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}">☢️ ${lang === 'ar' ? 'تصنيع قنبلة نووية (💰 400,000)' : 'Build Nuclear Warhead (💰 400,000)'}</button>
    `);
    if (unlocked) document.getElementById('btn-build-nuke').addEventListener('click', () => { if (!spendGold(n, 400000)) return; n.nukes += 1; playSound('coin'); updateHUD(); openNukeModal(); });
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
    document.getElementById('btn-buy-wheat').addEventListener('click', () => { if (!spendGold(n, 4500)) return; n.wheat += 500; playSound('coin'); updateHUD(); openWheatModal(); });
    document.getElementById('btn-sell-wheat').addEventListener('click', () => { if (n.wheat >= 500) { n.wheat -= 500; n.gold += 3200; playSound('coin'); updateHUD(); openWheatModal(); } });
    document.querySelectorAll('.rat-btn').forEach(b => b.addEventListener('click', () => { n.rations = b.dataset.rat; updateHUD(); openWheatModal(); }));
  }

  function openSendTroopsModal(fromIdx, toIdx) {
    const fromP = state.provinces[fromIdx], toP = state.provinces[toIdx];
    const maxT = Math.max(10, fromP.isSea ? (fromP.fleets[state.playerId] || 10) : fromP.troops), defT = Math.max(10, Math.floor(maxT * 0.65));
    showModal(`${t('sendTroopsTitle')} ${getProvName(toP)}`, `
      <div class="space-y-3">
        <div class="flex justify-between text-xs text-slate-300"><span>${getProvName(fromP)} (${fromP.isSea ? '⛵' : '⚔️'} ${fmtNum(maxT)})</span><span>➔</span><span>${getProvName(toP)} (${toP.isSea ? '🌊' : '⚔️ ' + (isProvinceVisible(toP) ? fmtNum(toP.troops) : '?')})</span></div>
        <div class="flex justify-between items-center"><span class="text-xs text-slate-400">${t('recruitAmount')}</span><span id="send-troops-val" class="text-lg font-extrabold text-amber-400">${fmtNum(defT)}</span></div>
        <input id="send-troops-slider" type="range" min="10" max="${maxT}" value="${defT}" class="w-full" />
        <button id="btn-exec-send" class="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 rounded-xl">${t('confirmSend')}</button>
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
    const aiAskPrice = Math.round((p.econ * 4.2 + 2800 + (p.resource === 'oil' ? 2600 : 0)) * (rel >= 25 ? 0.82 : 1.12));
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
    const atWar = pN.wars.has(targetId), ws = pN.warScore[targetId] || 0;
    showModal(`${t('diplomacyTitle')} ${tN.flag} ${getNationName(targetId)}`, `
      <div class="text-xs text-slate-300 mb-2 flex justify-between bg-slate-900 p-2 rounded-lg">
        <span>${t('relation')} <b>${pN.relations[targetId] || 0}</b></span>
        ${atWar ? `<span class="text-amber-400 font-bold">War Score: ${ws}%</span>` : ''}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${atWar
          ? `<button id="dip-peace" class="bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs">🕊️ ${t('peaceTreaty')}</button>`
          : `<button id="dip-war" class="bg-rose-600 text-white font-bold py-2.5 rounded-xl text-xs">⚔️ ${t('declareWar')}</button>`}
        <button id="dip-improve" class="bg-sky-600 text-white font-bold py-2.5 rounded-xl text-xs">💌 ${t('improveRel')}</button>
        <button id="dip-ally" class="bg-indigo-600 text-white font-bold py-2.5 rounded-xl text-xs">🤝 ${t('alliance')}</button>
        <button id="dip-nap" class="bg-cyan-700 text-white font-bold py-2.5 rounded-xl text-xs">📜 ${t('napPact')}</button>
        <button id="dip-trade" class="bg-amber-600 text-white font-bold py-2.5 rounded-xl text-xs">🚢 ${t('tradeAg')}</button>
        <button id="dip-gift" class="bg-teal-600 text-white font-bold py-2.5 rounded-xl text-xs">🎁 ${t('giftGold')}</button>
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
    if (atWar) document.getElementById('dip-peace').addEventListener('click', () => {
      const borderTarget = state.provinces.find(p => !p.isSea && p.owner === targetId && p.neighbors.some(ni => !state.provinces[ni].isSea && state.provinces[ni].owner === state.playerId));
      if (ws >= 25 && borderTarget) {
        showModal(lang === 'ar' ? `🕊️ مفاوضات السلام — ${getNationName(targetId)}` : `🕊️ Peace Talks — ${getNationName(targetId)}`, `
          <div class="space-y-3 text-xs">
            <div class="bg-slate-900 p-2.5 rounded-xl border border-slate-800">${lang === 'ar' ? `نسبة انتصارك في الحرب: <b class="text-emerald-400">${ws}%</b>. الدولة مستعدة للتفاوض:` : `War Score: <b>${ws}%</b>`}</div>
            <button id="peace-white" class="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 rounded-xl">🕊️ ${lang === 'ar' ? 'سلام عادل (+1,500 💰 تعويضات)' : 'Peace + 1,500 Gold'}</button>
            <button id="peace-land" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl">🗺️ ${lang === 'ar' ? `مطالبة بضم محافظة ${getProvName(borderTarget)} في المعاهدة` : `Demand ${getProvName(borderTarget)}`}</button>
          </div>
        `);
        document.getElementById('peace-white').onclick = () => {
          pN.wars.delete(targetId); tN.wars.delete(state.playerId); pN.gold += 1500; pN.relations[targetId] = 0; tN.relations[state.playerId] = 0;
          playSound('capture'); closeModal(); updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(state.selectedProvIdx);
        };
        document.getElementById('peace-land').onclick = () => {
          borderTarget.owner = state.playerId; borderTarget.stability = 76;
          pN.wars.delete(targetId); tN.wars.delete(state.playerId); pN.relations[targetId] = -10; tN.relations[state.playerId] = -10;
          state.captureFlashes.push({ pIdx: borderTarget.idx, color: pN.color, life: 1.5 });
          state.dirtyMap = true; playSound('capture'); closeModal();
          if (state.provinces.filter(x => !x.isSea && x.owner === targetId).length === 0) handleNationAnnexed(targetId, state.playerId);
          updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(borderTarget.idx);
          toast(lang === 'ar' ? `🕊️ تم توقيع السلام وضم ${getProvName(borderTarget)} بالتوافق!` : `🕊️ Peace & Annexed ${getProvName(borderTarget)}!`, 'ok');
        };
      } else {
        pN.wars.delete(targetId); tN.wars.delete(state.playerId); pN.relations[targetId] = 0; tN.relations[state.playerId] = 0;
        closeModal(); updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(state.selectedProvIdx);
      }
    });
    else document.getElementById('dip-war').addEventListener('click', () => { if (pN.dp < 1) return toast(t('notEnoughDP'), 'err'); pN.dp -= 1; setWar(state.playerId, targetId); playSound('war'); closeModal(); updateHUD(); if (state.selectedProvIdx !== null) openProvincePanel(state.selectedProvIdx); });
    document.getElementById('dip-improve').addEventListener('click', () => { if (pN.dp < 1) return toast(t('notEnoughDP'), 'err'); if (!spendGold(pN, 2500)) return; pN.dp -= 1; pN.relations[targetId] = (pN.relations[targetId] || 0) + 25; playSound('coin'); updateHUD(); openDiplomacyModal(targetId); });
    document.getElementById('dip-ally').addEventListener('click', () => { if ((pN.relations[targetId] || 0) < 20) return toast(lang === 'ar' ? 'حسن العلاقات (+20)' : 'Improve relations first', 'err'); setAlliance(state.playerId, targetId); playSound('capture'); closeModal(); });
    document.getElementById('dip-nap').addEventListener('click', () => { pN.nap.add(targetId); tN.nap.add(state.playerId); playSound('coin'); toast(lang === 'ar' ? 'تم توقيع ميثاق عدم الاعتداء!' : 'Non-Aggression Pact signed!', 'ok'); closeModal(); });
    document.getElementById('dip-trade').addEventListener('click', () => { if (!spendGold(pN, 5000)) return; pN.trade.add(targetId); playSound('coin'); updateHUD(); toast(lang === 'ar' ? 'تمت اتفاقية التجارة!' : 'Trade Signed!', 'ok'); });
    document.getElementById('dip-gift').addEventListener('click', () => { if (!spendGold(pN, 5000)) return; tN.gold += 5000; pN.relations[targetId] = (pN.relations[targetId] || 0) + 35; playSound('coin'); updateHUD(); openDiplomacyModal(targetId); });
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
      const pSt = calcNationStats(state.playerId), tSt = calcNationStats(targetId);
      if (pSt.army > tSt.army * 2.2) {
        const borderP = state.provinces.find(p => !p.isSea && p.owner === targetId && p.neighbors.some(ni => !state.provinces[ni].isSea && state.provinces[ni].owner === state.playerId));
        if (borderP) {
          borderP.owner = state.playerId; state.dirtyMap = true; playSound('capture'); closeModal();
          if (state.provinces.filter(p => !p.isSea && p.owner === targetId).length === 0) handleNationAnnexed(targetId, state.playerId);
          return;
        }
      }
      setWar(state.playerId, targetId); playSound('war'); closeModal();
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
    if (!p || p.isSea || p.pop < 3000) return 0;
    const rate = 0.045 + (n ? n.tech.pop * 0.005 : 0) + (n && n.ideology === 'fascism' ? 0.025 : 0);
    return Math.max(100, Math.min(50000, Math.floor(p.pop * Math.min(0.14, rate))));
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
    recSlider.addEventListener('input', () => { document.getElementById('recruit-val-label').textContent = `${fmtNum(Number(recSlider.value))} (💰 ${fmtNum(Number(recSlider.value) * 4)})`; });
    document.getElementById('btn-confirm-recruit').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId], v = Number(recSlider.value);
      const maxRec = getRecruitableManpower(p, n);
      if (v > maxRec) return toast(lang === 'ar' ? `👥 الحد الأقصى للتجنيد من سكان المحافظة هو ${fmtNum(maxRec)}!` : `Max recruitable from population: ${fmtNum(maxRec)}`, 'err');
      if (!spendGold(n, v * 4)) return; p.pop = Math.max(50000, p.pop - v); p.econ = Math.max(200, Math.round(p.econ - v * 0.04)); p.troops += v;
      playSound('coin'); updateHUD(); openProvincePanel(p.idx);
      toast(lang === 'ar' ? `🪖 تم تجنيد ${fmtNum(v)} جندي من سكان ${getProvName(p)}` : `🪖 Recruited ${fmtNum(v)}`, 'ok');
    });
    document.getElementById('btn-prov-develop').addEventListener('click', () => {
      if (state.selectedProvIdx !== null) openProvinceDevelopModal(state.selectedProvIdx);
    });
    document.getElementById('btn-invest').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, 5000)) return; p.econ += 650; playSound('coin'); updateHUD(); openProvincePanel(p.idx);
    });
    document.getElementById('btn-up-infra').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, 4500)) return; p.infra = Math.min(5, p.infra + 1); state.dirtyMap = true;
      playSound('coin'); updateHUD(); openProvincePanel(p.idx);
      toast(`🛣️ ${lang === 'ar' ? 'تم تطوير البنية التحتية وتقليل خطر الثورة!' : 'Infrastructure upgraded!'}`, 'ok');
    });
    document.getElementById('btn-assimilate').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, 3000)) return; p.coreOwner = state.playerId; p.stability = Math.min(100, p.stability + 15); playSound('coin'); updateHUD(); openProvincePanel(p.idx);
    });
    document.getElementById('btn-festival').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!spendGold(n, 2500)) return; p.stability = Math.min(100, p.stability + 14); p.culture++; playSound('coin'); updateHUD(); openProvincePanel(p.idx);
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
      if (state.selectedProvIdx === null) return;
      const victim = state.provinces[state.selectedProvIdx].owner;
      setWar(state.playerId, victim); playSound('war');
      logEvent(`⚔️ ${getNationName(state.playerId)} declared war on ${getNationName(victim)}!`);
      openProvincePanel(state.selectedProvIdx);
    });
    document.getElementById('btn-plunder').addEventListener('click', () => {
      if (state.selectedProvIdx === null) return;
      const p = state.provinces[state.selectedProvIdx], n = state.nations[state.playerId];
      if (!p.neighbors.some(ni => state.provinces[ni].owner === state.playerId)) return toast(lang === 'ar' ? 'يجب أن تجاور المحافظة للنهب!' : 'Must border!', 'err');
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
    projection = d3.geoNaturalEarth1().scale(365).translate([WORLD_W / 2, WORLD_H / 2 + 20]);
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
  oilPrice: 48,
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
    cost: 8500,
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
    cost: 7500,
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
    cost: 12000,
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
    cost: 9000,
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
    cost: 4000
  },
  {
    id: 'agriSubsidy',
    icon: '🌾',
    ar: 'دعم المزارعين والقمح',
    en: 'Agricultural Subsidies',
    descAr: '+15% إنتاج قمح وتقليل خطر المجاعات.',
    descEn: '+15% wheat output and lower famine risk.',
    cost: 3500
  },
  {
    id: 'freeTrade',
    icon: '🚢',
    ar: 'اتفاقيات التجارة الحرة',
    en: 'Free Trade Pacts',
    descAr: 'زيادة أسعار بيع عقود الطاقة والنفط بنسبة 15%.',
    descEn: '+15% revenue from energy & oil export contracts.',
    cost: 5000
  },
  {
    id: 'warBonds',
    icon: '🎖️',
    ar: 'سندات المجهود الحربي',
    en: 'War Bonds',
    descAr: 'تمويل إضافي للجيش وتقليل تكلفة التجنيد 10%.',
    descEn: 'Extra army funding and 10% cheaper recruitment.',
    cost: 4500
  },
  {
    id: 'conscription',
    icon: '🪖',
    ar: 'التعبئة والتجنيد الإجباري',
    en: 'Mass Conscription',
    descAr: '+20% القوى البشرية المتاحة للتجنيد في المحافظات.',
    descEn: '+20% recruitable manpower across provinces.',
    cost: 6000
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
  strategicState.oilPrice = Math.round(Math.max(28, Math.min(95, strategicState.oilPrice + (Math.random() - 0.48) * 6)));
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
            🛢️ ${seTr('حفر بئر نفط في محافظة (6,500 💰)', 'Drill Oil Well (6,500 💰)')}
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
    if (!spendGold(state.nations[state.playerId], 6500)) return;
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
            : seTr('تفعيل التعبئة العامة (5,500 💰 + 30 🔥)', 'Launch General Mobilization (5,500 💰 + 30 🔥)')}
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
      if (doc.cost > 0 && !spendGold(state.nations[state.playerId], doc.cost)) return;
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
      if (!spendGold(state.nations[state.playerId], 5500)) return;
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
            📡 ${seTr('تجسس وكشف الموارد (2,500 💰)', 'Gather Intel (2,500 💰)')}
          </button>
          <button id="se-op-sabotage" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            💣 ${seTr('تخريب اقتصادي (4,500 💰)', 'Economic Sabotage (4,500 💰)')}
          </button>
          <button id="se-op-rebel" class="btn-action bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🔥 ${seTr('تحريض على التمرد (5,000 💰)', 'Incite Unrest (5,000 💰)')}
          </button>
          <button id="se-op-counter" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
            🛡️ ${seTr('مكافحة التجسس (3,000 💰)', 'Counter-Intel (3,000 💰)')}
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
    if (!spendGold(state.nations[state.playerId], 2500)) return;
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
    if (!spendGold(state.nations[state.playerId], 4500)) return;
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
    if (!spendGold(state.nations[state.playerId], 5000)) return;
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
    if (!spendGold(state.nations[state.playerId], 3000)) return;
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
          🏰 ${seTr('تحصين فوري (+1 حصن +350 حامية)', 'Instant Fortify (+1 Fort +350 Troops)')} (3,500 💰)
        </button>
        <button id="se-prov-draft" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          🪖 ${seTr('تجنيد طارئ (+600 جندي)', 'Emergency Draft (+600 Troops)')} (2,400 💰)
        </button>
        <button id="se-prov-refinery" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          🛢️ ${seTr(`بناء مصفاة نفط (Lv.${refLvl} ➔ ${refLvl + 1})`, `Build Oil Refinery (Lv.${refLvl} ➔ ${refLvl + 1})`)} (4,800 💰)
        </button>
        <button id="se-prov-depot" class="btn-action bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          📦 ${seTr('مستودع إمداد (-15 توتر +180 اقتصاد)', 'Supply Depot (-15 Unrest +180 Econ)')} (2,800 💰)
        </button>
        <button id="se-prov-pipeline" class="btn-action bg-orange-700 hover:bg-orange-600 text-white text-xs font-bold py-2.5 px-2 rounded-lg">
          🔗 ${seTr(`مد خط أنابيب (+25% مصافي +6 نفط/دور)`, `Build Oil Pipeline (+25% Ref +6 Oil/t)`)} (5,500 💰)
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
    if (!spendGold(state.nations[state.playerId], 3500)) return;
    if (!p.buildings) p.buildings = {};
    p.buildings.fort = (p.buildings.fort || 0) + 1;
    p.troops = (p.troops || 0) + 350;
    state.dirtyMap = true;
    playSound('build');
    updateHUD();
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-draft', () => {
    if (!spendGold(state.nations[state.playerId], 2400)) return;
    p.troops = (p.troops || 0) + 600;
    playSound('war');
    updateHUD();
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-refinery', () => {
    if (!spendGold(state.nations[state.playerId], 4800)) return;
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
    if (!spendGold(state.nations[state.playerId], 2800)) return;
    p.unrest = Math.max(0, (p.unrest || 0) - 15);
    p.econ = (p.econ || 0) + 180;
    state.dirtyMap = true;
    playSound('coin');
    updateHUD();
    openProvinceTacticalModal(pIdx);
  });

  wireProv('se-prov-pipeline', () => {
    if (!spendGold(state.nations[state.playerId], 5500)) return;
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
    pn.nap.add(tid);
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
          ⛵ ${seTr('تدشين أسطول بحري (+400 في أقرب بحر)', 'Commission Fleet (+400 at sea)')} (4,500 💰)
        </button>
        <button id="se-naval-raid" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          🏴‍☠️ ${seTr('دورية تجارية بحرية (+2,800 💰)', 'Maritime Trade Patrol (+2,800 💰)')}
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
    if (!spendGold(state.nations[state.playerId], 4500)) return;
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
    toast(seTr('حققت الدوريات البحرية عوائد تجارية +2,800 💰!', 'Naval patrol earned +2,800 💰!'), 'ok');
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
          ☢️ ${seTr('تطهير الإشعاع النووي في محافظاتك (4,000 💰)', 'Nuclear Decontamination Sweep (4,000 💰)')}
        </button>
        <button id="se-crisis-relief" class="btn-action bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          🚑 ${seTr('قافلة إغاثة وطوارئ (-20 توتر في كل محافظاتك)', 'National Relief Convoy (-20 Unrest)')} (3,200 💰)
        </button>
        <button id="se-crisis-airlift" class="btn-action bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold py-2.5 px-3 rounded-lg">
          🌾 ${seTr('جسر جوي للغذاء (+600 قمح طارئ)', 'Emergency Food Airlift (+600 Wheat)')} (2,600 💰)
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
    if (!spendGold(state.nations[state.playerId], 4000)) return;
    falloutProvs.forEach(p => { p.fallout = 0; });
    state.dirtyMap = true;
    playSound('build');
    toast(seTr(`تم تطهير ${falloutProvs.length} محافظة من الإشعاع!`, `Decontaminated ${falloutProvs.length} provinces!`), 'ok');
    updateHUD();
    openCrisisResponseModal();
  };

  const rBtn = document.getElementById('se-crisis-relief');
  if (rBtn) rBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], 3200)) return;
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
    if (!spendGold(state.nations[state.playerId], 2600)) return;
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
          ✈️ ${seTr('تجهيز سرب مقاتلات جديد (+1 سرب)', 'Build New Fighter Squadron (+1)')} (5,000 💰 + 40 🛢️)
        </button>
        <button id="se-air-recon" class="btn-action bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold py-2 px-2 rounded-lg">
          🛰️ ${seTr('طلعة استطلاع جوي (كشف الضباب مؤقتاً)', 'Aerial Recon Sortie (Lift Fog)')} (1,800 💰)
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
    if (!spendGold(state.nations[state.playerId], 5000)) return;
    pn.oil -= 40;
    strategicState.airSquadrons++;
    saveStrategicState();
    playSound('build');
    updateHUD();
    openAirForceCommandModal();
  };

  const rBtn = document.getElementById('se-air-recon');
  if (rBtn) rBtn.onclick = () => {
    if (!spendGold(state.nations[state.playerId], 1800)) return;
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
          📻 ${seTr('حملة إعلامية وطنية (-12 توتر + تعزيز الثقافة)', 'National Media Campaign (-12 Unrest)')} (2,800 💰)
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
    if (!spendGold(state.nations[state.playerId], 2800)) return;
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
    if (!spendGold(state.nations[state.playerId], 4000)) return;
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
    cost: 2800,
    titleAr: 'فيلق الطوارئ الطبي المتنقل',
    titleEn: 'Mobile Medical Emergency Corps',
    prosAr: 'يرفع الاستقرار +10 في كل المحافظات ويقلل التوتر -15',
    prosEn: '+10 Stability across all provinces & -15 Unrest',
    consAr: 'تكلفة مالية فورية 2,800 💰',
    consEn: 'Immediate treasury cost of 2,800 💰'
  },
  FOOD_BRIDGE: {
    id: 'FOOD_BRIDGE',
    icon: '🍞',
    cost: 3400,
    titleAr: 'جسر الإمداد الغذائي الوطني',
    titleEn: 'National Emergency Food Bridge',
    prosAr: 'يضيف +900 قمح فوري ويمنع المجاعة',
    prosEn: 'Adds +900 Wheat immediately & prevents famine',
    consAr: 'يستهلك 3,400 💰 من الخزينة',
    consEn: 'Consumes 3,400 💰 from treasury'
  },
  RADIATION_SHIELD: {
    id: 'RADIATION_SHIELD',
    icon: '☢️',
    cost: 4200,
    titleAr: 'درع التطهير النووي الشامل',
    titleEn: 'Comprehensive Nuclear Cleanup Shield',
    prosAr: 'يزيل الإشعاع النووي من كل محافظاتك فوراً',
    prosEn: 'Clears nuclear fallout from all owned provinces',
    consAr: 'تكلفة عالية 4,200 💰',
    consEn: 'High operational cost of 4,200 💰'
  },
  CIVIL_ORDER: {
    id: 'CIVIL_ORDER',
    icon: '🛡️',
    cost: 2200,
    titleAr: 'خطة ضبط الأمن والطوارئ',
    titleEn: 'Civil Order & Emergency Stabilization',
    prosAr: 'يقلل التوتر -25 في المحافظات المهددة بالثورة',
    prosEn: 'Reduces unrest by -25 in high-risk provinces',
    consAr: 'يخصم 2,200 💰 ويزيد العبء الإداري مؤقتاً',
    consEn: 'Costs 2,200 💰 with temporary administrative load'
  },
  ENERGY_RESERVE: {
    id: 'ENERGY_RESERVE',
    icon: '🛢️',
    cost: 3600,
    titleAr: 'ضخ احتياطي الوقود والنفط',
    titleEn: 'Strategic Fuel & Oil Reserve Release',
    prosAr: 'يضيف +180 نفط فوري لتشغيل المصانع والجيوش',
    prosEn: 'Adds +180 Oil immediately for industry & army',
    consAr: 'تكلفة شراء طارئة 3,600 💰',
    consEn: 'Emergency procurement cost of 3,600 💰'
  },
  INFRA_REPAIR: {
    id: 'INFRA_REPAIR',
    icon: '🔧',
    cost: 4500,
    titleAr: 'فرق إعادة الإعمار السريعة',
    titleEn: 'Rapid Infrastructure Repair Brigades',
    prosAr: 'يرفع اقتصاد أضعف 3 محافظات +450 لكل منها',
    prosEn: 'Boosts economy of weakest 3 provinces by +450 each',
    consAr: 'تكلفة هندسية 4,500 💰',
    consEn: 'Engineering deployment cost of 4,500 💰'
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