  // ==== Zero-g zone and teleporters.
  // ---- Zero-g: the road ends and the ship floats on through an asteroid field. Throttle runs by itself in there;
  // up/down (▲▼, W/S) float the ship up and down instead. Rocks can be dodged sideways, over or under, or shot.
  const ZEROG_START = 380, ZEROG_LEN = 90, ZEROG_TOP = 2600, ZEROG_EXIT = 14;
  const ZEROG_ROCK_LANES = [-.4, .45, 0, -.55, .3, .6, -.2, .1, -.5, .5, 0], ZEROG_ROCK_ALTS = [300, 1400, 2200, 900, 300, 2000, 1500, 600, 2300, 1100, 400];
  let zeroAlt = 0, zeroV = 0, zeroG = null; // zeroG: { hits, broken: Set of rock ids, lap } while in or near a zone
  const floatingAt = seg => !!(seg && seg.zerog && seg.zerog.k >= 0 && seg.zerog.k < seg.zerog.len);
  function updateZeroG(dt, seg, track, lift) {
    const z = seg.zerog, p = distance + 1050, lapId = Math.floor(p / LENGTH);
    if (!z || z.k >= z.len) {
      zeroAlt = Math.max(0, zeroAlt - dt * 5000); zeroV = 0;
      if (zeroG && !zeroG.done && z) {
        zeroG.done = true;
        if (!zeroG.hits) { energy = Math.min(100, energy + 20); showMessage('CLEAN FLIGHT!  +20 BOOST', 1.2); unlockAchievement('zerog'); playToneSweep(500, 1300, .4, 'sine', .07); }
      }
      if (!z) zeroG = null;
      return false;
    }
    if (!zeroG || zeroG.lap !== lapId) {
      zeroG = { hits: 0, broken: new Set(), lap: lapId, done: false };
      showMessage('ZERO-G AHEAD  /  ▲▼ TO FLOAT', 1.6); robotSay('Zero gravity!', 'zero-g'); playToneSweep(300, 900, .8, 'sine', .05);
    }
    if (z.k < 0) return false;
    if (z.k < z.len - ZEROG_EXIT) {
      zeroV += lift * 10000 * dt + Math.sin(time * 1.7) * 160 * dt; zeroV *= Math.pow(.05, dt);
      zeroAlt += zeroV * dt;
      if (zeroAlt < 0 || zeroAlt > ZEROG_TOP) { zeroAlt = clamp(zeroAlt, 0, ZEROG_TOP); zeroV = 0; }
    } else { zeroAlt = lerp(zeroAlt, 0, Math.min(1, dt * 3.5)); zeroV = 0; playerX = lerp(playerX, clamp(playerX, -.8 * track.width, .8 * track.width), Math.min(1, dt * 12)); }
    playerX = clamp(playerX, -1.15 * track.width, 1.15 * track.width);
    const rock = z.rock;
    if (rock && !zeroG.broken.has(rock.id) && Math.abs(playerX - rock.lane * track.width) < .3 * track.width && Math.abs(zeroAlt - rock.alt) < 520) {
      zeroG.broken.add(rock.id); zeroG.hits++; speed *= .7; buzz(70);
      createExplosion(p + 150, rock.lane * track.width, '#b9a7d8', .8); playImpactSound(1);
      showMessage('ASTEROID!  ' + shieldText(12), 1);
      if (damageShield(12)) return true;
    }
    return false;
  }
  // Laser: the nearest rock ahead in line with the ship.
  function hitAsteroid() {
    if (!zeroG) return false;
    const track = tracks[trackIndex], from = Math.floor(mod(distance + 1050, LENGTH) / SEG);
    for (let n = 1; n < 30; n++) {
      const s = segments[mod(from + n, COUNT)], rock = s.zerog && s.zerog.rock;
      if (!rock || zeroG.broken.has(rock.id) || Math.abs(rock.lane * track.width - playerX) > .35 * track.width || Math.abs(rock.alt - zeroAlt) > 800) continue;
      if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
      const at = distance + 1050 + n * SEG;
      laserShots.push({ distance: at, lane: rock.lane * track.width, air: true, color: track.second, mega: hyper(), started: time, duration: .2, x: W * .5, y: H * .79 });
      zeroG.broken.add(rock.id); createExplosion(at, rock.lane * track.width, '#b9a7d8', .9); playLaserSound(); playExplosionSound(.8);
      showMessage('ASTEROID BLASTED', .6); return true;
    }
    return false;
  }
  // ---- Teleporters: two portals across the road. One warps you far ahead, the other is a trap that throws you back
  // (which one changes every lap; the trap flickers red now and then, if you look closely).
  const TELEPORT_SEG = 80, TELEPORT_LANES = [-.45, .45], WARP_AHEAD = 90, TRAP_BACK = 45;
  let teleportsUsed = new Set(), warpFx = null;
  const trapSide = (index, lapId) => random(index * 7 + lapId * 13 + trackIndex * 3) < .5 ? 0 : 1;
  function updateTeleport(seg, track) {
    const p = distance + 1050, lapId = Math.floor(p / LENGTH), tp = seg.teleport;
    if (!tp) return false;
    const id = lapId * COUNT + tp.index;
    if (tp.k === -4 && !teleportsUsed.has(id) && !teleportsUsed.has('msg' + id)) { teleportsUsed.add('msg' + id); showMessage('TELEPORTERS  /  ONE OF THEM IS A TRAP', 1.4); robotSay('Choose a portal!', 'teleport'); }
    if (tp.k !== 0 || teleportsUsed.has(id) || jumpHeight > 90) return false;
    const lane = playerX / track.width, side = TELEPORT_LANES.findIndex(l => Math.abs(lane - l) < .3);
    if (side < 0) return false;
    teleportsUsed.add(id);
    const trap = side === trapSide(tp.index, lapId);
    distance += (trap ? -TRAP_BACK : WARP_AHEAD) * SEG;
    // Never land inside a tube, looping, fork, zero-g zone or on a bridge (custom tracks can put one anywhere).
    for (let n = 0; n < COUNT; n++) { const s = segments[Math.floor(mod(distance + 1050, LENGTH) / SEG)]; if (!(s.tube || s.loop || s.fork || s.zerog || s.collapse || s.teleport)) break; distance += SEG; }
    position = mod(distance, LENGTH);
    playerX = 0; raceInvulnUntil = Math.max(raceInvulnUntil, time + .8); warpFx = { at: time, trap };
    screenFlash = 1; buzz(trap ? [60, 40, 60] : 40);
    if (trap) { speed *= .5; showMessage('TRAP PORTAL!  THROWN BACK', 1.3); playToneSweep(900, 80, .7, 'sawtooth', .08); }
    else { showMessage('WARP!  JUMPED AHEAD', 1.2); playToneSweep(200, 2400, .5, 'sine', .08); playNoiseBurst(.3, .06, 4000, 900); }
    return false;
  }
