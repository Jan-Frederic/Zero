  // ==== Black hole escape (game mode): a black hole swallows the circuit behind the ship. It starts slower than the ship
  // and speeds up every second; it never falls more than ESC_MAX_GAP behind. Every ESC_LEVEL_KM the track warps wilder
  // (stronger curves). The score is the distance before the hole catches up. Rivals it reaches are swallowed.
  const ESC_START_GAP = 6000, ESC_MAX_GAP = 9000, ESC_SPEED = 10000, ESC_ACCEL = 50, ESC_LEVEL_KM = 1.2, ESC_COLOR = '#b06bff';
  /** @type {any} */
  let escapeRun = null;
  let curveWarp = 1;
  const escapeKm = () => distance / BASE_LENGTH * KM_PER_LAP;
  // The result card speaks in kilometres for an escape; every other race gets its usual labels back.
  const ESC_LABELS = ['result-of', 'result-time-label', 'result-lap-label'];
  /** @type {string[] | null} */
  let resultLabels = null;
  function escapeLabels(on) {
    resultLabels = resultLabels || ESC_LABELS.map(id => $(id).textContent);
    const text = on ? ['KM', 'TIME SURVIVED', 'TRACK WARP'] : resultLabels;
    ESC_LABELS.forEach((id, i) => { $(id).textContent = text[i]; });
  }
  function startEscape() {
    escapeLabels(false); curveWarp = 1; document.body.classList.remove('hole-near');
    escapeRun = gameMode() === 'escape' && !customRun ? { hole: null, last: 0, t: 0, level: 0, swallowed: 0 } : null;
  }
  function updateEscape(dt) {
    if (!escapeRun || mode !== 'racing') return;
    const e = escapeRun; e.t += dt;
    // Placed on the first racing frame: startRace resets the distance after the mode is set up.
    if (e.hole === null) e.hole = distance - ESC_START_GAP;
    // Set back by a fall (loop gap, collapsed bridge)? The hole is set back just as far: no instant swallow.
    if (distance < e.last) e.hole -= e.last - distance;
    e.last = distance;
    // It winds up over the first four seconds, so a standing start is not swallowed.
    e.hole = Math.max(e.hole + (ESC_SPEED + e.t * ESC_ACCEL) * Math.min(1, e.t / 4) * dt, distance - ESC_MAX_GAP);
    const gap = distance - e.hole;
    document.body.classList.toggle('hole-near', gap < 2500);
    if (gap < 2500) shake = Math.max(shake, (2500 - gap) / 2500 * .5);
    for (const r of rivals) if (r.alive && r.distance - 1050 < e.hole) { r.alive = false; e.swallowed++; }
    const level = Math.floor(escapeKm() / ESC_LEVEL_KM);
    if (level > e.level) {
      e.level = level; curveWarp = Math.min(2.6, 1 + level * .2);
      showCallout(`🕳 WARP ${level}`, ESC_COLOR); showMessage(`THE TRACK TWISTS  /  CURVES ×${curveWarp.toFixed(1)}`, 1.6);
      playToneSweep(180, 60, .7, 'sawtooth', .07); screenFlash = Math.max(screenFlash, .3);
    }
    if (escapeKm() >= 10) unlockAchievement('horizon');
    if (gap <= 0) { showMessage('SWALLOWED BY THE BLACK HOLE', 2); playExplosionSound(1.4); finishEscape(); }
  }
  function finishEscape() {
    hideRadio(); recordRaceStats(false);
    const km = escapeKm(), best = profile.stats.escapeBest || 0, record = km > best;
    if (record) profile.stats.escapeBest = km;
    saveProfile(); addCredits(Math.round(km * 40), `${km.toFixed(1)} KM ESCAPED`);
    mode = 'finished'; boosting = false; invasionArmed = false; advanceTrack = false; curveWarp = 1;
    document.body.classList.remove('boosting', 'hole-near'); document.body.classList.add('paused');
    $('result-eyebrow').textContent = `BLACK HOLE ESCAPE / ${tracks[trackIndex].name}`; $('result-title').textContent = record ? 'NEW RECORD!' : 'SWALLOWED.';
    $('result-position').textContent = km.toFixed(1); $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = `WARP ${escapeRun.level}  ·  ${escapeRun.swallowed} RIVALS SWALLOWED`;
    $('result-record').textContent = record ? `✦ ${km.toFixed(1)} KM — NEW RECORD` : `${km.toFixed(1)} KM  ·  RECORD ${best.toFixed(1)} KM`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    escapeLabels(true); $('results').classList.remove('hidden');
    soundEffect(220, .8); if (record) playFanfare();
  }
  // The hole rises from the bottom of the screen as it closes in: a black core, a spinning purple accretion ring.
  function drawEscapeHole() {
    if (!escapeRun || escapeRun.hole === null) return;
    const gap = Math.max(0, distance - escapeRun.hole), near = 1 - Math.min(1, gap / ESC_MAX_GAP);
    const r = Math.max(W, H) * (.12 + near * .55), cx = W / 2, cy = H + r * (.75 - near * .45);
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, r * .2, cx, cy, r);
    g.addColorStop(0, '#000000'); g.addColorStop(.55, '#05000c'); g.addColorStop(.8, '#3a0a6acc'); g.addColorStop(1, '#b06bff00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(2, r * .03);
    for (let k = 0; k < 6; k++) {
      const a0 = time * (1.6 + k * .2) + k * 1.05;
      ctx.strokeStyle = k % 2 ? '#ff4eb8aa' : '#b06bffcc'; ctx.beginPath(); ctx.arc(cx, cy, r * (.62 + k * .045), a0, a0 + .9); ctx.stroke();
    }
    ctx.restore();
  }
