  // ==== Bounty board: three bounties are posted at a time, each with a reward and a real-time deadline (12, 24 or 48 h;
  // the short ones pay more). They are checked at every finish; a claimed or expired bounty is replaced by a new one once
  // its deadline has passed (claimed ones right away). Targets: a named nemesis on a circuit, a win on a circuit, or a
  // feat in one race (takedowns, style, UFOs, crushes under scenery, boosts on the beat).
  const HOUR = 3600e3, BOUNTY_SLOTS = 3, BOUNTY_LEVEL = 3;
  const bountiesOpen = () => (profile.level || 1) >= BOUNTY_LEVEL;
  const BOUNTY_TYPES = {
    nemesis: { reward: 380, text: b => `TAKE DOWN ${NEMESES[b.nem].name} ON ${tracks[b.track].name}`, check: b => trackIndex === b.track && (raceStats.nemIds || []).includes(NEMESES[b.nem].id) },
    win: { reward: 220, text: b => `WIN ON ${tracks[b.track].name}`, check: (b, rank) => trackIndex === b.track && rank === 1 },
    takedowns: { reward: 260, n: [3, 7], text: b => b.n > 1 ? `TAKE DOWN ${b.n} RIVALS IN ONE RACE` : 'TAKE DOWN A RIVAL IN ONE RACE', check: b => raceStats.rivals >= b.n },
    style: { reward: 280, n: [3, 8], k: 1000, text: b => `SCORE ${b.n} STYLE POINTS IN ONE RACE`, check: b => style >= b.n },
    ufos: { reward: 240, n: [3, 6], text: b => `DOWN ${b.n} UFOS IN ONE RACE`, check: b => raceStats.ufos >= b.n },
    crush: { reward: 420, n: [1, 2], text: b => b.n > 1 ? `CRUSH ${b.n} RIVALS UNDER SCENERY` : 'CRUSH A RIVAL UNDER SCENERY', check: b => (raceStats.crushed || 0) >= b.n },
    onbeat: { reward: 250, n: [5, 10], text: b => `BOOST ON THE BEAT ${b.n} TIMES IN ONE RACE`, check: b => (raceStats.onBeat || 0) >= b.n },
  };
  const bountyText = b => BOUNTY_TYPES[b.type].text(b);
  function makeBounty(now) {
    const open = Math.min(tracks.length, profile.unlocked || 1), types = Object.keys(BOUNTY_TYPES), held = (profile.bounties || []).map(b => b.type);
    const pool = types.filter(t => !held.includes(t)), type = pool[Math.floor(Math.random() * pool.length)] || types[0], def = BOUNTY_TYPES[type];
    const hours = [12, 24, 48][Math.floor(Math.random() * 3)], b = { id: `${now.toString(36)}${Math.floor(Math.random() * 1e4)}`, type, until: now + hours * HOUR, hours, reward: 0 };
    if (def.n) b.n = (def.n[0] + Math.floor(Math.random() * (def.n[1] - def.n[0] + 1))) * (def.k || 1);
    b.track = Math.floor(Math.random() * open);
    if (type === 'nemesis') { const nems = [0, 1, 2, 3].filter(n => n !== b.track % 4); b.nem = nems[Math.floor(Math.random() * nems.length)]; }
    b.reward = Math.round(def.reward * (1 + (type === 'win' || type === 'nemesis' ? tracks[b.track].difficulty * .08 : 0)) * (hours === 12 ? 1.5 : hours === 24 ? 1.2 : 1) / 10) * 10;
    return b;
  }
  // Drop expired bounties and claimed ones the player has seen on the board, and post new ones up to three.
  function refreshBounties(now = Date.now()) {
    if (!bountiesOpen()) return;
    const list = (profile.bounties || []).filter(b => !(b.claimed && b.seen) && (b.claimed || b.until > now));
    profile.bounties = list;
    while (profile.bounties.length < BOUNTY_SLOTS) profile.bounties.push(makeBounty(now));
    saveProfile();
  }
  // At the finish: pay every open bounty whose target was met in this race.
  function claimBounties(rank) {
    if (licTest || customRun || !bountiesOpen()) return '';
    const now = Date.now(), lines = [];
    for (const b of profile.bounties || []) {
      if (b.claimed || b.until <= now || !BOUNTY_TYPES[b.type] || !BOUNTY_TYPES[b.type].check(b, rank)) continue;
      b.claimed = true; addCredits(b.reward, 'BOUNTY'); lines.push(`🎯 BOUNTY CLAIMED: ${bountyText(b)}  ·  +${b.reward} CR`);
      profile.stats.bounties = (profile.stats.bounties || 0) + 1; if (profile.stats.bounties >= 5) unlockAchievement('hunter');
    }
    if (lines.length) { saveProfile(); renderBountyButton(); }
    return lines.join('\n');
  }
  const bountyLeft = ms => { const m = Math.max(0, Math.floor(ms / 60e3)); return m >= 60 ? `⏱ ${Math.floor(m / 60)}H ${m % 60}M LEFT` : `⏱ ${m}M LEFT`; };
  function renderBounties() {
    const list = $('bounty-list'); if (!list) return;
    const now = Date.now(); let seen = false;
    for (const b of profile.bounties || []) if (b.claimed && !b.seen) { b.seen = true; seen = true; }
    if (seen) saveProfile();
    list.innerHTML = (profile.bounties || []).map(b => `<article class="bounty-card${b.claimed ? ' claimed' : ''}${b.hours === 12 ? ' hot' : ''}">
      <span class="bounty-wanted">${b.claimed ? 'CLAIMED' : b.hours === 12 ? 'WANTED · HOT' : 'WANTED'}</span>
      ${b.type === 'nemesis' ? `<i class="bounty-face" style="--c:${NEMESES[b.nem].color}">${NEMESES[b.nem].name}</i>` : `<i class="bounty-face">${({ win: '🏆', takedowns: '💥', style: '✨', ufos: '🛸', crush: '🏗', onbeat: '🎵' })[b.type]}</i>`}
      <b>${bountyText(b)}</b><em>${b.reward} CR</em><small>${b.claimed ? '✓ PAID' : bountyLeft(b.until - now)}</small></article>`).join('');
  }
  function renderBountyButton() {
    const btn = /** @type {HTMLButtonElement} */ ($('open-bounties')); if (!btn) return;
    btn.disabled = !bountiesOpen(); if (!bountiesOpen()) { btn.textContent = `🎯 BOUNTIES 🔒 LEVEL ${BOUNTY_LEVEL}`; return; }
    refreshBounties(); btn.textContent = `🎯 BOUNTIES ${(profile.bounties || []).filter(b => !b.claimed && b.until > Date.now()).length}`;
  }
  $('open-bounties').addEventListener('click', () => { refreshBounties(); renderBounties(); renderBountyButton(); openDialog('bounty-screen'); });
  refreshBounties(); renderBountyButton();
