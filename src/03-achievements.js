  // ==== Trophy cabinet and unlock pop-ups.
  // ---- Achievements (trophy cabinet).
  const ACHIEVEMENTS = [
    { id: 'first-race', icon: '🏁', name: 'LIGHTS OUT', info: 'Finish your first race.' },
    { id: 'podium', icon: '🥉', name: 'PODIUM PILOT', info: 'Finish in the top 3.' },
    { id: 'win', icon: '🏆', name: 'PURE OVERDRIVE', info: 'Win a race.' },
    { id: 'flawless', icon: '💎', name: 'NOT A SCRATCH', info: 'Win a race without losing a life.' },
    { id: 'archivist', icon: '💾', name: 'DATA HOARDER', info: 'Find all 39 data chips.' },
    { id: 'vendetta', icon: '⚔', name: 'VENDETTA', info: 'Settle a feud with each of the four nemeses.' },
    { id: 'knockout', icon: '⛔', name: 'LAST ONE STANDING', info: 'Win a knock-out race.' },
    { id: 'clock', icon: '⏳', name: 'BEAT THE CLOCK', info: 'Pass 30 checkpoints in one checkpoint rush.' },
    { id: 'grand', icon: '👑', name: 'ZERO POINT', info: 'Win the grand finale.' },
    { id: 'gold', icon: '🥇', name: 'GOLD RANK', info: 'Win every circuit in New Game+.' },
    { id: 'horizon', icon: '🌀', name: 'SPAGHETTIFIED', info: 'Outrun the black hole for 10 km in one escape.' },
    { id: 'ambassador', icon: '📝', name: 'BRAND AMBASSADOR', info: 'Fulfil a sponsor contract.' },
    { id: 'chrono', icon: '⌛', name: 'TIME TRAVELLER', info: 'Race through four eras in one epoch race.' },
    { id: 'glass', icon: '⇋', name: 'LOOKING GLASS', info: 'Win gold mirror medals on three circuits.' },
    { id: 'master', icon: '🌳', name: 'MASTER OF ONE', info: 'Learn every talent of one branch.' },
    { id: 'highroller', icon: '🎲', name: 'HIGH ROLLER', info: 'Win a bet with a 500 CR stake.' },
    { id: 'zen', icon: '◷', name: 'TIME BENDER', info: 'Use focus five times in one race.' },
    { id: 'grinder', icon: '🛤', name: 'RAIL RIDER', info: 'Grind rails for 4 seconds in one race.' },
    { id: 'hunter', icon: '🎯', name: 'BOUNTY HUNTER', info: 'Claim 5 bounties from the bounty board.' },
    { id: 'groove', icon: '🎵', name: 'IN THE GROOVE', info: 'Boost on the beat four times in a row.' },
    { id: 'demolition', icon: '🏗', name: 'DEMOLITION CREW', info: 'Crush 10 rivals under falling scenery.' },
    { id: 'gearhead', icon: '🔧', name: 'GEARHEAD', info: 'Fit a new part in all four workshop slots.' },
    { id: 'wing5', icon: '🤝', name: 'DREAM TEAM', info: 'Get your wingman NOVA to level 5.' },
    { id: 'lic-b', icon: '🎓', name: 'B LICENSE', info: 'Earn the B license.' },
    { id: 'lic-a', icon: '🎓', name: 'A LICENSE', info: 'Earn the A license.' },
    { id: 'lic-s', icon: '🎓', name: 'S LICENSE', info: 'Earn the S license.' },
    { id: 'lic-gold', icon: '🥇', name: 'TOP OF THE CLASS', info: 'Gold in every license test.' },
    { id: 'tour', icon: '🌌', name: 'STAR SAILOR', info: 'Win a galaxy tour.' },
    { id: 'combo5', icon: '🔥', name: 'ON FIRE', info: 'Push a stunt combo to ×5.' },
    { id: 'stylish', icon: '🕶', name: 'STYLE ICON', info: 'Finish a race with style grade S.' },
    { id: 'tamer', icon: '🐉', name: 'BEAST TAMER', info: 'Defeat the boss of each of the four long circuits.' },
    { id: 'pit', icon: '🔧', name: 'PIT CREW', info: 'Get 50% shield back in one pit stop.' },
    { id: 'weekly', icon: '📅', name: 'TRACK OF THE WEEK', info: 'Win the weekly track.' },
    { id: 'storm', icon: '⚡', name: 'LIGHTNING ROD', info: 'Get charged by lightning three times in one race.' },
    { id: 'zerog', icon: '🪐', name: 'SPACE WALKER', info: 'Float through a zero-g zone without touching an asteroid.' },
    { id: 'mech', icon: '🦾', name: 'SCRAP METAL', info: 'Bring down the giant mech.' },
    { id: 'rings', icon: '⭕', name: 'RING MASTER', info: 'Fly through every ring of the sky jump.' },
    { id: 'cats10', icon: '🐱', name: 'CRAZY CAT PILOT', info: 'Pixel-poof 10 cats.' },
    { id: 'maze', icon: '🕳', name: 'EVENT HORIZON', info: 'Escape the maze inside the black hole.' },
    { id: 'ufo25', icon: '🛸', name: 'ALIEN KILLER', info: 'Shoot down 25 UFOs.' },
    { id: 'rivals50', icon: '💥', name: 'DEMOLITION DERBY', info: 'Destroy 50 rivals.' },
    { id: 'mothership', icon: '🌌', name: 'MOTHERSHIP DOWN', info: 'Destroy a mothership.' },
    { id: 'hyper', icon: '✦', name: 'LIGHT SPEED', info: 'Fly through a star gate.' },
    { id: 'collector', icon: '🧲', name: 'GADGETEER', info: 'Collect all four power-up types.' },
    { id: 'galaxy', icon: '🪩', name: 'DISCO SAVIOUR', info: 'Defeat the final boss and reach the disco.' },
    { id: 'galaxy6', icon: '👑', name: 'SINGULARITY SLAYER', info: 'Beat all six bosses of Singularity Run.' },
    { id: 'upgrade', icon: '🛠', name: 'GREASE MONKEY', info: 'Buy your first upgrade.' },
    { id: 'maxed', icon: '⚙', name: 'FULLY LOADED', info: 'Max out every upgrade.' },
    { id: 'unlock-all', icon: '🗺', name: 'GRAND TOURER', info: 'Unlock every circuit.' },
    { id: 'egg', icon: '🥚', name: 'EGG HUNTER', info: 'Find the secret on the title screen.' },
    { id: 'share', icon: '📣', name: 'BRAGGING RIGHTS', info: 'Share a race result.' },
    { id: 'cup', icon: '🏆', name: 'CHAMPION OF THE GALAXY', info: 'Win a championship.' },
    { id: 'nemesis', icon: '☠', name: 'NEMESIS HUNTER', info: 'Destroy all three nemeses in one race.' },
  ];
  profile.achievements = profile.achievements || {}; profile.stats = Object.assign({ cats: 0, ufos: 0, rivals: 0, powerTypes: [] }, profile.stats);
  const achQueue = []; let achShownAt = -9;
  function unlockAchievement(id) {
    if (profile.achievements[id]) return;
    const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return;
    profile.achievements[id] = Date.now(); saveProfile(); achQueue.push(a); showNextAchievement(); renderTrophyButton(); renderShips();
  }
  function showNextAchievement() {
    const el = $('achievement'); if (!el || el.classList.contains('visible') || !achQueue.length) return;
    const a = achQueue.shift();
    el.innerHTML = `<i>${a.icon}</i><span><small>ACHIEVEMENT UNLOCKED</small><b>${a.name}</b><em>${a.info}</em></span>`;
    el.classList.add('visible'); achShownAt = realTime(); playToneSweep(660, 1980, .45, 'triangle', .06);
  }
  // Driven by the frame loop (wall clock, so it also runs in menus and pauses).
  function tickAchievement() {
    const el = $('achievement'); if (!el) return;
    if (el.classList.contains('visible') && realTime() - achShownAt > 3.2) { el.classList.remove('visible'); achShownAt = realTime(); }
    else if (!el.classList.contains('visible') && achQueue.length && realTime() - achShownAt > .45) showNextAchievement();
  }
  function renderTrophyButton() { const b = $('open-trophies'); if (b) b.textContent = `🏆 TROPHIES ${Object.keys(profile.achievements).length}/${ACHIEVEMENTS.length}`; }
  function renderTrophies() {
    $('trophy-count').textContent = `${Object.keys(profile.achievements).length} / ${ACHIEVEMENTS.length}`;
    $('trophy-list').innerHTML = ACHIEVEMENTS.map(a => {
      const got = profile.achievements[a.id];
      return `<div class="trophy ${got ? 'got' : ''}"><i>${got ? a.icon : '🔒'}</i><span><b>${a.name}</b><em>${a.info}</em>${got ? `<small>${new Date(got).toLocaleDateString()}</small>` : ''}</span></div>`;
    }).join('');
  }
