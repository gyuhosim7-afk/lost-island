# 펫 거점 코드 리뷰 (읽기 전용 리뷰, 코드 수정 없음)

Verified = reproduced with Playwright on :8130; Read = by code reading.

## BLOCKER / MAJOR

1. **MAJOR (verified) - food is consumed twice per meal.** js/base.js:47-50 `BASE.takeFood()` already removes 1 item (`this.take(best,1)`), and js/pets.js:81-83 then calls `BASE.take(id,1)` again. Repro: 4 berries, pet full=30 -> 2 berries left, pet only +12. With exactly 1 berry: the berry vanishes and the pet gets nothing (`got==0`), so the pet stays hungry and burns the whole stock. Fix: either make takeFood non-consuming (return id only, matches plan contract "returns an id") or drop the second take in pets.js and use the returned id.

2. **MAJOR (verified) - PETWORK clock freezes when the first stationed pet is hungry.** js/petwork.js:98 advances `this.clk` / rebuildClaims only when `first===p` (first pet with `base`), but js/pets.js:155 skips `PETWORK.tick` for hungry pets. Repro: pet_0 full=0, pet_1 working: `PETWORK.clk` stayed 0.1667 over 20s. Effects: target cache (scan) never refreshes (regrown trees/new crops never found), `bad` blacklist never expires, claims never rebuilt (stale claims of the hungry pet block its tree forever). Fix: advance clk/claims in `petsTick` once per frame (e.g. `PETWORK.frame(dt)` before the loop), not inside the per-pet tick.

3. **MAJOR (verified) - open panels jump/reset every time a pet deposits/eats, base panel unusable while pets work.** `BASE.add/take` call `UI.dirty()` unconditionally (base.js:44-45) and `PETUI.sync` re-dirties on every progress/state change (petui.js:198); `renderPanel` only restores scroll when `UI.keepScroll` (ui.js:45). Repro: 3 working pets, base panel scrolled to 150-300 -> scrollTop back to 0 within 500 ms, repeatedly (chest and the order list live below the fold on 1366x768 and tablets). Also any other open tab (inv/craft/dex) is re-rendered on each deposit and a click that straddles a re-render is lost. Fix: `BASE.add/take` should `UI.dirty()` only if `UI.tab=='base'||(UI.tab=='store'&&UI.st.store===core)`; in `PETUI.sync` set `UI.keepScroll=true` before `UI.dirty()`; keep progress bars updated by direct DOM writes (there is already `data-live`) instead of full re-render.

4. **MAJOR (Read) - multiplayer: every client simulates the same pets and overwrites the shared chest.** G.pets is not synced by net.js (no `pets` message), but a room save (`room:CODE`) contains G.pets, so each client that loads it runs PETWORK on its own copy. Tree/farm changes sync through the obj/farm diff, but the chest syncs as a whole-building replacement (`netDiff` -> `{t:'bld',b}`, net.js:56/74, sig = JSON of entire chest): last writer wins, so two clients both chopping/depositing lose or duplicate items; other players never see the pets. Also net.js:56 swaps `G.blds[i]` for a new object, so `UI.st.store` (set in petui.js:116 render) can point to a stale chest -> take from stale copy = item duplication until next render. Fix: only the room leader ticks base pets (`if(NET.room&&!NET.leader)` skip PETWORK.tick and skip hunger), or disable stationing in rooms with a toast; re-resolve `UI.st.store=BASE.core()` inside `UI.transfer` for tab 'base'.

5. **MAJOR (UX, verified) - no way to put a chosen item into the chest.** Base panel shows only the chest grid; the only deposit path is "가방 물건 넣기" (ui.js `putall`, ui.js:83) which dumps every non-tool item in the bag (food, quest items, potions, gems) with no confirm. Players must put seeds/food in to make farming/hunger work. Fix: show the player's bag grid beside the chest (like P_store) so clicking a bag slot calls `transfer('p',i)` (already wired for tab 'base' at ui.js:50), and drop or confirm `putall`.

6. **MAJOR (verified) - freshness laundering via the carry job.** js/petwork.js:183 `BASE.add(d.id,d.n)` drops the drop's `f` (freshness). Repro: dropped berries with f=0.05 -> chest stack f=1. A player can drop nearly-rotten food in the zone and get it back fresh. Fix: `BASE.add(d.id,d.n,d.f)`; deposit() likewise should pass `f` for ground-spilled items (it pushes `f:undefined`, fine for fresh goods).

7. **MAJOR (verified) - full chest: pets keep working and spill items on the floor; spilled items are lost on save/reload.** deposit() (petwork.js:41-43) pushes to `RT.drops`, which is not serialized (serialize() = G + layers only) and never expires. Repro: 48 full slots, wood pet 400 s: 13 drop entries and the pet keeps felling trees. The forest is consumed and the loot is lost on reload; unbounded RT.drops growth also costs render time (one `ents.push` per drop per frame). Fix: when `cur.full` is set, stop picking new work orders that produce items (only allow `carry`/idle) until holdT expires and chest has room; cap spills (e.g. refuse chop when `BASE.free()==0`).

8. **MAJOR (Read) - pets walk through everything while the player is underground.** petwork.js:26 uses `moveEnt` only when `G.lk=='s'`; otherwise `p.x+=vx` with no collision and `c.stuck` never increments. A cave/dungeon visit lets pets cross water/walls to reach targets and end up inside obstacles; `near()` also false so no feedback. Fix: run collision against the surface layer explicitly (boxFree uses curL()), or freeze base pets (skip work, keep timers) while `G.lk!='s'`.

## MINOR

9. **minor (Read) - unstationing does not make pets follow.** base.js:57-58 sets `base=false` but leaves `follow=false`; same in `onRemove` (base.js:64-66, game.js removeBld). Plan says they "return to follow". Pets just stand where they were ("대기 위치 유지"). Fix: set `p.follow=true`.

10. **minor (Read) - farm watering is a free 30% speed-up the player cannot get.** petwork.js:178 `f.t+=stages[st]*.3` once per stage (no water source needed). Pets farm ~30% faster than the player on the same plot, ignoring rain bonus rules. Acceptable if documented; otherwise require a water bottle item from the chest.

11. **minor (Read) - skipped hitObj side effects.** Pets bypass `mineRough`, `rareGem('bigtree')`, `crackwall`/`digspot` special-cases (life.js:102-117) and `discover()` for crafted collectibles (game.js craft). Only a loss of bonus loot (not an exploit), but `rareGem` skipping means big trees are strictly worse for pets; document or exclude `bigtree`.

12. **minor (Read) - hungry pet keeps stale `cur`.** pets.js:155 skips PETWORK.tick for hungry pets so `reset()` is not called (that branch in petwork.js:103 is unreachable); claim and `cur.ph=='work'` stay. Folded into #2.

13. **minor (Read) - `p.bob` is written but never read** (no render use). Dead field saved into every pet; remove or apply it in render.js.

14. **minor (Read) - hunger balance.** 3 full/min working, +max(8,hun*1.5) per item => about 1 food per ~3 min per working pet; 8 pets ~ 160 food/hour. takeFood eats cheapest safe food first, but will eat any `food` item (cooked dishes, fish) and, last, unsafe/poisoned ones; harvest from pet-grown crops is eaten too. Hunger is real-time while the player sleeping skips time 22-32x (pets get no catch-up; they idle but farms grow 32x) - consistent but pets contribute almost nothing during sleep skips. 8 pets at Lv20 (speed 1.3x, tier 3) is strong for wood/stone but bounded by walking at ~0.6 tile/s * mul; I would not nerf, but cap exp farming (orders give exp 2 per craft; cheap recipes level pets fast).

15. **minor (Read) - messages mix 존댓말 and 반말.** base.js toasts use 합니다체 ("재료가 부족합니다"), petwork.js/petui.js use 반말 ("주문이 너무 많다.", "거점 핵심이 없다"). Pick one (existing game toasts are 합니다체; legacy pets.js was 반말). Labels should not end with a period (DESIGN.md): "작업 주문" copy OK, hint paragraphs fine.

16. **minor (verified) - touch targets <32px.** `.mini` buttons ("가방 물건 넣기" 28px, "모두 꺼내기" 28px, "거점에서 해제", "야생으로 돌려보내기", "따라오기", "+1/+5", "취소") measure 28px high at 1366, 820 and 667 widths; DESIGN.md requires >=32px. Add `button.mini{min-height:32px}` in pets.css.

17. **minor (Read) - DESIGN nits.** `●` characters used as aptitude dots in P_pets (petui.js:155) instead of the pixel pips used in the base panel; bubble "full" edge `#d8a838` and hunger bar mid `#d8a838` sit very close to accent gold `#f0c048` (accent is focus/selection only); `.pbar` uses 3px outer shadow (off the 2px grid). `.bstate` is `margin-left:auto` so the state label floats far from the name on wide panels.

18. **minor (Read) - perf is fine but wasteful.** 8 pets for 120 s of sim: 0.017 ms/frame (verified). `PETUI.drawWorld` 0.2 ms/frame with 300 buildings but calls `BASE.inZone` (-> `core()` linear scan of G.blds) ~1800 times per frame while the base tab is open or placing; cache `z` once (`zoneInfo` already has x,y,r). `PETS.apt()` copies an object on every call and `PETWORK.jobsFor/spd` call it several times per 0.5 s scan per pet; return the cached object (freeze it). `bldSig` in net.js stringifies the 48-slot chest every 0.5 s for every client.

19. **minor (Read) - `PETWORK._cid` restarts at 0 on page reload** while ground drops are not saved, so no collision today; if drops ever become persistent, cids would collide. Also `UI.dirty()` is called inside BASE.add/take for every item of a harvest (3-4 calls per chop).

## Checked, no problem found

- Resource conservation: wood/mine drops use the same drop tables and `hits` as `hitObj`; crops use the same yield/seed tables as `harvestFarm` (no seed duplication beyond what the player gets); crafting consumes inputs (`takeIns`) only at completion and re-checks `has`, second pet on the same order stops once `o.done>=o.n`; cancelling an order mid-craft consumes nothing; chest overflow spills items but does not delete them.
- Core placement limits (canPlace), move mode keeps chest/level (`placeBld` moved path does not call removeBld), demolish returns the chest via `INV.add(...,true)` (verified: 48 stacks returned, overflow dropped on floor) and resets all stationed pets.
- Old save compatibility: `task` -> `job` migration, missing fields filled by `PETS.fix`, `p.cur` is JSON/structured-clone safe (saved and reloaded in test), buildings without `data.level` handled by `BASE.level()`.
- XSS: pet names are escaped with `esc()` everywhere in petui.js and in toasts (`UI.toast` escapes); a name of `<img onerror>` rendered as text (verified). `p.id` is generated, not user input.
- H key: no existing KeyH binding (only TABKEY entry added in main.js:15); input in `INPUT` elements is ignored.
- Console: 0 errors in all test runs; `PETWORK.tick` wraps `_tick` in try/catch (game loop safe), `drawWorld`/`bubble` also swallow errors.
