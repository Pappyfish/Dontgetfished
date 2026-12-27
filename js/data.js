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
    windowRepairCost: 350,
    wallRepairCost: 450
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
    },
    hard: {
      id: 'hard',
      label: 'HARD',
      startingCash: 60,
      priceMult: 1.3,
      giantStartAbsMonth: 2, // Year 1 FEB (from month 2!)
      giantHookSec: 4.2,
      giantCrashSec: 3.8,
      giantTriggerMin: 4,
      giantTriggerMax: 16,
      desc: '$60 start • Prices +30% • Giant Fish from Y1 FEB (4.2s/3.8s reaction)!'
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
      { id: 'hook_t1', name: 'Bent Iron Hook', tier: 1, category: 'hook', icon: 'hook', price: 0, fishSpeedMult: 1.0, hookRate: 1.0, fishTier: 2, desc: 'Lv.1 normal fish speed (100%).' },
      { id: 'hook_t2', name: 'Barbed Steel Hook', tier: 2, category: 'hook', icon: 'hook', price: 55, fishSpeedMult: 0.85, hookRate: 1.25, fishTier: 3, desc: 'Lv.2 slows fish speed by 15%.' },
      { id: 'hook_t3', name: 'Treble Ice Hook', tier: 3, category: 'hook', icon: 'hook', price: 120, fishSpeedMult: 0.72, hookRate: 1.5, fishTier: 3, desc: 'Lv.3 slows fish speed by 28%.' },
      { id: 'hook_t4', name: 'Abyssal Fang Hook', tier: 4, category: 'hook', icon: 'hook', price: 230, fishSpeedMult: 0.58, hookRate: 1.85, fishTier: 4, desc: 'Lv.4 slows fish speed by 42% & unlocks Tier 4 legendary fish.' }
    ]
  },

  // =========================================================
  // 2. BAIT & SPECIAL ITEMS (LOWERED PRICES)
  // =========================================================
  items: [
    { id: 'bait_worm', name: 'Frozen Worm', category: 'bait', tier: 1, icon: 'bait', price: 5, qtyPerBuy: 3, lurePower: 1.0, desc: 'Standard bait. Distracts Fish-Man Wardens.' },
    { id: 'bait_krill', name: 'Red Krill Pack', category: 'bait', tier: 2, icon: 'krill', price: 16, qtyPerBuy: 3, lurePower: 1.5, desc: 'Faster bites & rarer fish. Fish-Men love it.' },
    { id: 'item_firewood', name: 'Dry Firewood', category: 'supply', tier: 1, icon: 'wood', price: 12, qtyPerBuy: 1, warmthRestore: 35, desc: 'Burn to restore +35% Warmth.' },
    { id: 'item_chum_bomb', name: 'Stink Chum Can', category: 'special', tier: 2, icon: 'chum', price: 25, qtyPerBuy: 1, antiFishWarden: true, desc: 'Use on Fish-Man Warden/Buyer: 100% turns into $140 fish + 45% recruits Helper!' },
    { id: 'item_line_kit', name: 'Line Repair Kit', category: 'supply', tier: 1, icon: 'kit', price: 14, qtyPerBuy: 1, repairLine: 100, desc: 'Restores equipped Fishing Line to 100%.' },
    { id: 'item_shotgun_shell', name: 'Shotgun Shell', category: 'special', tier: 3, icon: 'shell', price: 130, qtyPerBuy: 1, desc: '12-gauge ammo for Cabin Shotgun. Required (1/shot) to blast Giant Hooks or Giant Fish!' }
  ],

  // =========================================================
  // 3. CABIN UPGRADES
  // =========================================================
  upgrades: [
    { id: 'upg_fireplace', name: 'Brick Fireplace', tier: 1, icon: 'fireplace', price: 50, desc: 'Unlocks Grilling Fish & cuts cold drain in half.' },
    { id: 'upg_stash', name: 'Loose Floorboard', tier: 2, icon: 'stash', price: 75, desc: 'Adds +2.0s extra hide time (5.0s total) during Warden raids.' },
    { id: 'upg_lens', name: 'Brass Peephole', tier: 3, icon: 'lens', price: 85, desc: 'Unlocks body temp scan on visitors & wardens.' },
    { id: 'upg_hole2', name: 'Ice Hole #2', tier: 2, icon: 'hole', price: 80, desc: 'Extra hole #2. Staff with a Fish-Man Helper to catch 1-3 fish/mo!' },
    { id: 'upg_hole3', name: 'Ice Hole #3', tier: 3, icon: 'hole', price: 120, requires: 'upg_hole2', desc: 'Extra hole #3. Staff with a 2nd Fish-Man Helper!' },
    { id: 'upg_hole4', name: 'Ice Hole #4', tier: 4, icon: 'hole', price: 160, requires: 'upg_hole3', desc: 'Extra hole #4. Staff with a 3rd Fish-Man Helper!' },
    { id: 'upg_license', name: 'Fishing License', tier: 2, icon: 'license', price: 120, desc: 'Extends Fishing Season by +1 month (March becomes Fishing Season!).' },
    { id: 'upg_license_pro', name: 'Advanced License', tier: 3, icon: 'license_pro', price: 180, requires: 'upg_license', desc: 'Reduces Warden inspection frequency during Closed Season.' },
    { id: 'upg_shotgun', name: 'Cabin Shotgun', tier: 4, icon: 'shotgun', price: 350, desc: 'Final 6 months defense! Includes 1 shell; buy extra shells ($130) to blast Giant Hooks & Fish!' }
  ],

  // =========================================================
  // 4. FISH SPECIES (14 CATCHABLE SPECIES ACROSS TIERS 1-4)
  // =========================================================
  fish: [
    // Tier 1 — Common
    { id: 'fish_minnow', name: 'Snow Minnow', tier: 1, icon: 'fish', price: 15, difficulty: 0.9, color: '#cdeac0', size: 1, warmth: 18, stamina: 20, buffId: 'quick_hands', buffText: 'Quick Hands: +3s Hide Time vs Wardens' },
    { id: 'fish_perch', name: 'Ice Perch', tier: 1, icon: 'fish', price: 18, difficulty: 1.0, color: '#52b788', size: 1, warmth: 30, stamina: 25, buffId: null, buffText: '+30% Warmth, +25% Stamina' },
    { id: 'fish_smelt', name: 'Silver Smelt', tier: 1, icon: 'fish', price: 26, difficulty: 1.15, color: '#a9d6e5', size: 1, warmth: 20, stamina: 20, buffId: 'sharp_eye', buffText: 'Sharp Eye: Hints at 1 clue on next visitor' },
    { id: 'fish_char', name: 'Arctic Char', tier: 1, icon: 'fish', price: 32, difficulty: 1.2, color: '#ff8fa3', size: 1, warmth: 45, stamina: 25, buffId: null, buffText: 'Warm Fillet: +45% Warmth, +25% Stamina' },
    // Tier 2 — Mid-Depth
    { id: 'fish_trout', name: 'Glacier Trout', tier: 2, icon: 'fish', price: 42, difficulty: 1.3, color: '#4cc9f0', size: 2, warmth: 30, stamina: 30, buffId: 'sharp_eye', buffText: 'Sharp Eye: Hints at 1 clue on next visitor' },
    { id: 'fish_pike', name: 'Frost Pike', tier: 2, icon: 'fish', price: 48, difficulty: 1.35, color: '#4895ef', size: 2, warmth: 35, stamina: 35, buffId: 'iron_grip', buffText: 'Iron Grip: Stronger pull for 1 month' },
    { id: 'fish_burbot', name: 'Burbot Catfish', tier: 2, icon: 'fish', price: 55, difficulty: 1.4, color: '#8d6e63', size: 2, warmth: 55, stamina: 35, buffId: null, buffText: 'Hearty Stew: +55% Warmth, +35% Stamina' },
    { id: 'fish_eel', name: 'Shadow Eel', tier: 2, icon: 'fish', price: 65, difficulty: 1.5, color: '#9b5de5', size: 2, warmth: 25, stamina: 30, buffId: 'quick_hands', buffText: 'Quick Hands: +3s Hide Time vs Wardens' },
    { id: 'fish_walleye', name: 'Crystal Walleye', tier: 2, icon: 'fish', price: 74, difficulty: 1.55, color: '#80ed99', size: 2, warmth: 35, stamina: 40, buffId: 'iron_grip', buffText: 'Iron Grip: Stronger pull for 1 month' },
    // Tier 3 — Deep Rare (LV.2+ Hook)
    { id: 'fish_salmon', name: 'Crimson Salmon', tier: 3, icon: 'fish', price: 98, difficulty: 1.65, color: '#e63946', size: 3, warmth: 45, stamina: 45, buffId: 'iron_grip', buffText: 'Rich Fillet: +45% Warmth/Stam + Iron Grip' },
    { id: 'fish_sturgeon', name: 'Deep Sturgeon', tier: 3, icon: 'fish', price: 120, difficulty: 1.75, color: '#ffd166', size: 3, warmth: 50, stamina: 50, buffId: 'sharp_eye', buffText: 'Big Feast: +50% Warmth/Stam + Sharp Eye' },
    { id: 'fish_angler', name: 'Lantern Angler', tier: 3, icon: 'fish', price: 135, difficulty: 1.85, color: '#ff9f1c', size: 3, warmth: 40, stamina: 55, buffId: 'quick_hands', buffText: 'Glowing Meal: +40% Warmth, +55% Stam + Quick Hands' },
    // Tier 4 — Abyssal Legendary (LV.4 Hook Exclusive)
    { id: 'fish_coelacanth', name: 'Phantom Coelacanth', tier: 4, icon: 'fish', price: 185, difficulty: 2.0, color: '#7209b7', size: 3, warmth: 60, stamina: 60, buffId: 'sharp_eye', buffText: 'Ancient Relic: +60% Warmth/Stam + Sharp Eye' },
    { id: 'fish_koi', name: 'Golden Ice Koi', tier: 4, icon: 'fish', price: 230, difficulty: 2.15, color: '#ffbe0b', size: 3, warmth: 75, stamina: 75, buffId: 'iron_grip', buffText: 'Mythic Feast: +75% Warmth/Stam + Iron Grip' },
    // Special Event Catch
    { id: 'fish_man_catch', name: 'Captive Fish-Man', tier: 99, icon: 'fish', price: 140, difficulty: 1.5, color: '#38b000', size: 3, warmth: 45, stamina: 45, buffId: 'sharp_eye', buffText: 'Transformed Fish-Man! Sell for $140 or grill!' }
  ],

  // =========================================================
  // 5. FISHING SEASON BUYERS (NOV - FEB)
  // =========================================================
  buyers: {
    humans: [
      { name: 'Old Man Erik', speech: '"Cold wind out here! Got any fresh perch? I am making stew for my family tonight."', payment: 'Crisp $ Bills', temp: '36.6 C', tells: [] },
      { name: 'Trader Clara', speech: '"Afternoon! The town market is short on winter fish. I will pay fair cash for one."', payment: 'Silver Coins & Bills', temp: '36.8 C', tells: [] },
      { name: 'Chef Bruno', speech: '"My stove is hot and my pan is empty! Sell me your best catch, friend."', payment: 'Market Voucher ($)', temp: '37.0 C', tells: [] }
    ],
    impostors: [
      { name: 'Mr. Finn...man', speech: '"Greetings dry land-mate. I wish to purchase... wet cousin. For my normal air-breathing mouth."', payment: 'Soggy Kelp Stack', temp: '2.1 C', tells: ['gills', 'dripping'] },
      { name: 'Buyer "Gil"', speech: '"Nice hole in floor. Very wet. Let me inside so I can... inspect your warm feet and buy fish."', payment: '14 Shiny Bottlecaps', temp: '1.8 C', tells: ['side_blink', 'webbed'] },
      { name: 'Ms. Coral', speech: '"I love walking on two stiff legs! Sell fish now. Also, do you fit down that ice hole?"', payment: 'A Bucket of Bubbles', temp: '3.0 C', tells: ['gills', 'side_blink', 'dripping'] }
    ]
  },

  // =========================================================
  // 6. CLOSED SEASON WARDENS (MAR - OCT)
  // =========================================================
  wardens: {
    humans: [
      { name: 'Warden Miller', speech: '"Closed season check. Step aside—I am inspecting this cabin for illegal rods or bait."', badge: 'Official Brass Badge #402', temp: '36.7 C', tells: [] },
      { name: 'Inspector Holt', speech: '"Lake Patrol. Fishing is banned until November. Keep your hands where I can see them."', badge: 'State Wildlife ID Card', temp: '36.5 C', tells: [] }
    ],
    fishmen: [
      { name: 'Warden... Glub?', speech: '"Yes. I am official Ice Law Man. Do you have any delicious—I mean ILLEGAL—worms in a box?"', badge: 'Rusty Fishhook Pinned to Coat', temp: '1.9 C', tells: ['gills', 'dripping'] },
      { name: 'Officer Scales', speech: '"Open door! Smells like tasty bait inside... I must confiscate it directly into my stomach."', badge: 'Soggy Cardboard Star', temp: '2.4 C', tells: ['side_blink', 'webbed', 'dripping'] }
    ]
  }
};
