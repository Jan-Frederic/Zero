  // ==== Grind rails: glowing rails run along the road edge in stretches (some on both sides). Steer onto one and the
  // ship locks on and grinds: faster, throwing sparks, and the grind time pays a GRIND stunt when you leave. Steering
  // away jumps off; where rails run on both sides it hops across to the other rail instead (RAIL HOP).
  const RAIL_LANE = .84, RAIL_LEN = 44, RAIL_MIN = 20, RAIL_HOP = .3;
  let grind = null, grindCooldown = 0, grindTotal = 0;
  function placeRails() {
    for (const s of segments) delete s.rail;
    if (customRun && customTrack) return;
    // Structures (tubes, loops, forks, zones) and edge items rule a rail out; items in the middle of the road do not.
    const inner = o => !o || Math.abs(o.lane) + (o.radius || .1) < RAIL_LANE - .1;
    const free = s => !s.clear && !s.fork && !s.tube && !s.loop && !s.collapse && !s.zerog && !s.teleport && !s.pit && !s.chip && !s.prop && !s.shortcut && s.shortcutLead === undefined
      && inner(s.hazard) && inner(s.trampoline) && inner(s.stargate) && inner(s.powerup);
    let n = 0;
    for (let i = START_GRID + 20; i < COUNT - RAIL_MIN - 4;) {
      let run = 0; while (i + run < COUNT - 2 && run < RAIL_LEN + 4 && free(segments[i + run])) run++;
      if (run < RAIL_MIN + 4) { i += run + 1; continue; }
      const len = run - 4, sides = n % 2 === 1 ? [-1, 1] : [(n + trackIndex) % 2 ? 1 : -1];
      for (let j = 0; j < len; j++) segments[i + 2 + j].rail = { sides, k: j, len };
      n++; i += len + 90;
    }
  }
  function endGrind(track) {
    if (!grind) return;
    const secs = time - grind.started;
    if (secs > .3) stunt('GRIND', Math.round(30 + secs * 55));
    grindTotal += secs; if (grindTotal >= 4) unlockAchievement('grinder');
    playerX = grind.side * (RAIL_LANE - .1) * track.width; grind = null; grindCooldown = .5;
  }
  // Returns nothing: it moves the ship along the rail (and keeps its speed up) while grinding.
  function updateGrind(dt, seg, track, steer) {
    grindCooldown = Math.max(0, grindCooldown - dt);
    const r = seg.rail;
    if (grind && grind.hop) {
      const h = grind.hop; h.t = Math.min(1, h.t + dt / RAIL_HOP);
      playerX = lerp(h.from, h.to, h.t * h.t * (3 - 2 * h.t)) * track.width; jumpHeight = Math.max(jumpHeight, Math.sin(h.t * Math.PI) * 70);
      if (h.t >= 1) { grind.side = -grind.side; grind.hop = null; grind.away = 0; stunt('RAIL HOP', 90); playToneSweep(900, 1800, .12, 'triangle', .04); }
      return;
    }
    if (grind) {
      if (!r || !r.sides.includes(grind.side) || mode !== 'racing') { endGrind(track); return; }
      if (steer * grind.side < -.45) {
        grind.away += dt;
        if (grind.away > .16) {
          if (r.sides.includes(-grind.side) && r.k < r.len - 4) grind.hop = { t: 0, from: grind.side * RAIL_LANE, to: -grind.side * RAIL_LANE };
          else endGrind(track);
          return;
        }
      } else grind.away = 0;
      playerX = grind.side * RAIL_LANE * track.width;
      if (!boosting) speed = Math.min(Math.max(speed, speed + 2600 * dt), 12400 * machines[shipIndex].top * topSpeed());
      energy = Math.min(100, energy + dt * 6);
      if (random(time * 97) < .7) particles.push({ x: W * .5 + grind.side * 42, y: H * .8, vx: -grind.side * random(time * 51) * 320 - 60 * grind.side, vy: -random(time * 71) * 380, life: .35, color: random(time * 33) > .5 ? '#ffd35a' : '#ffffff' });
      return;
    }
    if (!r || grindCooldown > 0 || jumpHeight > 30 || mode !== 'racing') return;
    for (const side of r.sides) {
      if (Math.abs(playerX - side * RAIL_LANE * track.width) < .07 * track.width) {
        grind = { side, started: time, away: 0, hop: null }; playerX = side * RAIL_LANE * track.width;
        playToneSweep(300, 700, .18, 'sawtooth', .04); showMessage('GRINDING!', .6); buzz([15]);
        return;
      }
    }
  }
  // The rail: a glowing bar on short posts along the road edge.
  function drawRail(s, a, b, t) {
    if (a.w < 2) return;
    const h = k => k.w * .035;
    for (const side of s.rail.sides) {
      const ax = a.x + a.w * side * RAIL_LANE, bx = b.x + b.w * side * RAIL_LANE, color = grind && grind.side === side ? '#ffd35a' : t.second;
      if (s.rail.k % 3 === 0) line(ax, a.y, ax, a.y - h(a), '#8a8ab0', Math.max(1, a.w * .012));
      line(ax, a.y - h(a), bx, b.y - h(b), color + '55', Math.max(2, a.w * .045));
      line(ax, a.y - h(a), bx, b.y - h(b), color, Math.max(1, a.w * .018));
      if (s.rail.k === 0 || s.rail.k === s.rail.len - 1) { ctx.fillStyle = color; ctx.fillRect(ax - a.w * .012, a.y - h(a) - a.w * .012, a.w * .024, a.w * .024); }
    }
  }
