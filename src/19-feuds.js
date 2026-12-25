  // ==== Rival feuds: a nemesis who finishes ahead of you calls for a rematch. The next time they are on the grid they
  // race a little harder and open on the radio; finish ahead of them to settle it and win their trophy.
  const FEUD_REWARD = 250;
  const feudOf = id => (profile.feuds[id] = profile.feuds[id] || { open: false, won: 0, lost: 0 });
  function armFeud() {
    const r = rivals.find(x => x.nemesis && feudOf(x.nemesis.id).open);
    if (r) { r.feud = true; r.speed *= 1.03; }
    return r;
  }
  // Called once at the finish; returns a line for the results screen.
  function settleFeuds() {
    const feud = rivals.find(r => r.feud), ahead = r => r.alive && r.distance > distance + 1050;
    if (feud) {
      const f = feudOf(feud.nemesis.id), name = feud.nemesis.name;
      if (ahead(feud)) { f.lost++; saveProfile(); return `⚔ ${name} STILL HAS THE UPPER HAND`; }
      f.open = false; f.won++; addCredits(FEUD_REWARD, 'FEUD SETTLED'); saveProfile();
      robotSay('Feud settled', 'feud-won');
      if (NEMESES.every(n => feudOf(n.id).won > 0)) unlockAchievement('vendetta');
      return `🏆 FEUD WITH ${name} SETTLED  ·  +${FEUD_REWARD} CR`;
    }
    if (NEMESES.some(n => feudOf(n.id).open)) return '';
    const winner = rivals.filter(r => r.nemesis && ahead(r)).sort((a, b) => b.distance - a.distance)[0];
    if (!winner) return '';
    feudOf(winner.nemesis.id).open = true; saveProfile();
    return `⚔ ${winner.nemesis.name} WANTS A REMATCH`;
  }
  // Stats screen: one trophy per nemesis.
  function renderRivalTrophies() {
    $('rival-trophies').innerHTML = NEMESES.map(n => {
      const f = feudOf(n.id), state = f.won ? `WON ×${f.won}` : f.open ? 'FEUD OPEN' : 'NO FEUD YET';
      return `<div class="rival-trophy ${f.won ? 'won' : ''}" style="--rival:${n.color}"><i>${f.won ? '🏆' : f.open ? '⚔' : '☠'}</i><b>${n.name}</b><small>${state}</small></div>`;
    }).join('');
  }
