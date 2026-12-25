  // ==== Sponsor contracts (from pilot level 4): sign one sponsor for three races. Every race has to meet the sponsor's
  // condition (podium, a clean first lap, takedowns, style); each one met pays a bonus, all three pay the signing bonus
  // and unlock the sponsor's exclusive paint. One miss, a wreck or quitting ends the contract. The logo rides on the wings.
  const SPONSOR_RACES = 3, SPONSOR_PER_RACE = 150, SPONSOR_BONUS = 600, SPONSOR_LEVEL = 4;
  const sponsorEligible = () => !trialRun && !licTest && !tourRun && !customRun && !survival && !cpRun && !escapeRun;
  const sponsorOf = id => SPONSORS.find(s => s.id === id);
  const activeSponsor = () => profile.contract ? sponsorOf(profile.contract.id) : null;
  function sponsorMet(id, rank) {
    if (id === 'volta') return rank <= 3;
    if (id === 'orbital') return !raceStats.lap1Hit && rank <= 10;
    if (id === 'nebula') return raceStats.rivals >= 2;
    return style >= 1500;
  }
  function signSponsor(id) {
    if (profile.contract || (profile.level || 1) < SPONSOR_LEVEL || !sponsorOf(id)) return;
    profile.contract = { id, done: 0 }; saveProfile(); playToneSweep(400, 1200, .3, 'triangle', .06);
    renderSponsors(); renderSponsorButton();
  }
  function startSponsorRace() { if (profile.contract && sponsorEligible()) { profile.contract.racing = true; saveProfile(); } }
  // Damage on the first lap breaks ORBITAL INSURANCE's condition.
  function sponsorHit() { if (lap === 1 && mode === 'racing') raceStats.lap1Hit = true; }
  function settleSponsor(rank) {
    const c = profile.contract; if (!c || !c.racing) return '';
    const sp = sponsorOf(c.id); c.racing = false;
    if (!sponsorMet(c.id, rank)) { delete profile.contract; saveProfile(); return `📝 CONTRACT LOST: ${sp.name}  ·  ${sp.rule}`; }
    c.done++; addCredits(SPONSOR_PER_RACE, sp.name);
    if (c.done < SPONSOR_RACES) { saveProfile(); return `📝 ${sp.name} ${c.done}/${SPONSOR_RACES}  ·  +${SPONSOR_PER_RACE} CR`; }
    delete profile.contract; addCredits(SPONSOR_BONUS, 'CONTRACT BONUS');
    const done = profile.sponsorsDone = profile.sponsorsDone || [];
    if (!done.includes(sp.id)) done.push(sp.id);
    unlockAchievement('ambassador'); saveProfile();
    return `📝 CONTRACT FULFILLED: ${sp.name}  ·  +${SPONSOR_PER_RACE + SPONSOR_BONUS} CR  ·  🎨 ${PAINTS.find(p => p.sponsor === sp.id).name}`;
  }
  // Back in the garage in the middle of a contract race (wrecked or quit): the contract is gone.
  function abandonSponsor() {
    if (profile.contract && profile.contract.racing) { const sp = activeSponsor(); delete profile.contract; saveProfile(); if (sp) showMessage(`CONTRACT LOST  /  ${sp.name}`, 2); }
    renderSponsorButton();
  }
  function renderSponsors() {
    const box = $('sponsor-list'); if (!box) return;
    const c = profile.contract, locked = (profile.level || 1) < SPONSOR_LEVEL;
    $('sponsor-status').textContent = locked ? `🔒 LEVEL ${SPONSOR_LEVEL}` : c ? `📝 ${sponsorOf(c.id).name}  ·  RACE ${c.done + 1}/${SPONSOR_RACES}` : 'NO CONTRACT';
    box.innerHTML = SPONSORS.map(s => {
      const mine = c && c.id === s.id, done = (profile.sponsorsDone || []).includes(s.id), paint = PAINTS.find(p => p.sponsor === s.id);
      return `<div class="sponsor${mine ? ' signed' : ''}" style="--sc:${s.color}"><span class="sponsor-logo">${s.icon}</span><div><b>${s.name}</b><small>${s.rule}</small>`
        + `<em>+${SPONSOR_PER_RACE} CR / RACE  ·  +${SPONSOR_BONUS} CR  ·  🎨 ${paint.name}${done ? '  ·  ✓' : ''}</em></div>`
        + `<button type="button" class="setup-option" data-sponsor="${s.id}"${c || locked ? ' disabled' : ''}>${mine ? `${c.done}/${SPONSOR_RACES}` : 'SIGN'}</button></div>`;
    }).join('');
  }
  function renderSponsorButton() { const b = $('open-sponsors'), sp = activeSponsor(); if (b) b.textContent = sp ? `${sp.icon} ${sp.name} ${profile.contract.done}/${SPONSOR_RACES}` : '📝 SPONSORS'; }
  // Small sponsor decals on both wings of the player's ship (ship-local coordinates, see drawShip).
  function drawSponsorLogo() {
    const sp = activeSponsor(); if (!sp) return;
    for (const side of [-1, 1]) {
      ctx.fillStyle = sp.color; ctx.fillRect(side * 54 - 8, -10, 16, 11);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.strokeRect(side * 54 - 8, -10, 16, 11);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillText(sp.name[0], side * 54, -1.5);
    }
  }
  $('open-sponsors').addEventListener('click', () => { renderSponsors(); openDialog('sponsor-screen'); });
  $('sponsor-list').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-sponsor]'); if (n) signSponsor(n.getAttribute('data-sponsor')); });
  renderSponsorButton();
