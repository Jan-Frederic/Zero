  // ==== Destructible scenery: billboards, radio towers and cranes stand at the roadside. Steer towards one and fire:
  // the laser takes it down instead of a rival, it topples onto the road and crushes the rivals right under it, and the
  // wreck stays on the track as debris for the rest of the race (which can catch the player on the next lap).
  const PROP_KINDS = ['billboard', 'tower', 'crane'], PROP_LEN = { billboard: .75, tower: 1, crane: 1.25 }, PROP_FALL = .75;
  const PROP_TEXT = ['MORBID', '2097', 'ZERO', 'NEON', 'RACE'];
  function placeProps() {
    for (const s of segments) delete s.prop;
    if (customRun && customTrack) return;
    const free = s => !s.clear && !s.fork && !s.tube && !s.loop && !s.collapse && !s.zerog && !s.teleport && !s.pad && !s.hazard && !s.trampoline && !s.stargate && !s.powerup && !s.shortcut && s.shortcutLead === undefined && !s.pit && !s.chip;
    for (let i = START_GRID + 80 + trackIndex * 3; i < COUNT - 40; i += 110) {
      let k = i; for (let tries = 0; tries < 30 && !free(segments[k]); tries++) k = mod(k + 3, COUNT);
      if (!free(segments[k])) continue;
      const n = Math.floor(k / 110);
      segments[k].prop = { kind: PROP_KINDS[(n + trackIndex) % PROP_KINDS.length], side: (n + trackIndex) % 2 ? 1 : -1, state: 'up', fellAt: 0, crushed: false, text: PROP_TEXT[(n + trackIndex) % PROP_TEXT.length] };
    }
  }
  // Back to standing for a new race (and the debris cleared off the road).
  function resetProps() {
    for (const s of segments) {
      if (!s.prop) continue;
      s.prop.state = 'up'; s.prop.crushed = false;
      if (s.hazard && s.hazard.type === 'debris') delete s.hazard;
    }
  }
  // The prop the laser goes for: a standing one 2.5–12 k ahead on the side the player steers to.
  function propTarget(track) {
    const side = playerX > track.width * .45 ? 1 : playerX < -track.width * .45 ? -1 : 0;
    if (!side) return null;
    const first = Math.floor((distance + 1050 + 2500) / SEG), last = Math.floor((distance + 1050 + 12000) / SEG);
    for (let w = first; w <= last; w++) { const s = segments[mod(w, COUNT)]; if (s.prop && s.prop.state === 'up' && s.prop.side === side) return { s, at: w * SEG + SEG * .5 }; }
    return null;
  }
  function shootProp(hit, track) {
    const p = hit.s.prop; p.state = 'falling'; p.fellAt = time; p.at = hit.at;
    laserShots.push({ distance: hit.at, lane: p.side * 1.25 * track.width, color: track.second, mega: false, started: time, duration: .22, x: W * .5, y: H * .79 });
    createExplosion(hit.at, p.side * 1.2 * track.width, '#ffb347', .7); playLaserSound(); playImpactSound(.8);
    stunt('DEMOLITION', 90); showMessage(`${p.kind === 'crane' ? 'CRANE' : p.kind === 'tower' ? 'TOWER' : 'BILLBOARD'} DOWN  /  TIMBER!`, 1);
  }
  // A falling prop crushes the rivals that pass under it in the second half of its fall; after PROP_FALL seconds it
  // lands and the wreck becomes debris.
  function updateProps(track) {
    if (mode !== 'racing' && mode !== 'respawning') return;
    rivalsOnDebris(track);
    const first = Math.floor((distance - 4000) / SEG), last = Math.floor((distance + 30000) / SEG);
    for (let w = first; w <= last; w++) {
      const s = segments[mod(w, COUNT)], p = s.prop;
      if (!p || p.state !== 'falling' || time - p.fellAt < PROP_FALL * .5) continue;
      const len = PROP_LEN[p.kind], lane = p.side * (1 - len / 2), at = p.at || w * SEG;
      let crushed = 0;
      for (const r of rivals) {
        if (!r.alive || r.dying || Math.abs(r.distance - at) > 700 || Math.abs(r.x - lane) > len / 2 + .12) continue;
        if (hitRival(r, 99)) crushed++;
      }
      if (crushed) {
        showCallout(crushed > 1 ? `${crushed} RIVALS CRUSHED!` : 'RIVAL CRUSHED!', '#ffb347');
        raceStats.crushed = (raceStats.crushed || 0) + crushed;
        const st = profile.stats; st.propKills = (st.propKills || 0) + crushed; saveProfile();
        if (st.propKills >= 10) unlockAchievement('demolition');
      }
      if (time - p.fellAt < PROP_FALL) continue;
      p.state = 'down';
      if (!s.hazard) s.hazard = { type: 'debris', lane, radius: len / 2 * .9, index: s.index, phase: 0, kind: p.kind, side: p.side };
      shake = Math.max(shake, .5); playExplosionSound(.7);
      createExplosion(at, lane * track.width, '#ffb347', 1.1);
    }
  }
  // Rivals that run into the wreck are slowed down for a moment (once per pass).
  function rivalsOnDebris(track) {
    for (const r of rivals) {
      if (!r.alive || r.dying) continue;
      const s = segments[mod(Math.floor(r.distance / SEG), COUNT)], h = s.hazard;
      if (!h || h.type !== 'debris' || r.debrisLap === Math.floor(r.distance / SEG)) continue;
      if (Math.abs(r.x - h.lane) < h.radius + .08) { r.debrisLap = Math.floor(r.distance / SEG); r.empUntil = time + 1.2; createExplosion(r.distance, r.x * track.width, '#ffb347', .5); }
    }
  }
  // Standing or toppling, in screen space at the roadside (part 1 of the segment pass).
  function drawProp(s, t) {
    const p = s.prop, a = s.p1; if (p.state === 'down' || a.w < 3) return;
    const baseX = a.x + p.side * a.w * 1.22, y = a.y, k = a.w;
    const fall = p.state === 'falling' ? clamp((time - p.fellAt) / PROP_FALL, 0, 1) : 0;
    ctx.save(); ctx.translate(baseX, y); ctx.rotate(-p.side * fall * fall * Math.PI / 2);
    const neon = p.side < 0 ? t.edge : t.second;
    if (p.kind === 'billboard') {
      for (const dx of [-.16, .16]) line(dx * k, 0, dx * k, -.62 * k, '#3a3550', Math.max(1, k * .025));
      ctx.fillStyle = '#120f2a'; ctx.fillRect(-.3 * k, -.95 * k, .6 * k, .34 * k);
      ctx.strokeStyle = neon; ctx.lineWidth = Math.max(1, k * .012); ctx.strokeRect(-.3 * k, -.95 * k, .6 * k, .34 * k);
      if (k > 25) { ctx.fillStyle = neon; ctx.font = `800 ${Math.max(6, k * .13)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(p.text, 0, -.73 * k); }
    } else if (p.kind === 'tower') {
      polygon([[-.06 * k, 0], [.06 * k, 0], [.02 * k, -1.5 * k], [-.02 * k, -1.5 * k]], '#2a2540', neon + '88', Math.max(1, k * .008));
      for (let i = 1; i < 6; i++) line(-.05 * k * (1 - i / 7), -i * .25 * k, .05 * k * (1 - i / 7), -i * .25 * k, neon + '66', Math.max(1, k * .006));
      ctx.fillStyle = Math.sin(time * 6 + s.index) > 0 ? '#ff456d' : '#5a1020'; ctx.beginPath(); ctx.arc(0, -1.52 * k, Math.max(1.5, k * .025), 0, TAU); ctx.fill();
    } else {
      line(0, 0, 0, -1.25 * k, '#ffb347', Math.max(1.5, k * .03));
      line(.05 * k * p.side, -1.2 * k, -p.side * .95 * k, -1.2 * k, '#ffb347', Math.max(1.5, k * .022));
      line(.05 * k * p.side, -1.2 * k, .25 * k * p.side, -1.2 * k, '#6a5a40', Math.max(2, k * .05));
      line(-p.side * .8 * k, -1.2 * k, -p.side * .8 * k, -.85 * k, '#cfd6e4', Math.max(1, k * .006));
      ctx.fillStyle = '#4a3a20'; ctx.fillRect(-p.side * .8 * k - .05 * k, -.85 * k, .1 * k, .08 * k);
    }
    ctx.restore();
  }
  // The wreck lying across part of the road (drawn as a hazard).
  function drawDebris(s) {
    const h = s.hazard, a = s.p1, b = s.p2, w = lerp(a.w, b.w, .5), x0 = lerp(a.x, b.x, .5), y = lerp(a.y, b.y, .5);
    if (w < 3) return;
    const len = PROP_LEN[h.kind] || 1, from = x0 + h.side * w * 1.05, to = x0 + h.side * w * (1 - len), thick = Math.max(2, w * .07);
    ctx.save();
    line(from, y - thick * .3, to, y - thick * .3, '#2a2236', thick);
    const n = Math.max(2, Math.floor(Math.abs(to - from) / (thick * 1.6)));
    for (let i = 0; i < n; i += 2) { const f0 = i / n, f1 = (i + 1) / n; line(lerp(from, to, f0), y - thick * .3, lerp(from, to, f1), y - thick * .3, '#ffb347', thick * .45); }
    ctx.fillStyle = '#ff6a2a'; ctx.globalAlpha = .5 + .3 * Math.sin(time * 9 + s.index); ctx.beginPath(); ctx.arc(to, y - thick * .4, thick * .35, 0, TAU); ctx.fill();
    ctx.restore();
  }
