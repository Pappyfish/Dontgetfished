# Don'tGetFished — Game Design Document (v1)

> **Platform**: Web (HTML5 Canvas + Vanilla JS, runs directly via `index.html`)  
> **Display Language**: English  
> **Visual Style**: Pure 8-Bit Retro Pixel Art (`320×180` stage, `96×96` animated portraits, 8-bit Web Audio SFX)  
> **Goal**: Survive **2 Full Years (24 Months: Year 1 JAN – Year 2 DEC)**

## Core Systems (v1)
1. **Modular Fishing Rig (`js/data.js`)**: Mix & match Rods, Reels/Pulleys, Lines, and Baits. Kept intentionally lean and data-driven for easy expansion of tiers, categories, and special items.
2. **Cabin Upgrades**: Brick Fireplace (unlocks grilling + slows cold loss), Second Ice Hole (passive auto-catch each month, but must hide BOTH holes during raids), Loose Floorboard (+3.5s hide time), Brass Peephole (body temperature scan on visitors/wardens).
3. **Fishing, Selling & Grilling**: Interactive 8-bit tension/reel minigame; sell fish for cash or grill at the fireplace for warmth, stamina, and species buffs.
4. **Closed Season (`MAR – OCT`) — Warden Raid + Fish-Man Warden Gambit**:
   - Hide exposed gear & ice holes before the countdown ends.
   - Inspectors may be **Real Human Wardens** OR **Fish-Men disguised as Wardens**.
   - **Fish-Man Warden**: Open the **Bait Box** or use a **Special Item** (`Stink Chum Can`) to distract/drive them off. Letting them inspect you triggers `YOU GOT FISHED`.
   - **Real Human Warden**: Let them inspect your clean cabin. Mistaking a real Warden for a Fish-Man and opening the Bait Box results in immediate arrest (`BUSTED BY THE WARDENS`).
5. **Fishing Season (`NOV – FEB`) — Doorstep Fish Buyers**:
   - Inspect visitor portrait tells (gills, sideways blink, dripping water, webbed fingers), speech coherence, and payment method to distinguish Human Buyers from Fish Impostors.
6. **Endings**: `SURVIVED 2 YEARS!`, `YOU GOT FISHED`, `BUSTED BY THE WARDENS`, `FROZEN SOLID`.
