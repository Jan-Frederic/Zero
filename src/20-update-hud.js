  // ==== Per-frame update loop and HUD.
  let playClock = 0;
  function update(dt) {
    if (photo) return;
    // Photo finish: slow motion up to the line, then (almost) frozen while the photo is taken.
    const realDt = dt; finishPan = lerp(finishPan, photoFinish ? .8 : 0, Math.min(1, realDt * 2.5));
    if (photoFinish && mode === 'racing') {
      if (photoFinish.crossed && frameClock - photoFinish.crossed > PHOTO_HOLD) { photoFinish = null; finishRace(); return; }
      dt *= photoFinish.crossed ? .02 : .22;
    }
    dt *= focusScale(realDt);
    time += dt; screenFlash = Math.max(0, screenFlash - dt * 2.4);
    updateBoot(); tickAchievement(); updateClip(); if (catLeaps.length) catLeaps = catLeaps.filter(l => time - l.at < CAT_LEAP_TIME);
    if (frameClock - subtitleAt > 2.8 && $('subtitle')) $('subtitle').classList.remove('visible');
    if (['racing', 'final', 'respawning', 'countdown'].includes(mode)) { playClock += dt; if (playClock > 15) { profile.stats.seconds = (profile.stats.seconds || 0) + playClock; playClock = 0; saveProfile(); } }
    if (analyser && !audio.paused && !muted) { analyser.getByteFrequencyData(frequency); beat = lerp(beat, frequency.slice(0, 12).reduce((a, b) => a + b, 0) / (12 * 255), .2); } else beat *= .95;
    if (engineGain) {
      engineGain.gain.setTargetAtTime(mode === 'racing' && !muted ? .013 + speed / 15000 * .027 : 0, audioContext.currentTime, .1);
      engineOsc.frequency.setTargetAtTime(35 + speed / 85 + (boosting ? 35 : 0), audioContext.currentTime, .08);
    }
    if (jetGain) {
      const jet = mode === 'racing' && !muted ? (jumpBoostTimer > 0 ? 1 : boosting ? .8 : 0) : 0, now = audioContext.currentTime;
      jetGain.gain.setTargetAtTime(jet * .16, now, jet ? .05 : .25);
      jetFilter.frequency.setTargetAtTime(500 + speed / 9 + (jumpBoostTimer > 0 ? 900 : 0), now, .1);
      jetWhineGain.gain.setTargetAtTime(jet * .007, now, jet ? .08 : .3);
      jetWhine.frequency.setTargetAtTime(700 + speed / 8 + (jumpBoostTimer > 0 ? 600 : 0), now, .15);
    }
    if (mode === 'dj' && dj) { updateDJ(dt); return; }
    if (mode === 'intro' && intro) { updateIntro(dt); return; }
    if (mode === 'menu') { position = mod(position + dt * 2900, LENGTH); playerX = Math.sin(time * .14) * .18; return; }
    if (mode === 'invasion' || mode === 'final' || mode === 'disco') { updateFinale(dt); return; }
    if (mode === 'blackhole') { updateBlackHole(dt); return; }
    if (mode === 'maze') { updateMaze(dt); return; }
    if (mode === 'timetunnel') { updateTimeTunnel(); return; }
    if (mode === 'paused' || mode === 'finished') return;
    if (hintTime > 0) { hintTime -= dt; if (hintTime <= 0 || gesture.moved) { hintTime = 0; document.body.classList.remove('hinting'); } }
    if (mode === 'countdown') {
      // Hold the countdown until the soundtrack is fully downloaded (at most 15 s), then start the music with it.
      if (!soundtrackReady && musicHold < 15) {
        musicHold += dt; $('countdown').textContent = `LOADING MUSIC ${Math.round(soundtrackProgress * 100)}%`; document.body.classList.add('buffering');
        updateHUD(); return;
      }
      if (document.body.classList.contains('buffering')) { document.body.classList.remove('buffering'); if (audio.paused && !muted) playMusic(); }
      const old = Math.ceil(countdown); countdown -= dt;
      $('countdown').textContent = countdown > 0 ? String(Math.ceil(countdown)) : 'GO!';
      if (Math.ceil(countdown) !== old && countdown > 0) soundEffect(440, .13);
      if (countdown <= 0) { mode = 'racing'; launchGoTime = .8; soundEffect(880, .35); calibrateTilt(); const n = rivals.filter(r => r.nemesis), feud = n.find(r => r.feud); if (feud) { rivalRadio(feud, 'feud', true); showCallout(`⚔ FEUD: BEAT ${feud.nemesis.name}`, feud.nemesis.color); } else if (n.length) rivalRadio(n[Math.floor(Math.random() * n.length)], 'start', true); }
      updateHUD(); return;
    }
    if (mode === 'respawning') {
      elapsed += dt; shake *= Math.pow(.05, dt);
      for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 450 * dt; p.life -= dt; }
      particles = particles.filter(p => p.life > 0);
      if (messageTime > 0) { messageTime -= dt; if (messageTime <= 0) $('race-message').classList.remove('visible'); }
      if (time >= raceRespawnAt) {
        mode = 'racing'; shield = 100; speed = Math.min(speed, 4500); playerX = 0; raceInvulnUntil = time + 2.5;
        bombs = []; collisionCooldown = 1; showMessage('BACK IN THE RACE!', 1.2); playToneSweep(300, 1200, .5, 'sine', .07);
      }
      updateHUD(); return;
    }
    if (mode === 'wrecked') {
      shake *= Math.pow(.025, dt);
      explosions = explosions.filter(explosion => time - explosion.started < explosion.duration);
      if (time - wreckedAt > 1.15) showWreckResults();
      return;
    }
    if (launchGoTime > 0) { launchGoTime -= dt; if (launchGoTime <= 0) $('countdown').textContent = ''; }
    elapsed += dt; collisionCooldown = Math.max(0, collisionCooldown - dt); wallCooldown = Math.max(0, wallCooldown - dt); laserCooldown = Math.max(0, laserCooldown - dt); shake *= Math.pow(.008, dt);
    if (messageTime > 0) { messageTime -= dt; if (messageTime <= 0) $('race-message').classList.remove('visible'); }
    const machine = machines[shipIndex], track = tracks[trackIndex];
    // In a zero-g zone throttle runs by itself and up/down float the ship instead.
    const floating = floatingAt(segments[Math.floor(mod(position + 1050, LENGTH) / SEG)]);
    const downHeld = keys.has('ArrowDown') || keys.has('KeyS') || gesture.brake, upHeld = keys.has('ArrowUp') || keys.has('KeyW') || gesture.accel;
    const brake = downHeld && !floating;
    const accelerate = floating || (upHeld && !brake);
    const keySteer = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA')) || padSteer;
    // Upside down (gravity flip) steering stays on screen: right is still right.
    const steer = (keySteer || (gyroActive() ? tiltSteer() : gesture.steer)) * (Math.cos(flipRoll) < 0 ? -1 : 1);
    updateTutorial(dt, steer);
    const boostHeld = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight') || gesture.boost;
    if (!boostHeld) boostLocked = false;
    const wasBoosting = boosting;
    if (hyper()) { energy = 100; boostLocked = false; }
    updateBeatSync(dt, boostHeld);
    boosting = boostHeld && !boostLocked && energy > 0 && speed > 2500 && !brake;
    if (boosting && !wasBoosting) { playBoostSound(1); playJetBlast(.75); raceStats.boost++; }
    if (boosting) {
      speed = Math.min((hyper() ? 19800 : 14900) * machine.top * topSpeed(), speed + (hyper() ? 14000 : 9000) * dt); if (!hyper()) energy = Math.max(0, energy - machine.drain * boostDrain() * partStat('drain') * dt);
      if (energy <= 0) { boostLocked = true; showMessage('BOOST DEPLETED', 1); }
    } else {
      const target = brake ? 3000 : accelerate ? 10700 * machine.top * topSpeed() : 6500;
      speed += clamp(target - speed, -(brake ? 10500 : 2200) * dt, (accelerate ? 5300 : 2900) * dt);
      energy = Math.min(100, energy + dt * 7);
    }
    jumpBoostTimer = Math.max(0, jumpBoostTimer - dt);
    if (hyperTime > 0) { hyperTime -= dt; if (hyperTime <= 0) endHyper(); }
    updateWeather(dt, track);
    if (mode === 'racing' && updateStorm(dt, track)) { updateHUD(); return; }
    if (jumpHeight > 0 || jumpVelocity > 0) {
      jumpHeight = Math.max(0, jumpHeight + jumpVelocity * dt);
      jumpVelocity -= (mutator('lowgrav') ? 620 : 1450) * dt;
      if (jumpHeight === 0 && jumpVelocity < 0) jumpVelocity = 0;
    }
    updateCrashingUfos(dt); updateBoss(dt);
    if (mode !== 'racing') { updateHUD(); return; }
    for (const ufo of ufos) {
      ufo.distance = distance + 6900 + ufo.slot * UFO_SLOTS_SPACING + Math.sin(time * .38 + ufo.seed) * 280;
      ufo.lane = Math.sin(time * .8 + ufo.seed * 2.1) * .58;
      ufo.dropCooldown -= dt * worldPace();
      if (ufo.dropCooldown <= 0) {
        const laneOffset = (random(Math.floor(time * 13) + ufo.seed * 77) - .5) * .62;
        const bombLane = clamp(playerX / track.width + laneOffset, -.68, .68);
        bombs.push({ distance: distance + Math.max(5300, speed * .72 + 1300) + ufo.seed * 360, lane: bombLane,
          droppedAt: time, fallTime: .72, landed: false, exploded: false, seed: ufo.seed + Math.floor(time * 10), color: '#ff9b42' });
        ufo.dropCooldown = 2.8 + random(Math.floor(time * 7) + ufo.seed * 19) * 2.1;
        showMessage('UFO BOMB RUN!  DODGE OR JUMP!', 1);
        playToneSweep(820, 260, .34, 'sawtooth', .045);
      }
    }
    const seg = segments[Math.floor(mod(position + 1050, LENGTH) / SEG)];
    playerX += steer * dt * focusSteer() * (1.08 + speed / 16000) * machine.handling * partStat('handling') * track.grip * (weather && weather.type === 'snow' ? .62 : 1);
    if (track.current) playerX += Math.sin(distance / 9000) * dt * track.current * track.width;
    if (weather && weather.type === 'gravity') playerX += Math.sin((time - weather.started) * 1.4) * dt * .55 * track.width;
    playerX -= seg.curve * curveWarp * dt * speed / 10700 * .62 * (1 - .55 * Math.abs(seg.bank || 0));
    updateDrift(dt, steer, seg);
    steerVisual = lerp(steerVisual, steer * (1 + drift * .6), Math.min(1, dt * 9));
    const fseg = updateFork(seg, track);
    if (updateTube(dt, fseg, track)) { updateHUD(); return; }
    bankRoll = lerp(bankRoll, -(seg.bank || 0) * .3, Math.min(1, dt * 4));
    if (updateLoop(seg, track)) { updateHUD(); return; }
    updatePit(dt, seg, track); updateRepairDrone(dt);
    if (updateTrackBoss(dt, seg, track) || updateCollapse(dt, seg, track) || updateMech(dt, seg, track) || updateZeroG(dt, seg, track, Number(upHeld) - Number(downHeld)) || updateTeleport(seg, track)) { updateHUD(); return; }
    updateGrind(dt, seg, track, steer); updateTalents(dt); updateEpoch();
    const edgeLimit = (.93 + (seg.fork && !forkSide ? forkSep(seg.fork.k, seg.fork.len) : 0)) * track.width;
    if (skyAlt > 0) playerX = clamp(playerX, -edgeLimit, edgeLimit);
    else if (!fseg.tube && !floatingAt(seg) && Math.abs(playerX) > edgeLimit) {
      const side = Math.sign(playerX); playerX = side * edgeLimit; speed = Math.max(2800, speed - dt * 15500); energy = Math.max(0, energy - dt * 10); shake = .5; screenFlash = Math.max(screenFlash, .08);
      for (let i = 0; i < 3; i++) particles.push({ x: W * .5 + side * 65, y: H * .81, vx: (random(time * 200 + i) - .5) * 600, vy: -random(time * 300 + i) * 260, life: .4, color: '#ffbd45' });
      if (wallCooldown <= 0) {
        wallCooldown = .85; showMessage('BARRIER CONTACT  /  ' + shieldText(10), .7); playImpactSound(.65);
        if (damageShield(10)) { updateHUD(); return; }
      }
    }
    if (seg.pad && Math.abs(playerX - seg.padLane * track.width) < .31 * track.width * magnetReach()) {
      // Cyan pads recharge everything: boost energy, hull shield and laser cells.
      energy = Math.min(100, energy + dt * track.recharge); speed = Math.min(15000, speed + dt * 6000);
      shield = Math.min(100, shield + dt * track.recharge * PAD_SHIELD);
      if (laserAmmo < laserCap()) {
        laserCharge += dt * track.recharge * PAD_LASER;
        while (laserCharge >= 1 && laserAmmo < laserCap()) { laserCharge -= 1; laserAmmo++; }
        if (laserAmmo === laserCap()) laserCharge = 0;
      }
      const id = Math.floor(distance / LENGTH) * COUNT + Math.floor(seg.index / track.padEvery);
      if (tutorial) tutorial.pad = true;
      if (lastPad !== id) { lastPad = id; showMessage('RECHARGE  /  BOOST + SHIELD + LASER', 1.1); soundEffect(1000, .2); }
    }
    const firstHazardSegment = Math.floor((distance + 1050 - SEG * .5) / SEG);
    const lastHazardSegment = Math.floor((distance + speed * dt + 1050 + SEG * .5) / SEG);
    for (let worldSegment = firstHazardSegment; worldSegment <= lastHazardSegment; worldSegment++) {
      const roadSegment = segments[mod(worldSegment, COUNT)], hazard = roadSegment.hazard;
      const id = Math.floor(worldSegment / COUNT) * COUNT + roadSegment.index;
      if (hazard && !hitHazards.has(id)) {
        const lane = hazardLane(hazard), jumpedClear = jumpHeight > 110 && hazard.type !== 'gate' && hazard.type !== 'drone';
        if (jumpedClear) hitHazards.add(id);
        else if (Math.abs(playerX - lane * track.width) < hazard.radius * track.width * (hazard.type === 'cat' ? magnetReach() : 1)) {
          hitHazards.add(id);
          if (hyper() && hazard.type !== 'cat') {
            createExplosion(worldSegment * SEG + SEG * .5, lane * track.width, '#7dfcff', 1); showMessage('SMASHED THROUGH!', .7); playExplosionSound(.7);
          } else if (hazard.type === 'cat') {
            speed = Math.max(3500, speed * .92); shake = Math.max(shake, .3); screenFlash = Math.max(screenFlash, .13);
            const previousAmmo = laserAmmo;
            laserAmmo = Math.min(laserCap(), laserAmmo + 1);
            createExplosion(worldSegment * SEG + SEG * .5, lane * track.width, hazard.color || '#ff9bf2', .82, true);
            if (stat('cats') >= 10) unlockAchievement('cats10'); raceStats.cats++; catPoof(hazard.color);
            showMessage(laserAmmo > previousAmmo ? 'CAT PIXEL-POOF!  LASER +1' : 'CAT PIXEL-POOF!  LASER FULL', 1.05);
            playCatPopSound();
            if (damageShield(4)) { updateHUD(); return; }
          } else {
            speed = Math.max(2500, speed * (1 - (track.hazardPenalty || .24)));
            energy = Math.max(0, energy - (12 + trackIndex * 1.4)); shake = .9; screenFlash = Math.max(screenFlash, .3);
            if (energy <= 0 && boostHeld) boostLocked = true;
            showMessage(hazard.type === 'debris' ? 'WRECKAGE HIT  /  ' + shieldText(17 + trackIndex * 1.5) : hazard.type === 'jelly' ? 'JELLYFISH STING  /  ' + shieldText(17 + trackIndex * 1.5) : hazard.type === 'gate' ? 'LASER GATE HIT  /  ' + shieldText(17 + trackIndex * 1.5) : hazard.type === 'drone' ? 'DRONE COLLISION  /  ' + shieldText(17 + trackIndex * 1.5) : 'MINE STRIKE  /  ' + shieldText(17 + trackIndex * 1.5), 1.1);
            playImpactSound(1 + trackIndex * .055); playExplosionSound(.85); collisionCooldown = Math.max(collisionCooldown, .55);
            createExplosion(worldSegment * SEG + SEG * .5, lane * track.width, hazard.type === 'gate' ? '#ff456d' : track.edge, .75);
            if (damageShield(17 + trackIndex * 1.5)) { updateHUD(); return; }
            for (let i = 0; i < 7; i++) particles.push({ x: W * .5, y: H * .78, vx: (random(time * 200 + i) - .5) * 740, vy: -random(time * 300 + i) * 460, life: .65, color: track.edge });
          }
        }
      }
      const cut = roadSegment.shortcut;
      if (cut && !hitShortcuts.has(id) && jumpHeight < 90) {
        const miss = Math.abs(playerX - cut.lane * track.width);
        if (miss < .1 * track.width) {
          hitShortcuts.add(id); stunt('SHORTCUT', 120); distance += SHORTCUT_SKIP * SEG; position = mod(distance, LENGTH); raceStats.shortcuts = (raceStats.shortcuts || 0) + 1; mission('shortcut');
          showCallout('⤳ SHORTCUT!', '#ff9b2e'); showMessage('TUNNEL WARP  /  +' + SHORTCUT_SKIP * SEG / 1000 + ' KM AHEAD', 1.2);
          screenFlash = Math.max(screenFlash, .3); playJetBlast(1); playToneSweep(200, 1400, .4, 'sawtooth', .05); buzz([15, 25, 15]);
        } else if (miss < .3 * track.width) {
          hitShortcuts.add(id); speed = Math.max(2500, speed * .7); shake = .9; screenFlash = Math.max(screenFlash, .25);
          showMessage('TUNNEL WALL!  ' + shieldText(12), 1); playImpactSound(1); createExplosion(worldSegment * SEG + SEG * .5, cut.lane * track.width, '#ff9b2e', .7);
          if (damageShield(12)) { updateHUD(); return; }
        }
      }
      const gate = roadSegment.stargate;
      if (gate && !hitGates.has(id) && Math.abs(playerX - gate.lane * track.width) < .3 * track.width * magnetReach()) { hitGates.add(id); activateHyper(); }
      collectTubeOrb(roadSegment, id, track); collectDataChip(roadSegment, track); hitEpochSite(roadSegment, id, track);
      const pickup = roadSegment.powerup;
      if (pickup && !hitPowerups.has(id) && Math.abs(playerX - pickup.lane * track.width) < .26 * track.width * magnetReach()) { hitPowerups.add(id); collectPowerup(pickup.type); }
      const trampoline = roadSegment.trampoline;
      if (trampoline && !hitRamps.has(id) && jumpHeight < 1 && jumpVelocity <= 0 && Math.abs(playerX - trampoline.lane * track.width) < .27 * track.width) {
        hitRamps.add(id); stunt('BIG AIR', 80); jumpHeight = 2; jumpVelocity = 850; jumpBoostTimer = 1.25; playJetBlast(1.25);
        speed = Math.min(14900 * machine.top * topSpeed(), speed + 2200); energy = Math.min(100, energy + 24);
        shake = Math.max(shake, .28); screenFlash = Math.max(screenFlash, .12);
        showMessage('TRAMPOLINE!  JUMP + BOOST!', 1.2); playToneSweep(250, 1300, .28, 'sine', .07); playBoostSound(.8);
        for (let i = 0; i < 12; i++) particles.push({ x: W * .5 + (random(time * 200 + i) - .5) * 120, y: H * .79, vx: (random(i + 9) - .5) * 340, vy: -random(i + 2) * 480, life: .55, color: i % 2 ? track.second : track.edge });
      }
    }
    for (const bomb of bombs) {
      if (time - bomb.droppedAt >= bomb.fallTime) bomb.landed = true;
      if (!bomb.landed || bomb.distance > distance + speed * dt + 1050 + SEG * .5) continue;
      const nearImpact = bomb.distance >= distance + 1050 - SEG * .5;
      const hit = nearImpact && jumpHeight < 105 && Math.abs(playerX - bomb.lane * track.width) < .2 * track.width;
      bomb.exploded = true; createExplosion(bomb.distance, bomb.lane * track.width, bomb.color, 1.05);
      if (hit) {
        if (!hyper()) speed = Math.max(2600, speed * .7); shake = 1; screenFlash = Math.max(screenFlash, .38);
        showMessage((bomb.meteor ? 'METEOR STRIKE!  ' : 'UFO BOMB HIT!  ') + shieldText(22), 1.1); playImpactSound(1.2); playExplosionSound(1.15);
        if (damageShield(22)) { updateHUD(); return; }
      } else if (nearImpact) showMessage('BOMB DODGED!', .65);
      else playExplosionSound(.55);
    }
    bombs = bombs.filter(bomb => !bomb.exploded && bomb.distance > distance - 1200);
    if (catKnock > 0) applyCatKnock(dt);
    const prevDistance = distance; distance += speed * dt; position = mod(distance, LENGTH);
    for (const r of rivals) {
      if (r.dying) { updateWreck(r, dt, track); continue; }
      if (!r.alive) continue;
      if (r.boosting) {
        r.boostRemaining -= dt;
        if (r.boostRemaining <= 0) { r.boosting = false; r.boostCooldown = 1.2 + random(Math.floor(time * 11) + r.seed) * 2.1; }
      } else {
        r.boostCooldown -= dt;
        if (r.boostCooldown <= 0 && empSlow(r) === 1) {
          r.boosting = true; r.boostRemaining = .82 + random(Math.floor(time * 7) + r.seed * 3) * .72;
          if (Math.abs(r.distance - distance) < 5200) playBoostSound(.42);
        }
      }
      r.distance += r.speed * (r.boosting ? 1.55 : 1) * (1 + .06 * Math.sin(time * .55 + r.seed)) * dt * worldPace() * empSlow(r);
      rivalAI(r, dt, track);
      r.x = r.lane + .13 * (r.dodging ? .25 : 1) * Math.sin(time * .8 + r.seed * 2);
      if (r.nemesis) {
        // Hunt the player: drift towards the player's lane when close, and taunt when overtaking.
        const gap = r.distance - distance;
        if (Math.abs(gap) < 9000) r.lane = lerp(r.lane, clamp(playerX / track.width, -.6, .6), dt * .6);
        if (gap > 0 && gap < 2200 && time - r.tauntAt > 25) nemesisTaunt(r);
      }
      r.laserCooldown -= dt * worldPace() * (r.nemesis ? 1.6 : 1);
      if (r.laserCooldown <= 0 && empSlow(r) === 1) {
        r.laserCooldown = 4.4 + random(Math.floor(time * 5) + r.seed * 31) * 3.2;
        if (r.distance > distance + 1700 && r.distance < distance + 17000 && Math.abs(r.x * track.width - playerX) < track.width * .48) {
          enemyShots.push({ from: r, sourceDistance: r.distance, sourceLane: r.x, targetLane: clamp(playerX / track.width, -.85, .85), color: r.color,
            started: time, impactAt: time + .46, expires: time + .76, resolved: false, x: W * .5, y: H * .5 });
          showMessage('RIVAL LASER LOCK!  BREAK LINE OF SIGHT', .9); playLaserSound();
        }
      }
      if (!seg.fork && Math.abs(r.distance - (distance + 1050)) < 340 && Math.abs(r.x * track.width - playerX) < .2 * track.width && collisionCooldown <= 0 && jumpHeight < 90 && zeroAlt < 400) {
        if (boosting || hyper()) {
          // Hyperdrive smashes straight through; a boost ram costs the rival three shield points and shoves it ahead.
          const destroyed = hyper() ? (knockOut(r), true) : hitRival(r, HEAVY_HIT);
          createExplosion(r.distance, r.x * track.width, r.color, .5); if (!hyper()) speed *= .94; collisionCooldown = .45;
          if (!destroyed) r.distance += 700;
          showMessage(destroyed ? 'BOOST RAM  /  RIVAL DESTROYED  /  ' + shieldText(6) : 'BOOST RAM  /  ' + shieldText(6), 1.15); playExplosionSound(1.35);
          if (damageShield(6)) { updateHUD(); return; }
        } else {
          playerX = clamp(playerX + (playerX >= r.x * track.width ? .15 : -.15) * track.width, -edgeLimit, edgeLimit); speed *= .78; shake = .8; collisionCooldown = 1;
          showMessage('HULL CONTACT  /  ' + shieldText(14), .7); playImpactSound(.9);
          if (damageShield(14)) { updateHUD(); return; }
        }
      }
    }
    updateAttacks(dt, track); updateSlipstream(dt, track); updateRivalMissiles(dt, track); updateSurvival(track);
    for (const shot of enemyShots) {
      if (shot.resolved || time < shot.impactAt) continue;
      shot.resolved = true;
      if (jumpHeight < 105 && Math.abs(playerX - shot.targetLane * track.width) < .21 * track.width) {
        shake = Math.max(shake, .55); screenFlash = Math.max(screenFlash, .18);
        const nem = shot.from && shot.from.nemesis;
        showMessage((nem ? `${nem.name} HIT YOU  /  ` : 'ENEMY LASER HIT  /  ') + shieldText(nem ? 11 : 8), .95); playImpactSound(.68);
        if (nem) nemesisTaunt(shot.from);
        if (damageShield(nem ? 11 : 8)) { updateHUD(); return; }
      }
    }
    enemyShots = enemyShots.filter(shot => time < shot.expires);
    if (laserAmmo < laserCap()) {
      laserCharge += dt / laserRecharge();
      if (laserCharge >= 1) { laserCharge -= 1; laserAmmo++; if (laserAmmo === laserCap()) laserCharge = 0; }
    } else laserCharge = 0;
    if (keys.has('KeyC')) { keys.delete('KeyC'); blink(); }
    if ((keys.has('KeyX') || keys.has('KeyF') || gesture.fire || gesture.fireQueued) && laserCooldown <= 0) { gesture.fireQueued = false; fireLaser(); }
    laserShots = laserShots.filter(shot => time - shot.started < shot.duration);
    explosions = explosions.filter(explosion => time - explosion.started < explosion.duration);
    rank = 1 + rivals.filter(r => r.alive && r.distance > distance + 1050).length; radioOvertakes(); updateRadio(); updateKnockout(); updateCheckpoints(dt, prevDistance); updateEscape(dt); updateProps(track); updateLicense(dt); closePasses(track); updateStunts(dt); updateWing(dt, track);
    checkPhotoFinish();
    if (Math.floor(distance / LENGTH) > Math.floor(prevDistance / LENGTH)) {
      laps.push(elapsed - lapStart); lapStart = elapsed;
      const endlessLaps = survival || cpRun || licRun || escapeRun;
      if (laps.length === LAP_COUNT && !endlessLaps) { if (photoFinish) takeFinishPhoto(); else finishRace(); } else if (!knockoutLap()) { lap = laps.length + 1; if (lap === LAP_COUNT && !endlessLaps) rivalRadio(closestNemesis(), 'last', true); if (!endlessLaps && !(knockout && KO_KEEP[laps.length - 1])) showMessage(lap === LAP_COUNT ? 'FINAL LAP — MAKE IT COUNT' : `LAP ${String(lap).padStart(2, '0')} / ${String(LAP_COUNT).padStart(2, '0')} — KEEP PUSHING`, 2.2); soundEffect(660, .4); }
    }
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 450 * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0).slice(lowFx() ? -30 : -100);
    document.body.classList.toggle('boosting', boosting || jumpBoostTimer > 0); updateHUD();
  }
  let powerChipsHtml = '';
  function updateHUD() {
    if (time - creditPopAt > 1.4) $('credit-pop').classList.remove('visible');
    const chips = POWERUP_ORDER.filter(powerOn).map(t => `<span style="--c:${POWERUPS[t].color}">${POWERUPS[t].icon} ${POWERUPS[t].name}${t === 'bubble' ? ' ×' + bubbleHits : ''} <b>${Math.max(0, power[t] - time).toFixed(1)}</b></span>`).join('');
    if (chips !== powerChipsHtml) { powerChipsHtml = chips; $('powerups').innerHTML = chips; }
    $('race-lives').textContent = '♥'.repeat(lives + (mode === 'respawning' ? 0 : 1));
    $('ufo-kills').textContent = `${String(ufoKills % BOSS_EVERY).padStart(2, '0')}/${BOSS_EVERY}`;
    document.body.classList.toggle('boss', !!boss);
    document.body.classList.toggle('hyper', hyper());
    if (hyper()) {
      $('hyper-time').textContent = hyperTime.toFixed(1); $('hyper-fill').style.width = (hyperTime / HYPER_TIME * 100) + '%';
      document.body.classList.toggle('hyper-ending', hyperTime < 3);
    } else document.body.classList.remove('hyper-ending');
    $('speed').textContent = String(Math.round(speed / 11.5)).padStart(3, '0');
    $('energy-fill').style.width = energy + '%'; $('energy-fill').style.background = energy < 20 ? '#ff4b85' : 'var(--acid)';
    $('shield-fill').style.width = shield + '%'; $('shield-fill').style.background = shield < 26 ? '#ff426e' : 'var(--cyan)';
    $('shield-text').textContent = Math.round(shield) + '%'; document.body.classList.toggle('critical', shield <= 25 && mode !== 'wrecked');
    $('energy-text').textContent = Math.round(energy) + '%'; $('position').textContent = String(rank).padStart(2, '0');
    $('laser-count').textContent = String(laserAmmo).padStart(2, '0');
    $('laser-fill').style.width = Math.min(100, (laserAmmo + laserCharge) / laserCap() * 100) + '%';
    document.body.classList.toggle('lasers-empty', laserAmmo === 0);
    $('lap').textContent = String(lap).padStart(2, '0'); $('timer').textContent = formatTime(cpRun ? cpRun.left : licRun ? licRun.left : elapsed);
    $('progress').style.width = (cpRun ? Math.min(100, cpRun.left / CP_START * 100) : licRun ? licRun.left / licTest.limit * 100 : survival ? mod(elapsed, SURVIVAL_LEVEL_TIME) / SURVIVAL_LEVEL_TIME * 100 : Math.min(100, distance / (LENGTH * LAP_COUNT) * 100)) + '%';
    const laserIncoming = enemyShots.some(shot => !shot.resolved && shot.impactAt - time < .55);
    const missileIncoming = rivalMissiles.length > 0;
    const bombIncoming = bombs.some(bomb => !bomb.exploded && bomb.distance - (distance + 1050) < 4200);
    $('boost-label').textContent = jumpHeight > 80 ? 'AIRBORNE  /  TRAMPOLINE BOOST' : missileIncoming ? 'WARNING  /  MISSILE ON YOUR TAIL' : laserIncoming ? 'WARNING  /  RIVAL LASER LOCK' : bombIncoming ? 'UFO BOMB RUN  /  DODGE!' : boosting ? 'ϟ OVERDRIVE ENGAGED ϟ' : slip > .5 ? 'SLIPSTREAM  /  BOOST CHARGING' : drift > .5 ? `DRIFT  ${driftTime.toFixed(1)} S` : energy < 20 ? 'LOW ENERGY / RECHARGING' : 'ANTI-GRAVITY DRIVE ONLINE';
    document.body.classList.toggle('air-raid', laserIncoming || bombIncoming || missileIncoming);
    drawMap();
  }
  // Inside a tube the walls are no barrier: steer on up them and over the ceiling (the screen turns so the ship stays at the
  // bottom). A looping carries the ship round once on its own. Near the exit the tube eases the ship back onto the floor.
  function updateTube(dt, seg, track) {
    const tube = seg.tube, w = track.width;
    if (tube && !tubeInside) {
      tubeInside = true;
      if (tube.loop) { showMessage('CORKSCREW!  HOLD ON TIGHT', 1.4); robotSay('Corkscrew!', 'corkscrew'); playToneSweep(300, 1400, 1.2, 'sawtooth', .05); }
      else { showMessage('TUBE!  DRIVE UP THE WALLS', 1.6); robotSay('Tube ride! Drive on the ceiling!', 'tube-ride'); playToneSweep(200, 900, .8, 'sine', .06); }
    } else if (!tube) tubeInside = false;
    if (tube) {
      const exitZone = tube.len - TUBE_EXIT;
      if (tube.loop && tube.k < exitZone) playerX += 4 * w * speed * dt / (exitZone * SEG);
      if (tube.k >= exitZone && Math.abs(playerX) > .8 * w) playerX -= Math.sign(playerX) * Math.min(Math.abs(playerX) - .8 * w, dt * 4.5 * w);
      if (Math.abs(playerX) > 2 * w) playerX -= Math.sign(playerX) * 4 * w;
    }
    tubeBlend = clamp(tubeBlend + (tube ? dt * 3 : -dt * 3), 0, 1);
    tubeRoll = playerX / w * Math.PI / 2 * tubeBlend;
    return updateWorm(dt, tube, w);
  }
  // ---- The fork. Where the two roads part, the side the ship is on picks the branch: from then on playerX counts from
  // the middle of that branch. The right branch ends at a ramp: a long flight (the camera rises with the ship) through a
  // chain of rings, each one worth boost, then a touchdown before the roads merge again.
  function updateFork(seg, track) {
    const w = track.width, d = mod(position + 1050, LENGTH), f = seg.fork;
    for (const r of rivals) {
      const rs = segments[Math.floor(mod(r.distance, LENGTH) / SEG)], rf = rs.fork, sep = rf ? forkSep(rf.k, rf.len) : 0;
      if (!rf || sep === 0) { r.forkSide = 0; continue; }
      if (!r.forkSide && sep >= 1) r.forkSide = r.x < 0 ? -1 : 1;
      if (r.forkSide && sep >= 1) { const lo = r.forkSide > 0 ? .05 : -.95, hi = lo + .9; r.x = clamp(r.x, lo, hi); r.lane = clamp(r.lane, lo, hi); }
    }
    if (!f) { forkSide = 0; skyAlt = 0; sky = null; return seg; }
    const kf = f.k + d % SEG / SEG, sep = forkSep(kf, f.len);
    if (!sky) {
      sky = { hit: 0, total: Math.ceil((f.len - 30 - 14) / 12), passed: new Set(), hitKs: new Set(), flying: false, landed: false };
      showMessage('FORK AHEAD  /  LEFT: CORKSCREW  ·  RIGHT: SKY JUMP', 1.8); playToneSweep(500, 900, .3, 'triangle', .04);
    }
    if (!forkSide && sep >= 1) {
      forkSide = playerX < 0 ? -1 : 1; playerX -= forkSide * Math.min(sep, 1.2) * w;
      if (forkSide > 0) showMessage('SKY JUMP!  HIT THE RAMP AT FULL SPEED', 1.2);
    }
    if (forkSide > 0 && kf >= 0 && kf < f.len) {
      skyAlt = skyAltAt(kf, f.len);
      if (!sky.flying && !sky.landed) {
        sky.flying = true; shake = .5; playJetBlast(1.2); buzz(40); robotSay('Sky jump!', 'sky-jump');
        showMessage('SKY JUMP!  FLY THROUGH THE RINGS', 1.4);
      }
      for (let k = 14, i = 0; k < f.len - 30; k += 12, i++) {
        if (k > kf || sky.passed.has(k)) continue;
        sky.passed.add(k);
        if (Math.abs(playerX - SKY_RING_LANES[i % SKY_RING_LANES.length] * w) < .3 * w) {
          sky.hit++; sky.hitKs.add(k); stunt('RING', 50); energy = Math.min(100, energy + 8); boostLocked = false; screenFlash = Math.max(screenFlash, .15);
          playToneSweep(700 + sky.hit * 90, 1500 + sky.hit * 90, .18, 'sine', .06); showMessage(`RING ${sky.hit}/${sky.total}  +8 BOOST`, .8);
        } else playToneSweep(300, 180, .15, 'square', .03);
      }
    } else {
      skyAlt = 0;
      if (sky.flying) {
        sky.flying = false; sky.landed = true; shake = .7; playImpactSound(.6); buzz([30, 20, 40]);
        if (sky.hit === sky.total) { energy = Math.min(100, energy + 20); showMessage('ALL RINGS!  +20 BOOST', 1.4); unlockAchievement('rings'); }
        else showMessage(`TOUCHDOWN  /  ${sky.hit}/${sky.total} RINGS`, 1.2);
      }
    }
    if (forkSide && sep === 0) forkSide = 0;
    return forkSide > 0 && seg.tube ? Object.assign({}, seg, { tube: null }) : seg;
  }
  // ---- The tube worm: in the long tube a neon worm lurks ahead. It locks on to where the ship is round the pipe (a red
  // wedge on the walls), then lunges: whoever is still in that spot gets bitten. Keep moving round the walls.
  const WORM_REST = .5, WORM_AIM = .85, WORM_SNAP = .35, WORM_REACH = .55;
  function updateWorm(dt, tube, w) {
    if (!tube || tube.loop || tube.k < 25 || tube.k > tube.len - TUBE_EXIT - 6) { worm = null; return false; }
    const angle = playerX / w * Math.PI / 2;
    if (!worm) {
      worm = { phase: 'rest', t: 0, angle, look: angle };
      showMessage('TUBE WORM!  KEEP MOVING ROUND THE PIPE', 1.6); robotSay('Tube worm!', 'tube-worm'); playToneSweep(140, 50, .9, 'sawtooth', .08);
    }
    worm.t += dt; worm.look += (angle - worm.look) * Math.min(1, dt * 3);
    if (worm.phase === 'rest' && worm.t > WORM_REST) { worm.phase = 'aim'; worm.t = 0; worm.angle = angle; playToneSweep(300, 520, .3, 'square', .03); }
    else if (worm.phase === 'aim' && worm.t > WORM_AIM) {
      worm.phase = 'snap'; worm.t = 0; playToneSweep(900, 140, .25, 'sawtooth', .07);
      if (Math.abs(mod(angle - worm.angle + Math.PI, TAU) - Math.PI) < WORM_REACH && jumpHeight < 90) {
        shake = .9; screenFlash = Math.max(screenFlash, .35); buzz([50, 30, 80]); playImpactSound(1); showMessage('WORM BITE!  ' + shieldText(12), 1);
        if (damageShield(12)) return true;
      } else showMessage('WORM DODGED!', .7);
    } else if (worm.phase === 'snap' && worm.t > WORM_SNAP) { worm.phase = 'rest'; worm.t = 0; worm.look = worm.angle; }
    return false;
  }
  // ---- Photo finish: when a rival is right alongside on the last few hundred metres of the final lap, time slows down and
  // the camera swings aside; on the line a photo is taken and shows the gap, then the results come up.
  const PHOTO_HOLD = 1.8;
  function checkPhotoFinish() {
    if (photoFinish || survival || cpRun || escapeRun || licRun || trialRun || mode !== 'racing' || laps.length !== LAP_COUNT - 1) return;
    if ((laps.length + 1) * LENGTH - distance > Math.max(2500, speed * .45)) return;
    if (!rivals.some(r => r.alive && Math.abs(r.distance - (distance + 1050)) < 900)) return;
    photoFinish = { started: frameClock, crossed: 0, gap: 0, won: false };
    showMessage('PHOTO FINISH!', 1.4); playToneSweep(400, 1200, .5, 'triangle', .05);
  }
  function takeFinishPhoto() {
    const gaps = rivals.filter(r => r.alive).map(r => r.distance - (distance + 1050)), g = gaps.reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a, 1e9);
    photoFinish.crossed = frameClock; photoFinish.won = g < 0; photoFinish.gap = Math.abs(g) / Math.max(speed, 1000);
    screenFlash = 1; playToneSweep(2400, 1200, .12, 'square', .05); soundEffect(180, .08, 'square');
  }
  // The looping: on the ring the ship is held on the road (the side rails keep it on, without scraping) and carried round
  // at a minimum speed, so it never stalls upside down. The picture itself is drawn by the looping camera (render).
  // At the top of the ring there is a gap: at full throttle the ship jumps it upside down, too slow and it falls through
  // (shield damage, back to the run-up). Returns true when the fall wrecked the ship.
  let loopInside = false, loopWarned = false, loopGap = null;
  function updateLoop(seg, track) {
    const k = seg.loop ? seg.loop.k : -1e9, onRing = k >= 0 && k < LOOP_ARC;
    if (k >= -28 && k < 0 && !loopWarned) { loopWarned = true; showMessage('GAP IN THE LOOPING  /  FULL THROTTLE!', 1.6); }
    if (!seg.loop) loopWarned = false;
    if (onRing && !loopInside) { showMessage('LOOPING!  HOLD ON TIGHT', 1.6); robotSay('Looping!', 'looping'); playToneSweep(220, 1600, 1.6, 'sawtooth', .05); buzz([30, 40, 30]); loopGap = null; }
    loopInside = onRing;
    if (!onRing) return false;
    speed = Math.max(speed, 8600);
    playerX = clamp(playerX, -.9 * track.width, .9 * track.width);
    const u = mod(distance + 1050 - loopArcIndex * SEG, LENGTH), inGap = Math.abs(u / LOOP_R - Math.PI) < LOOP_GAP / 2;
    if (inGap && !loopGap) {
      if (speed >= LOOP_GAP_SPEED) { loopGap = 'air'; showMessage('JUMP!', .6); playToneSweep(500, 1800, .5, 'triangle', .05); }
      else {
        loopGap = 'fell'; createExplosion(distance + 1100, playerX, '#ff8a2e', 1.1); playExplosionSound(1); shake = 1; screenFlash = Math.max(screenFlash, .5); buzz([60, 30, 120]);
        showMessage('TOO SLOW  /  FELL THROUGH THE GAP  /  ' + shieldText(15), 1.8);
        if (damageShield(15)) return true;
        distance -= u + 24 * SEG; position = mod(distance, LENGTH); speed = 6500; playerX = 0; loopInside = false; raceInvulnUntil = Math.max(raceInvulnUntil, time + 1.2);
      }
    } else if (!inGap && loopGap === 'air') {
      loopGap = 'cleared'; stunt('LOOP GAP', 150); energy = Math.min(100, energy + 15); showMessage('GAP CLEARED!  +15 BOOST', 1.1); soundEffect(1568, .12, 'triangle'); soundEffect(2093, .18, 'triangle');
    }
    return false;
  }
  // A boost orb on a tube wall or the ceiling: collected when the ship is at the same angle round the pipe.
  function collectTubeOrb(roadSegment, id, track) {
    const orb = roadSegment.tube && roadSegment.tube.orb;
    if (orb === undefined || hitPowerups.has(id) || jumpHeight >= 105 || Math.abs(mod(playerX / track.width - orb + 2, 4) - 2) >= .34) return;
    hitPowerups.add(id); stunt('WALL RIDE', 60); energy = Math.min(100, energy + 30); speed = Math.min(14900 * machines[shipIndex].top * topSpeed(), speed + 900);
    showMessage(Math.abs(orb) > 1.5 ? 'CEILING BONUS  +30 BOOST' : 'WALL BONUS  +30 BOOST', .9); soundEffect(1568, .12, 'triangle'); soundEffect(2093, .18, 'triangle');
  }
