  // ==== Two race modes: knock-out and checkpoint rush.
  // ---- Knock-out: six laps; each time the player crosses the line the back of the field is out, until four are left.
  const KO_KEEP = [24, 18, 12, 8, 4];
  /** @type {any} */
  let knockout = null;
  // Called when the player completes a lap (not the last one). Returns true when the player is the one knocked out.
  function knockoutLap() {
    const keep = KO_KEEP[laps.length - 1];
    if (!knockout || !keep) return false;
    if (rank > keep) { knockout.out = laps.length; showKnockoutResults(); return true; }
    const out = rivals.filter(r => r.alive).sort((a, b) => b.distance - a.distance).slice(keep - 1);
    for (const r of out) { r.alive = false; r.boosting = false; r.dying = null; r.knockedOut = true; }
    const next = KO_KEEP[laps.length];
    showCallout(`⛔ ${out.length} KNOCKED OUT`, '#ff456d');
    showMessage(next ? `${keep} PILOTS LEFT  ·  NEXT CUT: TOP ${next}` : `FINAL ${keep}  ·  WIN IT!`, 2.2);
    playToneSweep(1200, 300, .5, 'sawtooth', .05); buzz([20, 30, 20]);
    return false;
  }
  // In the second half of a lap a pilot outside the cut gets a warning (and a red pulse round the screen).
  function updateKnockout() {
    if (!knockout || mode !== 'racing') return;
    const keep = KO_KEEP[laps.length], danger = !!keep && rank > keep && mod(distance, LENGTH) > LENGTH * .5;
    document.body.classList.toggle('ko-danger', danger);
    if (danger && time - (knockout.warnAt || -9) > 3) { knockout.warnAt = time; showMessage(`⛔ KNOCK-OUT ZONE  ·  P${rank}  ·  TOP ${keep} GO THROUGH`, 1.4); }
  }
  function showKnockoutResults() {
    hideRadio(); recordRaceStats(false);
    addCredits(knockout.out * 30, `SURVIVED ${knockout.out} LAPS`);
    mode = 'finished'; boosting = false; invasionArmed = false; advanceTrack = false;
    document.body.classList.remove('boosting', 'ko-danger'); document.body.classList.add('paused');
    $('result-eyebrow').textContent = `KNOCK-OUT / ${tracks[trackIndex].name}`; $('result-title').textContent = 'KNOCKED OUT.';
    $('result-position').textContent = String(rank).padStart(2, '0'); $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = formatTime(Math.min(...laps));
    $('result-record').textContent = `OUT AFTER LAP ${knockout.out}  ·  ONLY THE TOP ${KO_KEEP[knockout.out - 1]} WENT THROUGH`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    $('results').classList.remove('hidden');
    playToneSweep(600, 120, .8, 'sawtooth', .05); robotSay('Knocked out!', 'knocked-out');
  }
  function knockoutWon() {
    if (!knockout || rank !== 1) return;
    profile.stats.koWins = (profile.stats.koWins || 0) + 1; saveProfile(); unlockAchievement('knockout');
  }
  // ---- Checkpoint rush: the clock counts down and every checkpoint gate adds time, a little less each time. No finish line.
  const CP_SPACING = 200, CP_START = 20, CP_BONUS = 6, CP_BONUS_MIN = 3.5, CP_COLOR = '#ffd35a';
  /** @type {any} */
  let cpRun = null;
  const cpBonus = () => Math.max(CP_BONUS_MIN, CP_BONUS - cpRun.count * .1);
  const isCheckpoint = index => index % CP_SPACING === CP_SPACING / 2;
  function updateCheckpoints(dt, prevDistance) {
    if (!cpRun || mode !== 'racing') return;
    cpRun.left -= dt;
    for (let w = Math.floor((prevDistance + 1050) / SEG) + 1; w <= Math.floor((distance + 1050) / SEG); w++) if (isCheckpoint(mod(w, COUNT))) passCheckpoint();
    document.body.classList.toggle('cp-low', cpRun.left < 5);
    if (cpRun.left <= 0) { cpRun.left = 0; finishCheckpoint(); }
  }
  function passCheckpoint() {
    const bonus = cpBonus(); cpRun.left += bonus; cpRun.count++;
    showCallout(`+${bonus.toFixed(1)} S`, CP_COLOR); showMessage(`CHECKPOINT ${cpRun.count}`, 1);
    soundEffect(1320, .12, 'triangle'); soundEffect(1760, .16, 'triangle'); screenFlash = Math.max(screenFlash, .12);
    if (cpRun.count >= 30) unlockAchievement('clock');
  }
  function finishCheckpoint() {
    hideRadio(); recordRaceStats(false);
    const bests = profile.stats.cpBest = profile.stats.cpBest || {}, best = bests[trackIndex] || 0, record = cpRun.count > best;
    if (record) bests[trackIndex] = cpRun.count;
    saveProfile(); addCredits(cpRun.count * 12, `${cpRun.count} CHECKPOINTS`);
    mode = 'finished'; boosting = false; invasionArmed = false; advanceTrack = false;
    document.body.classList.remove('boosting', 'cp-low'); document.body.classList.add('paused');
    const km = distance / BASE_LENGTH * KM_PER_LAP;
    $('result-eyebrow').textContent = `CHECKPOINT RUSH / ${tracks[trackIndex].name}`; $('result-title').textContent = record ? 'NEW RECORD!' : 'TIME UP.';
    $('result-position').textContent = String(cpRun.count).padStart(2, '0'); $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = `${km.toFixed(1)} KM`;
    $('result-record').textContent = record ? `✦ ${cpRun.count} CHECKPOINTS — NEW RECORD` : `${cpRun.count} CHECKPOINTS  ·  RECORD ${best}`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    $('results').classList.remove('hidden');
    soundEffect(440, .6); if (record) playFanfare(); else robotSay('Time up!', 'time-up');
  }
  // A gold gate across the road with a chequered banner.
  function drawCheckpointGate(s, b) {
    const h = b.w * .95, x0 = b.x - b.w * 1.1, x1 = b.x + b.w * 1.1, top = b.y - h, pw = Math.max(2, b.w * .045), bh = h * .17;
    if (b.w < 6) return;
    ctx.save(); ctx.shadowColor = CP_COLOR; ctx.shadowBlur = 18; ctx.fillStyle = CP_COLOR;
    ctx.fillRect(x0 - pw, top, pw, h); ctx.fillRect(x1, top, pw, h); ctx.shadowBlur = 0;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? CP_COLOR : '#1a1030'; ctx.fillRect(x0 + (x1 - x0) * i / 20, top + bh * j / 2, (x1 - x0) / 20 + 1, bh / 2 + 1); }
    if (bh > 9) {
      ctx.fillStyle = '#09091ae0'; ctx.fillRect(b.x - b.w * .42, top + bh, b.w * .84, bh * 1.1);
      ctx.fillStyle = CP_COLOR; ctx.font = `900 ${bh * .78}px "Barlow Condensed", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`CHECKPOINT  +${cpBonus().toFixed(1)} S`, b.x, top + bh * 1.55);
    }
    ctx.restore();
  }
