  // ==== Talent tree: every pilot level after the first gives a talent point. Three branches of four talents each,
  // bought in order: HUNTER (lasers, takedowns), ACROBAT (stunts, drifts, combos), SURVIVOR (shield, repairs). Talent
  // stats fold into partStat() like workshop parts; the rest are hooks (takedown reloads, shield regen, last stand).
  // A reset gives every point back for a fee.
  let lastStandUsed = false;
  const ownedTalents = () => ALL_TALENTS.filter(t => hasTalent(t.id));
  const talentPoints = () => Math.max(0, (profile.level || 1) - 1 - (profile.talents || []).length);
  function buyTalent(id) {
    const branch = TALENT_TREE.find(b => b.talents.some(t => t.id === id)); if (!branch || hasTalent(id)) return;
    const k = branch.talents.findIndex(t => t.id === id);
    if (talentPoints() < 1 || (k > 0 && !hasTalent(branch.talents[k - 1].id))) { playToneSweep(220, 120, .2, 'square', .04); return; }
    (profile.talents = profile.talents || []).push(id); playToneSweep(500, 1300, .25, 'triangle', .06);
    if (branch.talents.every(t => hasTalent(t.id))) unlockAchievement('master');
    saveProfile(); renderTalents(); renderTalentButton();
  }
  function resetTalents() {
    if (!(profile.talents || []).length || profile.credits < TALENT_RESET) return;
    profile.credits -= TALENT_RESET; profile.talents = []; saveProfile(); renderTalents(); renderTalentButton(); if (typeof renderShop === 'function') renderShop();
  }
  // Takedowns: SCAVENGER reloads lasers, SALVAGE repairs the shield.
  function talentTakedown() {
    if (mode !== 'racing') return;
    if (hasTalent('h4')) laserAmmo = Math.min(laserCap(), laserAmmo + 3);
    if (hasTalent('s3') && shield > 0) shield = Math.min(100, shield + 6);
  }
  function updateTalents(dt) { if (hasTalent('s2') && shield > 0 && shield < 50) shield = Math.min(50, shield + dt); }
  // LAST STAND: the first hit that would wreck the ship in a race leaves 10% instead.
  function lastStand() {
    if (!hasTalent('s4') || lastStandUsed) return false;
    lastStandUsed = true; shield = 10; screenFlash = Math.max(screenFlash, .4); showMessage('LAST STAND!  /  SHIELD 10%', 1.2); playToneSweep(200, 900, .4, 'sawtooth', .06);
    return true;
  }
  function renderTalents() {
    const tree = $('talent-tree'); if (!tree) return;
    tree.innerHTML = TALENT_TREE.map(b => `<div class="talent-branch" style="--tc:${b.color}"><h3>${b.icon} <span>${b.name}</span></h3>${b.talents.map((t, k) => {
      const owned = hasTalent(t.id), open = !owned && (k === 0 || hasTalent(b.talents[k - 1].id)), can = open && talentPoints() > 0;
      return `<button type="button" class="talent${owned ? ' owned' : can ? ' open' : ''}" data-talent="${t.id}"${owned || !can ? ' disabled' : ''}><b>${t.name}</b><small>${t.info}</small><em>${owned ? '✓' : open ? '1 PT' : '🔒'}</em></button>`;
    }).join('<i class="talent-link"></i>')}</div>`).join('');
    const pts = talentPoints(); $('talent-points').textContent = pts === 1 ? '1 TALENT POINT' : `${pts} TALENT POINTS`;
    const reset = /** @type {HTMLButtonElement} */ ($('talent-reset')); reset.disabled = !(profile.talents || []).length || profile.credits < TALENT_RESET;
  }
  function renderTalentButton() { const pts = talentPoints(), btn = $('open-talents'); if (btn) btn.textContent = pts ? `🌳 TALENTS · ${pts} PTS` : '🌳 TALENTS'; btn.classList.toggle('has-points', pts > 0); }
  $('open-talents').addEventListener('click', () => { renderTalents(); openDialog('talent-screen'); });
  $('talent-tree').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-talent]'); if (n) buyTalent(n.getAttribute('data-talent')); });
  $('talent-reset').addEventListener('click', resetTalents);
  renderTalentButton();
