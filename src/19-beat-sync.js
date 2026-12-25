  // ==== Beat sync: the bass of the music drives a beat clock (onsets from the analyser, 120 BPM without music). The
  // neon edges, boost pads and grid pulse on the beat, a ring closes in on the ship towards the next beat, and a boost
  // pressed on the beat gives extra thrust; a streak of on-beat boosts thrusts harder (up to ×4).
  const BEAT_WINDOW = .12, BEAT_FALLBACK = .5;
  /** @type {AnalyserNode|null} */ let beatTap = null; /** @type {Float32Array|null} */ let beatBuf = null;
  let beatAt = -9, beatPeriod = BEAT_FALLBACK, beatRaw = 0, beatAvg = 0, beatStreak = 0, boostWas = false, beatHitAt = -9;
  const beatPulse = () => settings.calm ? 0 : Math.max(0, 1 - (time - beatAt) / .22);
  const onBeat = () => Math.min(time - beatAt, beatAt + beatPeriod - time) < BEAT_WINDOW;
  function updateBeatSync(dt, boostHeld) {
    if (beatTap && beatBuf && !audio.paused && !muted) {
      beatTap.getFloatTimeDomainData(beatBuf);
      let raw = 0; for (let i = 0; i < beatBuf.length; i++) raw += beatBuf[i] * beatBuf[i];
      raw = Math.sqrt(raw / beatBuf.length);
      beatAvg = lerp(beatAvg, raw, Math.min(1, dt * 2.5));
      if (raw > beatAvg * 1.25 && raw > beatRaw && raw > .01 && time - beatAt > .28) {
        const gap = time - beatAt; if (gap > .3 && gap < 1.1) beatPeriod = lerp(beatPeriod, gap, .3);
        beatAt = time;
      } else if (time - beatAt > beatPeriod * 1.2) beatAt += beatPeriod; // keep time through quiet bars
      beatRaw = raw;
    } else if (time - beatAt >= BEAT_FALLBACK) { beatPeriod = BEAT_FALLBACK; beatAt = time - mod(time, BEAT_FALLBACK); }
    if (boostHeld && !boostWas && mode === 'racing' && energy > 5 && !boostLocked) {
      if (onBeat()) {
        beatStreak = Math.min(4, beatStreak + 1); beatHitAt = time; raceStats.onBeat = (raceStats.onBeat || 0) + 1;
        speed += 500 + beatStreak * 250; energy = Math.min(100, energy + 3);
        stunt('ON BEAT', 30 * beatStreak); showMessage(beatStreak > 1 ? `ON BEAT ×${beatStreak}  /  EXTRA THRUST` : 'ON BEAT  /  EXTRA THRUST', .7);
        playToneSweep(660 + beatStreak * 110, 1320 + beatStreak * 220, .12, 'triangle', .035);
        if (beatStreak >= 4) unlockAchievement('groove');
      } else beatStreak = 0;
    }
    boostWas = boostHeld;
  }
  // The ring that closes in on the ship and lands on the next beat; it flashes on an on-beat boost.
  function drawBeatRing(x, y, size) {
    const p = clamp((time - beatAt) / beatPeriod, 0, 1), hit = Math.max(0, 1 - (time - beatHitAt) / .3);
    ctx.save(); ctx.globalAlpha = .38 + .5 * hit + .12 * beatPulse();
    ctx.strokeStyle = hit > 0 ? '#ddff46' : tracks[trackIndex].second; ctx.lineWidth = Math.max(2, size * (.035 + hit * .03));
    ctx.beginPath(); ctx.ellipse(x, y + size * .05, size * (.75 + (1 - p) * .9), size * (.75 + (1 - p) * .9) * .45, 0, 0, TAU); ctx.stroke();
    if (beatStreak > 1) { ctx.globalAlpha = .6 + .4 * hit; ctx.fillStyle = '#ddff46'; ctx.font = `800 ${Math.max(10, size * .16)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(`♪×${beatStreak}`, x + size * .95, y + size * .45); }
    ctx.restore();
  }
