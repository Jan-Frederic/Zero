  // ==== Track bosses: each of the four long circuits has its own beast. It shows up ahead from the second lap on, marks
  // a lane (a warning on the road), then strikes it and leaves something nasty there: a sand pit, black ice, a lava pool
  // or a comet crater. Every second attack it opens up (mouth, eye, core) — that is the moment to shoot it.
  const TRACK_BOSSES = {
    worm: { name: 'SAND WORM', color: '#ffc94a', hp: 6, scar: 'sand', clip: 'sand-worm', intro: 'SAND WORM!  DODGE THE MARKED LANE  /  SHOOT ITS MOUTH' },
    kraken: { name: 'ICE KRAKEN', color: '#7dfcff', hp: 6, scar: 'ice', clip: 'ice-kraken', intro: 'ICE KRAKEN!  AVOID THE ICE  /  SHOOT THE EYE IN THE CENTRE' },
    golem: { name: 'LAVA GOLEM', color: '#ff6a1a', hp: 8, scar: 'lava', clip: 'lava-golem', intro: 'LAVA GOLEM!  DODGE THE BOULDERS  /  SHOOT ITS CORE' },
    comet: { name: 'COMET SWARM', color: '#ff7ad9', hp: 6, scar: 'crater', clip: 'comet-swarm', intro: 'COMET SWARM!  DODGE THE IMPACTS  /  SHOOT THE CORE COMET' },
  };
  const TB_AHEAD = 7200, TB_REACH = 2200, TB_STAY = 42, TB_WARN = .95, TB_OPEN = 1.9;
  let tboss = null, scars = [], tbossVisits = 0, tbossNextAt = 0, tbossReturnLap = 0, tbossLap = 0, tbossWaitLap = 0; // a boss that retreats comes back once, a lap later
  function tbossBlocked(seg) { return !!(seg.tube || seg.loop || seg.fork || seg.collapse || seg.zerog || seg.pit || seg.teleport || boss || mech); }
  function startTrackBoss(kind) {
    const def = TRACK_BOSSES[kind];
    tboss = { kind, hp: def.hp, phase: 'arrive', t: 0, gap: 20000, lane: 0, attacks: 0, started: time, dying: 0, leaving: 0, hitFlash: 0 };
    tbossVisits++;
    showMessage(def.intro, 2.2); showCallout(`⚠ ${def.name}`, def.color); robotSay(`${def.name.toLowerCase()} incoming!`, def.clip);
    playToneSweep(70, 35, 1.6, 'sawtooth', .1); shake = Math.max(shake, .9);
  }
  // Where the weak spot is: the worm's mouth over the lane it struck, the kraken's eye and the golem's core in the centre,
  // the core comet weaving from side to side.
  function tbossWeakLane(b) { return b.kind === 'worm' ? b.lane : b.kind === 'comet' ? Math.sin((time - b.started) * 1.3) * .55 : 0; }
  function updateTrackBoss(dt, seg, track) {
    const w = track.width, p = distance + 1050;
    for (const c of scars) {
      if (c.passed || p < c.distance) continue;
      c.passed = true;
      if (Math.abs(playerX - c.lane * w) > .3 * w || jumpHeight > 90) continue;
      if (c.type === 'ice') { speed *= .85; playerX += (Math.random() < .5 ? -1 : 1) * .35 * w; showMessage('BLACK ICE!  ' + shieldText(6), 1); playToneSweep(1200, 300, .4, 'sine', .05); if (damageShield(6)) return true; continue; }
      const dmg = c.type === 'lava' ? 18 : 14;
      speed *= c.type === 'lava' ? .7 : .6; createExplosion(c.distance + 200, c.lane * w, TRACK_BOSSES[tboss ? tboss.kind : 'worm'].color, .6); playImpactSound(1);
      showMessage(`${c.type === 'sand' ? 'SAND PIT!' : c.type === 'lava' ? 'LAVA POOL!' : 'COMET IMPACT!'}  ${shieldText(dmg)}`, 1);
      if (damageShield(dmg)) return true;
    }
    scars = scars.filter(c => p - c.distance < 3000);
    const kind = grandFinale ? grandBoss() : track.boss;
    if (!tboss) {
      // Grand finale: a different beast on each of laps 2 to 5, one visit each.
      if (grandFinale) {
        if (!kind || tbossLap === laps.length) return false;
        if (tbossWaitLap !== laps.length) { tbossWaitLap = laps.length; tbossNextAt = time + 5; }
        if (time > tbossNextAt && !tbossBlocked(seg)) { tbossLap = laps.length; startTrackBoss(kind); }
        return false;
      }
      if (!kind || customRun || survival || laps.length < 1 || tbossVisits >= 2) return false;
      if (tbossReturnLap && laps.length >= tbossReturnLap) { tbossReturnLap = 0; tbossNextAt = time + 4; }
      if (!tbossNextAt) tbossNextAt = time + 6;
      if (time > tbossNextAt && !tbossBlocked(seg)) startTrackBoss(kind);
      return false;
    }
    const b = tboss, def = TRACK_BOSSES[b.kind]; b.t += dt;
    b.gap += clamp((b.leaving ? 32000 : TB_AHEAD) - b.gap, -dt * 9000, dt * 9000);
    b.distance = p + b.gap;
    if (b.dying) {
      if (Math.random() < dt * 10) createExplosion(b.distance + (Math.random() - .5) * 800, (Math.random() - .5) * 1.6 * w, [def.color, '#ffffff', '#ffd23f'][Math.floor(Math.random() * 3)], .9);
      if (Math.random() < dt * 5) playExplosionSound(1.3);
      if (time - b.dying > 2.4) { screenFlash = 1; shake = 2.2; playExplosionSound(3); tboss = null; }
      return false;
    }
    if (b.leaving) { if (b.gap > 28000) tboss = null; return false; }
    if (time - b.started > TB_STAY || tbossBlocked(seg) && b.phase !== 'arrive') {
      b.leaving = time; b.phase = 'idle'; showMessage(`THE ${def.name} RETREATS`, 1.3);
      tbossNextAt = Infinity; tbossReturnLap = laps.length + 1;
      return false;
    }
    if (b.phase === 'arrive' && b.gap < TB_AHEAD + 300) { b.phase = 'idle'; b.t = 0; }
    else if (b.phase === 'idle' && b.t > .9) {
      b.attacks++;
      if (b.attacks % 3 === 0) { b.phase = 'open'; b.t = 0; playToneSweep(400, 900, .5, 'triangle', .05); }
      else { b.phase = 'warn'; b.t = 0; b.lane = clamp(playerX / w, -.7, .7); playToneSweep(220, 620, .8, 'square', .04); }
    } else if (b.phase === 'warn' && b.t > TB_WARN) {
      b.phase = 'strike'; b.t = 0;
      const at = b.distance - TB_REACH;
      scars.push({ distance: at, lane: b.lane, at: time, type: def.scar });
      createExplosion(at, b.lane * w, def.color, 1.1); playExplosionSound(1.6); playNoiseBurst(.7, .3, 180, 30); shake = Math.max(shake, 1.2); buzz(50);
    } else if (b.phase === 'strike' && b.t > .35) { b.phase = 'idle'; b.t = 0; }
    else if (b.phase === 'open' && b.t > TB_OPEN) { b.phase = 'idle'; b.t = 0; }
    return false;
  }
  // Laser: the open weak spot can be hit from its lane.
  function hitTrackBoss() {
    const b = tboss, track = tracks[trackIndex];
    if (!b || b.dying || b.leaving || b.phase !== 'open' || Math.abs(tbossWeakLane(b) * track.width - playerX) > .4 * track.width) return false;
    const def = TRACK_BOSSES[b.kind];
    if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
    laserShots.push({ distance: b.distance - 600, lane: tbossWeakLane(b) * track.width, air: true, color: def.color, mega: hyper(), started: time, duration: .2, x: W * .5, y: H * .79 });
    playLaserSound(); b.hp = Math.max(0, b.hp - (hyper() ? 3 : 1)); b.hitFlash = time;
    if (b.hp > 0) { showMessage(`${def.name} HIT  ${'▮'.repeat(b.hp)}`, .6); playImpactSound(.6); return true; }
    b.dying = time; b.phase = 'idle';
    showMessage(`${def.name} DEFEATED!`, 1.8); showCallout(`${def.name} DOWN`, def.color); addCredits(200, def.name);
    const beaten = profile.stats.trackBosses = profile.stats.trackBosses || {};
    beaten[b.kind] = (beaten[b.kind] || 0) + 1; saveProfile(); tbossVisits = 99; // beaten: it stays away for the rest of the race
    if (Object.keys(TRACK_BOSSES).every(k => beaten[k])) unlockAchievement('tamer');
    robotSay('Beast defeated!', 'beast-down');
    return true;
  }
  function resetTrackBoss() { tboss = null; scars = []; tbossVisits = 0; tbossNextAt = 0; tbossReturnLap = 0; tbossLap = 0; tbossWaitLap = 0; }
  // ---- Drawing (called per road segment, like the mech): scars on the road, the warning, the beast itself.
  function drawTrackBossParts(s, a, b, t) {
    for (const c of scars) {
      if (Math.floor(mod(c.distance, LENGTH) / SEG) !== s.index || s.depth < 2) continue;
      const x = b.x + b.w * c.lane, r = b.w * .3, age = time - c.at;
      ctx.save();
      if (c.type === 'ice') {
        ctx.fillStyle = 'rgba(190,250,255,.75)'; ctx.beginPath(); ctx.ellipse(x, b.y, r, r * .28, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, r * .03);
        for (let i = 0; i < 5; i++) { const an = i * 1.3; line(x, b.y, x + Math.cos(an) * r * .8, b.y + Math.sin(an) * r * .2, '#ffffffb0', Math.max(1, r * .03)); }
      } else {
        const rim = c.type === 'lava' ? '#ff6a1a' : c.type === 'sand' ? '#ffc94a' : '#ff7ad9';
        ctx.fillStyle = c.type === 'lava' ? `rgba(255,${90 + 40 * Math.sin(time * 6)},20,.9)` : '#120a14';
        ctx.beginPath(); ctx.ellipse(x, b.y, r, r * .28, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rim; ctx.globalAlpha = .55 + .45 * Math.max(0, 1 - age / 5); ctx.lineWidth = Math.max(1.5, r * .1); ctx.stroke();
        if (c.type === 'lava' && !lowFx()) { ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { const k = mod(time * 1.5 + i / 3, 1); ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(x + (i - 1) * r * .4, b.y - k * r * .3, r * .06, 0, TAU); ctx.fill(); } }
      }
      ctx.restore();
    }
    const m = tboss; if (!m) return;
    const def = TRACK_BOSSES[m.kind], bodySeg = Math.floor(mod(m.distance, LENGTH) / SEG), hitSeg = Math.floor(mod(m.distance - TB_REACH, LENGTH) / SEG);
    if (s.index === hitSeg && s.depth > 3 && m.phase === 'warn' && !m.dying && !m.leaving) {
      const tx = b.x + b.w * m.lane, pulse = .5 + .4 * Math.sin(time * 16);
      ctx.save(); ctx.strokeStyle = def.color; ctx.globalAlpha = pulse; ctx.lineWidth = Math.max(2, b.w * .02);
      for (const k of [1, .55]) { ctx.beginPath(); ctx.ellipse(tx, b.y, b.w * .3 * k, b.w * .085 * k, 0, 0, TAU); ctx.stroke(); }
      // What is coming: sand ripples, a tentacle's shadow, a falling boulder or comet.
      const f = Math.min(1, m.t / TB_WARN);
      if (m.kind === 'golem' || m.kind === 'comet') {
        const sy = b.y - b.w * 2.2 * (1 - f), sx = tx + (m.kind === 'comet' ? b.w * 1.4 * (1 - f) : 0), r = b.w * (.08 + f * .1);
        ctx.globalAlpha = 1; ctx.fillStyle = m.kind === 'golem' ? '#3a1a10' : '#fff0fb'; ctx.shadowColor = def.color; ctx.shadowBlur = lowFx() ? 0 : 20;
        if (m.kind === 'comet') line(sx, sy, sx + b.w * .8, sy - b.w * .7, def.color, Math.max(2, r * .8));
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill(); ctx.strokeStyle = def.color; ctx.lineWidth = Math.max(1, r * .2); ctx.stroke();
      } else if (m.kind === 'worm') {
        ctx.globalAlpha = .7; ctx.strokeStyle = '#ffe2a0';
        for (let i = 0; i < 3; i++) { const k = mod(time * 2 + i / 3, 1); ctx.lineWidth = Math.max(1, b.w * .01); ctx.beginPath(); ctx.ellipse(tx, b.y, b.w * .32 * k, b.w * .09 * k, 0, 0, TAU); ctx.stroke(); }
      } else {
        ctx.globalAlpha = .35 * f; ctx.fillStyle = '#04121c'; ctx.beginPath(); ctx.ellipse(tx, b.y, b.w * .22, b.w * .06, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    if (s.index === bodySeg && s.depth > 3) drawTrackBossBody(m, def, a, b, t);
  }
  function drawTrackBossBody(m, def, a, b, t) {
    const u = b.w * (m.kind === 'kraken' ? 1.15 : .95), sink = m.dying ? Math.min(1, (time - m.dying) / 2.4) : 0, flash = m.hitFlash && time - m.hitFlash < .12;
    const open = m.phase === 'open' && !m.dying && !m.leaving, wx = b.x + b.w * tbossWeakLane(m), glowR = u * (.22 + .05 * Math.sin(time * 10));
    ctx.save(); ctx.translate(0, sink * u * 2);
    const weakSpot = (x, y, r) => {
      ctx.save(); ctx.shadowColor = def.color; ctx.shadowBlur = lowFx() ? 0 : 30; ctx.fillStyle = flash ? '#ffffff' : open ? def.color : def.color + '50';
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
      if (open) { ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = .5 + .5 * Math.sin(time * 14); ctx.lineWidth = Math.max(1.5, r * .12); ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, TAU); ctx.stroke(); ctx.restore(); }
      if (open) { ctx.fillStyle = '#ffd23f'; for (let i = 0; i < m.hp; i++) ctx.fillRect(x - m.hp * r * .14 + i * r * .28, y - r * 2.1, r * .2, r * .14); }
    };
    if (m.kind === 'worm') {
      // A segmented worm arching out of the sand; when open, its head rears up over the lane with the mouth wide.
      const body = flash ? '#ffffff' : '#b98444', hx = open ? wx : b.x + b.w * .55, hy = b.y - (open ? u * 2.2 : u * .9 + Math.sin(time * 2) * u * .1);
      const bx = b.x + b.w * 1.35, by = b.y, cx = (bx + hx) / 2 + b.w * .35, cy = Math.min(by, hy) - u * 1.1;
      const at = k => [(1 - k) ** 2 * bx + 2 * (1 - k) * k * cx + k * k * hx, (1 - k) ** 2 * by + 2 * (1 - k) * k * cy + k * k * hy];
      ctx.lineCap = 'round'; ctx.strokeStyle = '#6e4620'; ctx.lineWidth = u * .62; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx, cy, hx, hy); ctx.stroke();
      ctx.strokeStyle = body; ctx.lineWidth = u * .5; ctx.stroke();
      for (let i = 1; i < 10; i++) { const [x, y] = at(i / 10); ctx.fillStyle = '#7a4e22'; ctx.beginPath(); ctx.ellipse(x, y, u * .26, u * .07, Math.sin(i) * .3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#e8c98a'; ctx.beginPath(); ctx.ellipse(bx, by, u * .7, u * .16, 0, 0, TAU); ctx.fill(); // the sand it bursts from
      if (!lowFx()) for (let i = 0; i < 8; i++) { const k = mod(time * 1.6 + i / 8, 1); ctx.fillStyle = `rgba(232,201,138,${1 - k})`; ctx.beginPath(); ctx.arc(bx + (random(i) - .5) * u * 1.4, by - k * u * .9, u * .05, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#5a3412'; ctx.beginPath(); ctx.arc(hx, hy, u * .34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4e6c8'; for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; polygon([[hx + Math.cos(an) * u * .3, hy + Math.sin(an) * u * .3], [hx + Math.cos(an + .15) * u * .18, hy + Math.sin(an + .15) * u * .18], [hx + Math.cos(an - .15) * u * .18, hy + Math.sin(an - .15) * u * .18]], '#f4e6c8'); }
      weakSpot(hx, hy, glowR * (open ? 1 : .6));
    } else if (m.kind === 'kraken') {
      // A frozen kraken behind the road: a dome of a head, tentacles curling on both sides, one huge eye.
      const hx = b.x, hy = b.y - u * 1.6, skin = flash ? '#ffffff' : '#2c5a78';
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = skin; ctx.lineCap = 'round'; ctx.lineWidth = u * (.18 - i * .04); ctx.beginPath(); ctx.moveTo(hx + side * u * (.4 + i * .2), hy + u * .5);
        for (let k = 1; k <= 6; k++) ctx.lineTo(hx + side * u * (.5 + i * .35 + k * .28), hy + u * .5 + k * u * .2 - Math.sin(time * 2.5 + k + i) * u * .25);
        ctx.stroke();
      }
      ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(hx, hy, u * .9, u * 1.05, 0, Math.PI, TAU); ctx.ellipse(hx, hy, u * .9, u * .45, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#bff6ff60'; for (let i = 0; i < 6; i++) ctx.fillRect(hx - u * .6 + i * u * .22, hy - u * .7 + (i % 2) * u * .2, u * .06, u * .2);
      if (open) weakSpot(hx, hy - u * .1, glowR * 1.3);
      else { ctx.fillStyle = '#0a1a26'; ctx.beginPath(); ctx.ellipse(hx, hy - u * .1, u * .3, u * .03, 0, 0, TAU); ctx.fill(); }
    } else if (m.kind === 'golem') {
      // A golem of black rock on the road, glowing cracks; when open its chest splits to show the molten core.
      const gx = b.x, gy = b.y, rock = flash ? '#ffffff' : '#4a2a22', glow = '#ff6a1a';
      const raise = m.phase === 'warn' ? Math.min(1, m.t / .4) : 0;
      for (const l of [-1, 1]) polygon([[gx + l * u * .2, gy], [gx + l * u * .55, gy], [gx + l * u * .45, gy - u * 1.1], [gx + l * u * .15, gy - u * 1.1]], rock, glow + '80', 1);
      polygon([[gx - u * .7, gy - u * 1.05], [gx + u * .7, gy - u * 1.05], [gx + u * .85, gy - u * 2.4], [gx - u * .85, gy - u * 2.4]], rock, glow, 1.5);
      for (const l of [-1, 1]) polygon([[gx + l * u * .85, gy - u * 2.3], [gx + l * u * 1.25, gy - u * (2.1 + raise * 1.2)], [gx + l * u * 1.1, gy - u * (1.3 + raise * 1.8)], [gx + l * u * .8, gy - u * 1.6]], rock, glow + '80', 1);
      polygon([[gx - u * .3, gy - u * 2.4], [gx + u * .3, gy - u * 2.4], [gx + u * .25, gy - u * 2.85], [gx - u * .25, gy - u * 2.85]], rock);
      line(gx - u * .15, gy - u * 2.62, gx + u * .15, gy - u * 2.62, glow, Math.max(2, u * .06));
      for (let i = 0; i < 4; i++) line(gx - u * .5 + i * u * .3, gy - u * 1.2, gx - u * .35 + i * u * .25, gy - u * 2.2, glow + 'a0', Math.max(1, u * .02));
      if (raise > 0) { ctx.fillStyle = '#3a1a10'; ctx.beginPath(); ctx.arc(gx, gy - u * 3.2 * raise - u * .3, u * .35, 0, TAU); ctx.fill(); ctx.strokeStyle = glow; ctx.lineWidth = Math.max(1, u * .04); ctx.stroke(); }
      weakSpot(gx, gy - u * 1.75, glowR * (open ? 1.2 : .5));
    } else {
      // The comet swarm: small comets streaking around one big core comet that weaves from side to side.
      for (let i = 0; i < 6; i++) {
        const an = time * (1 + i * .2) + i, x = b.x + Math.cos(an) * b.w * (.6 + i * .12), y = b.y - u * (1.8 + Math.sin(an * 1.3) * .6);
        line(x, y, x + u * .5, y - u * .4, def.color + '80', Math.max(1, u * .05)); ctx.fillStyle = '#fff0fb'; ctx.beginPath(); ctx.arc(x, y, u * .08, 0, TAU); ctx.fill();
      }
      const cy = b.y - u * 1.9;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(wx, cy, wx + u * 2, cy - u * 1.6); g.addColorStop(0, def.color + 'c0'); g.addColorStop(1, def.color + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(wx - u * .3, cy); ctx.lineTo(wx + u * 2, cy - u * 1.6); ctx.lineTo(wx + u * .3, cy); ctx.fill(); ctx.restore();
      ctx.fillStyle = flash ? '#ffffff' : '#4a2a5a'; ctx.beginPath(); ctx.arc(wx, cy, u * .42, 0, TAU); ctx.fill();
      weakSpot(wx, cy, glowR * (open ? 1.1 : .55));
    }
    ctx.restore();
  }
