  // ==== Grand finale and New Game+.
  // Win every story circuit (P1) to open the grand finale: STARLINE ORBIT with all four nemeses on the grid and the four
  // track bosses one after another (laps 2 to 5). Winning it unlocks New Game+, a mutator: mirrored circuits, faster and
  // tougher rivals, +50 % credits, and a gold rank for every circuit won with it on.
  const STORY_TRACKS = 13, GRAND_TRACK = 12, GRAND_BOSSES = ['worm', 'kraken', 'golem', 'comet'], GRAND_REWARD = 1000;
  let grandFinale = false;
  const bitCount = n => { let c = 0; for (let i = 0; i < STORY_TRACKS; i++) c += n >> i & 1; return c; };
  const trackWinCount = () => bitCount(profile.trackWins || 0);
  const goldCount = () => bitCount(profile.gold || 0);
  const grandOpen = () => trackWinCount() >= STORY_TRACKS;
  const hasGold = i => ((profile.gold || 0) >> i & 1) === 1;
  function renderGrand() {
    const b = $('open-grand'); if (!b) return;
    b.disabled = !grandOpen();
    b.textContent = grandOpen() ? `👑 GRAND FINALE${profile.grandWon ? '  ·  🏆' : ''}` : `👑 GRAND FINALE  ·  ${trackWinCount()}/${STORY_TRACKS} WINS`;
    document.querySelectorAll('[data-mutator="ngplus"]').forEach(x => x.classList.toggle('hidden', !profile.ngPlus));
    renderTrackPill();
  }
  function raceGrandFinale() {
    if (!grandOpen()) return false;
    closeDialogs(); if (gameMode() !== 'race') setSetting('gameMode', 'race');
    customRun = false; grandFinale = true; selectTrack(GRAND_TRACK - trackIndex); startRace();
    return true;
  }
  // The boss for this lap of the grand finale (none on the first and the last lap).
  const grandBoss = () => GRAND_BOSSES[laps.length - 1];
  // Called by finishRace for a P1: records the circuit win, the gold rank in New Game+, or the grand finale itself
  // (then it returns whether this was the first grand finale win, for the ending screen).
  function recordTrackWin() {
    if (rank !== 1 || customRun) return undefined;
    if (grandFinale) {
      const first = !profile.grandWon; profile.grandWon = true; profile.ngPlus = true; saveProfile();
      if (first) addCredits(GRAND_REWARD, 'GRAND FINALE');
      unlockAchievement('grand'); renderGrand();
      return first;
    }
    profile.trackWins = (profile.trackWins || 0) | 1 << trackIndex;
    if (mutator('ngplus')) { profile.gold = (profile.gold || 0) | 1 << trackIndex; if (goldCount() >= STORY_TRACKS) unlockAchievement('gold'); }
    saveProfile(); renderGrand();
    return undefined;
  }
  function showEnding(first) {
    $('result-eyebrow').textContent = 'GRAND FINALE / ZERO POINT'; $('result-title').textContent = 'ZERO POINT REACHED.';
    $('ending-ngplus').classList.toggle('hidden', !first);
    openDialog('ending-screen'); if (first) robotSay('New game plus unlocked', 'new-game-plus');
  }
  $('open-grand').addEventListener('click', raceGrandFinale);
  renderGrand();
  $('ending-close').addEventListener('click', () => { $('ending-screen').classList.add('hidden'); document.body.classList.remove('dialog-open'); });
