/**
 * Don'tGetFished — Core Game Engine (v2)
 * - Real-time 60s = 1 Month (24 months / 2 years total)
 * - Underwater fishing window: swaying line, swimming fish, [SPACE] fight, [ENTER] catch, line durability
 * - Minecraft-style 5-slot Fishing Rig Workbench (Rod Blank, Handle, Reel, Fishing Line, Hook)
 */

(() => {
  const SAVE_KEY = 'dontgetfished_v3_save';

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const fCanvas = document.getElementById('fishing-canvas');
  const fCtx = fCanvas.getContext('2d');
  fCtx.imageSmoothingEnabled = false;

  const pCanvas = document.getElementById('portrait-canvas');
  const pCtx = pCanvas.getContext('2d');
  pCtx.imageSmoothingEnabled = false;

  const $ = (id) => document.getElementById(id);

  // =========================================================
  // GAME STATE
  // =========================================================
  function getDiffConfig(diffId) {
    const id = diffId || (state && state.difficulty) || 'medium';
    return (GAME_DATA.difficulties && GAME_DATA.difficulties[id]) || GAME_DATA.difficulties.medium;
  }

  function getPrice(basePrice) {
    if (!basePrice || basePrice <= 0) return 0;
    return Math.max(1, Math.round(basePrice * getDiffConfig().priceMult));
  }

  function createFreshState(diffId = 'medium', endlessMode = false) {
    const diff = getDiffConfig(diffId);
    return {
      difficulty: diff.id,
      endlessMode: !!endlessMode,
      year: 1,
      month: 1,             // 1..12
      monthElapsed: 0,      // 0..monthDurationSec
      timePaused: false,
      bankLoan: 0,
      lastLoanAbsMonth: -99,
      fishHelpers: 0,
      eventTriggerAt: 8 + Math.random() * 14,
      eventTriggeredThisMonth: false,
      raidsDoneThisMonth: 0,
      maxRaidsThisMonth: 0,
      nextRaidAt: 999,
      raidNoKnock: false,
      giantHookTriggeredThisMonth: false,
      giantHookTriggerAt: 999,
      giantHookTimer: 0,
      activeCabinEvent: null,
      cabinDamage: {
        windowBroken: false,
        wallBroken: false
      },

      cash: diff.startingCash,
      warmth: 100,
      stamina: 100,
      strikes: 0,
      phase: 'title', // title | cabin | fishing | raid_hide | giant_hook | giant_crash | encounter | ending

      ownedGear: {
        rodBlanks: ['blank_t1'],
        reels: ['reel_t1'],
        lines: ['line_t1'],
        hooks: ['hook_t1']
      },
      equipped: {
        rodBlank: 'blank_t1',
        reel: 'reel_t1',
        line: 'line_t1',
        hook: 'hook_t1',
        bait: 'bait_worm'
      },
      lineDurability: {
        line_t1: 100
      },
      inventory: {
        bait_worm: 5,
        item_firewood: 1
      },
      upgrades: {},
      cooler: [],
      buffs: {},

      hiddenItems: {
        hole1: false,
        hole2: false,
        hole3: false,
        hole4: false,
        rodRack: false,
        bucket: false,
        baitBox: false
      },
      raidTimer: 0,

      fishing: {
        stage: 'wait', // wait | hooked
        biteTimer: 0,
        struggle: 100,
        tension: 0,
        targetFish: null,
        reeling: false,
        hasBait: false,
        hookX: 120,
        hookY: 74,
        lineSway: 0,
        swimmers: []
      },

      encounter: null,

      stats: {
        fishCaught: 0,
        impostorsFoiled: 0,
        wardensPassed: 0,
        fishSalesEarned: 0,
        hooksShot: 0
      },

      isClosedSeason() {
        if (this.upgrades && this.upgrades.upg_license && this.month === 3) return false;
        return GAME_DATA.config.closedMonths.includes(this.month);
      }
    };
  }

  let selectedDifficulty = 'medium';
  let selectedEndless = false;
  let state = createFreshState(selectedDifficulty, selectedEndless);
  let tick = 0;
  let lastTime = performance.now();
  let currentPanelTab = null;
  let selectedWbSlot = 'rodBlanks';

  // =========================================================
  // HELPERS
  // =========================================================
  function log(msg) {
    $('log-text').textContent = msg;
  }

  function getGearObj(slotKey, id) {
    return GAME_DATA.gear[slotKey].find((g) => g.id === id) || GAME_DATA.gear[slotKey][0];
  }

  function getItemObj(id) {
    return GAME_DATA.items.find((i) => i.id === id);
  }

  function getFishObj(id) {
    return GAME_DATA.fish.find((f) => f.id === id);
  }

  function getCurrentLineDurability() {
    const line = getGearObj('lines', state.equipped.line);
    if (state.lineDurability[line.id] === undefined) {
      state.lineDurability[line.id] = line.maxDurability;
    }
    return { cur: state.lineDurability[line.id], max: line.maxDurability, line };
  }

  function getRigStats() {
    const blank = getGearObj('rodBlanks', state.equipped.rodBlank);
    const reel = getGearObj('reels', state.equipped.reel);
    const line = getGearObj('lines', state.equipped.line);
    const hook = getGearObj('hooks', state.equipped.hook);
    const bait = getItemObj(state.equipped.bait);
    const hasBait = bait && (state.inventory[bait.id] || 0) > 0;
    const buffPull = state.buffs.iron_grip ? 1.25 : 1.0;

    return {
      qteRadius: blank.qteRadius || 13,
      pullMode: reel.pullMode || 1,
      drag: (reel.drag || 1.0) * buffPull,
      redZoneWidth: line.redZoneWidth || 32,
      loadCap: line.loadCap || 1.0,
      fishSpeedMult: hook.fishSpeedMult || 1.0,
      hookRate: (hook.hookRate || 1.0) * (hasBait ? bait.lurePower : 0.75),
      fishTier: hook.fishTier || 2,
      hasBait
    };
  }

  function getTotalBaitCount() {
    return GAME_DATA.items
      .filter((i) => i.category === 'bait')
      .reduce((sum, i) => sum + (state.inventory[i.id] || 0), 0);
  }

  function consumeAnyBait() {
    const eq = state.equipped.bait;
    if (eq && (state.inventory[eq] || 0) > 0) {
      state.inventory[eq]--;
      return true;
    }
    for (const item of GAME_DATA.items) {
      if (item.category === 'bait' && (state.inventory[item.id] || 0) > 0) {
        state.inventory[item.id]--;
        return true;
      }
    }
    return false;
  }

  function getAbsMonth() {
    return (state.year - 1) * GAME_DATA.config.monthsPerYear + state.month;
  }

  function isGiantThreatActive() {
    return getAbsMonth() >= getDiffConfig().giantStartAbsMonth;
  }

  function scheduleMonthEvents() {
    state.eventTriggeredThisMonth = false;
    state.eventTriggerAt = 8 + Math.random() * 14;
    state.raidsDoneThisMonth = 0;
    if (state.isClosedSeason()) {
      if (state.upgrades.upg_license_pro) {
        state.maxRaidsThisMonth = Math.random() < 0.6 ? 1 : 0;
        state.nextRaidAt = state.maxRaidsThisMonth > 0 ? (10 + Math.random() * 13) : 999;
      } else {
        state.maxRaidsThisMonth = Math.random() < 0.55 ? 2 : 1;
        state.nextRaidAt = state.maxRaidsThisMonth === 2 ? (5 + Math.random() * 6) : (8 + Math.random() * 13);
      }
    } else {
      state.maxRaidsThisMonth = 0;
      state.nextRaidAt = 999;
    }
    const diff = getDiffConfig();
    state.giantHookTriggeredThisMonth = false;
    state.giantHookTriggerAt = isGiantThreatActive()
      ? (diff.giantTriggerMin + Math.random() * (diff.giantTriggerMax - diff.giantTriggerMin))
      : 999;
  }

  function saveGame() {
    const data = {
      difficulty: state.difficulty,
      endlessMode: state.endlessMode,
      year: state.year,
      month: state.month,
      monthElapsed: state.monthElapsed,
      timePaused: state.timePaused,
      bankLoan: state.bankLoan,
      lastLoanAbsMonth: state.lastLoanAbsMonth,
      fishHelpers: state.fishHelpers,
      cash: state.cash,
      warmth: state.warmth,
      stamina: state.stamina,
      strikes: state.strikes,
      ownedGear: state.ownedGear,
      equipped: state.equipped,
      lineDurability: state.lineDurability,
      inventory: state.inventory,
      upgrades: state.upgrades,
      cabinDamage: state.cabinDamage,
      cooler: state.cooler,
      buffs: state.buffs,
      stats: state.stats
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (_) {}
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      state = createFreshState(saved.difficulty || 'medium', !!saved.endlessMode);
      Object.assign(state, saved);
      if (!state.difficulty || !GAME_DATA.difficulties[state.difficulty]) state.difficulty = 'medium';
      state.endlessMode = !!state.endlessMode;
      if (!state.stats) state.stats = { fishCaught: 0, impostorsFoiled: 0, wardensPassed: 0, fishSalesEarned: 0, hooksShot: 0 };
      if (state.stats.fishSalesEarned === undefined) state.stats.fishSalesEarned = 0;
      if (state.stats.hooksShot === undefined) state.stats.hooksShot = 0;
      if (state.lastLoanAbsMonth === undefined) state.lastLoanAbsMonth = -99;
      if (state.fishHelpers === undefined) state.fishHelpers = 0;
      if (!state.cabinDamage) state.cabinDamage = { windowBroken: false, wallBroken: false };
      state.activeCabinEvent = null;
      scheduleMonthEvents();
      state.phase = 'cabin';
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
  }

  // =========================================================
  // HUD REFRESH
  // =========================================================
  function updateHUD() {
    const mName = GAME_DATA.config.monthNames[state.month];
    $('hud-date').textContent = `Y${state.year} ${mName} (${state.month})`;
    const diff = getDiffConfig();
    const modeBadge = $('hud-mode');
    if (modeBadge) {
      modeBadge.textContent = state.endlessMode ? `${diff.label} ∞` : diff.label;
      modeBadge.className = `hud-badge mode-badge diff-${diff.id}`;
    }
    const remSec = Math.max(0, Math.ceil(GAME_DATA.config.monthDurationSec - state.monthElapsed));
    $('hud-clock-text').textContent = state.timePaused ? 'PAUSED' : `${remSec}s`;
    $('hud-clock-text').style.color = state.timePaused ? '#ffd166' : '';

    const closed = state.isClosedSeason();
    const badge = $('hud-season');
    badge.textContent = closed ? 'CLOSED SEASON' : 'FISHING SEASON';
    badge.className = 'hud-badge ' + (closed ? 'season-closed' : 'season-fish');

    const wInt = Math.max(0, Math.min(100, Math.round(state.warmth)));
    const sInt = Math.max(0, Math.min(100, Math.round(state.stamina)));
    $('bar-warmth').style.width = `${wInt}%`;
    $('val-warmth').textContent = `${wInt}%`;
    $('bar-stamina').style.width = `${sInt}%`;
    $('val-stamina').textContent = `${sInt}%`;

    $('hud-cash').textContent = state.bankLoan > 0 ? `$${state.cash} (-$${state.bankLoan})` : `$${state.cash}`;
    $('hud-strikes').textContent = `STRIKES: ${state.strikes}/${GAME_DATA.config.maxStrikes}`;

    const strip = $('buff-strip');
    strip.innerHTML = '';
    const activeBuffs = Object.keys(state.buffs).filter((k) => state.buffs[k]);
    if (activeBuffs.length > 0 && state.phase !== 'title') {
      strip.classList.remove('hidden');
      const labels = { sharp_eye: 'SHARP EYE', iron_grip: 'IRON GRIP', quick_hands: 'QUICK HANDS' };
      activeBuffs.forEach((b) => {
        const el = document.createElement('div');
        el.className = 'buff-pill';
        el.textContent = labels[b] || b;
        strip.appendChild(el);
      });
    } else {
      strip.classList.add('hidden');
    }

    const lock = state.phase !== 'cabin';
    ['btn-fish', 'btn-rig', 'btn-shop', 'btn-cooler'].forEach((id) => {
      $(id).disabled = lock;
    });
    const repBtn = $('btn-repair');
    const hasDmg = !!(state.cabinDamage && (state.cabinDamage.windowBroken || state.cabinDamage.wallBroken));
    repBtn.classList.toggle('hidden', !hasDmg);
    repBtn.disabled = lock;
  }

  function resetFishingIdleUI() {
    const prevSwimmers = (state.fishing && state.fishing.swimmers && state.fishing.swimmers.length)
      ? state.fishing.swimmers
      : spawnSwimmers();
    state.fishing = {
      stage: 'idle',
      capture: 0,
      tension: 0,
      peakTension: 0,
      tensionFloor: 0,
      penalties: 0,
      swimmers: prevSwimmers
    };
    $('fish-title').textContent = 'ICE HOLE (CLICK TO CAST)';
    $('fish-status').textContent = 'Click the Ice Hole to drop your hook!';
    $('fish-alert-bar').classList.add('hidden');
    $('btn-fish-cancel').disabled = true;
    syncFishingHeader();
    syncFishingBars();
  }

  function showCabinUI() {
    $('game-shell').classList.add('fishing-active');
    $('hud-bar').classList.remove('hidden');
    $('bottom-dock').classList.remove('hidden');
    $('title-screen').classList.add('hidden');
    $('summary-screen').classList.add('hidden');
    $('fishing-overlay').classList.remove('hidden');
    $('fish-alert-bar').classList.add('hidden');
    $('encounter-overlay').classList.add('hidden');
    $('raid-banner').classList.add('hidden');
    $('giant-hook-banner').classList.add('hidden');
    $('panel-modal').classList.add('hidden');
    $('bank-overlay').classList.add('hidden');
    resetFishingIdleUI();
    updateHUD();
  }

  // =========================================================
  // REAL-TIME CLOCK & MONTHLY ROLLOVER
  // =========================================================
  function updateRealTime(dt) {
    // Time flows in cabin and while fishing; pauses when wall clock is clicked or in raids/encounters
    if (state.timePaused) return;
    if (state.phase !== 'cabin' && state.phase !== 'fishing') return;

    state.monthElapsed += dt;

    // Smooth cold drain (per month: -18 without fireplace, -9 with fireplace; +8 per broken window/wall)
    const dmgExtra = (state.cabinDamage?.windowBroken ? 8 : 0) + (state.cabinDamage?.wallBroken ? 8 : 0);
    const coldPerSec = ((state.upgrades.upg_fireplace ? 9 : 18) + dmgExtra) / GAME_DATA.config.monthDurationSec;
    state.warmth = Math.max(0, state.warmth - coldPerSec * dt);
    if (state.warmth <= 0) {
      Audio8Bit.fail();
      triggerEnding('FROZEN SOLID', 'Your warmth dropped to 0%! Repair broken windows/walls, build a Brick Fireplace, burn firewood, or grill fish.');
      return;
    }

    // Stamina does NOT auto-recover — only eating fish restores stamina.

    const canTrigger = state.phase === 'cabin' || (state.phase === 'fishing' && !state.activeCabinEvent);
    const whileFishing = state.phase === 'fishing';

    // Giant Leviathan Hook OR Giant Fish Crash into cabin (timing depends on difficulty)!
    if (canTrigger && isGiantThreatActive() && !state.giantHookTriggeredThisMonth && state.monthElapsed >= state.giantHookTriggerAt) {
      const kind = Math.random() < 0.5 ? 'giant_hook' : 'giant_crash';
      startGiantThreat(kind, whileFishing);
      return;
    }

    // Closed Season: 1-2 Warden raids per month (reduced by Advanced License) — triggers even while fishing!
    if (canTrigger && state.isClosedSeason() && state.raidsDoneThisMonth < state.maxRaidsThisMonth && state.monthElapsed >= state.nextRaidAt) {
      state.raidsDoneThisMonth++;
      if (state.raidsDoneThisMonth < state.maxRaidsThisMonth) {
        state.nextRaidAt = Math.min(GAME_DATA.config.monthDurationSec - 4, state.monthElapsed + 8 + Math.random() * 5);
      } else {
        state.nextRaidAt = 999;
      }
      if (!whileFishing) {
        $('panel-modal').classList.add('hidden');
        $('bank-overlay').classList.add('hidden');
      }
      startWardenRaidHide(whileFishing);
      return;
    }

    // Fishing Season: Doorstep Buyer visit — triggers even while fishing!
    if (canTrigger && !state.isClosedSeason() && !state.eventTriggeredThisMonth && state.monthElapsed >= state.eventTriggerAt) {
      state.eventTriggeredThisMonth = true;
      if (whileFishing) {
        state.activeCabinEvent = 'buyer';
        Audio8Bit.knock();
        const bar = $('fish-alert-bar');
        bar.textContent = '! SOMEONE IS AT THE DOOR — PRESS [ESC] OR PULL UP TO ANSWER !';
        bar.classList.remove('hidden');
        log('KNOCK! KNOCK! A visitor is at your door — pull up your line [ESC] to answer!');
      } else {
        $('panel-modal').classList.add('hidden');
        $('bank-overlay').classList.add('hidden');
        startBuyerEncounter();
      }
      return;
    }

    // Month complete when clock completes 1 full circle
    if (state.monthElapsed >= GAME_DATA.config.monthDurationSec) {
      advanceMonthRealTime();
    }
  }

  function getHelperCatchPerMonth(month) {
    // Coldest (DEC, JAN, FEB): 1/mo | Mild (MAR, APR, OCT, NOV): 2/mo | Warmest (MAY-SEP): 3/mo
    if (month === 12 || month === 1 || month === 2) return 1;
    if (month === 3 || month === 4 || month === 10 || month === 11) return 2;
    return 3;
  }

  function advanceMonthRealTime() {
    state.monthElapsed = 0;

    // Check 2-Year Victory (skipped in Endless Mode)
    if (!state.endlessMode && state.year >= GAME_DATA.config.totalYears && state.month >= GAME_DATA.config.monthsPerYear) {
      Audio8Bit.catchWin();
      clearSave();
      const coolerValue = state.cooler.reduce((sum, fid) => sum + (getFishObj(fid)?.price || 0), 0);
      const finalCash = state.cash + coolerValue;
      const totalCash = state.cash + (state.stats.fishSalesEarned || 0);
      triggerEnding(
        'SURVIVED 2 YEARS!',
        `You survived all 24 months on the frozen lake!\nFinal Cash (Cash + Cooler Fish): $${finalCash} ($${state.cash} + $${coolerValue})\nTotal Cash (Cash + All Fish Sold): $${totalCash}\nFish Caught: ${state.stats.fishCaught} | Fish-Folk Foiled: ${state.stats.impostorsFoiled} | Helpers: ${state.fishHelpers} | Hooks Shot: ${state.stats.hooksShot || 0}`
      );
      return;
    }

    // Fish-Man Helper fishing on extra ice holes (#2, #3, #4) — scales with season temperature
    let extraMsg = '';
    if (state.endlessMode && state.year === GAME_DATA.config.totalYears && state.month === GAME_DATA.config.monthsPerYear) {
      extraMsg += ' 2 YEARS SURVIVED! Endless Mode continues!';
    }
    const extraHoles = (state.upgrades.upg_hole2 ? 1 : 0) + (state.upgrades.upg_hole3 ? 1 : 0) + (state.upgrades.upg_hole4 ? 1 : 0);
    const activeHelpers = Math.min(state.fishHelpers || 0, extraHoles);
    if (activeHelpers > 0) {
      const perHelper = getHelperCatchPerMonth(state.month);
      const totalCaught = activeHelpers * perHelper;
      const normalPool = GAME_DATA.fish.filter((f) => f.tier <= 2);
      for (let i = 0; i < totalCaught; i++) {
        const caught = normalPool[Math.floor(Math.random() * normalPool.length)];
        state.cooler.push(caught.id);
        state.stats.fishCaught++;
      }
      extraMsg += ` ${activeHelpers} Helper(s) caught ${totalCaught} fish (${perHelper}/mo season rate)!`;
    }

    // Monthly Bank Loan Interest (+$15 per month while unpaid)
    if (state.bankLoan > 0) {
      state.bankLoan += GAME_DATA.config.bankMonthlyInterest;
      extraMsg += ` Bank interest +$${GAME_DATA.config.bankMonthlyInterest} (Debt: $${state.bankLoan})!`;
    }

    state.month++;
    if (state.month > GAME_DATA.config.monthsPerYear) {
      state.month = 1;
      state.year++;
    }

    scheduleMonthEvents();
    state.buffs.iron_grip = false;
    state.buffs.quick_hands = false;
    resetHiddenItems();
    saveGame();

    const mName = GAME_DATA.config.monthNames[state.month];
    const seasonMsg = state.isClosedSeason() ? 'CLOSED SEASON (Wardens active!)' : 'FISHING SEASON (Watch for fake buyers!)';
    const leviMsg = isGiantThreatActive() ? ' WARNING: Giant Leviathan sighted outside!' : '';
    log(`New Month: Y${state.year} ${mName} (Month ${state.month}) — ${seasonMsg}${extraMsg}${leviMsg}`);
    Audio8Bit.click();
    updateHUD();
  }

  // =========================================================
  // UNDERWATER WINDOW FISHING MINIGAME
  // =========================================================
  function spawnSwimmers() {
    const normalFish = GAME_DATA.fish.filter((f) => f.tier < 99);
    return Array.from({ length: 6 }, (_, i) => {
      const sp = normalFish[Math.floor(Math.random() * normalFish.length)];
      const dir = Math.random() < 0.5 ? 1 : -1;
      return {
        x: Math.random() * 220 + 10,
        y: 30 + i * 14 + Math.random() * 5,
        dir,
        speed: (14 + Math.random() * 18) * dir,
        color: sp.color,
        size: sp.size
      };
    });
  }

  function startFishing() {
    if (state.phase !== 'cabin') return;

    const dur = getCurrentLineDurability();
    if (dur.cur <= 0) {
      Audio8Bit.fail();
      log('Your Fishing Line is broken (0 durability)! Repair it or equip another line in Workbench.');
      return;
    }

    if (state.stamina < 3) {
      Audio8Bit.fail();
      log('Out of Stamina! Eat a fish in your Cooler to recover stamina.');
      return;
    }

    state.hiddenItems.hole1 = false;
    state.hiddenItems.rodRack = false;

    const rig = getRigStats();
    if (rig.hasBait) state.inventory[state.equipped.bait]--;

    // Deduct -1% line durability for casting into the ice hole
    damageLinePct(1);

    // Choose potential fish matched to Hook fishTier
    const pool = GAME_DATA.fish.filter((f) => f.tier <= rig.fishTier);
    const targetFish = pool[Math.floor(Math.random() * pool.length)];

    // Bite wait time: default 4-9s (always <= 10s), shortened by Hook/Bait or future speed part
    const rawWait = (4.0 + Math.random() * 5.0) / (rig.hookRate || 1.0);
    const waitSec = Math.max(1.5, Math.min(10.0, rawWait));

    // QTE hits required: 2-4 zones depending on fish tier
    const minZones = Math.min(4, targetFish.tier + 1); // T1: 2-3, T2: 3-4, T3: 4
    const totalZones = Math.min(4, minZones + Math.floor(Math.random() * 2));
    const prevSwimmers = (state.fishing && state.fishing.swimmers && state.fishing.swimmers.length)
      ? state.fishing.swimmers
      : spawnSwimmers();

    state.phase = 'fishing';
    state.fishing = {
      stage: 'wait',
      biteTimer: waitSec,
      capture: 0,
      tension: 0,
      peakTension: 0,
      tensionFloor: 0,
      hits: 0,
      penalties: 0,
      totalZones,
      redZoneWidth: rig.redZoneWidth,
      zone: null,
      inZone: false,
      wasInZone: false,
      vx: 58,
      vy: 30,
      wanderTimer: 0.6,
      diveCooldown: 0.3,
      redZoneCooldown: 0,
      isPulling: false,
      flashTimer: 0,
      flashType: null,
      targetFish,
      hasBait: rig.hasBait,
      hookX: 120,
      hookY: 64,
      lineSway: 0,
      swimmers: prevSwimmers
    };

    Audio8Bit.splash();
    $('panel-modal').classList.add('hidden');
    $('bank-overlay').classList.add('hidden');
    $('game-shell').classList.add('fishing-active');
    $('fishing-overlay').classList.remove('hidden');
    $('fish-alert-bar').classList.add('hidden');
    $('btn-fish-cancel').disabled = false;
    $('fish-title').textContent = rig.hasBait
      ? `ICE HOLE (${getItemObj(state.equipped.bait).name})`
      : 'ICE HOLE (BARE HOOK)';
    syncFishingHeader();
    $('fish-status').textContent = 'Line cast (-1% line dur)... waiting for a bite...';
    syncFishingBars();
    updateHUD();
  }

  function damageLinePct(pct) {
    const dur = getCurrentLineDurability();
    const loss = Math.max(1, Math.round(dur.max * (pct / 100)));
    state.lineDurability[dur.line.id] = Math.max(0, dur.cur - loss);
    return { cur: state.lineDurability[dur.line.id], max: dur.max, line: dur.line, loss };
  }

  function syncFishingHeader() {
    const dur = getCurrentLineDurability();
    const pct = Math.round((dur.cur / dur.max) * 100);
    $('fish-line-dur').textContent = `LINE: ${pct}%`;
    $('fish-qte-fails').textContent = `PENALTY: ${state.fishing.penalties}/${GAME_DATA.config.maxPenalties}`;
  }

  function failFishing(reason) {
    const res = damageLinePct(6); // -6% line durability on fishing failure
    syncFishingHeader();
    endFishing(false, `${reason} (-6% line dur, now ${Math.round((res.cur / res.max) * 100)}%)`);
  }

  function recordPenalty(reason) {
    const f = state.fishing;
    f.penalties++;
    f.flashTimer = 0.28;
    f.flashType = 'miss';
    Audio8Bit.fail();
    damageLinePct(1); // -1% line durability per penalty
    syncFishingHeader();

    if (f.penalties >= GAME_DATA.config.maxPenalties) {
      failFishing(`${reason} — ${GAME_DATA.config.maxPenalties}/${GAME_DATA.config.maxPenalties} penalties! Fish escaped!`);
      return true;
    }

    $('fish-status').textContent = `${reason} (-1% line dur | PENALTY ${f.penalties}/${GAME_DATA.config.maxPenalties})`;
    return false;
  }

  function updateFishing(dt) {
    const f = state.fishing;

    // Move background fish
    f.swimmers.forEach((s) => {
      s.x += s.speed * dt;
      if (s.x < -18) s.x = 258;
      if (s.x > 258) s.x = -18;
    });

    if (f.stage === 'wait') {
      f.lineSway = Math.sin(tick * 0.055) * 14;
      f.hookX = 120 + f.lineSway;
      f.hookY = 64 + Math.cos(tick * 0.04) * 4;

      f.biteTimer -= dt;
      if (f.biteTimer <= 0) {
        f.stage = 'hooked';
        f.capture = 0;
        f.tension = 0;
        f.peakTension = 0;
        f.tensionFloor = 0;
        f.hits = 0;
        f.penalties = 0;
        f.diveCooldown = 0.3;
        f.redZoneCooldown = 0;
        f.isPulling = false;
        spawnQteZone();
        Audio8Bit.bite();
        syncFishingHeader();
        $('fish-status').textContent = `! BITE ! Hold [W]/[↑] to reel up • Tap [SPACE] in circle! (0/${f.totalZones})`;
      }
      return;
    }

    if (f.stage !== 'hooked' || !f.targetFish) return;

    // stage === 'hooked' — Separate Keys: [W]/[↑] Reel Up toward Center, [SPACE] QTE Hit
    if (f.flashTimer > 0) f.flashTimer -= dt;
    if (f.diveCooldown > 0) f.diveCooldown -= dt;
    if (f.redZoneCooldown > 0) f.redZoneCooldown -= dt;

    const rig = getRigStats();
    f.redZoneWidth = rig.redZoneWidth;
    const diff = f.targetFish.difficulty;
    // Hook upgrade directly slows fish movement speed (1.0 -> 0.85 -> 0.72 -> 0.58)
    const baseSpeed = (72 + diff * 18) * rig.fishSpeedMult;

    // Fish AI: prefers diving downward, then drifting left or right toward side red zones
    f.wanderTimer -= dt;
    if (f.wanderTimer <= 0) {
      f.wanderTimer = 0.65 + Math.random() * 0.65;
      const roll = Math.random();
      const sideDir = f.hookX < 120 ? -1 : 1;
      if (f.diveCooldown <= 0 && roll < 0.52) {
        f.vx = (Math.random() < 0.7 ? sideDir : -sideDir) * baseSpeed * (0.55 + Math.random() * 0.4);
        f.vy = baseSpeed * (0.45 + Math.random() * 0.45);
      } else if (roll < 0.80) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        f.vx = dir * baseSpeed * (0.7 + Math.random() * 0.3);
        f.vy = (f.diveCooldown <= 0 ? 0.25 : -0.15) * baseSpeed;
      } else if (f.zone) {
        const ang = Math.atan2(f.zone.y - f.hookY, f.zone.x - f.hookX) + (Math.random() - 0.5) * 0.5;
        f.vx = Math.cos(ang) * baseSpeed * 0.85;
        f.vy = Math.sin(ang) * baseSpeed * 0.85;
      }
    }

    // Gentle downward bias so fish naturally settles toward the bottom (bottom is SAFE)
    if (!f.isPulling && f.diveCooldown <= 0) {
      f.vy += (24 + diff * 8) * rig.fishSpeedMult * dt;
    }

    // Holding [W] / [↑] / [SHIFT] — Reel Upgrade Tiers:
    // Lv.1: Pulls upward toward top ice hole (120, 42)
    // Lv.2: Steers directly toward the active QTE circle
    // Lv.3: Smart QTE guidance + velocity damping + 25% lower tension
    // Lv.4: Precision QTE homing + smooth slowdown near circle + 45% lower tension
    if (f.isPulling) {
      if (state.stamina <= 0) {
        f.isPulling = false;
        $('fish-status').textContent = `OUT OF STAMINA! Eat fish in Cooler! (${f.hits}/${f.totalZones})`;
      } else {
        // Holding [W] drains 1 Stamina per second
        state.stamina = Math.max(0, state.stamina - 1.0 * dt);
        const mode = rig.pullMode;
        const targetX = (mode >= 2 && f.zone) ? f.zone.x : 120;
        const targetY = (mode >= 2 && f.zone) ? f.zone.y : 42;
        const px = targetX - f.hookX;
        const py = targetY - f.hookY;
        const pd = Math.hypot(px, py) || 1;
        const pullForce = 245 * rig.drag;

        if (mode >= 3) {
          // Dampen sideways thrashing for smoother, more controlled steering
          const damp = Math.pow(mode >= 4 ? 0.22 : 0.45, dt);
          f.vx *= damp;
          f.vy *= damp;
        }

        // Lv.4 slows down smoothly inside/near the QTE circle so player can easily tap [SPACE]
        const nearFactor = (mode >= 4 && f.zone && pd < f.zone.r * 1.1) ? 0.35 : 1.0;
        f.vx += (px / pd) * pullForce * nearFactor * dt;
        f.vy += (py / pd) * pullForce * nearFactor * dt;
        f.diveCooldown = 0.6;

        const tensionScale = mode >= 4 ? 0.55 : mode === 3 ? 0.75 : 1.0;
        const tGain = (24 * diff * tensionScale) / rig.loadCap;
        f.tension = Math.min(100, f.tension + tGain * dt);
        // Once pulled, tension establishes a non-zero floor (e.g. 25-30% peak -> 10-12% floor) and never returns to 0%
        f.peakTension = Math.max(f.peakTension || 0, f.tension);
        f.tensionFloor = Math.max(f.tensionFloor || 0, Math.min(75, Math.max(8, f.peakTension * 0.4)));
        const pullLabel = mode >= 2 ? 'GUIDING TO CIRCLE!' : 'REELING UP!';
        $('fish-status').textContent = `${pullLabel} Tap [SPACE] in circle! (${f.hits}/${f.totalZones})`;
        if (f.tension >= 100) {
          failFishing('LINE SNAPPED from pulling too hard!');
          return;
        }
      }
    }
    if (!f.isPulling) {
      // Cool tension when not pulling, but never drop below the established non-zero tensionFloor
      const floor = f.tensionFloor || 0;
      f.tension = Math.max(floor, f.tension - (42 * (1 + (rig.pullMode - 1) * 0.15)) * dt);
    }

    // Clamp max fish speed
    const maxSpd = baseSpeed * (f.isPulling ? 1.18 : 1.0);
    const spd = Math.hypot(f.vx, f.vy) || 1;
    if (spd > maxSpd) {
      f.vx = (f.vx / spd) * maxSpd;
      f.vy = (f.vy / spd) * maxSpd;
    }

    f.hookX += f.vx * dt;
    f.hookY += f.vy * dt;

    // Top ceiling under ice & SAFE sea floor at y = 112 (no bottom penalty!)
    if (f.hookY < 32) {
      f.hookY = 32;
      f.vy = Math.abs(f.vy) * 0.5;
    } else if (f.hookY > 112) {
      f.hookY = 112;
      f.vy = -Math.abs(f.vy) * 0.2;
    }

    // Dynamic Left & Right Red Danger Zones (shrunk by Fishing Line upgrade)
    const redW = f.redZoneWidth;
    if (f.hookX <= redW || f.hookX >= 240 - redW) {
      const hitLeft = f.hookX <= redW;
      if (f.redZoneCooldown <= 0) {
        f.redZoneCooldown = 1.0;
        f.hookX = hitLeft ? redW + 14 : 240 - redW - 14;
        f.vx = hitLeft ? Math.abs(f.vx) * 0.75 + 24 : -(Math.abs(f.vx) * 0.75 + 24);
        if (recordPenalty(hitLeft ? 'LEFT RED ZONE!' : 'RIGHT RED ZONE!')) return;
      } else {
        f.hookX = hitLeft ? redW + 2 : 240 - redW - 2;
        f.vx = hitLeft ? Math.abs(f.vx) : -Math.abs(f.vx);
      }
    }

    // Check QTE target circle overlap
    if (f.zone) {
      const d = Math.hypot(f.hookX - f.zone.x, f.hookY - f.zone.y);
      const nowIn = d <= f.zone.r + 2;
      if (f.wasInZone && !nowIn) {
        f.wasInZone = false;
        if (recordPenalty('MISSED WINDOW!')) return;
      } else if (nowIn) {
        f.wasInZone = true;
      }
      f.inZone = nowIn;
    }

    syncFishingBars();
  }

  function spawnQteZone() {
    const f = state.fishing;
    const rig = getRigStats();
    // Rod Blank upgrade directly enlarges the QTE target circle (13 -> 17 -> 21 -> 26px)
    const r = rig.qteRadius;
    // Spawn near the center so reeling fish up from bottom-left / bottom-right guides it into the circle
    let zx = 120, zy = 64;
    for (let tries = 0; tries < 14; tries++) {
      const cx = 84 + Math.random() * 72; // Centered horizontally (84..156)
      const cy = 48 + Math.random() * 34; // Mid-upper water (48..82)
      if (Math.hypot(cx - f.hookX, cy - f.hookY) >= 34) {
        zx = cx; zy = cy; break;
      }
    }
    f.zone = { x: zx, y: zy, r };
    f.inZone = false;
    f.wasInZone = false;
  }

  function syncTouchFishingButtons() {
    const reelBtn = $('btn-touch-reel');
    const qteBtn = $('btn-touch-qte');
    if (!reelBtn || !qteBtn) return;
    const hooked = state.phase === 'fishing' && state.fishing && state.fishing.stage === 'hooked';
    reelBtn.disabled = !hooked || state.stamina <= 0;
    qteBtn.disabled = !hooked;
    reelBtn.classList.toggle('is-holding', !!(hooked && state.fishing.isPulling));
    qteBtn.classList.toggle('ready-catch', !!(hooked && state.fishing.inZone));
  }

  function syncFishingBars() {
    const f = state.fishing;
    $('bar-capture').style.width = `${f.capture}%`;
    $('bar-tension').style.width = `${f.tension}%`;
    $('val-capture').textContent = `${Math.round(f.capture)}%`;
    $('val-tension').textContent = `${Math.round(f.tension)}%`;
    syncTouchFishingButtons();
  }

  // Pure QTE Tap ([SPACE]) — never confused with holding to reel!
  function onFishingQteTap() {
    if (state.phase !== 'fishing' || state.fishing.stage !== 'hooked') return;
    const f = state.fishing;

    if (f.inZone) {
      f.hits++;
      f.capture = Math.min(100, (f.hits / f.totalZones) * 100);
      // Capture does NOT lower tension; each capture hit drains 3 Stamina
      state.stamina = Math.max(0, state.stamina - 3);
      f.flashTimer = 0.22;
      f.flashType = 'hit';
      Audio8Bit.bite();
      syncFishingBars();
      updateHUD();

      if (f.hits >= f.totalZones) {
        endFishing(true, `NICE QTE! Caught a ${f.targetFish.name} (Worth $${f.targetFish.price})!`);
        return;
      }
      spawnQteZone();
      $('fish-status').textContent = `HIT! (${f.hits}/${f.totalZones}) -3 STAM • Hold [W]/[↑] to steer fish!`;
      return;
    }

    // Pressed [SPACE] outside the circle = QTE miss penalty
    recordPenalty('QTE MISS! Pressed outside circle');
  }

  // Separate Reel/Pull Key ([W] / [↑] / [SHIFT])
  function setFishingPull(active) {
    if (state.phase !== 'fishing' || state.fishing.stage !== 'hooked') return;
    if (active && state.stamina <= 0) {
      state.fishing.isPulling = false;
      return;
    }
    state.fishing.isPulling = active;
  }

  function endFishing(success, msg) {
    const caughtFish = state.fishing && state.fishing.targetFish;
    resetFishingIdleUI();

    if (success && caughtFish) {
      Audio8Bit.catchWin();
      state.cooler.push(caughtFish.id);
      state.stats.fishCaught++;
    } else {
      Audio8Bit.fail();
    }

    // If a cabin crisis or visitor arrived during fishing, immediately hand off to it!
    const pending = state.activeCabinEvent;
    state.activeCabinEvent = null;
    if (pending === 'raid_hide') {
      state.phase = 'raid_hide';
      $('raid-banner-sub').textContent = 'CLICK EXPOSED GEAR & ICE HOLES TO HIDE!';
      log('Exited fishing! Hide your exposed gear & ice holes NOW!');
      updateHUD();
      return;
    } else if (pending === 'giant_hook' || pending === 'giant_crash') {
      state.phase = pending;
      syncGiantThreatButton();
      log(pending === 'giant_hook' ? 'Exited fishing! Blast the Giant Hook [F]!' : 'Exited fishing! Blast the Giant Fish [F]!');
      updateHUD();
      return;
    } else if (pending === 'buyer') {
      startBuyerEncounter();
      return;
    }

    state.phase = 'cabin';
    log(msg);
    updateHUD();
    saveGame();
  }

  // =========================================================
  // GIANT LEVIATHAN HOOK & CRASH EVENTS (YEAR 2 JUL-DEC)
  // =========================================================
  function syncGiantThreatButton() {
    const btn = $('btn-shoot-hook');
    const shells = state.inventory.item_shotgun_shell || 0;
    const isCrash = state.phase === 'giant_crash' || state.activeCabinEvent === 'giant_crash';
    const shotgunCost = getPrice(350);
    const shellCost = getPrice(130);
    if (state.phase === 'fishing') {
      btn.disabled = true;
      btn.textContent = 'PULL UP [ESC] FIRST!';
    } else if (!state.upgrades.upg_shotgun) {
      btn.disabled = true;
      btn.textContent = `NEED SHOTGUN ($${shotgunCost})`;
    } else if (shells <= 0) {
      btn.disabled = true;
      btn.textContent = `NO SHELLS ($${shellCost})`;
    } else {
      btn.disabled = false;
      btn.textContent = isCrash ? `SHOOT FISH! [F] (${shells})` : `SHOOT HOOK! [F] (${shells})`;
    }
  }

  function startGiantThreat(kind, whileFishing = false) {
    const diff = getDiffConfig();
    state.giantHookTriggeredThisMonth = true;
    state.giantHookTimer = kind === 'giant_crash' ? diff.giantCrashSec : diff.giantHookSec;
    if (whileFishing) {
      state.activeCabinEvent = kind;
    } else {
      state.phase = kind;
      $('panel-modal').classList.add('hidden');
      $('bank-overlay').classList.add('hidden');
    }
    Audio8Bit.giantHook();

    // Both Giant Hook & Giant Fish Crash damage the cabin structure!
    const winCost = getPrice(GAME_DATA.config.windowRepairCost);
    const wallCost = getPrice(GAME_DATA.config.wallRepairCost);
    let dmgNote = '';
    if (kind === 'giant_crash') {
      if (!state.cabinDamage.windowBroken) {
        state.cabinDamage.windowBroken = true;
        dmgNote = ` Window smashed ($${winCost} to repair)!`;
      } else if (!state.cabinDamage.wallBroken) {
        state.cabinDamage.wallBroken = true;
        dmgNote = ` Cabin wall smashed ($${wallCost} to repair)!`;
      }
      $('hook-banner-title').textContent = '! GIANT FISH CRASHED INTO CABIN !';
      $('hook-banner-sub').textContent = whileFishing
        ? 'EXIT FISHING [ESC] THEN BLAST IT WITH YOUR SHOTGUN!'
        : 'Blast the Giant Fish with your Shotgun (1 shell) before it drags you out!';
    } else {
      if (!state.cabinDamage.wallBroken) {
        state.cabinDamage.wallBroken = true;
        dmgNote = ` Giant hook ripped the wall ($${wallCost} to repair)!`;
      } else if (!state.cabinDamage.windowBroken) {
        state.cabinDamage.windowBroken = true;
        dmgNote = ` Giant hook shattered the window ($${winCost} to repair)!`;
      }
      $('hook-banner-title').textContent = '! GIANT FISH HOOK IN CABIN !';
      $('hook-banner-sub').textContent = whileFishing
        ? 'EXIT FISHING [ESC] THEN BLAST THE HOOK WITH YOUR SHOTGUN!'
        : 'Shoot the giant hook (1 shell) before your cabin gets reeled under the ice!';
    }

    syncGiantThreatButton();
    $('hook-timer').textContent = `${state.giantHookTimer.toFixed(1)}s`;
    $('giant-hook-banner').classList.remove('hidden');

    if (whileFishing) {
      const bar = $('fish-alert-bar');
      bar.textContent = kind === 'giant_crash'
        ? '! GIANT FISH IN CABIN — PRESS [ESC] TO PULL UP & SHOOT !'
        : '! GIANT HOOK IN CABIN — PRESS [ESC] TO PULL UP & SHOOT !';
      bar.classList.remove('hidden');
    }

    log((kind === 'giant_crash' ? 'CRASH! A Giant Leviathan smashed into your cabin!' : 'GIANT HOOK IN THE CABIN!') + dmgNote);
    updateHUD();
  }

  function updateGiantHook(dt) {
    state.giantHookTimer -= dt;
    $('hook-timer').textContent = `${Math.max(0, state.giantHookTimer).toFixed(1)}s`;
    if (state.giantHookTimer <= 0) {
      const wasCrash = state.phase === 'giant_crash' || state.activeCabinEvent === 'giant_crash';
      $('giant-hook-banner').classList.add('hidden');
      $('fish-alert-bar').classList.add('hidden');
      state.activeCabinEvent = null;
      Audio8Bit.gurgle();
      const shotgunCost = getPrice(350);
      const shellCost = getPrice(130);
      triggerEnding(
        wasCrash ? 'CABIN BREACHED!' : 'CABIN GOT FISHED!',
        wasCrash
          ? `A colossal Leviathan burst straight into your cabin and dragged you under the ice! Buy the Cabin Shotgun ($${shotgunCost}) + Shotgun Shells ($${shellCost}) to blast it back.`
          : `A colossal Leviathan outside your window hooked your entire cabin and dragged it under the ice! Buy the Cabin Shotgun ($${shotgunCost}) + Shotgun Shells ($${shellCost}) to shoot the hook down.`
      );
    }
  }

  function shootGiantHook() {
    if (state.phase !== 'giant_hook' && state.phase !== 'giant_crash') return;
    const shotgunCost = getPrice(350);
    const shellCost = getPrice(130);
    if (!state.upgrades.upg_shotgun) {
      Audio8Bit.fail();
      log(`You have no Cabin Shotgun! Buy it in Cabin Upgrades ($${shotgunCost}).`);
      return;
    }
    const shells = state.inventory.item_shotgun_shell || 0;
    if (shells <= 0) {
      Audio8Bit.fail();
      log(`OUT OF AMMO! Buy Shotgun Shells ($${shellCost} each) in Shop -> Bait & Items!`);
      return;
    }
    state.inventory.item_shotgun_shell--;
    const wasCrash = state.phase === 'giant_crash';
    Audio8Bit.shotgun();
    $('giant-hook-banner').classList.add('hidden');
    state.phase = 'cabin';
    state.stats.hooksShot = (state.stats.hooksShot || 0) + 1;
    log(wasCrash
      ? `BOOM! Blasted the Giant Fish back out! (${state.inventory.item_shotgun_shell} shell(s) left — repair cabin damage in Shop!)`
      : `BOOM! Blasted the Giant Hook off the cabin! (${state.inventory.item_shotgun_shell} shell(s) left — repair cabin damage in Shop!)`);
    updateHUD();
    saveGame();
  }

  // =========================================================
  // SEASONAL EVENTS (WARDEN RAID vs. BUYER KNOCK)
  // =========================================================
  function startWardenRaidHide(whileFishing = false) {
    if (whileFishing) {
      state.activeCabinEvent = 'raid_hide';
    } else {
      state.phase = 'raid_hide';
    }
    let hideSec = GAME_DATA.config.raidHideSeconds; // 3.0s base
    if (state.upgrades.upg_stash) hideSec += (GAME_DATA.config.looseFloorboardBonus || 2.0); // 5.0s with Loose Floorboard
    if (state.buffs.quick_hands) hideSec += 2.5;
    state.raidTimer = hideSec;

    // ~35% chance of a silent NO-KNOCK surprise raid!
    state.raidNoKnock = Math.random() < 0.35;

    resetHiddenItems();
    $('raid-banner-sub').textContent = whileFishing
      ? 'PULL UP [ESC] FIRST, THEN CLICK GEAR TO HIDE!'
      : 'CLICK EXPOSED GEAR & ICE HOLES TO HIDE!';
    if (whileFishing) {
      const bar = $('fish-alert-bar');
      bar.textContent = state.raidNoKnock
        ? '! NO-KNOCK RAID — PRESS [ESC] TO PULL UP & HIDE GEAR !'
        : '! WARDEN RAID — PRESS [ESC] TO PULL UP & HIDE GEAR !';
      bar.classList.remove('hidden');
    }

    if (!state.raidNoKnock) {
      Audio8Bit.siren();
      $('raid-banner-text').textContent = 'WARDEN APPROACHING! HIDE GEAR NOW!';
      log('WARDEN APPROACHING! Click all flashing gear & ice holes to hide them!');
    } else {
      $('raid-banner-text').textContent = 'NO-KNOCK SURPRISE RAID! HIDE NOW!';
      log('NO-KNOCK SURPRISE INSPECTION! Hide your gear & ice holes immediately!');
    }
    $('raid-banner').classList.remove('hidden');
    updateHUD();
  }

  function getRequiredHideKeys() {
    const keys = ['hole1', 'rodRack', 'bucket', 'baitBox'];
    if (state.upgrades.upg_hole2) keys.push('hole2');
    if (state.upgrades.upg_hole3) keys.push('hole3');
    if (state.upgrades.upg_hole4) keys.push('hole4');
    return keys;
  }

  function countUnhiddenItems() {
    return getRequiredHideKeys().filter((k) => !state.hiddenItems[k]).length;
  }

  function updateRaidHide(dt) {
    state.raidTimer -= dt;
    $('raid-timer').textContent = `${Math.max(0, state.raidTimer).toFixed(1)}s`;
    const allHidden = state.phase === 'raid_hide' && countUnhiddenItems() === 0;
    if (state.raidTimer <= 0 || allHidden) {
      $('raid-banner').classList.add('hidden');
      resetFishingIdleUI();
      state.activeCabinEvent = null;
      startWardenInspection();
    }
  }

  function startWardenInspection() {
    const fishChance = state.year === 1 ? 0.45 : 0.55;
    const isFish = Math.random() < fishChance;
    const pool = isFish ? GAME_DATA.wardens.fishmen : GAME_DATA.wardens.humans;
    const data = pool[Math.floor(Math.random() * pool.length)];

    state.phase = 'encounter';
    state.encounter = { kind: 'warden', isFish, data };

    if (!state.raidNoKnock) Audio8Bit.knock();
    renderEncounterModal();
    updateHUD();
  }

  function startBuyerEncounter() {
    const fishChance = state.year === 1 ? 0.45 : 0.55;
    const isFish = Math.random() < fishChance;
    const pool = isFish ? GAME_DATA.buyers.impostors : GAME_DATA.buyers.humans;
    const data = pool[Math.floor(Math.random() * pool.length)];

    state.phase = 'encounter';
    state.encounter = { kind: 'buyer', isFish, data };

    Audio8Bit.knock();
    renderEncounterModal();
    updateHUD();
  }

  function renderEncounterModal() {
    const enc = state.encounter;
    $('encounter-overlay').classList.remove('hidden');

    if (enc.kind === 'warden') {
      const leftOut = countUnhiddenItems();
      $('enc-header').textContent = state.raidNoKnock ? 'NO-KNOCK INSPECTION!' : 'CLOSED SEASON INSPECTION';
      $('enc-tag').textContent = leftOut === 0 ? 'CABIN CLEAN' : `${leftOut} ITEM(S) EXPOSED`;
      $('enc-tag').className = 'hud-badge ' + (leftOut === 0 ? 'season-fish' : 'season-closed');
      $('enc-clue-row').textContent = `BADGE: ${enc.data.badge}`;
    } else {
      $('enc-header').textContent = 'DOORSTEP FISH BUYER';
      $('enc-tag').textContent = 'HUMAN OR FISH?';
      $('enc-tag').className = 'hud-badge';
      $('enc-clue-row').textContent = `PAYMENT OFFERED: ${enc.data.payment}`;
    }

    $('enc-name').textContent = enc.data.name;
    $('enc-speech').textContent = enc.data.speech;

    const hintEl = $('enc-hint');
    if (state.buffs.sharp_eye) {
      hintEl.classList.remove('hidden');
      hintEl.textContent = enc.isFish
        ? 'SHARP EYE: Something smells fishy... check their eyes, neck, or words!'
        : 'SHARP EYE: Warm breath, normal eyes. Looks genuinely human.';
      state.buffs.sharp_eye = false;
    } else {
      hintEl.classList.add('hidden');
    }

    const scanBtn = $('btn-peephole-scan');
    const scanOut = $('enc-extra-scan');
    scanOut.classList.add('hidden');
    if (state.upgrades.upg_lens) {
      scanBtn.classList.remove('hidden');
      scanBtn.disabled = false;
    } else {
      scanBtn.classList.add('hidden');
    }

    const actionsEl = $('enc-actions');
    actionsEl.innerHTML = '';
    const chumCount = state.inventory.item_chum_bomb || 0;

    if (enc.kind === 'warden') {
      actionsEl.appendChild(makeBtn('LET INSPECT', 'primary', () => resolveWarden('inspect')));
      const baitCount = getTotalBaitCount();
      actionsEl.appendChild(makeBtn(
        baitCount > 0 ? `OPEN BAIT BOX (${baitCount})` : 'OPEN BAIT BOX (SCRAPS)',
        'warn',
        () => resolveWarden('bait_box')
      ));
      if (chumCount > 0) {
        actionsEl.appendChild(makeBtn(`THROW CHUM CAN (${chumCount})`, 'danger', () => resolveWarden('chum')));
      }
    } else {
      actionsEl.appendChild(makeBtn('ACCEPT TRADE', 'primary', () => resolveBuyer('accept')));
      actionsEl.appendChild(makeBtn('SLAM DOOR', 'danger', () => resolveBuyer('refuse')));
      if (chumCount > 0) {
        actionsEl.appendChild(makeBtn(`THROW CHUM CAN (${chumCount})`, 'warn', () => resolveBuyer('chum')));
      }
    }
  }

  function makeBtn(label, variant, onClick) {
    const b = document.createElement('button');
    b.className = `px-btn ${variant || ''}`.trim();
    b.textContent = label;
    b.addEventListener('click', () => {
      Audio8Bit.click();
      onClick();
    });
    return b;
  }

  // Stink Chum Can on a Fish-Man: 100% turns into sellable Captive Fish-Man ($140) + 45% recruits +1 Helper!
  function applyChumToFishMan(name) {
    Audio8Bit.catchWin();
    state.stats.impostorsFoiled++;
    state.cooler.push('fish_man_catch');
    state.stats.fishCaught++;
    let helperMsg = '';
    if (Math.random() < GAME_DATA.config.helperRecruitChance) {
      state.fishHelpers = (state.fishHelpers || 0) + 1;
      helperMsg = ` BONUS: Recruited a Fish-Man Helper (Total: ${state.fishHelpers}) to fish your extra ice holes!`;
    }
    state.phase = 'cabin';
    resetHiddenItems();
    log(`CHUM HIT! ${name} turned into a Captive Fish-Man ($140) in your Cooler!${helperMsg}`);
    updateHUD();
    saveGame();
  }

  function resolveWarden(action) {
    const enc = state.encounter;
    $('encounter-overlay').classList.add('hidden');
    state.encounter = null;

    if (action === 'chum') {
      state.inventory.item_chum_bomb--;
      if (enc.isFish) {
        applyChumToFishMan(enc.data.name);
        return;
      } else {
        Audio8Bit.fail();
        triggerEnding(
          'BUSTED BY THE WARDENS',
          'You threw illegal Stink Chum right at a real Game Warden during Closed Season! You were arrested on the spot.'
        );
        return;
      }
    }

    if (action === 'bait_box') {
      consumeAnyBait();
      if (enc.isFish) {
        Audio8Bit.gurgle();
        state.stats.impostorsFoiled++;
        state.phase = 'cabin';
        log('It WAS a Fish-Man! It lunged at the bait, devoured it, and fled into the snow!');
        resetHiddenItems();
        updateHUD();
        saveGame();
        return;
      } else {
        Audio8Bit.fail();
        triggerEnding(
          'BUSTED BY THE WARDENS',
          'You opened illegal fishing bait right in front of a real Game Warden during Closed Season! You were arrested on the spot.'
        );
        return;
      }
    }

    if (enc.isFish) {
      Audio8Bit.gurgle();
      triggerEnding(
        'YOU GOT FISHED',
        `${enc.data.name} tore off the fake uniform and dragged you straight down your own ice hole!`
      );
      return;
    }

    const exposed = countUnhiddenItems();
    resetHiddenItems();
    state.phase = 'cabin';

    if (exposed === 0) {
      Audio8Bit.coins();
      state.stats.wardensPassed++;
      log(`${enc.data.name} found nothing illegal and left. Phew!`);
    } else {
      Audio8Bit.fail();
      state.strikes++;
      const fine = 40;
      if (state.strikes >= GAME_DATA.config.maxStrikes || state.cash < fine) {
        triggerEnding(
          'BUSTED BY THE WARDENS',
          `${enc.data.name} caught ${exposed} exposed item(s). With ${state.strikes} strike(s) and $${state.cash} left, you were arrested.`
        );
        return;
      }
      state.cash -= fine;
      log(`CAUGHT! ${exposed} item(s) exposed! Paid $${fine} fine (${state.strikes}/${GAME_DATA.config.maxStrikes} strikes).`);
    }

    updateHUD();
    saveGame();
  }

  function resolveBuyer(action) {
    const enc = state.encounter;
    $('encounter-overlay').classList.add('hidden');
    state.encounter = null;

    if (action === 'chum') {
      state.inventory.item_chum_bomb--;
      if (enc.isFish) {
        applyChumToFishMan(enc.data.name);
        return;
      } else {
        Audio8Bit.fail();
        state.phase = 'cabin';
        log(`Oops! ${enc.data.name} was a real human! They gagged at the Stink Chum and ran off.`);
        updateHUD();
        saveGame();
        return;
      }
    }

    if (action === 'accept') {
      if (enc.isFish) {
        Audio8Bit.gurgle();
        triggerEnding(
          'YOU GOT FISHED',
          `You opened the door for ${enc.data.name}. Wet fins burst out of the coat and pulled you under the ice!`
        );
        return;
      }
      Audio8Bit.coins();
      state.phase = 'cabin';
      if (state.cooler.length > 0) {
        let bestIdx = 0;
        let bestPrice = 0;
        state.cooler.forEach((fid, idx) => {
          const p = getFishObj(fid).price;
          if (p > bestPrice) { bestPrice = p; bestIdx = idx; }
        });
        const soldId = state.cooler.splice(bestIdx, 1)[0];
        const fish = getFishObj(soldId);
        const payout = fish.price + 12;
        state.cash += payout;
        state.stats.fishSalesEarned = (state.stats.fishSalesEarned || 0) + payout;
        log(`Sold ${fish.name} to ${enc.data.name} for $${payout} (+$12 buyer bonus)!`);
      } else {
        state.cash += 15;
        log(`${enc.data.name} left a $15 deposit for your next fresh catch!`);
      }
    } else {
      state.phase = 'cabin';
      Audio8Bit.click(); // Normal neutral sound when refusing any visitor at the door
      if (enc.isFish) {
        state.stats.impostorsFoiled++;
        log(`Good eye! ${enc.data.name} was turned away from your door.`);
      } else {
        log(`${enc.data.name} seemed confused and walked away. Missed a safe sale.`);
      }
    }

    updateHUD();
    saveGame();
  }

  function resetHiddenItems() {
    Object.keys(state.hiddenItems).forEach((k) => { state.hiddenItems[k] = false; });
  }

  function triggerEnding(title, desc) {
    state.phase = 'ending';
    state.activeCabinEvent = null;
    clearSave();
    $('game-shell').classList.remove('fishing-active');
    $('raid-banner').classList.add('hidden');
    $('giant-hook-banner').classList.add('hidden');
    $('fishing-overlay').classList.add('hidden');
    $('fish-alert-bar').classList.add('hidden');
    $('encounter-overlay').classList.add('hidden');
    $('panel-modal').classList.add('hidden');
    $('bank-overlay').classList.add('hidden');

    const diff = getDiffConfig();
    const mName = GAME_DATA.config.monthNames[state.month] || '';
    const modeLine = `Mode: ${diff.label}${state.endlessMode ? ' (ENDLESS ∞)' : ' (2-YEAR)'} | Reached: Y${state.year} ${mName} (${getAbsMonth()} mo)`;
    const fullDesc = `${desc}\n${modeLine}`;
    $('sum-title').textContent = title;
    $('sum-body').innerHTML = fullDesc.split('\n').map((l) => `<div>${l}</div>`).join('');
    const act = $('sum-actions');
    act.innerHTML = '';
    act.appendChild(makeBtn('PLAY AGAIN', 'primary', startNewRun));
    act.appendChild(makeBtn('TITLE / MODE', '', () => {
      Audio8Bit.click();
      state.phase = 'title';
      $('summary-screen').classList.add('hidden');
      $('hud-bar').classList.add('hidden');
      $('bottom-dock').classList.add('hidden');
      $('title-screen').classList.remove('hidden');
      $('btn-continue').classList.add('hidden');
      updateTitleSetupUI();
    }));
    $('summary-screen').classList.remove('hidden');
    updateHUD();
  }

  // =========================================================
  // MINECRAFT-STYLE 5-SLOT WORKBENCH, SHOP & COOLER
  // =========================================================
  function openPanel(mode) {
    if (state.phase !== 'cabin') return;
    Audio8Bit.click();
    currentPanelTab = mode;
    $('panel-modal').classList.remove('hidden');
    renderPanel();
  }

  function renderWorkbench(bodyEl) {
    const rig = getRigStats();
    const dur = getCurrentLineDurability();
    const slotDefs = [
      { key: 'rodBlanks', eqKey: 'rodBlank', label: 'ROD BLANK' },
      { key: 'reels', eqKey: 'reel', label: 'REEL' },
      { key: 'lines', eqKey: 'line', label: 'FISHING LINE' },
      { key: 'hooks', eqKey: 'hook', label: 'HOOK' }
    ];

    const wrap = document.createElement('div');
    wrap.className = 'wb-layout';

    // Left: 8-bit Pixel Fishing Rod Diagram with 4 Arrows + 4 Clickable Part Pills
    const diagWrap = document.createElement('div');
    diagWrap.className = 'wb-diagram-wrap';

    const rodCanvas = document.createElement('canvas');
    rodCanvas.id = 'wb-rod-canvas';
    rodCanvas.width = 220;
    rodCanvas.height = 150;
    const tiers = {
      rodBlanks: getGearObj('rodBlanks', state.equipped.rodBlank).tier,
      reels: getGearObj('reels', state.equipped.reel).tier,
      lines: getGearObj('lines', state.equipped.line).tier,
      hooks: getGearObj('hooks', state.equipped.hook).tier
    };
    Sprites8Bit.drawRodDiagram(rodCanvas, tiers, selectedWbSlot);
    diagWrap.appendChild(rodCanvas);

    const pills = document.createElement('div');
    pills.className = 'wb-part-pills';
    slotDefs.forEach((s) => {
      const eq = getGearObj(s.key, state.equipped[s.eqKey]);
      const p = document.createElement('div');
      p.className = 'wb-pill' + (selectedWbSlot === s.key ? ' selected' : '');
      const extra = s.key === 'lines' ? ` (${Math.round((dur.cur / dur.max) * 100)}%)` : '';
      p.innerHTML = `<div class="wb-pill-label">${s.label} &bull; LV.${eq.tier}</div><div class="wb-pill-val">${eq.name}${extra}</div>`;
      p.addEventListener('click', () => {
        Audio8Bit.click();
        selectedWbSlot = s.key;
        renderPanel();
      });
      pills.appendChild(p);
    });
    diagWrap.appendChild(pills);

    // Right: Combined 4-Part Stats + Repair + Selected Part Details + Active Bait
    const side = document.createElement('div');
    side.className = 'wb-side';

    const pullDesc = ['', 'Upward Pull', 'QTE Guide', 'Smart Control', 'Precision Lock'][rig.pullMode] || 'Upward Pull';
    const statsBox = document.createElement('div');
    statsBox.className = 'wb-stats-box';
    statsBox.innerHTML = `
      <div class="wb-stats-title">4-PART ROD STATS</div>
      <div>QTE Circle Radius: <b>${rig.qteRadius}px</b></div>
      <div>[W] Pull Control: <b>${pullDesc} (LV.${rig.pullMode})</b></div>
      <div>Side Red Zones: <b>${rig.redZoneWidth}px</b> | Line Dur: <b>${Math.round((dur.cur / dur.max) * 100)}%</b></div>
      <div>Fish Speed: <b>${Math.round(rig.fishSpeedMult * 100)}%</b> | Max Fish: <b>T${rig.fishTier}</b></div>`;
    side.appendChild(statsBox);

    if (dur.cur < dur.max) {
      const kits = state.inventory.item_line_kit || 0;
      const repBtn = makeBtn(
        kits > 0 ? `REPAIR LINE (${kits} KIT)` : 'BUY LINE REPAIR KIT IN SHOP',
        'warn small',
        () => {
          if (kits <= 0) return;
          state.inventory.item_line_kit--;
          state.lineDurability[dur.line.id] = dur.max;
          Audio8Bit.cook();
          log(`Repaired ${dur.line.name} to 100%!`);
          renderPanel();
          saveGame();
        }
      );
      if (kits <= 0) repBtn.disabled = true;
      side.appendChild(repBtn);
    }

    // Selected part detail + quick upgrade link (auto-equipped on upgrade)
    const selDef = slotDefs.find((s) => s.key === selectedWbSlot) || slotDefs[0];
    const eqObj = getGearObj(selDef.key, state.equipped[selDef.eqKey]);
    const invWrap = document.createElement('div');
    invWrap.className = 'wb-inventory-grid';

    const invHeading = document.createElement('div');
    invHeading.className = 'wb-stats-title';
    invHeading.textContent = `SELECTED: ${selDef.label}`;
    invWrap.appendChild(invHeading);

    const curRow = document.createElement('div');
    curRow.className = 'item-row';
    const curLeft = document.createElement('div');
    curLeft.className = 'item-left';
    curLeft.appendChild(makeShopIcon(eqObj.icon, eqObj.tier));
    const curInfo = document.createElement('div');
    curInfo.className = 'item-info';
    curInfo.innerHTML = `<div class="item-name">${eqObj.name} <span class="tier-tag tier-${eqObj.tier}">LV.${eqObj.tier}</span></div><div class="item-meta">${eqObj.desc}</div>`;
    curLeft.appendChild(curInfo);
    curRow.appendChild(curLeft);
    invWrap.appendChild(curRow);

    // Active Bait selector
    const baitHeading = document.createElement('div');
    baitHeading.className = 'wb-stats-title';
    baitHeading.style.marginTop = '6px';
    baitHeading.textContent = 'ACTIVE BAIT';
    invWrap.appendChild(baitHeading);

    GAME_DATA.items.filter((i) => i.category === 'bait').forEach((b) => {
      const qty = state.inventory[b.id] || 0;
      const isEq = state.equipped.bait === b.id;
      const row = document.createElement('div');
      row.className = 'item-row';

      const left = document.createElement('div');
      left.className = 'item-left';
      left.appendChild(makeShopIcon(b.icon, b.tier));
      const info = document.createElement('div');
      info.className = 'item-info';
      info.innerHTML = `<div class="item-name">${b.name} (x${qty})</div>`;
      left.appendChild(info);

      const act = document.createElement('div');
      act.className = 'item-actions';
      const btn = makeBtn(isEq ? 'ACTIVE' : 'USE', isEq ? 'primary small' : 'small', () => {
        state.equipped.bait = b.id;
        renderPanel();
        saveGame();
      });
      if (isEq) btn.disabled = true;
      act.appendChild(btn);

      row.appendChild(left);
      row.appendChild(act);
      invWrap.appendChild(row);
    });

    side.appendChild(invWrap);
    wrap.appendChild(diagWrap);
    wrap.appendChild(side);
    bodyEl.appendChild(wrap);
  }

  function makeShopIcon(iconKey, tier, color) {
    const c = document.createElement('canvas');
    c.width = 24;
    c.height = 24;
    c.className = 'item-icon-canvas';
    Sprites8Bit.drawItemIcon(c, iconKey, tier || 1, color || null);
    return c;
  }

  function renderPanel() {
    const titleEl = $('panel-title');
    const tabsEl = $('panel-tabs');
    const bodyEl = $('panel-content');
    tabsEl.innerHTML = '';
    bodyEl.innerHTML = '';

    if (currentPanelTab === 'rig') {
      titleEl.textContent = 'ROD WORKBENCH (AUTO-EQUIPPED)';
      renderWorkbench(bodyEl);
      return;
    }

    if (currentPanelTab === 'shop_gear' || currentPanelTab === 'shop_items' || currentPanelTab === 'shop_cabin') {
      titleEl.textContent = `CABIN CATALOG ($${state.cash})`;
      tabsEl.appendChild(makeBtn('UPGRADE ROD (LV.1-4)', currentPanelTab === 'shop_gear' ? 'primary small' : 'small', () => { currentPanelTab = 'shop_gear'; renderPanel(); }));
      tabsEl.appendChild(makeBtn('BAIT & ITEMS', currentPanelTab === 'shop_items' ? 'primary small' : 'small', () => { currentPanelTab = 'shop_items'; renderPanel(); }));
      tabsEl.appendChild(makeBtn('CABIN UPGRADES', currentPanelTab === 'shop_cabin' ? 'primary small' : 'small', () => { currentPanelTab = 'shop_cabin'; renderPanel(); }));

      if (currentPanelTab === 'shop_gear') {
        // Strict sequential upgrades: LV.1 -> LV.2 -> LV.3 -> LV.4 (cannot skip tiers!)
        const slotMeta = [
          { slot: 'rodBlanks', eqKey: 'rodBlank', label: 'ROD BLANK (QTE SIZE)' },
          { slot: 'reels', eqKey: 'reel', label: 'REEL (PULL CONTROL)' },
          { slot: 'lines', eqKey: 'line', label: 'FISHING LINE (RED ZONE)' },
          { slot: 'hooks', eqKey: 'hook', label: 'HOOK (FISH SPEED)' }
        ];

        slotMeta.forEach(({ slot, eqKey, label }) => {
          const list = GAME_DATA.gear[slot];
          const curObj = getGearObj(slot, state.equipped[eqKey]);
          const nextObj = list.find((g) => g.tier === curObj.tier + 1);

          const row = document.createElement('div');
          row.className = 'item-row';

          const left = document.createElement('div');
          left.className = 'item-left';
          const showObj = nextObj || curObj;
          left.appendChild(makeShopIcon(showObj.icon, showObj.tier));

          const info = document.createElement('div');
          info.className = 'item-info';
          if (nextObj) {
            info.innerHTML = `
              <div class="item-name">[${label}] ${curObj.name} &rarr; ${nextObj.name} <span class="tier-tag tier-${nextObj.tier}">LV.${nextObj.tier}</span></div>
              <div class="item-meta">Current: LV.${curObj.tier} &bull; Next: ${nextObj.desc}</div>`;
          } else {
            info.innerHTML = `
              <div class="item-name">[${label}] ${curObj.name} <span class="tier-tag tier-4">MAX LV.4</span></div>
              <div class="item-meta">Fully upgraded! ${curObj.desc}</div>`;
          }
          left.appendChild(info);

          const act = document.createElement('div');
          act.className = 'item-actions';
          if (nextObj) {
            const cost = getPrice(nextObj.price);
            const btn = makeBtn(`UPGRADE $${cost}`, 'primary', () => {
              if (state.cash < cost) return Audio8Bit.fail();
              state.cash -= cost;
              if (!state.ownedGear[slot].includes(nextObj.id)) state.ownedGear[slot].push(nextObj.id);
              state.equipped[eqKey] = nextObj.id; // Auto-equip on upgrade
              if (slot === 'lines') state.lineDurability[nextObj.id] = nextObj.maxDurability;
              Audio8Bit.coins();
              log(`Upgraded ${label} to ${nextObj.name} (LV.${nextObj.tier})!`);
              updateHUD();
              renderPanel();
              saveGame();
            });
            if (state.cash < cost) btn.disabled = true;
            act.appendChild(btn);
          } else {
            const btn = makeBtn('MAXED', '', () => {});
            btn.disabled = true;
            act.appendChild(btn);
          }

          row.appendChild(left);
          row.appendChild(act);
          bodyEl.appendChild(row);
        });
      } else if (currentPanelTab === 'shop_items') {
        GAME_DATA.items.forEach((it) => {
          const qty = state.inventory[it.id] || 0;
          const row = document.createElement('div');
          row.className = 'item-row';

          const left = document.createElement('div');
          left.className = 'item-left';
          left.appendChild(makeShopIcon(it.icon, it.tier));
          const info = document.createElement('div');
          info.className = 'item-info';
          info.innerHTML = `<div class="item-name">${it.name} (Owned: ${qty})</div><div class="item-meta">${it.desc} (+${it.qtyPerBuy} per buy)</div>`;
          left.appendChild(info);

          const act = document.createElement('div');
          act.className = 'item-actions';
          const cost = getPrice(it.price);
          const btn = makeBtn(`BUY $${cost}`, 'primary', () => {
            if (state.cash < cost) return Audio8Bit.fail();
            state.cash -= cost;
            state.inventory[it.id] = (state.inventory[it.id] || 0) + it.qtyPerBuy;
            Audio8Bit.coins();
            updateHUD();
            renderPanel();
            saveGame();
          });
          if (state.cash < cost) btn.disabled = true;
          act.appendChild(btn);

          row.appendChild(left);
          row.appendChild(act);
          bodyEl.appendChild(row);
        });
      } else {
        // Urgent Cabin Damage Repair Rows (scaled by difficulty)
        const dmgList = [
          { key: 'windowBroken', name: 'Repair Smashed Window', cost: getPrice(GAME_DATA.config.windowRepairCost), desc: 'Fixes shattered glass & stops icy cold draft (+8 cold drain/mo).' },
          { key: 'wallBroken', name: 'Repair Smashed Wall', cost: getPrice(GAME_DATA.config.wallRepairCost), desc: 'Rebuilds smashed cabin planks & stops icy cold draft (+8 cold drain/mo).' }
        ];
        dmgList.forEach((d) => {
          if (!state.cabinDamage || !state.cabinDamage[d.key]) return;
          const row = document.createElement('div');
          row.className = 'item-row';
          row.style.borderColor = '#ff6b6b';
          const left = document.createElement('div');
          left.className = 'item-left';
          left.appendChild(makeShopIcon('wood', 3));
          const info = document.createElement('div');
          info.className = 'item-info';
          info.innerHTML = `<div class="item-name" style="color:#ff9999">! ${d.name}</div><div class="item-meta">${d.desc}</div>`;
          left.appendChild(info);
          const act = document.createElement('div');
          act.className = 'item-actions';
          const btn = makeBtn(`REPAIR $${d.cost}`, 'danger', () => {
            if (state.cash < d.cost) return Audio8Bit.fail();
            state.cash -= d.cost;
            state.cabinDamage[d.key] = false;
            Audio8Bit.cook();
            log(`Repaired cabin (${d.name}) for $${d.cost}!`);
            updateHUD();
            renderPanel();
            saveGame();
          });
          if (state.cash < d.cost) btn.disabled = true;
          act.appendChild(btn);
          row.appendChild(left);
          row.appendChild(act);
          bodyEl.appendChild(row);
        });

        GAME_DATA.upgrades.forEach((u) => {
          const owned = !!state.upgrades[u.id];
          const locked = !!(u.requires && !state.upgrades[u.requires]);
          const row = document.createElement('div');
          row.className = 'item-row';

          const left = document.createElement('div');
          left.className = 'item-left';
          left.appendChild(makeShopIcon(u.icon, u.tier));
          const info = document.createElement('div');
          info.className = 'item-info';
          info.innerHTML = `<div class="item-name">${u.name}</div><div class="item-meta">${u.desc}</div>`;
          left.appendChild(info);

          const act = document.createElement('div');
          act.className = 'item-actions';
          const cost = getPrice(u.price);
          const label = owned ? 'INSTALLED' : locked ? 'LOCKED' : `BUILD $${cost}`;
          const btn = makeBtn(label, (owned || locked) ? '' : 'primary', () => {
            if (locked || state.cash < cost) return Audio8Bit.fail();
            state.cash -= cost;
            state.upgrades[u.id] = true;
            if (u.id === 'upg_shotgun') {
              state.inventory.item_shotgun_shell = (state.inventory.item_shotgun_shell || 0) + 1;
            }
            Audio8Bit.coins();
            log(u.id === 'upg_shotgun'
              ? `Installed Cabin Shotgun (+1 free shell loaded)! Buy extra shells ($${getPrice(130)}) in Bait & Items.`
              : `Installed ${u.name} in your cabin!`);
            updateHUD();
            renderPanel();
            saveGame();
          });
          if (owned || locked || state.cash < cost) btn.disabled = true;
          act.appendChild(btn);

          row.appendChild(left);
          row.appendChild(act);
          bodyEl.appendChild(row);
        });
      }
    } else if (currentPanelTab === 'cooler') {
      titleEl.textContent = `COOLER & SUPPLIES (${state.cooler.length} FISH)`;

      const woodQty = state.inventory.item_firewood || 0;
      if (woodQty > 0) {
        const wRow = document.createElement('div');
        wRow.className = 'item-row';
        wRow.innerHTML = `
          <div class="item-info">
            <div class="item-name">Dry Firewood (x${woodQty})</div>
            <div class="item-meta">Burn to restore +35% Warmth.</div>
          </div>
          <div class="item-actions"></div>`;
        wRow.querySelector('.item-actions').appendChild(
          makeBtn('BURN (+35% TEMP)', 'warn', () => {
            state.inventory.item_firewood--;
            state.warmth = Math.min(100, state.warmth + 35);
            Audio8Bit.cook();
            updateHUD();
            renderPanel();
            saveGame();
          })
        );
        bodyEl.appendChild(wRow);
      }

      if (state.cooler.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'item-row';
        empty.textContent = 'Your fish cooler is empty. Drop a line in the ice hole!';
        bodyEl.appendChild(empty);
      } else {
        state.cooler.forEach((fid, idx) => {
          const f = getFishObj(fid);
          const row = document.createElement('div');
          row.className = 'item-row';
          row.innerHTML = `
            <div class="item-info">
              <div class="item-name">${f.name} ($${f.price})</div>
              <div class="item-meta">Grill Buff: ${f.buffText}</div>
            </div>
            <div class="item-actions"></div>`;
          const act = row.querySelector('.item-actions');

          act.appendChild(makeBtn(`SELL $${f.price}`, 'primary small', () => {
            state.cooler.splice(idx, 1);
            state.cash += f.price;
            state.stats.fishSalesEarned = (state.stats.fishSalesEarned || 0) + f.price;
            Audio8Bit.coins();
            log(`Sold ${f.name} for $${f.price}.`);
            updateHUD();
            renderPanel();
            saveGame();
          }));

          const hasFireplace = !!state.upgrades.upg_fireplace;
          const eatBtn = makeBtn(
            hasFireplace ? `GRILL & EAT (+${f.stamina} STAM)` : 'EAT RAW (+12 STAM)',
            'warn small',
            () => {
              state.cooler.splice(idx, 1);
              if (hasFireplace) {
                state.warmth = Math.min(100, state.warmth + f.warmth);
                state.stamina = Math.min(100, state.stamina + f.stamina);
                if (f.buffId) state.buffs[f.buffId] = true;
                Audio8Bit.cook();
                log(`Grilled & ate ${f.name}! (+${f.stamina} STAM, +${f.warmth} TEMP, ${f.buffText})`);
              } else {
                state.stamina = Math.min(100, state.stamina + 12);
                Audio8Bit.click();
                log(`Ate raw ${f.name} (+12 STAM). Build Brick Fireplace to grill for full stamina & warmth!`);
              }
              updateHUD();
              renderPanel();
              saveGame();
            }
          );
          act.appendChild(eatBtn);

          bodyEl.appendChild(row);
        });
      }
    }
  }

  // =========================================================
  // INPUT HANDLERS
  // =========================================================
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';

    const hit = (box, pad = 0) => cx >= box.x - pad && cx <= box.x + box.w + pad && cy >= box.y - pad && cy <= box.y + box.h + pad;
    const H = Sprites8Bit.HOTSPOTS;

    if (state.phase === 'giant_hook' || state.phase === 'giant_crash') {
      if (hit(H.giantHook, isTouch ? 12 : 0)) shootGiantHook();
      return;
    }

    if (state.phase === 'raid_hide') {
      const raidPad = isTouch ? 10 : 0;
      getRequiredHideKeys().forEach((k) => {
        if (!state.hiddenItems[k] && hit(H[k], raidPad)) {
          state.hiddenItems[k] = true;
          Audio8Bit.hide();
          const rem = countUnhiddenItems();
          log(rem > 0 ? `Hidden! ${rem} item(s) left to hide!` : 'All gear hidden! Ready for inspection!');
        }
      });
      return;
    }

    if (state.phase !== 'cabin') return;
    const p = isTouch ? 5 : 0;

    if (hit(H.clock, p)) {
      state.timePaused = !state.timePaused;
      Audio8Bit.click();
      updateHUD();
      log(state.timePaused ? 'Time PAUSED. Tap the wall clock again to resume.' : 'Time RESUMED!');
      saveGame();
    } else if (hit(H.bankFlyer, p)) {
      openBankParchment();
    } else if ((hit(H.window, p) && state.cabinDamage?.windowBroken) || (hit(H.brokenWall, p) && state.cabinDamage?.wallBroken)) {
      openPanel('shop_cabin');
    } else if (hit(H.hole1, p)) startFishing();
    else if (hit(H.fireplace, p) && state.upgrades.upg_fireplace) openPanel('cooler');
    else if (hit(H.rodRack, p)) openPanel('rig');
    else if (hit(H.baitBox, p)) openPanel('shop_items');
    else if (hit(H.bucket, p)) openPanel('cooler');
  });

  // =========================================================
  // ICE LAKE BANK PARCHMENT LOAN MODAL ($150, +$15/MONTH)
  // =========================================================
  function openBankParchment() {
    if (state.phase !== 'cabin') return;
    Audio8Bit.click();
    $('panel-modal').classList.add('hidden');
    $('bank-overlay').classList.remove('hidden');
    renderBankParchment();
  }

  function renderBankParchment() {
    const statusEl = $('bank-status');
    const actEl = $('bank-actions');
    actEl.innerHTML = '';

    const cd = GAME_DATA.config.bankLoanCooldownMonths || 8;
    const monthsSince = getAbsMonth() - (state.lastLoanAbsMonth ?? -99);
    const cdLeft = Math.max(0, cd - monthsSince);

    if (state.bankLoan <= 0) {
      statusEl.textContent = cdLeft > 0
        ? `CURRENT DEBT: $0 (NEXT LOAN IN ${cdLeft} MO)`
        : 'CURRENT DEBT: $0 (CLEAR)';
      const borrowBtn = document.createElement('button');
      borrowBtn.className = 'parchment-btn';
      borrowBtn.textContent = cdLeft > 0
        ? `COOLDOWN (${cdLeft} MO LEFT)`
        : `BORROW $${GAME_DATA.config.bankLoanAmount}`;
      borrowBtn.disabled = cdLeft > 0;
      borrowBtn.addEventListener('click', () => {
        if (cdLeft > 0) return Audio8Bit.fail();
        state.cash += GAME_DATA.config.bankLoanAmount;
        state.bankLoan = GAME_DATA.config.bankLoanAmount;
        state.lastLoanAbsMonth = getAbsMonth();
        Audio8Bit.coins();
        log(`Borrowed $${GAME_DATA.config.bankLoanAmount} from Ice Lake Bank! (+$${GAME_DATA.config.bankMonthlyInterest}/mo if unpaid, 8-month cooldown)`);
        updateHUD();
        renderBankParchment();
        saveGame();
      });
      actEl.appendChild(borrowBtn);
    } else {
      statusEl.textContent = `CURRENT DEBT: $${state.bankLoan} (+$${GAME_DATA.config.bankMonthlyInterest}/MO)`;

      const payPartAmt = Math.min(50, state.bankLoan);
      if (state.bankLoan > 50) {
        const partBtn = document.createElement('button');
        partBtn.className = 'parchment-btn';
        partBtn.textContent = `REPAY $${payPartAmt}`;
        partBtn.disabled = state.cash < payPartAmt;
        partBtn.addEventListener('click', () => {
          if (state.cash < payPartAmt) return Audio8Bit.fail();
          state.cash -= payPartAmt;
          state.bankLoan = Math.max(0, state.bankLoan - payPartAmt);
          Audio8Bit.coins();
          log(`Repaid $${payPartAmt} to Ice Lake Bank. Remaining debt: $${state.bankLoan}.`);
          updateHUD();
          renderBankParchment();
          saveGame();
        });
        actEl.appendChild(partBtn);
      }

      const fullBtn = document.createElement('button');
      fullBtn.className = 'parchment-btn';
      fullBtn.textContent = `REPAY ALL ($${state.bankLoan})`;
      fullBtn.disabled = state.cash < state.bankLoan;
      fullBtn.addEventListener('click', () => {
        if (state.cash < state.bankLoan) return Audio8Bit.fail();
        const paid = state.bankLoan;
        state.cash -= paid;
        state.bankLoan = 0;
        Audio8Bit.coins();
        log(`Paid off your full $${paid} Ice Lake Bank loan!`);
        updateHUD();
        renderBankParchment();
        saveGame();
      });
      actEl.appendChild(fullBtn);
    }
  }

  $('btn-bank-close').addEventListener('click', () => {
    Audio8Bit.click();
    $('bank-overlay').classList.add('hidden');
  });

  function updateTitleSetupUI() {
    const diff = getDiffConfig(selectedDifficulty);
    document.querySelectorAll('.diff-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.diff === selectedDifficulty);
    });
    const endlessBtn = $('btn-endless-toggle');
    if (endlessBtn) {
      endlessBtn.textContent = selectedEndless ? 'ENDLESS: ON (∞)' : 'ENDLESS: OFF';
      endlessBtn.classList.toggle('active', selectedEndless);
    }
    const descEl = $('diff-desc');
    if (descEl) {
      descEl.textContent = diff.desc + (selectedEndless ? ' • Endless Mode active (no 2-year limit).' : '');
    }
  }

  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      Audio8Bit.click();
      selectedDifficulty = btn.dataset.diff || 'medium';
      updateTitleSetupUI();
    });
  });

  const endlessToggle = $('btn-endless-toggle');
  if (endlessToggle) {
    endlessToggle.addEventListener('click', () => {
      Audio8Bit.click();
      selectedEndless = !selectedEndless;
      updateTitleSetupUI();
    });
  }
  updateTitleSetupUI();

  function startNewRun() {
    Audio8Bit.click();
    state = createFreshState(selectedDifficulty, selectedEndless);
    scheduleMonthEvents();
    state.phase = 'cabin';
    saveGame();
    showCabinUI();
    const diff = getDiffConfig();
    log(`Year 1 JAN [${diff.label}${state.endlessMode ? ' ENDLESS ∞' : ''}] — Started with $${state.cash}! Click the Ice Hole to fish.`);
  }

  $('btn-start').addEventListener('click', startNewRun);
  $('btn-continue').addEventListener('click', () => {
    Audio8Bit.click();
    if (loadGame()) {
      selectedDifficulty = state.difficulty;
      selectedEndless = state.endlessMode;
      showCabinUI();
      log(`Resumed Year ${state.year} Month ${state.month} [${getDiffConfig().label}${state.endlessMode ? ' ∞' : ''}].`);
    }
  });

  $('btn-sound').addEventListener('click', () => {
    const on = Audio8Bit.toggle();
    $('btn-sound').textContent = on ? 'SFX: ON' : 'SFX: OFF';
  });

  $('btn-fish').addEventListener('click', startFishing);
  $('btn-rig').addEventListener('click', () => openPanel('rig'));
  $('btn-shop').addEventListener('click', () => openPanel('shop_gear'));
  $('btn-cooler').addEventListener('click', () => openPanel('cooler'));
  $('btn-repair').addEventListener('click', () => openPanel('shop_cabin'));
  $('btn-panel-close').addEventListener('click', () => {
    Audio8Bit.click();
    $('panel-modal').classList.add('hidden');
  });

  $('btn-fish-cancel').addEventListener('click', () => {
    if (state.phase === 'fishing') endFishing(false, 'Pulled your line up early.');
  });

  // Tap or click directly on the always-visible Ice Hole window to drop the fishing hook
  fCanvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (state.phase === 'cabin') startFishing();
  });

  // Multi-touch mobile/tablet fishing controls: hold left button to reel, tap right button for QTE
  const touchReelBtn = $('btn-touch-reel');
  const touchQteBtn = $('btn-touch-qte');
  if (touchReelBtn) {
    const stopTouchReel = (e) => {
      setFishingPull(false);
      syncTouchFishingButtons();
      if (e && touchReelBtn.hasPointerCapture && touchReelBtn.hasPointerCapture(e.pointerId)) {
        try { touchReelBtn.releasePointerCapture(e.pointerId); } catch (_) {}
      }
    };
    touchReelBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (touchReelBtn.setPointerCapture) {
        try { touchReelBtn.setPointerCapture(e.pointerId); } catch (_) {}
      }
      setFishingPull(true);
      syncTouchFishingButtons();
    });
    touchReelBtn.addEventListener('pointerup', stopTouchReel);
    touchReelBtn.addEventListener('pointercancel', stopTouchReel);
    touchReelBtn.addEventListener('lostpointercapture', stopTouchReel);
  }
  if (touchQteBtn) {
    touchQteBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onFishingQteTap();
      syncTouchFishingButtons();
    });
  }

  $('btn-peephole-scan').addEventListener('click', () => {
    if (!state.encounter) return;
    Audio8Bit.click();
    const out = $('enc-extra-scan');
    out.classList.remove('hidden');
    out.textContent = `BODY TEMP: ${state.encounter.data.temp}`;
    $('btn-peephole-scan').disabled = true;
  });

  $('btn-shoot-hook').addEventListener('click', shootGiantHook);

  const isPullKey = (code) => code === 'KeyW' || code === 'ArrowUp' || code === 'ShiftLeft' || code === 'ShiftRight';

  window.addEventListener('keydown', (e) => {
    if ((state.phase === 'giant_hook' || state.phase === 'giant_crash') && e.code === 'KeyF') {
      e.preventDefault();
      shootGiantHook();
    } else if (state.phase === 'fishing') {
      if (e.code === 'Escape') {
        e.preventDefault();
        endFishing(false, 'Pulled your line up to check the cabin!');
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) onFishingQteTap();
      } else if (isPullKey(e.code)) {
        e.preventDefault();
        setFishingPull(true);
      }
    } else if (e.code === 'Escape') {
      $('panel-modal').classList.add('hidden');
      $('bank-overlay').classList.add('hidden');
    }
  });

  window.addEventListener('keyup', (e) => {
    if (state.phase === 'fishing' && isPullKey(e.code)) {
      setFishingPull(false);
    }
  });

  // =========================================================
  // MAIN 8-BIT LOOP
  // =========================================================
  function loop(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;
    tick++;

    updateRealTime(dt);

    if (state.phase === 'fishing') {
      updateFishing(dt);
      // Real-time cabin crises continue ticking while fishing so player must pull up [ESC] in time!
      if (state.activeCabinEvent === 'raid_hide') updateRaidHide(dt);
      else if (state.activeCabinEvent === 'giant_hook' || state.activeCabinEvent === 'giant_crash') updateGiantHook(dt);
    } else {
      if (state.phase === 'raid_hide') updateRaidHide(dt);
      else if (state.phase === 'giant_hook' || state.phase === 'giant_crash') updateGiantHook(dt);
      // Keep underwater fish swimming smoothly in the always-visible idle ice hole
      if (state.phase !== 'title' && state.phase !== 'ending' && state.fishing && state.fishing.swimmers) {
        state.fishing.swimmers.forEach((s) => {
          s.x += s.speed * dt;
          if (s.x < -18) s.x = 258;
          if (s.x > 258) s.x = -18;
        });
      }
    }

    if (state.phase !== 'title' && state.phase !== 'ending') {
      Sprites8Bit.drawFishingWindow(fCtx, state, tick);
    }

    Sprites8Bit.drawCabin(ctx, state, tick);

    if (state.phase === 'encounter' && state.encounter) {
      Sprites8Bit.drawPortrait(pCtx, state.encounter, tick);
    }

    if (tick % 6 === 0 && state.phase !== 'title') {
      updateHUD();
    }

    requestAnimationFrame(loop);
  }

  if (localStorage.getItem(SAVE_KEY)) {
    $('btn-continue').classList.remove('hidden');
  }
  requestAnimationFrame(loop);
})();
