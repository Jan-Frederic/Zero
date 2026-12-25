  // ==== Epochs (mutator): every lap is another era. 1985 is a green vector world where pixel walls stand on the road,
  // 2097 is the race as it is, 3000 is a crystal future where crystal shards grow out of the asphalt and slow the ship
  // down. The look is a GPU filter on the race canvas (cheap); the walls and shards share sites that sit empty in 2097.
  const EPOCHS = [
    { year: 1985, name: 'VECTOR AGE', color: '#5dff7a' },
    { year: 2097, name: 'NEON AGE', color: '#ff4eb8' },
    { year: 3000, name: 'CRYSTAL AGE', color: '#9ff4ff' },
  ];
  let epochIndex = -1, epochHits = new Set(), epochsSeen = 0;
  const epochsOn = () => mutator('epochs') && !customRun;
  const epochOf = l => epochsOn() ? (l - 1) % 3 : 1;
  function placeEpochSites() {
    for (const s of segments) delete s.epoch;
    if (!epochsOn()) return;
    const free = s => !s.clear && !s.fork && !s.tube && !s.loop && !s.collapse && !s.zerog && !s.teleport && !s.pit && !s.chip && !s.prop && !s.hazard && !s.trampoline && !s.stargate && !s.powerup && !s.shortcut && s.shortcutLead === undefined;
    // One site at least every 14 segments where the road is free (the next free segment after each mark).
    for (let i = START_GRID + 40, last = -99, k = 0; i < COUNT - 20; i++) {
      if (i - last < 14 || !free(segments[i])) continue;
      segments[i].epoch = { lane: [-.5, 0, .5, -.25, .25][k++ % 5] }; last = i;
    }
  }
  function resetEpochs() { epochIndex = -1; epochHits = new Set(); epochsSeen = 0; document.body.classList.remove('era-0', 'era-1', 'era-2'); }
  // Called every frame while racing: switches the era when the lap changes.
  function updateEpoch() {
    const e = epochOf(lap);
    if (e === epochIndex) return;
    const first = epochIndex < 0; epochIndex = e;
    document.body.classList.remove('era-0', 'era-1', 'era-2'); if (epochsOn()) document.body.classList.add(`era-${e}`);
    if (!epochsOn()) return;
    epochsSeen++;
    const ep = EPOCHS[e]; showCallout(`⌛ ${ep.year}`, ep.color); showMessage(`${ep.name}  /  ${e === 0 ? 'JUMP THE PIXEL WALLS' : e === 2 ? 'DODGE THE CRYSTALS' : 'BACK TO NEON'}`, 1.8);
    if (!first) { screenFlash = Math.max(screenFlash, .5); playToneSweep(e === 0 ? 300 : 1400, e === 0 ? 1200 : 200, .6, e === 0 ? 'square' : 'sine', .06); }
    if (epochsSeen >= 4) unlockAchievement('chrono');
  }
  // Hits on the current segment: a pixel wall (1985) unless jumped, a crystal shard (3000) unless steered round.
  function hitEpochSite(roadSegment, id, track) {
    const site = roadSegment.epoch;
    if (!site || epochIndex === 1 || epochHits.has(id) || mode !== 'racing') return;
    if (Math.abs(playerX - site.lane * track.width) > .16 * track.width) return;
    if (epochIndex === 0 && jumpHeight > 35) return;
    epochHits.add(id); shake = .7; playImpactSound(.8);
    if (epochIndex === 0) {
      speed *= .8; showMessage('PIXEL WALL!  ' + shieldText(10), 1); createExplosion(distance + 1050, site.lane * track.width, '#5dff7a', .6);
      if (damageShield(10)) updateHUD();
    } else {
      speed *= .7; showMessage('CRYSTAL SHATTERED!  /  SPEED -30%', 1); createExplosion(distance + 1050, site.lane * track.width, '#9ff4ff', .7);
    }
  }
  // 1985: a green wireframe block; 3000: a cluster of glowing crystal shards.
  function drawEpochSite(s) {
    if (epochIndex === 1 || epochIndex < 0) return;
    const a = s.p1, b = s.p2, w = lerp(a.w, b.w, .5), x = lerp(a.x, b.x, .5) + w * s.epoch.lane, y = lerp(a.y, b.y, .5), r = w * .13;
    if (r < 2) return;
    ctx.save();
    if (epochIndex === 0) {
      const h = r * 1.6, d = r * .5;
      ctx.strokeStyle = '#5dff7a'; ctx.lineWidth = Math.max(1, r * .08); ctx.fillStyle = '#04280c'; ctx.shadowColor = '#5dff7a'; ctx.shadowBlur = 12;
      ctx.fillRect(x - r, y - h, r * 2, h); ctx.strokeRect(x - r, y - h, r * 2, h);
      ctx.beginPath(); ctx.moveTo(x - r, y - h); ctx.lineTo(x - r + d, y - h - d); ctx.lineTo(x + r + d, y - h - d); ctx.lineTo(x + r, y - h); ctx.moveTo(x + r + d, y - h - d); ctx.lineTo(x + r + d, y - d); ctx.lineTo(x + r, y); ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalAlpha = .5;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - r, y - h * k / 4); ctx.lineTo(x + r, y - h * k / 4); ctx.moveTo(x - r + r * k / 2, y - h); ctx.lineTo(x - r + r * k / 2, y); ctx.stroke(); }
    } else {
      ctx.shadowColor = '#9ff4ff'; ctx.shadowBlur = 18;
      for (const [dx, hh, tilt] of [[-.55, 1.5, -.25], [0, 2.3, 0], [.5, 1.7, .3]]) {
        const bx = x + dx * r, top = y - hh * r, lean = tilt * r;
        const g = ctx.createLinearGradient(bx, top, bx, y); g.addColorStop(0, '#effeff'); g.addColorStop(1, '#3fa8ff88');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - r * .32, y); ctx.lineTo(bx + lean, top); ctx.lineTo(bx + r * .32, y); ctx.closePath(); ctx.fill();
      }
      ctx.shadowBlur = 0; ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = Math.max(1, r * .05); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 2.3 * r); ctx.stroke();
    }
    ctx.restore();
  }
