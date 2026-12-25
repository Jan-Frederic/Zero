  // ==== Focus: every stunt (close passes, boosts on the beat, grinds, drifts, takedowns…) fills a focus meter. Hold Q
  // (touch ◷, gamepad Back) and the world drops into slow motion while the ship stays quick to steer: time to thread a
  // bomb run or line up a laser shot. It needs a quarter of the meter to start and drains while active.
  const FOCUS_SCALE = .38, FOCUS_DRAIN = 30, FOCUS_MIN = 25;
  let focus = 0, focusOn = false, focusUsed = 0;
  function addFocus(v) { if (mode === 'racing' && !focusOn) focus = Math.min(100, focus + v); }
  // Called with the real frame time; returns the factor the game's time runs at.
  function focusScale(realDt) {
    const want = keys.has('KeyQ') && mode === 'racing' && !photoFinish && !licTest;
    if (want && !focusOn && focus >= FOCUS_MIN) {
      focusOn = true; focusUsed++; playToneSweep(900, 160, .5, 'sine', .05); showMessage('FOCUS', .5);
      if (focusUsed >= 5) unlockAchievement('zen');
    }
    if (focusOn && (!want || focus <= 0)) focusOn = false;
    if (focusOn) focus = Math.max(0, focus - FOCUS_DRAIN * realDt);
    document.body.classList.toggle('focus', focusOn);
    if (audio && !audio.paused) { const rate = focusOn ? .8 : 1; if (audio.playbackRate !== rate) audio.playbackRate = rate; }
    return focusOn ? FOCUS_SCALE : 1;
  }
  // Steering is not slowed down by focus (the factor undoes the slow motion for the ship's own controls).
  const focusSteer = () => focusOn ? .8 / FOCUS_SCALE : 1;
  function resetFocus() { focus = 0; focusOn = false; focusUsed = 0; document.body.classList.remove('focus'); if (audio) audio.playbackRate = 1; }
  // A slim meter left of the ship, with a tinted, vignetted screen while focus is on.
  function drawFocus(x, y, size) {
    if (focusOn) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .25, W / 2, H / 2, Math.max(W, H) * .75);
      g.addColorStop(0, 'rgba(40,120,255,0)'); g.addColorStop(1, 'rgba(20,60,160,.45)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (focus <= 0 && !focusOn) return;
    const h = size * .9, w = Math.max(4, size * .07), bx = x - size * 1.35, by = y - h * .6;
    ctx.save(); ctx.globalAlpha = focusOn ? 1 : .8;
    ctx.fillStyle = '#0a0a20cc'; ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = focus >= FOCUS_MIN || focusOn ? '#7dc8ff' : '#3a5a80'; ctx.fillRect(bx, by + h * (1 - focus / 100), w, h * focus / 100);
    ctx.strokeStyle = '#7dc8ff88'; ctx.lineWidth = 1; ctx.strokeRect(bx, by, w, h);
    ctx.fillStyle = '#7dc8ff'; ctx.font = `700 ${Math.max(10, size * .14)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('◷', bx + w / 2, by - size * .06);
    ctx.restore();
  }
