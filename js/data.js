/**
 * Don'tGetFished — Modular Game Data Registry (v4)
 *
 * 4-Part Fishing Rig (4 Tiers each: LV.1 -> LV.4):
 *   1. rodBlanks (Rod Blank)    -> QTE Target Circle Radius
 *   2. reels     (Reel)         -> [W]/[UP] Pull Control & QTE Guidance
 *   3. lines     (Fishing Line) -> Shrinks Side Red Danger Zones + Durability
 *   4. hooks     (Hook)         -> Slows Fish Movement Speed + Bite Rate
 */

const GAME_DATA = {
  config: {
    totalYears: 2,          // Survive 2 full years (24 months)
    monthsPerYear: 12,
    monthDurationSec: 30,   // Real-time seconds per full clock turn (1 month)
    startingCash: 60,
    bankLoanAmount: 150,     // Borrow $150 from the Ice Bank
    bankMonthlyInterest: 15, // +$15 added to unpaid debt each month
    bankLoanCooldownMonths: 8, // Can only borrow once every 8 months
    helperRecruitChance: 0.45, // 45% chance to recruit Fish-Man Helper with Stink Chum Can
    maxStrikes: 3,
    maxPenalties: 5,         // 5 penalties (QTE misses + side red-zone hits) = fishing fails
    closedMonths: [3, 4, 5, 6, 7, 8, 9, 10],
    fishingMonths: [11, 12, 1, 2],
    monthNames: [
      '', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
      'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'
    ],
    raidHideSeconds: 3.0,    // Fast 3.0s base hide time (+2.0s with Loose Floorboard = 5.0s)
    looseFloorboardBonus: 2.0,
    windowRepairCost: 250,
    wallRepairCost: 250,
    repairCostMin: 200,
    repairCostMax: 300,
    quotaSeasonDurationSec: 120, // 2 minutes per season in New Endless Mode
    quotaBaseRent: 300,
    quotaRentYearlyStep: 100,    // Y1: $300/season (Winter free), Y2: $400/season (all 4), Y3: $500/season...
    quotaLateFee: 75,
    quotaMaxRentStrikes: 3
  },

  // =========================================================
  // 0. DIFFICULTY PRESETS & ENDLESS MODE
  // =========================================================
  difficulties: {
    easy: {
      id: 'easy',
      label: 'EASY',
      startingCash: 100,
      priceMult: 0.9,
      giantStartAbsMonth: 19, // Year 2 JUL (last 6 months)
      giantHookSec: 7.5,
      giantCrashSec: 7.0,
      giantTriggerMin: 8,
      giantTriggerMax: 22,
      desc: '$100 start • Prices -10% • Giant Fish from Y2 JUL (7.5s reaction).'
    },
    medium: {
      id: 'medium',
      label: 'MEDIUM',
      startingCash: 60,
      priceMult: 1.1,
      giantStartAbsMonth: 13, // Year 2 JAN (final 12 months)
      giantHookSec: 6.0,
      giantCrashSec: 5.5,
      giantTriggerMin: 6,
      giantTriggerMax: 21,
      desc: '$60 start • Prices +10% • Giant Fish from Y2 JAN (6.0s reaction).'
    }
  },

  // =========================================================
  // 1. FOUR-PART FISHING RIG (4 TIERS EACH, LOWERED PRICES)
  // =========================================================
  gear: {
    rodBlanks: [
      { id: 'blank_t1', name: 'Pine Blank', tier: 1, category: 'rodBlank', icon: 'rod', price: 0, qteRadius: 13, desc: 'Lv.1 standard QTE circle (13px).' },
      { id: 'blank_t2', name: 'Fiberglass Blank', tier: 2, category: 'rodBlank', icon: 'rod', price: 55, qteRadius: 17, desc: 'Lv.2 widens QTE circle to 17px.' },
      { id: 'blank_t3', name: 'Frost Carbon Blank', tier: 3, category: 'rodBlank', icon: 'rod', price: 130, qteRadius: 21, desc: 'Lv.3 widens QTE circle to 21px.' },
      { id: 'blank_t4', name: 'Abyss Titanium Blank', tier: 4, category: 'rodBlank', icon: 'rod', price: 250, qteRadius: 26, desc: 'Lv.4 huge QTE circle (26px).' }
    ],
    reels: [
      { id: 'reel_t1', name: 'Rusty Spool', tier: 1, category: 'reel', icon: 'reel', price: 0, pullMode: 1, drag: 1.0, desc: 'Lv.1 [W] pulls fish upward to ice hole.' },
      { id: 'reel_t2', name: 'Brass Pulley', tier: 2, category: 'reel', icon: 'reel', price: 60, pullMode: 2, drag: 1.25, desc: 'Lv.2 [W] steers fish toward QTE circle.' },
      { id: 'reel_t3', name: 'Cryo Bearing Reel', tier: 3, category: 'reel', icon: 'reel', price: 140, pullMode: 3, drag: 1.5, desc: 'Lv.3 smart QTE guidance + steady control.' },
      { id: 'reel_t4', name: 'Deep-Winch Reel', tier: 4, category: 'reel', icon: 'reel', price: 270, pullMode: 4, drag: 1.85, desc: 'Lv.4 precision QTE homing & low tension.' }
    ],
    lines: [
      { id: 'line_t1', name: 'Hemp Line', tier: 1, category: 'line', icon: 'line', price: 0, redZoneWidth: 32, loadCap: 1.0, maxDurability: 100, desc: 'Lv.1 wide side red zones (32px).' },
      { id: 'line_t2', name: 'Clear Mono Line', tier: 2, category: 'line', icon: 'line', price: 50, redZoneWidth: 24, loadCap: 1.25, maxDurability: 100, desc: 'Lv.2 shrinks side red zones to 24px.' },
      { id: 'line_t3', name: 'Braided Kevlar', tier: 3, category: 'line', icon: 'line', price: 125, redZoneWidth: 17, loadCap: 1.55, maxDurability: 100, desc: 'Lv.3 shrinks side red zones to 17px.' },
      { id: 'line_t4', name: 'Glacier Silk Line', tier: 4, category: 'line', icon: 'line', price: 240, redZoneWidth: 10, loadCap: 1.9, maxDurability: 100, desc: 'Lv.4 tiny side red zones (10px).' }
    ],
    hooks: [
      { id: 'hook_t1', name: 'Bent Iron Hook', tier: 1, category: 'hook', icon: 'hook', price: 0, biteSpeedMult: 1.0, fishSpeedMult: 1.0, fishTier: 2, desc: 'Lv.1 standard bite speed (1.0x).' },
      { id: 'hook_t2', name: 'Barbed Steel Hook', tier: 2, category: 'hook', icon: 'hook', price: 55, biteSpeedMult: 1.45, fishSpeedMult: 1.0, fishTier: 2, desc: 'Lv.2 +45% faster fish bites (1.45x).' },
      { id: 'hook_t3', name: 'Treble Ice Hook', tier: 3, category: 'hook', icon: 'hook', price: 120, biteSpeedMult: 1.95, fishSpeedMult: 1.0, fishTier: 4, desc: 'Lv.3 +95% faster bites (1.95x) & unlocks Tier 4 fish!' },
      { id: 'hook_t4', name: 'Abyssal Fang Hook', tier: 4, category: 'hook', icon: 'hook', price: 230, biteSpeedMult: 2.6, fishSpeedMult: 1.0, fishTier: 5, desc: 'Lv.4 2.6x ultra-fast bites & unlocks Tier 5 mythic fish!' }
    ]
  },

  // =========================================================
  // 2. BAIT & SPECIAL ITEMS (LOWERED PRICES)
  // =========================================================
  items: [
    { id: 'bait_worm', name: 'Frozen Worm', category: 'bait', tier: 1, icon: 'bait', price: 5, qtyPerBuy: 3, lurePower: 1.0, maxFishTier: 2, desc: 'Catches Tier 1-2 fish. Distracts Fish-Man Wardens.' },
    { id: 'bait_krill', name: 'Red Krill Pack', category: 'bait', tier: 2, icon: 'krill', price: 16, qtyPerBuy: 3, lurePower: 1.5, maxFishTier: 3, desc: 'Catches up to Tier 3 fish + faster bites. Fish-Men love it.' },
    { id: 'item_firewood', name: 'Dry Firewood', category: 'supply', tier: 1, icon: 'wood', price: 12, qtyPerBuy: 1, warmthRestore: 35, desc: 'Burn to restore +35% Warmth.' },
    { id: 'item_bread', name: 'Cabin Bread', category: 'supply', tier: 1, icon: 'bread', price: 20, qtyPerBuy: 1, staminaRestore: 35, desc: 'Warm loaf. Eat for +35 Stamina (stacks secretly up to 200%!).' },
    { id: 'item_jacket', name: 'Arctic Down Jacket', category: 'wearable', tier: 2, icon: 'jacket', price: 195, qtyPerBuy: 1, oneTime: true, coldMult: 0.65, desc: 'Insulated puffer coat. Permanently slows cabin warmth drain by 35%!' },
    { id: 'item_chum_bomb', name: 'Stink Chum Can', category: 'special', tier: 2, icon: 'chum', price: 25, qtyPerBuy: 1, antiFishWarden: true, desc: 'Use on Fish-Man Warden/Buyer: 100% turns into $140 fish + 45% recruits Helper!' },
    { id: 'item_line_kit', name: 'Line Repair Kit', category: 'supply', tier: 1, icon: 'kit', price: 14, qtyPerBuy: 1, repairLine: 100, desc: 'Restores equipped Fishing Line to 100%.' },
    { id: 'item_shotgun_shell', name: 'Shotgun Shell', category: 'special', tier: 3, icon: 'shell', price: 130, qtyPerBuy: 1, desc: '12-gauge ammo for Cabin Shotgun. Required (1/shot) to blast Giant Hooks or Giant Fish!' }
  ],

  // =========================================================
  // 3. CABIN UPGRADES
  // =========================================================
  upgrades: [
    { id: 'upg_fireplace', name: 'Brick Fireplace', tier: 1, icon: 'fireplace', price: 50, desc: 'Upgrades Starter Campfire: 2x grill Warmth/Stam, unlocks Fish Buffs, & halves cold drain!' },
    { id: 'upg_stash', name: 'Loose Floorboard', tier: 2, icon: 'stash', price: 75, desc: 'Adds +2.0s extra hide time (5.0s total) during Warden raids.' },
    { id: 'upg_lens', name: 'Brass Peephole', tier: 3, icon: 'lens', price: 85, desc: 'Reveals subtle thermal/moisture clues at the door (combine with speech & tells!).' },
    { id: 'upg_hole2', name: 'Ice Hole #2', tier: 2, icon: 'hole', price: 80, desc: 'Extra hole #2. Staff with a Fish-Man Helper to catch 1-3 fish/mo!' },
    { id: 'upg_hole3', name: 'Ice Hole #3', tier: 3, icon: 'hole', price: 120, requires: 'upg_hole2', desc: 'Extra hole #3. Staff with a 2nd Fish-Man Helper!' },
    { id: 'upg_hole4', name: 'Ice Hole #4', tier: 4, icon: 'hole', price: 160, requires: 'upg_hole3', desc: 'Extra hole #4. Staff with a 3rd Fish-Man Helper!' },
    { id: 'upg_license', name: 'Fishing License', tier: 2, icon: 'license', price: 120, desc: 'Extends Fishing Season by +1 month (March becomes Fishing Season!).' },
    { id: 'upg_license_pro', name: 'Advanced License', tier: 3, icon: 'license_pro', price: 180, requires: 'upg_license', desc: 'Reduces Warden inspection frequency during Closed Season.' },
    { id: 'upg_shotgun', name: 'Cabin Shotgun', tier: 4, icon: 'shotgun', price: 350, desc: 'Leviathan defense! Includes 3 free shells; buy extra shells in Shop to blast Giant Hooks & Fish!' }
  ],

  // =========================================================
  // 4. FISH SPECIES (16 CATCHABLE SPECIES ACROSS TIERS 1-5)
  // =========================================================
  fish: [
    // Tier 1 — Common (Worm / Krill)
    { id: 'fish_minnow', name: 'Snow Minnow', tier: 1, icon: 'fish', price: 15, difficulty: 0.9, color: '#cdeac0', size: 1, warmth: 18, stamina: 20, buffId: 'quick_hands', buffText: 'Quick Hands: +3s Hide Time vs Wardens' },
    { id: 'fish_perch', name: 'Ice Perch', tier: 1, icon: 'fish', price: 18, difficulty: 1.0, color: '#52b788', size: 1, warmth: 30, stamina: 25, buffId: null, buffText: '+30% Warmth, +25% Stamina' },
    { id: 'fish_smelt', name: 'Silver Smelt', tier: 1, icon: 'fish', price: 26, difficulty: 1.15, color: '#a9d6e5', size: 1, warmth: 20, stamina: 20, buffId: 'sharp_eye', buffText: 'Sharp Eye: Hints at 1 clue on next visitor' },
    { id: 'fish_char', name: 'Arctic Char', tier: 1, icon: 'fish', price: 32, difficulty: 1.2, color: '#ff8fa3', size: 1, warmth: 45, stamina: 25, buffId: 'thermal_core', buffText: 'Warm Blood: Cuts cold drain in half for 1 month' },
    // Tier 2 — Mid-Depth (Worm / Krill)
    { id: 'fish_trout', name: 'Glacier Trout', tier: 2, icon: 'fish', price: 42, difficulty: 1.3, color: '#4cc9f0', size: 2, warmth: 30, stamina: 30, buffId: 'sharp_eye', buffText: 'Sharp Eye: Hints at 1 clue on next visitor' },
    { id: 'fish_pike', name: 'Frost Pike', tier: 2, icon: 'fish', price: 48, difficulty: 1.35, color: '#4895ef', size: 2, warmth: 35, stamina: 35, buffId: 'iron_grip', buffText: 'Iron Grip: Stronger pull for 1 month' },
    { id: 'fish_burbot', name: 'Burbot Catfish', tier: 2, icon: 'fish', price: 55, difficulty: 1.4, color: '#8d6e63', size: 2, warmth: 55, stamina: 35, buffId: 'thermal_core', buffText: 'Warm Blood: +55% Warmth & half cold drain (1 mo)' },
    { id: 'fish_eel', name: 'Shadow Eel', tier: 2, icon: 'fish', price: 65, difficulty: 1.5, color: '#9b5de5', size: 2, warmth: 25, stamina: 30, buffId: 'quick_hands', buffText: 'Quick Hands: +3s Hide Time vs Wardens' },
    { id: 'fish_walleye', name: 'Crystal Walleye', tier: 2, icon: 'fish', price: 74, difficulty: 1.55, color: '#80ed99', size: 2, warmth: 35, stamina: 40, buffId: 'lucky_lure', buffText: 'Lucky Lure: +40% faster bites & rarer fish (1 mo)' },
    // Tier 3 — Deep Rare (Red Krill or LV.3+ Hook)
    { id: 'fish_salmon', name: 'Crimson Salmon', tier: 3, icon: 'fish', price: 98, difficulty: 1.65, color: '#e63946', size: 3, warmth: 45, stamina: 45, buffId: 'iron_grip', buffText: 'Rich Fillet: +45% Warmth/Stam + Iron Grip' },
    { id: 'fish_sturgeon', name: 'Deep Sturgeon', tier: 3, icon: 'fish', price: 120, difficulty: 1.75, color: '#ffd166', size: 3, warmth: 50, stamina: 50, buffId: 'sharp_eye', buffText: 'Big Feast: +50% Warmth/Stam + Sharp Eye' },
    { id: 'fish_angler', name: 'Lantern Angler', tier: 3, icon: 'fish', price: 135, difficulty: 1.85, color: '#ff9f1c', size: 3, warmth: 40, stamina: 55, buffId: 'leviathan_ward', buffText: 'Safe Waters: Blocks Giant Fish attacks for 1 month!' },
    // Tier 4 — Abyssal Legendary (LV.3+ Hook)
    { id: 'fish_coelacanth', name: 'Phantom Coelacanth', tier: 4, icon: 'fish', price: 185, difficulty: 2.0, color: '#7209b7', size: 3, warmth: 60, stamina: 60, buffId: 'market_luck', buffText: 'Market Luck: +30% cash on fish sales (1 mo)' },
    { id: 'fish_koi', name: 'Golden Ice Koi', tier: 4, icon: 'fish', price: 230, difficulty: 2.15, color: '#ffbe0b', size: 3, warmth: 75, stamina: 75, buffId: 'lucky_lure', buffText: 'Mythic Luck: +75% Warmth/Stam + Lucky Lure' },
    // Tier 5 — Mythic Apex (LV.4 Hook Exclusive)
    { id: 'fish_crownfish', name: 'Abyssal Crownfish', tier: 5, icon: 'fish', price: 360, difficulty: 2.25, color: '#ff006e', size: 3, warmth: 70, stamina: 95, buffId: 'leviathan_ward', buffText: 'Safe Waters: +95 Stam & blocks Giant Fish for 1 month!' },
    { id: 'fish_dragonfish', name: 'Frost Dragonfish', tier: 5, icon: 'fish', price: 460, difficulty: 2.35, color: '#00f5d4', size: 3, warmth: 85, stamina: 100, buffId: 'market_luck', buffText: 'Golden Market: +100 Stam & +30% fish sale cash (1 mo)!' },
    // Special Event Catch
    { id: 'fish_man_catch', name: 'Captive Fish-Man', tier: 99, icon: 'fish', price: 140, difficulty: 1.5, color: '#38b000', size: 3, warmth: 45, stamina: 45, buffId: 'sharp_eye', buffText: 'Transformed Fish-Man! Sell for $140 or grill!' }
  ],

  // =========================================================
  // 5. FISHING SEASON BUYERS (NOV - FEB)
  // =========================================================
  buyers: {
    humans: [
      { name: 'Old Man Erik', speech: '"Cold wind out here! Got any fresh perch? I am making stew for my family tonight."', payment: 'Crisp $ Bills', scanClue: 'LENS: Warm core, frosty hat', coat: '#6c584c', hat: '#3d405b', extra: 'mustache', tells: [] },
      { name: 'Trader Clara', speech: '"Afternoon! The town market is short on winter fish. I will pay fair cash for one."', payment: 'Silver Coins & Bills', scanClue: 'LENS: Steady warmth, dry wool coat', coat: '#7f4f24', hat: '#b5651d', extra: null, tells: [] },
      { name: 'Chef Bruno', speech: '"My stove is hot and my pan is empty! Sell me your best catch, friend."', payment: 'Market Voucher ($)', scanClue: 'LENS: Warm hands, faint steam on glass', coat: '#adb5bd', hat: '#f8f9fa', extra: 'mustache', tells: [] },
      { name: 'Drifter Maren', speech: '"Been trekking across the ice since dawn. Got a spare fish for my pack? I have cash."', payment: 'Folded Paper Bills', scanClue: 'LENS: Chilly coat (29C), warm breath', coat: '#3a5a40', hat: '#264653', extra: 'glasses', tells: [] },
      { name: 'Lumberjack Sven', speech: '"Snow is waist-deep by the pines! Trade me a fresh catch before I head back to camp."', payment: 'Stamped Guild Coins', scanClue: 'LENS: Frost on beard, steady pulse', coat: '#9e2a2b', hat: '#3d405b', extra: 'scar', tells: [] }
    ],
    impostors: [
      { name: 'Mr. Finn...man', speech: '"Greetings dry land-mate. I wish to purchase... wet cousin. For my normal air-breathing mouth."', payment: 'Soggy Kelp Stack', scanClue: 'LENS: Damp collar + faint cold patch', coat: '#5c677d', hat: '#3d405b', extra: null, tells: ['gills', 'dripping'] },
      { name: 'Buyer "Gil"', speech: '"Nice hole in floor. Very wet. Let me inside so I can... inspect your warm feet and buy fish."', payment: '14 Shiny Bottlecaps', scanClue: 'LENS: Uneven heat (hiding a hot mug?)', coat: '#4a5759', hat: '#2b2d42', extra: null, tells: ['side_blink', 'webbed'] },
      { name: 'Ms. Coral', speech: '"I love walking on two stiff legs! Sell fish now. Also, do you fit down that ice hole?"', payment: 'A Bucket of Bubbles', scanClue: 'LENS: Heavy condensation on glass', coat: '#5e548e', hat: '#3c096c', extra: 'scales', tells: ['gills', 'side_blink', 'dripping'] },
      { name: 'Captain Barnacle', speech: '"Ahoy! I am a 100% land-walking sailor. Trade me your freshest... lake meat. For my dry boat."', payment: '3 Barnacle Doubloons', scanClue: 'LENS: Briny mist + icy core', coat: '#2b2d42', hat: '#1b4332', extra: 'fin_crest', tells: ['gills', 'webbed'] },
      { name: 'Lady Eelaine', speech: '"Such a cozy dry box! I definitely do not want to pull you under the ice. Sell me a fish, warm one."', payment: 'Glowing Pond Pebbles', scanClue: 'LENS: Cold core, slight static haze', coat: '#3c096c', hat: '#240046', extra: 'antennae', tells: ['side_blink', 'dripping'] },
      { name: '"Human" Timmy', speech: '"Hello fellow mammal! I enjoy taxes and breathing air! Open door so I can hand you... legal tender."', payment: 'Wet Seaweed on a Rock', scanClue: 'LENS: Freezing skin under thick parka', coat: '#495057', hat: '#6c757d', extra: 'scales', tells: ['gills', 'webbed', 'dripping'] }
    ]
  },

  // =========================================================
  // 6. CLOSED SEASON WARDENS (MAR - OCT)
  // =========================================================
  wardens: {
    humans: [
      { name: 'Warden Miller', speech: '"Closed season check. Step aside—I am inspecting this cabin for illegal rods or bait."', badge: 'Official Brass Badge #402', scanClue: 'LENS: Warm core, cold brass badge', coat: '#2b3a67', hat: '#1d2747', extra: 'mustache', tells: [] },
      { name: 'Inspector Holt', speech: '"Lake Patrol. Fishing is banned until November. Keep your hands where I can see them."', badge: 'State Wildlife ID Card', scanClue: 'LENS: Chilly uniform (30C), warm breath', coat: '#1d3557', hat: '#14213d', extra: 'glasses', tells: [] },
      { name: 'Sergeant Vance', speech: '"Winter Forestry Patrol. Standard compliance sweep—let me check the floor and I will be on my way."', badge: 'Forestry Patrol Shield #118', scanClue: 'LENS: Frost on shoulders, steady heat', coat: '#283618', hat: '#1b263b', extra: 'scar', tells: [] },
      { name: 'Deputy Kowalski', speech: '"Freezing out here! Quick closed-season check, citizen. Keep your fire going and show a clean shack."', badge: 'County Ice Patrol Permit #09', scanClue: 'LENS: Shivering hands, warm breath fog', coat: '#2b3a67', hat: '#14213d', extra: 'visor', tells: [] },
      { name: 'Chief Alvarez', speech: '"Regional Conservation Chief. Spot-checking every ice cabin on the north ridge today. Step back please."', badge: 'Regional Conservation Seal #01', scanClue: 'LENS: Heavy parka, normal warm core', coat: '#343a40', hat: '#212529', extra: 'mustache', tells: [] }
    ],
    fishmen: [
      { name: 'Warden... Glub?', speech: '"Yes. I am official Ice Law Man. Do you have any delicious—I mean ILLEGAL—worms in a box?"', badge: 'Rusty Fishhook Pinned to Coat', scanClue: 'LENS: Foggy lens + icy collar', coat: '#2b3a67', hat: '#1d2747', extra: null, tells: ['gills', 'dripping'] },
      { name: 'Officer Scales', speech: '"Open door! Smells like tasty bait inside... I must confiscate it directly into my stomach."', badge: 'Soggy Cardboard Star', scanClue: 'LENS: Wet uniform, faint cold core', coat: '#2b4162', hat: '#1d2747', extra: 'scales', tells: ['side_blink', 'webbed', 'dripping'] },
      { name: 'Deputy Piranha', speech: '"Halt, dry citizen! By order of the Lake Police, open your bait box so I can... taste-test it for violations!"', badge: 'Tin Can Lid Marked "LAW"', scanClue: 'LENS: Cold reading, dripping sleeves', coat: '#1d3557', hat: '#2b2d42', extra: 'fin_crest', tells: ['gills', 'webbed'] },
      { name: 'Inspector Angler', speech: '"Routine check! Ignore the glowing thing on my hat—it is a standard police flashlight. Show me your worms!"', badge: 'Chewed Plastic Fishing License', scanClue: 'LENS: Faint glow near hat, icy core', coat: '#243447', hat: '#14182e', extra: 'antennae', tells: ['side_blink', 'gills'] },
      { name: 'Sheriff Mudskip', speech: '"Official Ice Sheriff! Your cabin smells delicious—I mean ILLEGAL! Step outside onto the thin ice now!"', badge: 'Starfish Glued to a Button', scanClue: 'LENS: Slushy coat, uneven thermal signal', coat: '#3a506b', hat: '#1c2541', extra: 'scales', tells: ['webbed', 'dripping', 'side_blink'] }
    ]
  },

  // =========================================================
  // 6. NEW ENDLESS MODE (SEASONAL QUOTA + MODIFIERS + PERKS)
  // =========================================================
  quotaSeasons: [
    { id: 'winter', name: 'WINTER', short: 'WIN', legal: true, desc: 'Legal fishing season! No rent due — stock up & upgrade.' },
    { id: 'spring', name: 'SPRING', short: 'SPR', legal: false, desc: 'Closed Season! Wardens patrol — hit your rent quota in 2:00!' },
    { id: 'summer', name: 'SUMMER', short: 'SUM', legal: false, desc: 'Closed Season! High stakes & Wardens — pay rent to survive!' },
    { id: 'autumn', name: 'AUTUMN', short: 'AUT', legal: false, desc: 'Closed Season! Storms & Leviathans — pay rent to reach Winter!' }
  ],

  quotaModifiers: [
    { id: 'black_market', name: 'BLACK MARKET', desc: 'Fish sell for +30% cash this season!', sellMult: 1.3 },
    { id: 'feeding_frenzy', name: 'FEEDING FRENZY', desc: '+40% faster bites & higher rare fish odds!', biteMult: 1.4, rareBonus: 1.3 },
    { id: 'warm_front', name: 'WARM FRONT', desc: 'Base cabin cold drains 45% slower!', coldMult: 0.55 },
    { id: 'smuggler_boom', name: 'SMUGGLER RUSH', desc: 'Buyers sneak in during Closed Season (+15% fish $)!', sellMult: 1.15, allowBuyers: true },
    { id: 'blizzard_tax', name: 'BLIZZARD GALE', desc: 'Cold drains 30% faster, but fish sell for +45% cash!', coldMult: 1.3, sellMult: 1.45 },
    { id: 'warden_sweep', name: 'HIGH STAKES', desc: 'Extra Warden patrol, but fish sell for +25% cash!', sellMult: 1.25, extraRaid: 1 }
  ],

  quotaPerks: [
    { id: 'perk_shells', name: 'AMMO DROP', desc: '+2 Shotgun Shells & +25% Warmth' },
    { id: 'perk_krill', name: 'KRILL CRATE', desc: '+5 Red Krill & +35% Stamina' },
    { id: 'perk_patch', name: 'CABIN REBATE', desc: 'Fix 1 Cabin Crack free (or +$120 Cash if undamaged)' },
    { id: 'perk_taxbreak', name: 'RENT DISCOUNT', desc: '-15% Rent Quota on the next illegal season' },
    { id: 'perk_charm', name: 'SMUGGLER CHARM', desc: 'Market Luck (+30% $) & Safe Waters next season' }
  ]
};
