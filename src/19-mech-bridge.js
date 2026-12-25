  // ==== Collapsing bridge and the giant mech.
  // ---- The collapsing bridge: a stretch of road on pillars. As you drive onto it, it starts breaking away right behind
  // you, faster and faster. Keep your speed up (or boost): if the collapse catches the ship, it falls with the road.
  const COLLAPSE_AT = .17, COLLAPSE_LEN = 150;
  let collapse = null; // { active, front (track distance of the break), lapBase, started, done }
  function collapseZoneAt(seg) { return seg && seg.collapse; }
  function updateCollapse(dt, seg, track) {
    const p = distance + 1050, z = collapseZoneAt(seg);
    if (collapse && !collapse.active && (!z || (collapse.done && z.k < 0))) collapse = null;
    if (z && z.k < 0 && !collapse) { collapse = { active: false, warned: true }; showMessage("UNSTABLE BRIDGE  /  DON'T SLOW DOWN!", 1.5); robotSay('Unstable bridge!', 'bridge'); playToneSweep(180, 90, .6, 'sawtooth', .06); }
    if (z && z.k >= 0 && collapse && !collapse.active && !collapse.done) {
      collapse.active = true; collapse.started = time; collapse.lapBase = Math.floor(p / LENGTH) * LENGTH;
      collapse.front = p - 900; collapse.end = collapse.lapBase + (seg.index - z.k + z.len) * SEG;
      playNoiseBurst(1.2, .2, 300, 40); shake = Math.max(shake, .6);
    }
    if (!collapse || !collapse.active) return false;
    const t = time - collapse.started;
    collapse.speed = 9600 + 700 * t; collapse.front = Math.min(collapse.end, collapse.front + collapse.speed * dt);
    const gap = p - collapse.front;
    if (gap < 1600) { shake = Math.max(shake, .25 + (1600 - gap) / 1600 * .6); if (Math.random() < dt * 8) playNoiseBurst(.25, .05, 220, 50); }
    if (collapse.front >= collapse.end) { collapse.active = false; collapse.done = true; return false; }
    if (gap < 60 && jumpHeight < 90) {
      // Caught: the ship drops with the road and is put back down past the bridge.
      collapse.active = false; collapse.done = true;
      createExplosion(distance + 1300, playerX, '#ff7a2a', 1.2); playExplosionSound(1.6); buzz([80, 40, 120]);
      showMessage('THE BRIDGE COLLAPSED!  ' + shieldText(20), 1.4);
      if (damageShield(20)) return true;
      distance = collapse.end - 1050 + 600; position = mod(distance, LENGTH); speed = 6500; playerX = 0; raceInvulnUntil = Math.max(raceInvulnUntil, time + 1.2);
    }
    return false;
  }
  // How long ago a bridge segment broke away (-1: still standing).
  function collapseFall(s) {
    if (!collapse || !collapse.started || !s.collapse || s.collapse.k < 0) return -1;
    const back = collapse.front - (collapse.lapBase + (s.index + 1) * SEG);
    return back > 0 ? back / 10000 : -1;
  }
  // ---- The giant mech: once in a while a building-sized robot stomps along beside the track, keeping pace. It raises a
  // fist over your lane (a red target on the road), then slams it down and leaves a burning crater. Shoot the raised
  // arm three times to blow it off; without arms it topples over in a chain of explosions.
  const MECH_AHEAD = 6800, MECH_REACH = 2000, MECH_ARM_HP = 3, MECH_STAY = 30;
  let mech = null, craters = [], mechNextAt = 0;
  function startMech() {
    mech = { side: Math.random() < .5 ? -1 : 1, started: time, phase: 'arrive', t: 0, gap: 18000, arms: [MECH_ARM_HP, MECH_ARM_HP], arm: 0, lane: 0, dying: 0, leaving: 0 };
    showMessage('GIANT MECH!  DODGE ITS FIST  /  SHOOT THE RAISED ARM', 2); robotSay('Giant mech incoming!', 'giant-mech'); playToneSweep(90, 40, 1.4, 'sawtooth', .1); shake = Math.max(shake, .8);
  }
  function mechBlocked(seg) { return !!(seg.tube || seg.loop || seg.fork || seg.collapse || seg.zerog || boss || tboss); }
  function updateMech(dt, seg, track) {
    const w = track.width, p = distance + 1050;
    // Craters: driving through one hurts and brakes.
    for (const c of craters) {
      if (!c.passed && p >= c.distance) {
        c.passed = true;
        if (Math.abs(playerX - c.lane * w) < .3 * w && jumpHeight < 90) {
          speed *= .6; createExplosion(c.distance + 200, c.lane * w, '#ff7a2a', .6); playImpactSound(1); showMessage('CRATER!  ' + shieldText(14), 1);
          if (damageShield(14)) return true;
        }
      }
    }
    craters = craters.filter(c => p - c.distance < 3000);
    if (!mech) {
      if (!mechNextAt) mechNextAt = time + 45 + Math.random() * 25;
      if (seg.mechCall && !boss) startMech(); // the builder's MECH piece calls it in
      else if (time > mechNextAt && !mechBlocked(seg) && laps.length >= 1 && !survival && !customRun) startMech();
      return false;
    }
    const m = mech; m.t += dt;
    m.gap += clamp((m.leaving ? 30000 : MECH_AHEAD) - m.gap, -dt * 9000, dt * 9000);
    m.distance = p + m.gap;
    if (m.dying) {
      if (Math.random() < dt * 10) createExplosion(m.distance + (Math.random() - .5) * 600, m.side * (2.4 + Math.random() * .9) * w, ['#ff7a2a', '#ffd23f', '#ff4eb8'][Math.floor(Math.random() * 3)], .9);
      if (Math.random() < dt * 5) playExplosionSound(1.3);
      if (time - m.dying > 2.6) { screenFlash = 1; shake = 2.4; playExplosionSound(3); mech = null; mechNextAt = time + 80 + Math.random() * 30; }
      return false;
    }
    if (m.leaving) { if (m.gap > 26000) { mech = null; mechNextAt = time + 70 + Math.random() * 30; } return false; }
    if (time - m.started > MECH_STAY || mechBlocked(seg)) { m.leaving = time; m.phase = 'idle'; showMessage('THE MECH STOMPS OFF', 1.2); return false; }
    if (m.phase === 'arrive' && m.gap < MECH_AHEAD + 300) { m.phase = 'idle'; m.t = 0; }
    else if (m.phase === 'idle' && m.t > 1.1) {
      const arm = m.arms[0] > 0 && m.arms[1] > 0 ? (m.arm + 1) % 2 : m.arms[0] > 0 ? 0 : 1;
      m.arm = arm; m.phase = 'raise'; m.t = 0; m.lane = clamp(playerX / w, -.7, .7); playToneSweep(200, 600, .9, 'square', .04);
    } else if (m.phase === 'raise' && m.t > 1.05) { m.phase = 'slam'; m.t = 0; }
    else if (m.phase === 'slam' && m.t > .16) {
      const at = m.distance - MECH_REACH;
      craters.push({ distance: at, lane: m.lane, at: time });
      createExplosion(at, m.lane * w, '#ff7a2a', 1.1); playExplosionSound(1.8); playNoiseBurst(.8, .3, 160, 30); shake = Math.max(shake, 1.4); buzz(60);
      m.phase = 'idle'; m.t = 0;
    }
    return false;
  }
  // Laser: the raised arm can be hit while it hangs over the road (only from the lane it aims at).
  function hitMechArm() {
    const m = mech, track = tracks[trackIndex];
    if (!m || m.dying || m.leaving || (m.phase !== 'raise' && m.phase !== 'slam') || Math.abs(m.lane * track.width - playerX) > .4 * track.width) return false;
    if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
    const at = m.distance - MECH_REACH;
    laserShots.push({ distance: at, lane: m.lane * track.width, air: true, color: track.second, mega: hyper(), started: time, duration: .2, x: W * .5, y: H * .79 });
    playLaserSound(); m.arms[m.arm] = Math.max(0, m.arms[m.arm] - (hyper() ? 3 : 1)); m.hitFlash = time;
    if (m.arms[m.arm] > 0) { showMessage(`MECH ARM HIT  ${'▮'.repeat(m.arms[m.arm])}`, .6); playImpactSound(.5); return true; }
    createExplosion(at, m.lane * track.width, '#ffd23f', 1.3); playExplosionSound(2); m.phase = 'idle'; m.t = 0;
    if (m.arms[0] > 0 || m.arms[1] > 0) { showMessage('MECH ARM BLOWN OFF!', 1.1); addCredits(40, 'MECH ARM'); return true; }
    m.dying = time; showMessage('MECH DOWN!', 1.6); showCallout('MECH DOWN', '#ffd23f'); addCredits(150, 'MECH DOWN'); unlockAchievement('mech');
    robotSay('Mech destroyed', 'mech-down'); return true;
  }
