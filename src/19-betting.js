  // ==== Betting office: before a race, put credits on how it ends: a top-10 finish, the podium, the win, or a duel
  // against one of the nemeses on the grid. The stake is paid when the bet is placed; at the finish a won bet pays
  // stake × odds (harder circuits and difficulties pay more). Wrecking out or quitting loses it. Only normal races, cups
  // and knock-outs take bets; the bet waits in the garage until one starts.
  const BET_BASE = { top10: 1.4, podium: 2, win: 3, duel: 2.2 }, BET_STAKES = [50, 100, 250, 500];
  let betPick = { type: 'podium', nem: '' }, betStake = 100;
  const betEligible = () => !trialRun && !licTest && !tourRun && !customRun && !survival && !cpRun && !escapeRun;
  const nemesesOn = t => (grandFinale ? [0, 1, 2, 3] : [0, 1, 2, 3].filter(i => i !== t % 4)).map(i => NEMESES[i]);
  function betOdds(type, t = trackIndex) {
    const d = { easy: .8, normal: 1, hard: 1.3 }[settings.difficulty] || 1;
    return Math.round(BET_BASE[type] * d * (1 + ((tracks[t].difficulty || 3) - 3) * .05) * 10) / 10;
  }
  const betLabel = b => b.type === 'duel' ? `FINISH AHEAD OF ${(NEMESES.find(n => n.id === b.nem) || NEMESES[0]).name}` : { top10: 'TOP 10 FINISH', podium: 'PODIUM FINISH', win: 'WIN THE RACE' }[b.type];
  function placeBet() {
    if (profile.bet || profile.credits < betStake) { playToneSweep(220, 120, .2, 'square', .04); return; }
    profile.credits -= betStake; profile.bet = { type: betPick.type, nem: betPick.nem, stake: betStake };
    saveProfile(); playToneSweep(400, 900, .2, 'triangle', .05); renderBet(); renderBetButton(); if (typeof renderShop === 'function') renderShop();
  }
  function cancelBet() {
    if (!profile.bet || profile.bet.active) return;
    profile.credits += profile.bet.stake; delete profile.bet; saveProfile(); renderBet(); renderBetButton(); if (typeof renderShop === 'function') renderShop();
  }
  // At the start: lock the bet to this race (odds from this circuit). A duel against a nemesis who is not here is refunded.
  function startBet() {
    const b = profile.bet; if (!b || !betEligible()) return;
    if (b.type === 'duel' && !nemesesOn(trackIndex).some(n => n.id === b.nem)) { profile.credits += b.stake; delete profile.bet; saveProfile(); showMessage('BET REFUNDED  /  RIVAL NOT ON THE GRID', 1.4); return; }
    b.active = true; b.odds = betOdds(b.type); saveProfile();
  }
  function settleBet(rank) {
    const b = profile.bet; if (!b || !b.active) return '';
    let won = b.type === 'top10' ? rank <= 10 : b.type === 'podium' ? rank <= 3 : b.type === 'win' ? rank === 1 : false;
    if (b.type === 'duel') { const r = rivals.find(x => x.nemesis && x.nemesis.id === b.nem); won = !r || !r.alive || r.distance < distance + 1050; }
    delete profile.bet;
    if (!won) { saveProfile(); return `🎲 BET LOST: ${betLabel(b)}  ·  -${b.stake} CR`; }
    const pay = Math.round(b.stake * b.odds); addCredits(pay, 'BET'); profile.stats.betsWon = (profile.stats.betsWon || 0) + 1;
    if (b.stake >= 500) unlockAchievement('highroller');
    saveProfile(); return `🎲 BET WON: ${betLabel(b)}  ·  +${pay} CR`;
  }
  // Back in the garage with the bet still running (wrecked or quit): it is lost.
  function abandonBet() { if (profile.bet && profile.bet.active) { delete profile.bet; saveProfile(); } renderBetButton(); }
  function renderBet() {
    const box = $('bet-options'); if (!box) return;
    const opts = [{ type: 'top10', nem: '' }, { type: 'podium', nem: '' }, { type: 'win', nem: '' }, ...nemesesOn(trackIndex).map(n => ({ type: 'duel', nem: n.id }))];
    box.innerHTML = opts.map(o => `<button type="button" class="bet-option${betPick.type === o.type && betPick.nem === o.nem ? ' selected' : ''}" data-bet="${o.type}" data-nem="${o.nem}"><b>${betLabel(o)}</b><em>×${betOdds(o.type).toFixed(1)}</em></button>`).join('');
    $('bet-stakes').innerHTML = BET_STAKES.map(s => `<button type="button" class="bet-stake${s === betStake ? ' selected' : ''}" data-stake="${s}"${profile.credits < s ? ' disabled' : ''}>${s} CR</button>`).join('');
    const b = profile.bet, place = /** @type {HTMLButtonElement} */ ($('bet-place'));
    place.disabled = !!b || profile.credits < betStake;
    $('bet-place-label').textContent = `PLACE BET  ·  ${betStake} CR → ${Math.round(betStake * betOdds(betPick.type))} CR`;
    $('bet-current').textContent = b ? `🎲 ON THE BOOKS: ${betLabel(b)}  ·  ${b.stake} CR` : '';
    $('bet-cancel').classList.toggle('hidden', !b);
    $('bet-track').textContent = tracks[trackIndex].name;
  }
  function renderBetButton() { const btn = $('open-bet'); if (btn) btn.textContent = profile.bet ? `🎲 BET: ${betLabel(profile.bet)}` : '🎲 BETTING OFFICE'; }
  $('open-bet').addEventListener('click', () => { renderBet(); openDialog('bet-screen'); });
  $('bet-options').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-bet]'); if (n) { betPick = { type: n.getAttribute('data-bet'), nem: n.getAttribute('data-nem') || '' }; renderBet(); } });
  $('bet-stakes').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-stake]'); if (n) { betStake = Number(n.getAttribute('data-stake')); renderBet(); } });
  $('bet-place').addEventListener('click', placeBet); $('bet-cancel').addEventListener('click', cancelBet);
  renderBetButton();
