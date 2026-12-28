/**
 * Don'tGetFished — Pure 8-Bit Pixel Art Canvas Renderer (v2)
 * - Main Cabin Stage: 320 x 180 (includes 1-12 Calendar + Blue Fish / Prohibition Icon + Analog Month Clock)
 * - Underwater Fishing Window: 240 x 128 (swaying line, swimming fish, hooked struggle)
 * - Visitor / Warden Portrait: 96 x 96
 */

const Sprites8Bit = (() => {
  const flakes = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 19) % 72,
    y: (i * 11) % 42,
    speed: 0.25 + (i % 3) * 0.15
  }));

  // 3x5 pixel bitmap font for digits 0-9 (used on Wall Calendar)
  const DIGITS_3X5 = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111']
  };

  const HOTSPOTS = {
    hole1: { x: 112, y: 118, w: 44, h: 26, label: 'ICE HOLE #1' },
    hole2: { x: 174, y: 118, w: 40, h: 22, label: 'ICE HOLE #2' },
    hole3: { x: 112, y: 150, w: 40, h: 22, label: 'ICE HOLE #3' },
    hole4: { x: 174, y: 150, w: 40, h: 22, label: 'ICE HOLE #4' },
    fireplace: { x: 24, y: 58, w: 42, h: 48, label: 'FIREPLACE' },
    rodRack: { x: 86, y: 54, w: 26, h: 42, label: 'WORKBENCH' },
    baitBox: { x: 234, y: 118, w: 28, h: 20, label: 'BAIT BOX' },
    bucket: { x: 74, y: 122, w: 22, h: 22, label: 'FISH BUCKET' },
    door: { x: 272, y: 48, w: 34, h: 64, label: 'CABIN DOOR' },
    clock: { x: 237, y: 22, w: 28, h: 28, label: 'WALL CLOCK' },
    bankFlyer: { x: 204, y: 60, w: 26, h: 32, label: 'BANK FLYER' },
    window: { x: 122, y: 22, w: 72, h: 44, label: 'WINDOW' },
    brokenWall: { x: 14, y: 12, w: 62, h: 38, label: 'CABIN WALL' },
    brokenFloor: { x: 232, y: 146, w: 62, h: 26, label: 'CABIN FLOOR' },
    giantHook: { x: 122, y: 20, w: 72, h: 84, label: 'GIANT THREAT' }
  };

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function drawPixelNumber(ctx, numStr, cx, y, scale, color) {
    const charW = 3 * scale;
    const gap = scale;
    const totalW = numStr.length * charW + (numStr.length - 1) * gap;
    let startX = Math.floor(cx - totalW / 2);
    for (const ch of numStr) {
      const grid = DIGITS_3X5[ch];
      if (!grid) continue;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (grid[r][c] === '1') {
            px(ctx, startX + c * scale, y + r * scale, scale, scale, color);
          }
        }
      }
      startX += charW + gap;
    }
  }

  function drawBlueFishIcon(ctx, x, y) {
    // 11x7 pixel blue fish
    px(ctx, x + 2, y + 1, 6, 5, '#2b8cff');
    px(ctx, x + 3, y + 0, 4, 1, '#56b4ff');
    px(ctx, x + 3, y + 6, 4, 1, '#1c5db3');
    px(ctx, x + 8, y + 2, 2, 3, '#2b8cff'); // snout
    px(ctx, x + 7, y + 2, 1, 1, '#ffffff'); // eye
    // Tail
    px(ctx, x + 0, y + 1, 2, 2, '#1c5db3');
    px(ctx, x + 0, y + 4, 2, 2, '#1c5db3');
  }

  function drawCalendarAndClock(ctx, state) {
    // --- WALL CALENDAR (x: 204, y: 18, w: 30, h: 36) ---
    const calX = 204, calY = 18, calW = 30, calH = 36;
    const closed = state.isClosedSeason();
    px(ctx, calX - 1, calY - 1, calW + 2, calH + 2, '#1b1b2f');
    px(ctx, calX, calY, calW, calH, '#f4faff');
    // Top binding bar
    px(ctx, calX, calY, calW, 7, closed ? '#d62828' : '#2d6a4f');
    px(ctx, calX + 6, calY + 2, 3, 3, '#ffd166');
    px(ctx, calX + calW - 9, calY + 2, 3, 3, '#ffd166');

    // Month Number (1 - 12)
    drawPixelNumber(ctx, String(state.month), calX + calW / 2, calY + 10, 2, '#14182e');

    // Season Icon below number: Blue Fish OR Red Prohibition Symbol with Blue Fish inside
    const fx = calX + 10;
    const fy = calY + 24;
    drawBlueFishIcon(ctx, fx, fy);

    if (closed) {
      // Red prohibition ring + diagonal slash around the blue fish
      const cx = calX + 15;
      const cy = calY + 27;
      const r = 7;
      for (let a = 0; a < 360; a += 18) {
        const rad = (a * Math.PI) / 180;
        px(ctx, cx + Math.cos(rad) * r, cy + Math.sin(rad) * r, 2, 2, '#d62828');
      }
      // Diagonal slash
      for (let i = -5; i <= 5; i++) {
        px(ctx, cx + i, cy + i, 2, 2, '#d62828');
      }
    }

    // --- ANALOG MONTH CLOCK NEXT TO CALENDAR (cx: 251, cy: 36, r: 12) ---
    const clkX = 251, clkY = 36, r = 12;
    const rimCol = state.timePaused ? '#ffd166' : '#2b190e';
    const faceCol = state.timePaused ? '#fff3d1' : '#e8f1f5';
    // Outer wooden clock frame (gold rim when paused)
    for (let dy = -r - 2; dy <= r + 2; dy++) {
      for (let dx = -r - 2; dx <= r + 2; dx++) {
        const d2 = dx * dx + dy * dy;
        if (d2 <= (r + 2) * (r + 2) && d2 > r * r) {
          px(ctx, clkX + dx, clkY + dy, 1, 1, rimCol);
        } else if (d2 <= r * r) {
          px(ctx, clkX + dx, clkY + dy, 1, 1, faceCol);
        }
      }
    }
    // 12, 3, 6, 9 hour ticks
    px(ctx, clkX, clkY - r + 2, 1, 2, '#14182e');
    px(ctx, clkX + r - 3, clkY, 2, 1, '#14182e');
    px(ctx, clkX, clkY + r - 3, 1, 2, '#14182e');
    px(ctx, clkX - r + 2, clkY, 2, 1, '#14182e');

    if (state.timePaused) {
      // Crisp 8-bit PAUSE bars on clock face
      px(ctx, clkX - 4, clkY - 5, 3, 10, '#d62828');
      px(ctx, clkX + 2, clkY - 5, 3, 10, '#d62828');
    } else {
      // Progress hand: 1 full 360-degree turn = 1 Month (or 1 Season in New Endless Mode)
      const cycleSec = (state.gameMode === 'quota_endless' ? GAME_DATA.config.quotaSeasonDurationSec : GAME_DATA.config.monthDurationSec) || 30;
      const frac = Math.min(1, state.monthElapsed / cycleSec);
      const angle = frac * Math.PI * 2 - Math.PI / 2;
      for (let len = 1; len <= r - 3; len++) {
        const hx = clkX + Math.cos(angle) * len;
        const hy = clkY + Math.sin(angle) * len;
        px(ctx, hx, hy, 2, 2, closed ? '#d62828' : '#1d3557');
      }
      px(ctx, clkX, clkY, 2, 2, '#ffd166');
    }
  }

  function drawBankFlyer(ctx, state) {
    // Pinned parchment bank flyer on cabin wall (below calendar)
    const b = HOTSPOTS.bankFlyer;
    px(ctx, b.x - 1, b.y - 1, b.w + 2, b.h + 2, '#2b190e');
    px(ctx, b.x, b.y, b.w, b.h, '#efe0b9');
    px(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 2, '#dfc48a');
    // Red thumbtack pin
    px(ctx, b.x + 11, b.y + 1, 4, 3, '#d62828');
    // Pixel Bank Building Icon (triangular roof, 3 columns, base)
    px(ctx, b.x + 11, b.y + 7, 4, 2, '#4a2e16');
    px(ctx, b.x + 8, b.y + 9, 10, 2, '#4a2e16');
    px(ctx, b.x + 5, b.y + 11, 16, 2, '#4a2e16');
    // 3 Pillars
    px(ctx, b.x + 7, b.y + 13, 2, 7, '#5c3a1a');
    px(ctx, b.x + 12, b.y + 13, 2, 7, '#5c3a1a');
    px(ctx, b.x + 17, b.y + 13, 2, 7, '#5c3a1a');
    // Steps base
    px(ctx, b.x + 5, b.y + 20, 16, 2, '#4a2e16');
    px(ctx, b.x + 4, b.y + 22, 18, 2, '#4a2e16');
    // Gold $ accent bar at bottom (or red dot if loan active)
    px(ctx, b.x + 7, b.y + 26, 12, 2, state.bankLoan > 0 ? '#d62828' : '#b58d52');
  }

  function drawCabin(ctx, state, tick) {
    // 1. Back Wall (Warm 8-bit wood planks)
    px(ctx, 0, 0, 320, 108, '#4a2e1b');
    for (let y = 0; y < 108; y += 12) {
      px(ctx, 0, y, 320, 2, '#352012');
      px(ctx, 0, y + 2, 320, 1, '#5e3b23');
    }

    // 2. Wooden Floorboards over Ice
    px(ctx, 0, 108, 320, 72, '#6b4226');
    for (let y = 108; y < 180; y += 10) px(ctx, 0, y, 320, 2, '#472a17');
    for (let x = 0; x < 320; x += 40) px(ctx, x, 108, 2, 72, '#472a17');

    // 3. Window showing snowy frozen lake
    const winX = 122, winY = 22, winW = 72, winH = 44;
    const raidActive = state.phase === 'raid_hide' || state.activeCabinEvent === 'raid_hide';
    const hookActive = state.phase === 'giant_hook' || state.activeCabinEvent === 'giant_hook';
    const crashActive = state.phase === 'giant_crash' || state.activeCabinEvent === 'giant_crash';
    const dmg = state.cabinDamage || {};

    px(ctx, winX - 3, winY - 3, winW + 6, winH + 6, '#2b190e');
    let skyColor = state.isClosedSeason() ? '#23395d' : '#121c38';
    if (raidActive) {
      skyColor = (Math.floor(tick / 8) % 2 === 0) ? '#8d1424' : '#1b3b7a';
    }
    px(ctx, winX, winY, winW, winH, skyColor);
    px(ctx, winX, winY + 28, winW, 16, '#a9d6e5');
    px(ctx, winX, winY + 34, winW, 10, '#d8f3ff');
    // Massive Giant Leviathan Fish gliding outside window once active for current difficulty!
    const absMonth = (state.year - 1) * GAME_DATA.config.monthsPerYear + state.month;
    const diffCfg = (GAME_DATA.difficulties && GAME_DATA.difficulties[state.difficulty]) || GAME_DATA.difficulties.medium;
    if (absMonth >= diffCfg.giantStartAbsMonth) {
      const lx = winX - 36 + ((tick * 0.45) % (winW + 76));
      const ly = winY + 12 + Math.sin(tick * 0.04) * 3;
      ctx.save();
      ctx.beginPath();
      ctx.rect(winX, winY, winW, winH);
      ctx.clip();
      px(ctx, lx, ly + 4, 34, 14, '#0d1b2a');
      px(ctx, lx + 4, ly + 1, 24, 20, '#0d1b2a');
      px(ctx, lx - 10, ly + 3, 12, 16, '#142438'); // giant tail
      px(ctx, lx + 26, ly + 7, 4, 4, '#ff4d4d');   // glowing leviathan eye
      ctx.restore();
    }
    flakes.forEach((f) => {
      f.y = (f.y + f.speed) % winH;
      px(ctx, winX + f.x, winY + f.y, 2, 2, '#ffffff');
    });
    px(ctx, winX + winW / 2 - 1, winY, 3, winH, '#2b190e');
    px(ctx, winX, winY + winH / 2 - 1, winW, 3, '#2b190e');

    // Shattered Window Glass Damage (Y2 Leviathan breach)
    if (dmg.windowBroken) {
      px(ctx, winX + 8, winY + 6, 56, 32, '#0a1226');
      // Jagged glass shards around frame
      px(ctx, winX + 4, winY + 4, 8, 5, '#caf0f8');
      px(ctx, winX + 58, winY + 5, 10, 6, '#caf0f8');
      px(ctx, winX + 6, winY + 34, 12, 6, '#90e0ef');
      px(ctx, winX + 52, winY + 33, 14, 7, '#caf0f8');
      // Icy draft streaks blowing into cabin
      const drift = (tick * 2) % 24;
      px(ctx, winX + 18 + drift * 0.4, winY + 18 + drift * 0.5, 8, 2, '#d8f3ff');
      px(ctx, winX + 34 + drift * 0.3, winY + 14 + drift * 0.6, 6, 2, '#90e0ef');
    }

    // Smashed Wooden Wall Damage (left-upper wall breach)
    if (dmg.wallBroken) {
      const bw = HOTSPOTS.brokenWall;
      px(ctx, bw.x + 6, bw.y + 4, 46, 26, '#0d162b');
      px(ctx, bw.x + 2, bw.y + 8, 54, 18, '#0d162b');
      // Splintered wood plank edges
      px(ctx, bw.x + 2, bw.y + 4, 8, 4, '#7f5539');
      px(ctx, bw.x + 48, bw.y + 6, 10, 4, '#7f5539');
      px(ctx, bw.x + 4, bw.y + 26, 12, 4, '#5e3b23');
      px(ctx, bw.x + 42, bw.y + 24, 12, 4, '#7f5539');
      // Snow drifting through wall hole
      px(ctx, bw.x + 14 + (tick % 24), bw.y + 10 + (tick % 14), 2, 2, '#ffffff');
      px(ctx, bw.x + 28 + ((tick + 9) % 18), bw.y + 8 + ((tick + 5) % 16), 2, 2, '#caf0f8');
    }

    // 4. Calendar, Analog Month Clock & Wall Bank Flyer
    drawCalendarAndClock(ctx, state);
    drawBankFlyer(ctx, state);

    // Wall-mounted Cabin Shotgun + Wooden Shell Rack if owned
    if (state.upgrades.upg_shotgun) {
      px(ctx, 26, 36, 34, 4, '#495057'); // barrel
      px(ctx, 26, 40, 24, 2, '#6c757d');
      px(ctx, 52, 38, 11, 6, '#7f4f24'); // wood stock
      px(ctx, 40, 40, 8, 3, '#9c6644');  // pump grip

      // Small wooden ammo rack right next to the shotgun
      const rx = 66, ry = 31, rw = 36, rh = 14;
      px(ctx, rx, ry, rw, rh, '#3d2414');       // rack dark back
      px(ctx, rx + 1, ry + 1, rw - 2, rh - 2, '#5c3820'); // rack inner wood
      px(ctx, rx - 1, ry + rh - 2, rw + 2, 3, '#8c5a2b'); // wooden shelf bottom lip
      px(ctx, rx - 1, ry - 1, rw + 2, 2, '#7f4f24');      // wooden shelf top lip

      const shells = Math.max(0, state.inventory.item_shotgun_shell || 0);
      const maxDraw = Math.min(shells, 8);
      for (let i = 0; i < maxDraw; i++) {
        const sx = rx + 3 + i * 4;
        px(ctx, sx, ry + 4, 3, 6, '#d62828');   // red shotgun shell hull
        px(ctx, sx, ry + 10, 3, 2, '#ffd166');  // brass base
      }
      ctx.fillStyle = shells > 0 ? '#ffd166' : '#ff6b6b';
      ctx.font = '6px monospace';
      ctx.fillText(`x${shells}`, rx + 1, ry - 3);
    }

    // 5. Cabin Door (Right)
    const d = HOTSPOTS.door;
    px(ctx, d.x - 2, d.y - 2, d.w + 4, d.h + 2, '#24140b');
    px(ctx, d.x, d.y, d.w, d.h, '#5c3820');
    px(ctx, d.x + 4, d.y + 4, d.w - 8, 22, '#4a2c18');
    px(ctx, d.x + 4, d.y + 32, d.w - 8, 26, '#4a2c18');
    if (state.upgrades.upg_lens) {
      px(ctx, d.x + 15, d.y + 14, 5, 5, '#ffd166');
      px(ctx, d.x + 16, d.y + 15, 3, 3, '#7ec8e3');
    }
    px(ctx, d.x + 5, d.y + 30, 4, 4, '#ffd166');

    // Cracked Door Damage
    if (dmg.doorBroken) {
      px(ctx, d.x + 7, d.y + 34, 20, 18, '#0b1429');
      px(ctx, d.x + 11, d.y + 28, 12, 26, '#0b1429');
      px(ctx, d.x + 6, d.y + 32, 6, 4, '#8c5a2b');
      px(ctx, d.x + 22, d.y + 46, 7, 4, '#8c5a2b');
      const dDrift = (tick * 2) % 18;
      px(ctx, d.x + 10 - dDrift * 0.4, d.y + 38 + (dDrift % 8), 6, 2, '#caf0f8');
    }

    // Cracked Floor Damage (right-bottom floor planks)
    if (dmg.floorBroken) {
      const bf = HOTSPOTS.brokenFloor;
      px(ctx, bf.x + 4, bf.y + 5, 52, 14, '#081b33');
      px(ctx, bf.x + 10, bf.y + 2, 38, 20, '#0b2545');
      px(ctx, bf.x + 2, bf.y + 6, 8, 4, '#7f5539');
      px(ctx, bf.x + 50, bf.y + 12, 10, 4, '#7f5539');
      px(ctx, bf.x + 14, bf.y + 18, 12, 4, '#5e3b23');
      const fWave = (tick * 1.5) % 26;
      px(ctx, bf.x + 14 + fWave, bf.y + 10, 8, 2, '#90e0ef');
      px(ctx, bf.x + 20 + ((tick + 8) % 20), bf.y + 14, 6, 2, '#caf0f8');
    }

    // 6. Fireplace (Left) — Starter Small Campfire -> Upgradeable Brick Fireplace
    const fp = HOTSPOTS.fireplace;
    if (state.upgrades.upg_fireplace) {
      px(ctx, fp.x, fp.y, fp.w, fp.h, '#6c757d');
      px(ctx, fp.x + 2, fp.y + 2, fp.w - 4, 6, '#495057');
      px(ctx, fp.x + 8, fp.y + 20, fp.w - 16, 28, '#1a1a2e');
      const fH = 12 + (Math.floor(tick / 6) % 5);
      px(ctx, fp.x + 12, fp.y + 46 - fH, 18, fH, '#e76f51');
      px(ctx, fp.x + 15, fp.y + 46 - (fH - 4), 12, fH - 4, '#f4a261');
      px(ctx, fp.x + 18, fp.y + 46 - (fH - 7), 6, Math.max(3, fH - 7), '#ffd166');
    } else {
      // Starter Small Campfire: stone ring + crossed logs + small flickering flame
      px(ctx, fp.x + 6, fp.y + 42, 30, 6, '#5c677d');
      px(ctx, fp.x + 10, fp.y + 40, 22, 6, '#33415c');
      px(ctx, fp.x + 10, fp.y + 39, 22, 4, '#5c3a21');
      px(ctx, fp.x + 13, fp.y + 37, 16, 4, '#7f4f24');
      const sH = 6 + (Math.floor(tick / 8) % 3);
      px(ctx, fp.x + 16, fp.y + 39 - sH, 10, sH, '#e76f51');
      px(ctx, fp.x + 18, fp.y + 39 - Math.max(3, sH - 2), 6, Math.max(3, sH - 2), '#f4a261');
      px(ctx, fp.x + 20, fp.y + 39 - Math.max(2, sH - 4), 2, Math.max(2, sH - 4), '#ffd166');
    }

    // 7. Ice Holes #1 - #4 + Tamed Fish-Man Helpers
    drawIceHole(ctx, HOTSPOTS.hole1, state.hiddenItems.hole1, tick, raidActive);
    const extraHoles = [
      { key: 'hole2', upg: 'upg_hole2' },
      { key: 'hole3', upg: 'upg_hole3' },
      { key: 'hole4', upg: 'upg_hole4' }
    ];
    let helpersPlaced = 0;
    extraHoles.forEach(({ key, upg }) => {
      if (!state.upgrades[upg]) return;
      const box = HOTSPOTS[key];
      drawIceHole(ctx, box, state.hiddenItems[key], tick, raidActive);
      if (helpersPlaced < (state.fishHelpers || 0)) {
        helpersPlaced++;
        if (!state.hiddenItems[key]) {
          // Cute 8-bit Tamed Fish-Man Helper fishing at this extra hole
          const hx = box.x + box.w - 6;
          const hy = box.y - 12 + (Math.floor(tick / 18) % 2);
          px(ctx, hx, hy, 8, 8, '#52b788');
          px(ctx, hx + 1, hy + 2, 2, 2, '#ffd166');
          px(ctx, hx - 1, hy + 8, 10, 8, '#2d6a4f');
          px(ctx, hx - 8, hy + 10, 9, 2, '#d4a373');
        }
      }
    });

    // Idle Fish-Man Helpers sitting on the left cabin floor waiting for extra ice holes!
    const idleHelpers = Math.min(4, Math.max(0, (state.fishHelpers || 0) - helpersPlaced));
    for (let i = 0; i < idleHelpers; i++) {
      const sx = 14 + i * 16;
      const sy = 146 + (Math.floor((tick + i * 9) / 26) % 2);
      // Sitting Fish-Man Helper (tucked legs, no fishing rod yet)
      px(ctx, sx, sy, 8, 7, '#52b788');          // head
      px(ctx, sx + 5, sy + 2, 2, 2, '#ffd166');  // eye
      px(ctx, sx - 1, sy + 7, 10, 7, '#2d6a4f'); // seated body
      px(ctx, sx + 5, sy + 12, 6, 3, '#1b4332'); // legs stretched out sitting
    }

    // 8. Exposed Gear
    drawHideableProp(ctx, HOTSPOTS.rodRack, state.hiddenItems.rodRack, raidActive, () => {
      px(ctx, 90, 56, 4, 38, '#d4a373');
      px(ctx, 98, 58, 4, 36, '#7ec8e3');
      px(ctx, 88, 70, 18, 3, '#2b190e');
    });

    drawHideableProp(ctx, HOTSPOTS.bucket, state.hiddenItems.bucket, raidActive, () => {
      px(ctx, 76, 126, 18, 16, '#8d99ae');
      px(ctx, 78, 128, 14, 12, '#6c757d');
      if (state.cooler.length > 0) {
        px(ctx, 80, 122, 6, 6, '#7ec8e3');
        px(ctx, 86, 124, 5, 5, '#b7e4c7');
      }
    });

    drawHideableProp(ctx, HOTSPOTS.baitBox, state.hiddenItems.baitBox, raidActive, () => {
      px(ctx, 236, 122, 24, 14, '#9c4a1a');
      px(ctx, 234, 120, 28, 4, '#c7692b');
      px(ctx, 244, 126, 6, 4, '#ffd166');
    });

    // 9. Player Character
    drawPlayer(ctx, 148, 82, tick);

    // 10. GIANT LEVIATHAN STEEL HOOK inside cabin during final-6-months attack!
    if (hookActive) {
      const sway = Math.round(Math.sin(tick * 0.14) * 5);
      const hx = 152 + sway;
      for (let y = 0; y < 56; y += 6) {
        px(ctx, hx - 2, y, 5, 5, y % 12 === 0 ? '#adb5bd' : '#6c757d');
      }
      px(ctx, hx - 3, 52, 7, 36, '#ced4da');
      px(ctx, hx - 22, 82, 26, 7, '#adb5bd');
      px(ctx, hx - 24, 66, 7, 22, '#ced4da');
      px(ctx, hx - 28, 64, 11, 6, '#ff4d4d');
      drawAlertBox(ctx, HOTSPOTS.giantHook, tick);
    }

    // 11. GIANT LEVIATHAN FISH CRASHING THROUGH WINDOW/WALL!
    if (crashActive) {
      const lunge = Math.round(Math.sin(tick * 0.25) * 4);
      const fx = 122 + lunge;
      const fy = 26;
      px(ctx, fx, fy + 6, 68, 36, '#102542');       // massive dark fish head
      px(ctx, fx + 6, fy, 56, 48, '#1b3b6f');       // upper/lower jaw bulk
      px(ctx, fx + 12, fy + 10, 10, 10, '#ff2a2a'); // glowing red eye
      px(ctx, fx + 15, fy + 13, 4, 4, '#ffd166');   // pupil
      // Open mouth & jagged white fangs
      px(ctx, fx + 14, fy + 28, 44, 14, '#3d0c11');
      for (let tx = 0; tx < 40; tx += 8) {
        px(ctx, fx + 16 + tx, fy + 28, 4, 5, '#f4faff');
        px(ctx, fx + 18 + tx, fy + 37, 4, 5, '#f4faff');
      }
      drawAlertBox(ctx, HOTSPOTS.giantHook, tick);
    }
  }

  function drawIceHole(ctx, box, isHidden, tick, isRaid) {
    if (isHidden) {
      px(ctx, box.x - 2, box.y - 2, box.w + 4, box.h + 4, '#8b2635');
      px(ctx, box.x + 2, box.y + 2, box.w - 4, box.h - 4, '#b54454');
      px(ctx, box.x + 6, box.y + 6, box.w - 12, box.h - 12, '#ffd166');
      return;
    }
    px(ctx, box.x - 2, box.y - 2, box.w + 4, box.h + 4, '#d8f3ff');
    px(ctx, box.x + 2, box.y + 2, box.w - 4, box.h - 4, '#1d3557');
    px(ctx, box.x + 5, box.y + 5, box.w - 10, box.h - 10, '#112240');
    const rx = box.x + 8 + (Math.floor(tick / 14) % 10);
    px(ctx, rx, box.y + 10, 8, 2, '#7ec8e3');
    if (isRaid) drawAlertBox(ctx, box, tick);
  }

  function drawHideableProp(ctx, box, isHidden, isRaid, drawFn) {
    if (isHidden) return;
    drawFn();
    if (isRaid) drawAlertBox(ctx, box, 0);
  }

  function drawAlertBox(ctx, box, tick) {
    ctx.strokeStyle = (Math.floor(tick / 6) % 2 === 0) ? '#ffd166' : '#ff4d4d';
    ctx.lineWidth = 2;
    ctx.strokeRect(box.x - 2, box.y - 2, box.w + 4, box.h + 4);
  }

  function drawPlayer(ctx, x, y, tick) {
    const bob = (Math.floor(tick / 20) % 2);
    px(ctx, x + 2, y + 26, 5, 4, '#1b1b2f');
    px(ctx, x + 9, y + 26, 5, 4, '#1b1b2f');
    px(ctx, x + 1, y + 12 + bob, 14, 14, '#2d6a4f');
    px(ctx, x + 6, y + 12 + bob, 4, 14, '#40916c');
    px(ctx, x + 3, y + 4 + bob, 10, 8, '#f1c27d');
    px(ctx, x + 5, y + 7 + bob, 2, 2, '#14182e');
    px(ctx, x + 9, y + 7 + bob, 2, 2, '#14182e');
    px(ctx, x + 2, y + bob, 12, 5, '#d62828');
    px(ctx, x + 6, y - 2 + bob, 4, 2, '#f4faff');
  }

  // =========================================================
  // UNDERWATER FISHING WINDOW (240 x 128)
  // =========================================================
  function drawFishingWindow(ctx, state, tick) {
    const f = state.fishing;

    // 1. Stepped 8-bit underwater layers
    px(ctx, 0, 0, 240, 12, '#d8f3ff');   // Ice sheet above
    px(ctx, 100, 0, 40, 12, '#2c6e91'); // Hole opening
    px(ctx, 0, 12, 240, 28, '#16426b');
    px(ctx, 0, 40, 240, 32, '#103152');
    px(ctx, 0, 72, 240, 30, '#0b223b');
    px(ctx, 0, 102, 240, 26, '#071729');

    // Sea floor rocks
    px(ctx, 0, 120, 240, 8, '#1b263b');
    px(ctx, 18, 116, 26, 6, '#2b3a55');
    px(ctx, 168, 114, 34, 8, '#2b3a55');

    // Rising ambient bubbles
    for (let i = 0; i < 6; i++) {
      const bx = (i * 41 + 16) % 228;
      const by = 122 - ((tick + i * 23) % 108);
      px(ctx, bx, by, 2, 2, '#7ec8e3');
    }

    const isFishing = state.phase === 'fishing';

    // 2. Top ice-shelf boundary line
    if (isFishing && f.stage === 'hooked') {
      for (let x = 20; x < 220; x += 10) {
        px(ctx, x, 32, 5, 1, '#5c8ab5');
      }
    }

    // 3. Background swimming fish
    if (f.swimmers) {
      f.swimmers.forEach((s) => {
        drawSwimFish(ctx, s.x, s.y, s.dir, s.color, s.size);
      });
    }

    // When idle (not fishing), keep the underwater ice hole alive without dropping the hook/line!
    if (!isFishing) {
      const ripple = Math.floor(tick / 16) % 8;
      px(ctx, 108 + ripple, 12, 16, 2, '#7ec8e3');
      return;
    }

    // 4. QTE Target Zone Circle (⊙) inside Available Area
    if (f.stage === 'hooked' && f.zone) {
      const z = f.zone;
      const inZone = f.inZone;
      const ringColor = inZone
        ? (Math.floor(tick / 4) % 2 === 0 ? '#52b788' : '#ffd166')
        : '#f4faff';
      const fillTint = inZone ? 'rgba(82, 183, 136, 0.25)' : 'rgba(224, 240, 255, 0.08)';

      // Subtle pixel fill inside target zone
      ctx.fillStyle = fillTint;
      ctx.fillRect(Math.floor(z.x - z.r + 3), Math.floor(z.y - z.r + 3), Math.floor((z.r - 3) * 2), Math.floor((z.r - 3) * 2));

      // Crisp 8-bit pixelated circle ring
      const segs = 28;
      for (let i = 0; i < segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        px(ctx, z.x + Math.cos(ang) * z.r, z.y + Math.sin(ang) * z.r, 2, 2, ringColor);
      }
      // Center dot (⊙)
      px(ctx, z.x - 1, z.y - 1, 3, 3, inZone ? '#ffd166' : '#7ec8e3');
    }

    // 5. Swaying fishing line from top ice hole to hook/fish
    const topX = 120;
    const topY = 0;
    const hookX = f.hookX;
    const hookY = f.hookY;

    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const curve = f.isPulling ? 0 : Math.sin(t * Math.PI) * f.lineSway * (f.stage === 'hooked' ? 0.25 : 1);
      const lx = topX + (hookX - topX) * t + curve;
      const ly = topY + (hookY - topY) * t;
      const lineColor = f.tension >= 70 ? '#ff3b3b' : (f.isPulling ? '#ffd166' : '#e0f0ff');
      px(ctx, lx, ly, 2, 2, lineColor);
    }

    // Hook & Bait at end of line
    px(ctx, hookX - 1, hookY, 2, 6, '#d8f3ff');
    px(ctx, hookX - 4, hookY + 5, 5, 2, '#d8f3ff');
    px(ctx, hookX - 5, hookY + 3, 2, 3, '#d8f3ff');
    if (f.stage === 'wait' && f.hasBait) {
      px(ctx, hookX - 3, hookY + 3, 4, 3, '#f28482');
    }

    // 6. Dynamic Left & Right Red Danger Zones (shrunk by Fishing Line upgrades) + Hooked Fish
    if (f.stage === 'hooked' && f.targetFish) {
      const redW = f.redZoneWidth || 32;
      const nearLeft = hookX <= redW + 8;
      const nearRight = hookX >= 240 - redW - 8;
      const blink = Math.floor(tick / 5) % 2 === 0;

      // Left red zone strip
      ctx.fillStyle = nearLeft && blink ? 'rgba(255, 59, 59, 0.45)' : 'rgba(214, 40, 40, 0.22)';
      ctx.fillRect(0, 20, redW, 108);
      for (let y = 22; y < 126; y += 10) {
        px(ctx, redW - 1, y, 2, 5, nearLeft ? '#ff3b3b' : '#b83232');
      }

      // Right red zone strip
      ctx.fillStyle = nearRight && blink ? 'rgba(255, 59, 59, 0.45)' : 'rgba(214, 40, 40, 0.22)';
      ctx.fillRect(240 - redW, 20, redW, 108);
      for (let y = 22; y < 126; y += 10) {
        px(ctx, 240 - redW - 1, y, 2, 5, nearRight ? '#ff3b3b' : '#b83232');
      }

      const dir = f.vx >= 0 ? 1 : -1;
      drawSwimFish(ctx, hookX, hookY + 3, dir, f.targetFish.color, f.targetFish.size + 1);

      // Flash feedback pixel burst on QTE Hit or Penalty
      if (f.flashTimer > 0) {
        const fc = f.flashType === 'hit' ? '#52b788' : '#ff3b3b';
        px(ctx, hookX - 12, hookY - 10, 4, 4, fc);
        px(ctx, hookX + 10, hookY - 10, 4, 4, fc);
        px(ctx, hookX - 12, hookY + 10, 4, 4, fc);
        px(ctx, hookX + 10, hookY + 10, 4, 4, fc);
      }
    }
  }

  function drawSwimFish(ctx, x, y, dir, color, size) {
    const s = Math.max(1, size);
    const bodyW = 8 * s;
    const bodyH = 4 * s;
    px(ctx, x - bodyW / 2, y - bodyH / 2, bodyW, bodyH, color);
    // Tail
    const tailX = dir > 0 ? x - bodyW / 2 - 3 * s : x + bodyW / 2;
    px(ctx, tailX, y - bodyH / 2 - 1, 3 * s, bodyH + 2, color);
    // Eye
    const eyeX = dir > 0 ? x + bodyW / 2 - 3 : x - bodyW / 2 + 1;
    px(ctx, eyeX, y - 1, 2, 2, '#14182e');
  }

  // =========================================================
  // VISITOR / WARDEN PORTRAIT (96 x 96)
  // =========================================================
  function drawPortrait(ctx, enc, tick) {
    px(ctx, 0, 0, 96, 96, '#14182e');
    px(ctx, 4, 4, 88, 88, '#1e2749');

    const isWarden = enc.kind === 'warden';
    const tells = enc.data.tells || [];
    const hasGills = tells.includes('gills');
    const hasSideBlink = tells.includes('side_blink');
    const hasDripping = tells.includes('dripping');
    const hasWebbed = tells.includes('webbed');

    const coatColor = enc.data.coat || (isWarden ? '#2b3a67' : '#6c584c');
    const hatColor = enc.data.hat || (isWarden ? '#1d2747' : '#3d405b');
    const extra = enc.data.extra || null;
    px(ctx, 18, 58, 60, 34, coatColor);
    px(ctx, 36, 58, 24, 34, isWarden ? '#1d2747' : '#2f2926');

    if (isWarden) {
      if (enc.isFish) {
        px(ctx, 24, 68, 8, 3, '#b5651d');
        px(ctx, 29, 71, 3, 7, '#b5651d');
        px(ctx, 25, 76, 5, 3, '#b5651d');
      } else {
        px(ctx, 24, 68, 10, 10, '#ffd166');
        px(ctx, 27, 71, 4, 4, '#fff3b0');
      }
    }

    px(ctx, 38, 48, 20, 12, enc.isFish ? '#c5d6b8' : '#e0ac69');
    if (hasGills) {
      const gillW = (Math.floor(tick / 14) % 2 === 0) ? 6 : 8;
      px(ctx, 36, 50, gillW, 2, '#9e2a2b');
      px(ctx, 36, 54, gillW, 2, '#9e2a2b');
      px(ctx, 54, 50, gillW, 2, '#9e2a2b');
    }

    const skin = enc.isFish ? '#d4dfc7' : '#f1c27d';
    px(ctx, 28, 18, 40, 34, skin);

    if (extra === 'fin_crest') {
      px(ctx, 43, 4, 10, 8, '#40916c');
      px(ctx, 45, 2, 6, 4, '#74c69d');
    } else if (extra === 'antennae') {
      px(ctx, 46, 5, 2, 7, '#52b788');
      px(ctx, 48, 4, 5, 2, '#52b788');
      px(ctx, 52, 5, 4, 4, (Math.floor(tick / 12) % 2 === 0) ? '#ffd166' : '#fefae0');
    }

    if (isWarden) {
      px(ctx, 24, 10, 48, 10, hatColor);
      px(ctx, 22, 18, 52, 4, '#0f1224');
      px(ctx, 44, 12, 8, 5, '#ffd166');
    } else {
      px(ctx, 26, 12, 44, 10, hatColor);
      px(ctx, 24, 19, 48, 4, '#202233');
    }

    if (extra === 'scales') {
      px(ctx, 30, 38, 3, 3, '#74c69d');
      px(ctx, 34, 41, 3, 3, '#52b788');
      px(ctx, 63, 38, 3, 3, '#74c69d');
      px(ctx, 59, 41, 3, 3, '#52b788');
    } else if (extra === 'scar') {
      px(ctx, 58, 26, 2, 10, '#9e2a2b');
      px(ctx, 56, 30, 6, 2, '#bc4749');
    }

    const blinkCycle = tick % 90;
    const isBlinking = blinkCycle > 82;
    if (isBlinking && hasSideBlink) {
      px(ctx, 34, 30, 8, 6, '#a3b18a');
      px(ctx, 54, 30, 8, 6, '#a3b18a');
      px(ctx, 38, 30, 2, 6, '#14182e');
      px(ctx, 58, 30, 2, 6, '#14182e');
    } else if (isBlinking) {
      px(ctx, 34, 33, 8, 2, '#14182e');
      px(ctx, 54, 33, 8, 2, '#14182e');
    } else {
      px(ctx, 34, 30, 8, 6, '#ffffff');
      px(ctx, 54, 30, 8, 6, '#ffffff');
      const pupilOff = enc.isFish ? 0 : 2;
      px(ctx, 34 + pupilOff, 31, 4, 4, '#14182e');
      px(ctx, 58 - pupilOff, 31, 4, 4, '#14182e');
    }

    if (extra === 'glasses') {
      px(ctx, 32, 29, 12, 1, '#1d3557');
      px(ctx, 32, 36, 12, 1, '#1d3557');
      px(ctx, 52, 29, 12, 1, '#1d3557');
      px(ctx, 52, 36, 12, 1, '#1d3557');
      px(ctx, 44, 32, 8, 2, '#1d3557');
    } else if (extra === 'visor') {
      px(ctx, 32, 29, 32, 7, 'rgba(20, 33, 61, 0.72)');
      px(ctx, 35, 31, 8, 2, '#90e0ef');
    }

    if (extra === 'mustache') {
      px(ctx, 38, 41, 20, 4, '#582f0e');
    }
    px(ctx, 40, 44, 16, 3, '#7f4f24');

    px(ctx, 64, 68, 14, 12, skin);
    if (hasWebbed) {
      px(ctx, 62, 70, 4, 8, '#84a98c');
      px(ctx, 76, 70, 4, 8, '#84a98c');
    }

    if (hasDripping) {
      const dropY = 22 + ((tick * 2) % 68);
      px(ctx, 26, dropY, 3, 5, '#7ec8e3');
      px(ctx, 68, (dropY + 30) % 88, 3, 5, '#7ec8e3');
    }
  }

  // =========================================================
  // 8-BIT ITEM & GEAR PIXEL ICONS (24 x 24)
  // =========================================================
  const TIER_PALETTE = {
    1: { main: '#b08968', hi: '#ddb892', dk: '#7f5539' },
    2: { main: '#4ea8de', hi: '#90e0ef', dk: '#1d4e89' },
    3: { main: '#f4a261', hi: '#ffd166', dk: '#9c4a1a' },
    4: { main: '#9d4edd', hi: '#e0aaff', dk: '#5a189a' }
  };

  function drawItemIcon(canvasEl, iconKey, tier = 1, customColor = null) {
    const c = canvasEl.getContext('2d');
    c.imageSmoothingEnabled = false;
    const pal = TIER_PALETTE[tier] || TIER_PALETTE[1];
    px(c, 0, 0, 24, 24, '#14182e');

    if (iconKey === 'rod') {
      for (let i = 0; i < 16; i++) {
        px(c, 4 + i, 19 - i, 2, 2, i > 11 ? pal.hi : pal.main);
      }
      px(c, 3, 19, 3, 3, pal.dk);
    } else if (iconKey === 'handle') {
      px(c, 5, 13, 14, 5, pal.main);
      px(c, 5, 12, 14, 2, pal.hi);
      px(c, 4, 12, 3, 7, pal.dk);
      px(c, 17, 12, 3, 7, pal.dk);
    } else if (iconKey === 'reel') {
      px(c, 6, 6, 12, 12, pal.main);
      px(c, 8, 8, 8, 8, '#14182e');
      px(c, 10, 10, 4, 4, pal.hi);
      px(c, 18, 10, 4, 2, pal.hi);
      px(c, 20, 8, 2, 6, pal.dk);
    } else if (iconKey === 'line') {
      px(c, 6, 5, 12, 3, pal.dk);
      px(c, 6, 16, 12, 3, pal.dk);
      px(c, 8, 8, 8, 8, pal.hi);
      px(c, 8, 10, 8, 2, pal.main);
      px(c, 8, 13, 8, 2, pal.main);
    } else if (iconKey === 'hook') {
      px(c, 13, 4, 2, 12, pal.hi);
      px(c, 8, 15, 7, 2, pal.main);
      px(c, 7, 11, 2, 5, pal.main);
      px(c, 5, 11, 3, 2, pal.hi);
      px(c, 12, 3, 4, 2, pal.dk);
    } else if (iconKey === 'bait') {
      px(c, 6, 10, 4, 4, '#f28482');
      px(c, 9, 8, 5, 4, '#f5cac3');
      px(c, 13, 11, 5, 4, '#f28482');
    } else if (iconKey === 'krill') {
      px(c, 5, 10, 10, 5, '#e63946');
      px(c, 14, 11, 4, 3, '#ff6b6b');
      px(c, 7, 15, 2, 3, '#ffccd5');
      px(c, 11, 15, 2, 3, '#ffccd5');
    } else if (iconKey === 'wood') {
      px(c, 4, 12, 16, 5, '#7f5539');
      px(c, 5, 8, 14, 5, '#b08968');
      px(c, 17, 9, 3, 3, '#ddb892');
    } else if (iconKey === 'chum') {
      px(c, 7, 6, 10, 13, '#6c757d');
      px(c, 7, 10, 10, 5, '#d62828');
      px(c, 9, 3, 2, 3, '#52b788');
      px(c, 13, 4, 2, 2, '#52b788');
    } else if (iconKey === 'shell') {
      px(c, 8, 5, 8, 11, '#d62828');
      px(c, 9, 6, 2, 9, '#ff6b6b');
      px(c, 7, 16, 10, 4, '#ffd166');
      px(c, 8, 17, 8, 2, '#b58d52');
    } else if (iconKey === 'kit') {
      px(c, 4, 7, 16, 12, '#2d6a4f');
      px(c, 8, 5, 8, 2, '#ffd166');
      px(c, 11, 10, 2, 6, '#f4faff');
      px(c, 9, 12, 6, 2, '#f4faff');
    } else if (iconKey === 'fireplace') {
      px(c, 4, 4, 16, 16, '#6c757d');
      px(c, 8, 11, 8, 9, '#14182e');
      px(c, 9, 14, 6, 6, '#e76f51');
      px(c, 10, 16, 4, 4, '#ffd166');
    } else if (iconKey === 'hole') {
      px(c, 3, 7, 18, 10, '#d8f3ff');
      px(c, 6, 9, 12, 6, '#1d3557');
      px(c, 9, 11, 5, 2, '#7ec8e3');
    } else if (iconKey === 'stash') {
      px(c, 3, 6, 18, 12, '#7f5539');
      px(c, 5, 9, 14, 6, '#352012');
      px(c, 10, 11, 4, 2, '#ffd166');
    } else if (iconKey === 'lens') {
      px(c, 6, 6, 12, 12, '#ffd166');
      px(c, 8, 8, 8, 8, '#7ec8e3');
      px(c, 9, 9, 3, 3, '#ffffff');
    } else if (iconKey === 'license' || iconKey === 'license_pro') {
      px(c, 4, 5, 16, 14, iconKey === 'license_pro' ? '#ffd166' : '#e0f0ff');
      px(c, 6, 7, 12, 3, iconKey === 'license_pro' ? '#9d4edd' : '#2d6a4f');
      px(c, 6, 12, 8, 2, '#14182e');
      px(c, 6, 15, 6, 2, '#14182e');
      px(c, 15, 13, 3, 3, '#d62828');
    } else if (iconKey === 'shotgun') {
      px(c, 3, 10, 14, 3, '#adb5bd');
      px(c, 4, 13, 10, 2, '#6c757d');
      px(c, 15, 11, 6, 4, '#8c5222');
      px(c, 18, 14, 3, 3, '#5c3210');
    } else if (iconKey === 'bread') {
      // Warm 8-bit sourdough bread loaf
      px(c, 4, 11, 16, 7, '#b07234');
      px(c, 5, 8, 14, 5, '#d99b52');
      px(c, 7, 7, 10, 2, '#f0be7a');
      px(c, 5, 16, 14, 2, '#7f4f24');
      // Diagonal crust score lines
      px(c, 8, 9, 2, 3, '#8c5222');
      px(c, 12, 9, 2, 3, '#8c5222');
      px(c, 16, 10, 2, 2, '#8c5222');
    } else if (iconKey === 'jacket') {
      // Puffy 8-bit arctic down jacket with fur hood & quilted baffles
      px(c, 7, 3, 10, 4, '#f4faff');        // fur hood trim
      px(c, 8, 4, 8, 3, '#14182e');         // hood opening
      px(c, 6, 7, 12, 13, '#e63946');       // puffer torso
      px(c, 3, 8, 4, 9, '#d62828');         // left sleeve
      px(c, 17, 8, 4, 9, '#d62828');        // right sleeve
      px(c, 3, 16, 4, 2, '#2b2d42');        // left cuff
      px(c, 17, 16, 4, 2, '#2b2d42');       // right cuff
      px(c, 6, 11, 12, 1, '#9e1b1b');       // quilted baffle 1
      px(c, 6, 15, 12, 1, '#9e1b1b');       // quilted baffle 2
      px(c, 11, 7, 2, 13, '#ffd166');       // center zipper
    } else if (iconKey === 'fish') {
      const fc = customColor || '#4895ef';
      px(c, 7, 8, 11, 8, fc);
      px(c, 3, 7, 4, 4, fc);
      px(c, 3, 13, 4, 4, fc);
      px(c, 15, 10, 2, 2, '#14182e');
    }
  }

  // =========================================================
  // 8-BIT PIXEL FISHING ROD DIAGRAM WITH 4 ARROWS (220 x 150)
  // =========================================================
  function drawRodDiagram(canvasEl, tiers, selectedSlot) {
    const c = canvasEl.getContext('2d');
    c.imageSmoothingEnabled = false;
    px(c, 0, 0, 220, 150, '#14182e');

    const pRod = TIER_PALETTE[tiers.rodBlanks] || TIER_PALETTE[1];
    const pRel = TIER_PALETTE[tiers.reels] || TIER_PALETTE[1];
    const pLin = TIER_PALETTE[tiers.lines] || TIER_PALETTE[1];
    const pHok = TIER_PALETTE[tiers.hooks] || TIER_PALETTE[1];

    // 1. Diagonal 8-bit Rod Blank (bottom-left to top-right)
    for (let i = 0; i < 74; i++) {
      px(c, 50 + i, 122 - i, 4, 4, i > 46 ? pRod.hi : pRod.main);
    }
    // Simple fixed butt grip at base of rod
    for (let i = 0; i < 14; i++) {
      px(c, 42 + i, 130 - i, 6, 6, i % 4 === 0 ? '#5c3a1a' : '#8c5a2b');
    }
    // 2. Reel mounted near lower rod
    px(c, 64, 108, 14, 14, pRel.main);
    px(c, 67, 111, 8, 8, '#14182e');
    px(c, 69, 113, 4, 4, pRel.hi);
    px(c, 78, 114, 5, 3, pRel.hi);
    // 3. Fishing Line hanging down from rod tip
    for (let y = 48; y <= 110; y += 3) {
      px(c, 126, y, 2, 3, pLin.hi);
    }
    // 4. Hook at end of line
    px(c, 126, 112, 2, 11, pHok.hi);
    px(c, 120, 121, 8, 2, pHok.main);
    px(c, 120, 117, 2, 5, pHok.main);
    px(c, 118, 117, 3, 2, pHok.hi);

    // Draw 4 crisp pixel arrows pointing to each functional part
    function drawArrow(x1, y1, x2, y2, active) {
      const col = active ? '#ffd166' : '#7ec8e3';
      const steps = 18;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        px(c, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 2, 2, col);
      }
      px(c, x2 - 2, y2 - 2, 5, 5, col);
    }

    drawArrow(84, 24, 102, 66, selectedSlot === 'rodBlanks');  // Rod Blank (QTE Size)
    drawArrow(166, 74, 131, 78, selectedSlot === 'lines');     // Fishing Line (Red Zone)
    drawArrow(166, 122, 131, 120, selectedSlot === 'hooks');   // Hook (Fish Speed)
    drawArrow(36, 94, 65, 112, selectedSlot === 'reels');      // Reel (Pull Control)

    c.font = '8px monospace';
    const drawTag = (txt, x, y, active) => {
      c.fillStyle = active ? '#ffd166' : '#e0f0ff';
      c.fillText(txt, x, y);
    };
    drawTag(`ROD LV.${tiers.rodBlanks}`, 52, 18, selectedSlot === 'rodBlanks');
    drawTag(`LINE LV.${tiers.lines}`, 152, 68, selectedSlot === 'lines');
    drawTag(`HOOK LV.${tiers.hooks}`, 152, 134, selectedSlot === 'hooks');
    drawTag(`REEL LV.${tiers.reels}`, 6, 88, selectedSlot === 'reels');
  }

  function drawTitleArt(titleCanvas, tick) {
    if (!titleCanvas) return;
    const c = titleCanvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    const W = titleCanvas.width;
    const H = titleCanvas.height;

    // Night sky + subtle aurora bands
    px(c, 0, 0, W, 46, '#0b1429');
    px(c, 0, 0, W, 18, '#101d3b');
    const aurShift = Math.sin(tick * 0.03) * 8;
    px(c, 18 + aurShift, 6, 74, 4, 'rgba(82, 183, 136, 0.35)');
    px(c, 34 + aurShift, 10, 56, 3, 'rgba(126, 200, 227, 0.3)');
    px(c, 175 - aurShift, 8, 68, 4, 'rgba(82, 183, 136, 0.3)');

    // Twinkling stars & crescent moon
    const stars = [[16, 8], [48, 14], [92, 6], [134, 12], [182, 7], [218, 15], [254, 9], [266, 20]];
    stars.forEach(([sx, sy], i) => {
      if ((Math.floor(tick / 15) + i) % 3 !== 0) px(c, sx, sy, 2, 2, '#e0f0ff');
    });
    px(c, 236, 8, 10, 10, '#ffd166');
    px(c, 240, 8, 8, 8, '#101d3b');

    // Distant snow mountains
    for (let i = 0; i < 16; i++) {
      px(c, 10 + i * 2, 42 - i, 32 - i * 2, 2, '#1f3057');
      px(c, 198 + i * 2, 42 - i, 36 - i * 2, 2, '#1f3057');
    }
    px(c, 22, 26, 8, 5, '#d8f3ff');
    px(c, 212, 26, 10, 5, '#d8f3ff');

    // Frozen ice shelf surface
    px(c, 0, 42, W, 6, '#d8f3ff');
    px(c, 0, 48, W, 5, '#90e0ef');

    // Cozy 8-bit ice cabin sitting on the ice (center-left)
    const cx = 104, cy = 17;
    px(c, cx, cy + 8, 44, 18, '#6f4518');        // cabin walls
    px(c, cx + 2, cy + 10, 40, 14, '#8b5a2b');   // log planks
    px(c, cx - 4, cy + 5, 52, 5, '#d8f3ff');     // snowy roof
    px(c, cx + 2, cy + 1, 40, 5, '#f4faff');     // roof peak snow
    px(c, cx + 32, cy - 3, 6, 8, '#6c757d');     // chimney
    // Chimney smoke puffs
    const sm = (tick * 0.25) % 10;
    px(c, cx + 34, cy - 6 - sm, 4, 3, 'rgba(224,240,255,0.65)');
    px(c, cx + 37, cy - 11 - sm * 0.6, 3, 3, 'rgba(224,240,255,0.4)');
    // Warm glowing window + door
    px(c, cx + 6, cy + 13, 10, 8, '#ffd166');
    px(c, cx + 10, cy + 13, 2, 8, '#5c3820');
    px(c, cx + 6, cy + 16, 10, 2, '#5c3820');
    px(c, cx + 26, cy + 12, 10, 14, '#4a2c18');
    px(c, cx + 28, cy + 19, 2, 2, '#ffd166');

    // Underwater cross-section below the ice
    px(c, 0, 53, W, H - 53, '#0b2545');
    px(c, 0, 68, W, H - 68, '#071930');

    // Ice hole & dangling fishing line + hook
    px(c, 122, 44, 14, 9, '#0b2545');
    const sway = Math.sin(tick * 0.06) * 2;
    for (let y = 46; y < 68; y += 2) {
      px(c, 129 + sway * ((y - 46) / 22), y, 1, 2, '#e0f0ff');
    }
    px(c, 128 + sway, 68, 3, 3, '#ffd166'); // glowing bait/hook

    // Colorful pixel fish swimming under the ice
    const demoFish = [
      { speed: 0.45, y: 58, col: '#52b788', w: 9, dir: 1, off: 20 },
      { speed: 0.62, y: 66, col: '#4cc9f0', w: 11, dir: -1, off: 160 },
      { speed: 0.38, y: 61, col: '#ffd166', w: 10, dir: 1, off: 220 },
      { speed: 0.52, y: 74, col: '#ff006e', w: 12, dir: -1, off: 85 }
    ];
    demoFish.forEach((f) => {
      let fx = (f.off + tick * f.speed * f.dir) % (W + 30);
      if (fx < -15) fx += W + 30;
      px(c, fx, f.y, f.w, 5, f.col);
      px(c, f.dir > 0 ? fx - 3 : fx + f.w, f.y + 1, 3, 3, f.col);
      px(c, f.dir > 0 ? fx + f.w - 3 : fx + 1, f.y + 1, 2, 2, '#090b16');
    });

    // Lurking Giant Leviathan silhouette in the deep
    const lx = ((tick * 0.35) % (W + 90)) - 55;
    const ly = 73 + Math.sin(tick * 0.05) * 2;
    px(c, lx, ly, 36, 9, '#040c18');
    px(c, lx + 5, ly - 2, 24, 12, '#040c18');
    px(c, lx - 10, ly - 1, 10, 10, '#091529');
    px(c, lx + 28, ly + 2, 3, 3, '#ff4d4d'); // glowing red eye

    // Falling pixel snow
    for (let i = 0; i < 16; i++) {
      const sx = (i * 23 + Math.floor(tick * 0.2)) % W;
      const sy = (i * 11 + Math.floor(tick * 0.45)) % 44;
      px(c, sx, sy, 2, 2, '#ffffff');
    }
  }

  return { HOTSPOTS, drawCabin, drawFishingWindow, drawPortrait, drawItemIcon, drawRodDiagram, drawTitleArt };
})();
