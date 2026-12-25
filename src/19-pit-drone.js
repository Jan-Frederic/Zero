  // ==== Pit lane (long circuits) and the repair drone.
  // The pit lane runs along the right half of the road just before the long second half of a lap. Keep right inside it:
  // the speed limiter kicks in and the crew refills shield, boost and laser cells while you roll through.
  const PIT_START = BASE_COUNT - 10, PIT_LEN = 85, PIT_LANE = .45, PIT_SPEED = 5200, PIT_WARN = 25;
  let pit = null; // { inside, gain, ammo, done } while the player is in or before a pit lane
  const inPitLane = (seg, x) => !!(seg.pit && seg.pit.k >= 0 && seg.pit.k < seg.pit.len && x / tracks[trackIndex].width > PIT_LANE);
  function updatePit(dt, seg, track) {
    const z = seg.pit;
    if (!z) { pit = null; return false; }
    if (!pit) {
      pit = { inside: false, gain: 0, ammo: 0, done: false };
      if (z.k < 0) { showMessage('PIT LANE AHEAD  /  KEEP RIGHT FOR REPAIRS', 1.6); robotSay('Pit lane ahead', 'pit-lane'); }
    }
    if (inPitLane(seg, playerX) && !pit.done) {
      if (!pit.inside) { pit.inside = true; playToneSweep(300, 180, .3, 'square', .05); }
      if (speed > PIT_SPEED) speed = Math.max(PIT_SPEED, speed - 26000 * dt);
      const before = shield; shield = Math.min(100, shield + 55 * dt); pit.gain += shield - before;
      energy = Math.min(100, energy + 70 * dt);
      pit.ammo += dt; if (pit.ammo > .35) { pit.ammo = 0; laserAmmo = Math.min(laserCap(), laserAmmo + 1); }
      showMessage(`PIT STOP  ·  REPAIRING ${Math.round(shield)}%`, .3);
      if (Math.random() < dt * 8) playToneSweep(1400 + Math.random() * 600, 900, .05, 'square', .02); // the crew's wrenches
    }
    if (pit.inside && !pit.done && (z.k >= z.len - 2 || !inPitLane(seg, playerX))) {
      pit.done = true; playToneSweep(500, 1300, .35, 'sine', .06);
      showMessage(`PIT STOP DONE  +${Math.round(pit.gain)}% SHIELD`, 1.8);
      raceStats.pits = (raceStats.pits || 0) + 1;
      if (pit.gain >= 50) unlockAchievement('pit');
    }
    return false;
  }
  // The repair drone: a power-up on the long circuits. It flies beside the ship and patches the hull for a while.
  const DRONE_REPAIR = 4.5;
  function updateRepairDrone(dt) {
    if (powerOn('drone') && shield < 100) shield = Math.min(100, shield + DRONE_REPAIR * dt);
  }
  function drawRepairDrone(x, y, size) {
    if (!powerOn('drone')) return;
    const dx = x + size * .95 + Math.sin(time * 1.7) * size * .08, dy = y - size * .55 + Math.sin(time * 3.1) * size * .1, r = size * .16;
    ctx.save();
    // The repair beam to the hull, while there is something to repair.
    if (shield < 100) {
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(125,255,176,${.45 + .3 * Math.sin(time * 20)})`; ctx.lineWidth = Math.max(1.5, r * .25);
      ctx.beginPath(); ctx.moveTo(dx, dy + r * .6); ctx.lineTo(x + size * .2 + Math.sin(time * 9) * size * .15, y - size * .05); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.translate(dx, dy);
    ctx.fillStyle = '#12302a'; ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = Math.max(1, r * .15);
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * .55, 0, 0, TAU); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) { // spinning rotors
      ctx.save(); ctx.translate(s * r * 1.2, -r * .45); ctx.scale(Math.abs(Math.sin(time * 30 + s)), 1);
      ctx.fillStyle = '#c8ffe2a0'; ctx.beginPath(); ctx.ellipse(0, 0, r * .7, r * .12, 0, 0, TAU); ctx.fill(); ctx.restore();
      line(s * r * .7, -r * .2, s * r * 1.2, -r * .45, '#7dffb0', Math.max(1, r * .1));
    }
    ctx.fillStyle = Math.sin(time * 8) > 0 ? '#7dffb0' : '#1f5a43'; ctx.beginPath(); ctx.arc(0, r * .05, r * .22, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // Visible damage: cracks below 60% shield, sparks below 40%, a smoke trail below 25%.
  function drawShipDamage(x, y, size) {
    if (mode !== 'racing' || shield >= 60) return;
    const k = size / 100, hurt = 1 - shield / 60;
    ctx.save();
    if (shield < 25) {
      for (let i = 0; i < 10; i++) { // smoke puffs drift back towards the camera and grow
        const p = mod(time * 1.4 + i / 10, 1), side = i % 2 ? 1 : -1;
        ctx.fillStyle = `rgba(${60 + i * 4},${55 + i * 3},${70 + i * 3},${.5 * (1 - p)})`;
        ctx.beginPath(); ctx.arc(x + side * 30 * k + Math.sin(i * 7 + time) * 12 * k * p, y + (20 + p * 140) * k, (8 + p * 34) * k, 0, TAU); ctx.fill();
      }
    }
    ctx.translate(x, y); ctx.scale(k, k);
    ctx.strokeStyle = `rgba(20,10,25,${.5 + hurt * .4})`; ctx.lineWidth = 2.2;
    const cracks = [[[-70, 4], [-58, -2], [-62, 10], [-48, 6]], [[20, -40], [12, -28], [18, -18], [8, -8]], [[60, 2], [72, 12], [66, 16]], [[-18, -52], [-8, -40], [-14, -30]]];
    cracks.slice(0, 1 + Math.floor(hurt * 3.99)).forEach(c => { ctx.beginPath(); c.forEach(([cx, cy], i) => i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy)); ctx.stroke(); });
    if (shield < 40 && !lowFx()) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        if (random(Math.floor(time * 14) * 7 + i) > .45) continue;
        const sx = (random(i + Math.floor(time * 14)) - .5) * 150, sy = (random(i * 3 + Math.floor(time * 14)) - .5) * 60;
        line(sx, sy, sx + (random(i + 9) - .5) * 30, sy + random(i + 5) * 24, i % 2 ? '#ffe46b' : '#ff9a3d', 2.5);
      }
    }
    ctx.restore();
  }
  // Drawn on the road: the pit lane on the right half, the entry gantry, PIT markings and the garages beside the road.
  function drawPitLane(s, a, b, t) {
    const z = s.pit;
    if (z.k < 0) {
      if (z.k % 6 === 0 && s.depth > 3) for (const off of [0, .18]) polygon([[a.x + a.w * (.55 + off), a.y], [b.x + b.w * (.67 + off), lerp(a.y, b.y, .5)], [a.x + a.w * (.55 + off), b.y], [a.x + a.w * (.6 + off), lerp(a.y, b.y, .5)]], '#ffd23fc0');
      return;
    }
    roadStrip(a, b, PIT_LANE, 1, z.k % 2 ? '#1d1a24' : '#24202c');
    if (z.k % 4 < 2) roadStrip(a, b, PIT_LANE - .008, PIT_LANE + .008, '#ffffffc0');
    roadStrip(a, b, .95, 1, z.k % 2 ? '#ff3b4e' : '#ffffff');
    if (z.k % 12 === 6 && s.depth > 3 && s.depth < 70) {
      const w = lerp(a.w, b.w, .5); ctx.save(); ctx.fillStyle = '#ffd23f'; ctx.font = `bold ${Math.max(6, w * .14)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center';
      ctx.translate(lerp(a.x, b.x, .5) + w * .72, lerp(a.y, b.y, .5)); ctx.scale(1, .45); ctx.fillText('PIT', 0, 0); ctx.restore();
    }
    // Garages along the right side, every few segments, with the crew's light on.
    if (z.k % 8 === 2 && s.depth > 4 && s.depth < 110) {
      const x0 = a.x + a.w * 1.22, x1 = a.x + a.w * 1.7, h = a.w * .32;
      polygon([[x0, a.y], [x1, a.y], [x1, a.y - h], [x0, a.y - h]], '#1a1630', t.second + '80', 1);
      polygon([[x0 + (x1 - x0) * .15, a.y], [x1 - (x1 - x0) * .15, a.y], [x1 - (x1 - x0) * .15, a.y - h * .7], [x0 + (x1 - x0) * .15, a.y - h * .7]], z.k % 16 === 2 ? '#ffd23f90' : '#7dffb070');
    }
    // The entry gantry: two posts and a sign over the pit lane.
    if (z.k === 0 && s.depth > 2) {
      const h = a.w * .55, l = a.x + a.w * (PIT_LANE - .03), r = a.x + a.w * 1.08;
      line(l, a.y, l, a.y - h, '#c9c2e0', Math.max(1, a.w * .012)); line(r, a.y, r, a.y - h, '#c9c2e0', Math.max(1, a.w * .012));
      polygon([[l, a.y - h], [r, a.y - h], [r, a.y - h * .75], [l, a.y - h * .75]], '#ffd23f', '#1a1630', 2);
      ctx.save(); ctx.fillStyle = '#1a1630'; ctx.font = `bold ${Math.max(6, h * .2)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PIT ▸ REPAIRS', (l + r) / 2, a.y - h * .875); ctx.restore();
    }
  }
