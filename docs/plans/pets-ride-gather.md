# Pet gather job + riding (mounts)
Contracts:
- JOBS gets 'gather' (JOBN '채집'). PETWORK handles job 'gather': hand-pickable objects in base zone (berry bush, pebble, driftwood, shell, fiber grass, mushroom...) -> chest. Same rules as player hand-pick (respawn via L.resp).
- PETS.mountOf(sp) -> {kind:'ground'|'swim'|'fly', spd, h} or null. Mount list (by name):
  ground: 별빛 사슴, 서리 늑대, 그림자 표범, 갈기 사자, 유니콘, 오로라 순록
  swim (water+land): 해룡 새끼, 고대 거북
  fly: 보라 비룡, 고대 용, 불사조, 태초의 새
- Legendary fliers (고대 용, 불사조, 태초의 새) + 오로라 순록: capturable ONLY with new top net, very low chance, mount-only (no jobs, no stationing). Must actually be encounterable as world entities.
- MOUNT API (js/mount.js): MOUNT.can(pet), MOUNT.ride(petId), MOUNT.off(), MOUNT.on (bool), MOUNT.tick(dt), MOUNT.draw hooks. Rider must have that pet following. No riding underground (auto off) or in NET.room. Fly ignores water/obstacles, cannot dismount on blocked tile (find nearest walkable). No tool use while riding.
Ownership: M1 js/petwork.js; M2 js/mount.js + hooks in main.js/game.js/render.js/index.html; M3 js/pets.js + js/data.js (net recipe) + js/life.js spawn only if needed. petui.js/css/pets.css/style.css are busy (U1/U4) -> ride button in pets panel added later by integrator via MOUNT API.
