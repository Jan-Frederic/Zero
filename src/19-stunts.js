  // ==== Stunt combos: drifts, close passes, big air, rings, gaps, wall rides, shortcuts and takedowns chain into a combo.
  // Every third stunt raises the multiplier (up to ×5); a quiet spell of 3.2 s banks the combo as style points, a hit
  // loses it. At the finish the style points pay credits and give a grade from C to S.
  const COMBO_TIME = 3.2, COMBO_MAX = 5;
  /** @type {[string, number][]} */
  const STYLE_GRADES = [['S', 1200], ['A', 700], ['B', 350], ['C', 0]];
  /** @type {any} */
  let combo = null;
  let style = 0, comboBest = 1;
  function resetStunts() { combo = null; style = 0; comboBest = 1; renderCombo(); }
  function stunt(name, pts) {
    if (mode !== 'racing') return;
    pts *= partStat('style'); addFocus(Math.min(18, pts / 8) * partStat('focus'));
    if (!combo) combo = { pts: 0, chain: 0, mult: 1, left: 0, last: '' };
    combo.chain++; combo.mult = Math.min(COMBO_MAX, 1 + Math.floor(combo.chain / 3));
    combo.pts += Math.round(pts * combo.mult); combo.left = COMBO_TIME + (hasTalent('a3') ? 1 : 0); combo.last = name;
    if (combo.mult > comboBest) { comboBest = combo.mult; if (comboBest >= COMBO_MAX) unlockAchievement('combo5'); }
    renderCombo(); soundEffect(520 + Math.min(combo.chain, 15) * 45, .07, 'triangle');
    licenseStunt(name, combo.mult);
  }
  function updateStunts(dt) {
    if (!combo || mode !== 'racing') return;
    combo.left -= dt;
    if (combo.left <= 0) bankCombo(); else $('combo-bar').style.width = `${Math.min(100, combo.left / COMBO_TIME * 100)}%`;
  }
  function bankCombo() {
    if (!combo) return;
    style += combo.pts;
    if (combo.chain >= 3 && mode === 'racing') showMessage(`COMBO ×${combo.mult}  ·  +${combo.pts} STYLE`, 1.2);
    combo = null; renderCombo();
  }
  // A hit loses the running combo (banked style stays).
  function breakCombo() {
    if (!combo) return;
    if (combo.chain >= 2) showCallout('COMBO BROKEN', '#ff456d');
    combo = null; renderCombo();
  }
  function renderCombo() {
    const box = $('combo'); if (!box) return;
    box.classList.toggle('hidden', !combo);
    if (!combo) return;
    $('combo-mult').textContent = `×${combo.mult}`; $('combo-pts').textContent = String(combo.pts); $('combo-last').textContent = combo.last;
    $('combo-bar').style.width = '100%'; box.classList.toggle('combo-max', combo.mult >= COMBO_MAX);
  }
  // Rivals the player overtakes with little room to spare.
  function closePasses(track) {
    const p = distance + 1050, w = track.width;
    for (const r of rivals) {
      if (!r.alive) { r.passAhead = undefined; continue; }
      const ahead = r.distance > p;
      if (r.passAhead === true && !ahead && r.distance > p - 900 && Math.abs(r.x * w - playerX) < .32 * w && jumpHeight < 40) stunt('CLOSE PASS', 70);
      r.passAhead = ahead;
    }
  }
  // Style per standard lap distance, so long circuits and short races grade alike.
  function styleGrade() {
    const norm = style / Math.max(.5, distance / BASE_LENGTH);
    return STYLE_GRADES.find(([, min]) => norm >= min)[0];
  }
  // Called at the finish: banks the running combo, pays credits and returns the line for the results screen.
  function finishStyle() {
    bankCombo();
    const grade = styleGrade(), pay = Math.floor(style / 40);
    if (pay) addCredits(pay, `STYLE ${grade}`);
    const st = profile.stats; st.styleBest = Math.max(st.styleBest || 0, style); saveProfile();
    if (grade === 'S') unlockAchievement('stylish');
    return `STYLE ${grade}  ·  ${style} PTS  ·  BEST COMBO ×${comboBest}`;
  }
