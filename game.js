// GENERATED FILE — edit the parts in src/ and run `npm run build` (see src/README.md).
(() => {
  'use strict';
  /** DOM lookup. Typed loosely on purpose: elements are used as inputs, media, canvases and buttons. @type {(id: string) => any} */
  const $ = id => document.getElementById(id);
  // ---- Error log: crashes are kept on the device (last 20, repeats counted) and can be copied from the stats page.
  const ERROR_KEY = 'morbid-errors-v1';
  function readErrors() { try { return JSON.parse(localStorage.getItem(ERROR_KEY) || '[]'); } catch { return []; } }
  function recordError(message, where = '', stack = '') {
    try {
      const list = readErrors(), msg = String(message || 'Unknown error').slice(0, 300), same = list.find(e => e.message === msg && e.where === where);
      if (same) { same.count = (same.count || 1) + 1; same.last = new Date().toISOString(); }
      else list.push({ message: msg, where: String(where).slice(0, 200), stack: String(stack || '').split('\n').slice(0, 6).join('\n').slice(0, 900), at: new Date().toISOString(), count: 1 });
      localStorage.setItem(ERROR_KEY, JSON.stringify(list.slice(-20)));
      if (typeof renderErrorLog === 'function') renderErrorLog();
    } catch { /* storage full or blocked: nothing to do */ }
  }
  window.addEventListener('error', e => recordError(e.message || (e.error && e.error.message), e.filename ? `${String(e.filename).split('/').pop()}:${e.lineno}:${e.colno}` : '', e.error && e.error.stack));
  window.addEventListener('unhandledrejection', e => { const r = e.reason; recordError(r && r.message ? r.message : String(r), 'promise', r && r.stack); });
  /** @type {HTMLCanvasElement} */
  const canvas = $('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const map = $('minimap').getContext('2d');
  const audio = $('soundtrack');
  const TAU = Math.PI * 2, SEG = 200, BASE_COUNT = 1200, BASE_LENGTH = SEG * BASE_COUNT, ROAD = 1700, DEPTH = .88, PILOT_COUNT = 30, BASE_LASER_CAPACITY = 10;
  // One laser cell recharges every laserRecharge() seconds; hullStrength() > 1 makes the shield last that many times longer.
  const BASE_LASER_RECHARGE = 2.5, BASE_HULL_STRENGTH = 2;
  const realTime = () => frameClock;
  // Cyan pads refill shield and laser cells in proportion to each track's boost recharge rate.
  const PAD_SHIELD = .45, PAD_LASER = .1;
  let trackIndex = 0, shipIndex = 0, W = 0, H = 0, dpr = 1, time = 0;
  let mode = 'menu', position = 0, playerX = 0, speed = 0, energy = 100, shield = 100, elapsed = 0, lap = 1, lapStart = 0;
  let laps = [], rivals = [], ufos = [], bombs = [], segments = [], countdown = 3.6, messageTime = 0, collisionCooldown = 0, wallCooldown = 0, boosting = false;
  let jumpHeight = 0, jumpVelocity = 0, jumpBoostTimer = 0;
  let tourRun = false; // racing a node of the galaxy tour (19-galaxy-tour.js)
  // Shot-down UFOs fly wild screen-space crash paths; new UFOs warp in to replace them.
  let musicHold = 0, lostLifeThisRace = false;
  let frameClock = 0;
  // Extra lives: one per difficulty step, shared by the race and the boss fights that follow it.
  let lives = 0, raceRespawnAt = 0, raceInvulnUntil = 0;
  let hyperTime = 0, hyperStarted = 0, hitGates = new Set();
  // Mothership boss: appears after every 10 UFO kills. Races run LAP_COUNT laps.
  const SHORTCUT_LEAD = 24, SHORTCUT_SKIP = 40;
  // One lap: COUNT segments. Every circuit sets its own length when it is built (the later ones are longer).
  const KM_PER_LAP = 7.2; // a classic 1200-segment lap
  let COUNT = BASE_COUNT, LENGTH = SEG * COUNT;
  const BOSS_EVERY = 10, BOSS_HP = 40, LAP_COUNT = 6;
  let ufoKills = 0, boss = null, bossAttacks = [];
  let crashingUfos = [], ufoRespawns = [], smoke = [], megaBlasts = [], confetti = [], callout = null;
  const UFO_CRASH_TIME = 2.6, UFO_SLOTS_SPACING = 4300;
  let shake = 0, steerVisual = 0, distance = 0, bestLap = 0, previousTime = 0, muted = false, beat = 0;
  let audioContext, analyser, frequency, engineGain, engineOsc, musicSource, musicGain, sfxBus;
  let particles = [], explosions = [], laserShots = [], enemyShots = [], hitHazards = new Set(), hitRamps = new Set(), rank = 20, lastPad = -1, launchGoTime = 0, boostLocked = false;
  let laserAmmo = BASE_LASER_CAPACITY, laserCharge = 0, laserCooldown = 0, screenFlash = 0, wreckedAt = 0, wreckRank = PILOT_COUNT, wreckBurst = null;
  const mod = (a, n) => ((a % n) + n) % n;
  // Tubes and loopings: whether the ship is in one, how far the view has blended into it (0-1) and the screen roll.
  let tubeInside = false, tubeBlend = 0, tubeRoll = 0, bankRoll = 0, flipRoll = 0, worm = null, photoFinish = null, finishPan = 0, forkSide = 0, skyAlt = 0, sky = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const random = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const formatTime = t => `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(3).padStart(6, '0')}`;
  // ==== Saved pilot profile: credits, upgrades, paint jobs, lifetime stats.
  // ---- Pilot profile (saved on the device): credits, ship upgrades, unlocked circuits, achievements, stats.
  const PROFILE_KEY = 'morbid-profile-v1';
  const profile = { credits: 0, upgrades: {}, unlocked: 1, achievements: {}, stats: {} };
  try { Object.assign(profile, JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}')); } catch { /* fresh pilot */ }
  profile.upgrades = Object.assign({ armor: 0, laser: 0, boost: 0 }, profile.upgrades);
  if (profile.tutorialDone === undefined && (profile.credits > 0 || Object.keys(profile.achievements || {}).length)) profile.tutorialDone = true;
  // Existing pilots keep every circuit they already raced (from saved lap records).
  try { for (let i = 7; i > 0; i--) if (Number(localStorage.getItem(`chroma-best-${i}`)) > 0) { profile.unlocked = Math.max(profile.unlocked || 1, i + 1); break; } } catch { /* ignore */ }
  function saveProfile() { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* storage unavailable */ } }
  const UPGRADES = {
    armor: { name: 'HULL ARMOR', icon: '🛡', info: lvl => `takes ${Math.round(100 - 100 / (1 + lvl * .25))}% less damage` },
    laser: { name: 'LASER BANK', icon: '◎', info: lvl => `${BASE_LASER_CAPACITY + lvl * 2} cells, recharge ${Math.round(lvl * 15)}% faster` },
    boost: { name: 'BOOST CORE', icon: 'ϟ', info: lvl => `${Math.round(lvl * 20)}% less drain, +${lvl * 3}% top speed` },
  };
  const UPGRADE_COST = [150, 350, 700], UPGRADE_MAX = 3;
  // Paint jobs for the player's ship: bought with credits or unlocked by a trophy.
  const PAINTS = [
    { id: 'factory', name: 'FACTORY', cost: 0 },
    { id: 'stealth', name: 'STEALTH', cost: 250, color: '#5b5f70', dark: '#14141c', accent: '#ff2a4a' },
    { id: 'chrome', name: 'CHROME', cost: 400, color: '#e8eef6', dark: '#5d6b80', accent: '#9fe8ff' },
    { id: 'flames', name: 'HOT RODS', cost: 600, color: '#ff4a1c', dark: '#3a0a04', accent: '#ffd35a', pattern: 'flames' },
    { id: 'stripes', name: 'RACING STRIPES', cost: 500, color: '#2f6bff', dark: '#0c1a4a', accent: '#ffffff', pattern: 'stripes' },
    { id: 'gold', name: '24K GOLD', trophy: 'win', color: '#ffd35a', dark: '#6a4a08', accent: '#fff6c8' },
    { id: 'kitty', name: 'NEON KITTY', trophy: 'cats10', color: '#ff9bf2', dark: '#4a1a46', accent: '#80faff', pattern: 'spots' },
    { id: 'rainbow', name: 'HYPER RAINBOW', trophy: 'galaxy', pattern: 'rainbow', accent: '#ffffff' },
    { id: 'circuit', name: 'CIRCUIT BOARD', chips: 6, color: '#13804a', dark: '#032612', accent: '#ffd35a', pattern: 'stripes' },
    { id: 'hologram', name: 'HOLOGRAM', chips: 18, color: '#9fe8ff', dark: '#3a2a6a', accent: '#ff9bf2', pattern: 'spots' },
    { id: 'datastream', name: 'DATA STREAM', chips: 39, color: '#11ff9a', dark: '#021a10', accent: '#e8fff4', pattern: 'flames' },
    { id: 'trainee', name: 'L-PLATES', trophy: 'lic-b', color: '#f4f4f4', dark: '#3a3a44', accent: '#ff3b3b', pattern: 'stripes' },
    { id: 'ace', name: 'FLIGHT ACE', trophy: 'lic-a', color: '#3d5a2a', dark: '#11200a', accent: '#ffd35a', pattern: 'spots' },
    { id: 'superstar', name: 'SUPERSTAR', trophy: 'lic-s', color: '#ff2fa8', dark: '#2a0a40', accent: '#ffd35a', pattern: 'flames' },
    { id: 'pumpkin', name: 'PUMPKIN PATCH', season: 'halloween', color: '#ff7a1a', dark: '#2a0e00', accent: '#7dff3a', pattern: 'spots' },
    { id: 'frost', name: 'FROSTBITE', season: 'xmas', color: '#e8f6ff', dark: '#1b4a7a', accent: '#ff3b55', pattern: 'stripes' },
    { id: 'volta', name: 'VOLTA RED', sponsor: 'volta', color: '#e8141e', dark: '#3a0204', accent: '#ffffff', pattern: 'stripes' },
    { id: 'orbital', name: 'ORBITAL BLUE', sponsor: 'orbital', color: '#1aa8ff', dark: '#04203a', accent: '#e8f8ff', pattern: 'spots' },
    { id: 'noodle', name: 'NOODLE GOLD', sponsor: 'nebula', color: '#ffc21a', dark: '#4a2a00', accent: '#ff3b3b', pattern: 'flames' },
    { id: 'prism', name: 'PRISMATIC', sponsor: 'prism', color: '#c77dff', dark: '#24083a', accent: '#7dffe8', pattern: 'spots' },
  ];
  // Sponsors (19-sponsors.js): a contract runs three races with one condition per race; fulfilled it pays a bonus and
  // unlocks the sponsor's paint, broken it is gone.
  const SPONSORS = [
    { id: 'volta', name: 'VOLTA COLA', icon: '⚡', color: '#e8141e', rule: 'FINISH ON THE PODIUM IN EVERY RACE' },
    { id: 'orbital', name: 'ORBITAL INSURANCE', icon: '🛡', color: '#1aa8ff', rule: 'NO DAMAGE ON LAP 1, TOP 10 FINISH' },
    { id: 'nebula', name: 'NEBULA NOODLES', icon: '🍜', color: '#ffc21a', rule: 'TAKE DOWN 2 RIVALS IN EVERY RACE' },
    { id: 'prism', name: 'PRISM OPTICS', icon: '🔺', color: '#c77dff', rule: 'SCORE 1500 STYLE IN EVERY RACE' },
  ];
  // ---- Workshop parts (19-workshop.js): four slots, each part changes the look of the ship and some stats.
  // Multipliers (top, handling, drain, damage, magnet, aim, drift) and additions (laserCap, laserDmg).
  // A part costs credits or unlocks at a pilot level.
  const PART_SLOTS = ['wings', 'engine', 'cockpit', 'weapon'];
  const PARTS = {
    wings: [
      { id: 'std', name: 'STANDARD WINGS' },
      { id: 'swept', name: 'SWEPT WINGS', cost: 400, handling: 1.08, top: .98 },
      { id: 'delta', name: 'DELTA WINGS', cost: 600, top: 1.03, handling: .94 },
      { id: 'canard', name: 'CANARD FINS', level: 8, handling: 1.05, drift: 1.3 },
    ],
    engine: [
      { id: 'stock', name: 'STOCK ENGINE' },
      { id: 'ion', name: 'ION DRIVE', cost: 500, drain: .8, top: .985 },
      { id: 'twin', name: 'TWIN-JET', cost: 700, top: 1.03, drain: 1.15 },
      { id: 'fusion', name: 'FUSION CORE', level: 12, top: 1.05, damage: 1.1 },
    ],
    cockpit: [
      { id: 'std', name: 'STANDARD CANOPY' },
      { id: 'scanner', name: 'SCANNER DOME', cost: 450, magnet: 1.4 },
      { id: 'armored', name: 'ARMORED CANOPY', cost: 500, damage: .85, top: .98 },
      { id: 'racing', name: 'RACING VISOR', level: 5, handling: 1.04 },
    ],
    weapon: [
      { id: 'pulse', name: 'PULSE LASER' },
      { id: 'twin', name: 'TWIN CANNONS', cost: 600, laserCap: 6 },
      { id: 'rail', name: 'RAIL GUN', cost: 800, laserDmg: 1, laserCap: -4 },
      { id: 'scatter', name: 'SCATTER LASER', level: 10, aim: 1.6 },
    ],
  };
  const partOf = slot => { const sel = profile.parts && profile.parts[slot]; return PARTS[slot].find(p => p.id === sel) || PARTS[slot][0]; };
  // The product (multipliers) or the sum (additions) of a stat over the four equipped parts.
  function partStat(stat) { let v = stat === 'laserCap' || stat === 'laserDmg' ? 0 : 1; for (const p of [...PART_SLOTS.map(partOf), ...ALL_TALENTS.filter(x => hasTalent(x.id))]) { if (p[stat] !== undefined) v = stat === 'laserCap' || stat === 'laserDmg' ? v + p[stat] : v * p[stat]; } return v; }
  // Talent tree data (the tree itself is in 19-talents.js); talent stats fold into partStat like parts.
  const TALENT_TREE = [
    { id: 'hunter', name: 'HUNTER', icon: '🎯', color: '#ff4eb8', talents: [
      { id: 'h1', name: 'EXTRA CELLS', info: '+2 laser cells', laserCap: 2 },
      { id: 'h2', name: 'LONG SIGHT', info: '+25% laser reach', aim: 1.25 },
      { id: 'h3', name: 'HOLLOW POINT', info: '+1 laser damage', laserDmg: 1 },
      { id: 'h4', name: 'SCAVENGER', info: 'Every takedown reloads 3 laser cells' },
    ] },
    { id: 'acrobat', name: 'ACROBAT', icon: '🌀', color: '#ddff46', talents: [
      { id: 'a1', name: 'SLIDE', info: '+30% drift bonus', drift: 1.3 },
      { id: 'a2', name: 'SHOWBOAT', info: '+20% style points', style: 1.2 },
      { id: 'a3', name: 'LONG CHAIN', info: 'Combos stay alive 1 s longer' },
      { id: 'a4', name: 'FLOW STATE', info: 'Focus fills 50% faster', focus: 1.5 },
    ] },
    { id: 'survivor', name: 'SURVIVOR', icon: '🛡', color: '#4df8ff', talents: [
      { id: 's1', name: 'THICK PLATING', info: '-10% damage', damage: .9 },
      { id: 's2', name: 'NANO MESH', info: 'Shield regenerates 1% per second below half' },
      { id: 's3', name: 'SALVAGE', info: 'Every takedown repairs 6% shield' },
      { id: 's4', name: 'LAST STAND', info: 'Once per race a fatal hit leaves 10% shield' },
    ] },
  ];
  const ALL_TALENTS = TALENT_TREE.flatMap(b => b.talents), TALENT_RESET = 200;
  const hasTalent = id => !!(profile.talents && profile.talents.includes(id));
  // ---- Seasonal events by date: Halloween (15 Oct – 7 Nov) and winter (1 Dec – 6 Jan). ?season=… forces one for testing.
  const SEASONS = { halloween: { name: '🎃 HALLOWEEN EVENT', info: 'PUMPKIN UFOS · GHOST FOG · FREE PAINT: PUMPKIN PATCH' }, xmas: { name: '🎄 WINTER EVENT', info: 'SNOWFALL · SLIPPERY TRACKS · FREE PAINT: FROSTBITE' } };
  let seasonOverride = null;
  try { seasonOverride = new URLSearchParams(location.search).get('season'); } catch { /* no URL */ }
  function season(date = new Date()) {
    if (seasonOverride !== null) return SEASONS[seasonOverride] ? seasonOverride : null;
    const m = date.getMonth() + 1, d = date.getDate();
    if ((m === 10 && d >= 15) || (m === 11 && d <= 7)) return 'halloween';
    if (m === 12 || (m === 1 && d <= 6)) return 'xmas';
    return null;
  }
  profile.paints = profile.paints || ['factory']; profile.chips = profile.chips || {}; profile.feuds = profile.feuds || {};
  const chipTotal = () => Object.values(profile.chips).reduce((sum, bits) => sum + (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1), 0);
  const paintOwned = p => p.cost === 0 || (p.season && p.season === season()) || profile.paints.includes(p.id) || (p.trophy && profile.achievements && profile.achievements[p.trophy]) || (p.chips && chipTotal() >= p.chips) || (p.sponsor && (profile.sponsorsDone || []).includes(p.sponsor));
  // drawShip appends alpha digits to colours ('#rrggbb' + '60'), so paints must be 6-digit hex.
  function hslHex(h, sat, l) {
    const k = n => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
    return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  }
  function playerPaint(machine) {
    const p = PAINTS.find(x => x.id === profile.paint) || PAINTS[0];
    if (!paintOwned(p) || p.id === 'factory') return { color: machine.color, dark: machine.dark };
    if (p.pattern === 'rainbow') { const h = (time * 90) % 360; return { color: hslHex(h, 1, .62), dark: hslHex((h + 180) % 360, .8, .22), accent: p.accent, pattern: p.pattern }; }
    return { color: p.color, dark: p.dark, accent: p.accent, pattern: p.pattern };
  }
  const hullStrength = () => BASE_HULL_STRENGTH * (1 + profile.upgrades.armor * .25);
  const laserCap = () => BASE_LASER_CAPACITY + profile.upgrades.laser * 2 + partStat('laserCap');
  const laserRecharge = () => BASE_LASER_RECHARGE * (1 - profile.upgrades.laser * .15);
  const boostDrain = () => 1 - profile.upgrades.boost * .2;
  const topSpeed = () => (1 + profile.upgrades.boost * .03) * (survival ? 1 + (survival.level - 1) * .04 : 1) * tourSpeed() * partStat('top');
  let raceEarned = 0, creditPopAt = -9;
  function stat(key, add = 1) { profile.stats[key] = (profile.stats[key] || 0) + add; saveProfile(); return profile.stats[key]; }
  function addCredits(amount, why) {
    const base = Math.round(amount * diff().credits * mutatorBonus());
    amount = Math.round(base * levelBonus()); if (!amount) return;
    profile.credits += amount; raceEarned += amount; saveProfile(); gainXp(base);
    $('credit-pop').textContent = `+${amount} CR  ${why}`; creditPopAt = time; $('credit-pop').classList.add('visible');
  }
  // ---- Pilot level: every credit earned is also XP. Each level adds 1 % to future credits (up to +40 %),
  // and every 5 levels a new rank pays a one-off bonus.
  const RANKS = ['ROOKIE', 'STREET RACER', 'PRO PILOT', 'ACE', 'STAR PILOT', 'HYPERDRIVER', 'GALAXY HERO', 'SINGULARITY LEGEND'];
  const RANK_BONUS = 500;
  const xpForLevel = level => Math.round(400 * Math.pow(level, 1.5)); // XP from this level to the next
  const rankOf = level => RANKS[Math.min(RANKS.length - 1, Math.floor(level / 5))];
  const levelBonus = () => 1 + Math.min(.4, ((profile.level || 1) - 1) * .01);
  let raceXp = 0;
  function gainXp(xp) {
    if (!xp) return;
    profile.level = profile.level || 1; profile.xp = (profile.xp || 0) + xp; raceXp += xp;
    while (profile.xp >= xpForLevel(profile.level)) {
      profile.xp -= xpForLevel(profile.level); const before = rankOf(profile.level); profile.level++;
      const rank = rankOf(profile.level);
      if (rank !== before) { profile.credits += RANK_BONUS; showCallout(`★ ${rank}`, '#ffd35a'); showMessage(`NEW RANK  /  +${RANK_BONUS} CR`, 2); }
      else { showCallout(`★ LEVEL ${profile.level}`, '#ffd35a'); showMessage('LEVEL UP  /  +1 TALENT POINT', 1.6); }
      playToneSweep(500, 1600, .35, 'triangle', .05); buzz([20, 40, 20]);
    }
    saveProfile(); renderPilot();
  }
  function renderPilot() {
    const level = profile.level || 1, pct = Math.floor((profile.xp || 0) / xpForLevel(level) * 100);
    if ($('pilot-chip')) $('pilot-chip').innerHTML = `<b>★ LV ${level}</b><span>${rankOf(level)}</span><i style="--p:${pct}%"></i>`;
  }
  function renderResultXp() {
    const level = profile.level || 1;
    if ($('result-xp')) $('result-xp').textContent = `+${raceXp} XP  ·  LEVEL ${level} ${rankOf(level)}  ·  ${Math.floor((profile.xp || 0) / xpForLevel(level) * 100)} %`;
  }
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
  // ==== Native app (the Capacitor builds for the App Store and Google Play): the same game inside a native shell.
  // Native plugins step in where the app's web view falls short: vibration (iOS web views have none), the share sheet
  // (Android web views have none, and neither can download a file) and the Android back button. On the web: inert.
  const capacitor = /** @type {any} */ (typeof window !== 'undefined' ? window : {}).Capacitor;
  const nativeApp = !!(capacitor && typeof capacitor.isNativePlatform === 'function' && capacitor.isNativePlatform());
  const nativePlugin = name => (nativeApp && capacitor.Plugins && capacitor.Plugins[name]) || null;
  // Links that leave the app point at the web version: the app itself runs from a local address.
  const WEB_URL = 'https://jan-frederic.github.io/Zero/';
  const canVibrate = () => !!nativePlugin('Haptics') || (typeof navigator !== 'undefined' && !!navigator.vibrate);
  function vibrate(pattern) {
    const haptics = nativePlugin('Haptics');
    if (!haptics) { navigator.vibrate(pattern); return; }
    // The buzzes of a pattern (every other entry) add up to one native buzz: a light or firm tap, or a rumble.
    const ms = Array.isArray(pattern) ? pattern.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) : pattern;
    const done = ms < 60 ? haptics.impact({ style: ms < 30 ? 'LIGHT' : 'MEDIUM' }) : haptics.vibrate({ duration: Math.min(ms, 600) });
    Promise.resolve(done).catch(() => { /* no haptics hardware */ });
  }
  const blobBase64 = blob => new Promise((done, fail) => {
    const reader = new FileReader(); reader.onload = () => done(String(reader.result).split(',')[1]); reader.onerror = fail; reader.readAsDataURL(blob);
  });
  // The native share sheet; a picture or clip is written to the app's cache first. Resolves true once shared.
  async function nativeShare({ title, text, url, blob = null, name = '' }) {
    const share = nativePlugin('Share'), files = nativePlugin('Filesystem');
    if (!share) return false;
    try {
      const uri = blob && files ? (await files.writeFile({ path: name, data: await blobBase64(blob), directory: 'CACHE' })).uri : null;
      await share.share({ title, text, url, dialogTitle: title, ...(uri ? { files: [uri] } : {}) });
      return true;
    } catch { return false; /* share sheet dismissed */ }
  }
  // Android back button: closes a dialog, pauses or leaves a race like Escape; in the garage it sends the app home.
  if (nativeApp) {
    document.body.classList.add('native-app');
    const app = nativePlugin('App');
    if (app) app.addListener('backButton', () => {
      if (mode === 'menu' && !document.body.classList.contains('dialog-open')) app.minimizeApp();
      else document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    });
  }
  // ==== Settings, difficulty, accessibility helpers, performance mode.
  // ---- Setup: steering (touch or gyro) and screen orientation, chosen on the start screen and remembered.
  // Defaults: gyro steering in landscape. (v2 key: earlier builds saved touch/portrait implicitly.)
  const SETTINGS_KEY = 'morbid-settings-v2';
  const reducedMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const settings = { music: 'mix', cutscenes: true, hud: 'normal', lang: /^de\b/i.test((typeof navigator !== 'undefined' && navigator.language) || '') ? 'de' : 'en', perf: 'auto', perfAuto: false, calm: reducedMotion, cb: false, subtitles: false, difficulty: 'normal', haptics: true, steering: window.matchMedia?.('(pointer: coarse)')?.matches ? 'gyro' : 'touch', screen: 'landscape' };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch { /* defaults */ }
  // Difficulty: rival pace, damage taken, extra lives and credit payout.
  const DIFFICULTY = {
    easy: { name: 'EASY', pace: .9, dmg: .6, lives: 1, credits: .75 },
    normal: { name: 'NORMAL', pace: 1, dmg: 1, lives: 0, credits: 1 },
    hard: { name: 'HARD', pace: 1.08, dmg: 1.4, lives: -1, credits: 1.5 },
  };
  const diff = () => DIFFICULTY[settings.difficulty] || DIFFICULTY.normal;
  // Mutators: optional twists for a race, each one pays 15 % more credits.
  const MUTATORS = { mirror: '⇋ MIRROR', night: '☾ NIGHT', lowgrav: '⇡ LOW GRAVITY', reverse: '⟲ REVERSE', epochs: '⌛ EPOCHS', ngplus: '👑 NEW GAME+' };
  // New Game+ (unlocked by the grand finale) is a mutator too: mirrored circuits, faster and tougher rivals, +50 % credits.
  const mutator = id => (id !== 'ngplus' || !!profile.ngPlus) && Array.isArray(settings.mutators) && settings.mutators.includes(id);
  const mutatorBonus = () => 1 + .15 * Object.keys(MUTATORS).filter(mutator).length + (mutator('ngplus') ? .35 : 0);
  function toggleMutator(id) {
    if (!MUTATORS[id] || (id === 'ngplus' && !profile.ngPlus)) return;
    const list = new Set(Array.isArray(settings.mutators) ? settings.mutators : []);
    if (list.has(id)) list.delete(id); else list.add(id);
    settings.mutators = [...list]; saveSettings(); renderMutators();
    if ((id === 'mirror' || id === 'reverse' || id === 'ngplus' || id === 'epochs') && mode === 'menu') buildTrack();
  }
  function renderMutators() {
    renderMirror();
    document.querySelectorAll('[data-mutator]').forEach(b => b.classList.toggle('selected', mutator(b.dataset.mutator)));
    const n = Object.keys(MUTATORS).filter(mutator).length;
    if ($('mutator-info')) $('mutator-info').textContent = n ? `${Object.keys(MUTATORS).filter(mutator).map(id => MUTATORS[id]).join(' · ')}  ·  +${Math.round((mutatorBonus() - 1) * 100)}% CREDITS` : 'OPTIONAL TWISTS · EACH ONE +15% CREDITS';
  }
  // Generic option buttons: <button data-setting="key" data-value="value">. Hooks run after a change.
  const settingHooks = {};
  function setSetting(key, raw) {
    const value = raw === 'on' ? true : raw === 'off' ? false : raw;
    settings[key] = value; saveSettings(); renderSettings();
    if (settingHooks[key]) settingHooks[key](value);
  }
  // Accessibility helpers: calm mode tones down shake and flashes, colour-blind marks danger with a pattern.
  const shakeAmount = () => shake * (settings.calm ? .12 : 1);
  const flashAmount = v => v * (settings.calm ? .18 : 1);
  function cbMark(x, y, r) {
    if (!settings.cb) return;
    ctx.save(); ctx.setLineDash([r * .3, r * .2]); ctx.lineWidth = Math.max(2, r * .12); ctx.strokeStyle = '#ffe600';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `bold ${Math.max(12, r * .9)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText('⚠', x, y); ctx.fillStyle = '#ffe600'; ctx.fillText('⚠', x, y); ctx.restore();
  }
  // Performance mode: 'auto' switches to low effects by itself when the frame rate stays low during a race.
  const lowFx = () => settings.perf === 'low' || (settings.perf === 'auto' && settings.perfAuto);
  const fpsMeter = { frames: 0, sum: 0, slow: 0 };
  function measureFps(dt) {
    if (settings.perf !== 'auto' || settings.perfAuto || mode !== 'racing' || countdown > 0) { fpsMeter.frames = 0; fpsMeter.sum = 0; return; }
    fpsMeter.frames++; fpsMeter.sum += dt;
    if (fpsMeter.sum < 2) return;
    const fps = fpsMeter.frames / fpsMeter.sum; fpsMeter.frames = 0; fpsMeter.sum = 0;
    fpsMeter.slow = fps < 38 ? fpsMeter.slow + 1 : 0;
    if (fpsMeter.slow >= 2) { settings.perfAuto = true; saveSettings(); applyPerf(); showMessage('LOW FPS · PERFORMANCE MODE ON', 2.2); }
  }
  // Low effects: no canvas glow (shadowBlur is the big cost on phones), 1x resolution, fewer particles.
  function applyPerf() {
    const low = lowFx();
    try {
      if (low) Object.defineProperty(ctx, 'shadowBlur', { configurable: true, get: () => 0, set: () => {} });
      else delete ctx.shadowBlur;
    } catch { /* context without configurable props */ }
    document.body.classList.toggle('lowfx', low);
    if (typeof resize === 'function' && W) resize();
  }
  settingHooks.perf = v => { if (v !== 'auto') settings.perfAuto = false; saveSettings(); applyPerf(); };
  function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* ignore */ } }
  function setupNote(text) { $('setup-note').textContent = text; }
  function renderSettings() {
    document.querySelectorAll('[data-steer]').forEach(b => b.classList.toggle('selected', b.dataset.steer === settings.steering));
    document.querySelectorAll('[data-screen]').forEach(b => b.classList.toggle('selected', b.dataset.screen === settings.screen));
    document.querySelectorAll('[data-haptics]').forEach(b => b.classList.toggle('selected', (b.dataset.haptics === 'on') === settings.haptics));
    document.querySelectorAll('[data-setting]').forEach(b => { const v = b.dataset.value, cur = settings[b.dataset.setting]; b.classList.toggle('selected', String(cur) === (v === 'on' ? 'true' : v === 'off' ? 'false' : v)); });
    document.body.classList.toggle('calm', !!settings.calm); document.body.classList.toggle('hud-small', settings.hud === 'small'); document.body.classList.toggle('hud-large', settings.hud === 'large'); if ($('perf-note')) $('perf-note').textContent = settings.perf === 'auto' ? (settings.perfAuto ? 'AUTO · LOW FPS DETECTED' : 'AUTO · WATCHING FPS') : settings.perf === 'low' ? 'FEWER EFFECTS' : 'ALL EFFECTS'; document.body.classList.toggle('cb', !!settings.cb);
    if ($('difficulty-badge')) $('difficulty-badge').textContent = diff().name;
    $('steer-hint').textContent = settings.steering === 'gyro' ? 'TILT ◀ ▶' : 'DRAG ◀ ▶';
    document.body.classList.toggle('gyro', settings.steering === 'gyro');
    checkOrientation();
  }
  // ==== Gyro steering and screen orientation.
  const tilt = { x: 0, neutral: 0, live: false };
  function screenAngle() { return (screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : Number(window.orientation) || 0) * Math.PI / 180; }
  // Roll angle of the device relative to the screen's horizontal axis, from the gravity direction in device coordinates.
  function onTilt(event) {
    if (event.beta == null || event.gamma == null) return;
    const b = event.beta * Math.PI / 180, g = event.gamma * Math.PI / 180, a = screenAngle();
    const dx = Math.sin(g) * Math.cos(b), dy = -Math.sin(b);
    tilt.x = Math.asin(clamp(dx * Math.cos(a) - dy * Math.sin(a), -1, 1)) * 180 / Math.PI; tilt.live = true;
  }
  // Touch steering stays available until the sensor actually delivers data.
  const gyroActive = () => settings.steering === 'gyro' && tilt.live;
  function calibrateTilt() { tilt.neutral = tilt.live ? tilt.x : 0; }
  const TILT_FULL = 20, TILT_DEAD = 2.5;
  function tiltSteer() {
    if (!tilt.live) return 0;
    const d = tilt.x - tilt.neutral;
    return Math.abs(d) < TILT_DEAD ? 0 : clamp((d - Math.sign(d) * TILT_DEAD) / (TILT_FULL - TILT_DEAD), -1, 1);
  }
  let gyroListening = false;
  async function enableGyro() {
    if (!window.DeviceOrientationEvent) return false;
    try {
      if (typeof /** @type {any} */ (DeviceOrientationEvent).requestPermission === 'function' && await /** @type {any} */ (DeviceOrientationEvent).requestPermission() !== 'granted') return false;
    } catch { return false; }
    if (!gyroListening) { window.addEventListener('deviceorientation', onTilt); gyroListening = true; }
    return true;
  }
  // ---- Apple devices: every iOS/iPadOS browser runs on WebKit (iPads report a Mac user agent but have touch).
  const ua = String(navigator.userAgent || '');
  const appleWebKit = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android/.test(ua));
  // ---- Fullscreen with the WebKit prefix (older iPadOS); iPhone Safari has none, so the button is hidden there.
  const doc = /** @type {any} */ (document);
  const fullscreenElement = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  const fullscreenAvailable = () => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
  function enterFullscreen() {
    const el = /** @type {any} */ (document.documentElement), fn = el.requestFullscreen || el.webkitRequestFullscreen;
    try { return fn ? Promise.resolve(fn.call(el)) : Promise.reject(new Error('no fullscreen')); } catch (e) { return Promise.reject(e); }
  }
  function exitFullscreen() {
    const fn = doc.exitFullscreen || doc.webkitExitFullscreen;
    try { return Promise.resolve(fn && fn.call(document)); } catch (e) { return Promise.reject(e); }
  }
  function currentOrientation() { return window.matchMedia?.('(orientation: landscape)')?.matches ? 'landscape' : 'portrait'; }
  // Lock the orientation where the browser allows it (Android, installed app); everywhere else ask the player to rotate.
  async function applyScreenSetting(fromGesture) {
    if (!window.matchMedia?.('(pointer: coarse)').matches || !screen.orientation?.lock) { checkOrientation(); return; }
    try {
      if (fromGesture && fullscreenAvailable() && !fullscreenElement() && !matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) await enterFullscreen();
      await screen.orientation.lock(settings.screen);
    } catch { /* Not allowed here (e.g. iOS): the rotate prompt takes over. */ }
    checkOrientation();
  }
  function checkOrientation() {
    const overlay = $('rotate-overlay');
    const wrong = !!window.matchMedia?.('(pointer: coarse)').matches && currentOrientation() !== settings.screen;
    overlay.classList.toggle('hidden', !wrong);
    if (wrong) {
      $('rotate-title').textContent = `ROTATE TO ${settings.screen.toUpperCase()}`; $('rotate-setting').textContent = settings.screen.toUpperCase();
      $('rotate-other').textContent = settings.screen === 'portrait' ? 'LANDSCAPE' : 'PORTRAIT';
      if (mode === 'racing' || mode === 'countdown') pauseRace();
    }
  }
  // ==== English → German translation (DOM and canvas text).
  // ---- Language: English (source text) or German. DOM text is swapped by a MutationObserver, canvas text in fillText,
  // so game code keeps writing English. Exact phrases first, then patterns for text with numbers, then " / " and " · " pieces.
  const DE = {
    // Home, modes, garage
    'ANTI-GRAVITY RACING SYSTEM': 'ANTI-GRAVITATIONS-RENNSYSTEM', 'THE FUTURE HAS NO SPEED LIMIT': 'DIE ZUKUNFT KENNT KEIN TEMPOLIMIT',
    'Zero gravity. Full throttle.': 'Null Schwerkraft. Vollgas.', 'Leave the ordinary in another dimension.': 'Lass das Gewöhnliche in einer anderen Dimension zurück.',
    'ENTER THE RACE': 'ZUM RENNEN', 'MUSIC': 'MUSIK', 'ENTER': 'ENTER', 'TO LAUNCH': 'ZUM STARTEN', 'TAP TO LAUNCH': 'TIPPEN ZUM STARTEN', 'LOCKED CIRCUIT': 'STRECKE GESPERRT',
    'GAME MODE': 'SPIELMODUS', '🏁 GRAND PRIX': '🏁 GRAND PRIX', '⏱ TIME TRIAL': '⏱ ZEITFAHREN', '☣ ENDLESS': '☣ ENDLOS', 'TIME TRIAL': 'ZEITFAHREN', 'GRAND PRIX': 'GRAND PRIX',
    'YOUR MACHINE': 'DEIN GLEITER', 'SELECT LEVEL': 'STRECKE WÄHLEN', 'CLASS': 'KLASSE', 'DISTANCE': 'DISTANZ', 'DIFFICULTY': 'SCHWIERIGKEIT',
    'BALANCED / PRECISION HANDLING': 'AUSGEWOGEN / PRÄZISES HANDLING', 'AGGRESSIVE / HIGH TOP SPEED': 'AGGRESSIV / HOHE SPITZE', 'AGILE / EXTENDED OVERDRIVE': 'WENDIG / LANGER OVERDRIVE',
    'THE ELECTRIC METROPOLIS': 'DIE ELEKTRISCHE METROPOLE', 'BURN THROUGH THE AFTERGLOW': 'BRENN DURCH DAS ABENDROT', 'DIVE INTO THE ULTRAVIOLET': 'TAUCH INS ULTRAVIOLETT',
    'THREAD THE FRACTURED SKYLINE': 'DURCH DIE ZERBROCHENE SKYLINE', 'LOW GRIP / ZERO MARGIN': 'WENIG GRIP / NULL SPIELRAUM', 'RIDE THE GRAVITY SHEAR': 'REITE DIE SCHWERKRAFTSCHERE',
    'LASER GATES / NO BRAKES': 'LASERTORE / KEINE BREMSEN', 'THE FINAL IMPOSSIBLE LINE': 'DIE LETZTE UNMÖGLICHE LINIE',
    'SANDSTORM / CROSSWIND / MIRAGES': 'SANDSTURM / SEITENWIND / FATA MORGANA', 'NORTHERN LIGHTS / BLACK ICE': 'NORDLICHTER / BLITZEIS', 'MOLTEN STEEL / EMBER RAIN': 'FLÜSSIGER STAHL / GLUTREGEN',
    'THE LONGEST LAP IN THE SYSTEM': 'DIE LÄNGSTE RUNDE IM SYSTEM', 'CROSSWIND ≫': 'SEITENWIND ≫', '≪ CROSSWIND': '≪ SEITENWIND',
    'PIT LANE AHEAD  /  KEEP RIGHT FOR REPAIRS': 'BOXENGASSE VORAUS  /  RECHTS HALTEN ZUM REPARIEREN', 'REPAIR DRONE': 'REPARATURDROHNE', 'FLIES ALONGSIDE AND PATCHES YOUR HULL': 'FLIEGT NEBEN DIR UND FLICKT DEINE HÜLLE',
    'PIT CREW': 'BOXENCREW', 'Get 50% shield back in one pit stop.': 'Hol dir bei einem Boxenstopp 50% Schild zurück.', 'PIT ▸ REPAIRS': 'BOX ▸ REPARATUR', 'PIT': 'BOX',
    'SAND WORM!  DODGE THE MARKED LANE  /  SHOOT ITS MOUTH': 'SANDWURM!  WEICH DER MARKIERTEN SPUR AUS  /  SCHIESS IHM INS MAUL',
    'ICE KRAKEN!  AVOID THE ICE  /  SHOOT THE EYE IN THE CENTRE': 'EIS-KRAKE!  MEIDE DAS EIS  /  SCHIESS AUF DAS AUGE IN DER MITTE',
    'LAVA GOLEM!  DODGE THE BOULDERS  /  SHOOT ITS CORE': 'LAVA-GOLEM!  WEICH DEN BROCKEN AUS  /  SCHIESS AUF SEINEN KERN',
    'COMET SWARM!  DODGE THE IMPACTS  /  SHOOT THE CORE COMET': 'KOMETENSCHWARM!  WEICH DEN EINSCHLÄGEN AUS  /  SCHIESS AUF DEN KERNKOMETEN',
    'SAND WORM': 'SANDWURM', 'ICE KRAKEN': 'EIS-KRAKE', 'LAVA GOLEM': 'LAVA-GOLEM', 'COMET SWARM': 'KOMETENSCHWARM',
    "LOG 01: THE FIRST ANTI-GRAVITY LAP WAS RUN HERE IN 2091. NOBODY FINISHED.": "LOG 01: HIER WURDE 2091 DIE ERSTE ANTI-GRAVITATIONS-RUNDE GEFAHREN. NIEMAND KAM INS ZIEL.",
    "LOG 02: THE NEON CITY NEVER SLEEPS. IT JUST DIMS ITS LIGHTS FOR RACERS.": "LOG 02: DIE NEONSTADT SCHLÄFT NIE. SIE DIMMT NUR DAS LICHT FÜR DIE RENNFAHRER.",
    "LOG 03: THE UFOS FIRST SHOWED UP AT A SUNSET RACE. THEY CAME TO WATCH.": "LOG 03: DIE UFOS TAUCHTEN ZUERST BEI EINEM RENNEN IM SONNENUNTERGANG AUF. SIE WOLLTEN ZUSCHAUEN.",
    "LOG 04: SOLAR RIOT IS BUILT ON AN OLD SUN FARM. THE PANELS STILL HUM.": "LOG 04: SOLAR RIOT STEHT AUF EINER ALTEN SONNENFARM. DIE PANELE SUMMEN NOCH.",
    "LOG 05: THE TRAMPOLINES WERE MAINTENANCE PADS. RACERS FOUND A BETTER USE.": "LOG 05: DIE TRAMPOLINE WAREN WARTUNGSPLATTFORMEN. DIE PILOTEN FANDEN EINE BESSERE VERWENDUNG.",
    "LOG 06: VEX WON HER FIRST RACE HERE WITH A HULL HELD TOGETHER BY TAPE.": "LOG 06: VEX GEWANN HIER IHR ERSTES RENNEN MIT EINEM RUMPF AUS KLEBEBAND.",
    "LOG 07: ION STORMS SCRAMBLE THE TIMERS. EVERY RECORD HERE IS CHECKED TWICE.": "LOG 07: IONENSTÜRME BRINGEN DIE ZEITMESSUNG DURCHEINANDER. JEDER REKORD WIRD ZWEIMAL GEPRÜFT.",
    "LOG 08: THE PIXEL CATS ARE A HOLOGRAM GLITCH. NOBODY FIXED IT. NOBODY WANTS TO.": "LOG 08: DIE PIXELKATZEN SIND EIN HOLOGRAMMFEHLER. KEINER HAT IHN BEHOBEN. KEINER WILL ES.",
    "LOG 09: KRONOS HAULED CARGO BEFORE HE RACED. HE STILL DRIVES LIKE IT.": "LOG 09: KRONOS FUHR FRACHT, BEVOR ER RENNEN FUHR. MAN MERKT ES NOCH.",
    "LOG 10: THE SPIRE WAS AN AI DATA CENTRE. SOMETHING IN IT STILL WATCHES THE RACES.": "LOG 10: DER TURM WAR EIN KI-RECHENZENTRUM. ETWAS DARIN SCHAUT DEN RENNEN IMMER NOCH ZU.",
    "LOG 11: NULL-9 WAS BORN IN THE SPIRE SERVERS. IT LEARNED TO DRIVE FROM REPLAYS.": "LOG 11: NULL-9 ENTSTAND IN DEN SERVERN DES TURMS. ES LERNTE DAS FAHREN AUS WIEDERHOLUNGEN.",
    "LOG 12: THE SHORTCUT TUNNELS WERE COOLING SHAFTS. MIND THE WALLS.": "LOG 12: DIE ABKÜRZUNGSTUNNEL WAREN KÜHLSCHÄCHTE. VORSICHT AN DEN WÄNDEN.",
    "LOG 13: THE CANYON ICE IS OLDER THAN THE CITY. THE ROAD FLOATS SO IT WILL NOT MELT IT.": "LOG 13: DAS EIS DES CANYONS IST ÄLTER ALS DIE STADT. DIE STRASSE SCHWEBT, DAMIT SIE ES NICHT SCHMILZT.",
    "LOG 14: BLAZE CRASHED HERE ON LIVE TV. THE VIEWERS LOVED IT. SO DID BLAZE.": "LOG 14: BLAZE CRASHTE HIER LIVE IM FERNSEHEN. DIE ZUSCHAUER LIEBTEN ES. BLAZE AUCH.",
    "LOG 15: THE MOTHERSHIP WAS FIRST SEEN ABOVE THE CANYON. IT TOOK NOTES.": "LOG 15: DAS MUTTERSCHIFF WURDE ZUERST ÜBER DEM CANYON GESICHTET. ES MACHTE SICH NOTIZEN.",
    "LOG 16: GRAVITY IS ONLY A SUGGESTION IN THE VOID. RACERS IGNORE IT ALL THE TIME.": "LOG 16: SCHWERKRAFT IST IN DER LEERE NUR EIN VORSCHLAG. DIE PILOTEN IGNORIEREN IHN STÄNDIG.",
    "LOG 17: THE BLACK HOLE IS MAN-MADE. NOBODY REMEMBERS WHO SWITCHED IT ON.": "LOG 17: DAS SCHWARZE LOCH IST KÜNSTLICH. KEINER WEISS MEHR, WER ES EINGESCHALTET HAT.",
    "LOG 18: THE INVADERS HATE THE VOID. THEIR SAUCERS SPIN THE WRONG WAY HERE.": "LOG 18: DIE INVASOREN HASSEN DIE LEERE. IHRE UNTERTASSEN DREHEN SICH HIER FALSCHHERUM.",
    "LOG 19: THE LASER GATES WERE A SAFETY FEATURE. THE ORGANISERS LIKED THE SPARKS.": "LOG 19: DIE LASERTORE WAREN EINE SICHERHEITSFUNKTION. DEN VERANSTALTERN GEFIELEN DIE FUNKEN.",
    "LOG 20: PLASMA BELT WORKERS BET THEIR WAGES ON EVERY RACE. THE BOOKIES ALWAYS LOSE.": "LOG 20: DIE ARBEITER DES PLASMAGÜRTELS WETTEN IHREN LOHN AUF JEDES RENNEN. DIE BUCHMACHER VERLIEREN IMMER.",
    "LOG 21: THE MECHS WERE BUILT TO GUARD THE TRACK. NOBODY TOLD THEM FROM WHOM.": "LOG 21: DIE MECHS WURDEN GEBAUT, UM DIE STRECKE ZU BEWACHEN. NIEMAND SAGTE IHNEN, VOR WEM.",
    "LOG 22: TIME SLOWS DOWN NEAR THE SINGULARITY. YOUR LAP TIMES DO NOT.": "LOG 22: NAHE DER SINGULARITÄT VERGEHT DIE ZEIT LANGSAMER. DEINE RUNDENZEITEN NICHT.",
    "LOG 23: THE ALIEN FLEET HOME SIGNAL WAS TRACED TO THIS SECTOR.": "LOG 23: DAS HEIMATSIGNAL DER ALIENFLOTTE WURDE BIS IN DIESEN SEKTOR VERFOLGT.",
    "LOG 24: NO PILOT HAS EVER WON HERE TWICE IN A ROW. YET.": "LOG 24: KEIN PILOT HAT HIER JE ZWEIMAL IN FOLGE GEWONNEN. NOCH NICHT.",
    "LOG 25: THE TUNNEL WAS DUG TO HIDE FROM THE INVADERS. THEN SOMEONE ADDED A FINISH LINE.": "LOG 25: DER TUNNEL WURDE GEGRABEN, UM SICH VOR DEN INVASOREN ZU VERSTECKEN. DANN BAUTE JEMAND EINE ZIELLINIE EIN.",
    "LOG 26: THE JELLYFISH GLOW BECAUSE THEY EAT THE ROAD LIGHTS.": "LOG 26: DIE QUALLEN LEUCHTEN, WEIL SIE DIE STRASSENLICHTER FRESSEN.",
    "LOG 27: SOMETHING LONG LIVES IN THE DEEP TUBES. IT ONLY COMES OUT FOR FAST SHIPS.": "LOG 27: IN DEN TIEFEN RÖHREN LEBT ETWAS LANGES. ES KOMMT NUR FÜR SCHNELLE SCHIFFE HERAUS.",
    "LOG 28: THE DUNES ARE GROUND GLASS FROM A CITY THAT RACED TOO HARD.": "LOG 28: DIE DÜNEN SIND ZERMAHLENES GLAS EINER STADT, DIE ZU HART GEFAHREN IST.",
    "LOG 29: THE SAND WORM SWALLOWED THREE TRACK SURVEYORS. THEY SAY THE ACOUSTICS ARE GOOD.": "LOG 29: DER SANDWURM HAT DREI STRECKENVERMESSER VERSCHLUCKT. DIE AKUSTIK SOLL GUT SEIN.",
    "LOG 30: THE MIRAGES HERE SHOW YOUR BEST LAP. TRY NOT TO CHASE THEM.": "LOG 30: DIE LUFTSPIEGELUNGEN HIER ZEIGEN DEINE BESTE RUNDE. JAG IHNEN NICHT NACH.",
    "LOG 31: THE AURORA IS A SIGNAL. NOBODY HAS DECODED IT. THE KRAKEN SEEMS TO UNDERSTAND.": "LOG 31: DIE POLARLICHTER SIND EIN SIGNAL. KEINER HAT ES ENTSCHLÜSSELT. DIE KRAKE SCHEINT ES ZU VERSTEHEN.",
    "LOG 32: BLACK ICE FORMS WHERE THE KRAKEN SLEEPS. DO NOT WAKE IT. YOU WILL.": "LOG 32: BLITZEIS BILDET SICH, WO DIE KRAKE SCHLÄFT. WECK SIE NICHT. DU WIRST ES TROTZDEM.",
    "LOG 33: POLAR NIGHT LASTS SIX MONTHS. A RACE LASTS SIX LAPS. CHOOSE WISELY.": "LOG 33: DIE POLARNACHT DAUERT SECHS MONATE. EIN RENNEN SECHS RUNDEN. WÄHLE WEISE.",
    "LOG 34: THE FOUNDRY FORGED EVERY RACE HULL. YOURS TOO.": "LOG 34: DIE GIESSEREI HAT JEDEN RENNRUMPF GESCHMIEDET. DEINEN AUCH.",
    "LOG 35: THE GOLEM IS MADE OF SCRAPPED HULLS. IT REMEMBERS EVERY CRASH.": "LOG 35: DER GOLEM BESTEHT AUS VERSCHROTTETEN RÜMPFEN. ER ERINNERT SICH AN JEDEN CRASH.",
    "LOG 36: PIT CREWS HERE WEAR TWO HEAT SUITS. ONE FOR THE LAVA, ONE FOR KRONOS.": "LOG 36: DIE BOXENCREWS HIER TRAGEN ZWEI HITZEANZÜGE. EINEN FÜR DIE LAVA, EINEN FÜR KRONOS.",
    "LOG 37: THE STARLINE CIRCLES THE PLANET ONCE PER LAP. THE VIEW IS THE PRIZE.": "LOG 37: DIE STARLINE UMRUNDET DEN PLANETEN EINMAL PRO RUNDE. DIE AUSSICHT IST DER PREIS.",
    "LOG 38: THE COMETS ARE ALIEN SCOUTS IN DISGUISE. BAD DISGUISES.": "LOG 38: DIE KOMETEN SIND GETARNTE ALIEN-SPÄHER. SCHLECHT GETARNT.",
    "LOG 39: THE LAST FILE IS ENCRYPTED: WHEN ALL THIRTEEN FALL, THE REAL RACE BEGINS.": "LOG 39: DIE LETZTE DATEI IST VERSCHLÜSSELT: WENN ALLE DREIZEHN FALLEN, BEGINNT DAS WAHRE RENNEN.",
    "DATA CHIPS": "DATENCHIPS",
    "FEUDS SETTLED": "FEHDEN BEIGELEGT",
    "RIVAL TROPHIES": "RIVALEN-TROPHÄEN",
    "DATA LOG": "DATENARCHIV",
    "Beat a nemesis who beat you to settle the feud and win their trophy.": "Schlag einen Erzrivalen, der dich geschlagen hat, um die Fehde beizulegen und seine Trophäe zu gewinnen.",
    "▒▒▒ ENCRYPTED ▒▒▒": "▒▒▒ VERSCHLÜSSELT ▒▒▒",
    "FEUD OPEN": "FEHDE OFFEN",
    "NO FEUD YET": "NOCH KEINE FEHDE",
    "DATA CHIP": "DATENCHIP",
    "FEUD SETTLED": "FEHDE BEIGELEGT",
    "💾 DATA CHIP!": "💾 DATENCHIP!",
    "💾 ARCHIVE COMPLETE!": "💾 ARCHIV KOMPLETT!",
    "DATA HOARDER": "DATENSAMMLER",
    "Find all 39 data chips.": "Finde alle 39 Datenchips.",
    "VENDETTA": "VENDETTA",
    "Settle a feud with each of the four nemeses.": "Lege mit jedem der vier Erzrivalen eine Fehde bei.",
    "CIRCUIT BOARD": "PLATINE",
    "HOLOGRAM": "HOLOGRAMM",
    "DATA STREAM": "DATENSTROM",
    "YOU AGAIN? THIS TIME IT IS PERSONAL.": "DU SCHON WIEDER? DIESMAL IST ES PERSÖNLICH.",
    "KRONOS REMEMBERS. KRONOS REPAYS.": "KRONOS VERGISST NICHT. KRONOS ZAHLT HEIM.",
    "GRUDGE PROTOCOL LOADED. TARGET: YOU.": "GROLLPROTOKOLL GELADEN. ZIEL: DU.",
    "REMATCH! THE CAMERAS WANT A REMATCH!": "REVANCHE! DIE KAMERAS WOLLEN EINE REVANCHE!",
    "⛔ KNOCK-OUT": "⛔ AUSSCHEIDUNG",
    "⏳ CHECKPOINT": "⏳ CHECKPOINT-JAGD",
    "KNOCK-OUT": "AUSSCHEIDUNG",
    "CHECKPOINT RUSH": "CHECKPOINT-JAGD",
    "KNOCKED OUT.": "AUSGESCHIEDEN.",
    "TIME UP.": "ZEIT ABGELAUFEN.",
    "LAST ONE STANDING": "LETZTER IM RENNEN",
    "Win a knock-out race.": "Gewinne ein Ausscheidungsrennen.",
    "BEAT THE CLOCK": "GEGEN DIE UHR",
    "Pass 30 checkpoints in one checkpoint rush.": "Fahre in einer Checkpoint-Jagd durch 30 Checkpoints.",
    "👑 GRAND FINALE": "👑 GROSSES FINALE",
    "👑 NEW GAME+": "👑 NEW GAME+",
    "SECTOR ∞ / ZERO POINT": "SEKTOR ∞ / NULLPUNKT",
    "THE REAL RACE IS WON": "DAS WAHRE RENNEN IST GEWONNEN",
    "Thirteen circuits fell. Four nemeses, four beasts and one long orbit later, the signal behind the aurora finally makes sense: it was never an invasion. It was an invitation.": "Dreizehn Strecken sind gefallen. Vier Erzrivalen, vier Bestien und einen langen Orbit später ergibt das Signal hinter den Polarlichtern endlich Sinn: Es war nie eine Invasion. Es war eine Einladung.",
    "The fleet has watched every lap since 2091. Now they want a rematch — on mirrored roads, at a faster pace.": "Die Flotte hat seit 2091 jede Runde beobachtet. Jetzt will sie eine Revanche – auf gespiegelten Strecken, in höherem Tempo.",
    "👑 NEW GAME+ UNLOCKED": "👑 NEW GAME+ FREIGESCHALTET",
    "Switch it on under MUTATORS: mirrored circuits, faster and tougher rivals, +50% credits. Win a circuit with it on to earn its gold rank.": "Schalte es unter MUTATOREN ein: gespiegelte Strecken, schnellere und härtere Rivalen, +50 % Credits. Gewinne eine Strecke damit, um ihren Gold-Rang zu holen.",
    "CONTINUE": "WEITER",
    "ZERO POINT REACHED.": "NULLPUNKT ERREICHT.",
    "GRAND FINALE / ZERO POINT": "GROSSES FINALE / NULLPUNKT",
    "ZERO POINT": "NULLPUNKT",
    "Win the grand finale.": "Gewinne das große Finale.",
    "GOLD RANK": "GOLD-RANG",
    "Win every circuit in New Game+.": "Gewinne jede Strecke in New Game+.",
    "GRAND FINALE": "GROSSES FINALE",
    "COMBO BROKEN": "COMBO VERLOREN",
    "DRIFT": "DRIFT",
    "RING": "RING",
    "BIG AIR": "GROSSER SPRUNG",
    "TAKEDOWN": "AUSGESCHALTET",
    "SHORTCUT": "ABKÜRZUNG",
    "LOOP GAP": "LOOPING-LÜCKE",
    "WALL RIDE": "WANDFAHRT",
    "CLOSE PASS": "KNAPP VORBEI",
    "ON FIRE": "IN FLAMMEN",
    "Push a stunt combo to ×5.": "Treib eine Stunt-Combo auf ×5.",
    "STYLE ICON": "STIL-IKONE",
    "Finish a race with style grade S.": "Beende ein Rennen mit Stilnote S.",
    "🌌 GALAXY TOUR": "🌌 GALAXIE-TOUR",
    "GALAXY TOUR": "GALAXIE-TOUR",
    "ROGUELIKE RUN / STAR MAP": "ROGUELIKE / STERNENKARTE",
    "RACE": "RENNEN",
    "ELITE RACE": "ELITE-RENNEN",
    "REPAIR DOCK": "REPARATURDOCK",
    "BLACK MARKET": "SCHWARZMARKT",
    "SIGNAL": "SIGNAL",
    "FLAGSHIP": "FLAGGSCHIFF",
    "ARMOR PLATING": "PANZERUNG",
    "OVERDRIVE CORE": "OVERDRIVE-KERN",
    "SALVAGE DRONE": "BERGUNGSDROHNE",
    "SPARE HULL": "ERSATZRUMPF",
    "A SMUGGLER PAYS FOR AN ESCORT  ·  +200 CR TO THE BANK": "EIN SCHMUGGLER ZAHLT FÜR GELEITSCHUTZ  ·  +200 CR IN DIE KASSE",
    "ION STORM  ·  HULL -25%": "IONENSTURM  ·  RUMPF -25 %",
    "DERELICT FREIGHTER  ·  SALVAGED A FREE PERK": "VERLASSENER FRACHTER  ·  GRATIS-PERK GEBORGEN",
    "AMBUSH AHEAD  ·  NEXT RACE STARTS WITH -20% HULL BUT PAYS DOUBLE": "HINTERHALT  ·  NÄCHSTES RENNEN MIT -20 % RUMPF, ABER DOPPELTER PRÄMIE",
    "PICK A ROUTE INTO SECTOR 1.": "WÄHLE EINE ROUTE IN SEKTOR 1.",
    "REPAIR DOCK  ·  HULL RESTORED TO 100%": "REPARATURDOCK  ·  RUMPF WIEDER AUF 100 %",
    "RACE PENDING  ·  FINISH IT TO GO ON.": "RENNEN OFFEN  ·  BEENDE ES, UM WEITERZUKOMMEN.",
    "LOST A LIFE. THE SECTOR IS STILL OPEN.": "EIN LEBEN VERLOREN. DER SEKTOR IST NOCH OFFEN.",
    "SIX SECTORS  ·  HULL AND LIVES CARRY OVER  ·  WIN THE FLAGSHIP RACE": "SECHS SEKTOREN  ·  RUMPF UND LEBEN BLEIBEN  ·  GEWINNE DAS FLAGGSCHIFF-RENNEN",
    "🏁 RACE: TOP 3  ·  ☠ ELITE: FASTER RIVALS, DOUBLE PAY, FREE PERK  ·  🔧 REPAIR  ·  🛒 PERKS  ·  📡 RANDOM EVENT  ·  👾 FLAGSHIP: WIN IT": "🏁 RENNEN: TOP 3  ·  ☠ ELITE: SCHNELLERE RIVALEN, DOPPELTE PRÄMIE, GRATIS-PERK  ·  🔧 REPARATUR  ·  🛒 PERKS  ·  📡 ZUFALLSEREIGNIS  ·  👾 FLAGGSCHIFF: GEWINNEN",
    "START A NEW TOUR": "NEUE TOUR STARTEN",
    "ABANDON TOUR  ·  HALF THE BANK": "TOUR ABBRECHEN  ·  HALBE KASSE",
    "🌌 BACK TO THE STAR MAP": "🌌 ZURÜCK ZUR STERNENKARTE",
    "STAR SAILOR": "STERNENSEGLER",
    "Win a galaxy tour.": "Gewinne eine Galaxie-Tour.",
    "FLIGHT SCHOOL / STUNTS AGAINST THE CLOCK": "FLUGSCHULE / STUNTS GEGEN DIE UHR",
    "PILOT LICENSES": "PILOTENLIZENZEN",
    "Short tests, each started right in front of the piece of track it needs. 🥇 within half the time limit, 🥈 within three quarters, 🥉 within the limit. A medal in all four tests earns the license: credits, a trophy and a paint job.": "Kurze Prüfungen, jede startet direkt vor dem Streckenteil, das sie braucht. 🥇 in der halben Zeit, 🥈 in drei Vierteln, 🥉 innerhalb des Limits. Eine Medaille in allen vier Prüfungen bringt die Lizenz: Credits, eine Trophäe und eine Lackierung.",
    "TEST FAILED.": "PRÜFUNG NICHT BESTANDEN.",
    "RETRY TEST": "PRÜFUNG WIEDERHOLEN",
    "GOLD MEDAL.": "GOLDMEDAILLE.",
    "SILVER MEDAL.": "SILBERMEDAILLE.",
    "BRONZE MEDAL.": "BRONZEMEDAILLE.",
    "B LICENSE": "B-LIZENZ",
    "A LICENSE": "A-LIZENZ",
    "S LICENSE": "S-LIZENZ",
    "Earn the B license.": "Hol dir die B-Lizenz.",
    "Earn the A license.": "Hol dir die A-Lizenz.",
    "Earn the S license.": "Hol dir die S-Lizenz.",
    "TOP OF THE CLASS": "JAHRGANGSBESTER",
    "Gold in every license test.": "Gold in jeder Lizenzprüfung.",
    "L-PLATES": "FAHRSCHULE",
    "FLIGHT ACE": "FLIEGERASS",
    "SUPERSTAR": "SUPERSTAR",
    "✓ EARNED": "✓ ERWORBEN",
    "NOVA TAKEDOWN!": "NOVA SCHALTET AUS!",
    "MISSILE INTERCEPTED": "RAKETE ABGEFANGEN",
    "DREAM TEAM": "TRAUMTEAM",
    "Get your wingman NOVA to level 5.": "Bring deinen Wingman NOVA auf Level 5.",
    "GET IN MY SLIPSTREAM!": "AB IN MEINEN WINDSCHATTEN!",
    "I HAVE GOT YOUR BACK!": "ICH HALTE DIR DEN RÜCKEN FREI!",
    "GOING IN HOT!": "ICH GREIFE AN!",
    "SPLASH ONE!": "EINER WENIGER!",
    "MISSILE INTERCEPTED!": "RAKETE ABGEFANGEN!",
    "WINGMAN LEVEL UP!": "WINGMAN STEIGT AUF!",
    "🔧 WORKSHOP": "🔧 WERKSTATT",
    "WORKSHOP": "WERKSTATT",
    "HANGAR 07 / BUILD YOUR MACHINE": "HANGAR 07 / BAU DEINE MASCHINE",
    "Every part shows on your ship and changes its stats. Buy parts with credits or unlock them with your pilot level; owned parts can be swapped any time.": "Jedes Teil ist an deinem Schiff zu sehen und verändert seine Werte. Kauf Teile mit Credits oder schalte sie mit deinem Pilotenlevel frei; eigene Teile kannst du jederzeit tauschen.",
    "WINGS": "FLÜGEL",
    "ENGINE": "ANTRIEB",
    "COCKPIT": "COCKPIT",
    "WEAPON": "WAFFE",
    "STANDARD WINGS": "STANDARDFLÜGEL",
    "SWEPT WINGS": "PFEILFLÜGEL",
    "DELTA WINGS": "DELTAFLÜGEL",
    "CANARD FINS": "ENTENFLÜGEL",
    "STOCK ENGINE": "SERIENANTRIEB",
    "ION DRIVE": "IONENANTRIEB",
    "TWIN-JET": "ZWILLINGSDÜSE",
    "FUSION CORE": "FUSIONSKERN",
    "STANDARD CANOPY": "STANDARDKANZEL",
    "SCANNER DOME": "SCANNERKUPPEL",
    "ARMORED CANOPY": "PANZERKANZEL",
    "RACING VISOR": "RENNVISIER",
    "PULSE LASER": "PULSLASER",
    "TWIN CANNONS": "ZWILLINGSKANONEN",
    "RAIL GUN": "RAILGUN",
    "SCATTER LASER": "STREULASER",
    "BALANCED": "AUSGEWOGEN",
    "✓ EQUIPPED": "✓ MONTIERT",
    "OWNED": "IM BESITZ",
    "GEARHEAD": "SCHRAUBERKÖNIG",
    "Fit a new part in all four workshop slots.": "Bau in alle vier Werkstatt-Plätze ein neues Teil ein.",
    "2× LASER DAMAGE": "2× LASERSCHADEN",
    "DEMOLITION": "ABRISS",
    "BILLBOARD DOWN": "PLAKATWAND GEFÄLLT",
    "TOWER DOWN": "FUNKTURM GEFÄLLT",
    "CRANE DOWN": "KRAN GEFÄLLT",
    "TIMBER!": "ACHTUNG, ES FÄLLT!",
    "RIVAL CRUSHED!": "RIVALE ZERQUETSCHT!",
    "WRECKAGE HIT": "TRÜMMER GETROFFEN",
    "DEMOLITION CREW": "ABRISSKOMMANDO",
    "Crush 10 rivals under falling scenery.": "Begrab 10 Rivalen unter umstürzender Kulisse.",
    "ON BEAT": "IM TAKT",
    "EXTRA THRUST": "EXTRASCHUB",
    "IN THE GROOVE": "IM GROOVE",
    "Boost on the beat four times in a row.": "Boost viermal hintereinander genau im Takt.",
    "🎯 BOUNTIES": "🎯 KOPFGELDER",
    "BOUNTY BOARD": "KOPFGELD-BOARD",
    "SECTOR BULLETIN / LIVE CONTRACTS": "SEKTOR-BULLETIN / AKTIVE AUFTRÄGE",
    "Three contracts at a time, each with a deadline. Meet the target in any race before it runs out and the reward is paid at the finish. New contracts are posted as old ones are claimed or expire.": "Drei Aufträge gleichzeitig, jeder mit Frist. Erfüll das Ziel in einem beliebigen Rennen, bevor sie abläuft, dann wird die Prämie im Ziel ausgezahlt. Neue Aufträge kommen, sobald alte kassiert oder abgelaufen sind.",
    "WANTED": "GESUCHT",
    "WANTED · HOT": "GESUCHT · HEISS",
    "CLAIMED": "KASSIERT",
    "✓ PAID": "✓ BEZAHLT",
    "BOUNTY": "KOPFGELD",
    "BOUNTY HUNTER": "KOPFGELDJÄGER",
    "Claim 5 bounties from the bounty board.": "Kassiere 5 Kopfgelder vom Kopfgeld-Board.",
    "TAKE DOWN A RIVAL IN ONE RACE": "SCHALTE IN EINEM RENNEN EINEN RIVALEN AUS",
    "CRUSH A RIVAL UNDER SCENERY": "BEGRAB EINEN RIVALEN UNTER DER KULISSE",
    "GRINDING!": "GRINDEN!",
    "GRIND": "GRIND",
    "RAIL HOP": "SCHIENENSPRUNG",
    "RAIL RIDER": "SCHIENENREITER",
    "Grind rails for 4 seconds in one race.": "Grinde in einem Rennen insgesamt 4 Sekunden auf Schienen.",
    "FOCUS": "FOKUS",
    "TIME BENDER": "ZEITBIEGER",
    "Use focus five times in one race.": "Nutze in einem Rennen fünfmal den Fokus.",
    "🎲 BETTING OFFICE": "🎲 WETTBÜRO",
    "BETTING OFFICE": "WETTBÜRO",
    "SECTOR BOOKMAKER / NEXT RACE": "SEKTOR-BUCHMACHER / NÄCHSTES RENNEN",
    "Pick a bet and a stake for your next race on": "Wähle Wette und Einsatz für dein nächstes Rennen auf",
    ". The stake is paid now; win the bet and the finish pays stake × odds. Wreck out or quit and it is gone.": ". Der Einsatz wird sofort bezahlt; gewinnst du die Wette, zahlt das Ziel Einsatz × Quote. Bei Totalschaden oder Abbruch ist er weg.",
    "CANCEL BET (REFUND)": "WETTE ZURÜCKZIEHEN (ERSTATTUNG)",
    "PLACE BET": "WETTE PLATZIEREN",
    "TOP 10 FINISH": "TOP-10-PLATZ",
    "WIN THE RACE": "GEWINNE DAS RENNEN",
    "BET REFUNDED": "WETTE ERSTATTET",
    "RIVAL NOT ON THE GRID": "RIVALE NICHT IM FELD",
    "HIGH ROLLER": "HIGHROLLER",
    "Win a bet with a 500 CR stake.": "Gewinne eine Wette mit 500 CR Einsatz.",
    "Betting office": "Wettbüro",
    "🌳 TALENTS": "🌳 TALENTE",
    "TALENTS": "TALENTE",
    "PILOT TRAINING / ONE POINT PER LEVEL": "PILOTENTRAINING / EIN PUNKT PRO LEVEL",
    "Every pilot level gives a talent point. Talents in a branch unlock from top to bottom.": "Jedes Pilotenlevel bringt einen Talentpunkt. Talente eines Astes werden von oben nach unten freigeschaltet.",
    "RESET ALL TALENTS · 200 CR": "ALLE TALENTE ZURÜCKSETZEN · 200 CR",
    "1 TALENT POINT": "1 TALENTPUNKT",
    "Talent tree": "Talentbaum",
    "HUNTER": "JÄGER",
    "ACROBAT": "AKROBAT",
    "SURVIVOR": "ÜBERLEBENDER",
    "EXTRA CELLS": "EXTRAZELLEN",
    "+2 laser cells": "+2 Laserzellen",
    "LONG SIGHT": "WEITBLICK",
    "+25% laser reach": "+25 % Laserreichweite",
    "HOLLOW POINT": "HOHLSPITZE",
    "+1 laser damage": "+1 Laserschaden",
    "SCAVENGER": "AASGEIER",
    "Every takedown reloads 3 laser cells": "Jeder Abschuss lädt 3 Laserzellen nach",
    "SLIDE": "RUTSCHER",
    "+30% drift bonus": "+30 % Drift-Bonus",
    "SHOWBOAT": "ANGEBER",
    "+20% style points": "+20 % Stilpunkte",
    "LONG CHAIN": "LANGE KETTE",
    "Combos stay alive 1 s longer": "Combos halten 1 s länger",
    "FLOW STATE": "FLOW",
    "Focus fills 50% faster": "Fokus lädt 50 % schneller",
    "THICK PLATING": "DICKE PANZERUNG",
    "-10% damage": "-10 % Schaden",
    "NANO MESH": "NANO-GEFLECHT",
    "Shield regenerates 1% per second below half": "Schild regeneriert unter der Hälfte 1 % pro Sekunde",
    "SALVAGE": "BERGUNG",
    "Every takedown repairs 6% shield": "Jeder Abschuss repariert 6 % Schild",
    "LAST STAND": "LETZTES GEFECHT",
    "Once per race a fatal hit leaves 10% shield": "Einmal pro Rennen lässt ein tödlicher Treffer 10 % Schild übrig",
    "LAST STAND!": "LETZTES GEFECHT!",
    "SHIELD 10%": "SCHILD 10 %",
    "LEVEL UP": "LEVEL AUFGESTIEGEN",
    "+1 TALENT POINT": "+1 TALENTPUNKT",
    "MASTER OF ONE": "MEISTER EINES FACHS",
    "Learn every talent of one branch.": "Lerne alle Talente eines Astes.",
    "⇋ MIRROR CIRCUIT": "⇋ SPIEGEL-STRECKE",
    "⇋ MIRROR CIRCUIT ON": "⇋ SPIEGEL-STRECKE AN",
    "NO MEDAL YET": "NOCH KEINE MEDAILLE",
    "LOOKING GLASS": "SPIEGELKABINETT",
    "Win gold mirror medals on three circuits.": "Hol auf drei Strecken Gold-Spiegelmedaillen.",
    "⌛ EPOCHS": "⌛ EPOCHEN",
    "VECTOR AGE": "VEKTORZEITALTER",
    "NEON AGE": "NEONZEITALTER",
    "CRYSTAL AGE": "KRISTALLZEITALTER",
    "JUMP THE PIXEL WALLS": "SPRING ÜBER DIE PIXELMAUERN",
    "DODGE THE CRYSTALS": "WEICH DEN KRISTALLEN AUS",
    "BACK TO NEON": "ZURÜCK ZUM NEON",
    "PIXEL WALL!": "PIXELMAUER!",
    "CRYSTAL SHATTERED!": "KRISTALL ZERSPLITTERT!",
    "SPEED -30%": "TEMPO -30 %",
    "TIME TRAVELLER": "ZEITREISENDER",
    "Race through four eras in one epoch race.": "Fahre in einem Epochen-Rennen durch vier Zeitalter.",
    "📝 SPONSORS": "📝 SPONSOREN",
    "SPONSORS": "SPONSOREN",
    "Sponsors": "Sponsoren",
    "SEASON CONTRACTS / THREE RACES": "SAISONVERTRÄGE / DREI RENNEN",
    "Sign one sponsor for three races (grand prix, cup or knock-out). Meet the condition in every race for a bonus each time, the signing bonus at the end and the sponsor's own paint. Miss it once, wreck out or quit and the contract is gone.": "Unterschreib bei einem Sponsor für drei Rennen (Grand Prix, Cup oder Knock-out). Erfülle in jedem Rennen die Bedingung: Dafür gibt es jedes Mal einen Bonus, am Ende die Prämie und die Lackierung des Sponsors. Einmal verfehlt, Totalschaden oder Abbruch – und der Vertrag ist weg.",
    "NO CONTRACT": "KEIN VERTRAG",
    "SIGN": "UNTERSCHREIBEN",
    "FINISH ON THE PODIUM IN EVERY RACE": "IN JEDEM RENNEN AUFS PODEST",
    "NO DAMAGE ON LAP 1, TOP 10 FINISH": "KEIN SCHADEN IN RUNDE 1, TOP-10-PLATZ",
    "TAKE DOWN 2 RIVALS IN EVERY RACE": "IN JEDEM RENNEN 2 RIVALEN AUSSCHALTEN",
    "SCORE 1500 STYLE IN EVERY RACE": "IN JEDEM RENNEN 1500 STILPUNKTE",
    "VOLTA RED": "VOLTA-ROT",
    "ORBITAL BLUE": "ORBITAL-BLAU",
    "NOODLE GOLD": "NUDEL-GOLD",
    "PRISMATIC": "PRISMATISCH",
    "BRAND AMBASSADOR": "MARKENBOTSCHAFTER",
    "Fulfil a sponsor contract.": "Erfülle einen Sponsorenvertrag.",
    "CONTRACT LOST": "VERTRAG VERLOREN",
    "🕳 ESCAPE": "🕳 FLUCHT",
    "BLACK HOLE ESCAPE": "FLUCHT VORM SCHWARZEN LOCH",
    "SWALLOWED.": "VERSCHLUCKT.",
    "SWALLOWED BY THE BLACK HOLE": "VOM SCHWARZEN LOCH VERSCHLUCKT",
    "Outrun the black hole for 10 km in one escape.": "Entkomme dem Schwarzen Loch in einer Flucht 10 km weit.",
    "SPAGHETTIFIED": "SPAGHETTIFIZIERT",
    "TIME SURVIVED": "ÜBERLEBT",
    "TRACK WARP": "STRECKEN-WARP",
    'BEAST TAMER': 'BESTIENBÄNDIGER', 'Defeat the boss of each of the four long circuits.': 'Besiege den Boss jeder der vier langen Strecken.',
    'GLASS DESERT': 'GLASWÜSTE', 'POLAR NIGHT': 'POLARNACHT', 'THE FORGE': 'DIE SCHMIEDE', 'STARLINE': 'STERNENBAHN',
    'The deep spits you out into a desert of melted glass. The saucers hide in the dust.': 'Die Tiefe spuckt dich in eine Wüste aus geschmolzenem Glas. Die Untertassen verstecken sich im Staub.',
    'Sandstorms blow across the track. Lean into the wind or it throws you off the line.': 'Sandstürme fegen über die Strecke. Lehn dich in den Wind, sonst wirft er dich von der Linie.',
    'Out here the laps are long. Only the patient ones reach the mirage at the end.': 'Hier draußen sind die Runden lang. Nur die Geduldigen erreichen die Fata Morgana am Ende.',
    'At the top of the world the sky is on fire — green, violet, silent.': 'Am Dach der Welt brennt der Himmel — grün, violett, lautlos.',
    'Black ice. Your ship slides like a puck. Brake early, steer softly.': 'Blitzeis. Dein Schiff rutscht wie ein Puck. Früh bremsen, sanft lenken.',
    'Under the northern lights the aliens are listening. Something big is coming.': 'Unter den Nordlichtern lauschen die Aliens. Etwas Großes kommt.',
    'Deep inside the planet the aliens forge their war fleet in rivers of steel.': 'Tief im Planeten schmieden die Aliens ihre Kriegsflotte in Flüssen aus Stahl.',
    'Embers rain down, laser gates hum. Every lap is hotter than the last.': 'Glut regnet herab, Lasertore summen. Jede Runde ist heißer als die letzte.',
    'Win here and their factory goes cold. They will not forget your name.': 'Gewinn hier und ihre Fabrik erkaltet. Deinen Namen vergessen sie nie.',
    'The last road is not on any planet. It circles the whole system.': 'Die letzte Straße liegt auf keinem Planeten. Sie umkreist das ganze System.',
    'The longest lap ever raced. Thirty pilots, one starline, no way back.': 'Die längste Runde, die je gefahren wurde. Dreißig Piloten, eine Sternenbahn, kein Zurück.',
    'Finish first and the stars will know who rules the race.': 'Werde Erster und die Sterne wissen, wer das Rennen regiert.',
    '📅 DAILY CHALLENGE': '📅 TAGES-CHALLENGE', 'DAILY CHALLENGE': 'TAGES-CHALLENGE', 'GO ›': 'LOS ›', 'COME BACK TOMORROW': 'KOMM MORGEN WIEDER',
    '📊 STATS': '📊 STATISTIK', '⚙ SETTINGS': '⚙ EINSTELLUNGEN', '☰ CHANGELOG': '☰ NEUIGKEITEN', 'LIVE CIRCUIT FEED': 'LIVE-STRECKENBILD',
    'NO RIVALS, NO UFOS': 'KEINE RIVALEN, KEINE UFOS',
    // HUD
    'POSITION': 'PLATZ', 'LIVES': 'LEBEN', 'LIFE': 'LEBEN', 'LAP': 'RUNDE', 'PAUSE': 'PAUSE', 'CIRCUIT TELEMETRY': 'STRECKEN-TELEMETRIE', '✦ HYPERDRIVE': '✦ HYPERANTRIEB',
    'ANTI-GRAVITY DRIVE ONLINE': 'ANTI-GRAVITATIONSANTRIEB AKTIV', 'LOW ENERGY / RECHARGING': 'WENIG ENERGIE / LÄDT', 'HULL SHIELD': 'RUMPFSCHILD', 'BOOST ENERGY': 'BOOST-ENERGIE',
    'LASER CELLS': 'LASERZELLEN', 'UFO KILLS → MOTHERSHIP': 'UFO-ABSCHÜSSE → MUTTERSCHIFF', 'SPACE': 'LEER', 'BOOST': 'BOOST', 'LASER': 'LASER', '↟ CYAN PADS': '↟ CYAN-PADS',
    'TUTORIAL': 'TUTORIAL', 'SKIP ›': 'ÜBERSPRINGEN ›', 'DRAG ◀ ▶': 'ZIEHEN ◀ ▶', 'TILT ◀ ▶': 'KIPPEN ◀ ▶', 'STEER': 'LENKEN', 'SLIDE ▲': 'WISCHEN ▲', 'SLIDE ▼': 'WISCHEN ▼',
    'BRAKE': 'BREMSE', 'TAP': 'TIPPEN', 'ACCELERATE': 'GAS', 'ESC': 'ESC', 'BEST — —:—': 'BESTZEIT — —:—',
    // Health warning
    '⚠ PLEASE READ BEFORE PLAYING': '⚠ BITTE VOR DEM SPIELEN LESEN', 'HEALTH WARNING': 'GESUNDHEITSHINWEIS', 'Photosensitive seizures.': 'Lichtempfindliche Anfälle.',
    'This game contains flashing lights, rapidly changing colours, strobe-like explosions and fast-moving patterns. A very small percentage of people may experience seizures or blackouts when exposed to such images, even without any history of epilepsy.':
      'Dieses Spiel enthält Blitzlichter, schnell wechselnde Farben, stroboskopartige Explosionen und schnelle Muster. Bei einem sehr kleinen Teil der Menschen können solche Bilder Anfälle oder Bewusstseinsverlust auslösen, auch ohne bekannte Epilepsie.',
    'Stop playing immediately and consult a doctor': 'Hör sofort auf zu spielen und suche einen Arzt auf,',
    'if you or anyone watching experiences dizziness, altered vision, eye or muscle twitching, disorientation, involuntary movements or convulsions. Parents should supervise children while they play.':
      'wenn du oder jemand, der zusieht, Schwindel, Sehstörungen, Augen- oder Muskelzucken, Orientierungslosigkeit, unwillkürliche Bewegungen oder Krämpfe bemerkt. Eltern sollten Kinder beim Spielen beaufsichtigen.',
    'Play safely:': 'Sicher spielen:',
    'sit at a distance from the screen, play in a well-lit room, take a 10–15 minute break every hour and do not play when tired. Motion steering (gyro) and the speed effects can cause motion sickness — switch to touch steering in Settings if you feel unwell. Keep the volume at a comfortable level, especially with headphones.':
      'halte Abstand zum Bildschirm, spiele in einem hellen Raum, mach jede Stunde 10–15 Minuten Pause und spiele nicht, wenn du müde bist. Bewegungssteuerung (Gyro) und die Geschwindigkeitseffekte können Übelkeit verursachen — wechsle in den Einstellungen zur Touch-Steuerung, wenn dir unwohl ist. Halte die Lautstärke angenehm, besonders mit Kopfhörern.',
    'I UNDERSTAND': 'VERSTANDEN',
    // Shop, paints, trophies, stats
    'GARAGE / SHIP UPGRADES': 'GARAGE / SCHIFFS-UPGRADES', 'UPGRADES': 'UPGRADES', 'CREDITS': 'CREDITS',
    'Earn credits for finishing positions, podiums, rival and UFO kills, motherships and bosses.': 'Credits gibt es für Platzierungen, Podien, Abschüsse von Rivalen und UFOs, Mutterschiffe und Bosse.',
    '🛡 HULL ARMOR': '🛡 RUMPFPANZER', '◎ LASER BANK': '◎ LASERSPEICHER', 'ϟ BOOST CORE': 'ϟ BOOST-KERN', 'MAX': 'MAX',
    'PAINT SHOP': 'LACKIEREREI', 'Change the look of your ship. Trophy paint jobs unlock with the named trophy.': 'Ändere das Aussehen deines Schiffs. Trophäen-Lackierungen schaltest du mit der genannten Trophäe frei.',
    'FACTORY': 'WERKSLACK', 'EQUIPPED': 'AUSGERÜSTET', 'EQUIP': 'AUSRÜSTEN', 'STEALTH': 'TARNKAPPE', 'CHROME': 'CHROM', 'HOT RODS': 'FLAMMEN', 'RACING STRIPES': 'RENNSTREIFEN', '24K GOLD': '24K GOLD',
    'NEON KITTY': 'NEON-KÄTZCHEN', 'HYPER RAINBOW': 'HYPER-REGENBOGEN', 'BACK TO THE GARAGE': 'ZURÜCK IN DIE GARAGE',
    'HALL OF FAME': 'RUHMESHALLE', 'TROPHIES': 'TROPHÄEN', 'UNLOCKED': 'FREIGESCHALTET', 'ACHIEVEMENT UNLOCKED': 'ERFOLG FREIGESCHALTET',
    'Finish your first race.': 'Beende dein erstes Rennen.', 'Fly through every ring of the sky jump.': 'Flieg bei der Schanze durch alle Ringe.',
    'FORK AHEAD  /  LEFT: CORKSCREW  ·  RIGHT: SKY JUMP': 'GABELUNG  /  LINKS: KORKENZIEHER  ·  RECHTS: SCHANZE', 'SKY JUMP!  HIT THE RAMP AT FULL SPEED': 'SCHANZE!  VOLLGAS AUF DIE RAMPE',
    'SKY JUMP!  FLY THROUGH THE RINGS': 'SCHANZE!  FLIEG DURCH DIE RINGE', 'ALL RINGS!  +20 BOOST': 'ALLE RINGE!  +20 BOOST', 'CORKSCREW': 'KORKENZIEHER', 'SKY JUMP': 'SCHANZE',
    "UNSTABLE BRIDGE  /  DON'T SLOW DOWN!": 'BRÜCKE INSTABIL  /  NICHT LANGSAMER WERDEN!', 'GIANT MECH!  DODGE ITS FIST  /  SHOOT THE RAISED ARM': 'RIESEN-MECH!  WEICH DER FAUST AUS  /  SCHIESS AUF DEN ERHOBENEN ARM',
    'THE MECH STOMPS OFF': 'DER MECH STAMPFT DAVON',
    'BRIDGE': 'BRÜCKE', 'ZERO-G': 'SCHWERELOS', 'PORTALS': 'PORTALE', 'MECH': 'MECH', 'WEEKLY TRACK WON!': 'WOCHENSTRECKE GEWONNEN!', 'WEEKLY WIN': 'WOCHENSIEG', 'TRACK OF THE WEEK': 'STRECKE DER WOCHE', 'Win the weekly track.': 'Gewinne die Wochenstrecke.',
    'THE VIPER QUEEN': 'DIE VIPERNKÖNIGIN', 'THE IRON TITAN': 'DER EISERNE TITAN', 'THE ROGUE AI': 'DIE ABTRÜNNIGE KI', 'THE SHOW-OFF': 'DER ANGEBER',
    '⚡ NEON STORM': '⚡ NEON-STURM', 'LIGHTNING!  GRAZE THE GLOW, AVOID THE CORE': 'BLITZE!  STREIF DAS LEUCHTEN, MEIDE DEN KERN', 'CHARGED!  +25 BOOST  +1 LASER': 'AUFGELADEN!  +25 BOOST  +1 LASER',
    'Get charged by lightning three times in one race.': 'Lass dich in einem Rennen dreimal vom Blitz aufladen.',
    "VEX HERE. TRY TO KEEP UP, ROOKIE.": "HIER IST VEX. VERSUCH MITZUHALTEN, ANFÄNGER.", "TOO SLOW! SEE YOU AT THE FINISH.": "ZU LANGSAM! WIR SEHEN UNS IM ZIEL.", "ENJOY THE LEAD WHILE IT LASTS!": "GENIESS DIE FÜHRUNG, SOLANGE SIE HÄLT!", "LAST LAP. SAY GOODBYE TO YOUR SHIELD.": "LETZTE RUNDE. VERABSCHIEDE DICH VON DEINEM SCHILD.", "VEX HERE. YOU ARE GOING DOWN, ROOKIE!": "HIER IST VEX. DU GEHST UNTER, ANFÄNGER!", "IMPOSSIBLE! VEX IS OUT!": "UNMÖGLICH! VEX IST RAUS!", "KRONOS IS ON THE GRID. TREMBLE.": "KRONOS STEHT AM START. ZITTERE.", "OUT OF MY WAY, INSECT!": "AUS DEM WEG, INSEKT!", "KRONOS LETS YOU PASS. FOR NOW.": "KRONOS LÄSST DICH VORBEI. VORERST.", "FINAL LAP. KRONOS NEVER LOSES TWICE.": "LETZTE RUNDE. KRONOS VERLIERT NIE ZWEIMAL.", "KRONOS OWNS THIS TRACK!": "KRONOS BEHERRSCHT DIESE STRECKE!", "KRONOS WILL RETURN!": "KRONOS WIRD ZURÜCKKEHREN!", "NULL NINE ONLINE. CALCULATING YOUR DEFEAT.": "NULL NEUN ONLINE. BERECHNE DEINE NIEDERLAGE.", "OVERTAKE COMPLETE. EFFICIENCY ONE HUNDRED PERCENT.": "ÜBERHOLEN ABGESCHLOSSEN. EFFIZIENZ HUNDERT PROZENT.", "ERROR. RECALCULATING.": "FEHLER. NEUBERECHNUNG.", "FINAL LAP. PROBABILITY OF YOUR VICTORY: ZERO.": "LETZTE RUNDE. WAHRSCHEINLICHKEIT DEINES SIEGES: NULL.", "NULL NINE. TARGET ACQUIRED.": "NULL NEUN. ZIEL ERFASST.", "NULL NINE. OFFLINE.": "NULL NEUN. OFFLINE.", "CAMERAS ON ME, BABY!": "KAMERAS AUF MICH, BABY!", "WOO! DID YOU SEE THAT MOVE?": "JUHU! HAST DU DEN MOVE GESEHEN?", "HEY! THAT WAS MY SPOTLIGHT!": "HEY! DAS WAR MEIN SCHEINWERFERLICHT!", "LAST LAP! TIME FOR THE BIG FINALE!": "LETZTE RUNDE! ZEIT FÜR DAS GROSSE FINALE!", "HA! EAT MY EXHAUST!": "HA! FRISS MEINE ABGASE!", "NOOOO, MY BEAUTIFUL SHIP!": "NEEEIN, MEIN WUNDERSCHÖNES SCHIFF!",
    'ZERO-G AHEAD  /  ▲▼ TO FLOAT': 'SCHWERELOS-ZONE  /  ▲▼ ZUM SCHWEBEN', 'CLEAN FLIGHT!  +20 BOOST': 'SAUBERER FLUG!  +20 BOOST', 'ASTEROID BLASTED': 'ASTEROID ZERSCHOSSEN',
    'TELEPORTERS  /  ONE OF THEM IS A TRAP': 'TELEPORTER  /  EINER IST EINE FALLE', 'TRAP PORTAL!  THROWN BACK': 'FALLE!  ZURÜCKGEWORFEN', 'WARP!  JUMPED AHEAD': 'WARP!  WEIT NACH VORN',
    'Float through a zero-g zone without touching an asteroid.': 'Schwebe durch eine Schwerelos-Zone, ohne einen Asteroiden zu berühren.', 'MECH ARM BLOWN OFF!': 'MECH-ARM ABGESCHOSSEN!', 'MECH DOWN!': 'MECH ZERSTÖRT!', 'MECH DOWN': 'MECH ZERSTÖRT', 'Bring down the giant mech.': 'Bring den Riesen-Mech zu Fall.',
    '🧱 TRACK BUILDER': '🧱 STRECKEN-BAUKASTEN', 'TRACK BUILDER': 'STRECKEN-BAUKASTEN', 'BUILD · RACE · SHARE': 'BAUEN · FAHREN · TEILEN', 'PICK A PIECE, THEN TAP A SLOT': 'BAUTEIL WÄHLEN, DANN EIN FELD ANTIPPEN',
    '🎲 RANDOM': '🎲 ZUFALL', '⌫ CLEAR': '⌫ LEEREN', '🔗 SHARE LINK': '🔗 LINK TEILEN', 'RACE THIS TRACK': 'DIESE STRECKE FAHREN', 'STRAIGHT': 'GERADE', 'LEFT': 'LINKS', 'RIGHT': 'RECHTS', 'HARD LEFT': 'SCHARF LINKS', 'HARD RIGHT': 'SCHARF RECHTS',
    'S-BEND': 'S-KURVE', 'HILLS': 'HÜGEL', 'TUBE': 'RÖHRE', 'FORK': 'GABELUNG', 'THE START NEEDS A PLAIN PIECE': 'DER START BRAUCHT EIN EINFACHES TEIL', 'NO ROOM FOR THAT PIECE HERE': 'HIER IST KEIN PLATZ FÜR DIESES TEIL',
    'LINK COPIED — SEND IT TO A FRIEND': 'LINK KOPIERT — SCHICK IHN EINEM FREUND', 'TRACK SHARED': 'STRECKE GETEILT', 'SHARED TRACK LOADED — RACE IT!': 'GETEILTE STRECKE GELADEN — FAHR SIE!', 'Finish in the top 3.': 'Komm unter die Top 3.', 'Win a race.': 'Gewinne ein Rennen.',
    'Win a race without losing a life.': 'Gewinne ein Rennen, ohne ein Leben zu verlieren.', 'Pixel-poof 10 cats.': 'Pixel-poffe 10 Katzen.', 'Shoot down 25 UFOs.': 'Schieß 25 UFOs ab.',
    'Destroy 50 rivals.': 'Zerstöre 50 Rivalen.', 'Destroy a mothership.': 'Zerstöre ein Mutterschiff.', 'Fly through a star gate.': 'Flieg durch ein Sternentor.',
    'Collect all four power-up types.': 'Sammle alle vier Power-up-Arten.', 'Defeat the final boss and reach the disco.': 'Besiege den Endboss und erreiche die Disco.',
    'Beat all six bosses of Singularity Run.': 'Besiege alle sechs Bosse von Singularity Run.', 'Buy your first upgrade.': 'Kauf dein erstes Upgrade.',
    'Max out every upgrade.': 'Bau jedes Upgrade voll aus.', 'Unlock every circuit.': 'Schalte jede Strecke frei.', 'Find the secret on the title screen.': 'Finde das Geheimnis auf dem Startbildschirm.',
    'Share a race result.': 'Teile ein Rennergebnis.', 'Destroy all three nemeses in one race.': 'Zerstöre alle drei Erzfeinde in einem Rennen.',
    'PILOT RECORD': 'PILOTENAKTE', 'STATS': 'STATISTIK', 'RACES': 'RENNEN', 'WINS': 'SIEGE', 'PODIUMS': 'PODIEN', 'PLAY TIME': 'SPIELZEIT', 'FAVOURITE': 'LIEBLINGSSTRECKE',
    'RIVALS DESTROYED': 'RIVALEN ZERSTÖRT', 'UFOs SHOT DOWN': 'UFOS ABGESCHOSSEN', 'CATS POPPED': 'KATZEN GEPOFFT', 'BOSSES DEFEATED': 'BOSSE BESIEGT',
    'ENDLESS RECORD': 'ENDLOS-REKORD', 'DAILY STREAK': 'TAGESSERIE', 'MOVE YOUR PROGRESS': 'FORTSCHRITT ÜBERTRAGEN',
    'Export a code on this device and import it on another one — credits, upgrades, paints, trophies, circuits, records and settings come along.':
      'Exportiere auf diesem Gerät einen Code und importiere ihn auf einem anderen — Credits, Upgrades, Lackierungen, Trophäen, Strecken, Rekorde und Einstellungen kommen mit.',
    '⤴ EXPORT CODE': '⤴ CODE EXPORTIEREN', '⤵ IMPORT CODE': '⤵ CODE IMPORTIEREN',
    'CODE COPIED — PASTE IT ON YOUR OTHER DEVICE.': 'CODE KOPIERT — FÜGE IHN AUF DEINEM ANDEREN GERÄT EIN.', 'COPY THE CODE BELOW AND PASTE IT ON YOUR OTHER DEVICE.': 'KOPIERE DEN CODE UNTEN UND FÜGE IHN AUF DEINEM ANDEREN GERÄT EIN.',
    'PASTE A PROFILE CODE INTO THE BOX FIRST.': 'FÜGE ZUERST EINEN PROFILCODE IN DAS FELD EIN.', 'THAT CODE DOES NOT LOOK RIGHT. CHECK IT AND TRY AGAIN.': 'DER CODE SIEHT NICHT RICHTIG AUS. PRÜFE IHN UND VERSUCH ES NOCHMAL.',
    // Settings
    'CONTROLS & DISPLAY': 'STEUERUNG & ANZEIGE', 'SETTINGS': 'EINSTELLUNGEN', 'STEERING': 'LENKUNG', '⟲ GYRO': '⟲ GYRO', '☝ TOUCH / KEYS': '☝ TOUCH / TASTEN',
    'EASY': 'LEICHT', 'NORMAL': 'NORMAL', 'HARD': 'SCHWER', 'VIBRATION': 'VIBRATION', '〰 ON': '〰 AN', '∅ OFF': '∅ AUS', 'ON': 'AN', 'OFF': 'AUS',
    'CALM MODE': 'RUHIGER MODUS', 'LESS SHAKE & FLASHING': 'WENIGER WACKELN & BLITZE', 'COLOUR-BLIND': 'FARBENBLIND', '⚠ DANGER MARKS': '⚠ GEFAHRENMARKER',
    'PERFORMANCE': 'LEISTUNG', 'AUTO · WATCHING FPS': 'AUTO · BEOBACHTET FPS', 'AUTO · LOW FPS DETECTED': 'AUTO · NIEDRIGE FPS ERKANNT', 'FEWER EFFECTS': 'WENIGER EFFEKTE', 'ALL EFFECTS': 'ALLE EFFEKTE',
    'AUTO': 'AUTO', 'LOW FX': 'WENIG FX', 'FULL': 'VOLL', 'SUBTITLES': 'UNTERTITEL', 'FOR VOICES': 'FÜR STIMMEN', '↺ PLAY IT AGAIN': '↺ NOCHMAL SPIELEN',
    'SCREEN': 'BILDSCHIRM', '▭ LANDSCAPE': '▭ QUER', '▯ PORTRAIT': '▯ HOCH', 'LANDSCAPE': 'QUERFORMAT', 'PORTRAIT': 'HOCHFORMAT', 'DONE': 'FERTIG', 'LANGUAGE': 'SPRACHE',
    "WHAT'S NEW": 'WAS IST NEU', 'CHANGELOG': 'NEUIGKEITEN', 'CLOSE': 'SCHLIESSEN',
    'ASKING FOR MOTION SENSOR ACCESS…': 'FRAGE NACH ZUGRIFF AUF DEN BEWEGUNGSSENSOR…', 'GYRO NOT AVAILABLE — USING TOUCH': 'GYRO NICHT VERFÜGBAR — TOUCH WIRD GENUTZT',
    'GYRO ON — HOLD YOUR DEVICE NEUTRAL WHEN THE RACE STARTS': 'GYRO AN — HALTE DEIN GERÄT BEIM START NEUTRAL', 'DRAG ON THE TRACK TO STEER': 'ZUM LENKEN AUF DER STRECKE ZIEHEN',
    'VIBRATION ON': 'VIBRATION AN', 'VIBRATION OFF': 'VIBRATION AUS', 'THIS DEVICE CANNOT VIBRATE FROM THE WEB': 'DIESES GERÄT KANN IM BROWSER NICHT VIBRIEREN',
    'THE TUTORIAL RUNS IN YOUR NEXT GRAND PRIX': 'DAS TUTORIAL LÄUFT IN DEINEM NÄCHSTEN GRAND PRIX', 'LOW FPS · PERFORMANCE MODE ON': 'NIEDRIGE FPS · LEISTUNGSMODUS AN',
    // Pause, results, soundtrack, rotate
    'TAKE A BREATH, PILOT': 'DURCHATMEN, PILOT', 'RACE PAUSED': 'RENNEN PAUSIERT', 'The future can wait a moment.': 'Die Zukunft kann einen Moment warten.',
    'BACK TO OVERDRIVE': 'ZURÜCK IN DEN OVERDRIVE', 'RETURN TO GARAGE': 'ZURÜCK IN DIE GARAGE', 'NEON GRAND PRIX / RACE COMPLETE': 'NEON GRAND PRIX / RENNEN BEENDET',
    'PODIUM FINISH.': 'PODIUMSPLATZ.', 'PODIUM FINISH': 'PODIUMSPLATZ', 'LIMITS REDEFINED.': 'GRENZEN NEU DEFINIERT.', 'PURE OVERDRIVE.': 'PURER OVERDRIVE.', 'SHIELDS DOWN.': 'SCHILDE WEG.',
    'RACE TIME': 'RENNZEIT', 'BEST LAP': 'BESTE RUNDE', 'RACE AGAIN': 'NOCHMAL FAHREN', '⤴ SHARE RESULT': '⤴ ERGEBNIS TEILEN', 'NEW BEST TIME!': 'NEUE BESTZEIT!', 'TIME TRIAL DONE.': 'ZEITFAHREN BEENDET.',
    'GALAXY SAVED.': 'GALAXIE GERETTET.', 'ABDUCTED.': 'ENTFÜHRT.', 'GALAXY SAVED': 'GALAXIE GERETTET', 'GALAXY SAVED · INVASION REPELLED': 'GALAXIE GERETTET · INVASION ABGEWEHRT',
    'INTERGALACTIC CHAMPION / INVASION REPELLED': 'INTERGALAKTISCHER CHAMPION / INVASION ABGEWEHRT', 'GAME OVER / THE INVASION WON': 'GAME OVER / DIE INVASION HAT GESIEGT',
    'ENDLESS BOSS RUSH / GAME OVER': 'ENDLOSER BOSS-ANSTURM / GAME OVER', 'TARGET ACQUIRED.': 'ZIEL ERFASST.',
    'SOUNDTRACK / PRESS PLAY': 'SOUNDTRACK / PLAY DRÜCKEN', 'NOW PLAYING / LOCAL SOUNDTRACK': 'LÄUFT GERADE / LOKALER SOUNDTRACK', 'SOUNDTRACK / FILE UNAVAILABLE': 'SOUNDTRACK / DATEI FEHLT',
    'SOUNDTRACK / MUTED': 'SOUNDTRACK / STUMM', 'SOUNDTRACK / TAP TO PLAY': 'SOUNDTRACK / TIPPEN ZUM ABSPIELEN',
    'SYSTEM READY · SINGULARITY STABLE · GO RACE!': 'SYSTEM BEREIT · SINGULARITÄT STABIL · AB INS RENNEN!',
    'ROTATE TO LANDSCAPE': 'INS QUERFORMAT DREHEN', 'ROTATE TO PORTRAIT': 'INS HOCHFORMAT DREHEN', 'Your screen setting is': 'Deine Bildschirm-Einstellung ist', '. Turn your device to play.': '. Dreh dein Gerät zum Spielen.',
    'SWITCH TO': 'WECHSELN ZU', 'INSTEAD': '', 'CONGRATULATIONS!': 'GLÜCKWUNSCH!',
    // Race messages
    'BACK IN THE FIGHT!': 'ZURÜCK IM KAMPF!', 'BACK IN THE RACE!': 'ZURÜCK IM RENNEN!', 'BARRIER CONTACT': 'BANDENKONTAKT', 'BOMB DODGED!': 'BOMBE AUSGEWICHEN!', 'JUMP!': 'SPRUNG!',
    'BOOST DEPLETED': 'BOOST LEER', 'BOOST RAM': 'BOOST-RAMME', 'RIVAL DESTROYED': 'RIVALE ZERSTÖRT', 'HULL CONTACT': 'RUMPFKONTAKT', 'HYPERDRIVE OFFLINE': 'HYPERANTRIEB AUS',
    'HYPERDRIVE!': 'HYPERANTRIEB!', 'LASER CELLS RECHARGING': 'LASERZELLEN LADEN', 'LEGENDARY!  SHIELD + LASER RESTORED': 'LEGENDÄR!  SCHILD + LASER WIEDERHERGESTELLT',
    'LIGHT SPEED': 'LICHTGESCHWINDIGKEIT', 'INVINCIBLE': 'UNVERWUNDBAR', 'MEGA LASER': 'MEGA-LASER', '∞ BOOST': '∞ BOOST', 'MEGA BLAST!': 'MEGA-EXPLOSION!',
    'MOTHERSHIP DESTROYED!': 'MUTTERSCHIFF ZERSTÖRT!', 'NEW UFO INBOUND!': 'NEUES UFO IM ANFLUG!', 'RECHARGE': 'AUFLADEN', 'BOOST + SHIELD + LASER': 'BOOST + SCHILD + LASER',
    'RIVAL LASER LOCK!  BREAK LINE OF SIGHT': 'RIVALE HAT DICH IM VISIER!  RAUS AUS DER SCHUSSLINIE', 'WARNING': 'WARNUNG', 'RIVAL LASER LOCK': 'RIVALE ZIELT',
    'SHIELDS DOWN': 'SCHILDE WEG', 'TOTAL CHAIN REACTION': 'TOTALE KETTENREAKTION', 'SHIP DESTROYED!': 'SCHIFF ZERSTÖRT!', 'SMASHED THROUGH!': 'DURCHGEBROCHEN!',
    'TARGET MISSED': 'DANEBEN', 'LASERS LOW': 'LASER FAST LEER', 'THE MOTHERSHIP HAS ARRIVED': 'DAS MUTTERSCHIFF IST DA', 'SHOOT IT DOWN!': 'SCHIESS ES AB!',
    'THE SKY CLEARS': 'DER HIMMEL KLART AUF', 'TRAMPOLINE!  JUMP + BOOST!': 'TRAMPOLIN!  SPRUNG + BOOST!', 'UFO BOMB RUN!  DODGE OR JUMP!': 'UFO-BOMBENANGRIFF!  AUSWEICHEN ODER SPRINGEN!',
    'UFO BOMB RUN': 'UFO-BOMBENANGRIFF', 'DODGE!': 'AUSWEICHEN!', 'UFO HIT': 'UFO GETROFFEN', 'IT IS GOING DOWN!': 'ES STÜRZT AB!', 'WARNING: MOTHERSHIP!': 'WARNUNG: MUTTERSCHIFF!',
    'WEBBED!  SLOWED DOWN': 'EINGESPONNEN!  VERLANGSAMT', '🎮 GAMEPAD CONNECTED': '🎮 GAMEPAD VERBUNDEN', 'AIRBORNE': 'IN DER LUFT', 'TRAMPOLINE BOOST': 'TRAMPOLIN-BOOST',
    'BUBBLE POPPED!': 'BLASE GEPLATZT!', 'CATASTROPHIC FAILURE / SHIELDS OFFLINE': 'TOTALAUSFALL / SCHILDE OFFLINE', 'CAT PIXEL-POOF!  LASER +1': 'KATZEN-PIXEL-POFF!  LASER +1', '⚠ ONE MORE CAT = BLACK HOLE': '⚠ NOCH EINE KATZE = SCHWARZES LOCH', '⚠ BLACK HOLE ⚠': '⚠ SCHWARZES LOCH ⚠', 'POOF!': 'POFF!',
    'MAZE CLEARED!': 'LABYRINTH GESCHAFFT!', 'TUNING IN THE FIRST SONG…': 'DER ERSTE SONG WIRD EINGESTELLT …', 'SYSTEM READY': 'SYSTEM BEREIT', '▶ PRESS START': '▶ START DRÜCKEN', '🎚 MUSIC & FX': '🎚 MUSIK & FX', '🐱 CHILL WITH DJ MOFI': '🐱 CHILLEN MIT DJ MOFI', 'MORBID FINGERS · SOUND DESK': 'MORBID FINGERS · MISCHPULT', 'MUSIC & FX': 'MUSIK & FX',
    '🎸 MUSIC': '🎸 MUSIK', '✨ EFFECTS': '✨ EFFEKTE', '💥 EXPLOSIONS': '💥 EXPLOSIONEN', '🔥 ENGINES & JETS': '🔥 MOTOREN & DÜSEN', '🤖 ANNOUNCER': '🤖 ANSAGER',
    'LEAVE THE CLUB ✕': 'CLUB VERLASSEN ✕', 'SKIP ▸▸': 'ÜBERSPRINGEN ▸▸', 'Oh hey, you here too?': 'Na, auch hier?', 'Toodle-oo!': 'Tschüsselchen!', 'Brrr! Cold!': 'Brrr! Kalt!', 'Hihi! That tickles!': 'Hihi! Das kitzelt!', 'Turbo wax activated.': 'Turbo-Wachs aktiviert.',
    'Happy birthday!': 'Alles Gute zum Geburtstag!', 'Make a wish!': 'Wünsch dir was!', 'Trick candles?!': 'Scherzkerzen?!', 'Come on... come on!': 'Na los... na los!', 'Seriously?!': 'Echt jetzt?!', 'Hic! Water... hic!': 'Hicks! Wasser... hicks!', 'BOO!': 'BUH!', 'Ommm... calm... ommm...': 'Ommm... ruhig... ommm...', 'Fill her up, please!': 'Volltanken, bitte!', 'How much?!': 'Wie viel?!', 'Park between the cones, please.': 'Bitte zwischen den Hütchen einparken.', 'Failed!': 'Durchgefallen!', 'HAPPY BIRTHDAY': 'ALLES GUTE', 'HIC!': 'HICKS!', 'Hmmmmph!': 'Hmmmmpf!', '⚡ PLASMA STATION ⚡': '⚡ PLASMA-TANKSTELLE ⚡', 'DRIVING TEST': 'FAHRPRÜFUNG', 'FAILED': 'DURCHGEFALLEN', 'SPRING': 'FRÜHLING', 'Ah... ah...': 'Ha... ha...', 'Phew. Gone.': 'Puh. Weg.', 'Ah... ah... AAAH...': 'Ha... ha... HAAA...', 'ACHOO!': 'HATSCHI!', 'NO PAIN NO GAIN': 'OHNE FLEISS KEIN PREIS', 'One more!': 'Noch eine!', 'Light weight...': 'Leichtgewicht...', '🌶 CHILI PALACE 🌶': '🌶 CHILI-PALAST 🌶', 'SPICY': 'SCHARF', 'NUCLEAR': 'ATOMAR', 'Is it spicy?': 'Ist das scharf?', 'Nah, totally mild!': 'Ach was, ganz mild!', 'WATER!': 'WASSER!', 'SAY CHEESE': 'BITTE LÄCHELN', 'Say cheese!': 'Bitte lächeln!', 'One more! And another!': 'Noch eins! Und noch eins!', 'DANCE-OFF': 'TANZDUELL', 'LOOPING!  HOLD ON TIGHT': 'LOOPING!  FESTHALTEN', 'CORKSCREW!  HOLD ON TIGHT': 'KORKENZIEHER!  FESTHALTEN', 'TUBE!  DRIVE UP THE WALLS': 'RÖHRE!  FAHR DIE WÄNDE HOCH', 'CEILING BONUS  +30 BOOST': 'DECKEN-BONUS  +30 BOOST', 'WALL BONUS  +30 BOOST': 'WAND-BONUS  +30 BOOST', 'Your move!': 'Du bist dran!', 'Faster? Faster!': 'Schneller? Schneller!', 'LIBRARY': 'BIBLIOTHEK', 'Shhh! Quiet please!': 'Psst! Ruhe bitte!', 'SHHH!': 'PSSST!', 'Sorry! Sorry!': 'Tschuldigung! Tschuldigung!', 'Gutter ball!': 'Rinne!', "Fine. I'll do it myself!": 'Na gut. Dann mach ich es selbst!', 'GELATO': 'EISDIELE', 'Mmm, ice cream!': 'Mmm, Eis!', 'Brain... freeze...': 'Hirn... friert... ein...', 'SCENES': 'SZENEN', 'BEFORE EACH RACE': 'VOR JEDEM RENNEN',
    'RINSE': 'SPÜLEN', 'BRUSHES': 'BÜRSTEN', 'FOAM': 'SCHAUM', '⚠ TURBO WAX ⚠': '⚠ TURBO-WACHS ⚠',
    'RADIO / TUNING IN…': 'RADIO / SENDERSUCHE …', 'VOL': 'LAUT', 'THE SINGULARITY AWAKENS…': 'DIE SINGULARITÄT ERWACHT …', '⏳ TIME TUNNEL': '⏳ ZEITTUNNEL', '🍒 FRUIT RACE! 🍋': '🍒 FRUCHT-RENNEN! 🍋', 'BACK ON THE TRACK': 'ZURÜCK AUF DER STRECKE', 'ALL RIVALS ARE FRUIT': 'ALLE GEGNER SIND FRÜCHTE', '🍬 SUPER CANDY! EAT THE CATS!': '🍬 SUPER-BONBON! FRISS DIE KATZEN!', 'CAT CRUNCHED!': 'KATZE VERSPEIST!', 'CAT CRUNCHED': 'KATZE VERSPEIST', '🍬 SUPER CANDY: EAT THE CATS FOR A WHILE': '🍬 SUPER-BONBON: FRISS EINE WEILE DIE KATZEN', 'CAUGHT!': 'ERWISCHT!', 'BLACK HOLE MAZE': 'LABYRINTH IM SCHWARZEN LOCH', 'EAT ALL THE FRUIT!': 'FRISS ALLE FRÜCHTE!',
    'D-PAD TO STEER · FIRE = LASER': 'STEUERKREUZ ZUM LENKEN · FEUER = LASER', 'ARROW KEYS / WASD · SPACE = LASER': 'PFEILTASTEN / WASD · LEERTASTE = LASER', 'FIRE': 'FEUER', 'CAT BLASTED!': 'KATZE GESPRENGT!', 'CAT BLASTED': 'KATZE GESPRENGT',
    'CAUGHT BY TERMINATOR CATS.': 'VON TERMINATOR-KATZEN ERWISCHT.', 'Eat every fruit to escape the black hole.': 'Friss jede Frucht, um dem Schwarzen Loch zu entkommen.',
    'EVENT HORIZON': 'EREIGNISHORIZONT', 'Escape the maze inside the black hole.': 'Entkomme dem Labyrinth im Schwarzen Loch.',
    'CAT PIXEL-POOF!  LASER FULL': 'KATZEN-PIXEL-POFF!  LASER VOLL', 'DRONE COLLISION': 'DROHNEN-KOLLISION', 'ENEMY LASER HIT': 'FEINDLICHER LASERTREFFER',
    'FINAL LAP — MAKE IT COUNT': 'LETZTE RUNDE — JETZT ZÄHLT ES', 'FINISH TOP 3 TO UNLOCK THE NEXT CIRCUIT  ·  WIN TO FACE THE INVASION!': 'TOP 3 SCHALTET DIE NÄCHSTE STRECKE FREI  ·  SIEG FÜHRT ZUR INVASION!',
    'HULL LOST / THE WHOLE PACK WENT NOVA': 'RUMPF VERLOREN / DAS GANZE FELD GING HOCH', 'LASER GATE HIT': 'LASERTOR GETROFFEN', 'MINE STRIKE': 'MINENTREFFER',
    'MOTHERSHIP LASER': 'MUTTERSCHIFF-LASER', 'LIGHTNING STRIKE': 'BLITZEINSCHLAG', 'METEOR STRIKE!': 'METEORTREFFER!', 'UFO BOMB HIT!': 'UFO-BOMBENTREFFER!',
    'RIVAL DESTROYED  /  +1 PLACE': 'RIVALE ZERSTÖRT  /  +1 PLATZ', 'BOSS DOWN': 'BOSS BESIEGT', 'RIVAL DOWN': 'RIVALE ERLEDIGT', 'UFO DOWN': 'UFO ERLEDIGT',
    'MOTHERSHIP DOWN': 'MUTTERSCHIFF ERLEDIGT', 'NEMESIS DOWN': 'ERZFEIND ERLEDIGT', 'DAILY STREAK BONUS': 'TAGESSERIEN-BONUS',
    'WATCH THE IMPACT MARKERS!': 'ACHTE AUF DIE EINSCHLAGMARKER!', 'VISIBILITY DROPPING': 'SICHT SINKT', 'THE TRACK PULLS YOU SIDEWAYS': 'DIE STRECKE ZIEHT DICH ZUR SEITE',
    '☄ METEOR SHOWER': '☄ METEORSCHAUER', '🌪 SANDSTORM': '🌪 SANDSTURM', '〰 GRAVITY WAVES': '〰 SCHWERKRAFTWELLEN', '⇅ GRAVITY FLIP': '⇅ SCHWERKRAFT-UMKEHR', 'UPSIDE DOWN!  STEERING STAYS ON SCREEN': 'KOPFÜBER!  LENKEN WIE AUF DEM BILDSCHIRM',
    'GAP IN THE LOOPING  /  FULL THROTTLE!': 'LÜCKE IM LOOPING  /  VOLLGAS!', 'GAP CLEARED!  +15 BOOST': 'LÜCKE GESCHAFFT!  +15 BOOST', 'TUBE WORM!  KEEP MOVING ROUND THE PIPE': 'RÖHRENWURM!  BLEIB IN BEWEGUNG', 'WORM DODGED!': 'WURM AUSGEWICHEN!',
    'PHOTO FINISH!': 'FOTOFINISH!', 'PHOTO FINISH': 'FOTOFINISH',
    'MAGNET': 'MAGNET', 'SHIELD BUBBLE': 'SCHUTZBLASE', 'TIME WARP': 'ZEITLUPE', 'MULTI-LASER': 'MULTI-LASER',
    'PULLS IN PADS, CATS, GATES AND POWER-UPS': 'ZIEHT PADS, KATZEN, TORE UND POWER-UPS AN', 'ABSORBS THE NEXT 3 HITS': 'FÄNGT DIE NÄCHSTEN 3 TREFFER AB',
    'EVERYONE ELSE MOVES IN SLOW MOTION': 'ALLE ANDEREN FAHREN IN ZEITLUPE', 'EVERY SHOT HITS UP TO 3 TARGETS': 'JEDER SCHUSS TRIFFT BIS ZU 3 ZIELE',
    'HOMING MISSILE': 'ZIELSUCH-RAKETE', 'MINE LAYER': 'MINENLEGER', 'EMP BLAST': 'EMP-STOSS', 'LOCKS ON TO THE NEXT RIVAL AHEAD': 'ERFASST DEN NÄCHSTEN RIVALEN VOR DIR',
    'THREE MINES DROPPED BEHIND YOU': 'DREI MINEN HINTER DIR ABGEWORFEN', 'RIVALS AHEAD LOSE BOOST AND LASERS': 'RIVALEN VOR DIR VERLIEREN BOOST UND LASER',
    'MISSILE HIT': 'RAKETENTREFFER', 'RIVAL HIT YOUR MINE!': 'RIVALE AUF DEINE MINE GEFAHREN!', 'SLIPSTREAM': 'WINDSCHATTEN', 'BOOST CHARGING': 'BOOST LÄDT',
    '🏆 CUP': '🏆 CUP', 'CHAMPIONSHIP': 'MEISTERSCHAFT', 'CUP STANDINGS': 'CUP-WERTUNG', 'FINAL STANDINGS': 'ENDSTAND', 'NEW CHAMPIONSHIP': 'NEUE MEISTERSCHAFT', 'CHAMPION!': 'CHAMPION!',
    '🏆 CHAMPION!': '🏆 CHAMPION!', 'YOU': 'DU', 'Win a championship.': 'Gewinne eine Meisterschaft.',
    '⤳ SHORTCUT!': '⤳ ABKÜRZUNG!', '⤳ SHORTCUT': '⤳ ABKÜRZUNG', 'TUNNEL WALL!': 'TUNNELWAND!',
    'MUTATORS': 'MUTATOREN', '⇋ MIRROR': '⇋ SPIEGEL', '☾ NIGHT': '☾ NACHT', '⇡ LOW GRAVITY': '⇡ WENIG SCHWERKRAFT', '⟲ REVERSE': '⟲ RÜCKWÄRTS', 'OPTIONAL TWISTS · EACH ONE +15% CREDITS': 'OPTIONALE KNIFFE · JEDER +15 % CREDITS',
    'TELEPORT DASH / PRESS C': 'TELEPORT-SPRUNG / TASTE C', 'TWIN LASER / TWO TARGETS PER SHOT': 'DOPPELLASER / ZWEI ZIELE PRO SCHUSS', 'BLINK!': 'BLINK!',
    'STORY': 'STORY', '📖 STORY': '📖 STORY', '📖 NEW CHAPTER — READ IT': '📖 NEUES KAPITEL — JETZT LESEN', '‹ PREVIOUS': '‹ ZURÜCK', 'NEXT ›': 'WEITER ›',
    "THE SIGNAL": "DAS SIGNAL",
    "2097. Night City never sleeps — and tonight the sky is humming.": "2097. Night City schläft nie — und heute Nacht summt der Himmel.",
    "A signal hijacks every screen: “EARTHLINGS. ENTERTAIN US.”": "Ein Signal kapert jeden Bildschirm: „ERDLINGE. UNTERHALTET UNS.“",
    "The Grand Prix goes on. If they want a show, we give them speed.": "Der Grand Prix geht weiter. Wenn sie eine Show wollen, kriegen sie Tempo.",
    "FIRST CONTACT": "ERSTKONTAKT",
    "The saucers follow the race to the solar fields. They drop gifts: bombs.": "Die Untertassen folgen dem Rennen in die Sonnenfelder. Sie werfen Geschenke ab: Bomben.",
    "Someone keeps beaming cats onto the track. Nobody knows why.": "Jemand beamt ständig Katzen auf die Strecke. Niemand weiß, warum.",
    "VEX: “Aliens or not — first place is mine.”": "VEX: „Aliens hin oder her — Platz eins gehört mir.“",
    "THE MOTHERSHIP": "DAS MUTTERSCHIFF",
    "Over the ion seas a shadow swallows the stars. The mothership is here.": "Über den Ionenmeeren verschluckt ein Schatten die Sterne. Das Mutterschiff ist da.",
    "Mission control: “Down ten saucers and it shows itself. Then shoot it!”": "Missionskontrolle: „Hol zehn Untertassen runter, dann zeigt es sich. Und dann schieß!“",
    "Your laser cells hum. The crowd goes wild.": "Deine Laserzellen summen. Die Menge tobt.",
    "SYSTEM GLITCH": "SYSTEMFEHLER",
    "The aliens hack the city grid. Drones and laser gates rise from the road.": "Die Aliens hacken das Stadtnetz. Drohnen und Lasertore wachsen aus der Fahrbahn.",
    "NULL-9 laughs: “I helped them. Faster tracks, better ratings.”": "NULL-9 lacht: „Ich habe ihnen geholfen. Schnellere Strecken, bessere Quoten.“",
    "Your mechanic whispers a trick: star gates. Light speed, ten seconds.": "Deine Mechanikerin flüstert dir einen Trick zu: Sternentore. Lichtgeschwindigkeit, zehn Sekunden.",
    "COLD FRONT": "KALTFRONT",
    "They freeze the canyon. Grip is gone, the margins are zero.": "Sie lassen den Canyon gefrieren. Kein Grip, null Spielraum.",
    "The signal again: “YOUR SPECIES IS… AMUSING. CONTINUE.”": "Wieder das Signal: „EURE SPEZIES IST … AMÜSANT. MACHT WEITER.“",
    "KRONOS: “Amusing? Let's see how they like losing.”": "KRONOS: „Amüsant? Mal sehen, wie ihnen Verlieren gefällt.“",
    "GRAVITY WARS": "SCHWERKRAFTKRIEGE",
    "Beyond the moon, gravity bends. The track pulls you sideways.": "Hinter dem Mond verbiegt sich die Schwerkraft. Die Strecke zieht dich zur Seite.",
    "Something huge watches from the void. A cyclops? A commander?": "Etwas Riesiges beobachtet dich aus der Leere. Ein Zyklop? Ein Kommandant?",
    "Only a winner gets close enough to find out.": "Nur wer gewinnt, kommt nah genug heran, um es herauszufinden.",
    "NO BRAKES": "KEINE BREMSEN",
    "Plasma storms. Laser gates. The aliens raise the stakes.": "Plasmastürme. Lasertore. Die Aliens erhöhen den Einsatz.",
    "BLAZE: “Whoever wins here gets the invitation. It's mine.”": "BLAZE: „Wer hier gewinnt, bekommt die Einladung. Die gehört mir.“",
    "The invitation: a seat at the final fight above the galaxy.": "Die Einladung: ein Platz beim letzten Kampf über der Galaxie.",
    "THE LAST LINE": "DIE LETZTE LINIE",
    "The singularity. The final, impossible line.": "Die Singularität. Die letzte, unmögliche Linie.",
    "Win, and the invasion comes for you. Bosses wait in the dark.": "Gewinne, und die Invasion kommt zu dir. In der Dunkelheit warten Bosse.",
    "And if you beat them too… the whole galaxy will dance.": "Und wenn du auch sie besiegst … tanzt die ganze Galaxie.",
    '🎃 HALLOWEEN EVENT': '🎃 HALLOWEEN-EVENT', '🎄 WINTER EVENT': '🎄 WINTER-EVENT', 'PUMPKIN UFOS · GHOST FOG · FREE PAINT: PUMPKIN PATCH': 'KÜRBIS-UFOS · GEISTERNEBEL · GRATIS-LACK: KÜRBISFELD',
    'SNOWFALL · SLIPPERY TRACKS · FREE PAINT: FROSTBITE': 'SCHNEEFALL · RUTSCHIGE STRECKEN · GRATIS-LACK: FROSTBISS', 'PUMPKIN PATCH': 'KÜRBISFELD', 'FROSTBITE': 'FROSTBISS',
    '❄ SNOWFALL': '❄ SCHNEEFALL', 'SLIPPERY TRACK — STEER GENTLY': 'RUTSCHIGE STRECKE — SANFT LENKEN', '👻 GHOST FOG': '👻 GEISTERNEBEL', 'SOMETHING IS WATCHING…': 'ETWAS BEOBACHTET DICH …',
    '📷 PHOTO MODE': '📷 FOTOMODUS', '📸 SAVE / SHARE': '📸 SPEICHERN / TEILEN', '✕ EXIT': '✕ BEENDEN', 'SHIP: HIDDEN': 'SCHIFF: AUS', 'SHIP: SHOWN': 'SCHIFF: AN',
    '🎬 SHARE CLIP': '🎬 CLIP TEILEN',
    'INCOMING MISSILE': 'RAKETE IM ANFLUG', 'DODGE OR JUMP!': 'AUSWEICHEN ODER SPRINGEN!', 'MISSILE DODGED!': 'RAKETE AUSGEWICHEN!', 'MISSILE ON YOUR TAIL': 'RAKETE IM NACKEN', 'RIVAL SHIELD POPPED': 'RIVALEN-SCHILD GEPLATZT',
    '♾ SURVIVAL': '♾ ÜBERLEBEN', 'SURVIVAL': 'ÜBERLEBEN', 'NEW RECORD!': 'NEUER REKORD!', 'GAME OVER.': 'GAME OVER.', 'FASTER RIVALS  ·  MORE UFOS': 'SCHNELLERE RIVALEN  ·  MEHR UFOS',
    'MISSIONS': 'MISSIONEN', '🎯 MISSION COMPLETE': '🎯 MISSION ERFÜLLT', 'WIN A CHAMPIONSHIP': 'GEWINNE EINE MEISTERSCHAFT',
    'PILOT LEVEL': 'PILOTENLEVEL', 'CREDIT BONUS': 'CREDIT-BONUS', 'ROOKIE': 'ROOKIE', 'STREET RACER': 'STRASSENRENNER', 'PRO PILOT': 'PROFI-PILOT', 'ACE': 'ASS', 'STAR PILOT': 'STAR-PILOT', 'HYPERDRIVER': 'HYPERFAHRER', 'GALAXY HERO': 'GALAXIE-HELD', 'SINGULARITY LEGEND': 'SINGULARITÄTS-LEGENDE',
    'HUD SIZE': 'HUD-GRÖSSE', 'RACE INSTRUMENTS': 'RENN-ANZEIGEN', 'SMALL': 'KLEIN', 'LARGE': 'GROSS',
    'SWARM SCATTERED!': 'SCHWARM ZERSTREUT!', 'ARCHITECT DEMOLISHED!': 'ARCHITEKT ABGERISSEN!', 'THROUGH THE GAP!': 'DURCH DIE LÜCKE!', 'DRONE STRIKE!': 'DROHNEN-TREFFER!', 'LASER WALL!': 'LASERWAND!',
    'CURRENTS / JELLYFISH / NO SKY': 'STRÖMUNGEN / QUALLEN / KEIN HIMMEL', 'JELLYFISH STING': 'QUALLENSTICH', 'CURRENT ≫': 'STRÖMUNG ≫', '≪ CURRENT': '≪ STRÖMUNG', 'THE DEEP': 'DIE TIEFE',
    'Below the singularity, the track dives into an ocean nobody has charted.': 'Unter der Singularität taucht die Strecke in einen Ozean, den noch niemand kartiert hat.',
    'Glowing jellyfish drift across the line. One touch and your hull sparks.': 'Leuchtende Quallen treiben über die Linie. Eine Berührung, und dein Rumpf sprüht Funken.',
    'The currents pull you sideways. Ride them — and the deep is yours.': 'Die Strömungen ziehen dich zur Seite. Reite sie — und die Tiefe gehört dir.',
    '🐞 ERROR LOG': '🐞 FEHLERPROTOKOLL', 'NO ERRORS RECORDED': 'KEINE FEHLER AUFGEZEICHNET', '⧉ COPY REPORT': '⧉ BERICHT KOPIEREN', '✕ CLEAR': '✕ LEEREN', 'REPORT COPIED — PASTE IT INTO A MESSAGE': 'BERICHT KOPIERT — IN EINE NACHRICHT EINFÜGEN',
    // Tutorial
    'TILT YOUR DEVICE TO STEER': 'KIPPE DEIN GERÄT ZUM LENKEN', 'DRAG LEFT / RIGHT ON THE TRACK TO STEER': 'ZIEH AUF DER STRECKE NACH LINKS / RECHTS ZUM LENKEN',
    'STEER WITH  A / D  OR  ◀ ▶': 'LENKEN MIT  A / D  ODER  ◀ ▶', 'SLIDE UP (OR TAP ϟ) TO BOOST': 'NACH OBEN WISCHEN (ODER ϟ TIPPEN) FÜR BOOST', 'HOLD  SPACE  TO BOOST': 'HALTE  LEERTASTE  FÜR BOOST',
    'TAP THE TRACK (OR ◎) TO FIRE YOUR LASER': 'TIPP AUF DIE STRECKE (ODER ◎) FÜR DEN LASER', 'PRESS  X  TO FIRE YOUR LASER': 'DRÜCKE  X  FÜR DEN LASER',
    'CYAN PADS RECHARGE BOOST, SHIELD AND LASER': 'CYAN-PADS LADEN BOOST, SCHILD UND LASER', 'GRAB POWER-UP BOXES  ·  FLY THROUGH ✦ STAR GATES FOR HYPERDRIVE': 'SCHNAPP DIR POWER-UP-BOXEN  ·  FLIEG DURCH ✦ STERNENTORE FÜR DEN HYPERANTRIEB',
    // Finale
    '⚠ INVASION INCOMING ⚠': '⚠ INVASION IM ANMARSCH ⚠', '◀ ▶ MOVE  ·  FIRE: BLAST A HOLE IN THE WALL, THEN HIT THE OVERLORD': '◀ ▶ BEWEGEN  ·  FEUER: SPRENG EIN LOCH IN DIE WAND, DANN TRIFF DEN OBERHERRN',
    '⚠ WORMHOLE — MOVE!': '⚠ WURMLOCH — WEG DA!', 'FINAL BOSS!': 'ENDBOSS!', 'OVERLORD SPLATTERED!': 'OBERHERR ZERMATSCHT!', 'ENDLESS BOSS RUSH — WAVE 1!': 'ENDLOSER BOSS-ANSTURM — WELLE 1!',
    'HULL SHIELD ': 'RUMPFSCHILD ', 'SLIMED!': 'EINGESCHLEIMT!', 'ACID BURN!': 'SÄUREVERÄTZUNG!', 'MISSILE HIT!': 'RAKETENTREFFER!', 'CRYSTAL SHARD!': 'KRISTALLSPLITTER!', 'ZAPPED!': 'GEGRILLT!',
    'CHOMP!': 'HAPPS!', 'DEATH RAY!': 'TODESSTRAHL!', 'NEXT ONE INCOMING': 'DER NÄCHSTE KOMMT', 'SHARK SPLATTERED!': 'HAI ZERMATSCHT!', 'SPIDER SHATTERED!': 'SPINNE ZERSPLITTERT!',
    'MAGGOT SQUASHED!': 'MADE ZERQUETSCHT!', 'ROBOT SCRAPPED!': 'ROBOTER VERSCHROTTET!', 'CYCLOPS POPPED!': 'ZYKLOP GEPLATZT!',
  };
  const DE_RULES = [
    [/^OUTRUN THE BLACK HOLE · THE TRACK GETS WILDER · RECORD ([\d.]+) KM$/, 'ENTKOMM DEM SCHWARZEN LOCH · DIE STRECKE WIRD IMMER WILDER · REKORD $1 KM'],
    [/^THE TRACK TWISTS  \/  CURVES ×([\d.]+)$/, 'DIE STRECKE VERDREHT SICH  /  KURVEN ×$1'],
    [/^🕳 WARP (\d+)$/, '🕳 WARP $1'],
    [/^BLACK HOLE ESCAPE \/ (.+)$/, (m, t) => `FLUCHT VORM SCHWARZEN LOCH / ${t}`],
    [/^WARP (\d+)  ·  (\d+) RIVALS SWALLOWED$/, 'WARP $1  ·  $2 RIVALEN VERSCHLUCKT'],
    [/^([\d.]+) KM ESCAPED$/, '$1 KM ENTKOMMEN'],
    [/^✦ ([\d.]+) KM — NEW RECORD$/, '✦ $1 KM — NEUER REKORD'],
    [/^([\d.]+) KM  ·  RECORD ([\d.]+) KM$/, '$1 KM  ·  REKORD $2 KM'],
    [/^📝 CONTRACT LOST: (.+?)  ·  (.+)$/, (m, n, r) => `📝 VERTRAG VERLOREN: ${n}  ·  ${tr(r)}`],
    [/^📝 CONTRACT FULFILLED: (.+?)  ·  \+(\d+) CR  ·  🎨 (.+)$/, (m, n, c, p) => `📝 VERTRAG ERFÜLLT: ${n}  ·  +${c} CR  ·  🎨 ${tr(p)}`],
    [/^📝 (.+?) (\d)\/3  ·  RACE (\d)\/3$/, '📝 $1 $2/3  ·  RENNEN $3/3'],
    [/^📝 (.+?)  ·  RACE (\d)\/3$/, '📝 $1  ·  RENNEN $2/3'],
    [/^\+(\d+) CR \/ RACE  ·  \+(\d+) CR  ·  🎨 (.+?)(  ·  ✓)?$/, (m, a, b, p, d) => `+${a} CR / RENNEN  ·  +${b} CR  ·  🎨 ${tr(p)}${d || ''}`],
    [/^PIXEL WALL!  SHIELD -(\d+)$/, 'PIXELMAUER!  SCHILD -$1'],
    [/^PIXEL WALL!  INVINCIBLE$/, 'PIXELMAUER!  UNVERWUNDBAR'],
    [/^(🥇|🥈|🥉) (GOLD|SILVER|BRONZE)$/, (m, e, n) => `${e} ${{ GOLD: 'GOLD', SILVER: 'SILBER', BRONZE: 'BRONZE' }[n]}`],
    [/^⇋ (NEW )?MIRROR MEDAL: (🥇|🥈|🥉) (GOLD|SILVER|BRONZE)$/, (m, nw, e, n) => `⇋ ${nw ? 'NEUE ' : ''}SPIEGELMEDAILLE: ${e} ${{ GOLD: 'GOLD', SILVER: 'SILBER', BRONZE: 'BRONZE' }[n]}`],
    [/^🌳 TALENTS · (\d+) PTS$/, '🌳 TALENTE · $1 PKT'],
    [/^(\d+) TALENT POINTS$/, '$1 TALENTPUNKTE'],
    [/^FINISH AHEAD OF (\S+)$/, 'VOR $1 INS ZIEL'],
    [/^🎲 BET: (.+)$/, (m, t) => `🎲 WETTE: ${tr(t)}`],
    [/^🎲 ON THE BOOKS: (.+?)  ·  (\d+) CR$/, (m, t, n) => `🎲 GEBUCHT: ${tr(t)}  ·  ${n} CR`],
    [/^PLACE BET  ·  (\d+) CR → (\d+) CR$/, 'WETTE PLATZIEREN  ·  $1 CR → $2 CR'],
    [/^🎲 BET WON: (.+?)  ·  \+(\d+) CR$/, (m, t, n) => `🎲 WETTE GEWONNEN: ${tr(t)}  ·  +${n} CR`],
    [/^🎲 BET LOST: (.+?)  ·  -(\d+) CR$/, (m, t, n) => `🎲 WETTE VERLOREN: ${tr(t)}  ·  -${n} CR`],
    [/^🎯 BOUNTIES (\d+)$/, '🎯 KOPFGELDER $1'],
    [/^🎯 BOUNTIES 🔒 LEVEL (\d+)$/, '🎯 KOPFGELDER 🔒 LEVEL $1'],
    [/^⏱ (?:(\d+)H )?(\d+)M LEFT$/, (m, h, mm) => `⏱ NOCH ${h ? h + ' STD ' : ''}${mm} MIN`],
    [/^TAKE DOWN (\S+) ON (.+)$/, '$1 AUF $2 AUSSCHALTEN'],
    [/^WIN ON (.+)$/, 'GEWINNE AUF $1'],
    [/^TAKE DOWN (\d+) RIVALS IN ONE RACE$/, 'SCHALTE IN EINEM RENNEN $1 RIVALEN AUS'],
    [/^SCORE (\d+) STYLE POINTS IN ONE RACE$/, 'HOL IN EINEM RENNEN $1 STILPUNKTE'],
    [/^DOWN (\d+) UFOS IN ONE RACE$/, 'SCHIESS IN EINEM RENNEN $1 UFOS AB'],
    [/^CRUSH (\d+) RIVALS UNDER SCENERY$/, 'BEGRAB $1 RIVALEN UNTER DER KULISSE'],
    [/^BOOST ON THE BEAT (\d+) TIMES IN ONE RACE$/, 'BOOSTE IN EINEM RENNEN $1-MAL IM TAKT'],
    [/^🎯 BOUNTY CLAIMED: (.+?)  ·  \+(\d+) CR$/, (m, t, n) => `🎯 KOPFGELD KASSIERT: ${tr(t)}  ·  +${n} CR`],
    [/^ON BEAT ×(\d)$/, 'IM TAKT ×$1'],
    [/^(\d+) RIVALS CRUSHED!$/, '$1 RIVALEN ZERQUETSCHT!'],
    [/^🔒 LEVEL (\d+)$/, '🔒 LEVEL $1'],
    [/^([+-]\d+% (?:TOP SPEED|HANDLING|DRIFT BOOST|BOOST DRAIN|DAMAGE|MAGNET REACH|AIM CONE)|[+-]\d+ LASER CELLS|2× LASER DAMAGE)(  ·  .+)?$/, (m) => m.split('  ·  ').map(x => x.replace(/^([+-]\d+)% (.+)$/, (q, n, l) => `${n} % ${{ 'TOP SPEED': 'SPITZENTEMPO', HANDLING: 'HANDLING', 'DRIFT BOOST': 'DRIFT-BOOST', 'BOOST DRAIN': 'BOOST-VERBRAUCH', DAMAGE: 'SCHADEN', 'MAGNET REACH': 'MAGNETREICHWEITE', 'AIM CONE': 'ZIELKEGEL' }[l]}`).replace(/^([+-]\d+) LASER CELLS$/, '$1 LASERZELLEN').replace('2× LASER DAMAGE', '2× LASERSCHADEN')).join('  ·  ')],
    [/^🤝 WINGMAN NOVA  ·  LV (\d+)  ·  (ON|OFF)$/, (m, a, b) => `🤝 WINGMAN NOVA  ·  LV ${a}  ·  ${b === 'ON' ? 'AN' : 'AUS'}`], [/^🤝 (➤|🛡|⚔) (DRAFT|GUARD|ATTACK)$/, (m, a, b) => `🤝 ${a} ${{ DRAFT: 'WINDSCHATTEN', GUARD: 'DECKUNG', ATTACK: 'ANGRIFF' }[b]}`],
    [/^🤝 NOVA  ·  \+(\d+) XP  ·  LV (\d+)( ▲)?  ·  (\d+) TAKEDOWNS  ·  (\d+) SAVES$/, '🤝 NOVA  ·  +$1 XP  ·  LV $2$3  ·  $4 ABSCHÜSSE  ·  $5 RETTUNGEN'], [/^NOVA LEVEL (\d+)!$/, 'NOVA LEVEL $1!'], [/^🤝 NOVA  ·  WINGMAN LV (\d+)$/, '🤝 NOVA  ·  WINGMAN LV $1'],
    [/^🎓 PILOT LICENSES  ·  (\d+)\/(\d+)(.*)$/, '🎓 PILOTENLIZENZEN  ·  $1/$2$3'], [/^NEXT TEST: (\w+)$/, 'NÄCHSTE PRÜFUNG: $1'], [/^🎓 (\w) LICENSE EARNED!$/, '🎓 $1-LIZENZ ERWORBEN!'],
    [/^(🎓 \w\d(?: · |  ·  ))([A-Z ]+?)( ×\d| \d+\/\d+)(.*)$/, (m, a, g, n, rest) => `${a}${({ DRIFT: 'DRIFT', 'BIG AIR': 'GROSSER SPRUNG', 'UFO DOWN': 'UFO ABGESCHOSSEN', SLIPSTREAM: 'WINDSCHATTEN', 'CLOSE PASS': 'KNAPP VORBEI', TAKEDOWN: 'AUSGESCHALTET', RING: 'RING', 'LOOP GAP': 'LOOPING-LÜCKE', 'WALL RIDE': 'WANDFAHRT', SHORTCUT: 'ABKÜRZUNG', COMBO: 'COMBO', 'NEMESIS DOWN': 'ERZRIVALE AUSGESCHALTET' })[g] || g}${n}${rest.replace('🥇 ≤ ', '🥇 ≤ ').replace(/ S$/, ' S')}`],
    [/^PILOT LICENSE \/ (\w\d) · ([A-Z ]+?) ×(\d)$/, (m, id, g, n) => `PILOTENLIZENZ / ${id} · ${({ DRIFT: 'DRIFT', 'BIG AIR': 'GROSSER SPRUNG', 'UFO DOWN': 'UFO ABGESCHOSSEN', SLIPSTREAM: 'WINDSCHATTEN', 'CLOSE PASS': 'KNAPP VORBEI', TAKEDOWN: 'AUSGESCHALTET', RING: 'RING', 'LOOP GAP': 'LOOPING-LÜCKE', 'WALL RIDE': 'WANDFAHRT', SHORTCUT: 'ABKÜRZUNG', COMBO: 'COMBO', 'NEMESIS DOWN': 'ERZRIVALE AUSGESCHALTET' })[g] || g} ×${n}`],
    [/^(\w) LICENSE (.+)$/, (m, id, rest) => `${id}-LIZENZ ${tr(rest)}`], [/^PASS THE (\w) LICENSE FIRST$/, 'ERST DIE $1-LIZENZ BESTEHEN'],
    [/^✦ NEW BEST: (GOLD|SILVER|BRONZE)$/, (m, a) => `✦ NEUE BESTLEISTUNG: ${{ GOLD: 'GOLD', SILVER: 'SILBER', BRONZE: 'BRONZE' }[a]}`], [/^BEST: (GOLD|SILVER|BRONZE)$/, (m, a) => `BESTLEISTUNG: ${{ GOLD: 'GOLD', SILVER: 'SILBER', BRONZE: 'BRONZE' }[a]}`],
    [/^([A-Z ]+?) ×(\d) WITHIN (\d+) S$/, (m, g, n, t) => `${({ DRIFT: 'DRIFT', 'BIG AIR': 'GROSSER SPRUNG', 'UFO DOWN': 'UFO ABGESCHOSSEN', SLIPSTREAM: 'WINDSCHATTEN', 'CLOSE PASS': 'KNAPP VORBEI', TAKEDOWN: 'AUSGESCHALTET', RING: 'RING', 'LOOP GAP': 'LOOPING-LÜCKE', 'WALL RIDE': 'WANDFAHRT', SHORTCUT: 'ABKÜRZUNG', COMBO: 'COMBO', 'NEMESIS DOWN': 'ERZRIVALE AUSGESCHALTET' })[g] || g} ×${n} IN ${t} S`], [/^\+(\d+) CR  (\w) LICENSE$/, '+$1 CR  $2-LIZENZ'],
    [/^(\w\d)  ·  ([A-Z ]+?) ×(\d)$/, (m, id, g, n) => `${id}  ·  ${({ DRIFT: 'DRIFT', 'BIG AIR': 'GROSSER SPRUNG', 'UFO DOWN': 'UFO ABGESCHOSSEN', SLIPSTREAM: 'WINDSCHATTEN', 'CLOSE PASS': 'KNAPP VORBEI', TAKEDOWN: 'AUSGESCHALTET', RING: 'RING', 'LOOP GAP': 'LOOPING-LÜCKE', 'WALL RIDE': 'WANDFAHRT', SHORTCUT: 'ABKÜRZUNG', COMBO: 'COMBO', 'NEMESIS DOWN': 'ERZRIVALE AUSGESCHALTET' })[g] || g} ×${n}`],
    [/^🌌 GALAXY TOUR  ·  SECTOR (\d)\/(\d)$/, '🌌 GALAXIE-TOUR  ·  SEKTOR $1/$2'], [/^SECTOR (\d)\/(\d)  ·  HULL (\d+)%  ·  LIVES (\d+)  ·  BANK (\d+) CR$/, 'SEKTOR $1/$2  ·  RUMPF $3 %  ·  LEBEN $4  ·  KASSE $5 CR'],
    [/^🌌 SECTOR (\d)\/(\d) · (RACE|ELITE RACE|FLAGSHIP) · (.+)$/, (m, a, b, c, d) => `🌌 SEKTOR ${a}/${b} · ${{ RACE: 'RENNEN', 'ELITE RACE': 'ELITE-RENNEN', FLAGSHIP: 'FLAGGSCHIFF' }[c]} · ${d}`],
    [/^🌌 SECTOR (\d) CLEARED  ·  \+(\d+) CR TO THE TOUR BANK(.*)$/, (m, a, b, c) => `🌌 SEKTOR ${a} GESCHAFFT  ·  +${b} CR IN DIE TOUR-KASSE${c ? '  ·  ' + tr(c.replace(/^  ·  /, '')) : ''}`],
    [/^SECTOR (\d) CLEARED\. PICK A ROUTE INTO SECTOR (\d)\.$/, 'SEKTOR $1 GESCHAFFT. WÄHLE EINE ROUTE IN SEKTOR $2.'], [/^🌌 P(\d+)  ·  TOP (\d) NEEDED  ·  -1 LIFE, TRY AGAIN$/, '🌌 P$1  ·  TOP $2 NÖTIG  ·  -1 LEBEN, NOCH EINMAL'],
    [/^(🌌 )?TOUR WON  ·  (\d+) CR PAID OUT$/, '$1TOUR GEWONNEN  ·  $2 CR AUSGEZAHLT'], [/^(🌌 )?TOUR OVER IN SECTOR (\d)  ·  (\d+) CR PAID OUT$/, '$1TOUR VORBEI IN SEKTOR $2  ·  $3 CR AUSGEZAHLT'],
    [/^BLACK MARKET  ·  (\d+) CR FROM THE BANK PER PERK$/, 'SCHWARZMARKT  ·  $1 CR AUS DER KASSE PRO PERK'], [/^BOUGHT (.+)$/, (m, a) => `GEKAUFT: ${tr(a)}`],
    [/^(🛡|⚡|🛰|♥) (ARMOR PLATING|OVERDRIVE CORE|SALVAGE DRONE|SPARE HULL)  ·  (.+)$/, (m, a, b, c) => `${a} ${tr(b)}  ·  ${{ '-20% damage': '-20 % Schaden', '+4% top speed': '+4 % Spitzentempo', '+25% race pay': '+25 % Rennprämie', '+1 life': '+1 Leben' }[c] || c}`],
    [/^\+(\d+) CR  (GALAXY TOUR|TOUR PAYOUT)$/, (m, a, b) => `+${a} CR  ${b === 'GALAXY TOUR' ? 'GALAXIE-TOUR' : 'TOUR-AUSZAHLUNG'}`],
    [/^COMBO ×(\d)  ·  \+(\d+) STYLE$/, 'COMBO ×$1  ·  +$2 STIL'], [/^STYLE ([SABC])  ·  (\d+) PTS  ·  BEST COMBO ×(\d)$/, 'STILNOTE $1  ·  $2 PKT  ·  BESTE COMBO ×$3'], [/^\+(\d+) CR  STYLE ([SABC])$/, '+$1 CR  STILNOTE $2'],
    [/^👑 GRAND FINALE  ·  (\d+)\/(\d+) WINS$/, '👑 GROSSES FINALE  ·  $1/$2 SIEGE'], [/^👑 GRAND FINALE  ·  🏆$/, '👑 GROSSES FINALE  ·  🏆'], [/^👑 GRAND FINALE · (.+)$/, '👑 GROSSES FINALE · $1'],
    [/^(\d+) LAPS · THE BACK OF THE FIELD IS OUT AFTER EVERY LAP · WINS (\d+)$/, '$1 RUNDEN · NACH JEDER RUNDE FLIEGT DAS HINTERE FELD RAUS · SIEGE $2'], [/^BEAT THE CLOCK · EVERY GATE ADDS TIME · RECORD (\d+) CHECKPOINTS$/, 'GEGEN DIE UHR · JEDES TOR BRINGT ZEIT · REKORD $1 CHECKPOINTS'],
    [/^⛔ (\d+) KNOCKED OUT$/, '⛔ $1 AUSGESCHIEDEN'], [/^(\d+) PILOTS LEFT  ·  NEXT CUT: TOP (\d+)$/, 'NOCH $1 PILOTEN  ·  NÄCHSTER SCHNITT: TOP $2'], [/^FINAL (\d+)  ·  WIN IT!$/, 'DIE LETZTEN $1  ·  HOL DIR DEN SIEG!'],
    [/^⛔ KNOCK-OUT ZONE  ·  P(\d+)  ·  TOP (\d+) GO THROUGH$/, '⛔ AUSSCHEIDUNGSZONE  ·  PLATZ $1  ·  TOP $2 KOMMEN WEITER'], [/^KNOCK-OUT \/ (.+)$/, 'AUSSCHEIDUNG / $1'], [/^SURVIVED (\d+) LAPS?$/, '$1 RUNDEN ÜBERSTANDEN'],
    [/^OUT AFTER LAP (\d+)  ·  ONLY THE TOP (\d+) WENT THROUGH$/, 'RAUS NACH RUNDE $1  ·  NUR DIE TOP $2 KAMEN WEITER'], [/^\+([\d.]+) S$/, '+$1 S'], [/^CHECKPOINT (\d+)$/, 'CHECKPOINT $1'], [/^CHECKPOINT  \+([\d.]+) S$/, 'CHECKPOINT  +$1 S'],
    [/^(\d+) CHECKPOINTS$/, '$1 CHECKPOINTS'], [/^CHECKPOINT RUSH \/ (.+)$/, 'CHECKPOINT-JAGD / $1'], [/^✦ (\d+) CHECKPOINTS — NEW RECORD$/, '✦ $1 CHECKPOINTS — NEUER REKORD'], [/^(\d+) CHECKPOINTS  ·  RECORD (\d+)$/, '$1 CHECKPOINTS  ·  REKORD $2'],
    [/^(\d+)\/(\d+) CHIPS FOUND$/, '$1/$2 CHIPS GEFUNDEN'], [/^WON ×(\d+)$/, 'GEWONNEN ×$1'], [/^💾 DATA CHIP (\d)\/3  ·  (.+)$/, (m, n, t) => `💾 DATENCHIP ${n}/3  ·  ${tr(t)}`],
    [/^🎨 NEW PAINT: (.+)$/, (m, p) => `🎨 NEUE LACKIERUNG: ${tr(p)}`], [/^💾 (\d+) DATA CHIPS$/, '💾 $1 DATENCHIPS'], [/^⚔ FEUD: BEAT (.+)$/, '⚔ FEHDE: SCHLAG $1'], [/^⚔ FEUD  ·  (.+)$/, '⚔ FEHDE  ·  $1'],
    [/^⚔ (.+) STILL HAS THE UPPER HAND$/, '⚔ $1 BEHÄLT DIE OBERHAND'], [/^🏆 FEUD WITH (.+) SETTLED  ·  \+(\d+) CR$/, '🏆 FEHDE MIT $1 BEIGELEGT  ·  +$2 CR'], [/^⚔ (.+) WANTS A REMATCH$/, '⚔ $1 WILL EINE REVANCHE'],
    [/^(\d+) LAPS · (\d+) PILOTS · NO LIMITS$/, '$1 RUNDEN · $2 PILOTEN · OHNE LIMIT'],
    [/^(\d+) PILOTS · (\d+) LAPS · WIN TO FACE THE INVASION$/, '$1 PILOTEN · $2 RUNDEN · GEWINNE UND STELL DICH DER INVASION'],
    [/^CIRCUITS UNLOCKED: (.+)$/, 'STRECKEN FREI: $1'], [/^REWARD (\d+) CR$/, 'BELOHNUNG $1 CR'], [/^🔥 STREAK (\d+)$/, '🔥 SERIE $1'],
    [/^DESTROY (\d+) RIVALS ON (.+)$/, 'ZERSTÖRE $1 RIVALEN AUF $2'], [/^SHOOT DOWN (\d+) UFOs ON (.+)$/, 'SCHIESS $1 UFOS AB AUF $2'], [/^POP (\d+) CATS ON (.+)$/, 'POFFE $1 KATZEN AUF $2'], [/^🐱 POOF ×(\d+)$/, '🐱 POFF ×$1'], [/^CAUGHT! (\d+) ♥ LEFT$/, 'ERWISCHT! NOCH $1 ♥'], [/^FRUIT (\d+)\/(\d+)$/, 'FRÜCHTE $1/$2'], [/^BLACK HOLE MAZE \/ (.+)$/, 'LABYRINTH IM SCHWARZEN LOCH / $1'],
    [/^FINISH (.+) WITHOUT LOSING A LIFE$/, 'BEENDE $1 OHNE LEBENSVERLUST'], [/^TOP 3 ON (.+) WITHOUT BOOSTING$/, 'TOP 3 AUF $1 OHNE BOOST'], [/^PODIUM ON (.+) ON HARD$/, 'PODIUM AUF $1 AUF SCHWER'], [/^WIN (.+)$/, 'GEWINNE $1'],
    [/^✓ DONE — (.+)$/, (m, a) => `✓ GESCHAFFT — ${tr(a)}`], [/^📅 DAILY CHALLENGE COMPLETE!  🔥 (\d+)-DAY STREAK$/, '📅 TAGES-CHALLENGE GESCHAFFT!  🔥 $1-TAGE-SERIE'],
    [/^🛠 UPGRADES · (\d+) CR$/, '🛠 UPGRADES · $1 CR'], [/^🏆 TROPHIES (.+)$/, '🏆 TROPHÄEN $1'], [/^NOW: (.+)$/, (m, a) => `JETZT: ${tr(a)}`], [/^NEXT: (.+)$/, (m, a) => `NÄCHSTE: ${tr(a)}`],
    [/^MAXED OUT — (.+)$/, (m, a) => `VOLL AUSGEBAUT — ${tr(a)}`], [/^takes (\d+)% less damage$/, 'nimmt $1 % weniger Schaden'], [/^(\d+) cells, recharge (\d+)% faster$/, '$1 Zellen, lädt $2 % schneller'],
    [/^(\d+)% less drain, \+(\d+)% top speed$/, '$1 % weniger Verbrauch, +$2 % Spitze'], [/^UPGRADE · (\d+) CR$/, 'UPGRADE · $1 CR'], [/^BUY · (\d+) CR$/, 'KAUFEN · $1 CR'],
    [/^(\d+) WAVES?\.?$/, (m, a) => `${a} ${a === '1' ? 'WELLE' : 'WELLEN'}${m.endsWith('.') ? '.' : ''}`], [/^(\d+) DAYS$/, '$1 TAGE'], [/^(\d+)H (\d+)M$/, '$1 STD $2 MIN'],
    [/^BEST (.+)$/, 'BESTZEIT $1'], [/^LAP (\d+) \/ (\d+) — KEEP PUSHING$/, 'RUNDE $1 / $2 — WEITER SO'], [/^P(\d+) FINISH$/, 'PLATZ $1'], [/^TIME TRIAL \/ (.+)$/, 'ZEITFAHREN / $1'],
    [/^\+(\d+) CR EARNED  ·  (\d+) CR TOTAL$/, '+$1 CR VERDIENT  ·  $2 CR GESAMT'], [/^DIFFICULTY: (\w+) · (.*?)(\d+)% CREDITS$/, (m, d, l, c) => `SCHWIERIGKEIT: ${tr(d)} · ${l.replace('+1 LIFE', '+1 LEBEN').replace('-1 LIFE', '-1 LEBEN')}${c} % CREDITS`],
    [/^SHIP DESTROYED  \/  (\d+) LI(?:VES|FE) LEFT$/, 'SCHIFF ZERSTÖRT  /  NOCH $1 LEBEN'], [/^SHIP DESTROYED!  (\d+) LI(?:VES|FE) LEFT$/, 'SCHIFF ZERSTÖRT!  NOCH $1 LEBEN'],
    [/^MOTHERSHIP HIT  \/  (\d+)%$/, 'MUTTERSCHIFF GETROFFEN  /  $1 %'], [/^RIVAL HIT  \/  HULL (.+)$/, 'RIVALE GETROFFEN  /  RUMPF $1'], [/^MISSILE HIT  \/  HULL (.+)$/, 'RAKETENTREFFER  /  RUMPF $1'], [/^(.+) HIT  \/  HULL (\d+\/\d+)$/, '$1 GETROFFEN  /  RUMPF $2'],
    [/^EMP  \/  (\d+) RIVALS STALLED$/, 'EMP  /  $1 RIVALEN LAHMGELEGT'], [/^MISSILE GOT (.+)!$/, 'RAKETE ERWISCHT $1!'],
    [/^4 RACES · F1 POINTS · (.+)$/, '4 RENNEN · F1-PUNKTE · $1'], [/^CHAMPIONSHIP · RACE (\d+)\/(\d+)$/, 'MEISTERSCHAFT · RENNEN $1/$2'], [/^NEXT: (.+)$/, 'NÄCHSTES: $1'],
    [/^CUP P(\d+)\.$/, 'CUP PLATZ $1.'], [/^(\d+)\. (.+)$/, (m, n, name) => `${n}. ${tr(name)}`], [/^(\d+) PTS$/, '$1 PKT'],
    [/^TUNNEL WARP  \/  \+([\d.]+) KM AHEAD$/, 'TUNNEL-SPRUNG  /  +$1 KM VORAUS'], [/^TUNNEL WALL!  SHIELD -(\d+)$/, 'TUNNELWAND!  SCHILD -$1'], [/^RING (\d+)\/(\d+)  \+8 BOOST$/, 'RING $1/$2  +8 BOOST'], [/^TOUCHDOWN  \/  (\d+)\/(\d+) RINGS$/, 'LANDUNG  /  $1/$2 RINGE'], [/^CUSTOM · (.+)$/, (m, a) => `EIGENE · ${tr(a)}`], [/^THE BRIDGE COLLAPSED!  (.+)$/, (m, a) => `DIE BRÜCKE IST EINGESTÜRZT!  ${tr(a)}`], [/^LIGHTNING STRIKE!  (.+)$/, (m, a) => `BLITZEINSCHLAG!  ${tr(a)}`], [/^☠ (.+)  ·  (.+)$/, (m, a, b) => `☠ ${a}  ·  ${tr(b)}`], [/^📅 WEEKLY TRACK · WEEK (\d+)(.*)$/, '📅 WOCHENSTRECKE · KW $1$2'], [/^WEEKLY · WEEK (\d+) · (.+)$/, (m, w, t) => `WOCHE · KW ${w} · ${tr(t)}`], [/^BLACK ICE!  (.+)$/, (m, r) => `BLITZEIS!  ${tr(r)}`], [/^(SAND PIT|LAVA POOL|COMET IMPACT)!  (.+)$/, (m, k, r) => `${{ 'SAND PIT': 'SANDGRUBE', 'LAVA POOL': 'LAVAPFÜTZE', 'COMET IMPACT': 'KOMETENEINSCHLAG' }[k]}!  ${tr(r)}`],
    [/^⚠ (SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM)$/, (m, n) => `⚠ ${tr(n)}`], [/^(SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) HIT  (▮*)$/, (m, n, b) => `${tr(n)} GETROFFEN  ${b}`],
    [/^(SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) DEFEATED!$/, (m, n) => `${tr(n)} BESIEGT!`], [/^(SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) DOWN$/, (m, n) => `${tr(n)} ERLEDIGT`],
    [/^THE (SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) RETREATS$/, (m, n) => `${tr(n)} ZIEHT SICH ZURÜCK`],
    [/^PIT STOP  ·  REPAIRING (\d+)%$/, 'BOXENSTOPP  ·  REPARATUR $1%'], [/^PIT STOP DONE  \+(\d+)% SHIELD$/, 'BOXENSTOPP FERTIG  +$1% SCHILD'], [/^ASTEROID!  (.+)$/, (m, a) => `ASTEROID!  ${tr(a)}`], [/^CRATER!  (.+)$/, (m, a) => `KRATER!  ${tr(a)}`], [/^MECH ARM HIT  (▮*)$/, 'MECH-ARM GETROFFEN  $1'], [/^NEXT TRACK: (.+)$/, (m, a) => `NÄCHSTE STRECKE: ${tr(a)}`], [/^WORM BITE!  (.+)$/, (m, a) => `WURMBISS!  ${tr(a)}`], [/^WON BY ([\d.]+) S$/, 'GEWONNEN MIT $1 S VORSPRUNG'], [/^BEHIND BY ([\d.]+) S$/, '$1 S ZURÜCK'], [/^TOO SLOW  \/  FELL THROUGH THE GAP  \/  (.+)$/, (m, a) => `ZU LANGSAM  /  DURCH DIE LÜCKE GEFALLEN  /  ${tr(a)}`],
    [/^\+(\d+)% CREDITS$/, '+$1 % CREDITS'],
    [/^🔒 UNLOCK WITH THE TROPHY (.+)$/, '🔒 FREISCHALTEN MIT DER TROPHÄE $1'], [/^BLINK RECHARGING  \/  ([\d.]+) S$/, 'BLINK LÄDT  /  $1 S'],
    [/^CHAPTER (\d+) \/ (\d+)  ·  (.+)$/, 'KAPITEL $1 / $2  ·  $3'], [/^🔒 (\d+) MORE CHAPTERS — UNLOCK CIRCUITS TO READ ON$/, '🔒 NOCH $1 KAPITEL — SCHALTE STRECKEN FREI, UM WEITERZULESEN'],
    [/^FILTER: (\w+)$/, (m, f) => `FILTER: ${({ NONE: 'KEINER' })[f] || f}`],
    [/^DRIFT ([\d.]+) S  \/  \+(\d+) BOOST$/, 'DRIFT $1 S  /  +$2 BOOST'], [/^DRIFT  ([\d.]+) S$/, 'DRIFT  $1 S'],
    [/^ENDLESS TRACK, FASTER EVERY 30 S · RECORD ([\d.]+) KM$/, 'ENDLOSE STRECKE, ALLE 30 S SCHNELLER · REKORD $1 KM'], [/^LEVEL (\d+)$/, 'LEVEL $1'], [/^SURVIVAL \/ (.+)$/, 'ÜBERLEBEN / $1'],
    [/^✦ ([\d.]+) KM · LEVEL (\d+) — NEW RECORD$/, '✦ $1 KM · LEVEL $2 — NEUER REKORD'], [/^([\d.]+) KM · LEVEL (\d+)  ·  RECORD ([\d.]+) KM$/, '$1 KM · LEVEL $2  ·  REKORD $3 KM'],
    [/^🎯 WEEKLY MISSIONS (\d)\/3 ›$/, '🎯 WOCHEN-MISSIONEN $1/3 ›'], [/^WEEK (\d+)  ·  RESETS IN (\d+) DAYS?$/, (m, w, d) => `WOCHE ${w}  ·  NEU IN ${d} ${d === '1' ? 'TAG' : 'TAGEN'}`],
    [/^(✓ )?DESTROY (\d+) RIVALS WITH MISSILES$/, '$1ZERSTÖRE $2 RIVALEN MIT RAKETEN'], [/^(✓ )?DRIFT FOR (\d+) SECONDS IN TOTAL$/, '$1DRIFTE INSGESAMT $2 SEKUNDEN'], [/^(✓ )?TAKE (\d+) SHORTCUTS$/, '$1NIMM $2 ABKÜRZUNGEN'],
    [/^(✓ )?SHOOT DOWN (\d+) UFOs$/, '$1SCHIESS $2 UFOS AB'], [/^(✓ )?FINISH ON THE PODIUM (\d+) TIMES$/, '$1FAHR $2-MAL AUFS PODIUM'], [/^(✓ )?CATCH (\d+) SLIPSTREAMS$/, '$1NUTZE $2-MAL DEN WINDSCHATTEN'],
    [/^(✓ )?TAKE DOWN (\d+) NEMESES$/, '$1ERLEDIGE $2 ERZFEINDE'], [/^(✓ )?RACE (\d+) KM$/, '$1FAHRE $2 KM'], [/^(✓ )?REACH LEVEL (\d+) IN SURVIVAL$/, '$1ERREICHE LEVEL $2 IM ÜBERLEBEN'], [/^✓ WIN A CHAMPIONSHIP$/, '✓ GEWINNE EINE MEISTERSCHAFT'],
    [/^(\d+) \/ (\d+)  ·  (\d+) CR$/, '$1 / $2  ·  $3 CR'], [/^ALL THREE: \+(\d+) CR BONUS$/, 'ALLE DREI: +$1 CR BONUS'],
    [/^★ LV (\d+)$/, '★ LV $1'], [/^★ LEVEL (\d+)$/, '★ LEVEL $1'], [/^★ (.+)$/, (m, r) => `★ ${tr(r)}`], [/^NEW RANK  \/  \+(\d+) CR$/, 'NEUER RANG  /  +$1 CR'],
    [/^\+(\d+) XP  ·  LEVEL (\d+) (.+)  ·  (\d+) %$/, (m, x, l, r, p) => `+${x} XP  ·  LEVEL ${l} ${tr(r)}  ·  ${p} %`], [/^(\d+) · (.+)$/, (m, l, r) => `${l} · ${tr(r)}`], [/^\+(\d+) %$/, '+$1 %'],
    [/^(\d+) ERRORS? RECORDED$/, (m, n) => `${n} ${n === '1' ? 'FEHLER' : 'FEHLER'} AUFGEZEICHNET`],
    [/^NEMESIS (.+) DESTROYED!$/, 'ERZFEIND $1 ZERSTÖRT!'], [/^(.+) IS OUT!$/, '$1 IST RAUS!'], [/^(.+) HIT YOU$/, '$1 HAT DICH ERWISCHT'], [/^BUBBLE ABSORBED IT  \/  (\d+) LEFT$/, 'DIE BLASE HAT ES ABGEFANGEN  /  NOCH $1'],
    [/^([^/·]+)  SHIELD -(\d+)$/, (m, a, n) => `${tr(a)}  SCHILD -${n}`], [/^SHIELD -(\d+)$/, 'SCHILD -$1'], [/^([A-Z-]+) HIT  \/  (\d+) TO GO$/, '$1 GETROFFEN  /  NOCH $2'],
    [/^BOSS (\d+)\/(\d+) DOWN  \/  NEXT ONE INCOMING$/, 'BOSS $1/$2 BESIEGT  /  DER NÄCHSTE KOMMT'], [/^WAVE (\d+) CLEARED  \/  NEXT ONE INCOMING$/, 'WELLE $1 GESCHAFFT  /  DIE NÄCHSTE KOMMT'],
    [/^WAVE (\d+): (.+)$/, 'WELLE $1: $2'], [/^FINAL BOSS (\d+)\/(\d+)!$/, 'ENDBOSS $1/$2!'], [/^ALIEN WALL (.+)$/, 'ALIEN-WAND $1'], [/^LIVES (.*)$/, 'LEBEN $1'],
    [/^(\d+)% CREDITS$/, '$1 % CREDITS'], [/^LOADING MUSIC (\d+)%$/, 'MUSIK LÄDT $1 %'], [/^LOADING (\d+)%$/, 'LÄDT $1 %'], [/^SOUNDTRACK \/ LOADING (\d+)%$/, 'SOUNDTRACK / LÄDT $1 %'],
    [/^ROTATE TO (\w+)$/, (m, a) => `INS ${a === 'LANDSCAPE' ? 'QUERFORMAT' : 'HOCHFORMAT'} DREHEN`], [/^SCREEN: (\w+)$/, (m, a) => `BILDSCHIRM: ${tr(a)}`],
    [/^TUTORIAL (\d+)\/(\d+)$/, 'TUTORIAL $1/$2'], [/^🔒 LOCKED — FINISH TOP 3 ON (.+) TO UNLOCK$/, '🔒 GESPERRT — KOMM AUF $1 UNTER DIE TOP 3'], [/^🔓 NEW CIRCUIT UNLOCKED: (.+)!$/, '🔓 NEUE STRECKE FREI: $1!'],
    [/^✦ NEW ENDLESS RECORD! \(previous best: (\d+)\)$/, '✦ NEUER ENDLOS-REKORD! (bisher: $1)'], [/^BOSS AFTER BOSS UNTIL YOU FALL · RECORD (\d+) WAVES$/, 'BOSS UM BOSS, BIS DU FÄLLST · REKORD $1 WELLEN'],
    [/^(\d+) BOSS(?:ES)? SPLATTERED · (\d+) UFOs$/, '$1 BOSS(E) ZERMATSCHT · $2 UFOS'], [/^(\d+) UFOs SHOT DOWN · (\d+) TROPHIES$/, '$1 UFOS ABGESCHOSSEN · $2 TROPHÄEN'],
    [/^TIME (.+)   BEST LAP (.+)$/, 'ZEIT $1   BESTE RUNDE $2'], [/^(.+)  \/  HYPER VELOCITY$/, '$1  /  HYPERTEMPO'], [/^(\d[\d.,]*) KM$/, '$1 KM'],
    [/^☠ MOTHERSHIP  (\d+)%$/, '☠ MUTTERSCHIFF  $1 %'], [/^(.+) — UPGRADE$/, '$1 — UPGRADE'],
  ];
  const trCache = new Map();
  function trCore(core) {
    if (Object.prototype.hasOwnProperty.call(DE, core)) return DE[core];
    for (const [re, rep] of DE_RULES) if (re.test(core)) return core.replace(re, rep);
    return null;
  }
  function tr(text) {
    if (settings.lang !== 'de' || typeof text !== 'string' || !/[A-Za-z]{2}/.test(text)) return text;
    const hit = trCache.get(text); if (hit !== undefined) return hit;
    const lead = text.match(/^\s*/)[0], core = text.trim(), trail = core ? text.slice(lead.length + core.length) : '';
    let out = trCore(core);
    // Composite messages: translate each piece between " / " and " · " separators.
    if (out === null) out = /\s[\/·]\s/.test(core) ? core.split(/(\s+[\/·]\s+)/).map(p => /[\/·]/.test(p) && !p.trim().replace(/[\/·]/, '') ? p : (trCore(p.trim()) ?? p)).join('') : core;
    out = lead + out + trail; if (trCache.size > 1500) trCache.clear(); trCache.set(text, out); return out;
  }
  // DOM: remember each text node's English source so switching back and forth works, and re-translate whenever code writes text.
  const i18nNodes = new WeakMap();
  function trNode(n) {
    const rec = i18nNodes.get(n), cur = n.nodeValue, en = rec && cur === rec.out ? rec.en : cur, out = tr(en);
    i18nNodes.set(n, { en, out }); if (cur !== out) n.nodeValue = out;
  }
  function trTree(root) {
    if (!root || typeof document.createTreeWalker !== 'function') return;
    if (root.nodeType === 3) { trNode(root); return; }
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(root.nodeName) || root.closest?.('[data-no-i18n]')) return;
    const walker = document.createTreeWalker(root, 4); let n;
    while ((n = walker.nextNode())) if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) && !n.parentNode.closest?.('[data-no-i18n]')) trNode(n);
  }
  function applyLanguage() {
    trCache.clear();
    try { document.documentElement.lang = settings.lang === 'de' ? 'de' : 'en'; } catch { /* ignore */ }
    trTree(document.body);
  }
  if (typeof MutationObserver === 'function' && document.body) {
    new MutationObserver(list => { for (const m of list) { if (m.type === 'characterData') trNode(m.target); else m.addedNodes.forEach(trTree); } })
      .observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  // Canvas text (callouts, finale, HUD on canvas) goes through the same table.
  try {
    const fill = ctx.fillText, stroke = ctx.strokeText;
    if (typeof fill === 'function') { ctx.fillText = function (t, ...a) { return fill.call(this, tr(t), ...a); }; ctx.strokeText = function (t, ...a) { return stroke.call(this, tr(t), ...a); }; }
  } catch { /* fixed context */ }
  settingHooks.lang = () => { applyLanguage(); voiceLanguageChanged(); };
  window.morbidI18n = { tr, apply: applyLanguage };
  // ==== Circuits, machines, track building and resizing.
  const tracks = [
    { name: 'NEON HORIZON', type: 'THE ELECTRIC METROPOLIS', feed: 'NIGHT CITY // 2097', sector: 'SECTOR 07 / NIGHTFALL', class: 'HYPER', difficulty: 3, sky: ['#090c32', '#442085', '#ed398f'], fog: '#743190', road: '#151033', edge: '#ff45ca', second: '#40f6ff', sun: '#ffb334', curve: 1, hill: 1, width: 1, grip: 1, bends: [[3, .75], [7, .32]], padEvery: 240, padStart: 155, padLength: 16, recharge: 90, hazards: 0, rivalPace: 1 },
    { name: 'SOLAR RIOT', segs: 1500, type: 'BURN THROUGH THE AFTERGLOW', feed: 'SOLAR FIELDS // 2097', sector: 'SECTOR 12 / SOLAR STORM', class: 'INFERNO', difficulty: 4, sky: ['#23092d', '#9c1b61', '#ff8542'], fog: '#ba3b6a', road: '#291039', edge: '#ffb52e', second: '#eaff4d', sun: '#ffef82', curve: 1.3, hill: 1.3, width: .97, grip: .98, bends: [[2, .55], [5, .34], [9, .16]], padEvery: 260, padStart: 167, padLength: 14, recharge: 82, hazards: 2, hazardTypes: ['mine'], rivalPace: 1.02 },
    { name: 'ION DREAM', segs: 1500, type: 'DIVE INTO THE ULTRAVIOLET', feed: 'ION EXPANSE // 2097', sector: 'SECTOR 03 / ION SQUALL', class: 'PHANTOM', difficulty: 5, sky: ['#070c30', '#153c80', '#30acae'], fog: '#295c88', road: '#101c38', edge: '#ac64ff', second: '#65ffca', sun: '#a29aff', curve: 1.65, hill: 1.6, width: .94, grip: .95, bends: [[3, .56], [6, .3], [11, .15]], padEvery: 280, padStart: 174, padLength: 13, recharge: 75, hazards: 4, hazardTypes: ['mine', 'drone'], rivalPace: 1.04 },
    { name: 'GLITCH SPIRE', segs: 1800, type: 'THREAD THE FRACTURED SKYLINE', feed: 'SPIRE DISTRICT // 2097', sector: 'SECTOR 19 / GLITCH SPIRE', class: 'GLITCH', difficulty: 6, sky: ['#16042b', '#5220a6', '#f44ab7'], fog: '#61309b', road: '#1b1234', edge: '#f43cff', second: '#e6ff54', sun: '#ff65bc', curve: 1.9, hill: 1.75, width: .9, grip: .91, bends: [[2, .5], [6, .3], [11, .18]], padEvery: 300, padStart: 184, padLength: 12, recharge: 68, hazards: 6, hazardTypes: ['mine', 'drone'], rivalPace: 1.06 },
    { name: 'CRYO CANYON', segs: 1800, type: 'LOW GRIP / ZERO MARGIN', feed: 'CRYO DEEP // 2097', sector: 'SECTOR 22 / FROSTBITE', class: 'CRYO', difficulty: 6, sky: ['#04172b', '#126c93', '#6de4e8'], fog: '#297e99', road: '#102a40', edge: '#7cf8ff', second: '#99ffdb', sun: '#e6ffff', curve: 2.05, hill: 2.15, width: .86, grip: .67, bends: [[2, .48], [7, .31], [13, .14]], padEvery: 330, padStart: 202, padLength: 11, recharge: 61, hazards: 8, hazardTypes: ['mine', 'drone'], rivalPace: 1.08, hazardPenalty: .28 },
    { name: 'VOID CIRCUIT', segs: 2100, type: 'RIDE THE GRAVITY SHEAR', feed: 'DARK MATTER // 2097', sector: 'SECTOR 31 / EVENT HORIZON', class: 'VOID', difficulty: 7, sky: ['#07031b', '#23105b', '#5430a6'], fog: '#382365', road: '#12102b', edge: '#ab5bff', second: '#ff4fd8', sun: '#ffb752', curve: 2.3, hill: 2.35, width: .82, grip: .86, bends: [[2, .48], [5, .29], [10, .17], [15, .08]], padEvery: 360, padStart: 228, padLength: 10, recharge: 55, hazards: 10, hazardTypes: ['drone', 'mine'], rivalPace: 1.1, hazardPenalty: .31 },
    { name: 'PLASMA MAELSTROM', segs: 2100, type: 'LASER GATES / NO BRAKES', feed: 'PLASMA BELT // 2097', sector: 'SECTOR 44 / REDLINE', class: 'CHAOS', difficulty: 7, sky: ['#250521', '#76184e', '#ff4c36'], fog: '#b33562', road: '#291026', edge: '#ff364f', second: '#ffdd35', sun: '#ffdf67', curve: 2.5, hill: 2.2, width: .78, grip: .79, bends: [[3, .43], [7, .3], [12, .2], [17, .09]], padEvery: 400, padStart: 257, padLength: 9, recharge: 49, hazards: 12, hazardTypes: ['gate', 'drone'], rivalPace: 1.13, hazardPenalty: .34 },
    { name: 'SINGULARITY RUN', segs: 2400, type: 'THE FINAL IMPOSSIBLE LINE', feed: 'SINGULARITY // 2097', sector: 'SECTOR 99 / POINT OF NO RETURN', class: 'OMEGA', difficulty: 8, sky: ['#030611', '#121a42', '#43227d'], fog: '#311d69', road: '#0e1028', edge: '#f03bff', second: '#54fbff', sun: '#e1ff57', curve: 2.75, hill: 2.8, width: .74, grip: .73, bends: [[2, .47], [5, .3], [9, .19], [14, .1]], padEvery: 480, padStart: 316, padLength: 8, recharge: 43, hazards: 15, hazardTypes: ['gate', 'mine', 'drone'], rivalPace: 1.16, hazardPenalty: .38 },
    { name: 'ABYSS TUNNEL', segs: 2400, type: 'CURRENTS / JELLYFISH / NO SKY', feed: 'DEEP SEA // 2097', sector: 'SECTOR 00 / THE DEEP', class: 'ABYSS', difficulty: 8, sky: ['#010c1c', '#04304f', '#0b6f8a'], fog: '#0a4a66', road: '#061a2c', edge: '#2ef2ff', second: '#7dffb0', sun: '#bff8ff', curve: 2.2, hill: 2, width: .8, grip: .82, bends: [[2, .5], [6, .32], [11, .14]], padEvery: 420, padStart: 280, padLength: 10, recharge: 52, hazards: 13, hazardTypes: ['jelly', 'jelly', 'mine'], rivalPace: 1.12, hazardPenalty: .3, current: .55, underwater: true },
    // The long circuits after the deep: every one brings its own sky and its own trouble.
    { name: 'CHROME DUNES', boss: 'worm', segs: 2400, type: 'SANDSTORM / CROSSWIND / MIRAGES', feed: 'GLASS DESERT // 2097', sector: 'SECTOR 51 / MIRAGE', class: 'DUNE', difficulty: 8, sky: ['#1a0a1f', '#7a3426', '#ffae57'], fog: '#a35a37', road: '#2a170f', edge: '#ffc94a', second: '#ff7a3d', sun: '#fff1a8', curve: 2.1, hill: 2.6, width: .8, grip: .84, bends: [[2, .52], [5, .3], [11, .13]], padEvery: 430, padStart: 280, padLength: 10, recharge: 50, hazards: 13, hazardTypes: ['mine', 'drone'], rivalPace: 1.14, hazardPenalty: .3, current: .45, fx: 'sand' },
    { name: 'AURORA DRIFT', boss: 'kraken', segs: 2700, type: 'NORTHERN LIGHTS / BLACK ICE', feed: 'POLAR NIGHT // 2097', sector: 'SECTOR 66 / AURORA', class: 'POLAR', difficulty: 8, sky: ['#020a1a', '#0b2f4a', '#1c6f6a'], fog: '#164a5e', road: '#0b1d30', edge: '#5dffb0', second: '#b58cff', sun: '#d9fff2', curve: 2.4, hill: 2.2, width: .79, grip: .64, bends: [[2, .5], [6, .32], [13, .12]], padEvery: 440, padStart: 290, padLength: 10, recharge: 48, hazards: 13, hazardTypes: ['drone', 'mine'], rivalPace: 1.15, hazardPenalty: .32, fx: 'aurora' },
    { name: 'MAGMA FOUNDRY', boss: 'golem', segs: 2700, type: 'MOLTEN STEEL / EMBER RAIN', feed: 'IRON CORE // 2097', sector: 'SECTOR 77 / THE FORGE', class: 'FORGE', difficulty: 8, sky: ['#170405', '#5e1208', '#ff5a1f'], fog: '#8a2a12', road: '#1f0b08', edge: '#ff6a1a', second: '#ffd23f', sun: '#ffe08a', curve: 2.6, hill: 2.4, width: .76, grip: .8, bends: [[3, .45], [7, .3], [12, .18], [17, .08]], padEvery: 460, padStart: 300, padLength: 9, recharge: 46, hazards: 15, hazardTypes: ['gate', 'mine', 'gate'], rivalPace: 1.17, hazardPenalty: .36, fx: 'embers' },
    { name: 'STARLINE ORBIT', boss: 'comet', segs: 3000, type: 'THE LONGEST LAP IN THE SYSTEM', feed: 'HIGH ORBIT // 2097', sector: 'SECTOR ∞ / STARLINE', class: 'ORBIT', difficulty: 8, sky: ['#01020a', '#0a0f33', '#2a1d6b'], fog: '#231a55', road: '#0a0c24', edge: '#7ee8ff', second: '#ff7ad9', sun: '#fff6d6', curve: 2.8, hill: 2.9, width: .72, grip: .74, bends: [[2, .46], [5, .3], [9, .2], [14, .1]], padEvery: 500, padStart: 330, padLength: 8, recharge: 42, hazards: 16, hazardTypes: ['gate', 'drone', 'mine'], rivalPace: 1.2, hazardPenalty: .4, fx: 'planet' }
  ];
  const machines = [
    { color: '#44f7ff', dark: '#09627d', name: 'PHANTOM', info: 'BALANCED / PRECISION HANDLING', handling: 1, top: 1, drain: 22 },
    { color: '#ff4aa8', dark: '#851657', name: 'VIPER', info: 'AGGRESSIVE / HIGH TOP SPEED', handling: .88, top: 1.06, drain: 25 },
    { color: '#ddff46', dark: '#56751b', name: 'PULSE', info: 'AGILE / EXTENDED OVERDRIVE', handling: 1.2, top: .96, drain: 17 },
    // Special machines, unlocked with a trophy.
    { color: '#c77dff', dark: '#3d1466', name: 'BLINK', info: 'TELEPORT DASH / PRESS C', handling: 1.05, top: .98, drain: 22, ability: 'blink', trophy: 'mothership' },
    { color: '#ff9b2e', dark: '#5a2a04', name: 'TWIN', info: 'TWIN LASER / TWO TARGETS PER SHOT', handling: .95, top: 1.02, drain: 23, ability: 'twin', trophy: 'ufo25' },
  ];
  const machineLocked = i => !!machines[i].trophy && !profile.achievements[machines[i].trophy];
  const ability = () => machines[shipIndex].ability;
  function selectShip(i) {
    if (!machines[i]) return false;
    if (machineLocked(i)) {
      const a = ACHIEVEMENTS.find(x => x.id === machines[i].trophy);
      $('ship-info').textContent = `🔒 UNLOCK WITH THE TROPHY ${a ? a.name : ''}`; playToneSweep(220, 120, .2, 'square', .04); return false;
    }
    shipIndex = i; document.querySelectorAll('[data-ship]').forEach(b => b.classList.toggle('selected', Number(b.dataset.ship) === i));
    $('ship-info').textContent = machines[i].info; document.body.classList.toggle('ship-blink', ability() === 'blink'); return true;
  }
  function renderShips() {
    document.querySelectorAll('[data-ship]').forEach(b => b.classList.toggle('locked', machineLocked(Number(b.dataset.ship))));
  }
  // BLINK: a short teleport forward with a moment of invulnerability.
  let blinkReadyAt = 0;
  function blink() {
    if (ability() !== 'blink' || mode !== 'racing') return;
    if (time < blinkReadyAt) { showMessage(`BLINK RECHARGING  /  ${(blinkReadyAt - time).toFixed(1)} S`, .6); return; }
    blinkReadyAt = time + 6; distance += 1800; position = mod(distance, LENGTH); raceInvulnUntil = Math.max(raceInvulnUntil, time + .6);
    screenFlash = Math.max(screenFlash, .35); showMessage('BLINK!', .6); playToneSweep(1800, 300, .25, 'sine', .06); playNoiseBurst(.2, .05, 5000, 1200);
    for (let i = 0; i < 24; i++) particles.push({ x: W * .5 + (Math.random() - .5) * 140, y: H * .78, vx: (Math.random() - .5) * 900, vy: -Math.random() * 700, life: .5, color: i % 2 ? '#c77dff' : '#ffffff' });
  }
  function resize() {
    W = innerWidth; H = innerHeight; dpr = lowFx() ? 1 : Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  // Where the tubes sit on every circuit (fraction of the lap) and how long they are, in segments.
  const EXTRA_BLOCK = 300, EXTRA_PIECES = ['tube', 'bridge', 'twist', 'zerog', 'portal']; // the set pieces of a longer lap
  const TUBE_ZONES = [{ at: .4, len: 240, loop: false }, { at: .82, len: 130, loop: true }]; // loop: the twisted corkscrew tube
  // The looping: a vertical ring of road standing on a straight. LOOP_IN straight segments lead up to it, the ring itself
  // is LOOP_ARC segments of track (its circumference), then LOOP_OUT straight segments (the first LOOP_FLAT of them level).
  const LOOP_AT = .625, LOOP_IN = 30, LOOP_ARC = 126, LOOP_OUT = 45, LOOP_FLAT = 20, LOOP_R = LOOP_ARC * SEG / TAU;
  let loopArcIndex = 0;
  // The fork: before the corkscrew the road splits like a Y. Left leads into the corkscrew tube, right over a ramp into
  // a flight through glowing rings. fork.k runs from -FORK_LEAD (split starts) through the branch (0..len) to the merge.
  const FORK_LEAD = 40, FORK_MERGE = 40, FORK_SEP = 2, SKY_ALT = 2200, SKY_RING_LANES = [.55, -.4, .1, -.6, .5, -.1, .65, -.5];
  let forkStartIndex = 0;
  function forkSep(k, len) {
    const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    return k < 0 ? FORK_SEP * smooth((k + FORK_LEAD) / FORK_LEAD) : k < len ? FORK_SEP : FORK_SEP * (1 - smooth((k - len) / FORK_MERGE));
  }
  // ---- Track builder: a circuit made of 12 slots of 100 segments. A layout code is a theme digit (whose look, items and
  // difficulty it borrows) plus one character per slot; '-' continues a two-slot piece (looping, fork).
  const BUILDER_SLOTS = 12, SLOT_LEN = BASE_COUNT / BUILDER_SLOTS;
  const PIECES = [
    { id: '0', name: 'STRAIGHT', icon: '┃' }, { id: '1', name: 'LEFT', icon: '↰', curve: -.55 }, { id: '2', name: 'RIGHT', icon: '↱', curve: .55 },
    { id: '3', name: 'HARD LEFT', icon: '⤺', curve: -1 }, { id: '4', name: 'HARD RIGHT', icon: '⤻', curve: 1 }, { id: '5', name: 'S-BEND', icon: '∿', wave: .8 },
    { id: '6', name: 'HILLS', icon: '⛰', hills: true }, { id: '7', name: 'TUBE', icon: '◎', special: 1 }, { id: '8', name: 'CORKSCREW', icon: '🌀', special: 1 },
    { id: '9', name: 'LOOPING', icon: '➰', special: 2, once: true }, { id: 'a', name: 'FORK', icon: 'Y', special: 2 },
    { id: 'b', name: 'BRIDGE', icon: '🌉', special: 1 }, { id: 'c', name: 'ZERO-G', icon: '🪐', special: 1 }, { id: 'd', name: 'PORTALS', icon: '🔮', special: 1 }, { id: 'e', name: 'MECH', icon: '🤖', special: 1 },
  ];
  // Best laps are kept per circuit and lap length (a circuit that grew longer starts a fresh record).
  const trackBestKey = i => `chroma-best-${i}${(tracks[i].segs || BASE_COUNT) === BASE_COUNT ? '' : `-${tracks[i].segs}`}`;
  const bestKey = () => customRun && customTrack ? `chroma-best-custom-${encodeTrack(customTrack)}` : trackBestKey(trackIndex) + (mutator('mirror') || mutator('ngplus') ? '-mirror' : '');
  const pieceById = id => PIECES.find(p => p.id === id) || PIECES[0];
  let customTrack = null, customRun = false; // customTrack: { theme, slots } with slots a normalised 12-character string
  // Repairs any layout string: the start slot stays plain, two-slot pieces need room and get their '-', one looping only.
  function normaliseSlots(raw) {
    const out = [], chars = String(raw || '').slice(0, BUILDER_SLOTS).padEnd(BUILDER_SLOTS, '0').split('');
    let looping = false;
    for (let i = 0; i < BUILDER_SLOTS; i++) {
      let p = PIECES.find(x => x.id === chars[i]) ? pieceById(chars[i]) : PIECES[0];
      if (i === 0 && p.special) p = PIECES[0];
      if (p.special === 2 && (i + 1 >= BUILDER_SLOTS || (p.once && looping))) p = PIECES[0];
      if (p.once) looping = true;
      out.push(p.id);
      if (p.special === 2) { out.push('-'); i++; }
    }
    return out.join('');
  }
  const encodeTrack = c => `${c.theme.toString(36)}${c.slots}`;
  function decodeTrack(code) {
    const m = /^([0-9a-z])([0-9a-e-]{12})$/.exec(String(code || '').trim().toLowerCase());
    if (!m || parseInt(m[1], 36) >= tracks.length) return null;
    return { theme: parseInt(m[1], 36), slots: normaliseSlots(m[2]) };
  }
  // Where the tubes, the looping and the forks are: the fixed plan of the circuits, or the builder's layout.
  function trackZones() {
    if (!(customRun && customTrack)) {
      const z = { tubes: TUBE_ZONES.map(z => ({ start: Math.floor(z.at * BASE_COUNT), len: z.len, loop: z.loop })), loopStart: Math.floor(LOOP_AT * BASE_COUNT), forks: [1], collapses: [{ start: Math.floor(COLLAPSE_AT * BASE_COUNT), len: COLLAPSE_LEN }], zerog: [{ start: ZEROG_START, len: ZEROG_LEN }], teleports: [TELEPORT_SEG], mechs: [], pits: COUNT > BASE_COUNT ? [{ start: PIT_START, len: PIT_LEN }] : [] };
      // A longer circuit: the first 1200 segments are the classic plan, every extra block of 300 brings one more set piece
      // (each one starts 90 segments into its block: the first block opens with the pit lane).
      for (let b = 0; BASE_COUNT + (b + 1) * EXTRA_BLOCK <= COUNT; b++) {
        const at = BASE_COUNT + b * EXTRA_BLOCK, kind = EXTRA_PIECES[(b + trackIndex) % EXTRA_PIECES.length];
        if (kind === 'tube') z.tubes.push({ start: at + 90, len: 200, loop: false });
        if (kind === 'twist') z.tubes.push({ start: at + 100, len: 150, loop: true });
        if (kind === 'bridge') z.collapses.push({ start: at + 140, len: COLLAPSE_LEN - 10 });
        if (kind === 'zerog') z.zerog.push({ start: at + 140, len: ZEROG_LEN });
        if (kind === 'portal') z.teleports.push(at + 190);
      }
      return z;
    }
    const z = { tubes: [], loopStart: -1, forks: [], collapses: [], zerog: [], teleports: [], mechs: [], pits: [] };
    [...customTrack.slots].forEach((id, i) => {
      const at = i * SLOT_LEN;
      if (id === '7' || id === '8') z.tubes.push({ start: at, len: SLOT_LEN, loop: id === '8' });
      if (id === '9') z.loopStart = at;
      // One-slot event pieces: a run-up of 25 segments (warning) and the event in the rest of the slot.
      if (id === 'b') z.collapses.push({ start: at + 25, len: SLOT_LEN - 25 });
      if (id === 'c') z.zerog.push({ start: at + 25, len: SLOT_LEN - 33 });
      if (id === 'd') z.teleports.push(at + 50);
      if (id === 'e') z.mechs.push(at + 10);
      if (id === 'a') { z.forks.push(z.tubes.length); z.tubes.push({ start: at + FORK_LEAD, len: 2 * SLOT_LEN - FORK_LEAD - FORK_MERGE, loop: true }); }
    });
    return z;
  }
  // Curves and hills of a custom layout, smoothed so the pieces flow into each other.
  function customShape(slots, maxCurve, hill) {
    const curve = [], y = [];
    for (let i = 0; i < COUNT; i++) {
      const p = pieceById(slots[Math.floor(i / SLOT_LEN)]), k = i % SLOT_LEN / SLOT_LEN;
      curve.push(p.curve ? p.curve * maxCurve : p.wave ? Math.sin(k * TAU) * p.wave * maxCurve : 0);
      y.push(p.hills ? (1 - Math.cos(k * TAU * 2)) / 2 * 1500 * hill : 0);
    }
    const smooth = (a, r) => a.map((_, i) => { let sum = 0; for (let j = -r; j <= r; j++) sum += a[mod(i + j, COUNT)]; return sum / (2 * r + 1); });
    return { curve: smooth(curve, 14), y: smooth(y, 8) };
  }
  const skyAltAt = (k, len) => k > 0 && k < len ? 4 * SKY_ALT * (k / len) * (1 - k / len) : 0; // the segment where the ring starts climbing
  // The gap at the top of the ring (radians round it) and the speed it takes to jump it.
  const LOOP_GAP = .5, LOOP_GAP_SPEED = 9000;
  const START_GRID = 30; // an item moved out of the way (tubes, looping, other items) never lands on the start grid
  const TUBE_ORB_LANES = [2, 1.2, -1.2, 2, -2, 1, -1], TUBE_EXIT = 40; // the last segments ease the ship back onto the floor
  function buildTrack() {
    const t = tracks[trackIndex];
    COUNT = customRun && customTrack ? BASE_COUNT : t.segs || BASE_COUNT; LENGTH = SEG * COUNT;
    const m = COUNT / BASE_COUNT, f = k => Math.max(1, Math.round(k * m)); // longer laps keep the same density of bends and hills
    segments = Array.from({ length: COUNT }, (_, i) => {
      const flip = mutator('reverse'), angle = (flip ? mod(COUNT - i, COUNT) : i) / COUNT * TAU, sign = (flip ? -1 : 1) * (mutator('mirror') || mutator('ngplus') ? -1 : 1);
      const intro = Math.min(1, i / 90);
      const curve = t.bends.reduce((sum, [frequency, amplitude], bend) => sum + Math.sin(angle * f(frequency) + bend * .7) * amplitude, 0);
      const padPosition = i % t.padEvery;
      return /** @type {any} */ ({ index: i, curve: curve * t.curve * intro * sign,
        y: (Math.sin(angle * f(2)) * 1900 + Math.sin(angle * f(5)) * 700 + Math.sin(angle * f(9)) * 260) * t.hill,
        pad: padPosition >= t.padStart && padPosition < t.padStart + t.padLength, padLane: Math.floor(i / t.padEvery) % 2 === 0 ? -.48 : .48,
        arch: i % Math.max(90, 150 - trackIndex * 6) === 30, tower: i % 9 === 0, p1: {}, p2: {} });
    });
    if (customRun && customTrack) {
      const shape = customShape(customTrack.slots, Math.max(...segments.map(s => Math.abs(s.curve))), Math.max(.8, t.hill));
      segments.forEach((s, i) => { s.curve = shape.curve[i] * Math.min(1, i / 90); s.y = shape.y[i]; });
    }
    const zones = trackZones();
    driftCurve = Math.max(...segments.map(s => Math.abs(s.curve))) * .55;
    // Tubes and loopings: the road closes into a pipe you can drive all the way round (the screen turns with you).
    // In a looping the pipe twists once and carries you over the ceiling. Glowing boost orbs float on the walls and ceiling.
    for (const zone of zones.tubes) {
      const start = zone.start, y0 = segments[start].y, y1 = segments[mod(start + zone.len, COUNT)].y;
      for (let k = 0; k < zone.len; k++) {
        const s = segments[mod(start + k, COUNT)], orbSlot = !zone.loop && k > 20 && k < zone.len - TUBE_EXIT - 4 && k % 14 === 5;
        s.y = lerp(y0, y1, k / zone.len); s.pad = false; s.arch = false; s.tower = false; s.clear = true;
        s.tube = { k, len: zone.len, loop: zone.loop, orb: orbSlot ? TUBE_ORB_LANES[Math.floor(k / 14) % TUBE_ORB_LANES.length] : undefined };
      }
    }
    // The looping zone is straight and level, so the ring stands on flat ground.
    loopArcIndex = -1;
    if (zones.loopStart >= 0) {
      const start = zones.loopStart, len = LOOP_IN + LOOP_ARC + LOOP_OUT, y0 = segments[start].y, y1 = segments[mod(start + len, COUNT)].y;
      loopArcIndex = mod(start + LOOP_IN, COUNT);
      for (let k = 0; k < len; k++) {
        const s = segments[mod(start + k, COUNT)], ramp = k - LOOP_IN - LOOP_ARC - LOOP_FLAT;
        s.y = ramp > 0 ? lerp(y0, y1, ramp / (LOOP_OUT - LOOP_FLAT)) : y0; s.curve = 0; s.arch = false; s.tower = false;
        // Only the ring and the stretch the looping camera shows after it stay clear; the run-up keeps its pads and pickups.
        if (k >= LOOP_IN - 6 && k < LOOP_IN + LOOP_ARC + 30) { s.pad = false; s.clear = true; }
        s.loop = { k: k - LOOP_IN }; // < 0 on the run-up, 0 … LOOP_ARC - 1 on the ring, beyond on the way out
      }
    }
    for (const [n, f] of zones.forks.entries()) {
      const zone = zones.tubes[f], start = zone.start;
      if (n === 0) forkStartIndex = mod(start - FORK_LEAD, COUNT);
      for (let k = -FORK_LEAD; k < zone.len + FORK_MERGE; k++) {
        const s = segments[mod(start + k, COUNT)], ring = k >= 14 && k < zone.len - 30 && (k - 14) % 12 === 0;
        s.arch = false; s.tower = false; // items and pads are stripped after placement (so the rest of the circuit keeps its layout)
        s.fork = { k, len: zone.len, q: [{ p1: {}, p2: {} }, { p1: {}, p2: {} }], ring: ring ? SKY_RING_LANES[(k - 14) / 12 % SKY_RING_LANES.length] : undefined };
      }
    }
    // Collapsing bridges: a short run-up (k < 0) where the warning comes, then the bridge itself.
    for (const zone of zones.collapses) for (let k = -25; k < zone.len; k++) { const s = segments[mod(zone.start + k, COUNT)]; s.collapse = { k, len: zone.len }; if (k >= 0) { s.tower = false; s.arch = false; } }
    // Zero-g zones: the road ends and the ship floats through an asteroid field (k < 0: the run-up with the warning).
    for (const zone of zones.zerog) for (let k = -25; k < zone.len + 6; k++) {
      const s = segments[mod(zone.start + k, COUNT)], rock = k >= 8 && k < zone.len - 14 && k % 7 === 1;
      s.zerog = { k, len: zone.len, rock: rock ? { lane: ZEROG_ROCK_LANES[(k - 1) / 7 % ZEROG_ROCK_LANES.length], alt: ZEROG_ROCK_ALTS[(k - 1) / 7 % ZEROG_ROCK_ALTS.length], id: zone.start + k } : undefined };
      if (k >= 0 && k < zone.len) { s.tower = false; s.arch = false; }
      if (k >= -4) { s.pad = false; s.clear = true; }
    }
    // Pit lane: a warning stretch, then the lane itself (kept clear of items and banking).
    for (const zone of zones.pits) for (let k = -PIT_WARN; k < zone.len; k++) { const s = segments[mod(zone.start + k, COUNT)]; s.pit = { k, len: zone.len }; if (k >= -6) { s.pad = false; s.clear = true; s.arch = false; } }
    // Teleporters: two portals side by side; one warps you ahead, the other one is a trap.
    for (const index of zones.mechs) for (let k = 0; k < 4; k++) segments[mod(index + k, COUNT)].mechCall = true; // a few segments, so a fast ship cannot skip it
    for (const index of zones.teleports) for (let k = -4; k <= 4; k++) { const s = segments[mod(index + k, COUNT)]; s.teleport = { k, index }; s.pad = false; s.clear = true; }
    // Banked curves: the sharpest bends of every circuit tilt. The picture leans with them and they push the ship outwards less.
    const maxCurve = Math.max(...segments.map(s => Math.abs(s.curve))) || 1;
    const rawBank = segments.map(s => s.clear ? 0 : clamp((Math.abs(s.curve) / maxCurve - .55) / .3, 0, 1) * Math.sign(s.curve));
    segments.forEach((s, i) => { let sum = 0; for (let j = -10; j <= 10; j++) sum += rawBank[mod(i + j, COUNT)]; s.bank = sum / 21; });
    const placed = [];
    const hazardCount = Math.round((t.hazards || 0) * m);
    for (let i = 0; i < hazardCount; i++) {
      let index = Math.floor((i + 1) * COUNT / (hazardCount + 1));
      for (let tries = 0; tries < COUNT && ((tries > 0 && index < START_GRID) || segments[index].pad || segments[index].clear || placed.some(other => Math.abs(other - index) < 20)); tries++) index = (index + 29) % COUNT;
      placed.push(index);
      const lane = [-.59, 0, .59][Math.floor(random(index + trackIndex * 101 + i) * 3)];
      segments[index].hazard = { type: t.hazardTypes[i % t.hazardTypes.length], lane, phase: random(index + 7) * TAU,
        radius: .14 + Math.min(trackIndex, 8) * .008, index };
    }
    const catCount = Math.round((2 + Math.floor(Math.min(trackIndex, 8) / 2)) * m);
    for (let i = 0; i < catCount; i++) {
      let index = Math.floor((i + 1) * COUNT / (catCount + 1));
      for (let tries = 0; tries < COUNT && ((tries > 0 && index < START_GRID) || segments[index].pad || segments[index].clear || segments[index].hazard || placed.some(other => Math.abs(other - index) < 18)); tries++) index = (index + 29) % COUNT;
      placed.push(index);
      segments[index].hazard = { type: 'cat', lane: 0, phase: random(index + 500) * TAU, radius: .115, index,
        color: ['#ff9bf2', '#80faff', '#e4ff61'][i % 3] };
    }
    const trampolineCount = Math.round((3 + Math.floor(Math.min(trackIndex, 8) / 3)) * m), trampolineLanes = [-.46, .46, 0, .46, -.46];
    for (let i = 0; i < trampolineCount; i++) {
      let index = Math.floor((i + 1) * COUNT / (trampolineCount + 1)) + 27;
      index = mod(index, COUNT);
      for (let tries = 0; tries < COUNT && ((tries > 0 && index < START_GRID) || segments[index].pad || segments[index].clear || segments[index].hazard || segments[index].trampoline || placed.some(other => Math.abs(other - index) < 22)); tries++) index = mod(index + 31, COUNT);
      placed.push(index);
      segments[index].trampoline = { index, lane: trampolineLanes[i % trampolineLanes.length] };
    }
    // Star gates: rare lane-specific portals that trigger the 15-second hyperdrive.
    const gateLanes = [.4, -.4, 0];
    const gateCount = Math.round(2 * m);
    for (let i = 0; i < gateCount; i++) {
      let index = mod(Math.floor((i + .62) * COUNT / gateCount), COUNT);
      for (let tries = 0; tries < COUNT && ((tries > 0 && index < START_GRID) || segments[index].pad || segments[index].clear || segments[index].fork || segments[index].hazard || segments[index].trampoline || placed.some(other => Math.abs(other - index) < 24)); tries++) index = mod(index + 37, COUNT);
      placed.push(index);
      segments[index].stargate = { index, lane: gateLanes[(i + trackIndex) % gateLanes.length] };
    }
    const powerLanes = [-.42, .42, 0, .3, -.3, 0];
    const powerCount = Math.round(6 * m);
    for (let i = 0; i < powerCount; i++) {
      let index = mod(Math.floor((i + .38) * COUNT / powerCount), COUNT);
      for (let tries = 0; tries < COUNT && ((tries > 0 && index < START_GRID) || segments[index].pad || segments[index].clear || segments[index].fork || segments[index].hazard || segments[index].trampoline || segments[index].stargate || placed.some(other => Math.abs(other - index) < 16)); tries++) index = mod(index + 23, COUNT);
      placed.push(index);
      segments[index].powerup = { index, lane: powerLanes[i % powerLanes.length], type: POWERUP_ORDER[(i + trackIndex) % POWERUP_ORDER.length] };
    }
    // Attack boxes: one of each per lap, in the second half of the field.
    for (let i = 0; i < ATTACK_ORDER.length; i++) {
      let index = mod(Math.floor((i + .7) * COUNT / 3), COUNT);
      for (let tries = 0; tries < COUNT && ((tries > 0 && index < START_GRID) || segments[index].pad || segments[index].clear || segments[index].fork || segments[index].hazard || segments[index].trampoline || segments[index].stargate || segments[index].powerup || placed.some(other => Math.abs(other - index) < 14)); tries++) index = mod(index + 19, COUNT);
      placed.push(index);
      segments[index].powerup = { index, lane: [.35, -.35, 0][(i + trackIndex) % 3], type: ATTACK_ORDER[(i + trackIndex) % ATTACK_ORDER.length] };
    }
    // Repair drones: on a long circuit one in every second extra block, just before its set piece.
    for (let b = 1; BASE_COUNT + (b + 1) * EXTRA_BLOCK <= COUNT && !(customRun && customTrack); b += 2) {
      let index = BASE_COUNT + b * EXTRA_BLOCK + 40;
      for (let tries = 0; tries < 40 && (segments[index].clear || segments[index].hazard || segments[index].trampoline || segments[index].stargate || segments[index].powerup); tries++) index = mod(index + 3, COUNT);
      segments[index].powerup = { index, lane: 0, type: 'drone' };
    }
    // Shortcuts: a narrow tunnel portal at the road edge, announced by chevrons. Hit it dead centre to warp ahead.
    for (let i = 0; i < 2; i++) {
      let index = Math.floor(COUNT * (i ? .74 : .31)) + trackIndex * 7;
      for (let tries = 0; tries < COUNT && ((tries > 0 && index < START_GRID) || [...Array(SHORTCUT_LEAD + 1).keys()].some(k => { const s = segments[mod(index - k, COUNT)]; return s.clear || s.fork || s.pad || s.hazard || s.trampoline || s.stargate || s.powerup; }) || placed.some(other => Math.abs(other - index) < 30)); tries++) index = mod(index + 13, COUNT);
      placed.push(index);
      const lane = (i + trackIndex) % 2 ? .78 : -.78;
      segments[index].shortcut = { index, lane };
      for (let k = 1; k <= SHORTCUT_LEAD; k++) segments[mod(index - k, COUNT)].shortcutLead = lane;
    }
    // On a crowded circuit something may still have landed in a tube: tubes stay clear.
    for (const s of segments) if (s.fork) { s.bank = 0; s.pad = false; s.clear = true; }
    for (const s of segments) if (s.clear) { for (const key of ['hazard', 'trampoline', 'stargate', 'powerup', 'shortcutLead']) delete s[key]; if (s.shortcut) delete s.shortcut; }
    placeDataChips(); placeProps(); placeRails(); placeEpochSites();
    try { bestLap = Number(localStorage.getItem(bestKey())) || 0; } catch { bestLap = 0; }
  }
  // The circuit counter in the garage, with the gold rank once the circuit is won in New Game+.
  function renderTrackPill() { document.querySelector('.pill').textContent = `${String(trackIndex + 1).padStart(2, '0')} — ${String(tracks.length).padStart(2, '0')}${hasGold(trackIndex) ? '  🥇' : ''}`; }
  function selectTrack(delta) {
    trackIndex = mod(trackIndex + delta, tracks.length); buildTrack();
    const t = tracks[trackIndex];
    $('track-name').textContent = t.name; $('track-type').textContent = t.type;
    $('track-class').textContent = t.class; $('track-km').textContent = (KM_PER_LAP * (t.segs || BASE_COUNT) / BASE_COUNT).toFixed(1); $('feed-label').textContent = t.feed;
    document.querySelector('.map-caption').textContent = t.sector;
    renderTrackPill(); renderMirror();
    renderGameMode();
    $('difficulty').innerHTML = '▰'.repeat(t.difficulty) + '<em>' + '▰'.repeat(8 - t.difficulty) + '</em>';
    const points = Array.from({ length: 96 }, (_, i) => {
      const angle = i / 96 * TAU, wobble = Math.sin(angle * (trackIndex + 2)) * (3 + t.curve * 1.4);
      return [165 + Math.cos(angle) * (96 + wobble), 70 + Math.sin(angle) * (42 + Math.cos(angle * (trackIndex + 1)) * (4 + t.hill * 1.5))];
    });
    const path = `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
    document.querySelector('.map-line').setAttribute('d', path);
    document.querySelector('.map-glow').setAttribute('d', path);
    document.querySelector('.map-line').style.stroke = t.second;
    document.querySelector('.map-glow').style.stroke = t.second;
  }
  // ==== Named nemesis rivals (data is used by the voice clip list).
  const NEMESES = [
    { id: 'vex', name: 'VEX', title: 'THE VIPER QUEEN', color: '#ff2a8a', dark: '#4a0420' },
    { id: 'kronos', name: 'KRONOS', title: 'THE IRON TITAN', color: '#ffb347', dark: '#4a2a04' },
    { id: 'null9', name: 'NULL-9', title: 'THE ROGUE AI', color: '#7dfcff', dark: '#06343a' },
    { id: 'blaze', name: 'BLAZE', title: 'THE SHOW-OFF', color: '#ff5a1c', dark: '#3a0e02' },
  ];
  // ---- Rival radio: the nemeses talk to you over the radio (a panel with their name and a voice line): at the start,
  // when they overtake you or you overtake them, on the final lap, when they hit you and a last curse when they go down.
  const RADIO_LINES = {
    vex: { feud: 'You again? This time it is personal.', start: 'Vex here. Try to keep up, rookie.', pass: 'Too slow! See you at the finish.', passed: 'Enjoy the lead while it lasts!', last: 'Last lap. Say goodbye to your shield.', taunt: 'Vex here. You are going down, rookie!', down: 'Impossible! Vex is out!' },
    kronos: { feud: 'Kronos remembers. Kronos repays.', start: 'Kronos is on the grid. Tremble.', pass: 'Out of my way, insect!', passed: 'Kronos lets you pass. For now.', last: 'Final lap. Kronos never loses twice.', taunt: 'Kronos owns this track!', down: 'Kronos will return!' },
    null9: { feud: 'Grudge protocol loaded. Target: you.', start: 'Null nine online. Calculating your defeat.', pass: 'Overtake complete. Efficiency one hundred percent.', passed: 'Error. Recalculating.', last: 'Final lap. Probability of your victory: zero.', taunt: 'Null nine. Target acquired.', down: 'Null nine. Offline.' },
    blaze: { feud: 'Rematch! The cameras want a rematch!', start: 'Cameras on me, baby!', pass: 'Woo! Did you see that move?', passed: 'Hey! That was my spotlight!', last: 'Last lap! Time for the big finale!', taunt: 'Ha! Eat my exhaust!', down: 'Noooo, my beautiful ship!' },
  };
  const RADIO_KINDS = ['start', 'pass', 'passed', 'last', 'feud'];
  let radioUntil = 0, radioAt = -99;
  function rivalRadio(r, kind, force = false) {
    const n = r && r.nemesis, line = n && RADIO_LINES[n.id][kind];
    if (!line || (!force && time - radioAt < 7)) return false;
    radioAt = time; radioUntil = time + 3.6;
    const box = $('radio');
    if (box) {
      if (box.style && box.style.setProperty) box.style.setProperty('--radio', n.color); $('radio-icon').textContent = kind === 'feud' ? '⚔' : '📻'; $('radio-name').textContent = kind === 'feud' ? `⚔ FEUD  ·  ${n.name}` : `☠ ${n.name}  ·  ${n.title}`; $('radio-text').textContent = line.toUpperCase();
      box.classList.remove('hidden'); box.classList.toggle('radio-down', kind === 'down');
    }
    playNoiseBurst(.18, .05, 2400, 800); robotSay(line, kind === 'taunt' || kind === 'down' ? `${kind}-${n.id}` : `radio-${kind}-${n.id}`);
    return true;
  }
  function updateRadio() { if (radioUntil && time > radioUntil) hideRadio(); }
  function hideRadio() { radioUntil = 0; const box = $('radio'); if (box) box.classList.add('hidden'); }
  // Overtakes: a nemesis close by that changes sides with you comments on it.
  function radioOvertakes() {
    const p = distance + 1050;
    for (const r of rivals) {
      if (!r.nemesis || !r.alive) continue;
      const ahead = r.distance > p;
      if (r.radioAhead !== undefined && ahead !== r.radioAhead && Math.abs(r.distance - p) < 3000 && time - (r.radioOvertakeAt || 0) > 12) { r.radioOvertakeAt = time; rivalRadio(r, ahead ? 'pass' : 'passed'); }
      r.radioAhead = ahead;
    }
  }
  const closestNemesis = () => rivals.filter(r => r.nemesis && r.alive).sort((a, b) => Math.abs(a.distance - distance) - Math.abs(b.distance - distance))[0];
  function nemesisTaunt(r) {
    if (time - (r.tauntAt || 0) < 8) return; r.tauntAt = time;
    if (!rivalRadio(r, 'taunt')) showCallout(`${r.nemesis.name}: “${RADIO_LINES[r.nemesis.id].taunt.toUpperCase()}”`, r.nemesis.color);
  }
  // ==== Audio graph, soundtrack preloading, sound effects, robot voice, jets.
  let jetSource, jetFilter, jetGain, jetWhine, jetWhineGain;
  // Each kill call has a pre-rendered retro robot clip in voice/ (made by tools/make-voice.sh).
  const KILL_CALLS = [['ALIEN KILLER!', 'alien-killer'], ['FATALITY!', 'fatality'], ['UFO OBLITERATED!', 'ufo-obliterated'], ['ABDUCT THIS!', 'abduct-this'],
    ['INVASION CANCELLED!', 'invasion-cancelled'], ['CLOSE ENCOUNTER OF THE FATAL KIND!', 'close-encounter'], ['SAUCER SMASHED!', 'saucer-smashed'],
    ['GREEN MEN DOWN!', 'green-men-down'], ['PROBE DENIED!', 'probe-denied'], ['AREA 51 SAYS THANK YOU!', 'area-51'], ['TOASTED SAUCER!', 'toasted-saucer'],
    ['MOTHERSHIP WILL HEAR ABOUT THIS!', 'mothership'], ['ULTRA KILL!', 'ultra-kill'], ['GALACTIC HUMILIATION!', 'galactic-humiliation'],
    ['NO PARKING IN MY SKY!', 'no-parking'], ['RETURN TO SENDER!', 'return-to-sender']];
  const VOICE_CLIPS = [...KILL_CALLS.map(call => call[1]), 'hyperdrive-initiated', 'first-place', 'mothership-warning', 'mothership-down', 'invasion-incoming', 'congratulations', 'next-boss', 'scream-overlord', 'scream-cyclops', 'scream-maggot', 'scream-robot', 'title', 'black-hole', 'time-tunnel', 'pink-hi', 'pink-bye', 'dj-mofi', 'wash-cold', 'wash-tickle', 'wash-turbo', 'bday-sing', 'bday-wish', 'bday-trick', 'red-come-on', 'red-seriously', 'hic-water', 'hic-boo', 'zen-om', 'zen-calm', 'gas-fill', 'gas-what', 'test-park', 'test-failed', 'sneeze-ah', 'sneeze-gone', 'gym-more', 'gym-light', 'chili-spicy', 'chili-mild', 'chili-water', 'photo-cheese', 'photo-again', 'dance-move', 'dance-faster', 'lib-shh', 'lib-shh2', 'lib-sorry', 'bowl-gutter', 'bowl-myself', 'ice-yum', 'ice-freeze', 'looping', 'tube-ride', 'corkscrew', 'tube-worm', 'sky-jump', 'bridge', 'giant-mech', 'mech-down', 'zero-g', 'teleport', 'neon-storm', 'pit-lane', 'repair-drone', 'sand-worm', 'ice-kraken', 'lava-golem', 'comet-swarm', 'beast-down', 'feud-won', 'knocked-out', 'time-up', 'new-game-plus', 'wing-draft', 'wing-guard', 'wing-attack', 'wing-takedown', 'wing-save', 'wing-level', ...NEMESES.flatMap(n => RADIO_KINDS.map(k => `radio-${k}-${n.id}`)), ...NEMESES.flatMap(n => [`taunt-${n.id}`, `down-${n.id}`])];
  // Clips for rarer moments (nemesis radio, track events) are not part of the first download: they load once sound is on.
  const VOICE_LATE = new Set([...NEMESES.flatMap(n => RADIO_KINDS.map(k => `radio-${k}-${n.id}`)), 'neon-storm', 'bridge', 'giant-mech', 'mech-down', 'zero-g', 'teleport', 'pit-lane', 'repair-drone', 'sand-worm', 'ice-kraken', 'lava-golem', 'comet-swarm', 'beast-down', 'feud-won', 'knocked-out', 'time-up', 'new-game-plus', 'wing-draft', 'wing-guard', 'wing-attack', 'wing-takedown', 'wing-save', 'wing-level']);
  const VOICE_BOOT = VOICE_CLIPS.filter(clip => !VOICE_LATE.has(clip));
  // German announcer: voice/de/<clip> is rendered from these lines by tools/make-voice.sh (which reads this table).
  // Clips without a German line (the wordless boss screams) use the English file in both languages.
  const VOICE_DE = {
    'alien-killer': 'Alien-Killer!', 'fatality': 'Tödlich!', 'ufo-obliterated': 'U F O pulverisiert!', 'abduct-this': 'Entführ doch das hier!',
    'invasion-cancelled': 'Invasion abgesagt!', 'close-encounter': 'Unheimliche Begegnung der tödlichen Art!', 'saucer-smashed': 'Untertasse zertrümmert!',
    'green-men-down': 'Grüne Männchen erledigt!', 'probe-denied': 'Sonde abgelehnt!', 'area-51': 'Area einundfünfzig sagt danke!', 'toasted-saucer': 'Geröstete Untertasse!',
    'mothership': 'Das Mutterschiff wird davon erfahren!', 'ultra-kill': 'Ultra-Abschuss!', 'galactic-humiliation': 'Galaktische Demütigung!',
    'no-parking': 'Parkverbot an meinem Himmel!', 'return-to-sender': 'Zurück an den Absender!',
    'hyperdrive-initiated': 'Hyperantrieb aktiviert!', 'first-place': 'Erster Platz. Makelloser Sieg!', 'mothership-warning': 'Warnung! Mutterschiff im Anflug!',
    'mothership-down': 'Mutterschiff zerstört. Du bist eine Legende!', 'invasion-incoming': 'Warnung! Invasion im Anmarsch!', 'congratulations': 'Herzlichen Glückwunsch, Erdling!',
    'next-boss': 'Warnung! Nächster Boss im Anflug!', 'scream-robot': 'Fehler. Fehler. Systemausfall. Abschaaaltung',
    'black-hole': 'Uiuiui! Krasses Schwarzes Loch. Terminator-Katzen greifen an!!!', 'time-tunnel': 'Zeitsprung! Alle Gegner sind jetzt Früchte!', 'pink-hi': 'Na, auch hier?', 'pink-bye': 'Tschüsselchen!', 'wash-cold': 'Brrr! Kalt!', 'wash-tickle': 'Hihi! Das kitzelt!', 'wash-turbo': 'Turbo-Wachs aktiviert.',
    'bday-sing': 'Alles Gute zum Geburtstag!', 'bday-wish': 'Wünsch dir was!', 'bday-trick': 'Scherzkerzen?!', 'red-come-on': 'Na los... na los!', 'red-seriously': 'Echt jetzt?!', 'hic-water': 'Hicks! Wasser... hicks!', 'hic-boo': 'BUH!', 'zen-om': 'Ommm...', 'zen-calm': 'Ommm... ruhig... ommm...', 'gas-fill': 'Volltanken, bitte!', 'gas-what': 'Wie viel?!', 'test-park': 'Bitte zwischen den Hütchen einparken.', 'test-failed': 'Durchgefallen!', 'sneeze-ah': 'Ha... ha...', 'sneeze-gone': 'Puh. Weg.', 'gym-more': 'Noch eine!', 'gym-light': 'Leichtgewicht...', 'chili-spicy': 'Ist das scharf?', 'chili-mild': 'Ach was, ganz mild!', 'chili-water': 'WASSER!', 'photo-cheese': 'Bitte lächeln!', 'photo-again': 'Noch eins! Und noch eins!', 'dance-move': 'Du bist dran!', 'dance-faster': 'Schneller? Schneller!', 'lib-shh': 'Psst! Ruhe bitte!', 'lib-shh2': 'PSSST!', 'lib-sorry': 'Tschuldigung! Tschuldigung!', 'bowl-gutter': 'Rinne!', 'bowl-myself': 'Na gut. Dann mach ich es selbst!', 'ice-yum': 'Mmm, Eis!', 'ice-freeze': 'Hirn... friert... ein...', 'looping': 'Looooping!', 'tube-ride': 'Röhre! Fahr an der Decke!', 'corkscrew': 'Korkenzieher!', 'tube-worm': 'Röhrenwurm!', 'sky-jump': 'Schanze!', 'bridge': 'Brücke instabil!', 'giant-mech': 'Riesen-Mech im Anmarsch!', 'mech-down': 'Mech zerstört', 'zero-g': 'Schwerelosigkeit!', 'pit-lane': 'Boxengasse voraus!', 'repair-drone': 'Reparaturdrohne!', 'sand-worm': 'Sandwurm im Anmarsch!', 'feud-won': 'Fehde beigelegt!', 'knocked-out': 'Ausgeschieden!', 'time-up': 'Zeit abgelaufen!', 'new-game-plus': 'New Game Plus freigeschaltet!', 'wing-draft': 'Ab in meinen Windschatten!', 'wing-guard': 'Ich halte dir den Rücken frei!', 'wing-attack': 'Ich greife an!', 'wing-takedown': 'Einer weniger!', 'wing-save': 'Rakete abgefangen!', 'wing-level': 'Wingman steigt auf!', 'radio-feud-vex': 'Du schon wieder? Diesmal ist es persönlich.', 'radio-feud-kronos': 'Kronos vergisst nicht. Kronos zahlt heim.', 'radio-feud-null9': 'Grollprotokoll geladen. Ziel: du.', 'radio-feud-blaze': 'Revanche! Die Kameras wollen eine Revanche!', 'ice-kraken': 'Eis-Krake im Anmarsch!', 'lava-golem': 'Lava-Golem im Anmarsch!', 'comet-swarm': 'Kometenschwarm im Anmarsch!', 'beast-down': 'Bestie besiegt!', 'teleport': 'Wähle ein Portal!', 'neon-storm': 'Neon-Sturm!',
    'radio-start-vex': 'Hier ist Vex. Versuch mitzuhalten, Anfänger.', 'radio-pass-vex': 'Zu langsam! Wir sehen uns im Ziel.', 'radio-passed-vex': 'Genieß die Führung, solange sie hält!', 'radio-last-vex': 'Letzte Runde. Verabschiede dich von deinem Schild.', 'radio-start-kronos': 'Kronos steht am Start. Zittere.', 'radio-pass-kronos': 'Aus dem Weg, Insekt!', 'radio-passed-kronos': 'Kronos lässt dich vorbei. Vorerst.', 'radio-last-kronos': 'Letzte Runde. Kronos verliert nie zweimal.', 'radio-start-null9': 'Null Neun online. Berechne deine Niederlage.', 'radio-pass-null9': 'Überholen abgeschlossen. Effizienz hundert Prozent.', 'radio-passed-null9': 'Fehler. Neuberechnung.', 'radio-last-null9': 'Letzte Runde. Wahrscheinlichkeit deines Sieges: null.', 'radio-start-blaze': 'Kameras auf mich, Baby!', 'radio-pass-blaze': 'Juhu! Hast du den Move gesehen?', 'radio-passed-blaze': 'Hey! Das war mein Scheinwerferlicht!', 'radio-last-blaze': 'Letzte Runde! Zeit für das große Finale!', 'dj-mofi': 'Ey yo! DJ MoFi ist am Start! Party!',
    'taunt-vex': 'Hier ist Vex. Du gehst unter, Anfänger!', 'down-vex': 'Unmöglich! Vex ist raus!',
    'taunt-kronos': 'Kronos beherrscht diese Strecke!', 'down-kronos': 'Kronos wird zurückkehren!',
    'taunt-null9': 'Null Neun. Ziel erfasst.', 'down-null9': 'Null Neun. Offline.',
    'taunt-blaze': 'Ha! Friss meine Abgase!', 'down-blaze': 'Neeein, mein wunderschönes Schiff!',
  };
  const voiceLang = () => settings.lang === 'de' ? 'de' : 'en';
  const voiceKey = (clip, lang = voiceLang()) => lang === 'de' && VOICE_DE[clip] ? `de/${clip}` : clip;
  const fetchVoice = (key, ext = AUDIO_EXT) => fetch(`voice/${key}.${ext}`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`voice ${key} missing`)));
  const voiceBuffers = new Map();
  let voiceSource = null;
  let subtitleAt = -9, speechPrimed = false;
  const voicesStarted = new Set();
  // Safari 16.4+: play like a media app, so sound also comes out with the iPhone's silent switch on
  // (the music runs through Web Audio, which iOS would otherwise mute together with the ringer).
  function audioSessionPlayback() { try { const s = /** @type {any} */ (navigator).audioSession; if (s && s.type !== 'playback') s.type = 'playback'; } catch { /* not supported */ } }
  function wakeAudio() {
    if (audioContext && audioContext.state !== 'running' && audioContext.state !== 'closed') { audioSessionPlayback(); const p = audioContext.resume(); if (p && p.catch) p.catch(() => {}); }
    if (musicBlocked && musicWanted && audio.paused && !muted && soundtrackReady) tryPlay();
  }
  // ---- Sound desk: separate levels for music, effects, explosions, engines/jets and the announcer (0-150 %).
  let boomBus, engineBus, voiceBus, busOverride = null;
  // Defaults until the player moves a slider: the music loud, everything else at 60 %.
  const VOLUME_DEFAULTS = { music: 1.5, fx: .6, boom: .6, engine: .6, voice: .6 };
  const vol = key => clamp(settings.vol && settings.vol[key] !== undefined ? Number(settings.vol[key]) : (VOLUME_DEFAULTS[key] ?? 1), 0, 1.5);
  const fxOut = () => busOverride || sfxBus || audioContext.destination;
  function withBus(bus, fn) { const before = busOverride; busOverride = bus || null; try { fn(); } finally { busOverride = before; } }
  function applyVolumes() {
    if (!audioContext || !musicGain) { audio.volume = Math.min(1, .24 * vol('music')); return; }
    const t = audioContext.currentTime;
    musicGain.gain.setTargetAtTime(.92 * .24 * vol('music'), t, .02); sfxBus.gain.setTargetAtTime(1.55 * vol('fx'), t, .02);
    boomBus.gain.setTargetAtTime(1.55 * vol('boom'), t, .02); engineBus.gain.setTargetAtTime(1.55 * vol('engine'), t, .02); voiceBus.gain.setTargetAtTime(1.55 * vol('voice'), t, .02);
  }
  function setupAudio() {
    audioSessionPlayback();
    if (audioContext) { wakeAudio(); return; }
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioContext.createAnalyser(); analyser.fftSize = 128;
      musicGain = audioContext.createGain(); audio.volume = 1;
      sfxBus = audioContext.createGain(); boomBus = audioContext.createGain(); engineBus = audioContext.createGain(); voiceBus = audioContext.createGain();
      for (const bus of [boomBus, engineBus, voiceBus]) bus.connect(audioContext.destination);
      applyVolumes();
      musicSource = audioContext.createMediaElementSource(audio); musicSource.connect(analyser); analyser.connect(musicGain); musicGain.connect(audioContext.destination);
      sfxBus.connect(audioContext.destination);
      frequency = new Uint8Array(analyser.frequencyBinCount);
      // Beat sync listens to the bass alone, unsmoothed (19-beat-sync.js); the silent gain keeps the tap running.
      const bassOnly = audioContext.createBiquadFilter(), silent = audioContext.createGain(); bassOnly.type = 'lowpass'; bassOnly.frequency.value = 150; silent.gain.value = 0;
      beatTap = audioContext.createAnalyser(); beatTap.fftSize = 2048; beatTap.smoothingTimeConstant = 0; beatBuf = new Float32Array(beatTap.fftSize);
      musicSource.connect(bassOnly); bassOnly.connect(beatTap); beatTap.connect(silent); silent.connect(audioContext.destination);
      engineOsc = audioContext.createOscillator(); engineOsc.type = 'sawtooth';
      const filter = audioContext.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 220;
      engineGain = audioContext.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(engineBus); engineOsc.start();
      setupJet(); loadVoices();
    } catch { /* The soundtrack still plays if Web Audio is unavailable. */ }
  }
  // ---- Soundtrack: the songs of Morbid Fingers, shuffled for the whole game without repeats (every song once, then a
  // new order). When a song ends, an old radio hunts for the station of the next one. The current song is downloaded
  // into memory before the start button opens, so playback never runs dry mid-race; the next one downloads meanwhile.
  // WebM/Opus copies are ~40 % smaller; browsers that cannot play them get the MP3s.
  // Apple's WebKit gets the MP3s: its WebM/Opus support differs between iOS versions, especially in decodeAudioData.
  /** @type {{ id: string, title: string, file: string, blob?: string|null, received?: number, total?: number, mp3Only?: boolean }[]} */
  const SONGS = [
    { id: 'redemption', title: 'Redemption', file: 'Morbid_Fingers%20-%20live-%20Emmerich_Juli_2003%20-%2003%20Redemption' },
    { id: 'brainwash', title: 'Brain Wash', file: 'Morbid_Fingers%20-%20Brain_Wash_8-Bit_Edition' },
    { id: 'virusgirl', title: 'Virus Girl', file: 'Morbid_Fingers%20-%20Virus_Girl_8-Bit_Edition' },
    { id: '100bitch', title: '100 Bitch', file: 'Morbid_Fingers%20-%20100_Bitch_8-Bit_Edition' },
    { id: 'crystal', title: 'Crystal Clear Reflection Make Up', file: 'Morbid_Fingers%20-%20Crystal_Clear_Reflection_Make_Up_8-Bit_Edition' },
    { id: 'dirtytripper', title: 'Dirty Tripper', file: 'Morbid_Fingers%20-%20Dirty_Tripper_8-Bit_Edition' },
    { id: 'enough', title: 'Enough', file: 'Morbid_Fingers%20-%20Enough_8-Bit_Edition' },
    { id: 'imissyou', title: 'I Miss You', file: 'Morbid_Fingers%20-%20I_Miss_You_8-Bit_Edition' },
    { id: 'manabove', title: 'Man Above His Own Planet', file: 'Morbid_Fingers%20-%20Man_Above_His_Own_Planet_8-Bit_Edition' },
    { id: 'pornoshopbob', title: 'Porno Shop Bob', file: 'Morbid_Fingers%20-%20Porno_Shop_Bob_8-Bit_Edition' },
    { id: 'savior', title: 'Savior', file: 'Morbid_Fingers%20-%20Savior_8-Bit_Edition' },
    { id: 'skeletons', title: 'Skeletons', file: 'Morbid_Fingers%20-%20Skeletons_8-Bit_Edition' },
  ];
  const AUDIO_EXT = (() => { try { return !appleWebKit && audio.canPlayType && audio.canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'mp3'; } catch { return 'mp3'; } })();
  const songUrl = (song, ext = AUDIO_EXT) => `${song.file}.${ext}`;
  const songSrc = i => { const song = SONGS[i]; return song.mp3Only ? songUrl(song, 'mp3') : song.blob || songUrl(song); };
  // Playlist: shuffled rounds of all songs, appended as needed, so "previous" can walk back through what was played.
  function shuffleSongs(avoid) {
    const order = SONGS.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length > 1 && order[0] === avoid) [order[0], order[1]] = [order[1], order[0]];
    return order;
  }
  const playlist = shuffleSongs(-1);
  let playlistPos = 0, songIndex = playlist[0], tuning = null;
  function upcomingSong() { if (playlistPos + 1 >= playlist.length) playlist.push(...shuffleSongs(playlist[playlist.length - 1])); return playlist[playlistPos + 1]; }
  let soundtrackReady = false, soundtrackProgress = 0, soundtrackPromise = null, musicWanted = false, musicBlocked = false;
  // Plays the soundtrack; if the browser refuses (Safari outside a tap), the next tap starts it (see wakeAudio).
  function tryPlay() {
    const p = audio.play();
    if (p && p.then) return p.then(() => { musicBlocked = false; updateMusic(); }, () => { musicBlocked = true; updateMusic(); });
    return Promise.resolve();
  }
  const SILENCE = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA=='; // 0.1 s of silence
  const playingSilence = () => String(audio.src || '').startsWith('data:');
  async function downloadSong(song, onProgress) {
    const response = await fetch(songUrl(song));
    if (!response.ok) throw new Error(String(response.status));
    const total = Number(response.headers.get('content-length')) || 0;
    song.total = total || song.total; song.received = 0;
    let blob;
    if (response.body && response.body.getReader && total) {
      const reader = response.body.getReader(), chunks = [];
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); song.received += value.length; if (onProgress) onProgress(); }
      blob = new Blob(chunks, { type: AUDIO_EXT === 'webm' ? 'audio/webm' : 'audio/mpeg' });
    } else blob = await response.blob();
    song.received = song.total = song.total || blob.size || 1;
    song.blob = URL.createObjectURL(blob);
  }
  const songDownloads = new Map();
  function fetchSongBlob(i, onProgress) {
    const song = SONGS[i];
    if (!song || song.blob || typeof fetch !== 'function' || typeof URL === 'undefined' || !URL.createObjectURL) return Promise.resolve();
    if (!songDownloads.has(i)) songDownloads.set(i, downloadSong(song, onProgress).catch(() => { song.blob = null; }).finally(() => songDownloads.delete(i)));
    return songDownloads.get(i);
  }
  // Only the current and the next song stay in memory; the next one downloads in the background.
  function prefetchUpcoming() {
    const next = upcomingSong();
    SONGS.forEach((song, i) => { if (song.blob && i !== songIndex && i !== next && !String(audio.src).startsWith(song.blob)) { URL.revokeObjectURL(song.blob); song.blob = null; } });
    if (soundtrackReady) fetchSongBlob(next);
  }
  function preloadSoundtrack() {
    if (soundtrackPromise) return soundtrackPromise;
    if (typeof fetch !== 'function' || typeof URL === 'undefined' || !URL.createObjectURL || typeof Blob === 'undefined') {
      soundtrackReady = true; audio.preload = 'auto'; renderSongTitle(); return (soundtrackPromise = Promise.resolve());
    }
    soundtrackPromise = (async () => {
      renderSongTitle(); updateMusic();
      const first = songIndex, song = SONGS[first];
      // A failed download (offline without a cached copy) falls back to streaming that song.
      await fetchSongBlob(first, () => { soundtrackProgress = song.total ? Math.min(.99, song.received / song.total) : 0; updateMusic(); });
      if (songIndex === first) {
        // Move the current song over to its local copy, keeping its position if it is already playing.
        const resume = !audio.paused && !playingSilence(), at = playingSilence() ? 0 : audio.currentTime || 0;
        audio.src = songSrc(songIndex); audio.preload = 'auto'; try { audio.load(); } catch { /* ignore */ }
        if (at) audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = at; } catch { /* keep the start */ } }, { once: true });
        if (resume || musicWanted) tryPlay();
      }
      soundtrackReady = true; soundtrackProgress = 1; updateMusic();
      prefetchUpcoming();
    })();
    return soundtrackPromise;
  }
  // The browser could not play a WebM copy after all: stream that song's MP3 instead.
  audio.addEventListener('error', () => {
    const song = SONGS[songIndex];
    if (!song || song.mp3Only || AUDIO_EXT === 'mp3' || playingSilence()) return;
    song.mp3Only = true; audio.src = songSrc(songIndex); try { audio.load(); } catch { /* ignore */ }
    if (musicWanted && !muted) tryPlay();
  });
  // A song ended: tune the radio to the next one.
  audio.addEventListener('ended', () => { if (musicWanted) nextSong(false); });
  function renderSongTitle() {
    const title = tuning ? '— 📻 ~ ~ ~' : `— ${SONGS[songIndex].title}`;
    if ($('song-title')) $('song-title').textContent = title;
    if ($('pp-title')) $('pp-title').textContent = tuning ? '📻 ~ ~ ~' : SONGS[songIndex].title;
    if (typeof renderJukebox === 'function') renderJukebox();
  }
  // Switches the audio element to song i (from its start).
  function selectSong(i) {
    if (!SONGS[i]) return;
    songIndex = i; renderSongTitle();
    if (!playingSilence() || soundtrackReady) { audio.src = songSrc(i); try { audio.load(); } catch { /* ignore */ } }
  }
  function changeSong(i) {
    cancelTuning(); selectSong(i); prefetchUpcoming();
    if (dj && dj.shown) dj.record = { at: time, song: i }; // DJ MoFi puts the record on
    if (musicWanted && !muted) tryPlay(); else updateMusic();
  }
  // Between songs: the radio crackles, whistles and catches snippets of other stations before it locks on.
  function tuneTo(i, seconds) {
    cancelTuning(); audio.pause();
    if (!audioContext || muted || !musicWanted || !analyser) { changeSong(i); return; }
    tuning = { song: i, stop: playRadioTuning(seconds), timer: setTimeout(() => { tuning = null; changeSong(i); }, seconds * 1000) };
    renderSongTitle(); updateMusic();
  }
  function cancelTuning() {
    if (!tuning) return;
    clearTimeout(tuning.timer); try { tuning.stop(); } catch { /* already over */ }
    tuning = null; renderSongTitle();
  }
  function nextSong(quick = true) { upcomingSong(); playlistPos++; tuneTo(playlist[playlistPos], quick ? 1.1 : 2.8); }
  function prevSong() {
    if (playlistPos === 0 || (!tuning && audio.currentTime > 4)) { changeSong(songIndex); return; }
    playlistPos--; tuneTo(playlist[playlistPos], 1.1);
  }
  // A song picked by hand (pause menu, DJ MoFi's jukebox) plays right away; the shuffle carries on after it.
  function playSongNow(i) {
    if (!SONGS[i]) return;
    playlist.splice(playlistPos + 1, 0, i); playlistPos++;
    musicWanted = true; setupAudio(); changeSong(i);
  }
  function toggleMusic() {
    if (tuning) { cancelTuning(); musicWanted = false; audio.pause(); updateMusic(); return; }
    if (audio.paused) { if (muted) toggleMute(); playMusic(); } else { audio.pause(); musicWanted = false; musicBlocked = false; updateMusic(); }
  }
  function playRadioTuning(seconds) {
    const c = audioContext, now = c.currentTime, end = now + seconds, nodes = [];
    const out = c.createGain(); out.gain.setValueAtTime(0, now); out.gain.linearRampToValueAtTime(1, now + .06); out.gain.setValueAtTime(1, end - .2); out.gain.linearRampToValueAtTime(0, end);
    out.connect(analyser);
    const track = n => { nodes.push(n); return n; };
    // Static, swept through a narrow band like a tuning dial, with fluttering reception.
    const length = c.sampleRate, buffer = c.createBuffer(1, length, c.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const noise = track(c.createBufferSource()); noise.buffer = buffer; noise.loop = true;
    const band = c.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 3;
    const flutter = c.createGain();
    for (let t = 0; t < seconds; t += .11) { band.frequency.linearRampToValueAtTime(400 + Math.random() * 3600, now + t); flutter.gain.setValueAtTime(.25 + Math.random() * .75, now + t); }
    noise.connect(band); band.connect(flutter); flutter.connect(out); noise.start(now); noise.stop(end);
    // Heterodyne whistles gliding up and down as the dial passes the carriers.
    const whistle = track(c.createOscillator()), wg = c.createGain(); whistle.type = 'sine'; wg.gain.value = .12;
    for (let t = 0; t < seconds; t += .35) whistle.frequency.linearRampToValueAtTime(500 + Math.random() * 2600, now + t);
    whistle.connect(wg); wg.connect(out); whistle.start(now); whistle.stop(end);
    // Snippets of other stations: a bright trumpet fanfare and a far-away voice, each only for a moment.
    const snippet = (at, notes, type, gainValue, formant) => {
      const o = track(c.createOscillator()), g = c.createGain(), f = c.createBiquadFilter(); o.type = type; f.type = 'bandpass'; f.frequency.value = formant; f.Q.value = 1.5;
      notes.forEach((n, k) => o.frequency.setValueAtTime(n, now + at + k * .09));
      g.gain.setValueAtTime(0, now + at); g.gain.linearRampToValueAtTime(gainValue, now + at + .03); g.gain.setValueAtTime(gainValue, now + at + notes.length * .09); g.gain.linearRampToValueAtTime(0, now + at + notes.length * .09 + .05);
      o.connect(f); f.connect(g); g.connect(out); o.start(now + at); o.stop(now + at + notes.length * .09 + .1);
    };
    snippet(seconds * (.2 + Math.random() * .15), [784, 988, 1175, 988, 1175, 1568], 'sawtooth', .22, 1400);
    snippet(seconds * (.5 + Math.random() * .15), [150, 170, 140, 185, 160, 150, 175], 'sawtooth', .3, 750);
    // Locked on: a short chirp as the next song comes in.
    const lock = track(c.createOscillator()), lg = c.createGain(); lock.type = 'sine';
    lock.frequency.setValueAtTime(1900, end - .25); lock.frequency.exponentialRampToValueAtTime(900, end - .05);
    lg.gain.setValueAtTime(0, end - .25); lg.gain.linearRampToValueAtTime(.15, end - .22); lg.gain.linearRampToValueAtTime(0, end - .05);
    lock.connect(lg); lg.connect(out); lock.start(end - .25); lock.stop(end);
    return () => { for (const n of nodes) try { n.stop(); } catch { /* done */ } setTimeout(() => out.disconnect(), 100); };
  }
  // Kept for the race start: the shuffle simply keeps playing (started inside the player's tap for Safari).
  function startRaceMusic() { playMusic(); }
  function playMusic() {
    // iOS ignores audio.volume, so with Web Audio the music level is set on its gain node instead (see setupAudio).
    setupAudio(); musicWanted = true; audio.volume = musicSource ? 1 : Math.min(1, .24 * vol('music'));
    if (tuning) return;
    if (!soundtrackReady) {
      // Unlock the audio element inside the user's tap (needed on iOS), but don't stream it twice:
      // it starts for real as soon as the preloaded copy is ready.
      if (!String(audio.src || '').startsWith('blob:')) audio.src = SILENCE;
      const unlock = audio.play(); if (unlock && unlock.then) unlock.then(() => { if (!soundtrackReady) audio.pause(); }).catch(() => {});
      updateMusic(); return;
    }
    if (playingSilence() || !audio.src || audio.ended) { audio.src = songSrc(songIndex); try { audio.load(); } catch { /* ignore */ } }
    tryPlay().then(() => { if (musicBlocked) $('music-status').textContent = 'SOUNDTRACK / TAP TO PLAY'; });
  }
  function updateMusic() {
    const playing = !audio.paused && !muted;
    document.body.classList.toggle('playing', playing);
    $('music-status').textContent = !soundtrackReady ? `SOUNDTRACK / LOADING ${Math.round(soundtrackProgress * 100)}%` : muted ? 'SOUNDTRACK / MUTED' : tuning ? 'RADIO / TUNING IN…' : playing ? 'NOW PLAYING / LOCAL SOUNDTRACK' : 'SOUNDTRACK / PRESS PLAY';
    const playButton = $('pp-play'); if (playButton) { playButton.textContent = playing || tuning ? '⏸' : '▶'; playButton.setAttribute('aria-label', playing || tuning ? 'Pause music' : 'Play music'); }
    $('music-toggle').setAttribute('aria-label', audio.paused ? 'Play soundtrack' : 'Pause soundtrack');
    $('sound').textContent = muted ? '♪̸' : '♫';
    $('sound').setAttribute('aria-label', muted ? 'Unmute soundtrack' : 'Mute soundtrack');
  }
  function toggleMute() { muted = !muted; audio.muted = muted; updateMusic(); }
  function soundEffect(freq, duration, type = 'sine') {
    if (!audioContext || muted) return;
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * .5, audioContext.currentTime + duration);
    gain.gain.setValueAtTime(.06, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    osc.connect(gain); gain.connect(fxOut()); osc.start(); osc.stop(audioContext.currentTime + duration);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }
  function playToneSweep(from, to, duration, type, volume) {
    if (!audioContext || muted) return;
    try {
      const now = audioContext.currentTime, oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
      oscillator.type = type; oscillator.frequency.setValueAtTime(from, now); oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + duration);
      gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      oscillator.connect(gain); gain.connect(fxOut()); oscillator.start(now); oscillator.stop(now + duration);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    } catch { /* Synth effects are optional on browsers with limited Web Audio support. */ }
  }
  function playNoiseBurst(duration, volume, cutoffFrom, cutoffTo) {
    if (!audioContext || muted) return;
    try {
      const now = audioContext.currentTime, length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
      const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate), samples = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = audioContext.createBufferSource(), filter = audioContext.createBiquadFilter(), gain = audioContext.createGain();
      source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.setValueAtTime(cutoffFrom, now); filter.frequency.exponentialRampToValueAtTime(cutoffTo, now + duration);
      gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration);
      source.connect(filter); filter.connect(gain); gain.connect(fxOut()); source.start(now); source.stop(now + duration);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    } catch { /* Keep gameplay running if a browser cannot synthesize noise. */ }
  }
  // Haptics: short buzzes for hits and boosts, long rumbles for explosions (Android browsers and the native app).
  let lastBuzz = 0;
  function buzz(pattern, minGap = .06) {
    if (!settings.haptics || mode === 'menu' || !canVibrate()) return;
    if (time - lastBuzz < minGap) return; lastBuzz = time;
    try { vibrate(pattern); } catch { /* unsupported */ }
  }
  function playBoostSound(power = 1) {
    buzz(Math.round(25 * power));
    withBus(engineBus, () => { playToneSweep(95, 560, .3, 'sawtooth', .055 * power); playNoiseBurst(.24, .055 * power, 3400, 260); });
  }
  function playLaserSound() {
    playToneSweep(1750, 180, .13, 'square', .048);
    playToneSweep(510, 95, .17, 'sawtooth', .035);
  }
  function playImpactSound(power = 1) {
    buzz(Math.round(35 + 45 * Math.min(power, 1.5)));
    withBus(boomBus, () => { playToneSweep(118, 29, .4, 'sawtooth', .095 * power); playToneSweep(980, 165, .11, 'square', .045 * power); playNoiseBurst(.3, .12 * power, 2400, 115); });
  }
  function playExplosionSound(power = 1) {
    buzz(power >= 2 ? [120, 40, 90, 40, 260] : Math.round(60 + power * 60), .02);
    withBus(boomBus, () => { playToneSweep(148, 27, .56, 'sawtooth', .12 * power); playToneSweep(740, 82, .28, 'triangle', .045 * power); playNoiseBurst(.5, .16 * power, 2800, 72); });
  }
  function playCatPopSound() {
    playToneSweep(480, 1120, .1, 'triangle', .06);
    playToneSweep(950, 530, .17, 'sine', .04);
  }
  // Robot announcer: Web Speech with a low, flat pitch. Silently skipped where unsupported.
  // Voice clips are downloaded right away (no audio context needed) and decoded once audio is unlocked.
  const voiceData = new Map();
  let voicesLoaded = 0;
  // Downloads the announcer clips of the current language (counted for the start button).
  function prefetchVoices() {
    if (typeof fetch !== 'function') { voicesLoaded = VOICE_BOOT.length; return; }
    for (const clip of VOICE_BOOT) { const key = voiceKey(clip); fetchVoice(key).then(data => { voiceData.set(key, data); }).catch(() => {}).finally(() => { voicesLoaded++; }); }
  }
  // Language switched: fetch (and, with sound on, decode) the other set of clips in the background.
  function voiceLanguageChanged() {
    if (typeof fetch !== 'function') return;
    if (audioContext) { loadVoices(); return; }
    for (const clip of VOICE_CLIPS) { const key = voiceKey(clip); if (!voiceData.has(key)) fetchVoice(key).then(data => { voiceData.set(key, data); }).catch(() => {}); }
  }
  // ---- Download progress (soundtrack 85 %, voices 15 %) and the start button that waits for it.
  const bootProgress = () => clamp(soundtrackProgress * .85 + voicesLoaded / VOICE_BOOT.length * .15, 0, 1);
  // The start button waits until the soundtrack and all voice clips are on the device, so the music starts inside the
  // player's tap (Safari only allows that) and never stutters. A download that makes no progress for 25 s does not
  // lock the game: the button opens and the music streams instead.
  const DOWNLOAD_STALL = 25;
  let lastProgress = -1, lastProgressAt = 0, downloadsStalled = false;
  const downloadsDone = () => soundtrackReady && voicesLoaded >= VOICE_BOOT.length;
  const downloadsReady = () => downloadsDone() || downloadsStalled;
  function watchDownloads(now) {
    if (downloadsReady()) return;
    const p = bootProgress();
    if (p !== lastProgress) { lastProgress = p; lastProgressAt = now; }
    else if (now - lastProgressAt > DOWNLOAD_STALL) downloadsStalled = true;
  }
  let startLabel = '';
  function renderStartButton() {
    const start = $('start'); if (!start) return;
    const ready = downloadsReady(), pct = Math.min(99, Math.round(bootProgress() * 100));
    const label = !ready ? `LOADING ${pct}%` : trackLocked(trackIndex) ? 'LOCKED CIRCUIT' : 'ENTER THE RACE';
    start.disabled = !ready; start.classList.toggle('loading', !ready); start.setAttribute('aria-busy', String(!ready));
    if (start.style && start.style.setProperty) start.style.setProperty('--load', `${ready ? 100 : pct}%`);
    if (label !== startLabel && start.firstElementChild) { startLabel = label; start.firstElementChild.textContent = label; }
  }
  // Callback form: older Safari has no promise-based decodeAudioData.
  const decodeClip = data => new Promise((ok, fail) => { try { const p = audioContext.decodeAudioData(data, ok, fail); if (p && p.catch) p.catch(fail); } catch (e) { fail(e); } });
  function loadVoices() {
    if (!audioContext || typeof fetch !== 'function') return;
    for (const clip of VOICE_CLIPS) {
      const key = voiceKey(clip); if (voicesStarted.has(key)) continue; voicesStarted.add(key);
      (voiceData.has(key) ? Promise.resolve(voiceData.get(key).slice(0)) : fetchVoice(key))
        .then(decodeClip).catch(() => AUDIO_EXT === 'mp3' ? Promise.reject() : fetchVoice(key, 'mp3').then(decodeClip))
        .then(buffer => voiceBuffers.set(key, buffer)).catch(() => { voicesStarted.delete(key); });
    }
  }
  // Retro robot announcer: plays the pre-rendered clip; falls back to the system voice if it is not loaded.
  // In German the announcer speaks the German line (pre-rendered clip, else the system's German voice).
  function robotSay(text, clip) {
    const de = voiceLang() === 'de';
    if (de && clip && VOICE_DE[clip]) text = VOICE_DE[clip];
    if (settings.subtitles && text && $('subtitle')) { $('subtitle').textContent = `🔊 ${String(text).replace(/[!.]+$/, '').toUpperCase()}`; $('subtitle').classList.add('visible'); subtitleAt = frameClock; }
    if (muted) return;
    const buffer = clip && voiceBuffers.get(voiceKey(clip));
    if (buffer && audioContext) {
      try {
        if (voiceSource) try { voiceSource.stop(); } catch { /* already ended */ }
        const source = audioContext.createBufferSource(), gain = audioContext.createGain();
        source.buffer = buffer; gain.gain.value = 1.15; source.connect(gain); gain.connect(voiceBus || sfxBus || audioContext.destination);
        source.onended = () => { source.disconnect(); gain.disconnect(); if (voiceSource === source) voiceSource = null; };
        source.start(); voiceSource = source;
        for (let i = 0; i < 4; i++) setTimeout(() => withBus(voiceBus, () => playToneSweep(900 + Math.random() * 1600, 400 + Math.random() * 2000, .04, 'square', .014)), i * 40);
        return;
      } catch { /* fall through to speech */ }
    }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance || !text) return;
    try {
      speechSynthesis.cancel();
      // Staccato word-by-word delivery, the lowest pitch and a novelty robot voice where the OS has one.
      const words = text.replace(/[!.,]/g, '').trim().split(/\s+/);
      const voice = new SpeechSynthesisUtterance(words.join('. '));
      const voices = speechSynthesis.getVoices(), own = voices.filter(v => (de ? /^de/i : /^en/i).test(v.lang));
      voice.lang = de ? 'de-DE' : 'en-US';
      voice.voice = own.find(v => /zarvox|trinoids|ralph|robot/i.test(v.name)) || own.find(v => /fred|albert|male|daniel|david|markus|yannick|stefan/i.test(v.name)) || own[0] || null;
      voice.pitch = 0; voice.rate = .72; voice.volume = Math.min(1, vol('voice'));
      speechSynthesis.speak(voice);
      playRobotCarrier(words.length * .42 + .3);
    } catch { /* Speech is a bonus. */ }
  }
  // Vocoder-style bed under the speech: a ring-modulated buzz gated like syllables, plus data chirps.
  function playRobotCarrier(duration) {
    if (!audioContext || muted) return;
    try {
      const now = audioContext.currentTime + .05;
      const carrier = audioContext.createOscillator(), mod = audioContext.createOscillator(), ring = audioContext.createGain(), out = audioContext.createGain(), filter = audioContext.createBiquadFilter();
      carrier.type = 'square'; carrier.frequency.value = 82; mod.type = 'sine'; mod.frequency.value = 31;
      ring.gain.value = 0; mod.connect(ring.gain); carrier.connect(ring); ring.connect(filter); filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 1.4; filter.connect(out); out.connect(voiceBus || sfxBus);
      out.gain.setValueAtTime(0, now);
      for (let t = 0; t < duration; t += .14) { out.gain.setValueAtTime(.05, now + t); out.gain.setValueAtTime(.012, now + t + .09); }
      out.gain.setValueAtTime(0, now + duration);
      carrier.start(now); mod.start(now); carrier.stop(now + duration + .05); mod.stop(now + duration + .05);
      carrier.onended = () => { carrier.disconnect(); mod.disconnect(); ring.disconnect(); filter.disconnect(); out.disconnect(); };
      for (let i = 0; i < 6; i++) setTimeout(() => withBus(voiceBus, () => playToneSweep(600 + Math.random() * 1800, 300 + Math.random() * 2400, .05, 'square', .018)), i * 45);
    } catch { /* optional */ }
  }
  function primeSpeech() {
    // iOS only allows speech after it was started inside a user gesture once.
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance || speechPrimed) return;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); speechPrimed = true; } catch { /* ignore */ }
  }
  function playFanfare() {
    if (!audioContext || muted) return;
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => setTimeout(() => playToneSweep(f, f * 1.01, i > 4 ? .5 : .18, 'square', .045), i * 130));
  }
  // Jet engine: looping filtered noise plus a turbine whine, swelled for boosts and ramp jumps.
  function setupJet() {
    const length = audioContext.sampleRate * 2, buffer = audioContext.createBuffer(1, length, audioContext.sampleRate), data = buffer.getChannelData(0);
    let brown = 0; for (let i = 0; i < length; i++) { const white = Math.random() * 2 - 1; brown = (brown + .02 * white) / 1.02; data[i] = white * .6 + brown * 3; }
    jetSource = audioContext.createBufferSource(); jetSource.buffer = buffer; jetSource.loop = true;
    jetFilter = audioContext.createBiquadFilter(); jetFilter.type = 'bandpass'; jetFilter.frequency.value = 700; jetFilter.Q.value = .6;
    jetGain = audioContext.createGain(); jetGain.gain.value = 0;
    jetSource.connect(jetFilter); jetFilter.connect(jetGain); jetGain.connect(engineBus); jetSource.start();
    jetWhine = audioContext.createOscillator(); jetWhine.type = 'sawtooth'; jetWhine.frequency.value = 900;
    const whineFilter = audioContext.createBiquadFilter(); whineFilter.type = 'highpass'; whineFilter.frequency.value = 600;
    jetWhineGain = audioContext.createGain(); jetWhineGain.gain.value = 0;
    jetWhine.connect(whineFilter); whineFilter.connect(jetWhineGain); jetWhineGain.connect(engineBus); jetWhine.start();
  }
  function playJetBlast(power = 1) {
    buzz([30, 30, Math.round(60 * power)]);
    // Ignition: a roaring whoosh that tears upward, a deep rumble and a screaming turbine.
    const v = power * .38;
    withBus(engineBus, () => {
      playNoiseBurst(1.1 * power, .32 * v, 300, 6500);
      playNoiseBurst(1.4 * power, .22 * v, 5200, 140);
      playToneSweep(48, 160, .9 * power, 'sawtooth', .16 * v);
      playToneSweep(700, 3200, .8 * power, 'sawtooth', .03 * v);
    });
  }
  // ==== Race messages, callouts, explosions, confetti.
  function showCallout(text, color = '#ddff46') { callout = { text, color, started: time }; }
  // Confetti runs on its own overlay canvas so it rains over the results screen too.
  const confettiCanvas = $('confetti'), confettiCtx = confettiCanvas && confettiCanvas.getContext('2d');
  function launchConfetti() {
    const colors = ['#ddff46', '#ff4eb8', '#4df8ff', '#fff16b', '#a88aff', '#ff8a3d', '#ffffff'];
    for (let i = 0, n = lowFx() ? 110 : 360; i < n; i++) {
      const cannon = i % 3, fromSide = cannon < 2;
      confetti.push({ x: fromSide ? (cannon ? W + 10 : -10) : Math.random() * W, y: fromSide ? H * (.55 + Math.random() * .3) : -20 - Math.random() * H * .6,
        vx: fromSide ? (cannon ? -1 : 1) * (380 + Math.random() * 620) : (Math.random() - .5) * 120, vy: fromSide ? -(620 + Math.random() * 700) : 60 + Math.random() * 160,
        w: 6 + Math.random() * 8, h: 3 + Math.random() * 6, rot: Math.random() * TAU, spin: (Math.random() - .5) * 14, flutter: Math.random() * TAU,
        color: colors[i % colors.length], life: 5 + Math.random() * 3 });
    }
  }
  function updateConfetti(dt) {
    if (!confettiCtx) return;
    if (confettiCanvas.width !== Math.floor(W * dpr) || confettiCanvas.height !== Math.floor(H * dpr)) { confettiCanvas.width = Math.floor(W * dpr); confettiCanvas.height = Math.floor(H * dpr); }
    confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0); confettiCtx.clearRect(0, 0, W, H);
    if (!confetti.length) return;
    for (const c of confetti) {
      c.vy += 520 * dt; c.vx *= Math.pow(.35, dt); c.vy = Math.min(c.vy, 170 + Math.sin(c.flutter) * 40); c.flutter += dt * 6;
      c.x += (c.vx + Math.sin(c.flutter) * 45) * dt; c.y += c.vy * dt; c.rot += c.spin * dt; c.life -= dt;
      confettiCtx.save(); confettiCtx.translate(c.x, c.y); confettiCtx.rotate(c.rot); confettiCtx.scale(1, Math.cos(c.flutter * 1.3));
      confettiCtx.globalAlpha = clamp(c.life, 0, 1); confettiCtx.fillStyle = c.color; confettiCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); confettiCtx.restore();
    }
    confetti = confetti.filter(c => c.life > 0 && c.y < H + 40);
  }
  function showMessage(text, duration = 1.5) { $('race-message').textContent = text; $('race-message').classList.add('visible'); messageTime = duration; }
  function createExplosion(worldDistance, lane, color, size = 1, cartoon = false) {
    explosions.push({ distance: worldDistance, lane, color, started: time, duration: cartoon ? .65 : .8, size, cartoon, seed: Math.floor(time * 1000) + explosions.length * 19 });
    shake = Math.max(shake, .55 * size); screenFlash = Math.max(screenFlash, .26 * size);
  }
  // ==== Power-ups: magnet, shield bubble, time warp, multi-laser.
  // Power-ups picked up on the track: magnet, shield bubble, time warp, multi-laser.
  const POWERUPS = {
    magnet: { name: 'MAGNET', icon: '🧲', color: '#ff5a5a', time: 10, info: 'PULLS IN PADS, CATS, GATES AND POWER-UPS' },
    bubble: { name: 'SHIELD BUBBLE', icon: '◯', color: '#4df8ff', time: 15, info: 'ABSORBS THE NEXT 3 HITS' },
    warp: { name: 'TIME WARP', icon: '⧗', color: '#a88aff', time: 7, info: 'EVERYONE ELSE MOVES IN SLOW MOTION' },
    multi: { name: 'MULTI-LASER', icon: '⁂', color: '#ff4eb8', time: 10, info: 'EVERY SHOT HITS UP TO 3 TARGETS' },
    drone: { name: 'REPAIR DRONE', icon: '🔧', color: '#7dffb0', time: 14, info: 'FLIES ALONGSIDE AND PATCHES YOUR HULL' },
    // Attack items fire at once when picked up.
    missile: { name: 'HOMING MISSILE', icon: '🚀', color: '#ff8a2e', attack: true, info: 'LOCKS ON TO THE NEXT RIVAL AHEAD' },
    mine: { name: 'MINE LAYER', icon: '✹', color: '#ffe600', attack: true, info: 'THREE MINES DROPPED BEHIND YOU' },
    emp: { name: 'EMP BLAST', icon: '⌁', color: '#7db8ff', attack: true, info: 'RIVALS AHEAD LOSE BOOST AND LASERS' },
  };
  const ATTACK_ORDER = ['missile', 'mine', 'emp'];
  let missiles = [], mines = [], hitShortcuts = new Set();
  const POWERUP_ORDER = ['magnet', 'bubble', 'warp', 'multi'];
  let power = {}, bubbleHits = 0, hitPowerups = new Set();
  const powerOn = type => (power[type] || 0) > time && (mode === 'racing' || mode === 'respawning');
  const magnetReach = () => (powerOn('magnet') ? 2.6 : 1) * partStat('magnet');
  const worldPace = () => powerOn('warp') ? .45 : 1;
  function collectPowerup(type) {
    const p = POWERUPS[type];
    if (p.attack) { launchAttack(type); return; }
    if (!profile.stats.powerTypes.includes(type)) { profile.stats.powerTypes.push(type); saveProfile(); }
    if (POWERUP_ORDER.every(t => profile.stats.powerTypes.includes(t))) unlockAchievement('collector');
    power[type] = time + p.time; if (type === 'bubble') bubbleHits = 3; if (type === 'drone') robotSay('Repair drone!', 'repair-drone');
    showCallout(`${p.icon} ${p.name}!`, p.color); showMessage(p.info, 1.6);
    playToneSweep(600, 1800, .25, 'square', .05); playToneSweep(900, 2400, .3, 'sine', .05); buzz([20, 30, 20]);
    screenFlash = Math.max(screenFlash, .2);
  }
  function drawPowerupPickup(s) {
    const a = s.p1, b = s.p2, pu = s.powerup, def = POWERUPS[pu.type], width = lerp(a.w, b.w, .5), x = lerp(a.x, b.x, .5) + width * pu.lane, y = lerp(a.y, b.y, .5);
    const r = width * .07; if (r < 2) return;
    const cy = y - r * 1.6 - Math.sin(time * 4 + pu.index) * r * .3;
    ctx.save(); ctx.translate(x, cy);
    ctx.globalAlpha = .35; ctx.fillStyle = def.color; ctx.beginPath(); ctx.ellipse(0, r * 1.6, r * 1.1, r * .3, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    ctx.rotate(Math.sin(time * 2 + pu.index) * .25);
    ctx.shadowColor = def.color; ctx.shadowBlur = 20; ctx.fillStyle = '#12102a'; ctx.strokeStyle = def.color; ctx.lineWidth = Math.max(1.5, r * .14);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-r, -r, r * 2, r * 2, r * .45) : ctx.rect(-r, -r, r * 2, r * 2); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = def.color; ctx.font = `bold ${r * 1.25}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(def.icon, 0, r * .06);
    ctx.restore();
  }
  function drawPowerupAura(x, y, size) {
    if (powerOn('bubble')) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - size * .3, size * .4, x, y - size * .3, size * 1.4);
      g.addColorStop(0, 'rgba(77,248,255,0)'); g.addColorStop(.8, `rgba(77,248,255,${.18 + .06 * Math.sin(time * 6)})`); g.addColorStop(1, 'rgba(77,248,255,.5)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y - size * .3, size * 1.35, size * .95, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
    if (powerOn('magnet')) {
      ctx.save(); ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const k = mod(time * 1.5 + i / 3, 1); ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(x, y - size * .2, size * (1.6 - k), size * (.5 - k * .3), 0, 0, TAU); ctx.stroke(); }
      ctx.restore();
    }
    if (powerOn('warp')) { ctx.save(); ctx.fillStyle = 'rgba(120,90,255,.12)'; ctx.fillRect(-60, -60, W + 120, H + 120); ctx.restore(); }
  }
  // ---- Attack items: homing missile, mine layer, EMP.
  function launchAttack(type) {
    const p = POWERUPS[type], track = tracks[trackIndex];
    showCallout(`${p.icon} ${p.name}!`, p.color); showMessage(p.info, 1.4); buzz([30, 20, 30]); raceStats.attacks = (raceStats.attacks || 0) + 1;
    if (type === 'missile') {
      const target = rivals.filter(r => r.alive && !r.dying && r.distance > distance + 1050).sort((a, b) => a.distance - b.distance)[0] || null;
      missiles.push({ distance: distance + 1300, lane: playerX / track.width, target, started: time, speed: Math.max(speed, 8000) + 9000 });
      playJetBlast(.9); playToneSweep(300, 1600, .5, 'sawtooth', .05);
    } else if (type === 'mine') {
      for (let k = 0; k < 3; k++) mines.push({ distance: distance + 1050 - 300 - k * 420, lane: clamp(playerX / track.width + (k - 1) * .28, -.85, .85), armedAt: time + .3, expires: time + 25 });
      playToneSweep(500, 200, .3, 'square', .04);
    } else if (type === 'emp') {
      let hit = 0;
      for (const r of rivals) if (r.alive && !r.dying && r.distance > distance && r.distance < distance + 14000) { r.empUntil = time + 4.5; r.boosting = false; hit++; }
      screenFlash = Math.max(screenFlash, .35); playToneSweep(1800, 90, .7, 'sawtooth', .06); playNoiseBurst(.5, .08, 3200, 600);
      if (hit) showMessage(`EMP  /  ${hit} RIVALS STALLED`, 1.4);
    }
  }
  const empSlow = r => r.empUntil > time ? .55 : 1;
  function updateAttacks(dt, track) {
    for (const m of missiles) {
      const t = m.target && m.target.alive && !m.target.dying ? m.target : null;
      m.distance += m.speed * dt;
      if (t) m.lane = lerp(m.lane, t.x, Math.min(1, dt * 5));
      if (t && m.distance >= t.distance - 120) {
        m.done = true; createExplosion(t.distance, t.x * track.width, '#ff8a2e', 1.1); playExplosionSound(1.1); mission('missile');
        if (hitRival(t, HEAVY_HIT)) showMessage(t.nemesis ? `MISSILE GOT ${t.nemesis.name}!` : 'MISSILE HIT  /  RIVAL DESTROYED', 1.1);
        else showMessage(`MISSILE HIT  /  HULL ${t.hull}/${rivalHullMax(t)}`, 1);
      } else if (time - m.started > 3) { m.done = true; createExplosion(m.distance, m.lane * track.width, '#ff8a2e', .7); }
    }
    missiles = missiles.filter(m => !m.done);
    for (const mine of mines) {
      if (time < mine.armedAt) continue;
      for (const r of rivals) {
        if (!r.alive || r.dying || Math.abs(r.distance - mine.distance) > 260 || Math.abs(r.x - mine.lane) > .2) continue;
        mine.done = true; hitRival(r, HEAVY_HIT); createExplosion(mine.distance, mine.lane * track.width, '#ffe600', 1); showMessage('RIVAL HIT YOUR MINE!', 1); break;
      }
      if (time > mine.expires) mine.done = true;
    }
    mines = mines.filter(m => !m.done);
  }
  function drawMissile(x, y, w, m) {
    const r = Math.max(3, w * .025);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { ctx.globalAlpha = .5 - i * .07; ctx.fillStyle = i % 2 ? '#ffd35a' : '#ff6b2e'; ctx.beginPath(); ctx.arc(x, y + r * (1.2 + i * 1.1), r * (1 - i * .1), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.shadowColor = '#ff8a2e'; ctx.shadowBlur = 16; ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.ellipse(x, y, r * .7, r * 1.4, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  // ---- Slipstream: tuck in right behind a rival to charge boost and pick up a little speed.
  let slip = 0, slipShown = false;
  function updateSlipstream(dt, track) {
    const ahead = wingSlip(track) || rivals.some(r => { const gap = r.distance - (distance + 1050); return r.alive && !r.dying && gap > 380 && gap < 2600 && Math.abs(r.x * track.width - playerX) < .2 * track.width; });
    slip = ahead ? Math.min(1, slip + dt * 2.5) : Math.max(0, slip - dt * 3);
    if (slip > .5) {
      energy = Math.min(100, energy + dt * 16);
      if (!boosting) speed = Math.min(12200 * machines[shipIndex].top * topSpeed(), speed + dt * 1600);
      if (!slipShown) { slipShown = true; mission('slip'); stunt('SLIPSTREAM', 60); showMessage('SLIPSTREAM  /  BOOST CHARGING', .9); playToneSweep(300, 700, .3, 'sine', .03); }
    } else if (slip === 0) slipShown = false;
  }
  function drawSlipstream() {
    if (slip < .2 || mode !== 'racing') return;
    ctx.save(); ctx.globalAlpha = slip * .5; ctx.strokeStyle = '#e8f6ff'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1, k = mod(time * 2.2 + i / 16, 1), x = W * .5 + side * W * (.08 + random(i) * .3), y = H * (.5 + k * .45);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * W * .02 * k, y + H * .06 + k * H * .08); ctx.stroke();
    }
    ctx.restore();
  }
  // ---- Drift: steer hard into a tight curve at speed. Costs a little speed, charges boost, pays a bonus at the end.
  let driftCurve = 1, drift = 0, driftTime = 0;
  function updateDrift(dt, steer, seg) {
    const into = steer * Math.sign(seg.curve), tight = Math.abs(seg.curve) >= driftCurve;
    const drifting = mode === 'racing' && tight && into > .6 && speed > 6000 && jumpHeight < 20 && !hyper();
    if (drifting) {
      driftTime += dt; drift = Math.min(1, drift + dt * 3);
      energy = Math.min(100, energy + dt * 14); speed = Math.max(6000, speed - dt * 700);
      if (Math.random() < dt * 30) {
        const side = -Math.sign(seg.curve);
        particles.push({ x: W * .5 + side * 60, y: H * .82, vx: side * (200 + Math.random() * 300), vy: -Math.random() * 200, life: .35, color: Math.random() < .5 ? '#ffd35a' : '#ffffff' });
      }
      if (tutorial) tutorial.drifted = true;
    } else {
      drift = Math.max(0, drift - dt * 4);
      if (driftTime > 1 && drift === 0) {
        const bonus = Math.min(40, Math.round(driftTime * 8 * partStat('drift')));
        energy = Math.min(100, energy + bonus); speed = Math.min(14900 * machines[shipIndex].top * topSpeed(), speed + 900);
        showMessage(`DRIFT ${driftTime.toFixed(1)} S  /  +${bonus} BOOST`, 1); playToneSweep(400, 1200, .25, 'triangle', .05);
        raceStats.drifts = (raceStats.drifts || 0) + 1; stunt('DRIFT', Math.round(40 + driftTime * 40)); mission('drift', driftTime); profile.stats.driftSeconds = (profile.stats.driftSeconds || 0) + driftTime;
      }
      if (drift === 0) driftTime = 0;
    }
  }
  // ==== Star gates and the hyperdrive.
  const HYPER_TIME = 10;
  const hyper = () => hyperTime > 0 && mode === 'racing';
  const shieldText = amount => hyper() ? 'INVINCIBLE' : 'SHIELD -' + hullLoss(amount);
  function activateHyper() {
    unlockAchievement('hyper');
    const fresh = hyperTime <= 0;
    hyperTime = HYPER_TIME; if (fresh) hyperStarted = time;
    energy = 100; boostLocked = false; screenFlash = Math.max(screenFlash, 1); shake = Math.max(shake, 1.2);
    showCallout('HYPERDRIVE!', '#7dfcff'); showMessage('LIGHT SPEED  /  INVINCIBLE  /  MEGA LASER  /  ∞ BOOST', 2.4);
    robotSay('Hyperdrive initiated', 'hyperdrive-initiated');
    playNoiseBurst(2.2, .25, 120, 9000); playToneSweep(80, 1800, 1.6, 'sawtooth', .07); playToneSweep(1200, 4200, 1.2, 'sine', .035);
    [392, 523, 659, 784, 1047].forEach((f, i) => playToneSweepAt(f, i * .07));
  }
  function playToneSweepAt(freq, delay) {
    if (!audioContext || muted) return;
    setTimeout(() => playToneSweep(freq, freq * 2, .35, 'triangle', .04), delay * 1000);
  }
  function endHyper() {
    hyperTime = 0; showMessage('HYPERDRIVE OFFLINE', 1.3);
    playToneSweep(1400, 60, 1.1, 'sawtooth', .06); playNoiseBurst(.9, .12, 6000, 120);
  }
  // Light-speed space: nebulae, a ringed planet and star streaks rushing out of the vanishing point.
  function hyperFade() { return clamp(Math.min((time - hyperStarted) * 2.5, hyperTime * 1.5), 0, 1); }
  function drawHyperSpace() {
    const k = hyperFade(), cx = W * .5 - playerX * 30, cy = H * .42, hue = (time * 90) % 360;
    ctx.save(); ctx.globalAlpha = k;
    const deep = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * .9);
    deep.addColorStop(0, '#ffffff'); deep.addColorStop(.04, `hsl(${hue},100%,70%)`); deep.addColorStop(.25, `hsl(${(hue + 60) % 360},90%,22%)`); deep.addColorStop(1, '#03010d');
    ctx.fillStyle = deep; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const nx = W * (.15 + random(i + 300) * .7) + Math.sin(time * .3 + i) * 40, ny = H * (.1 + random(i + 310) * .35), nr = Math.max(W, H) * (.18 + random(i + 320) * .2);
      const neb = ctx.createRadialGradient(nx, ny, 1, nx, ny, nr); neb.addColorStop(0, `hsla(${(hue + i * 70) % 360},100%,60%,.45)`); neb.addColorStop(1, 'hsla(0,0%,0%,0)');
      ctx.fillStyle = neb; ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }
    for (let i = 0; i < 160; i++) {
      const angle = random(i * 3.1) * TAU, phase = mod(time * (1.2 + random(i) * 1.6) + random(i + 7), 1), r0 = phase * phase * Math.max(W, H) * .8;
      const len = 10 + phase * phase * 220, x = cx + Math.cos(angle) * r0, y = cy + Math.sin(angle) * r0 * .7;
      ctx.globalAlpha = k * phase; line(x, y, x + Math.cos(angle) * len, y + Math.sin(angle) * len * .7, `hsl(${(hue + i * 9) % 360},100%,${70 + phase * 25}%)`, .6 + phase * 2.4);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k;
    const px = W * .78 - playerX * 50, py = H * .2, pr = Math.min(W, H) * .08;
    const planet = ctx.createRadialGradient(px - pr * .4, py - pr * .4, 2, px, py, pr); planet.addColorStop(0, `hsl(${(hue + 180) % 360},90%,75%)`); planet.addColorStop(1, `hsl(${(hue + 240) % 360},80%,25%)`);
    ctx.fillStyle = planet; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
    ctx.translate(px, py); ctx.rotate(-.4); ctx.scale(1, .28); ctx.beginPath(); ctx.arc(0, 0, pr * 1.8, 0, TAU); ctx.strokeStyle = `hsla(${(hue + 30) % 360},100%,70%,.8)`; ctx.lineWidth = pr * .18; ctx.stroke();
    ctx.restore();
  }
  function drawWarpOverlay() {
    const k = hyperFade(), cx = W * .5, cy = H * .45, hue = (time * 140) % 360;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) {
      const angle = random(i * 5.7 + 11) * TAU, phase = mod(time * 2.6 + random(i + 3), 1), r0 = Math.max(W, H) * (.12 + phase * .9);
      ctx.globalAlpha = k * phase * .55;
      line(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0, cx + Math.cos(angle) * (r0 + 60 + phase * 260), cy + Math.sin(angle) * (r0 + 60 + phase * 260), `hsl(${(hue + i * 13) % 360},100%,72%)`, 1 + phase * 3);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k * .5;
    const tunnel = ctx.createRadialGradient(cx, cy, Math.min(W, H) * .3, cx, cy, Math.max(W, H) * .75);
    tunnel.addColorStop(0, 'hsla(0,0%,0%,0)'); tunnel.addColorStop(1, `hsla(${hue},100%,45%,.55)`); ctx.fillStyle = tunnel; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  function drawStarGate(s, t) {
    const a = s.p1, b = s.p2, g = s.stargate, width = lerp(a.w, b.w, .5), x = lerp(a.x, b.x, .5) + width * g.lane, y = lerp(a.y, b.y, .5);
    const r = width * .26; if (r < 3) return;
    const cy = y - r * 1.05, hue = (time * 160 + g.index) % 360, active = hyperTime <= 0;
    ctx.save(); ctx.translate(x, cy); ctx.globalCompositeOperation = 'lighter';
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, r); core.addColorStop(0, `hsla(${hue},100%,85%,${active ? .55 : .18})`); core.addColorStop(.7, `hsla(${(hue + 90) % 360},100%,55%,.25)`); core.addColorStop(1, 'hsla(0,0%,0%,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath(); ctx.ellipse(0, 0, r * (1 - ring * .14), r * (1 - ring * .14), time * (ring % 2 ? -1.5 : 1.2), 0, TAU);
      ctx.strokeStyle = `hsl(${(hue + ring * 100) % 360},100%,${active ? 65 : 40}%)`; ctx.lineWidth = Math.max(1.5, r * .07); ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 18; ctx.stroke();
    }
    ctx.rotate(time * 2);
    for (let i = 0; i < 8; i++) {
      const ang = i / 8 * TAU, sx = Math.cos(ang) * r * 1.12, sy = Math.sin(ang) * r * 1.12, sr = r * .13;
      ctx.fillStyle = i % 2 ? '#fff6a0' : `hsl(${(hue + i * 45) % 360},100%,70%)`; ctx.beginPath();
      for (let j = 0; j < 10; j++) { const rr = j % 2 ? sr * .45 : sr, aa = j / 10 * TAU; ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); }
      ctx.fill();
    }
    ctx.restore();
    roadStrip(a, b, g.lane - .3, g.lane + .3, `hsla(${hue},100%,60%,.35)`);
  }
  // ==== UFOs, bombs, crash paths and the mothership.
  const UFO_COLORS = ['#a7ff4f', '#54f8ff', '#ff73dc', '#fff16b'];
  function makeUfo(slot, seed, spawnedAt) {
    return { slot, seed, distance: 0, lane: 0, dropCooldown: .8 + slot * 1.25 + (spawnedAt > 0 ? 1.6 : 0), color: UFO_COLORS[seed % 4], spawnedAt, screen: null };
  }
  function shootDownUfo(ufo) {
    mission('ufos');
    if (stat('ufos') >= 25) unlockAchievement('ufo25');
    if (mode === 'racing') { raceStats.ufos++; stunt('UFO DOWN', 120); }
    ufos = ufos.filter(u => u !== ufo);
    const start = ufo.screen && time - ufo.screen.at < .3 ? ufo.screen : { x: W * .5, y: H * .38, size: Math.min(W, H) * .03 };
    const seed = Math.floor(time * 997) + ufo.seed * 31;
    // Erratic waypoints across the whole screen, ending near the middle for the big blast.
    const points = [[start.x, start.y]];
    for (let i = 0; i < 5; i++) points.push([W * (.08 + random(seed + i * 3) * .84), H * (.12 + random(seed + i * 3 + 1) * .62)]);
    points.push([W * (.35 + random(seed + 40) * .3), H * (.3 + random(seed + 41) * .2)]);
    crashingUfos.push({ ...ufo, started: time, points, startSize: start.size, spinDir: random(seed + 9) > .5 ? 1 : -1, x: start.x, y: start.y, size: start.size, angle: 0 });
    ufoKills++; addCredits(25, 'UFO DOWN');
    if (ufoKills % BOSS_EVERY === 0) summonBoss();
    else if (!boss) ufoRespawns.push({ at: time + UFO_CRASH_TIME + 2 + random(seed + 77) * 3, slot: ufo.slot });
    const [phrase, clip] = KILL_CALLS[Math.floor(random(seed + 5) * KILL_CALLS.length)];
    showCallout(phrase, ufo.color); robotSay(phrase, clip);
    showMessage('UFO HIT  /  IT IS GOING DOWN!', 1.2);
    playImpactSound(1.1); playNoiseBurst(1.6, .14, 5200, 300); playToneSweep(1400, 90, 2.4, 'sawtooth', .05);
  }
  const catmull = (p0, p1, p2, p3, t) => .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  function updateCrashingUfos(dt) {
    for (const u of crashingUfos) {
      const k = clamp((time - u.started) / UFO_CRASH_TIME, 0, 1), pts = u.points, span = k * (pts.length - 1);
      const i = Math.min(pts.length - 2, Math.floor(span)), t = span - i;
      const p = j => pts[clamp(j, 0, pts.length - 1)];
      u.x = catmull(p(i - 1)[0], p(i)[0], p(i + 1)[0], p(i + 2)[0], t); u.y = catmull(p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1], t);
      u.size = lerp(u.startSize, Math.min(W, H) * (u.kind === 'racer' ? .16 : .11), Math.pow(k, .7)); u.angle += u.spinDir * dt * (2 + k * 16);
      for (let n = 0; n < 3; n++) smoke.push({ x: u.x + (Math.random() - .5) * u.size * .6, y: u.y + (Math.random() - .3) * u.size * .3, r: u.size * (.18 + Math.random() * .2),
        vx: (Math.random() - .5) * 40, vy: -30 - Math.random() * 50, life: 1.1 + Math.random() * .6, max: 1.7, fire: n === 0 && Math.random() < .6 });
      if (k >= 1) {
        u.done = true;
        if (u.kind === 'racer') {
          megaBlasts.push({ x: u.x, y: u.y, started: time, duration: 1.2, color: u.color, seed: Math.floor(time * 1000), scale: .55 });
          shake = Math.max(shake, 1.4); screenFlash = Math.max(screenFlash, .6); playExplosionSound(1.6);
        } else {
          megaBlasts.push({ x: u.x, y: u.y, started: time, duration: 1.6, color: u.color, seed: Math.floor(time * 1000) });
          shake = Math.max(shake, 2.6); screenFlash = Math.max(screenFlash, 1);
          playExplosionSound(2.6); playToneSweep(70, 18, 1.6, 'sawtooth', .2); playNoiseBurst(1.8, .3, 1800, 40);
          showMessage('MEGA BLAST!', 1);
        }
      }
    }
    crashingUfos = crashingUfos.filter(u => !u.done);
    for (const p of smoke) { p.x += p.vx * dt; p.y += p.vy * dt; p.r *= 1 + dt * .9; p.life -= dt; }
    smoke = smoke.filter(p => p.life > 0); if (lowFx() && smoke.length > 40) smoke = smoke.slice(-40);
    if (smoke.length > 420) smoke.splice(0, smoke.length - 420);
    megaBlasts = megaBlasts.filter(b => time - b.started < b.duration);
    for (const r of ufoRespawns) if (time >= r.at && mode === 'racing') {
      r.spawned = true; ufos.push(makeUfo(r.slot, r.slot + Math.floor(time * 7), time));
      showMessage('NEW UFO INBOUND!', 1); playToneSweep(260, 1300, .6, 'sine', .05);
    }
    ufoRespawns = ufoRespawns.filter(r => !r.spawned);
  }
  function drawUfoShape(size, color) {
    if (season() === 'halloween') { drawPumpkin(size); return; }
    ctx.beginPath(); ctx.ellipse(0, 0, size, size * .3, 0, 0, TAU); ctx.fillStyle = '#26253e'; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, size * .075); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -size * .13, size * .42, size * .3, 0, Math.PI, TAU); ctx.fillStyle = '#aeeaff'; ctx.fill(); ctx.strokeStyle = '#efffff'; ctx.lineWidth = Math.max(1, size * .04); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.fillStyle = (i + Math.floor(time * 7)) % 2 ? '#fff4a0' : color; ctx.beginPath(); ctx.arc(i * size * .32, size * .05, Math.max(1, size * .055), 0, TAU); ctx.fill(); }
  }
  function summonBoss() {
    // Regular UFOs retreat; the mothership descends from the top of the screen.
    ufos = []; ufoRespawns = []; bombs = [];
    boss = { hp: BOSS_HP, arrived: time + 2.6, started: time, lane: 0, x: W / 2, y: -H * .3, size: Math.min(W, H) * .3, nextAttack: time + 4, hitFlash: 0, dying: 0, pattern: 0 };
    showCallout('WARNING: MOTHERSHIP!', '#ff3b6b'); showMessage('THE MOTHERSHIP HAS ARRIVED  /  SHOOT IT DOWN!', 2.6);
    robotSay('Warning. Mothership approaching', 'mothership-warning');
    if (audioContext && !muted) for (let i = 0; i < 4; i++) setTimeout(() => playToneSweep(440, 880, .32, 'square', .05), i * 420);
    playToneSweep(40, 30, 2.4, 'sawtooth', .14);
  }
  const bossScreenX = lane => W / 2 + (lane - playerX / tracks[trackIndex].width) * W * .42;
  function bossAttackRoadX(lane) { return W / 2 + (lane * tracks[trackIndex].width - playerX) * W * .42; }
  function updateBoss(dt) {
    if (!boss) return;
    const k = clamp((time - boss.started) / 2.6, 0, 1), track = tracks[trackIndex];
    boss.size = Math.min(W, H) * .26; boss.hitFlash = Math.max(0, boss.hitFlash - dt * 4);
    if (boss.dying) {
      const d = (time - boss.dying) / 2.4;
      boss.y += dt * H * .12; boss.angle = (boss.angle || 0) + dt * (1 + d * 4);
      if (Math.random() < dt * 9) megaBlasts.push({ x: boss.x + (Math.random() - .5) * boss.size * 1.6, y: boss.y + (Math.random() - .5) * boss.size * .4, started: time, duration: .9, color: ['#ff4eb8', '#ffd35a', '#7dfcff'][Math.floor(Math.random() * 3)], seed: Math.floor(Math.random() * 999) });
      for (let n = 0; n < 4; n++) smoke.push({ x: boss.x + (Math.random() - .5) * boss.size, y: boss.y, r: boss.size * (.08 + Math.random() * .1), vx: (Math.random() - .5) * 60, vy: -40 - Math.random() * 60, life: 1.4, max: 1.6, fire: Math.random() < .4 });
      if (Math.random() < dt * 6) { playExplosionSound(1.4); shake = Math.max(shake, 1.2); }
      if (d >= 1) {
        megaBlasts.push({ x: boss.x, y: boss.y, started: time, duration: 2.2, color: '#ff4eb8', seed: 99 }); megaBlasts.push({ x: boss.x, y: boss.y, started: time + .2, duration: 2, color: '#ddff46', seed: 42 });
        screenFlash = 1; shake = 3; playExplosionSound(3); playToneSweep(60, 14, 2.4, 'sawtooth', .24); playNoiseBurst(2.6, .34, 1600, 30);
        boss = null; document.body.classList.remove('boss');
        for (let i = 0; i < 2 + Math.floor(trackIndex / 3); i++) ufoRespawns.push({ at: time + 4 + i * 2, slot: i });
      }
      return;
    }
    // Hover, weaving across the sky.
    boss.lane = Math.sin((time - boss.started) * .55) * .55;
    boss.x = clamp(lerp(W / 2, bossScreenX(boss.lane), k), boss.size * 1.05, W - boss.size * 1.05);
    boss.y = lerp(-H * .3, H * (H < 520 ? .4 : .31), 1 - Math.pow(1 - k, 3)) + Math.sin(time * 1.7) * H * .015;
    if (time >= boss.nextAttack && time > boss.arrived) {
      const enraged = boss.hp < BOSS_HP / 2, lanePlayer = playerX / track.width;
      if (boss.pattern % 2 === 0) {
        // Laser: telegraph the player's lane, then fire a thick beam down into it.
        bossAttacks.push({ type: 'laser', lane: clamp(lanePlayer, -.85, .85), warnUntil: time + (enraged ? .75 : 1), until: time + (enraged ? 1.35 : 1.6), hit: false });
        playToneSweep(300, 1400, .9, 'sawtooth', .04);
      } else {
        // Lightning: two or three bolts around the player.
        const bolts = enraged ? 3 : 2;
        for (let i = 0; i < bolts; i++) bossAttacks.push({ type: 'bolt', lane: clamp(lanePlayer + (i - (bolts - 1) / 2) * .42 + (Math.random() - .5) * .1, -.85, .85), warnUntil: time + .7 + i * .12, until: time + 1.05 + i * .12, hit: false, seed: Math.random() * 1000 });
        playNoiseBurst(.4, .05, 8000, 2000);
      }
      boss.pattern++; boss.nextAttack = time + (enraged ? 1.7 : 2.4);
    }
    for (const a of bossAttacks) {
      if (time >= a.warnUntil && !a.fired) {
        a.fired = true;
        if (a.type === 'laser') { playToneSweep(1600, 200, .6, 'sawtooth', .08); playNoiseBurst(.6, .14, 5000, 500); }
        else { playNoiseBurst(.35, .22, 9000, 400); playToneSweep(2400, 80, .3, 'square', .06); screenFlash = Math.max(screenFlash, .35); }
      }
      if (a.fired && !a.hit && time < a.until && jumpHeight < 105 && Math.abs(playerX - a.lane * track.width) < (a.type === 'laser' ? .2 : .16) * track.width) {
        a.hit = true; shake = Math.max(shake, .9); screenFlash = Math.max(screenFlash, .4);
        showMessage((a.type === 'laser' ? 'MOTHERSHIP LASER  /  ' : 'LIGHTNING STRIKE  /  ') + shieldText(a.type === 'laser' ? 16 : 12), 1);
        playImpactSound(1.1);
        if (damageShield(a.type === 'laser' ? 16 : 12)) return;
      }
    }
    bossAttacks = bossAttacks.filter(a => time < a.until);
  }
  function hitBoss(power) {
    boss.hp = Math.max(0, boss.hp - power); boss.hitFlash = 1; playImpactSound(.8);
    megaBlasts.push({ x: boss.x + (Math.random() - .5) * boss.size * .8, y: boss.y + boss.size * .05, started: time, duration: .45, color: '#ffd35a', seed: Math.floor(Math.random() * 999), scale: .16 });
    if (boss.hp <= 0) {
      boss.dying = time; bossAttacks = []; addCredits(200, 'MOTHERSHIP DOWN'); unlockAchievement('mothership');
      showCallout('MOTHERSHIP DESTROYED!', '#ddff46'); showMessage('LEGENDARY!  SHIELD + LASER RESTORED', 2.4);
      robotSay('Mothership destroyed. You are a legend', 'mothership-down');
      shield = 100; laserAmmo = laserCap(); laserCharge = 0; energy = 100;
    } else showMessage(`MOTHERSHIP HIT  /  ${Math.ceil(boss.hp / BOSS_HP * 100)}%`, .6);
  }
  function drawBoss() {
    if (!boss) return;
    const s = boss.size, hue = (time * 60) % 360;
    // Attack telegraphs and effects on the road.
    for (const a of bossAttacks) {
      const rx = bossAttackRoadX(a.lane), ry = H * .8;
      if (!a.fired) {
        cbMark(rx, ry, W * .05);
        const blink = Math.sin(time * 30) > 0 ? .55 : .25;
        ctx.save(); ctx.globalAlpha = blink; ctx.fillStyle = a.type === 'laser' ? '#ff2d55' : '#9fe8ff';
        ctx.beginPath(); ctx.ellipse(rx, ry, W * (a.type === 'laser' ? .085 : .06), H * .03, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = blink * .5; ctx.fillRect(rx - 2, boss.y, 4, ry - boss.y); ctx.restore();
      } else {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        if (a.type === 'laser') {
          const wob = Math.sin(time * 50) * 3;
          for (const [w, c] of /** @type {[number, string][]} */ ([[W * .07, '#ff2d5588'], [W * .035, '#ff7a90'], [W * .012, '#ffffff']])) {
            ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(boss.x - w * .3, boss.y + s * .12); ctx.lineTo(boss.x + w * .3, boss.y + s * .12); ctx.lineTo(rx + w + wob, ry); ctx.lineTo(rx - w + wob, ry); ctx.fill();
          }
        } else {
          for (let strand = 0; strand < 2; strand++) {
            ctx.beginPath(); ctx.moveTo(boss.x + (a.lane - boss.lane) * s * .3, boss.y + s * .12);
            const steps = 9;
            for (let i = 1; i <= steps; i++) {
              const t = i / steps, jitter = i === steps ? 0 : (Math.random() - .5) * W * .06;
              ctx.lineTo(lerp(boss.x, rx, t) + jitter, lerp(boss.y + s * .12, ry, t));
            }
            ctx.strokeStyle = strand ? '#ffffff' : '#7dfcff'; ctx.lineWidth = strand ? 2 : 7; ctx.shadowColor = '#7dfcff'; ctx.shadowBlur = 25; ctx.stroke();
          }
          ctx.fillStyle = '#c9f7ff'; ctx.globalAlpha = .7; ctx.beginPath(); ctx.ellipse(rx, ry, W * .07, H * .035, 0, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    }
    // The mothership itself.
    ctx.save(); ctx.translate(boss.x, boss.y); ctx.rotate(boss.angle || Math.sin(time * 1.2) * .04);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .25;
    const beam = ctx.createLinearGradient(0, 0, 0, H * .7); beam.addColorStop(0, `hsla(${hue},100%,70%,.6)`); beam.addColorStop(1, 'hsla(0,0%,0%,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(-s * .25, s * .1); ctx.lineTo(s * .25, s * .1); ctx.lineTo(s * .9, H * .7); ctx.lineTo(-s * .9, H * .7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.shadowColor = boss.hitFlash > 0 ? '#ffffff' : '#ff4eb8'; ctx.shadowBlur = 40;
    ctx.beginPath(); ctx.ellipse(0, 0, s, s * .24, 0, 0, TAU); ctx.fillStyle = boss.hitFlash > .5 ? '#ffffff' : '#1d1734'; ctx.fill();
    ctx.lineWidth = s * .025; ctx.strokeStyle = '#ff4eb8'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, s * .06, s * .72, s * .1, 0, 0, Math.PI); ctx.fillStyle = '#2d2350'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -s * .1, s * .38, s * .24, 0, Math.PI, TAU); ctx.fillStyle = '#9fe8ff'; ctx.fill(); ctx.strokeStyle = '#e8ffff'; ctx.lineWidth = s * .012; ctx.stroke();
    ctx.shadowBlur = 0;
    // Alien silhouette in the dome.
    ctx.fillStyle = '#1b3d2a'; ctx.beginPath(); ctx.ellipse(0, -s * .2, s * .07, s * .085, 0, 0, TAU); ctx.fill(); ctx.fillRect(-s * .05, -s * .13, s * .1, s * .06);
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(-s * .028, -s * .2, s * .022, s * .012, .4, 0, TAU); ctx.ellipse(s * .028, -s * .2, s * .022, s * .012, -.4, 0, TAU); ctx.fill();
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2 + time * 1.5, lx = Math.cos(a) * s * .86, ly = Math.sin(a) * s * .17;
      if (Math.sin(a) < -.2) continue;
      ctx.fillStyle = (i + Math.floor(time * 8)) % 3 ? `hsl(${(hue + i * 25) % 360},100%,65%)` : '#fff5a0';
      ctx.beginPath(); ctx.arc(lx, ly, s * .03, 0, TAU); ctx.fill();
    }
    for (const side of [-1, 1]) { ctx.fillStyle = '#ff2d55'; ctx.fillRect(side * s * .55 - s * .03, s * .12, s * .06, s * .07); }
    ctx.restore();
    if (!boss.dying) {
      // Health bar floating above the mothership.
      const bw = s * 1.3, bx = boss.x - bw / 2, by = boss.y - s * .5;
      ctx.save(); ctx.fillStyle = '#09091acc'; ctx.fillRect(bx - 3, by - 15, bw + 6, 24);
      ctx.fillStyle = '#ffffff22'; ctx.fillRect(bx, by, bw, 6);
      const hp = ctx.createLinearGradient(bx, 0, bx + bw, 0); hp.addColorStop(0, '#ff2d55'); hp.addColorStop(.6, '#ff4eb8'); hp.addColorStop(1, '#ffb347');
      ctx.fillStyle = hp; ctx.shadowColor = '#ff2d55'; ctx.shadowBlur = 12; ctx.fillRect(bx, by, bw * boss.hp / BOSS_HP, 6);
      ctx.shadowBlur = 0; ctx.fillStyle = '#ff8aa2'; ctx.font = `${Math.max(11, s * .055)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center';
      ctx.fillText(`☠ MOTHERSHIP  ${Math.ceil(boss.hp / BOSS_HP * 100)}%`, boss.x, by - 4); ctx.restore();
    }
  }
  // Lasers fired at the mothership: from the racer's nose (also mid-jump) onto the hull, with an impact flare.
  function drawBossBeams() {
    const shots = laserShots.filter(shot => shot.screen);
    if (!shots.length || !boss) return;
    const shipWidth = Math.min(W * .074, 110), startX = W * .5 + steerVisual * 12, startY = H * .79 - jumpHeight - shipWidth * .76;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const shot of shots) {
      const x = boss.x + shot.offset * boss.size, y = boss.y + boss.size * .08, alpha = clamp(1 - (time - shot.started) / shot.duration, 0, 1);
      ctx.globalAlpha = alpha;
      if (shot.mega) { const hue = (time * 720) % 360; line(startX, startY, x, y, `hsl(${hue},100%,60%)`, 24); line(startX, startY, x, y, `hsl(${(hue + 120) % 360},100%,65%)`, 11); }
      else { line(startX, startY, x, y, shot.color, 10); line(startX, startY, x, y, shot.color, 5); }
      line(startX, startY, x, y, '#ffffff', shot.mega ? 5 : 2.4);
      const flare = ctx.createRadialGradient(x, y, 1, x, y, boss.size * .22);
      flare.addColorStop(0, '#ffffff'); flare.addColorStop(.3, shot.color); flare.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = flare; ctx.beginPath(); ctx.arc(x, y, boss.size * .22, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(startX, startY, 5 + alpha * 4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawCrashLayer() {
    ctx.save();
    for (const p of smoke) {
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a * (p.fire ? .85 : .5); ctx.fillStyle = p.fire && a > .7 ? '#ff9a3d' : '#7d768c';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const u of crashingUfos) {
      if (u.kind === 'racer') drawShip(u.x, u.y, u.size, Math.sin(time * 38) > 0 ? '#ffffff' : u.color, '#1d1828', 0, false, false, false, u.angle);
      else { ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.angle); ctx.shadowColor = u.color; ctx.shadowBlur = 20; drawUfoShape(u.size, Math.sin(time * 38) > 0 ? '#ffffff' : u.color); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { ctx.globalAlpha = .8; ctx.fillStyle = i % 2 ? '#ffd35a' : '#ff6b2e'; ctx.beginPath(); ctx.arc(u.x + (Math.random() - .5) * u.size, u.y + (Math.random() - .5) * u.size * .4, u.size * .06, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    for (const b of megaBlasts) {
      const k = clamp((time - b.started) / b.duration, 0, 1), R = Math.max(W, H) * (.15 + Math.pow(k, .45) * .75) * (b.scale || 1);
      ctx.save(); ctx.translate(b.x, b.y); ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1 - k;
      const core = ctx.createRadialGradient(0, 0, 1, 0, 0, R * .7);
      core.addColorStop(0, '#ffffff'); core.addColorStop(.18, '#fff18b'); core.addColorStop(.45, '#ff8a2e'); core.addColorStop(.75, b.color + '99'); core.addColorStop(1, b.color + '00');
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, R * .7, 0, TAU); ctx.fill();
      for (const [ring, color, width] of [[1, '#ffffff', 10], [.8, b.color, 22], [.6, '#ff4eb8', 14]]) {
        ctx.beginPath(); ctx.arc(0, 0, R * ring, 0, TAU); ctx.strokeStyle = color; ctx.lineWidth = width * (1 - k) + 1; ctx.stroke();
      }
      for (let i = 0; i < 28; i++) {
        const angle = i / 28 * TAU + b.seed, reach = R * (.35 + random(b.seed + i) * .8);
        line(Math.cos(angle) * R * .1, Math.sin(angle) * R * .1, Math.cos(angle) * reach, Math.sin(angle) * reach, i % 3 ? '#fff3a1' : b.color, (1 - k) * 6 + 1);
        ctx.fillStyle = i % 2 ? '#ffe27a' : b.color; ctx.save(); ctx.translate(Math.cos(angle) * reach * 1.1, Math.sin(angle) * reach * 1.1); ctx.rotate(angle + k * 8);
        ctx.fillRect(-R * .012, -R * .006, R * .024, R * .012); ctx.restore();
      }
      ctx.restore();
    }
    drawBoss(); drawBossBeams();
    if (callout) {
      const k = (time - callout.started) / 1.9;
      if (k >= 1) callout = null;
      else {
        const pop = k < .12 ? 1.7 - k / .12 * .7 : 1, size = Math.min(W * .085, 86) * pop;
        ctx.save(); ctx.globalAlpha = k > .75 ? (1 - k) / .25 : 1; ctx.translate(W / 2, H * .38); ctx.rotate(-.06);
        ctx.font = `italic 900 ${size}px 'Barlow Condensed', Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = size * .14; ctx.strokeStyle = '#09091a'; ctx.strokeText(callout.text, 0, 0, W * .92);
        ctx.shadowColor = callout.color; ctx.shadowBlur = 30; ctx.fillStyle = callout.color; ctx.fillText(callout.text, 0, 0, W * .92);
        ctx.shadowBlur = 0; ctx.fillStyle = '#ffffff'; ctx.globalAlpha *= .55; ctx.fillText(callout.text, 0, -size * .05, W * .92); ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawUfo(s, ufo) {
    const a = s.p1, b = s.p2, f = mod(ufo.distance, SEG) / SEG, width = lerp(a.w, b.w, f);
    const arrive = ufo.spawnedAt > 0 ? clamp((time - ufo.spawnedAt) / 1.2, 0, 1) : 1;
    const x = lerp(a.x, b.x, f) + width * ufo.lane, roadY = lerp(a.y, b.y, f), size = width * .17, y = roadY - width * .43 - (1 - arrive) * (1 - arrive) * H * .6;
    if (size < 2) return;
    ufo.screen = { x, y, size, at: time };
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .82; ctx.shadowColor = ufo.color; ctx.shadowBlur = Math.min(25, size * .55);
    ctx.globalAlpha = .12; polygon([[-size * .4, size * .12], [-size * 1.8, size * 2.3], [size * 1.8, size * 2.3], [size * .4, size * .12]], ufo.color);
    ctx.globalAlpha = .94 * arrive;
    drawUfoShape(size, ufo.color);
    ctx.restore();
  }
  function drawBomb(s, bomb, t) {
    const a = s.p1, b = s.p2, worldPosition = mod(bomb.distance, LENGTH), f = worldPosition % SEG / SEG, width = lerp(a.w, b.w, f);
    const x = lerp(a.x, b.x, f) + width * bomb.lane, roadY = lerp(a.y, b.y, f), fall = clamp((time - bomb.droppedAt) / bomb.fallTime, 0, 1);
    const size = width * (.075 + fall * .025), y = roadY - (1 - fall) * width * .62;
    if (size < 1.5) return;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .7 + Math.sin(time * 18 + bomb.seed) * .2; ctx.shadowColor = bomb.color; ctx.shadowBlur = Math.min(24, size * .7);
    if (bomb.landed) { ctx.beginPath(); ctx.ellipse(0, size * .2, size * 1.8, size * .55, 0, 0, TAU); ctx.strokeStyle = '#ff6d3f'; ctx.lineWidth = Math.max(1, size * .06); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 0, size * .66, 0, TAU); ctx.fillStyle = '#292435'; ctx.fill(); ctx.strokeStyle = bomb.color; ctx.lineWidth = Math.max(1, size * .11); ctx.stroke();
    line(0, -size * .55, size * .2, -size * .95, '#fff2a1', Math.max(1, size * .08));
    ctx.fillStyle = '#fff1a0'; ctx.beginPath(); ctx.arc(size * .23, -size, Math.max(1, size * .09), 0, TAU); ctx.fill();
    ctx.restore();
    if (bomb.landed) cbMark(x, roadY, Math.max(10, size * 1.6));
  }
  // Halloween: the saucers become flying jack-o'-lanterns.
  function drawPumpkin(size) {
    const r = size * .62;
    ctx.fillStyle = '#ff7a1a'; ctx.strokeStyle = '#a83c00'; ctx.lineWidth = Math.max(1, size * .04);
    for (const dx of [-.45, .45, 0]) { ctx.beginPath(); ctx.ellipse(dx * r, 0, r * .62, r * .8, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#3f7a1a'; ctx.fillRect(-r * .08, -r * 1.05, r * .16, r * .3);
    ctx.fillStyle = Math.sin(time * 9) > -.6 ? '#ffe36b' : '#ffb347';
    const tri = (x, y, s, up) => { ctx.beginPath(); ctx.moveTo(x - s, y + (up ? s * .7 : -s * .7)); ctx.lineTo(x + s, y + (up ? s * .7 : -s * .7)); ctx.lineTo(x, y + (up ? -s * .7 : s * .7)); ctx.fill(); };
    tri(-r * .32, -r * .18, r * .17, true); tri(r * .32, -r * .18, r * .17, true);
    ctx.beginPath(); ctx.moveTo(-r * .5, r * .2); for (let i = 0; i <= 6; i++) ctx.lineTo(-r * .5 + i * r / 6, r * (i % 2 ? .45 : .28)); ctx.lineTo(r * .5, r * .2); ctx.quadraticCurveTo(0, r * .62, -r * .5, r * .2); ctx.fill();
  }
  // ==== Circuit unlocks, game modes, lifetime race stats.
  // ---- Campaign: circuit n+1 unlocks with a podium (top 3) on circuit n.
  const trackLocked = i => i >= (profile.unlocked || 1);
  function renderLock() {
    const locked = trackLocked(trackIndex), el = $('track-lock');
    document.body.classList.toggle('track-locked', locked);
    if (el) el.textContent = locked ? `🔒 LOCKED — FINISH TOP 3 ON ${tracks[trackIndex - 1].name} TO UNLOCK` : `CIRCUITS UNLOCKED: ${Math.min(profile.unlocked || 1, tracks.length)}/${tracks.length}`;
    renderStartButton();
  }
  function showLockedHint() { const el = $('track-lock'); if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }
  // ---- Game modes: RACE (grand prix), TIME TRIAL (alone against the clock) and ENDLESS (boss after boss).
  let trialRun = false;
  // ---- Lifetime statistics.
  function recordRaceStats(finished) {
    const st = profile.stats;
    st.races = (st.races || 0) + 1; st.km = (st.km || 0) + distance / BASE_LENGTH * KM_PER_LAP; mission('km', distance / BASE_LENGTH * KM_PER_LAP);
    st.perTrack = st.perTrack || {}; st.perTrack[trackIndex] = (st.perTrack[trackIndex] || 0) + 1;
    if (finished && !trialRun) { if (rank === 1) st.wins = (st.wins || 0) + 1; if (rank <= 3) st.podiums = (st.podiums || 0) + 1; }
    saveProfile();
  }
  const GAME_MODES = { race: 'GRAND PRIX', cup: 'CHAMPIONSHIP', trial: 'TIME TRIAL', survival: 'SURVIVAL', endless: 'ENDLESS BOSSES', knockout: 'KNOCK-OUT', checkpoint: 'CHECKPOINT RUSH', escape: 'BLACK HOLE ESCAPE' };
  const gameMode = () => GAME_MODES[settings.gameMode] ? settings.gameMode : 'race';
  function renderGameMode() {
    document.body.classList.toggle('mode-cup', gameMode() === 'cup'); document.body.classList.toggle('mode-trial', gameMode() === 'trial'); document.body.classList.toggle('mode-endless', gameMode() === 'endless');
    const best = profile.stats.trial && profile.stats.trial[trackIndex];
    if ($('mode-info')) $('mode-info').textContent = gameMode() === 'trial' ? `NO RIVALS, NO UFOS · BEST ${best ? formatTime(best) : '— —:—'}` : gameMode() === 'endless' ? `BOSS AFTER BOSS UNTIL YOU FALL · RECORD ${profile.stats.endlessBest || 0} WAVES` : gameMode() === 'survival' ? `ENDLESS TRACK, FASTER EVERY 30 S · RECORD ${(profile.stats.survivalBest || 0).toFixed(1)} KM` : gameMode() === 'knockout' ? `${LAP_COUNT} LAPS · THE BACK OF THE FIELD IS OUT AFTER EVERY LAP · WINS ${profile.stats.koWins || 0}` : gameMode() === 'checkpoint' ? `BEAT THE CLOCK · EVERY GATE ADDS TIME · RECORD ${(profile.stats.cpBest || {})[trackIndex] || 0} CHECKPOINTS` : gameMode() === 'escape' ? `OUTRUN THE BLACK HOLE · THE TRACK GETS WILDER · RECORD ${(profile.stats.escapeBest || 0).toFixed(1)} KM` : gameMode() === 'cup' ? `4 RACES · F1 POINTS · ${cupTracks().map(i => tracks[i].name).join(' → ')}` : `${PILOT_COUNT} PILOTS · ${LAP_COUNT} LAPS · WIN TO FACE THE INVASION`;
    renderLock();
  }
  // ---- Championship: four circuits in a row, F1 points for every pilot, standings after each race, a ceremony at the end.
  const CUP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], CUP_RACES = 4;
  const CALLSIGNS = ['ACE', 'NOVA', 'RIOT', 'ZED', 'KAI', 'LUX', 'ONYX', 'JINX', 'ROOK', 'VOLT', 'HEX', 'ZORA', 'DASH', 'PIKE', 'ECHO', 'MAKO', 'RUNE', 'SKYE', 'FURY', 'IVO', 'NEXA', 'BOLT', 'KIRA', 'TANK', 'WREN', 'ORYX'];
  let cup = null;
  function cupTracks() {
    const pool = tracks.map((_, i) => i).filter(i => !trackLocked(i)), start = Math.max(0, pool.indexOf(trackIndex));
    return Array.from({ length: CUP_RACES }, (_, k) => pool[(start + k) % pool.length]);
  }
  const rivalName = (r, i) => r.nemesis ? r.nemesis.name : CALLSIGNS[i % CALLSIGNS.length];
  // Called by startRace: begins a new cup or moves on to the next round's circuit.
  function prepareCupRace() {
    if (!cup || cup.done) cup = { round: 0, tracks: cupTracks(), player: 0, rivals: [], names: [] };
    const next = cup.tracks[cup.round];
    if (next !== trackIndex) { trackIndex = next; buildTrack(); selectTrack(0); }
  }
  function scoreCupRace() {
    // Finishing order: the player at their rank, rivals still running by distance, knocked-out rivals at the back.
    /** @type {any[]} */
    const order = rivals.map((r, i) => ({ i, r })).sort((a, b) => (b.r.alive - a.r.alive) || (b.r.distance - a.r.distance));
    order.splice(rank - 1, 0, { player: true });
    order.forEach((e, pos) => {
      const pts = CUP_POINTS[pos] || 0;
      if (e.player) cup.player += pts; else { cup.rivals[e.i] = (cup.rivals[e.i] || 0) + pts; cup.names[e.i] = rivalName(e.r, e.i); }
    });
    cup.round++; cup.done = cup.round >= CUP_RACES;
    const table = [{ name: 'YOU', pts: cup.player, you: true }, ...cup.rivals.map((pts, i) => ({ name: cup.names[i], pts: pts || 0 })).filter(e => e.name)]
      .sort((a, b) => b.pts - a.pts || (b.you ? 1 : 0) - (a.you ? 1 : 0));
    const place = table.findIndex(e => e.you) + 1;
    return { table, place };
  }
  function showCupResults() {
    const { table, place } = scoreCupRace();
    $('result-eyebrow').textContent = `CHAMPIONSHIP · RACE ${cup.round}/${CUP_RACES}`;
    const rows = table.slice(0, 5); if (place > 5) rows.push(table[place - 1]);
    $('cup-standings').innerHTML = `<b>${cup.done ? 'FINAL STANDINGS' : 'CUP STANDINGS'}</b>` + rows.map(e => `<div class="${e.you ? 'you' : ''}"><span>${table.indexOf(e) + 1}. ${e.name}</span><em>${e.pts} PTS</em></div>`).join('');
    $('cup-standings').classList.remove('hidden');
    const again = $('again').firstElementChild; if (again) again.textContent = cup.done ? 'NEW CHAMPIONSHIP' : `NEXT: ${tracks[cup.tracks[cup.round]].name}`;
    invasionArmed = false;
    if (cup.done) {
      const bonus = [600, 300, 150][place - 1] || 0;
      $('result-title').textContent = place === 1 ? 'CHAMPION!' : `CUP P${place}.`;
      if (bonus) addCredits(bonus, `CUP P${place}`);
      $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
      if (place === 1) { unlockAchievement('cup'); mission('cup'); showCallout('🏆 CHAMPION!', '#ffd35a'); launchConfetti(); playFanfare(); robotSay('Congratulations', 'congratulations'); }
      profile.stats.cups = (profile.stats.cups || 0) + (place === 1 ? 1 : 0); saveProfile();
    }
  }
  // ---- Survival: no finish line, a new level every 30 s (faster rivals, more UFOs, higher top speed) until the ship is gone.
  let survival = null;
  const SURVIVAL_LEVEL_TIME = 30;
  function updateSurvival(track) {
    if (!survival || mode !== 'racing') return;
    if (elapsed >= survival.level * SURVIVAL_LEVEL_TIME) {
      survival.level++; mission('survival', survival.level);
      for (const r of rivals) r.speed *= 1.05;
      if (ufos.length < 6) ufos.push(makeUfo(ufos.length, ufos.length, time));
      showCallout(`LEVEL ${survival.level}`, '#ff9b2e'); showMessage('FASTER RIVALS  ·  MORE UFOS', 1.6); playToneSweep(300, 1500, .5, 'sawtooth', .05);
    }
    // Rivals left far behind come back ahead, so the track never empties.
    for (const r of rivals) if (r.alive && r.distance < distance - 9000) { r.distance = distance + 14000 + random(r.seed + Math.floor(time)) * 12000; r.hull = rivalHullMax(r); }
    for (const r of rivals) if (!r.alive && !r.dying && random(Math.floor(time * 2) + r.seed) < .002) { Object.assign(r, { alive: true, distance: distance + 20000, hull: rivalHullMax(r) }); }
  }
  function finishSurvival() {
    const km = distance / BASE_LENGTH * KM_PER_LAP, best = profile.stats.survivalBest || 0, record = km > best;
    if (record) profile.stats.survivalBest = km;
    saveProfile(); addCredits(survival.level * 25, `SURVIVAL LEVEL ${survival.level}`);
    mode = 'finished'; invasionArmed = false;
    $('result-eyebrow').textContent = `SURVIVAL / ${tracks[trackIndex].name}`; $('result-title').textContent = record ? 'NEW RECORD!' : 'GAME OVER.';
    $('result-position').textContent = String(survival.level).padStart(2, '0'); $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = `${km.toFixed(1)} KM`;
    $('result-record').textContent = record ? `✦ ${km.toFixed(1)} KM · LEVEL ${survival.level} — NEW RECORD` : `${km.toFixed(1)} KM · LEVEL ${survival.level}  ·  RECORD ${best.toFixed(1)} KM`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    $('results').classList.remove('hidden');
  }
  // ==== Daily challenge and streak.
  // ---- Daily challenge: one goal per calendar day (same for everyone), bonus credits and a day streak.
  let raceStats = { ufos: 0, rivals: 0, cats: 0, boost: 0, lives: 0 };
  const DAILY_GOALS = [
    { id: 'win', text: t => `WIN ${t}`, check: () => rank === 1 },
    { id: 'noboost', text: t => `TOP 3 ON ${t} WITHOUT BOOSTING`, check: () => rank <= 3 && raceStats.boost === 0 },
    { id: 'ufos', n: [6, 12], text: (t, n) => `SHOOT DOWN ${n} UFOs ON ${t}`, check: n => raceStats.ufos >= n },
    { id: 'rivals', n: [8, 16], text: (t, n) => `DESTROY ${n} RIVALS ON ${t}`, check: n => raceStats.rivals >= n },
    { id: 'flawless', text: t => `FINISH ${t} WITHOUT LOSING A LIFE`, check: () => raceStats.lives === 0 },
    { id: 'cats', n: [3, 6], text: (t, n) => `POP ${n} CATS ON ${t}`, check: n => raceStats.cats >= n },
    { id: 'podium', text: t => `PODIUM ON ${t} ON HARD`, check: () => rank <= 3 && settings.difficulty === 'hard' },
  ];
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function dailyChallenge(key = dayKey()) {
    let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    // The circuit is fixed the first time the day's challenge is shown, so unlocking a circuit mid-day cannot move it.
    if (!profile.daily.pick || profile.daily.pick.key !== key) { profile.daily.pick = { key, track: (h >>> 8) % Math.max(1, Math.min(profile.unlocked || 1, tracks.length)) }; saveProfile(); }
    const goal = DAILY_GOALS[h % DAILY_GOALS.length], track = profile.daily.pick.track;
    const n = goal.n ? goal.n[0] + (h >>> 16) % (goal.n[1] - goal.n[0] + 1) : 0;
    return { key, goal, track, n, text: goal.text(tracks[track].name, n) };
  }
  profile.daily = Object.assign({ done: '', last: '', streak: 0 }, profile.daily);
  const dailyReward = () => 300 + 50 * Math.min(10, profile.daily.streak);
  function renderDaily() {
    const d = dailyChallenge(), done = profile.daily.done === d.key, el = $('daily'); if (!el) return;
    el.classList.toggle('done', done);
    $('daily-text').textContent = done ? `✓ DONE — ${d.text}` : d.text;
    $('daily-meta').textContent = `${done ? 'COME BACK TOMORROW' : `REWARD ${dailyReward()} CR`}  ·  🔥 STREAK ${profile.daily.streak}`;
  }
  function checkDaily() {
    const d = dailyChallenge();
    if (gameMode() !== 'race' || trackIndex !== d.track || profile.daily.done === d.key || !d.goal.check(d.n)) return;
    const yesterday = dayKey(new Date(Date.now() - 864e5));
    profile.daily.streak = profile.daily.last === yesterday ? profile.daily.streak + 1 : 1;
    profile.daily.last = d.key; profile.daily.done = d.key; saveProfile();
    addCredits(dailyReward() - 50, 'DAILY CHALLENGE');
    // Append, so an unlock or lap-record message on the same results card stays visible.
    const daily = `📅 DAILY CHALLENGE COMPLETE!  🔥 ${profile.daily.streak}-DAY STREAK`, prev = $('result-record').textContent;
    $('result-record').textContent = prev ? `${prev}  ·  ${daily}` : daily;
    renderDaily();
  }
  // ---- Weekly missions: three per calendar week (same for everyone), progress counts across all races and modes.
  const MISSIONS = [
    { id: 'missile', n: [2, 4], reward: 500, text: n => `DESTROY ${n} RIVALS WITH MISSILES` },
    { id: 'drift', n: [20, 40], reward: 400, text: n => `DRIFT FOR ${n} SECONDS IN TOTAL` },
    { id: 'shortcut', n: [2, 4], reward: 450, text: n => `TAKE ${n} SHORTCUTS` },
    { id: 'ufos', n: [15, 30], reward: 400, text: n => `SHOOT DOWN ${n} UFOs` },
    { id: 'podium', n: [3, 5], reward: 500, text: n => `FINISH ON THE PODIUM ${n} TIMES` },
    { id: 'slip', n: [5, 10], reward: 350, text: n => `CATCH ${n} SLIPSTREAMS` },
    { id: 'nemesis', n: [2, 4], reward: 600, text: n => `TAKE DOWN ${n} NEMESES` },
    { id: 'km', n: [60, 120], reward: 400, text: n => `RACE ${n} KM` },
    { id: 'survival', n: [3, 5], reward: 600, max: true, text: n => `REACH LEVEL ${n} IN SURVIVAL` },
    { id: 'cup', n: [1, 1], reward: 800, text: () => 'WIN A CHAMPIONSHIP' },
  ];
  const MISSION_BONUS = 500;
  // ISO week, e.g. 2026-W46.
  function weekKey(d = new Date()) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
    const year = t.getUTCFullYear(), week = Math.ceil(((t.getTime() - Date.UTC(year, 0, 1)) / 864e5 + 1) / 7);
    return `${year}-W${String(week).padStart(2, '0')}`;
  }
  function weeklyMissions(key = weekKey()) {
    let h = 2166136261; for (const c of key + 'missions') h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    const pool = [...MISSIONS], picked = [];
    for (let i = 0; i < 3; i++) { const m = pool.splice((h >>> (i * 5)) % pool.length, 1)[0]; picked.push({ ...m, target: m.n[0] + (h >>> (i * 3 + 16)) % (m.n[1] - m.n[0] + 1) }); }
    return picked;
  }
  function weeklyState() {
    const key = weekKey();
    if (!profile.weekly || profile.weekly.key !== key) { profile.weekly = { key, progress: {}, done: {}, bonus: false }; saveProfile(); }
    return profile.weekly;
  }
  function mission(id, amount = 1) {
    const st = weeklyState(), m = weeklyMissions(st.key).find(x => x.id === id);
    if (!m || st.done[id]) return;
    st.progress[id] = m.max ? Math.max(st.progress[id] || 0, amount) : (st.progress[id] || 0) + amount;
    if (st.progress[id] >= m.target) {
      st.done[id] = Date.now(); addCredits(m.reward, 'MISSION'); showCallout('🎯 MISSION COMPLETE', '#ffd35a'); showMessage(m.text(m.target), 1.6);
      if (!st.bonus && weeklyMissions(st.key).every(x => st.done[x.id])) { st.bonus = true; addCredits(MISSION_BONUS, 'ALL MISSIONS'); }
    }
    saveProfile(); renderMissionsButton();
  }
  function renderMissionsButton() {
    const st = weeklyState(), list = weeklyMissions(st.key), done = list.filter(m => st.done[m.id]).length;
    if ($('open-missions')) $('open-missions').textContent = `🎯 WEEKLY MISSIONS ${done}/3 ›`;
  }
  function renderMissions() {
    const st = weeklyState(), list = weeklyMissions(st.key);
    const now = new Date(), daysLeft = (7 - ((now.getDay() + 6) % 7)) || 7;
    $('missions-week').textContent = `WEEK ${st.key.split('-W')[1]}  ·  RESETS IN ${daysLeft} ${daysLeft === 1 ? 'DAY' : 'DAYS'}`;
    $('missions-list').innerHTML = list.map(m => {
      const p = Math.min(m.target, Math.floor(st.progress[m.id] || 0)), ok = !!st.done[m.id];
      return `<div class="mission ${ok ? 'done' : ''}"><b>${ok ? '✓ ' : ''}${m.text(m.target)}</b><span class="mission-bar"><i style="width:${p / m.target * 100}%"></i></span><small>${p} / ${m.target}  ·  ${m.reward} CR</small></div>`;
    }).join('') + `<p class="mission-bonus ${st.bonus ? 'done' : ''}">ALL THREE: +${MISSION_BONUS} CR BONUS</p>`;
  }
  // ==== Race start/pause/garage, lasers, wrecks, lives, results.
  function startRace() {
    if (!downloadsReady()) return; // Enter key or gamepad while the start button still waits for the downloads
    resetCatChaos();
    if (gameMode() === 'endless' && !customRun) { startEndless(); return; }
    if (gameMode() === 'cup' && !customRun) prepareCupRace(); else cup = null;
    if (!customRun && !licTest && trackLocked(trackIndex)) { renderLock(); playToneSweep(220, 120, .25, 'square', .05); showLockedHint(); return; }
    if (!licTest && cutsceneDue()) { startIntro(); return; } // a cutscene before each of the first races (see 30-dj-mofi.js)
    mode = 'countdown'; position = 0; distance = 0; playerX = 0; speed = 0; energy = 100; elapsed = 0; lap = 1; lapStart = 0;
    tubeInside = false; tubeBlend = 0; tubeRoll = 0; bankRoll = 0; flipRoll = 0; loopInside = false; loopGap = null; worm = null; photoFinish = null; finishPan = 0; forkSide = 0; skyAlt = 0; sky = null; collapse = null; pit = null; resetTrackBoss(); mech = null; craters = []; mechNextAt = 0; zeroAlt = 0; zeroV = 0; zeroG = null; teleportsUsed = new Set(); warpFx = null; hideRadio(); radioAt = -99; strikes = []; stormCharges = 0;
    laps = []; countdown = 3; rank = PILOT_COUNT; shield = 100; collisionCooldown = 0; wallCooldown = 0; lastPad = -1; hitHazards = new Set(); hitRamps = new Set(); particles = []; explosions = []; laserShots = []; enemyShots = []; bombs = []; laserAmmo = laserCap(); laserCharge = 0; laserCooldown = 0; jumpHeight = 0; jumpVelocity = 0; jumpBoostTimer = 0; screenFlash = 0; wreckBurst = null; shake = 0; boosting = false; boostLocked = false; launchGoTime = 0;
    const track = tracks[trackIndex];
    const lanes = [-.6, -.3, 0, .3, .6], colors = ['#ff46bc', '#ffda46', '#9d6aff', '#3dffa6', '#ff774b', '#66aaff', '#e3ff6c', '#ff795e', '#a7ff54', '#61baff', '#e874ff', '#ffcb4d', '#73f1ed', '#fc69a7', '#a2ff72', '#d0a3ff', '#ff8756', '#59d8ff', '#f4f067'];
    rivals = Array.from({ length: PILOT_COUNT - 1 }, (_, i) => ({ distance: 1400 + i * 760, x: lanes[i % lanes.length], lane: lanes[i % lanes.length], speed: (7800 + i * 92) * track.rivalPace * diff().pace * (mutator('ngplus') ? 1.08 : 1), color: colors[i % colors.length], seed: i, alive: true, hull: RIVAL_HULL, boosting: false, boostRemaining: 0, boostCooldown: .4 + random(i + 42) * 1.7, laserCooldown: .55 + random(i + 182) * 4.2 }));
    ufos = Array.from({ length: 2 + Math.floor(trackIndex / 3) }, (_, i) => makeUfo(i, i, -10));
    // Three named nemeses race at the front of the grid: tougher hulls, they hunt the player and talk trash.
    const nemesisPick = grandFinale ? [0, 1, 2, 3] : [0, 1, 2, 3].filter(i => i !== trackIndex % 4).slice(0, 3);
    nemesisPick.forEach((n, k) => { const r = rivals[rivals.length - 1 - k], def = NEMESES[n]; Object.assign(r, { nemesis: def, color: def.color, dark: def.dark, hull: NEMESIS_HULL, speed: r.speed * 1.04, tauntAt: -99 }); });
    if (gameMode() === 'trial') { rivals = []; ufos = []; rank = 1; }
    armFeud(); resetStunts(); $('result-style').classList.add('hidden');
    endlessRun = false; trialRun = gameMode() === 'trial'; survival = gameMode() === 'survival' ? { level: 1 } : null;
    knockout = gameMode() === 'knockout' && !customRun ? { out: 0 } : null; cpRun = gameMode() === 'checkpoint' && !customRun ? { left: CP_START, count: 0 } : null; document.body.classList.remove('ko-danger', 'cp-low');
    startEscape(); $('lap-total').textContent = survival || cpRun || escapeRun ? '∞' : String(LAP_COUNT).padStart(2, '0');
    crashingUfos = []; ufoRespawns = []; smoke = []; megaBlasts = []; confetti = []; callout = null; hyperTime = 0; hitGates = new Set(); power = {}; bubbleHits = 0; hitPowerups = new Set(); hitShortcuts = new Set(); blinkReadyAt = 0; rivalMissiles = []; missiles = []; mines = []; slip = 0; slipShown = false; drift = 0; driftTime = 0; ufoKills = 0; boss = null; bossAttacks = [];
    musicHold = 0; raceEarned = 0; raceXp = 0; lostLifeThisRace = false; raceStats = { ufos: 0, rivals: 0, cats: 0, boost: 0, lives: 0 }; weather = null; nextWeatherAt = time + 22 + Math.random() * 10; lives = startLives(); raceRespawnAt = 0; raceInvulnUntil = 0; clearFinale(); keys.clear(); resetGesture(); $('menu').classList.add('hidden'); $('results').classList.add('hidden'); $('pause-screen').classList.add('hidden');
    $('hud').classList.remove('hidden'); document.body.classList.add('racing'); document.body.classList.remove('paused', 'destroyed');
    $('result-tour').classList.add('hidden'); document.body.classList.remove('license-result');
    $('hud-track').textContent = grandFinale ? `👑 GRAND FINALE · ${tracks[trackIndex].name}` : customRun ? `${customTrack && customTrack.weekly ? `WEEKLY · WEEK ${customTrack.week}` : 'CUSTOM'} · ${tracks[trackIndex].name}` : (mirrored() ? '⇋ ' : '') + tracks[trackIndex].name; $('best-label').textContent = bestLap ? `BEST ${formatTime(bestLap)}` : 'BEST — —:—';
    resetProps(); beatStreak = 0; grind = null; grindCooldown = 0; grindTotal = 0; resetFocus(); lastStandUsed = false; resetEpochs(); $('result-bounty').classList.add('hidden'); applyTour(); applyLicense(); spawnWing(); startBet(); startSponsorRace(); $('result-sponsor').classList.add('hidden'); $('result-bet').classList.add('hidden'); $('result-mirror').classList.add('hidden'); $('result-wing').classList.add('hidden');
    $('result-eyebrow').textContent = 'NEON GRAND PRIX / RACE COMPLETE'; $('result-feud').classList.add('hidden'); $('cup-standings').classList.add('hidden'); $('story-new').classList.add('hidden'); cancelClip(); advanceTrack = false; if ($('again').firstElementChild) $('again').firstElementChild.textContent = 'RACE AGAIN';
    $('race-message').classList.remove('visible'); messageTime = 0;
    if (settings.steering === 'gyro' && !gyroListening) enableGyro();
    startRaceMusic(); primeSpeech(); calibrateTilt(); applyScreenSetting(true); updateHUD();
    if (!profile.tutorialDone && gameMode() === 'race' && !licTest) startTutorial(); else { tutorial = null; $('tutorial').classList.remove('visible'); }
    if (window.matchMedia?.('(pointer: coarse)').matches) { hintTime = 6; document.body.classList.add('hinting'); }
  }
  function pauseRace() {
    if (mode === 'racing' || mode === 'countdown' || mode === 'maze') {
      $('pause-screen').dataset.previous = mode; mode = 'paused'; keys.clear(); resetGesture();
      $('pause-screen').classList.remove('hidden'); document.body.classList.add('paused');
    } else if (mode === 'paused') {
      mode = $('pause-screen').dataset.previous || 'racing'; $('pause-screen').classList.add('hidden'); document.body.classList.remove('paused'); calibrateTilt();
    }
  }
  function garage() {
    abandonBet(); abandonSponsor(); resetEpochs(); escapeRun = null; curveWarp = 1; document.body.classList.remove('hole-near'); renderGameMode(); renderTalentButton(); renderMirror(); renderWeekly();
    grandFinale = false; tourRun = false; licTest = null; licRun = null; $('lic-goal').classList.add('hidden'); wing = null; $('wing-order').classList.add('hidden');
    if (customRun) { customRun = false; buildTrack(); selectTrack(0); }
    if (tutorial) { tutorial = null; $('tutorial').classList.remove('visible'); }
    tubeInside = false; tubeBlend = 0; tubeRoll = 0; bankRoll = 0; flipRoll = 0; loopInside = false; loopGap = null; worm = null; photoFinish = null; finishPan = 0; forkSide = 0; skyAlt = 0; sky = null; collapse = null; pit = null; resetTrackBoss(); mech = null; craters = []; mechNextAt = 0; zeroAlt = 0; zeroV = 0; zeroG = null; teleportsUsed = new Set(); warpFx = null; hideRadio(); radioAt = -99; strikes = []; stormCharges = 0;
    clearFinale(); cancelClip(); resetCatChaos(); mode = 'menu'; keys.clear(); resetGesture(); speed = 0; playerX = 0; jumpHeight = 0; jumpVelocity = 0; jumpBoostTimer = 0; boosting = false;
    explosions = []; laserShots = []; enemyShots = []; bombs = []; ufos = []; particles = []; screenFlash = 0;
    crashingUfos = []; ufoRespawns = []; smoke = []; megaBlasts = []; callout = null; hyperTime = 0; boss = null; bossAttacks = []; document.body.classList.remove('hyper', 'boss');
    $('menu').classList.remove('hidden'); ['hud', 'pause-screen', 'results'].forEach(id => $(id).classList.add('hidden'));
    document.body.classList.remove('racing', 'paused', 'boosting', 'critical', 'destroyed', 'hinting', 'license-result'); hintTime = 0;
  }
  function fireLaser() {
    if (tutorial) tutorial.fired = true;
    if (laserAmmo <= 0 && !hyper()) { laserCooldown = .5; showMessage('LASER CELLS RECHARGING', .7); return; }
    if (hitMechArm() || hitTrackBoss() || hitAsteroid()) return;
    const track = tracks[trackIndex];
    const prop = propTarget(track);
    if (prop) { if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24; shootProp(prop, track); return; }
    const reach = hyper() ? .6 : .32 * partStat('aim');
    const target = rivals.filter(r => r.alive && r.distance > distance + 1350 && r.distance < distance + (hyper() ? 26000 : 19000) && Math.abs(r.x * track.width - playerX) < track.width * reach)
      .sort((a, b) => a.distance - b.distance)[0];
    const shipScreenX = W * .5 + steerVisual * 12;
    if (boss && !boss.dying && time > boss.arrived - .6 && Math.abs(boss.x - shipScreenX) < boss.size * (hyper() ? 1.2 : .85)) {
      if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
      const offset = clamp((shipScreenX - boss.x) / boss.size, -.6, .6) * .5;
      laserShots.push({ screen: true, offset, color: track.second, mega: hyper(), started: time, duration: .32, x: boss.x + offset * boss.size, y: boss.y + boss.size * .08 });
      playLaserSound(); hitBoss(hyper() ? 3 : 1); return;
    }
    const ufoTarget = ufos.filter(u => time - u.spawnedAt > 1 && u.distance < distance + 19000 && Math.abs(u.lane * track.width - playerX) < track.width * (hyper() ? .62 : .34))
      .sort((a, b) => a.distance - b.distance)[0];
    if (ufoTarget && (!target || ufoTarget.distance < target.distance + 6000)) {
      if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
      laserShots.push({ distance: ufoTarget.distance, lane: ufoTarget.lane * track.width, air: true, color: track.second, mega: hyper(), started: time, duration: .2, x: W * .5, y: H * .79 });
      playLaserSound(); shootDownUfo(ufoTarget); return;
    }
    const lane = target ? target.x * track.width : clamp(playerX, -track.width * .85, track.width * .85);
    const targetDistance = target ? target.distance : distance + 9000;
    if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
    laserShots.push({ distance: targetDistance, lane, color: track.second, mega: hyper(), started: time, duration: hyper() ? .28 : .2, x: W * .5, y: H * .79 });
    playLaserSound();
    const extraBeams = (powerOn('multi') ? 2 : 0) + (ability() === 'twin' ? 1 : 0);
    if (target && extraBeams) {
      // Multi-laser and the TWIN machine: more beams fan out to the next rivals in a wide cone.
      const extra = rivals.filter(r => r !== target && r.alive && r.distance > distance + 1350 && r.distance < distance + 22000 && Math.abs(r.x * track.width - playerX) < track.width * .75)
        .sort((a, b) => a.distance - b.distance).slice(0, extraBeams);
      for (const r of extra) {
        laserShots.push({ distance: r.distance, lane: r.x * track.width, color: powerOn('multi') ? POWERUPS.multi.color : machines[shipIndex].color, started: time, duration: .2, x: W * .5, y: H * .79 });
        createExplosion(r.distance, r.x * track.width, r.color, r.hull > 1 ? .3 : .45); hitRival(r, 1);
      }
    }
    if (target && target.bubbleUntil > time && !hyper()) {
      target.bubbleUntil = 0; createExplosion(target.distance, lane, '#4df8ff', .35); showMessage('RIVAL SHIELD POPPED', .8); playToneSweep(900, 1500, .2, 'sine', .05); return;
    }
    if (target) {
      target.hull = hyper() ? 0 : target.hull - 1 - partStat('laserDmg'); target.stunnedUntil = time + .32;
      createExplosion(target.distance, lane, target.color, target.hull > 0 ? .3 : .45);
      if (target.hull <= 0) {
        knockOut(target); showMessage(target.nemesis ? `NEMESIS ${target.nemesis.name} DESTROYED!` : 'RIVAL DESTROYED  /  +1 PLACE', 1.1);
      } else {
        showMessage(target.nemesis ? `${target.nemesis.name} HIT  /  HULL ${target.hull}/${NEMESIS_HULL}` : `RIVAL HIT  /  HULL ${target.hull}/${RIVAL_HULL}`, .8); playImpactSound(.48);
      }
    } else if (laserAmmo === 0) showMessage('TARGET MISSED  /  LASERS LOW', .65);
  }
  // A beaten rival does not vanish at once: it trails smoke, spins out of control and only then explodes.
  const WRECK_TIME = 1.5;
  // A beaten rival is flung off the track: it careens across the whole screen, smoking and spinning, then explodes.
  // Rival shields: a laser hit takes one point, missiles, mines and boost rams three; only a hull at zero knocks a rival out.
  const RIVAL_HULL = 6, NEMESIS_HULL = 10, HEAVY_HIT = 3;
  const rivalHullMax = r => r.nemesis ? NEMESIS_HULL : RIVAL_HULL;
  function hitRival(r, amount) {
    r.hull -= amount; r.stunnedUntil = time + .32;
    if (r.hull > 0) return false;
    knockOut(r); return true;
  }
  function knockOut(rival) {
    talentTakedown();
    if (rival.nemesis) {
      raceStats.nemeses = (raceStats.nemeses || 0) + 1; (raceStats.nemIds = raceStats.nemIds || []).push(rival.nemesis.id); mission('nemesis'); showCallout(`${rival.nemesis.name} IS OUT!`, rival.nemesis.color);
      rivalRadio(rival, 'down', true); if (mode === 'racing') addCredits(100, 'NEMESIS DOWN');
      if (raceStats.nemeses >= 3) unlockAchievement('nemesis');
    }
    if (stat('rivals') >= 50) unlockAchievement('rivals50');
    if (mode === 'racing') { raceStats.rivals++; stunt(rival.nemesis ? 'NEMESIS DOWN' : 'TAKEDOWN', rival.nemesis ? 300 : 150); }
    if (mode === 'racing') addCredits(15, 'RIVAL DOWN');
    rival.alive = false; rival.boosting = false; rival.dying = null;
    const start = rival.screen && time - rival.screen.at < .3 ? rival.screen : { x: W * .5, y: H * .5, size: Math.min(W, H) * .04 };
    const seed = Math.floor(time * 991) + rival.seed * 17;
    const points = [[start.x, start.y]];
    for (let i = 0; i < 4; i++) points.push([W * (.08 + random(seed + i * 3) * .84), H * (.14 + random(seed + i * 3 + 1) * .6)]);
    points.push([W * (.3 + random(seed + 40) * .4), H * (.3 + random(seed + 41) * .25)]);
    crashingUfos.push({ kind: 'racer', color: rival.color, seed: rival.seed, started: time, points, startSize: start.size, spinDir: random(seed + 9) > .5 ? 1 : -1, x: start.x, y: start.y, size: start.size, angle: 0 });
    playImpactSound(.7); playNoiseBurst(.9, .1, 2600, 260);
  }
  function updateWreck(rival, dt, track) {
    const t = (time - rival.dying.started) / WRECK_TIME;
    // Coast just below the player's pace so the wreck stays in view ahead instead of being overtaken at once.
    rival.speed += (Math.max(speed * .9, 2500) - rival.speed) * Math.min(1, dt * 3); rival.distance += rival.speed * dt;
    rival.x = clamp(rival.x + rival.dying.spin * dt * (.12 + t * .35), -1.05, 1.05);
    if (t >= 1) {
      rival.dying = null;
      createExplosion(rival.distance, rival.x * track.width, rival.color, 1.4);
      createExplosion(rival.distance + 160, rival.x * track.width + .06, '#ffb347', .8);
      if (Math.abs(rival.distance - distance) < 15000) playExplosionSound(1.1);
    }
  }
  function drawSmoke(x, y, width, rival) {
    const t = clamp((time - rival.dying.started) / WRECK_TIME, 0, 1);
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const phase = mod(time * 1.7 + i / 14 + rival.seed * .13, 1);
      const drift = Math.sin(i * 2.3 + time * 3 + rival.seed) * width * (.12 + phase * .45);
      const px = x + drift, py = y - width * (.2 + phase * 1.6), r = width * (.14 + phase * .42) * (.75 + t * .7);
      ctx.globalAlpha = (1 - phase) * (.5 + t * .35);
      ctx.fillStyle = phase < .14 ? '#ff9a3d' : i % 3 ? '#8a8399' : '#b4adc2';
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const phase = mod(time * 4.1 + i / 5 + rival.seed, 1);
      ctx.globalAlpha = (1 - phase) * .9; ctx.fillStyle = i % 2 ? '#ffd35a' : '#ff6b2e';
      ctx.beginPath(); ctx.arc(x + Math.sin(i * 7.7 + time * 9) * width * .3, y - width * phase * .6, width * .06, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function destroyPlayer() {
    if (mode !== 'racing') return;
    if (lives > 0) { loseRaceLife(); return; }
    mode = 'wrecked'; wreckedAt = time;
    wreckRank = 1 + rivals.filter(r => r.alive && r.distance > distance + 1050).length;
    boosting = false; document.body.classList.remove('boosting'); document.body.classList.add('paused', 'destroyed');
    laserShots = []; enemyShots = []; wreckBurst = { started: time, duration: 1.6, color: '#ffec87', size: 5, seed: Math.floor(time * 1000), cartoon: false };
    const shipSize = Math.min(W * .074, 110);
    megaBlasts.push({ x: W * .5, y: H * .79, started: time, duration: 2, color: '#ffec87', seed: 5, scale: 1 });
    megaBlasts.push({ x: W * .5 - shipSize, y: H * .72, started: time + .2, duration: 1.6, color: machines[shipIndex].color, seed: 9, scale: .65 });
    megaBlasts.push({ x: W * .5 + shipSize, y: H * .75, started: time + .35, duration: 1.6, color: '#ff4eb8', seed: 21, scale: .65 });
    for (const rival of rivals) {
      if (!rival.alive && !rival.dying) continue;
      rival.alive = false; rival.dying = null; createExplosion(rival.distance, rival.x * tracks[trackIndex].width, rival.color, .85 + random(rival.seed + time) * .45);
    }
    for (const bomb of bombs) if (!bomb.exploded) createExplosion(bomb.distance, bomb.lane * tracks[trackIndex].width, '#ff9b42', .95);
    bombs = [];
    for (const ufo of ufos) createExplosion(ufo.distance, ufo.lane * tracks[trackIndex].width, ufo.color, 1.2);
    ufos = []; ufoRespawns = []; crashingUfos = []; hyperTime = 0; bossAttacks = []; if (boss) { megaBlasts.push({ x: boss.x, y: boss.y, started: time, duration: 1.6, color: '#ff4eb8', seed: 7 }); boss = null; }
    document.body.classList.remove('hyper', 'boss');
    for (let i = 0; i < 4; i++) createExplosion(distance + 900 + i * 620, playerX + (i % 2 ? .3 : -.3), i % 2 ? '#49f8ff' : '#ff54c8', 1.1 + i * .12);
    showMessage('SHIELDS DOWN  /  TOTAL CHAIN REACTION', 1.3);
    playExplosionSound(1.65); updateHUD();
  }
  const hullLoss = amount => Math.round(amount / hullStrength());
  // Shield gone but a life left: the ship blows up big, and after a moment it is back at the same spot on the track.
  function loseRaceLife() {
    lostLifeThisRace = true; raceStats.lives++;
    lives--; mode = 'respawning'; raceRespawnAt = time + 2.4; boosting = false; jumpHeight = 0; jumpVelocity = 0;
    document.body.classList.remove('boosting'); laserShots = []; enemyShots = [];
    const shipSize = Math.min(W * .074, 110), m = machines[shipIndex];
    megaBlasts.push({ x: W * .5, y: H * .79, started: time, duration: 2, color: '#ffec87', seed: 5, scale: 1 });
    megaBlasts.push({ x: W * .5 - shipSize, y: H * .72, started: time + .2, duration: 1.6, color: m.color, seed: 9, scale: .65 });
    megaBlasts.push({ x: W * .5 + shipSize, y: H * .75, started: time + .35, duration: 1.6, color: '#ff4eb8', seed: 21, scale: .65 });
    for (let i = 0; i < 40; i++) particles.push({ x: W * .5, y: H * .78, vx: (Math.random() - .5) * 1600, vy: -Math.random() * 1100, life: 1.2, color: i % 3 ? m.color : '#ffec87' });
    shake = 3.4; screenFlash = 1;
    playExplosionSound(3); playToneSweep(90, 18, 2.2, 'sawtooth', .2); playNoiseBurst(2.4, .32, 2400, 40);
    showMessage(`SHIP DESTROYED  /  ${lives + 1} ${lives ? 'LIVES' : 'LIFE'} LEFT`, 2.2); updateHUD();
  }
  function damageShield(amount) {
    if (hyper() || time < raceInvulnUntil) return false;
    if (bubbleHits > 0 && powerOn('bubble')) {
      bubbleHits--; screenFlash = Math.max(screenFlash, .25); playToneSweep(900, 1500, .2, 'sine', .07);
      if (!bubbleHits) power.bubble = 0;
      showMessage(bubbleHits ? `BUBBLE ABSORBED IT  /  ${bubbleHits} LEFT` : 'BUBBLE POPPED!', .9); return false;
    }
    breakCombo(); sponsorHit();
    shield = Math.max(0, shield - amount * diff().dmg * (mutator('ngplus') ? 1.25 : 1) * tourDamage() * partStat('damage') / hullStrength());
    if (shield <= 25) screenFlash = Math.max(screenFlash, .08 + (25 - shield) * .005);
    if (shield === 0 && lastStand()) return false;
    if (shield === 0) { destroyPlayer(); return true; }
    return false;
  }
  function showWreckResults() {
    hideRadio();
    recordRaceStats(false);
    if (survival) { finishSurvival(); return; }
    if (cpRun) { finishCheckpoint(); return; }
    if (escapeRun) { finishEscape(); return; }
    if (licRun) { finishLicense(false); return; }
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    mode = 'finished';
    $('result-eyebrow').textContent = 'CATASTROPHIC FAILURE / SHIELDS OFFLINE';
    $('result-title').textContent = 'SHIELDS DOWN.';
    $('result-position').textContent = String(wreckRank).padStart(2, '0');
    $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = laps.length ? formatTime(Math.min(...laps)) : '— —:—';
    $('result-record').textContent = 'HULL LOST / THE WHOLE PACK WENT NOVA';
    $('results').classList.remove('hidden');
    if (tourRun) showTourLine(tourRaceDone(true));
  }
  function finishTrial() {
    mode = 'finished'; boosting = false; document.body.classList.remove('boosting'); document.body.classList.add('paused');
    profile.stats.trial = profile.stats.trial || {};
    const best = profile.stats.trial[trackIndex], record = !best || elapsed < best;
    if (record) profile.stats.trial[trackIndex] = elapsed;
    saveProfile(); addCredits(80, 'TIME TRIAL');
    const fastest = Math.min(...laps); if (!bestLap || fastest < bestLap) { bestLap = fastest; try { localStorage.setItem(bestKey(), String(bestLap)); } catch {} }
    $('result-eyebrow').textContent = `TIME TRIAL / ${tracks[trackIndex].name}`; $('result-title').textContent = record ? 'NEW BEST TIME!' : 'TIME TRIAL DONE.';
    $('result-position').textContent = '⏱'; $('result-time').textContent = formatTime(elapsed); $('result-lap').textContent = formatTime(fastest);
    $('result-record').textContent = record ? (best ? `✦ ${formatTime(best - elapsed)} faster than your old best` : '✦ First time set — now beat it!') : `Best: ${formatTime(best)}  ·  +${formatTime(elapsed - best)} behind`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    $('results').classList.remove('hidden'); invasionArmed = false; soundEffect(880, .6); if (record) playFanfare();
  }
  function finishRace() {
    hideRadio();
    finishClip();
    recordRaceStats(true);
    if (trialRun) { finishTrial(); return; }
    addCredits(Math.max(0, (PILOT_COUNT + 1 - rank) * 10) + (rank <= 3 ? 100 : 0) + (rank === 1 ? 150 : 0), `P${rank} FINISH`);
    weeklyFinished(rank); knockoutWon(); unlockAchievement('first-race'); if (rank <= 3) { unlockAchievement('podium'); mission('podium'); } if (rank === 1) { unlockAchievement('win'); if (!lostLifeThisRace) unlockAchievement('flawless'); }
    let unlockedNow = '';
    if (!customRun && rank <= 3 && trackIndex + 1 < tracks.length && trackLocked(trackIndex + 1)) { profile.unlocked = trackIndex + 2; saveProfile(); unlockedNow = tracks[trackIndex + 1].name; }
    if ((profile.unlocked || 1) >= tracks.length) unlockAchievement('unlock-all');
    const grandWin = recordTrackWin();
    $('result-style').textContent = finishStyle(); $('result-style').classList.remove('hidden');
    const feudNote = settleFeuds(); $('result-feud').textContent = feudNote; $('result-feud').classList.toggle('hidden', !feudNote);
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    mode = 'finished'; boosting = false; document.body.classList.remove('boosting'); document.body.classList.add('paused');
    $('results').classList.remove('hidden'); $('result-position').textContent = String(rank).padStart(2, '0');
    $('result-title').textContent = rank === 1 ? 'PURE OVERDRIVE.' : rank <= 3 ? 'PODIUM FINISH.' : 'LIMITS REDEFINED.';
    $('result-time').textContent = formatTime(elapsed); const fastest = Math.min(...laps);
    $('result-lap').textContent = formatTime(fastest);
    const record = !bestLap || fastest < bestLap;
    $('result-record').textContent = record ? '✦ NEW CIRCUIT LAP RECORD' : 'Chase the perfect line. The next podium is yours.';
    if (unlockedNow) $('result-record').textContent = `🔓 NEW CIRCUIT UNLOCKED: ${unlockedNow}!` + (record ? '  ·  ✦ NEW LAP RECORD' : '');
    $('story-new').classList.toggle('hidden', !unlockedNow); if (unlockedNow) renderStoryButton();
    if (record) { bestLap = fastest; try { localStorage.setItem(bestKey(), String(bestLap)); } catch {} }
    soundEffect(880, .6);
    invasionArmed = rank === 1;
    advanceTrack = rank === 1 && !cup && !customRun && trackIndex + 1 < tracks.length && !trackLocked(trackIndex + 1);
    if (advanceTrack && $('again').firstElementChild) $('again').firstElementChild.textContent = `NEXT TRACK: ${tracks[trackIndex + 1].name}`;
    if (cup) showCupResults();
    else if (rank === 1) { launchConfetti(); playFanfare(); robotSay('First place. Flawless victory', 'first-place'); }
    if (grandWin !== undefined) showEnding(grandWin);
    if (tourRun) showTourLine(tourRaceDone(false));
    const wingLine = wingFinish(rank); $('result-wing').textContent = wingLine; $('result-wing').classList.toggle('hidden', !wingLine);
    const mirrorLine = mirrorFinish(rank); $('result-mirror').textContent = mirrorLine; $('result-mirror').classList.toggle('hidden', !mirrorLine);
    const sponsorLine = settleSponsor(rank); $('result-sponsor').textContent = sponsorLine; $('result-sponsor').classList.toggle('hidden', !sponsorLine);
    const betLine = settleBet(rank); $('result-bet').textContent = betLine; $('result-bet').classList.toggle('hidden', !betLine);
    const bountyLine = claimBounties(rank); $('result-bounty').textContent = bountyLine; $('result-bounty').classList.toggle('hidden', !bountyLine);
    checkDaily();
  }
  // ---- Rival AI: dodge hazards ahead, block the player (aggressive pilots), and use power-ups of their own.
  let rivalMissiles = [];
  function rivalAI(r, dt, track) {
    if (r.baseLane === undefined) r.baseLane = r.lane;
    let target = r.baseLane; r.dodging = false; r.blocking = false;
    const at = Math.floor(mod(r.distance, LENGTH) / SEG);
    for (let k = 2; k < 14; k++) {
      const h = segments[mod(at + k, COUNT)].hazard;
      if (!h || h.type === 'cat') continue;
      const hl = hazardLane(h);
      if (Math.abs(hl - r.lane) < h.radius + .16) { target = hl > 0 ? hl - h.radius - .28 : hl + h.radius + .28; r.dodging = true; break; }
    }
    const ahead = r.distance - (distance + 1050);
    if (!r.dodging && !r.nemesis && r.seed % 3 === 0 && ahead > 250 && ahead < 2600 && mode === 'racing') { target = clamp(playerX / track.width, -.7, .7); r.blocking = true; }
    r.lane = lerp(r.lane, clamp(target, -.75, .75), Math.min(1, dt * (r.dodging ? 4 : r.blocking ? 1.8 : 1)));
    // Power-ups: a homing missile at the player from behind, or a protective bubble when ahead.
    if (r.powerCooldown === undefined) r.powerCooldown = 15 + random(r.seed + 600) * 25;
    r.powerCooldown -= dt * worldPace();
    if (r.powerCooldown <= 0 && mode === 'racing' && empSlow(r) === 1) {
      r.powerCooldown = 22 + random(Math.floor(time) + r.seed) * 20;
      if (ahead < -300 && ahead > -7000 && (r.nemesis || r.seed % 4 === 1)) {
        rivalMissiles.push({ distance: r.distance, lane: r.x, from: r, started: time, speed: Math.max(speed, 7000) + 5200 });
        showMessage('INCOMING MISSILE  /  DODGE OR JUMP!', 1.2); playToneSweep(1400, 700, .5, 'square', .04);
      } else if (ahead > 0 && ahead < 15000) r.bubbleUntil = time + 8;
    }
  }
  function updateRivalMissiles(dt, track) {
    for (const m of rivalMissiles) {
      m.distance += m.speed * dt;
      m.lane = lerp(m.lane, playerX / track.width, Math.min(1, dt * 1.4)); // limited turn rate: a sharp swerve shakes it off
      if (m.distance < distance + 1050) continue;
      m.done = true;
      if (jumpHeight < 90 && Math.abs(m.lane * track.width - playerX) < .16 * track.width) {
        createExplosion(distance + 1100, playerX, '#ff8a2e', 1); shake = Math.max(shake, .8); screenFlash = Math.max(screenFlash, .3);
        showMessage('MISSILE HIT  /  ' + shieldText(14), 1); playExplosionSound(1); damageShield(14);
      } else { showMessage('MISSILE DODGED!', .8); createExplosion(distance + 2600, m.lane * track.width, '#ff8a2e', .7); }
    }
    rivalMissiles = rivalMissiles.filter(m => !m.done && time - m.started < 6);
  }
  // ==== Playful boot panel on the start screen.
  // ---- Playful boot screen on the start page while the soundtrack and voices download.
  const BOOT_LINES = [
    'BOOTSTRAPPING THE SINGULARITY…', 'UPDATING THE SOLAR SYSTEM — DO NOT UNPLUG THE SUN…', 'RETICULATING HYPERSPACE SPLINES…',
    'CALIBRATING ANTI-GRAVITY. HOLD ON TO SOMETHING…', 'DEFRAGMENTING BLACK HOLES…', 'DOWNLOADING MORE RAM FOR THE MOTHERSHIP…',
    'FEEDING THE ALIEN OVERLORD…', 'POLISHING THE DISCO BALL…', 'TEACHING ROBOTS TO SCREAM…', 'TUNING MORBID FINGERS’ GUITAR AMPS…',
    'CONVINCING CATS TO CROSS THE TRACK…', 'REBOOTING THE BIG BANG (ATTEMPT 2 OF 3)…', 'WAXING THE MAGGOT QUEEN… EW.', 'COMPRESSING SPACETIME, ALMOST DONE…',
  ];
  let bootLine = -1, bootLineAt = -9, bootDoneAt = 0;
  // In portrait the boot panel sits under the start button; elsewhere it takes the middle of the bottom bar.
  function placeBoot() {
    const box = $('boot'), note = document.querySelector('.start-note'), bar = document.querySelector('.bottom-bar'), controls = document.querySelector('.bottom-bar .controls');
    if (!box || !note || !bar || !window.matchMedia) return;
    const portrait = matchMedia('(max-width:600px) and (orientation:portrait)').matches;
    if (portrait && box.previousElementSibling !== note) note.after(box);
    else if (!portrait && box.parentElement !== bar) bar.insertBefore(box, controls || null);
  }
  if (window.matchMedia) { placeBoot(); matchMedia('(max-width:600px) and (orientation:portrait)').addEventListener?.('change', placeBoot); }
  function updateBoot() {
    watchDownloads(frameClock); renderStartButton(); updateSplash();
    const box = $('boot'); if (!box) return;
    document.body.classList.toggle('booting', !box.classList.contains('gone'));
    const done = downloadsDone(), pct = done ? 100 : Math.min(99, Math.round(bootProgress() * 100));
    if (done) {
      if (!bootDoneAt) { bootDoneAt = time || .001; $('boot-text').textContent = 'SYSTEM READY · SINGULARITY STABLE · GO RACE!'; box.classList.add('done'); }
      if (time - bootDoneAt > 3.5) box.classList.add('gone');
    } else if (time - bootLineAt > 1.8) {
      bootLine = (bootLine + 1) % BOOT_LINES.length; bootLineAt = time; bootDoneAt = 0;
      $('boot-text').textContent = BOOT_LINES[bootLine]; box.classList.remove('done', 'gone');
    }
    $('boot-pct').textContent = pct + '%'; $('boot-fill').style.width = pct + '%';
  }
  // ==== Weather and track events.
  // ---- Weather and track events: a random event every 20-35 s of racing, lasting about 9 s.
  const WEATHER = {
    meteors: { name: '☄ METEOR SHOWER', info: 'WATCH THE IMPACT MARKERS!', color: '#ff8a2e' },
    sandstorm: { name: '🌪 SANDSTORM', info: 'VISIBILITY DROPPING', color: '#e0b070' },
    gravity: { name: '〰 GRAVITY WAVES', info: 'THE TRACK PULLS YOU SIDEWAYS', color: '#a88aff' },
    snow: { name: '❄ SNOWFALL', info: 'SLIPPERY TRACK — STEER GENTLY', color: '#dff4ff', season: 'xmas' },
    flip: { name: '⇅ GRAVITY FLIP', info: 'UPSIDE DOWN!  STEERING STAYS ON SCREEN', color: '#6dfcff' },
    storm: { name: '⚡ NEON STORM', info: 'LIGHTNING!  GRAZE THE GLOW, AVOID THE CORE', color: '#d47dff' },
    ghosts: { name: '👻 GHOST FOG', info: 'SOMETHING IS WATCHING…', color: '#9dff6a', season: 'halloween' },
  };
  let weather = null, nextWeatherAt = 25;
  // Neon storm: lightning strikes are announced by a glow on the road where they will hit, about a second ahead.
  // Grazing the glow at the strike charges boost and a laser cell; the bright core burns the shield.
  const STRIKE_WARN = 1.1, STRIKE_CORE = .13, STRIKE_RING = .38;
  let strikes = [], stormCharges = 0;
  function updateStorm(dt, track) {
    const p = distance + 1050;
    if (weather && weather.type === 'storm' && time >= (weather.nextStrike || 0) && time < weather.until - STRIKE_WARN) {
      weather.nextStrike = time + .8 + Math.random() * .6;
      const lane = clamp(playerX / track.width + (Math.random() - .5) * .8, -.7, .7), at = p + speed * STRIKE_WARN + 300, seg = segments[Math.floor(mod(at, LENGTH) / SEG)];
      // Only on open road (not in tubes, loopings, forks, zero-g or on the collapsing bridge).
      if (!(seg.tube || seg.loop || seg.fork || seg.zerog || seg.collapse)) strikes.push({ distance: at, lane, at: time + STRIKE_WARN, hit: false, seed: Math.floor(Math.random() * 1000) });
    }
    for (const s of strikes) {
      if (s.hit || time < s.at) continue;
      s.hit = true; screenFlash = Math.max(screenFlash, .45); playNoiseBurst(.5, .22, 5000, 200); playToneSweep(1800, 90, .35, 'sawtooth', .05);
      if (Math.abs(p - s.distance) > 700 || zeroAlt > 400 || jumpHeight > 110) continue;
      const off = Math.abs(playerX / track.width - s.lane);
      if (off < STRIKE_CORE) {
        shake = Math.max(shake, 1); buzz([50, 30, 80]); showMessage('LIGHTNING STRIKE!  ' + shieldText(14), 1);
        if (damageShield(14)) return true;
      } else if (off < STRIKE_RING) {
        energy = Math.min(100, energy + 25); laserAmmo = Math.min(laserCap(), laserAmmo + 1); stormCharges++; buzz(25);
        showMessage('CHARGED!  +25 BOOST  +1 LASER', 1); playToneSweep(600, 2200, .3, 'square', .05);
        if (stormCharges >= 3) unlockAchievement('storm');
      }
    }
    strikes = strikes.filter(s => time - s.at < 1.2);
    return false;
  }
  function updateWeather(dt, track) {
    // Gravity flip: the world turns upside down for the event (the turn takes about 0.7 s each way).
    const flipTo = weather && weather.type === 'flip' && time < weather.until - .7 ? Math.PI : 0;
    flipRoll += clamp(flipTo - flipRoll, -dt * 4.5, dt * 4.5);
    if (!weather && time >= nextWeatherAt) {
      const types = Object.keys(WEATHER).filter(t => !WEATHER[t].season || WEATHER[t].season === season()), type = types[Math.floor(random(Math.floor(time * 3) + trackIndex) * types.length) % types.length];
      weather = { type, started: time, until: time + 9, nextMeteor: time + .6 };
      showCallout(WEATHER[type].name, WEATHER[type].color); showMessage(WEATHER[type].info, 2); playToneSweep(200, 600, .6, 'sawtooth', .04);
      if (type === 'storm') { weather.until = time + 11; weather.nextStrike = time + 1.2; robotSay('Neon storm!', 'neon-storm'); }
    }
    if (!weather) return;
    if (weather.type === 'meteors' && time >= weather.nextMeteor) {
      weather.nextMeteor = time + .55 + Math.random() * .5;
      const lane = clamp(playerX / track.width + (Math.random() - .5) * .9, -.75, .75);
      bombs.push({ distance: distance + Math.max(4800, speed * .7 + 1200), lane, droppedAt: time, fallTime: .7, landed: false, exploded: false, seed: Math.floor(time * 10), color: '#ff8a2e', meteor: true });
    }
    if (time >= weather.until) { weather = null; nextWeatherAt = time + 20 + Math.random() * 15; showMessage('THE SKY CLEARS', 1); }
  }
  function drawWeather() {
    if (!weather || mode === 'menu') return;
    const k = clamp(Math.min((time - weather.started) * 1.5, (weather.until - time) * 1.5), 0, 1);
    ctx.save();
    if (weather.type === 'sandstorm') {
      const g = ctx.createLinearGradient(0, H * .2, 0, H * .75); g.addColorStop(0, `rgba(180,130,70,${.75 * k})`); g.addColorStop(.7, `rgba(150,100,50,${.45 * k})`); g.addColorStop(1, 'rgba(150,100,50,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = `rgba(240,200,140,${.55 * k})`;
      for (let i = 0; i < 160; i++) { const x = mod(random(i + 900) * W - time * (300 + random(i) * 500), W), y = random(i + 910) * H * .85; ctx.fillRect(x, y, 2 + random(i) * 10, 1.5); }
    } else if (weather.type === 'gravity') {
      ctx.strokeStyle = '#b89cff'; ctx.lineWidth = 5; ctx.shadowColor = '#a88aff'; ctx.shadowBlur = 14;
      for (let i = 0; i < 4; i++) { const ph = mod(time * .8 + i / 4, 1); ctx.globalAlpha = (1 - ph) * k; ctx.beginPath(); ctx.ellipse(W / 2 + Math.sin((time - weather.started) * 1.4) * W * .2, H * .6, W * (.1 + ph * .7), H * (.03 + ph * .2), 0, 0, TAU); ctx.stroke(); }
    } else if (weather.type === 'snow') {
      ctx.fillStyle = `rgba(230,244,255,${.12 * k})`; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 140; i++) { const sp = 60 + random(i) * 120, x = mod(random(i + 400) * W + Math.sin(time + i) * 30 - time * 40, W), y = mod(random(i + 410) * H + time * sp, H); ctx.globalAlpha = k * (.5 + random(i + 3) * .5); ctx.beginPath(); ctx.arc(x, y, 1 + random(i + 7) * 2.5, 0, TAU); ctx.fill(); }
    } else if (weather.type === 'ghosts') {
      const g = ctx.createLinearGradient(0, H * .3, 0, H); g.addColorStop(0, `rgba(60,20,90,${.55 * k})`); g.addColorStop(1, `rgba(40,90,40,${.35 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.font = `${Math.round(H * .06)}px system-ui, sans-serif`; ctx.textAlign = 'center';
      for (let i = 0; i < 5; i++) { const ph = mod(time * .15 + i / 5, 1); ctx.globalAlpha = k * Math.sin(ph * Math.PI) * .7; ctx.fillText(i % 2 ? '👻' : '🦇', W * (.1 + random(i + 30) * .8) + Math.sin(time * 2 + i) * 30, H * (.15 + ph * .5)); }
    } else if (weather.type === 'storm') {
      const g = ctx.createLinearGradient(0, 0, 0, H * .6); g.addColorStop(0, `rgba(40,0,70,${.6 * k})`); g.addColorStop(1, 'rgba(40,0,70,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Distant sheet lightning over the skyline.
      const flash = mod(time * 1.3, 2.3) < .08 || mod(time * 1.7 + 1, 3.1) < .06;
      if (flash) { ctx.fillStyle = `rgba(212,125,255,${.22 * k})`; ctx.fillRect(0, 0, W, H * .5); }
      ctx.strokeStyle = '#e9c2ff'; ctx.globalAlpha = k * .5; ctx.lineWidth = 1;
      for (let i = 0; i < 70; i++) { const x = mod(random(i + 600) * W - time * 120, W), y = mod(random(i + 610) * H + time * (500 + random(i) * 300), H); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 22); ctx.stroke(); }
    } else if (weather.type === 'meteors') {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) { const ph = mod(time * .7 + random(i + 70), 1), x = W * (.1 + random(i + 80) * .8) - ph * W * .25, y = -40 + ph * H * .6; ctx.globalAlpha = k * (1 - ph); line(x, y, x + 60, y - 90, '#ffb347', 3); ctx.fillStyle = '#fff1c2'; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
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
  // ==== Data chips: three hidden on every story circuit. Two hug the barrier, the third floats above a trampoline and
  // is only reachable in the air. Each one unlocks a line of lore in the data log; chip totals unlock paints.
  const CHIP_TOTAL = 39, CHIP_CREDITS = 50, CHIP_COLOR = '#4dffd2';
  const DATA_LORE = [
    ['LOG 01: THE FIRST ANTI-GRAVITY LAP WAS RUN HERE IN 2091. NOBODY FINISHED.', 'LOG 02: THE NEON CITY NEVER SLEEPS. IT JUST DIMS ITS LIGHTS FOR RACERS.', 'LOG 03: THE UFOS FIRST SHOWED UP AT A SUNSET RACE. THEY CAME TO WATCH.'],
    ['LOG 04: SOLAR RIOT IS BUILT ON AN OLD SUN FARM. THE PANELS STILL HUM.', 'LOG 05: THE TRAMPOLINES WERE MAINTENANCE PADS. RACERS FOUND A BETTER USE.', 'LOG 06: VEX WON HER FIRST RACE HERE WITH A HULL HELD TOGETHER BY TAPE.'],
    ['LOG 07: ION STORMS SCRAMBLE THE TIMERS. EVERY RECORD HERE IS CHECKED TWICE.', 'LOG 08: THE PIXEL CATS ARE A HOLOGRAM GLITCH. NOBODY FIXED IT. NOBODY WANTS TO.', 'LOG 09: KRONOS HAULED CARGO BEFORE HE RACED. HE STILL DRIVES LIKE IT.'],
    ['LOG 10: THE SPIRE WAS AN AI DATA CENTRE. SOMETHING IN IT STILL WATCHES THE RACES.', 'LOG 11: NULL-9 WAS BORN IN THE SPIRE SERVERS. IT LEARNED TO DRIVE FROM REPLAYS.', 'LOG 12: THE SHORTCUT TUNNELS WERE COOLING SHAFTS. MIND THE WALLS.'],
    ['LOG 13: THE CANYON ICE IS OLDER THAN THE CITY. THE ROAD FLOATS SO IT WILL NOT MELT IT.', 'LOG 14: BLAZE CRASHED HERE ON LIVE TV. THE VIEWERS LOVED IT. SO DID BLAZE.', 'LOG 15: THE MOTHERSHIP WAS FIRST SEEN ABOVE THE CANYON. IT TOOK NOTES.'],
    ['LOG 16: GRAVITY IS ONLY A SUGGESTION IN THE VOID. RACERS IGNORE IT ALL THE TIME.', 'LOG 17: THE BLACK HOLE IS MAN-MADE. NOBODY REMEMBERS WHO SWITCHED IT ON.', 'LOG 18: THE INVADERS HATE THE VOID. THEIR SAUCERS SPIN THE WRONG WAY HERE.'],
    ['LOG 19: THE LASER GATES WERE A SAFETY FEATURE. THE ORGANISERS LIKED THE SPARKS.', 'LOG 20: PLASMA BELT WORKERS BET THEIR WAGES ON EVERY RACE. THE BOOKIES ALWAYS LOSE.', 'LOG 21: THE MECHS WERE BUILT TO GUARD THE TRACK. NOBODY TOLD THEM FROM WHOM.'],
    ['LOG 22: TIME SLOWS DOWN NEAR THE SINGULARITY. YOUR LAP TIMES DO NOT.', 'LOG 23: THE ALIEN FLEET HOME SIGNAL WAS TRACED TO THIS SECTOR.', 'LOG 24: NO PILOT HAS EVER WON HERE TWICE IN A ROW. YET.'],
    ['LOG 25: THE TUNNEL WAS DUG TO HIDE FROM THE INVADERS. THEN SOMEONE ADDED A FINISH LINE.', 'LOG 26: THE JELLYFISH GLOW BECAUSE THEY EAT THE ROAD LIGHTS.', 'LOG 27: SOMETHING LONG LIVES IN THE DEEP TUBES. IT ONLY COMES OUT FOR FAST SHIPS.'],
    ['LOG 28: THE DUNES ARE GROUND GLASS FROM A CITY THAT RACED TOO HARD.', 'LOG 29: THE SAND WORM SWALLOWED THREE TRACK SURVEYORS. THEY SAY THE ACOUSTICS ARE GOOD.', 'LOG 30: THE MIRAGES HERE SHOW YOUR BEST LAP. TRY NOT TO CHASE THEM.'],
    ['LOG 31: THE AURORA IS A SIGNAL. NOBODY HAS DECODED IT. THE KRAKEN SEEMS TO UNDERSTAND.', 'LOG 32: BLACK ICE FORMS WHERE THE KRAKEN SLEEPS. DO NOT WAKE IT. YOU WILL.', 'LOG 33: POLAR NIGHT LASTS SIX MONTHS. A RACE LASTS SIX LAPS. CHOOSE WISELY.'],
    ['LOG 34: THE FOUNDRY FORGED EVERY RACE HULL. YOURS TOO.', 'LOG 35: THE GOLEM IS MADE OF SCRAPPED HULLS. IT REMEMBERS EVERY CRASH.', 'LOG 36: PIT CREWS HERE WEAR TWO HEAT SUITS. ONE FOR THE LAVA, ONE FOR KRONOS.'],
    ['LOG 37: THE STARLINE CIRCLES THE PLANET ONCE PER LAP. THE VIEW IS THE PRIZE.', 'LOG 38: THE COMETS ARE ALIEN SCOUTS IN DISGUISE. BAD DISGUISES.', 'LOG 39: THE LAST FILE IS ENCRYPTED: WHEN ALL THIRTEEN FALL, THE REAL RACE BEGINS.'],
  ];
  const chipHas = (i, n) => ((profile.chips[i] || 0) >> n & 1) === 1;
  // Placed by buildTrack once the circuit is laid out (story circuits only).
  function placeDataChips() {
    for (const s of segments) delete s.chip;
    if (customRun && customTrack) return;
    const free = s => !s.clear && !s.fork && !s.pad && !s.hazard && !s.trampoline && !s.stargate && !s.powerup && !s.shortcut && s.shortcutLead === undefined && !s.pit;
    [.27, .61].forEach((f, n) => {
      let i = mod(Math.floor(COUNT * f) + trackIndex * 13, COUNT);
      for (let tries = 0; tries < 400 && !free(segments[i]); tries++) i = mod(i + 7, COUNT);
      segments[i].chip = { n, lane: (n + trackIndex) % 2 ? .82 : -.82, high: false };
    });
    const ramps = segments.filter(s => s.trampoline && s.index > START_GRID && !segments[mod(s.index + 6, COUNT)].clear);
    const ramp = ramps[trackIndex * 5 % Math.max(1, ramps.length)];
    if (ramp) segments[mod(ramp.index + 6, COUNT)].chip = { n: 2, lane: ramp.trampoline.lane, high: true };
    else { let i = mod(Math.floor(COUNT * .86), COUNT); for (let tries = 0; tries < 400 && !free(segments[i]); tries++) i = mod(i + 7, COUNT); segments[i].chip = { n: 2, lane: 0, high: false }; }
  }
  function collectDataChip(roadSegment, track) {
    const c = roadSegment.chip;
    if (!c || mode !== 'racing' || chipHas(trackIndex, c.n)) return false;
    if (c.high ? jumpHeight < 40 : jumpHeight > 60) return false;
    if (Math.abs(playerX - c.lane * track.width) > (c.high ? .22 : .12) * track.width) return false;
    const before = chipTotal();
    profile.chips[trackIndex] = (profile.chips[trackIndex] || 0) | 1 << c.n;
    const found = [0, 1, 2].filter(n => chipHas(trackIndex, n)).length;
    addCredits(CHIP_CREDITS, 'DATA CHIP'); saveProfile(); raceStats.chips = (raceStats.chips || 0) + 1;
    showCallout(found === 3 ? '💾 ARCHIVE COMPLETE!' : '💾 DATA CHIP!', CHIP_COLOR); screenFlash = Math.max(screenFlash, .15);
    playToneSweep(900, 2400, .25, 'square', .04); soundEffect(1760, .14, 'triangle'); buzz(25);
    dataRadio(`💾 DATA CHIP ${found}/3  ·  ${tracks[trackIndex].name}`, DATA_LORE[trackIndex][c.n]);
    const paint = PAINTS.find(p => p.chips && before < p.chips && chipTotal() >= p.chips);
    if (paint) showMessage(`🎨 NEW PAINT: ${paint.name}`, 2);
    if (chipTotal() >= CHIP_TOTAL) unlockAchievement('archivist');
    return true;
  }
  // The lore shows up in the radio panel, so nemesis chatter waits until it has been read.
  function dataRadio(title, text) {
    radioAt = time + 2; radioUntil = time + 5.5;
    const box = $('radio'); if (!box) return;
    if (box.style && box.style.setProperty) box.style.setProperty('--radio', CHIP_COLOR);
    $('radio-icon').textContent = '💾'; $('radio-name').textContent = title; $('radio-text').textContent = text;
    box.classList.remove('hidden', 'radio-down');
  }
  // A spinning circuit chip; the high one floats on a light beam above the road.
  function drawDataChip(s) {
    const a = s.p1, b = s.p2, c = s.chip, width = lerp(a.w, b.w, .5), x = lerp(a.x, b.x, .5) + width * c.lane, y = lerp(a.y, b.y, .5);
    const r = width * .1; if (r < 2) return;
    const lift = c.high ? r * 6 : r * 1.8, cy = y - lift - Math.sin(time * 3 + c.n) * r * .3;
    ctx.save();
    ctx.globalAlpha = .3; ctx.fillStyle = CHIP_COLOR; ctx.beginPath(); ctx.ellipse(x, y, r * 1.2, r * .3, 0, 0, TAU); ctx.fill();
    if (c.high) { ctx.globalAlpha = .3; ctx.fillRect(x - r * .3, cy, r * .6, y - cy); }
    ctx.globalAlpha = 1; ctx.translate(x, cy); ctx.scale(.45 + .55 * Math.abs(Math.cos(time * 2.4 + c.n)), 1);
    ctx.shadowColor = CHIP_COLOR; ctx.shadowBlur = 28; ctx.fillStyle = '#062a24'; ctx.strokeStyle = CHIP_COLOR; ctx.lineWidth = Math.max(1.2, r * .12);
    ctx.fillRect(-r, -r, r * 2, r * 2); ctx.strokeRect(-r, -r, r * 2, r * 2); ctx.shadowBlur = 0;
    ctx.fillStyle = CHIP_COLOR;
    for (let i = -1; i <= 1; i++) { ctx.fillRect(i * r * .55 - r * .1, -r * 1.35, r * .2, r * .3); ctx.fillRect(i * r * .55 - r * .1, r * 1.05, r * .2, r * .3); ctx.fillRect(-r * 1.35, i * r * .55 - r * .1, r * .3, r * .2); ctx.fillRect(r * 1.05, i * r * .55 - r * .1, r * .3, r * .2); }
    ctx.fillRect(-r * .45, -r * .45, r * .9, r * .9); ctx.fillStyle = '#062a24'; ctx.fillRect(-r * .2, -r * .2, r * .4, r * .4);
    ctx.restore();
  }
  // Stats screen: the data log (lore per circuit, missing chips stay encrypted).
  function renderDataLog() {
    $('data-count').textContent = `${chipTotal()}/${CHIP_TOTAL} CHIPS FOUND`;
    $('data-log').innerHTML = DATA_LORE.map((lines, i) => `<div class="data-track"><b>${tracks[i].name} <i>${[0, 1, 2].map(n => chipHas(i, n) ? '◆' : '◇').join('')}</i></b>${lines.map((l, n) => chipHas(i, n) ? `<p>${l}</p>` : '<p class="locked">▒▒▒ ENCRYPTED ▒▒▒</p>').join('')}</div>`).join('');
  }
  // ==== Epochs (mutator): every lap is another era. 1985 is a green vector world where pixel walls stand on the road,
  // 2097 is the race as it is, 3000 is a crystal future where crystal shards grow out of the asphalt and slow the ship
  // down. The look is a GPU filter on the race canvas (cheap); the walls and shards share sites that sit empty in 2097.
  const EPOCHS = [
    { year: 1985, name: 'VECTOR AGE', color: '#5dff7a' },
    { year: 2097, name: 'NEON AGE', color: '#ff4eb8' },
    { year: 3000, name: 'CRYSTAL AGE', color: '#9ff4ff' },
  ];
  let epochIndex = -1, epochHits = new Set(), epochsSeen = 0;
  const epochsOn = () => mutator('epochs') && !customRun;
  const epochOf = l => epochsOn() ? (l - 1) % 3 : 1;
  function placeEpochSites() {
    for (const s of segments) delete s.epoch;
    if (!epochsOn()) return;
    const free = s => !s.clear && !s.fork && !s.tube && !s.loop && !s.collapse && !s.zerog && !s.teleport && !s.pit && !s.chip && !s.prop && !s.hazard && !s.trampoline && !s.stargate && !s.powerup && !s.shortcut && s.shortcutLead === undefined;
    // One site at least every 14 segments where the road is free (the next free segment after each mark).
    for (let i = START_GRID + 40, last = -99, k = 0; i < COUNT - 20; i++) {
      if (i - last < 14 || !free(segments[i])) continue;
      segments[i].epoch = { lane: [-.5, 0, .5, -.25, .25][k++ % 5] }; last = i;
    }
  }
  function resetEpochs() { epochIndex = -1; epochHits = new Set(); epochsSeen = 0; document.body.classList.remove('era-0', 'era-1', 'era-2'); }
  // Called every frame while racing: switches the era when the lap changes.
  function updateEpoch() {
    const e = epochOf(lap);
    if (e === epochIndex) return;
    const first = epochIndex < 0; epochIndex = e;
    document.body.classList.remove('era-0', 'era-1', 'era-2'); if (epochsOn()) document.body.classList.add(`era-${e}`);
    if (!epochsOn()) return;
    epochsSeen++;
    const ep = EPOCHS[e]; showCallout(`⌛ ${ep.year}`, ep.color); showMessage(`${ep.name}  /  ${e === 0 ? 'JUMP THE PIXEL WALLS' : e === 2 ? 'DODGE THE CRYSTALS' : 'BACK TO NEON'}`, 1.8);
    if (!first) { screenFlash = Math.max(screenFlash, .5); playToneSweep(e === 0 ? 300 : 1400, e === 0 ? 1200 : 200, .6, e === 0 ? 'square' : 'sine', .06); }
    if (epochsSeen >= 4) unlockAchievement('chrono');
  }
  // Hits on the current segment: a pixel wall (1985) unless jumped, a crystal shard (3000) unless steered round.
  function hitEpochSite(roadSegment, id, track) {
    const site = roadSegment.epoch;
    if (!site || epochIndex === 1 || epochHits.has(id) || mode !== 'racing') return;
    if (Math.abs(playerX - site.lane * track.width) > .16 * track.width) return;
    if (epochIndex === 0 && jumpHeight > 35) return;
    epochHits.add(id); shake = .7; playImpactSound(.8);
    if (epochIndex === 0) {
      speed *= .8; showMessage('PIXEL WALL!  ' + shieldText(10), 1); createExplosion(distance + 1050, site.lane * track.width, '#5dff7a', .6);
      if (damageShield(10)) updateHUD();
    } else {
      speed *= .7; showMessage('CRYSTAL SHATTERED!  /  SPEED -30%', 1); createExplosion(distance + 1050, site.lane * track.width, '#9ff4ff', .7);
    }
  }
  // 1985: a green wireframe block; 3000: a cluster of glowing crystal shards.
  function drawEpochSite(s) {
    if (epochIndex === 1 || epochIndex < 0) return;
    const a = s.p1, b = s.p2, w = lerp(a.w, b.w, .5), x = lerp(a.x, b.x, .5) + w * s.epoch.lane, y = lerp(a.y, b.y, .5), r = w * .13;
    if (r < 2) return;
    ctx.save();
    if (epochIndex === 0) {
      const h = r * 1.6, d = r * .5;
      ctx.strokeStyle = '#5dff7a'; ctx.lineWidth = Math.max(1, r * .08); ctx.fillStyle = '#04280c'; ctx.shadowColor = '#5dff7a'; ctx.shadowBlur = 12;
      ctx.fillRect(x - r, y - h, r * 2, h); ctx.strokeRect(x - r, y - h, r * 2, h);
      ctx.beginPath(); ctx.moveTo(x - r, y - h); ctx.lineTo(x - r + d, y - h - d); ctx.lineTo(x + r + d, y - h - d); ctx.lineTo(x + r, y - h); ctx.moveTo(x + r + d, y - h - d); ctx.lineTo(x + r + d, y - d); ctx.lineTo(x + r, y); ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalAlpha = .5;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - r, y - h * k / 4); ctx.lineTo(x + r, y - h * k / 4); ctx.moveTo(x - r + r * k / 2, y - h); ctx.lineTo(x - r + r * k / 2, y); ctx.stroke(); }
    } else {
      ctx.shadowColor = '#9ff4ff'; ctx.shadowBlur = 18;
      for (const [dx, hh, tilt] of [[-.55, 1.5, -.25], [0, 2.3, 0], [.5, 1.7, .3]]) {
        const bx = x + dx * r, top = y - hh * r, lean = tilt * r;
        const g = ctx.createLinearGradient(bx, top, bx, y); g.addColorStop(0, '#effeff'); g.addColorStop(1, '#3fa8ff88');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - r * .32, y); ctx.lineTo(bx + lean, top); ctx.lineTo(bx + r * .32, y); ctx.closePath(); ctx.fill();
      }
      ctx.shadowBlur = 0; ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = Math.max(1, r * .05); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 2.3 * r); ctx.stroke();
    }
    ctx.restore();
  }
  // ==== Black hole escape (game mode): a black hole swallows the circuit behind the ship. It starts slower than the ship
  // and speeds up every second; it never falls more than ESC_MAX_GAP behind. Every ESC_LEVEL_KM the track warps wilder
  // (stronger curves). The score is the distance before the hole catches up. Rivals it reaches are swallowed.
  const ESC_START_GAP = 6000, ESC_MAX_GAP = 9000, ESC_SPEED = 10000, ESC_ACCEL = 50, ESC_LEVEL_KM = 1.2, ESC_COLOR = '#b06bff';
  /** @type {any} */
  let escapeRun = null;
  let curveWarp = 1;
  const escapeKm = () => distance / BASE_LENGTH * KM_PER_LAP;
  // The result card speaks in kilometres for an escape; every other race gets its usual labels back.
  const ESC_LABELS = ['result-of', 'result-time-label', 'result-lap-label'];
  /** @type {string[] | null} */
  let resultLabels = null;
  function escapeLabels(on) {
    resultLabels = resultLabels || ESC_LABELS.map(id => $(id).textContent);
    const text = on ? ['KM', 'TIME SURVIVED', 'TRACK WARP'] : resultLabels;
    ESC_LABELS.forEach((id, i) => { $(id).textContent = text[i]; });
  }
  function startEscape() {
    escapeLabels(false); curveWarp = 1; document.body.classList.remove('hole-near');
    escapeRun = gameMode() === 'escape' && !customRun ? { hole: null, last: 0, t: 0, level: 0, swallowed: 0 } : null;
  }
  function updateEscape(dt) {
    if (!escapeRun || mode !== 'racing') return;
    const e = escapeRun; e.t += dt;
    // Placed on the first racing frame: startRace resets the distance after the mode is set up.
    if (e.hole === null) e.hole = distance - ESC_START_GAP;
    // Set back by a fall (loop gap, collapsed bridge)? The hole is set back just as far: no instant swallow.
    if (distance < e.last) e.hole -= e.last - distance;
    e.last = distance;
    // It winds up over the first four seconds, so a standing start is not swallowed.
    e.hole = Math.max(e.hole + (ESC_SPEED + e.t * ESC_ACCEL) * Math.min(1, e.t / 4) * dt, distance - ESC_MAX_GAP);
    const gap = distance - e.hole;
    document.body.classList.toggle('hole-near', gap < 2500);
    if (gap < 2500) shake = Math.max(shake, (2500 - gap) / 2500 * .5);
    for (const r of rivals) if (r.alive && r.distance - 1050 < e.hole) { r.alive = false; e.swallowed++; }
    const level = Math.floor(escapeKm() / ESC_LEVEL_KM);
    if (level > e.level) {
      e.level = level; curveWarp = Math.min(2.6, 1 + level * .2);
      showCallout(`🕳 WARP ${level}`, ESC_COLOR); showMessage(`THE TRACK TWISTS  /  CURVES ×${curveWarp.toFixed(1)}`, 1.6);
      playToneSweep(180, 60, .7, 'sawtooth', .07); screenFlash = Math.max(screenFlash, .3);
    }
    if (escapeKm() >= 10) unlockAchievement('horizon');
    if (gap <= 0) { showMessage('SWALLOWED BY THE BLACK HOLE', 2); playExplosionSound(1.4); finishEscape(); }
  }
  function finishEscape() {
    hideRadio(); recordRaceStats(false);
    const km = escapeKm(), best = profile.stats.escapeBest || 0, record = km > best;
    if (record) profile.stats.escapeBest = km;
    saveProfile(); addCredits(Math.round(km * 40), `${km.toFixed(1)} KM ESCAPED`);
    mode = 'finished'; boosting = false; invasionArmed = false; advanceTrack = false; curveWarp = 1;
    document.body.classList.remove('boosting', 'hole-near'); document.body.classList.add('paused');
    $('result-eyebrow').textContent = `BLACK HOLE ESCAPE / ${tracks[trackIndex].name}`; $('result-title').textContent = record ? 'NEW RECORD!' : 'SWALLOWED.';
    $('result-position').textContent = km.toFixed(1); $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = `WARP ${escapeRun.level}  ·  ${escapeRun.swallowed} RIVALS SWALLOWED`;
    $('result-record').textContent = record ? `✦ ${km.toFixed(1)} KM — NEW RECORD` : `${km.toFixed(1)} KM  ·  RECORD ${best.toFixed(1)} KM`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    escapeLabels(true); $('results').classList.remove('hidden');
    soundEffect(220, .8); if (record) playFanfare();
  }
  // The hole rises from the bottom of the screen as it closes in: a black core, a spinning purple accretion ring.
  function drawEscapeHole() {
    if (!escapeRun || escapeRun.hole === null) return;
    const gap = Math.max(0, distance - escapeRun.hole), near = 1 - Math.min(1, gap / ESC_MAX_GAP);
    const r = Math.max(W, H) * (.12 + near * .55), cx = W / 2, cy = H + r * (.75 - near * .45);
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, r * .2, cx, cy, r);
    g.addColorStop(0, '#000000'); g.addColorStop(.55, '#05000c'); g.addColorStop(.8, '#3a0a6acc'); g.addColorStop(1, '#b06bff00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.lineWidth = Math.max(2, r * .03);
    for (let k = 0; k < 6; k++) {
      const a0 = time * (1.6 + k * .2) + k * 1.05;
      ctx.strokeStyle = k % 2 ? '#ff4eb8aa' : '#b06bffcc'; ctx.beginPath(); ctx.arc(cx, cy, r * (.62 + k * .045), a0, a0 + .9); ctx.stroke();
    }
    ctx.restore();
  }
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
  // ==== Galaxy tour: a roguelike run across a star map of six sectors with branching routes.
  // Every sector offers two or three nodes linked to the next sector: races (top 3 to go on), elite races (faster
  // rivals, double pay and a free perk), repair docks, a black market selling perks and signals with random events.
  // Hull and lives carry over from race to race; a wreck or a finish outside the top 3 costs a life. The flagship race
  // in the last sector must be won. Race money piles up in the tour bank, paid out in full for a win, half otherwise.
  // The tour lives in the profile, so it survives a reload.
  const TOUR_SECTORS = 6, TOUR_PERK_PRICE = 150, TOUR_WIN_BONUS = 500;
  const TOUR_NODES = {
    race: { icon: '🏁', name: 'RACE' }, elite: { icon: '☠', name: 'ELITE RACE' }, repair: { icon: '🔧', name: 'REPAIR DOCK' },
    shop: { icon: '🛒', name: 'BLACK MARKET' }, event: { icon: '📡', name: 'SIGNAL' }, final: { icon: '👾', name: 'FLAGSHIP' },
  };
  const TOUR_PERKS = {
    armor: { icon: '🛡', name: 'ARMOR PLATING', info: '-20% damage' },
    core: { icon: '⚡', name: 'OVERDRIVE CORE', info: '+4% top speed' },
    salvage: { icon: '🛰', name: 'SALVAGE DRONE', info: '+25% race pay' },
    life: { icon: '♥', name: 'SPARE HULL', info: '+1 life' },
  };
  const TOUR_EVENTS = {
    smuggler: 'A SMUGGLER PAYS FOR AN ESCORT  ·  +200 CR TO THE BANK',
    storm: 'ION STORM  ·  HULL -25%',
    derelict: 'DERELICT FREIGHTER  ·  SALVAGED A FREE PERK',
    ambush: 'AMBUSH AHEAD  ·  NEXT RACE STARTS WITH -20% HULL BUT PAYS DOUBLE',
  };
  const tourRandom = seed => () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Function declarations, not consts: topSpeed() and damageShield() call these, also before this part has loaded.
  function tourOn() { return !!(profile.tour && !profile.tour.over); }
  function tourPerk(id) { return tourRun && tourOn() && (profile.tour.perks[id] || 0) > 0; }
  function tourDamage() { return tourPerk('armor') ? .8 : 1; }
  function tourSpeed() { return tourPerk('core') ? 1.04 : 1; }
  // A map: five sectors of two or three nodes, then the flagship. Links go to the nodes in the next sector that sit
  // at about the same height, so the routes branch and merge.
  function makeTourMap(seed) {
    const rnd = tourRandom(seed), open = Math.max(1, Math.min(tracks.length, profile.unlocked || 1)), map = [];
    for (let c = 0; c < TOUR_SECTORS - 1; c++) {
      const n = c === 0 ? 2 : 2 + Math.floor(rnd() * 2), col = [];
      for (let i = 0; i < n; i++) {
        const r = rnd(), t = c === 0 ? 'race' : r < .45 ? 'race' : r < .6 ? 'elite' : r < .73 ? 'repair' : r < .86 ? 'shop' : 'event';
        col.push({ t, k: Math.floor(rnd() * open), l: [] });
      }
      if (!col.some(x => x.t === 'race' || x.t === 'elite')) col[Math.floor(rnd() * n)].t = 'race';
      map.push(col);
    }
    const bossTracks = [9, 10, 11, 12].filter(i => i < open);
    map.push([{ t: 'final', k: bossTracks.length ? bossTracks[Math.floor(rnd() * bossTracks.length)] : open - 1, l: [] }]);
    for (let c = 0; c < map.length - 1; c++) {
      const a = map[c], b = map[c + 1], pos = (i, len) => len === 1 ? .5 : i / (len - 1);
      a.forEach((node, i) => { b.forEach((_, j) => { if (Math.abs(pos(i, a.length) - pos(j, b.length)) <= .5) node.l.push(j); }); });
    }
    return map;
  }
  function newTour(seed = Math.floor(Math.random() * 1e9)) {
    profile.tour = { seed, map: makeTourMap(seed), c: -1, i: -1, hull: 100, lives: Math.max(2, startLives()), bank: 0, perks: {}, ambush: false, over: false, won: false, note: 'PICK A ROUTE INTO SECTOR 1.' };
    saveProfile(); renderTour();
  }
  // The nodes the player may pick now: all of sector 1 at the start, then the links of the current node.
  const tourReachable = () => { const t = profile.tour; return t.c < 0 ? t.map[0].map((_, i) => i) : t.map[t.c][t.i].l; };
  function pickTourNode(c, i) {
    const t = profile.tour; if (!tourOn()) return;
    if (t.pending) { if (c === t.c && i === t.i) raceTourNode(); return; } // a race left unfinished must be raced again
    if (c !== t.c + 1 || !tourReachable().includes(i)) return;
    const node = t.map[c][i]; t.prevI = t.i; t.c = c; t.i = i; t.choice = null;
    if (node.t === 'race' || node.t === 'elite' || node.t === 'final') { t.pending = true; t.note = 'RACE PENDING  ·  FINISH IT TO GO ON.'; saveProfile(); raceTourNode(); return; }
    if (node.t === 'repair') { t.hull = 100; t.note = 'REPAIR DOCK  ·  HULL RESTORED TO 100%'; }
    if (node.t === 'shop') { t.choice = tourPerkOffer(tourRandom(t.seed + c * 31 + i)); t.note = `BLACK MARKET  ·  ${TOUR_PERK_PRICE} CR FROM THE BANK PER PERK`; }
    if (node.t === 'event') {
      const keys = Object.keys(TOUR_EVENTS), ev = keys[Math.floor(tourRandom(t.seed + c * 17 + i)() * keys.length)];
      if (ev === 'smuggler') t.bank += 200;
      if (ev === 'storm') t.hull = Math.max(10, t.hull - 25);
      if (ev === 'derelict') grantTourPerk(tourPerkOffer(tourRandom(t.seed + c * 7 + i))[0]);
      if (ev === 'ambush') t.ambush = true;
      t.note = TOUR_EVENTS[ev];
    }
    soundEffect(660, .12, 'triangle'); saveProfile(); renderTour();
  }
  // Two different perks, SPARE HULL always possible, the others only once.
  function tourPerkOffer(rnd) {
    const pool = Object.keys(TOUR_PERKS).filter(id => id === 'life' || !profile.tour.perks[id]), out = [];
    while (out.length < 2 && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  }
  function grantTourPerk(id) {
    const t = profile.tour; if (!id) return;
    t.perks[id] = (t.perks[id] || 0) + 1; if (id === 'life') t.lives++;
  }
  function buyTourPerk(id) {
    const t = profile.tour; if (!tourOn() || !t.choice || !t.choice.includes(id) || t.bank < TOUR_PERK_PRICE) return;
    t.bank -= TOUR_PERK_PRICE; grantTourPerk(id); t.choice = null; t.note = `BOUGHT ${TOUR_PERKS[id].name}`;
    playToneSweep(500, 1100, .2, 'triangle', .05); saveProfile(); renderTour();
  }
  function raceTourNode() {
    closeDialogs(); if (gameMode() !== 'race') setSetting('gameMode', 'race');
    const t = profile.tour, node = t.map[t.c][t.i];
    customRun = false; grandFinale = false; tourRun = true; selectTrack(node.k - trackIndex); startRace();
  }
  // Called by startRace: the tour's hull, lives and rival pace.
  function applyTour() {
    if (!tourRun || !tourOn()) { tourRun = false; return; }
    const t = profile.tour, node = t.map[t.c][t.i];
    if (t.ambush) { t.ambush = false; t.ambushPaid = true; saveProfile(); }
    shield = Math.max(10, t.hull - (t.ambushPaid ? 20 : 0)); lives = t.lives;
    if (node.t === 'elite' || node.t === 'final') rivals.forEach(r => { r.speed *= node.t === 'final' ? 1.08 : 1.06; });
    $('hud-track').textContent = `🌌 SECTOR ${t.c + 1}/${TOUR_SECTORS} · ${TOUR_NODES[node.t].name} · ${tracks[trackIndex].name}`;
  }
  // Called at the finish (wrecked = shields down with no life left). Returns the line for the results screen.
  function tourRaceDone(wrecked) {
    const t = profile.tour, node = t.map[t.c][t.i], need = node.t === 'final' ? 1 : 3, place = wrecked ? wreckRank : rank;
    const pass = !wrecked && place <= need;
    t.hull = wrecked ? 60 : Math.max(10, Math.round(shield)); t.lives = wrecked ? 0 : lives; t.pending = false;
    let line;
    if (pass) {
      let pay = 120 + t.c * 60; if (node.t === 'elite') pay *= 2; if (t.perks.salvage) pay = Math.round(pay * 1.25);
      if (t.ambushPaid) pay *= 2;
      t.bank += pay; line = `🌌 SECTOR ${t.c + 1} CLEARED  ·  +${pay} CR TO THE TOUR BANK`;
      if (node.t === 'elite') { const p = tourPerkOffer(tourRandom(t.seed + t.c * 13))[0]; grantTourPerk(p); line += `  ·  ${TOUR_PERKS[p].name}`; }
      if (node.t === 'final') { t.won = true; t.bank += TOUR_WIN_BONUS; line = endTour(true); }
      else t.note = `SECTOR ${t.c + 1} CLEARED. PICK A ROUTE INTO SECTOR ${t.c + 2}.`;
    } else {
      t.lives = Math.max(0, (wrecked ? 1 : t.lives) - 1);
      if (t.lives <= 0) line = endTour(false);
      else { t.c--; t.i = t.c < 0 ? -1 : t.prevI; line = `🌌 P${place}  ·  TOP ${need} NEEDED  ·  -1 LIFE, TRY AGAIN`; t.note = 'LOST A LIFE. THE SECTOR IS STILL OPEN.'; }
    }
    t.ambushPaid = false; saveProfile(); renderTour();
    invasionArmed = false; advanceTrack = false;
    const again = $('again').firstElementChild; if (again) again.textContent = t.over ? 'BACK TO THE GARAGE' : '🌌 BACK TO THE STAR MAP';
    return line;
  }
  function endTour(won) {
    const t = profile.tour, pay = won ? t.bank : Math.floor(t.bank / 2);
    t.over = true; t.won = won; t.note = won ? `TOUR WON  ·  ${pay} CR PAID OUT` : `TOUR OVER IN SECTOR ${t.c + 1}  ·  ${pay} CR PAID OUT`;
    const st = profile.stats; st.tourBest = Math.max(st.tourBest || 0, won ? TOUR_SECTORS : t.c + 1);
    if (won) { st.toursWon = (st.toursWon || 0) + 1; unlockAchievement('tour'); }
    if (pay) addCredits(pay, won ? 'GALAXY TOUR' : 'TOUR PAYOUT');
    saveProfile();
    return `🌌 ${t.note}`;
  }
  function showTourLine(line) { $('result-tour').textContent = line; $('result-tour').classList.remove('hidden'); }
  function abandonTour() { if (!tourOn()) return; endTour(false); renderTour(); }
  function renderTour() {
    const b = $('open-tour'), t = profile.tour, on = tourOn();
    if (b) b.textContent = on ? `🌌 GALAXY TOUR  ·  SECTOR ${Math.max(1, t.c + 1)}/${TOUR_SECTORS}` : '🌌 GALAXY TOUR';
    const map = $('tour-map'); if (!map) return;
    $('tour-new').classList.toggle('hidden', on); $('tour-abandon').classList.toggle('hidden', !on);
    if (!t) { map.innerHTML = ''; $('tour-status').textContent = 'SIX SECTORS  ·  HULL AND LIVES CARRY OVER  ·  WIN THE FLAGSHIP RACE'; $('tour-note').textContent = ''; $('tour-choice').innerHTML = ''; $('tour-perks').textContent = ''; return; }
    const reach = on ? tourReachable() : [];
    map.innerHTML = t.map.map((col, c) => `<div class="tour-col"><small>${c + 1}</small>${col.map((node, i) => {
      const here = c === t.c && i === t.i, open = on && (t.pending ? here : c === t.c + 1 && reach.includes(i)), past = c < t.c || here;
      const label = node.t === 'race' || node.t === 'elite' || node.t === 'final' ? tracks[node.k].name : TOUR_NODES[node.t].name;
      return `<button type="button" class="tour-node tour-${node.t}${here ? ' current' : ''}${open ? ' open' : ''}${past && !here ? ' past' : ''}" data-c="${c}" data-i="${i}"${open ? '' : ' disabled'}><b>${TOUR_NODES[node.t].icon}</b><span>${label}</span></button>`;
    }).join('')}</div>`).join('');
    $('tour-status').textContent = `SECTOR ${Math.max(1, t.c + 1)}/${TOUR_SECTORS}  ·  HULL ${t.hull}%  ·  LIVES ${t.lives}  ·  BANK ${t.bank} CR`;
    $('tour-note').textContent = t.note || '';
    const perks = Object.entries(t.perks).filter(([, n]) => n > 0).map(([id, n]) => `${TOUR_PERKS[id].icon} ${TOUR_PERKS[id].name}${n > 1 ? ` ×${n}` : ''}`);
    $('tour-perks').textContent = perks.length ? perks.join('  ·  ') : '';
    $('tour-choice').innerHTML = on && t.choice ? t.choice.map(id => `<button type="button" class="setup-option tour-perk" data-perk="${id}"${t.bank < TOUR_PERK_PRICE ? ' disabled' : ''}>${TOUR_PERKS[id].icon} ${TOUR_PERKS[id].name}  ·  ${TOUR_PERKS[id].info}</button>`).join('') : '';
  }
  function openTour() { renderTour(); openDialog('tour-screen'); }
  $('open-tour').addEventListener('click', openTour);
  $('tour-new').addEventListener('click', () => newTour());
  $('tour-abandon').addEventListener('click', abandonTour);
  $('tour-map').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('.tour-node'); if (n) pickTourNode(Number(n.getAttribute('data-c')), Number(n.getAttribute('data-i'))); });
  $('tour-choice').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-perk]'); if (n) buyTourPerk(n.getAttribute('data-perk')); });
  renderTour();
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
  // ==== Grind rails: glowing rails run along the road edge in stretches (some on both sides). Steer onto one and the
  // ship locks on and grinds: faster, throwing sparks, and the grind time pays a GRIND stunt when you leave. Steering
  // away jumps off; where rails run on both sides it hops across to the other rail instead (RAIL HOP).
  const RAIL_LANE = .84, RAIL_LEN = 44, RAIL_MIN = 20, RAIL_HOP = .3;
  let grind = null, grindCooldown = 0, grindTotal = 0;
  function placeRails() {
    for (const s of segments) delete s.rail;
    if (customRun && customTrack) return;
    // Structures (tubes, loops, forks, zones) and edge items rule a rail out; items in the middle of the road do not.
    const inner = o => !o || Math.abs(o.lane) + (o.radius || .1) < RAIL_LANE - .1;
    const free = s => !s.clear && !s.fork && !s.tube && !s.loop && !s.collapse && !s.zerog && !s.teleport && !s.pit && !s.chip && !s.prop && !s.shortcut && s.shortcutLead === undefined
      && inner(s.hazard) && inner(s.trampoline) && inner(s.stargate) && inner(s.powerup);
    let n = 0;
    for (let i = START_GRID + 20; i < COUNT - RAIL_MIN - 4;) {
      let run = 0; while (i + run < COUNT - 2 && run < RAIL_LEN + 4 && free(segments[i + run])) run++;
      if (run < RAIL_MIN + 4) { i += run + 1; continue; }
      const len = run - 4, sides = n % 2 === 1 ? [-1, 1] : [(n + trackIndex) % 2 ? 1 : -1];
      for (let j = 0; j < len; j++) segments[i + 2 + j].rail = { sides, k: j, len };
      n++; i += len + 90;
    }
  }
  function endGrind(track) {
    if (!grind) return;
    const secs = time - grind.started;
    if (secs > .3) stunt('GRIND', Math.round(30 + secs * 55));
    grindTotal += secs; if (grindTotal >= 4) unlockAchievement('grinder');
    playerX = grind.side * (RAIL_LANE - .1) * track.width; grind = null; grindCooldown = .5;
  }
  // Returns nothing: it moves the ship along the rail (and keeps its speed up) while grinding.
  function updateGrind(dt, seg, track, steer) {
    grindCooldown = Math.max(0, grindCooldown - dt);
    const r = seg.rail;
    if (grind && grind.hop) {
      const h = grind.hop; h.t = Math.min(1, h.t + dt / RAIL_HOP);
      playerX = lerp(h.from, h.to, h.t * h.t * (3 - 2 * h.t)) * track.width; jumpHeight = Math.max(jumpHeight, Math.sin(h.t * Math.PI) * 70);
      if (h.t >= 1) { grind.side = -grind.side; grind.hop = null; grind.away = 0; stunt('RAIL HOP', 90); playToneSweep(900, 1800, .12, 'triangle', .04); }
      return;
    }
    if (grind) {
      if (!r || !r.sides.includes(grind.side) || mode !== 'racing') { endGrind(track); return; }
      if (steer * grind.side < -.45) {
        grind.away += dt;
        if (grind.away > .16) {
          if (r.sides.includes(-grind.side) && r.k < r.len - 4) grind.hop = { t: 0, from: grind.side * RAIL_LANE, to: -grind.side * RAIL_LANE };
          else endGrind(track);
          return;
        }
      } else grind.away = 0;
      playerX = grind.side * RAIL_LANE * track.width;
      if (!boosting) speed = Math.min(Math.max(speed, speed + 2600 * dt), 12400 * machines[shipIndex].top * topSpeed());
      energy = Math.min(100, energy + dt * 6);
      if (random(time * 97) < .7) particles.push({ x: W * .5 + grind.side * 42, y: H * .8, vx: -grind.side * random(time * 51) * 320 - 60 * grind.side, vy: -random(time * 71) * 380, life: .35, color: random(time * 33) > .5 ? '#ffd35a' : '#ffffff' });
      return;
    }
    if (!r || grindCooldown > 0 || jumpHeight > 30 || mode !== 'racing') return;
    for (const side of r.sides) {
      if (Math.abs(playerX - side * RAIL_LANE * track.width) < .07 * track.width) {
        grind = { side, started: time, away: 0, hop: null }; playerX = side * RAIL_LANE * track.width;
        playToneSweep(300, 700, .18, 'sawtooth', .04); showMessage('GRINDING!', .6); buzz([15]);
        return;
      }
    }
  }
  // The rail: a glowing bar on short posts along the road edge.
  function drawRail(s, a, b, t) {
    if (a.w < 2) return;
    const h = k => k.w * .035;
    for (const side of s.rail.sides) {
      const ax = a.x + a.w * side * RAIL_LANE, bx = b.x + b.w * side * RAIL_LANE, color = grind && grind.side === side ? '#ffd35a' : t.second;
      if (s.rail.k % 3 === 0) line(ax, a.y, ax, a.y - h(a), '#8a8ab0', Math.max(1, a.w * .012));
      line(ax, a.y - h(a), bx, b.y - h(b), color + '55', Math.max(2, a.w * .045));
      line(ax, a.y - h(a), bx, b.y - h(b), color, Math.max(1, a.w * .018));
      if (s.rail.k === 0 || s.rail.k === s.rail.len - 1) { ctx.fillStyle = color; ctx.fillRect(ax - a.w * .012, a.y - h(a) - a.w * .012, a.w * .024, a.w * .024); }
    }
  }
  // ==== Two race modes: knock-out and checkpoint rush.
  // ---- Knock-out: six laps; each time the player crosses the line the back of the field is out, until four are left.
  const KO_KEEP = [24, 18, 12, 8, 4];
  /** @type {any} */
  let knockout = null;
  // Called when the player completes a lap (not the last one). Returns true when the player is the one knocked out.
  function knockoutLap() {
    const keep = KO_KEEP[laps.length - 1];
    if (!knockout || !keep) return false;
    if (rank > keep) { knockout.out = laps.length; showKnockoutResults(); return true; }
    const out = rivals.filter(r => r.alive).sort((a, b) => b.distance - a.distance).slice(keep - 1);
    for (const r of out) { r.alive = false; r.boosting = false; r.dying = null; r.knockedOut = true; }
    const next = KO_KEEP[laps.length];
    showCallout(`⛔ ${out.length} KNOCKED OUT`, '#ff456d');
    showMessage(next ? `${keep} PILOTS LEFT  ·  NEXT CUT: TOP ${next}` : `FINAL ${keep}  ·  WIN IT!`, 2.2);
    playToneSweep(1200, 300, .5, 'sawtooth', .05); buzz([20, 30, 20]);
    return false;
  }
  // In the second half of a lap a pilot outside the cut gets a warning (and a red pulse round the screen).
  function updateKnockout() {
    if (!knockout || mode !== 'racing') return;
    const keep = KO_KEEP[laps.length], danger = !!keep && rank > keep && mod(distance, LENGTH) > LENGTH * .5;
    document.body.classList.toggle('ko-danger', danger);
    if (danger && time - (knockout.warnAt || -9) > 3) { knockout.warnAt = time; showMessage(`⛔ KNOCK-OUT ZONE  ·  P${rank}  ·  TOP ${keep} GO THROUGH`, 1.4); }
  }
  function showKnockoutResults() {
    hideRadio(); recordRaceStats(false);
    addCredits(knockout.out * 30, `SURVIVED ${knockout.out} LAPS`);
    mode = 'finished'; boosting = false; invasionArmed = false; advanceTrack = false;
    document.body.classList.remove('boosting', 'ko-danger'); document.body.classList.add('paused');
    $('result-eyebrow').textContent = `KNOCK-OUT / ${tracks[trackIndex].name}`; $('result-title').textContent = 'KNOCKED OUT.';
    $('result-position').textContent = String(rank).padStart(2, '0'); $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = formatTime(Math.min(...laps));
    $('result-record').textContent = `OUT AFTER LAP ${knockout.out}  ·  ONLY THE TOP ${KO_KEEP[knockout.out - 1]} WENT THROUGH`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    $('results').classList.remove('hidden');
    playToneSweep(600, 120, .8, 'sawtooth', .05); robotSay('Knocked out!', 'knocked-out');
  }
  function knockoutWon() {
    if (!knockout || rank !== 1) return;
    profile.stats.koWins = (profile.stats.koWins || 0) + 1; saveProfile(); unlockAchievement('knockout');
  }
  // ---- Checkpoint rush: the clock counts down and every checkpoint gate adds time, a little less each time. No finish line.
  const CP_SPACING = 200, CP_START = 20, CP_BONUS = 6, CP_BONUS_MIN = 3.5, CP_COLOR = '#ffd35a';
  /** @type {any} */
  let cpRun = null;
  const cpBonus = () => Math.max(CP_BONUS_MIN, CP_BONUS - cpRun.count * .1);
  const isCheckpoint = index => index % CP_SPACING === CP_SPACING / 2;
  function updateCheckpoints(dt, prevDistance) {
    if (!cpRun || mode !== 'racing') return;
    cpRun.left -= dt;
    for (let w = Math.floor((prevDistance + 1050) / SEG) + 1; w <= Math.floor((distance + 1050) / SEG); w++) if (isCheckpoint(mod(w, COUNT))) passCheckpoint();
    document.body.classList.toggle('cp-low', cpRun.left < 5);
    if (cpRun.left <= 0) { cpRun.left = 0; finishCheckpoint(); }
  }
  function passCheckpoint() {
    const bonus = cpBonus(); cpRun.left += bonus; cpRun.count++;
    showCallout(`+${bonus.toFixed(1)} S`, CP_COLOR); showMessage(`CHECKPOINT ${cpRun.count}`, 1);
    soundEffect(1320, .12, 'triangle'); soundEffect(1760, .16, 'triangle'); screenFlash = Math.max(screenFlash, .12);
    if (cpRun.count >= 30) unlockAchievement('clock');
  }
  function finishCheckpoint() {
    hideRadio(); recordRaceStats(false);
    const bests = profile.stats.cpBest = profile.stats.cpBest || {}, best = bests[trackIndex] || 0, record = cpRun.count > best;
    if (record) bests[trackIndex] = cpRun.count;
    saveProfile(); addCredits(cpRun.count * 12, `${cpRun.count} CHECKPOINTS`);
    mode = 'finished'; boosting = false; invasionArmed = false; advanceTrack = false;
    document.body.classList.remove('boosting', 'cp-low'); document.body.classList.add('paused');
    const km = distance / BASE_LENGTH * KM_PER_LAP;
    $('result-eyebrow').textContent = `CHECKPOINT RUSH / ${tracks[trackIndex].name}`; $('result-title').textContent = record ? 'NEW RECORD!' : 'TIME UP.';
    $('result-position').textContent = String(cpRun.count).padStart(2, '0'); $('result-time').textContent = formatTime(elapsed);
    $('result-lap').textContent = `${km.toFixed(1)} KM`;
    $('result-record').textContent = record ? `✦ ${cpRun.count} CHECKPOINTS — NEW RECORD` : `${cpRun.count} CHECKPOINTS  ·  RECORD ${best}`;
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    $('results').classList.remove('hidden');
    soundEffect(440, .6); if (record) playFanfare(); else robotSay('Time up!', 'time-up');
  }
  // A gold gate across the road with a chequered banner.
  function drawCheckpointGate(s, b) {
    const h = b.w * .95, x0 = b.x - b.w * 1.1, x1 = b.x + b.w * 1.1, top = b.y - h, pw = Math.max(2, b.w * .045), bh = h * .17;
    if (b.w < 6) return;
    ctx.save(); ctx.shadowColor = CP_COLOR; ctx.shadowBlur = 18; ctx.fillStyle = CP_COLOR;
    ctx.fillRect(x0 - pw, top, pw, h); ctx.fillRect(x1, top, pw, h); ctx.shadowBlur = 0;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? CP_COLOR : '#1a1030'; ctx.fillRect(x0 + (x1 - x0) * i / 20, top + bh * j / 2, (x1 - x0) / 20 + 1, bh / 2 + 1); }
    if (bh > 9) {
      ctx.fillStyle = '#09091ae0'; ctx.fillRect(b.x - b.w * .42, top + bh, b.w * .84, bh * 1.1);
      ctx.fillStyle = CP_COLOR; ctx.font = `900 ${bh * .78}px "Barlow Condensed", system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`CHECKPOINT  +${cpBonus().toFixed(1)} S`, b.x, top + bh * 1.55);
    }
    ctx.restore();
  }
  // ==== Pilot licenses: three licenses (B, A, S) of four short tests each. A test is a stunt goal against the clock
  // ("2 × BIG AIR in 25 s"), started right in front of the piece of track it needs. The time decides the medal: gold
  // within half the limit, silver within three quarters, bronze within the limit. A license is earned with a medal in
  // all four tests (credits, a trophy and a paint job); A opens after B, S after A.
  const LICENSES = [
    { id: 'B', track: 0, reward: 300, tests: [
      { id: 'B1', goal: 'DRIFT', n: 2, limit: 40 }, { id: 'B2', goal: 'BIG AIR', n: 2, limit: 25, at: 'trampoline' },
      { id: 'B3', goal: 'UFO DOWN', n: 2, limit: 40 }, { id: 'B4', goal: 'SLIPSTREAM', n: 2, limit: 40 }] },
    { id: 'A', track: 1, reward: 500, tests: [
      { id: 'A1', goal: 'CLOSE PASS', n: 4, limit: 40 }, { id: 'A2', goal: 'TAKEDOWN', n: 3, limit: 45 },
      { id: 'A3', goal: 'RING', n: 4, limit: 25, at: 'fork' }, { id: 'A4', goal: 'LOOP GAP', n: 1, limit: 20, at: 'loop' }] },
    { id: 'S', track: 3, reward: 800, tests: [
      { id: 'S1', goal: 'WALL RIDE', n: 3, limit: 25, at: 'tube' }, { id: 'S2', goal: 'SHORTCUT', n: 1, limit: 20, at: 'shortcut' },
      { id: 'S3', goal: 'COMBO', n: 3, limit: 45 }, { id: 'S4', goal: 'NEMESIS DOWN', n: 1, limit: 60 }] },
  ];
  const MEDALS = ['', '🥉', '🥈', '🥇'], MEDAL_NAMES = ['', 'BRONZE', 'SILVER', 'GOLD'];
  /** @type {any} */
  let licTest = null; // the test picked in the license screen, kept for retries
  /** @type {any} */
  let licRun = null; // { left, count, t } while a test runs
  const licTests = () => LICENSES.flatMap(l => l.tests);
  const licMedal = id => (profile.licenses || {})[id] || 0;
  const licDone = l => l.tests.every(t => licMedal(t.id) > 0);
  const licOpen = i => i === 0 || licDone(LICENSES[i - 1]);
  const licOf = test => LICENSES.find(l => l.tests.includes(test));
  const goalText = test => test.goal === 'COMBO' ? `COMBO ×${test.n}` : `${test.goal} ×${test.n}`;
  function startLicense(test) {
    closeDialogs(); if (gameMode() !== 'race') setSetting('gameMode', 'race');
    customRun = false; grandFinale = false; tourRun = false; licTest = test;
    selectTrack(licOf(test).track - trackIndex); startRace();
  }
  // Where a test starts: a little before the first piece of track it needs (or on the grid).
  function licenseStart(at) {
    const lead = { trampoline: 50, fork: 30, loop: 30, tube: 30, shortcut: SHORTCUT_LEAD + 30 }[at] || 0;
    const index = !at ? -1 : segments.findIndex(s => at === 'trampoline' ? s.trampoline : at === 'fork' ? s.fork : at === 'loop' ? s.loop : at === 'tube' ? s.tube && s.tube.orb !== undefined : at === 'shortcut' ? s.shortcut : false);
    return index < 0 ? 0 : Math.max(0, index - lead) * SEG;
  }
  // Called by startRace.
  function applyLicense() {
    licRun = null; $('lic-goal').classList.add('hidden');
    if (!licTest) return;
    const start = licenseStart(licTest.at);
    distance = start; position = mod(distance, LENGTH); lapStart = 0;
    rivals.forEach(r => { r.distance += start; }); ufos.forEach(u => { if (typeof u.distance === 'number') u.distance += start; });
    licRun = { left: licTest.limit, count: 0, t: 0 };
    $('lap-total').textContent = '∞';
    $('hud-track').textContent = `🎓 ${licTest.id} · ${goalText(licTest)} · ${tracks[trackIndex].name}`;
    renderLicenseGoal();
  }
  function renderLicenseGoal() {
    if (!licRun) return;
    const g = $('lic-goal'); g.classList.remove('hidden');
    g.textContent = `🎓 ${licTest.id}  ·  ${licTest.goal === 'COMBO' ? `COMBO ×${Math.min(licRun.count, licTest.n)}/${licTest.n}` : `${licTest.goal} ${licRun.count}/${licTest.n}`}  ·  🥇 ≤ ${licTest.limit / 2} S`;
  }
  function updateLicense(dt) {
    if (!licRun || mode !== 'racing') return;
    licRun.left -= dt; licRun.t += dt;
    if (licRun.left <= 0) { licRun.left = 0; finishLicense(false); }
  }
  // From stunt(): counts the stunts the test asks for (COMBO: the multiplier reached).
  function licenseStunt(name, mult) {
    if (!licRun || mode !== 'racing') return;
    if (licTest.goal === 'COMBO') licRun.count = Math.max(licRun.count, mult);
    else if (name === licTest.goal) licRun.count++;
    else return;
    renderLicenseGoal();
    if (licRun.count >= licTest.n) finishLicense(true);
  }
  function finishLicense(passed) {
    hideRadio(); recordRaceStats(false);
    const test = licTest, lic = licOf(test), time = licRun.t;
    const medal = passed ? time <= test.limit / 2 ? 3 : time <= test.limit * .75 ? 2 : 1 : 0;
    const before = licMedal(test.id), wasDone = licDone(lic);
    profile.licenses = profile.licenses || {};
    if (medal > before) profile.licenses[test.id] = medal;
    let note = '';
    if (!wasDone && licDone(lic)) {
      addCredits(lic.reward, `${lic.id} LICENSE`); unlockAchievement(`lic-${lic.id.toLowerCase()}`);
      note = `🎓 ${lic.id} LICENSE EARNED!`;
    }
    if (licTests().every(t => licMedal(t.id) === 3)) unlockAchievement('lic-gold');
    saveProfile(); renderLicenses();
    licRun = null; $('lic-goal').classList.add('hidden');
    mode = 'finished'; boosting = false; invasionArmed = false; advanceTrack = false;
    document.body.classList.remove('boosting'); document.body.classList.add('paused');
    $('result-eyebrow').textContent = `PILOT LICENSE / ${test.id} · ${goalText(test)}`;
    $('result-title').textContent = passed ? `${MEDAL_NAMES[medal]} MEDAL.` : 'TEST FAILED.';
    $('result-position').textContent = passed ? MEDALS[medal] : '✕'; document.body.classList.add('license-result');
    $('result-time').textContent = formatTime(time); $('result-lap').textContent = `🥇 ${test.limit / 2} S  ·  🥈 ${test.limit * .75} S`;
    $('result-record').textContent = note || (medal > before ? `✦ NEW BEST: ${MEDAL_NAMES[medal]}` : before ? `BEST: ${MEDAL_NAMES[before]}` : `${goalText(test)} WITHIN ${test.limit} S`);
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    const tests = lic.tests, next = tests[tests.indexOf(test) + 1];
    const again = $('again').firstElementChild; if (again) again.textContent = passed && next ? `NEXT TEST: ${next.id}` : 'RETRY TEST';
    licTest = passed && next ? next : test;
    $('results').classList.remove('hidden');
    if (passed) { soundEffect(880, .5); if (medal === 3) playFanfare(); } else robotSay('Time up!', 'time-up');
  }
  function renderLicenses() {
    const total = licTests().filter(t => licMedal(t.id) > 0).length, gold = licTests().filter(t => licMedal(t.id) === 3).length;
    const b = $('open-licenses'); if (b) b.textContent = `🎓 PILOT LICENSES  ·  ${total}/${licTests().length}${gold ? `  ·  🥇 ${gold}` : ''}`;
    const list = $('license-list'); if (!list) return;
    list.innerHTML = LICENSES.map((l, i) => `<div class="license${licOpen(i) ? '' : ' locked'}${licDone(l) ? ' done' : ''}"><h3>${l.id} LICENSE <small>${tracks[l.track].name}  ·  ${licDone(l) ? '✓ EARNED' : `${l.reward} CR`}</small></h3>${licOpen(i) ? '' : `<p>PASS THE ${LICENSES[i - 1].id} LICENSE FIRST</p>`}<div class="license-tests">${l.tests.map(t => `<button type="button" class="license-test" data-test="${t.id}"${licOpen(i) ? '' : ' disabled'}><b>${MEDALS[licMedal(t.id)] || '○'}</b><span>${t.id}  ·  ${goalText(t)}</span><small>${t.limit} S</small></button>`).join('')}</div></div>`).join('');
  }
  $('open-licenses').addEventListener('click', () => { renderLicenses(); openDialog('license-screen'); });
  $('license-list').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-test]'); if (n) { const t = licTests().find(x => x.id === n.getAttribute('data-test')); if (t) startLicense(t); } });
  renderLicenses();
  // ==== Collapsing bridge and the giant mech.
  // ---- The collapsing bridge: a stretch of road on pillars. As you drive onto it, it starts breaking away right behind
  // you, faster and faster. Keep your speed up (or boost): if the collapse catches the ship, it falls with the road.
  const COLLAPSE_AT = .17, COLLAPSE_LEN = 150;
  let collapse = null; // { active, front (track distance of the break), lapBase, started, done }
  function collapseZoneAt(seg) { return seg && seg.collapse; }
  function updateCollapse(dt, seg, track) {
    const p = distance + 1050, z = collapseZoneAt(seg);
    if (collapse && !collapse.active && (!z || (collapse.done && z.k < 0))) collapse = null;
    if (z && z.k < 0 && !collapse) { collapse = { active: false, warned: true }; showMessage("UNSTABLE BRIDGE  /  DON'T SLOW DOWN!", 1.5); robotSay('Unstable bridge!', 'bridge'); playToneSweep(180, 90, .6, 'sawtooth', .06); }
    if (z && z.k >= 0 && collapse && !collapse.active && !collapse.done) {
      collapse.active = true; collapse.started = time; collapse.lapBase = Math.floor(p / LENGTH) * LENGTH;
      collapse.front = p - 900; collapse.end = collapse.lapBase + (seg.index - z.k + z.len) * SEG;
      playNoiseBurst(1.2, .2, 300, 40); shake = Math.max(shake, .6);
    }
    if (!collapse || !collapse.active) return false;
    const t = time - collapse.started;
    collapse.speed = 9600 + 700 * t; collapse.front = Math.min(collapse.end, collapse.front + collapse.speed * dt);
    const gap = p - collapse.front;
    if (gap < 1600) { shake = Math.max(shake, .25 + (1600 - gap) / 1600 * .6); if (Math.random() < dt * 8) playNoiseBurst(.25, .05, 220, 50); }
    if (collapse.front >= collapse.end) { collapse.active = false; collapse.done = true; return false; }
    if (gap < 60 && jumpHeight < 90) {
      // Caught: the ship drops with the road and is put back down past the bridge.
      collapse.active = false; collapse.done = true;
      createExplosion(distance + 1300, playerX, '#ff7a2a', 1.2); playExplosionSound(1.6); buzz([80, 40, 120]);
      showMessage('THE BRIDGE COLLAPSED!  ' + shieldText(20), 1.4);
      if (damageShield(20)) return true;
      distance = collapse.end - 1050 + 600; position = mod(distance, LENGTH); speed = 6500; playerX = 0; raceInvulnUntil = Math.max(raceInvulnUntil, time + 1.2);
    }
    return false;
  }
  // How long ago a bridge segment broke away (-1: still standing).
  function collapseFall(s) {
    if (!collapse || !collapse.started || !s.collapse || s.collapse.k < 0) return -1;
    const back = collapse.front - (collapse.lapBase + (s.index + 1) * SEG);
    return back > 0 ? back / 10000 : -1;
  }
  // ---- The giant mech: once in a while a building-sized robot stomps along beside the track, keeping pace. It raises a
  // fist over your lane (a red target on the road), then slams it down and leaves a burning crater. Shoot the raised
  // arm three times to blow it off; without arms it topples over in a chain of explosions.
  const MECH_AHEAD = 6800, MECH_REACH = 2000, MECH_ARM_HP = 3, MECH_STAY = 30;
  let mech = null, craters = [], mechNextAt = 0;
  function startMech() {
    mech = { side: Math.random() < .5 ? -1 : 1, started: time, phase: 'arrive', t: 0, gap: 18000, arms: [MECH_ARM_HP, MECH_ARM_HP], arm: 0, lane: 0, dying: 0, leaving: 0 };
    showMessage('GIANT MECH!  DODGE ITS FIST  /  SHOOT THE RAISED ARM', 2); robotSay('Giant mech incoming!', 'giant-mech'); playToneSweep(90, 40, 1.4, 'sawtooth', .1); shake = Math.max(shake, .8);
  }
  function mechBlocked(seg) { return !!(seg.tube || seg.loop || seg.fork || seg.collapse || seg.zerog || boss || tboss); }
  function updateMech(dt, seg, track) {
    const w = track.width, p = distance + 1050;
    // Craters: driving through one hurts and brakes.
    for (const c of craters) {
      if (!c.passed && p >= c.distance) {
        c.passed = true;
        if (Math.abs(playerX - c.lane * w) < .3 * w && jumpHeight < 90) {
          speed *= .6; createExplosion(c.distance + 200, c.lane * w, '#ff7a2a', .6); playImpactSound(1); showMessage('CRATER!  ' + shieldText(14), 1);
          if (damageShield(14)) return true;
        }
      }
    }
    craters = craters.filter(c => p - c.distance < 3000);
    if (!mech) {
      if (!mechNextAt) mechNextAt = time + 45 + Math.random() * 25;
      if (seg.mechCall && !boss) startMech(); // the builder's MECH piece calls it in
      else if (time > mechNextAt && !mechBlocked(seg) && laps.length >= 1 && !survival && !customRun) startMech();
      return false;
    }
    const m = mech; m.t += dt;
    m.gap += clamp((m.leaving ? 30000 : MECH_AHEAD) - m.gap, -dt * 9000, dt * 9000);
    m.distance = p + m.gap;
    if (m.dying) {
      if (Math.random() < dt * 10) createExplosion(m.distance + (Math.random() - .5) * 600, m.side * (2.4 + Math.random() * .9) * w, ['#ff7a2a', '#ffd23f', '#ff4eb8'][Math.floor(Math.random() * 3)], .9);
      if (Math.random() < dt * 5) playExplosionSound(1.3);
      if (time - m.dying > 2.6) { screenFlash = 1; shake = 2.4; playExplosionSound(3); mech = null; mechNextAt = time + 80 + Math.random() * 30; }
      return false;
    }
    if (m.leaving) { if (m.gap > 26000) { mech = null; mechNextAt = time + 70 + Math.random() * 30; } return false; }
    if (time - m.started > MECH_STAY || mechBlocked(seg)) { m.leaving = time; m.phase = 'idle'; showMessage('THE MECH STOMPS OFF', 1.2); return false; }
    if (m.phase === 'arrive' && m.gap < MECH_AHEAD + 300) { m.phase = 'idle'; m.t = 0; }
    else if (m.phase === 'idle' && m.t > 1.1) {
      const arm = m.arms[0] > 0 && m.arms[1] > 0 ? (m.arm + 1) % 2 : m.arms[0] > 0 ? 0 : 1;
      m.arm = arm; m.phase = 'raise'; m.t = 0; m.lane = clamp(playerX / w, -.7, .7); playToneSweep(200, 600, .9, 'square', .04);
    } else if (m.phase === 'raise' && m.t > 1.05) { m.phase = 'slam'; m.t = 0; }
    else if (m.phase === 'slam' && m.t > .16) {
      const at = m.distance - MECH_REACH;
      craters.push({ distance: at, lane: m.lane, at: time });
      createExplosion(at, m.lane * w, '#ff7a2a', 1.1); playExplosionSound(1.8); playNoiseBurst(.8, .3, 160, 30); shake = Math.max(shake, 1.4); buzz(60);
      m.phase = 'idle'; m.t = 0;
    }
    return false;
  }
  // Laser: the raised arm can be hit while it hangs over the road (only from the lane it aims at).
  function hitMechArm() {
    const m = mech, track = tracks[trackIndex];
    if (!m || m.dying || m.leaving || (m.phase !== 'raise' && m.phase !== 'slam') || Math.abs(m.lane * track.width - playerX) > .4 * track.width) return false;
    if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
    const at = m.distance - MECH_REACH;
    laserShots.push({ distance: at, lane: m.lane * track.width, air: true, color: track.second, mega: hyper(), started: time, duration: .2, x: W * .5, y: H * .79 });
    playLaserSound(); m.arms[m.arm] = Math.max(0, m.arms[m.arm] - (hyper() ? 3 : 1)); m.hitFlash = time;
    if (m.arms[m.arm] > 0) { showMessage(`MECH ARM HIT  ${'▮'.repeat(m.arms[m.arm])}`, .6); playImpactSound(.5); return true; }
    createExplosion(at, m.lane * track.width, '#ffd23f', 1.3); playExplosionSound(2); m.phase = 'idle'; m.t = 0;
    if (m.arms[0] > 0 || m.arms[1] > 0) { showMessage('MECH ARM BLOWN OFF!', 1.1); addCredits(40, 'MECH ARM'); return true; }
    m.dying = time; showMessage('MECH DOWN!', 1.6); showCallout('MECH DOWN', '#ffd23f'); addCredits(150, 'MECH DOWN'); unlockAchievement('mech');
    robotSay('Mech destroyed', 'mech-down'); return true;
  }
  // ==== Mirror circuits: every circuit has a mirrored twin (the MIRROR mutator, or New Game+, which mirrors too). The
  // twin keeps its own lap record and its own medal: 🥉 for a top-10 finish, 🥈 for the podium, 🥇 for the win. The garage
  // shows the medal and record under the circuit and switches between the two with one tap.
  const MIRROR_MEDALS = ['', '🥉', '🥈', '🥇'], MIRROR_NAMES = ['', 'BRONZE', 'SILVER', 'GOLD'];
  const mirrored = () => mutator('mirror') || mutator('ngplus');
  const mirrorEligible = () => !trialRun && !licTest && !tourRun && !customRun && !survival && !cpRun && !escapeRun;
  const mirrorMedal = i => (profile.mirror && profile.mirror[i]) || 0;
  function mirrorBest(i) { try { return Number(localStorage.getItem(trackBestKey(i) + '-mirror')) || 0; } catch { return 0; } }
  // At the finish of a mirrored race: the medal for the rank (kept if better than before).
  function mirrorFinish(rank) {
    if (!mirrored() || !mirrorEligible()) return '';
    const medal = rank === 1 ? 3 : rank <= 3 ? 2 : rank <= 10 ? 1 : 0, before = mirrorMedal(trackIndex);
    if (medal <= before) return medal ? `⇋ MIRROR MEDAL: ${MIRROR_MEDALS[before]} ${MIRROR_NAMES[before]}` : '';
    (profile.mirror = profile.mirror || {})[trackIndex] = medal;
    if (tracks.filter((_, i) => mirrorMedal(i) === 3).length >= 3) unlockAchievement('glass');
    saveProfile(); return `⇋ NEW MIRROR MEDAL: ${MIRROR_MEDALS[medal]} ${MIRROR_NAMES[medal]}`;
  }
  function renderMirror() {
    const btn = $('mirror-info'); if (!btn) return;
    const on = mirrored(), medal = mirrorMedal(trackIndex), best = mirrorBest(trackIndex);
    btn.innerHTML = `<b>${on ? '⇋ MIRROR CIRCUIT ON' : '⇋ MIRROR CIRCUIT'}</b><span>${medal ? `${MIRROR_MEDALS[medal]} ${MIRROR_NAMES[medal]}` : 'NO MEDAL YET'}</span><span>${best ? `BEST ${formatTime(best)}` : 'BEST — —:—'}</span>`;
    btn.classList.toggle('selected', on); btn.classList.toggle('hidden', trackIndex >= profile.unlocked);
    document.body.classList.toggle('mirror-on', on);
  }
  $('mirror-info').addEventListener('click', () => { if (!mutator('ngplus')) toggleMutator('mirror'); renderMirror(); });
  // ==== Pit lane (long circuits) and the repair drone.
  // The pit lane runs along the right half of the road just before the long second half of a lap. Keep right inside it:
  // the speed limiter kicks in and the crew refills shield, boost and laser cells while you roll through.
  const PIT_START = BASE_COUNT - 10, PIT_LEN = 85, PIT_LANE = .45, PIT_SPEED = 5200, PIT_WARN = 25;
  let pit = null; // { inside, gain, ammo, done } while the player is in or before a pit lane
  const inPitLane = (seg, x) => !!(seg.pit && seg.pit.k >= 0 && seg.pit.k < seg.pit.len && x / tracks[trackIndex].width > PIT_LANE);
  function updatePit(dt, seg, track) {
    const z = seg.pit;
    if (!z) { pit = null; return false; }
    if (!pit) {
      pit = { inside: false, gain: 0, ammo: 0, done: false };
      if (z.k < 0) { showMessage('PIT LANE AHEAD  /  KEEP RIGHT FOR REPAIRS', 1.6); robotSay('Pit lane ahead', 'pit-lane'); }
    }
    if (inPitLane(seg, playerX) && !pit.done) {
      if (!pit.inside) { pit.inside = true; playToneSweep(300, 180, .3, 'square', .05); }
      if (speed > PIT_SPEED) speed = Math.max(PIT_SPEED, speed - 26000 * dt);
      const before = shield; shield = Math.min(100, shield + 55 * dt); pit.gain += shield - before;
      energy = Math.min(100, energy + 70 * dt);
      pit.ammo += dt; if (pit.ammo > .35) { pit.ammo = 0; laserAmmo = Math.min(laserCap(), laserAmmo + 1); }
      showMessage(`PIT STOP  ·  REPAIRING ${Math.round(shield)}%`, .3);
      if (Math.random() < dt * 8) playToneSweep(1400 + Math.random() * 600, 900, .05, 'square', .02); // the crew's wrenches
    }
    if (pit.inside && !pit.done && (z.k >= z.len - 2 || !inPitLane(seg, playerX))) {
      pit.done = true; playToneSweep(500, 1300, .35, 'sine', .06);
      showMessage(`PIT STOP DONE  +${Math.round(pit.gain)}% SHIELD`, 1.8);
      raceStats.pits = (raceStats.pits || 0) + 1;
      if (pit.gain >= 50) unlockAchievement('pit');
    }
    return false;
  }
  // The repair drone: a power-up on the long circuits. It flies beside the ship and patches the hull for a while.
  const DRONE_REPAIR = 4.5;
  function updateRepairDrone(dt) {
    if (powerOn('drone') && shield < 100) shield = Math.min(100, shield + DRONE_REPAIR * dt);
  }
  function drawRepairDrone(x, y, size) {
    if (!powerOn('drone')) return;
    const dx = x + size * .95 + Math.sin(time * 1.7) * size * .08, dy = y - size * .55 + Math.sin(time * 3.1) * size * .1, r = size * .16;
    ctx.save();
    // The repair beam to the hull, while there is something to repair.
    if (shield < 100) {
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(125,255,176,${.45 + .3 * Math.sin(time * 20)})`; ctx.lineWidth = Math.max(1.5, r * .25);
      ctx.beginPath(); ctx.moveTo(dx, dy + r * .6); ctx.lineTo(x + size * .2 + Math.sin(time * 9) * size * .15, y - size * .05); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.translate(dx, dy);
    ctx.fillStyle = '#12302a'; ctx.strokeStyle = '#7dffb0'; ctx.lineWidth = Math.max(1, r * .15);
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * .55, 0, 0, TAU); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) { // spinning rotors
      ctx.save(); ctx.translate(s * r * 1.2, -r * .45); ctx.scale(Math.abs(Math.sin(time * 30 + s)), 1);
      ctx.fillStyle = '#c8ffe2a0'; ctx.beginPath(); ctx.ellipse(0, 0, r * .7, r * .12, 0, 0, TAU); ctx.fill(); ctx.restore();
      line(s * r * .7, -r * .2, s * r * 1.2, -r * .45, '#7dffb0', Math.max(1, r * .1));
    }
    ctx.fillStyle = Math.sin(time * 8) > 0 ? '#7dffb0' : '#1f5a43'; ctx.beginPath(); ctx.arc(0, r * .05, r * .22, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // Visible damage: cracks below 60% shield, sparks below 40%, a smoke trail below 25%.
  function drawShipDamage(x, y, size) {
    if (mode !== 'racing' || shield >= 60) return;
    const k = size / 100, hurt = 1 - shield / 60;
    ctx.save();
    if (shield < 25) {
      for (let i = 0; i < 10; i++) { // smoke puffs drift back towards the camera and grow
        const p = mod(time * 1.4 + i / 10, 1), side = i % 2 ? 1 : -1;
        ctx.fillStyle = `rgba(${60 + i * 4},${55 + i * 3},${70 + i * 3},${.5 * (1 - p)})`;
        ctx.beginPath(); ctx.arc(x + side * 30 * k + Math.sin(i * 7 + time) * 12 * k * p, y + (20 + p * 140) * k, (8 + p * 34) * k, 0, TAU); ctx.fill();
      }
    }
    ctx.translate(x, y); ctx.scale(k, k);
    ctx.strokeStyle = `rgba(20,10,25,${.5 + hurt * .4})`; ctx.lineWidth = 2.2;
    const cracks = [[[-70, 4], [-58, -2], [-62, 10], [-48, 6]], [[20, -40], [12, -28], [18, -18], [8, -8]], [[60, 2], [72, 12], [66, 16]], [[-18, -52], [-8, -40], [-14, -30]]];
    cracks.slice(0, 1 + Math.floor(hurt * 3.99)).forEach(c => { ctx.beginPath(); c.forEach(([cx, cy], i) => i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy)); ctx.stroke(); });
    if (shield < 40 && !lowFx()) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        if (random(Math.floor(time * 14) * 7 + i) > .45) continue;
        const sx = (random(i + Math.floor(time * 14)) - .5) * 150, sy = (random(i * 3 + Math.floor(time * 14)) - .5) * 60;
        line(sx, sy, sx + (random(i + 9) - .5) * 30, sy + random(i + 5) * 24, i % 2 ? '#ffe46b' : '#ff9a3d', 2.5);
      }
    }
    ctx.restore();
  }
  // Drawn on the road: the pit lane on the right half, the entry gantry, PIT markings and the garages beside the road.
  function drawPitLane(s, a, b, t) {
    const z = s.pit;
    if (z.k < 0) {
      if (z.k % 6 === 0 && s.depth > 3) for (const off of [0, .18]) polygon([[a.x + a.w * (.55 + off), a.y], [b.x + b.w * (.67 + off), lerp(a.y, b.y, .5)], [a.x + a.w * (.55 + off), b.y], [a.x + a.w * (.6 + off), lerp(a.y, b.y, .5)]], '#ffd23fc0');
      return;
    }
    roadStrip(a, b, PIT_LANE, 1, z.k % 2 ? '#1d1a24' : '#24202c');
    if (z.k % 4 < 2) roadStrip(a, b, PIT_LANE - .008, PIT_LANE + .008, '#ffffffc0');
    roadStrip(a, b, .95, 1, z.k % 2 ? '#ff3b4e' : '#ffffff');
    if (z.k % 12 === 6 && s.depth > 3 && s.depth < 70) {
      const w = lerp(a.w, b.w, .5); ctx.save(); ctx.fillStyle = '#ffd23f'; ctx.font = `bold ${Math.max(6, w * .14)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center';
      ctx.translate(lerp(a.x, b.x, .5) + w * .72, lerp(a.y, b.y, .5)); ctx.scale(1, .45); ctx.fillText('PIT', 0, 0); ctx.restore();
    }
    // Garages along the right side, every few segments, with the crew's light on.
    if (z.k % 8 === 2 && s.depth > 4 && s.depth < 110) {
      const x0 = a.x + a.w * 1.22, x1 = a.x + a.w * 1.7, h = a.w * .32;
      polygon([[x0, a.y], [x1, a.y], [x1, a.y - h], [x0, a.y - h]], '#1a1630', t.second + '80', 1);
      polygon([[x0 + (x1 - x0) * .15, a.y], [x1 - (x1 - x0) * .15, a.y], [x1 - (x1 - x0) * .15, a.y - h * .7], [x0 + (x1 - x0) * .15, a.y - h * .7]], z.k % 16 === 2 ? '#ffd23f90' : '#7dffb070');
    }
    // The entry gantry: two posts and a sign over the pit lane.
    if (z.k === 0 && s.depth > 2) {
      const h = a.w * .55, l = a.x + a.w * (PIT_LANE - .03), r = a.x + a.w * 1.08;
      line(l, a.y, l, a.y - h, '#c9c2e0', Math.max(1, a.w * .012)); line(r, a.y, r, a.y - h, '#c9c2e0', Math.max(1, a.w * .012));
      polygon([[l, a.y - h], [r, a.y - h], [r, a.y - h * .75], [l, a.y - h * .75]], '#ffd23f', '#1a1630', 2);
      ctx.save(); ctx.fillStyle = '#1a1630'; ctx.font = `bold ${Math.max(6, h * .2)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PIT ▸ REPAIRS', (l + r) / 2, a.y - h * .875); ctx.restore();
    }
  }
  // ==== Destructible scenery: billboards, radio towers and cranes stand at the roadside. Steer towards one and fire:
  // the laser takes it down instead of a rival, it topples onto the road and crushes the rivals right under it, and the
  // wreck stays on the track as debris for the rest of the race (which can catch the player on the next lap).
  const PROP_KINDS = ['billboard', 'tower', 'crane'], PROP_LEN = { billboard: .75, tower: 1, crane: 1.25 }, PROP_FALL = .75;
  const PROP_TEXT = ['MORBID', '2097', 'ZERO', 'NEON', 'RACE'];
  function placeProps() {
    for (const s of segments) delete s.prop;
    if (customRun && customTrack) return;
    const free = s => !s.clear && !s.fork && !s.tube && !s.loop && !s.collapse && !s.zerog && !s.teleport && !s.pad && !s.hazard && !s.trampoline && !s.stargate && !s.powerup && !s.shortcut && s.shortcutLead === undefined && !s.pit && !s.chip;
    for (let i = START_GRID + 80 + trackIndex * 3; i < COUNT - 40; i += 110) {
      let k = i; for (let tries = 0; tries < 30 && !free(segments[k]); tries++) k = mod(k + 3, COUNT);
      if (!free(segments[k])) continue;
      const n = Math.floor(k / 110);
      segments[k].prop = { kind: PROP_KINDS[(n + trackIndex) % PROP_KINDS.length], side: (n + trackIndex) % 2 ? 1 : -1, state: 'up', fellAt: 0, crushed: false, text: PROP_TEXT[(n + trackIndex) % PROP_TEXT.length] };
    }
  }
  // Back to standing for a new race (and the debris cleared off the road).
  function resetProps() {
    for (const s of segments) {
      if (!s.prop) continue;
      s.prop.state = 'up'; s.prop.crushed = false;
      if (s.hazard && s.hazard.type === 'debris') delete s.hazard;
    }
  }
  // The prop the laser goes for: a standing one 2.5–12 k ahead on the side the player steers to.
  function propTarget(track) {
    const side = playerX > track.width * .45 ? 1 : playerX < -track.width * .45 ? -1 : 0;
    if (!side) return null;
    const first = Math.floor((distance + 1050 + 2500) / SEG), last = Math.floor((distance + 1050 + 12000) / SEG);
    for (let w = first; w <= last; w++) { const s = segments[mod(w, COUNT)]; if (s.prop && s.prop.state === 'up' && s.prop.side === side) return { s, at: w * SEG + SEG * .5 }; }
    return null;
  }
  function shootProp(hit, track) {
    const p = hit.s.prop; p.state = 'falling'; p.fellAt = time; p.at = hit.at;
    laserShots.push({ distance: hit.at, lane: p.side * 1.25 * track.width, color: track.second, mega: false, started: time, duration: .22, x: W * .5, y: H * .79 });
    createExplosion(hit.at, p.side * 1.2 * track.width, '#ffb347', .7); playLaserSound(); playImpactSound(.8);
    stunt('DEMOLITION', 90); showMessage(`${p.kind === 'crane' ? 'CRANE' : p.kind === 'tower' ? 'TOWER' : 'BILLBOARD'} DOWN  /  TIMBER!`, 1);
  }
  // A falling prop crushes the rivals that pass under it in the second half of its fall; after PROP_FALL seconds it
  // lands and the wreck becomes debris.
  function updateProps(track) {
    if (mode !== 'racing' && mode !== 'respawning') return;
    rivalsOnDebris(track);
    const first = Math.floor((distance - 4000) / SEG), last = Math.floor((distance + 30000) / SEG);
    for (let w = first; w <= last; w++) {
      const s = segments[mod(w, COUNT)], p = s.prop;
      if (!p || p.state !== 'falling' || time - p.fellAt < PROP_FALL * .5) continue;
      const len = PROP_LEN[p.kind], lane = p.side * (1 - len / 2), at = p.at || w * SEG;
      let crushed = 0;
      for (const r of rivals) {
        if (!r.alive || r.dying || Math.abs(r.distance - at) > 700 || Math.abs(r.x - lane) > len / 2 + .12) continue;
        if (hitRival(r, 99)) crushed++;
      }
      if (crushed) {
        showCallout(crushed > 1 ? `${crushed} RIVALS CRUSHED!` : 'RIVAL CRUSHED!', '#ffb347');
        raceStats.crushed = (raceStats.crushed || 0) + crushed;
        const st = profile.stats; st.propKills = (st.propKills || 0) + crushed; saveProfile();
        if (st.propKills >= 10) unlockAchievement('demolition');
      }
      if (time - p.fellAt < PROP_FALL) continue;
      p.state = 'down';
      if (!s.hazard) s.hazard = { type: 'debris', lane, radius: len / 2 * .9, index: s.index, phase: 0, kind: p.kind, side: p.side };
      shake = Math.max(shake, .5); playExplosionSound(.7);
      createExplosion(at, lane * track.width, '#ffb347', 1.1);
    }
  }
  // Rivals that run into the wreck are slowed down for a moment (once per pass).
  function rivalsOnDebris(track) {
    for (const r of rivals) {
      if (!r.alive || r.dying) continue;
      const s = segments[mod(Math.floor(r.distance / SEG), COUNT)], h = s.hazard;
      if (!h || h.type !== 'debris' || r.debrisLap === Math.floor(r.distance / SEG)) continue;
      if (Math.abs(r.x - h.lane) < h.radius + .08) { r.debrisLap = Math.floor(r.distance / SEG); r.empUntil = time + 1.2; createExplosion(r.distance, r.x * track.width, '#ffb347', .5); }
    }
  }
  // Standing or toppling, in screen space at the roadside (part 1 of the segment pass).
  function drawProp(s, t) {
    const p = s.prop, a = s.p1; if (p.state === 'down' || a.w < 3) return;
    const baseX = a.x + p.side * a.w * 1.22, y = a.y, k = a.w;
    const fall = p.state === 'falling' ? clamp((time - p.fellAt) / PROP_FALL, 0, 1) : 0;
    ctx.save(); ctx.translate(baseX, y); ctx.rotate(-p.side * fall * fall * Math.PI / 2);
    const neon = p.side < 0 ? t.edge : t.second;
    if (p.kind === 'billboard') {
      for (const dx of [-.16, .16]) line(dx * k, 0, dx * k, -.62 * k, '#3a3550', Math.max(1, k * .025));
      ctx.fillStyle = '#120f2a'; ctx.fillRect(-.3 * k, -.95 * k, .6 * k, .34 * k);
      ctx.strokeStyle = neon; ctx.lineWidth = Math.max(1, k * .012); ctx.strokeRect(-.3 * k, -.95 * k, .6 * k, .34 * k);
      if (k > 25) { ctx.fillStyle = neon; ctx.font = `800 ${Math.max(6, k * .13)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(p.text, 0, -.73 * k); }
    } else if (p.kind === 'tower') {
      polygon([[-.06 * k, 0], [.06 * k, 0], [.02 * k, -1.5 * k], [-.02 * k, -1.5 * k]], '#2a2540', neon + '88', Math.max(1, k * .008));
      for (let i = 1; i < 6; i++) line(-.05 * k * (1 - i / 7), -i * .25 * k, .05 * k * (1 - i / 7), -i * .25 * k, neon + '66', Math.max(1, k * .006));
      ctx.fillStyle = Math.sin(time * 6 + s.index) > 0 ? '#ff456d' : '#5a1020'; ctx.beginPath(); ctx.arc(0, -1.52 * k, Math.max(1.5, k * .025), 0, TAU); ctx.fill();
    } else {
      line(0, 0, 0, -1.25 * k, '#ffb347', Math.max(1.5, k * .03));
      line(.05 * k * p.side, -1.2 * k, -p.side * .95 * k, -1.2 * k, '#ffb347', Math.max(1.5, k * .022));
      line(.05 * k * p.side, -1.2 * k, .25 * k * p.side, -1.2 * k, '#6a5a40', Math.max(2, k * .05));
      line(-p.side * .8 * k, -1.2 * k, -p.side * .8 * k, -.85 * k, '#cfd6e4', Math.max(1, k * .006));
      ctx.fillStyle = '#4a3a20'; ctx.fillRect(-p.side * .8 * k - .05 * k, -.85 * k, .1 * k, .08 * k);
    }
    ctx.restore();
  }
  // The wreck lying across part of the road (drawn as a hazard).
  function drawDebris(s) {
    const h = s.hazard, a = s.p1, b = s.p2, w = lerp(a.w, b.w, .5), x0 = lerp(a.x, b.x, .5), y = lerp(a.y, b.y, .5);
    if (w < 3) return;
    const len = PROP_LEN[h.kind] || 1, from = x0 + h.side * w * 1.05, to = x0 + h.side * w * (1 - len), thick = Math.max(2, w * .07);
    ctx.save();
    line(from, y - thick * .3, to, y - thick * .3, '#2a2236', thick);
    const n = Math.max(2, Math.floor(Math.abs(to - from) / (thick * 1.6)));
    for (let i = 0; i < n; i += 2) { const f0 = i / n, f1 = (i + 1) / n; line(lerp(from, to, f0), y - thick * .3, lerp(from, to, f1), y - thick * .3, '#ffb347', thick * .45); }
    ctx.fillStyle = '#ff6a2a'; ctx.globalAlpha = .5 + .3 * Math.sin(time * 9 + s.index); ctx.beginPath(); ctx.arc(to, y - thick * .4, thick * .35, 0, TAU); ctx.fill();
    ctx.restore();
  }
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
  // ==== Track bosses: each of the four long circuits has its own beast. It shows up ahead from the second lap on, marks
  // a lane (a warning on the road), then strikes it and leaves something nasty there: a sand pit, black ice, a lava pool
  // or a comet crater. Every second attack it opens up (mouth, eye, core) — that is the moment to shoot it.
  const TRACK_BOSSES = {
    worm: { name: 'SAND WORM', color: '#ffc94a', hp: 6, scar: 'sand', clip: 'sand-worm', intro: 'SAND WORM!  DODGE THE MARKED LANE  /  SHOOT ITS MOUTH' },
    kraken: { name: 'ICE KRAKEN', color: '#7dfcff', hp: 6, scar: 'ice', clip: 'ice-kraken', intro: 'ICE KRAKEN!  AVOID THE ICE  /  SHOOT THE EYE IN THE CENTRE' },
    golem: { name: 'LAVA GOLEM', color: '#ff6a1a', hp: 8, scar: 'lava', clip: 'lava-golem', intro: 'LAVA GOLEM!  DODGE THE BOULDERS  /  SHOOT ITS CORE' },
    comet: { name: 'COMET SWARM', color: '#ff7ad9', hp: 6, scar: 'crater', clip: 'comet-swarm', intro: 'COMET SWARM!  DODGE THE IMPACTS  /  SHOOT THE CORE COMET' },
  };
  const TB_AHEAD = 7200, TB_REACH = 2200, TB_STAY = 42, TB_WARN = .95, TB_OPEN = 1.9;
  let tboss = null, scars = [], tbossVisits = 0, tbossNextAt = 0, tbossReturnLap = 0, tbossLap = 0, tbossWaitLap = 0; // a boss that retreats comes back once, a lap later
  function tbossBlocked(seg) { return !!(seg.tube || seg.loop || seg.fork || seg.collapse || seg.zerog || seg.pit || seg.teleport || boss || mech); }
  function startTrackBoss(kind) {
    const def = TRACK_BOSSES[kind];
    tboss = { kind, hp: def.hp, phase: 'arrive', t: 0, gap: 20000, lane: 0, attacks: 0, started: time, dying: 0, leaving: 0, hitFlash: 0 };
    tbossVisits++;
    showMessage(def.intro, 2.2); showCallout(`⚠ ${def.name}`, def.color); robotSay(`${def.name.toLowerCase()} incoming!`, def.clip);
    playToneSweep(70, 35, 1.6, 'sawtooth', .1); shake = Math.max(shake, .9);
  }
  // Where the weak spot is: the worm's mouth over the lane it struck, the kraken's eye and the golem's core in the centre,
  // the core comet weaving from side to side.
  function tbossWeakLane(b) { return b.kind === 'worm' ? b.lane : b.kind === 'comet' ? Math.sin((time - b.started) * 1.3) * .55 : 0; }
  function updateTrackBoss(dt, seg, track) {
    const w = track.width, p = distance + 1050;
    for (const c of scars) {
      if (c.passed || p < c.distance) continue;
      c.passed = true;
      if (Math.abs(playerX - c.lane * w) > .3 * w || jumpHeight > 90) continue;
      if (c.type === 'ice') { speed *= .85; playerX += (Math.random() < .5 ? -1 : 1) * .35 * w; showMessage('BLACK ICE!  ' + shieldText(6), 1); playToneSweep(1200, 300, .4, 'sine', .05); if (damageShield(6)) return true; continue; }
      const dmg = c.type === 'lava' ? 18 : 14;
      speed *= c.type === 'lava' ? .7 : .6; createExplosion(c.distance + 200, c.lane * w, TRACK_BOSSES[tboss ? tboss.kind : 'worm'].color, .6); playImpactSound(1);
      showMessage(`${c.type === 'sand' ? 'SAND PIT!' : c.type === 'lava' ? 'LAVA POOL!' : 'COMET IMPACT!'}  ${shieldText(dmg)}`, 1);
      if (damageShield(dmg)) return true;
    }
    scars = scars.filter(c => p - c.distance < 3000);
    const kind = grandFinale ? grandBoss() : track.boss;
    if (!tboss) {
      // Grand finale: a different beast on each of laps 2 to 5, one visit each.
      if (grandFinale) {
        if (!kind || tbossLap === laps.length) return false;
        if (tbossWaitLap !== laps.length) { tbossWaitLap = laps.length; tbossNextAt = time + 5; }
        if (time > tbossNextAt && !tbossBlocked(seg)) { tbossLap = laps.length; startTrackBoss(kind); }
        return false;
      }
      if (!kind || customRun || survival || laps.length < 1 || tbossVisits >= 2) return false;
      if (tbossReturnLap && laps.length >= tbossReturnLap) { tbossReturnLap = 0; tbossNextAt = time + 4; }
      if (!tbossNextAt) tbossNextAt = time + 6;
      if (time > tbossNextAt && !tbossBlocked(seg)) startTrackBoss(kind);
      return false;
    }
    const b = tboss, def = TRACK_BOSSES[b.kind]; b.t += dt;
    b.gap += clamp((b.leaving ? 32000 : TB_AHEAD) - b.gap, -dt * 9000, dt * 9000);
    b.distance = p + b.gap;
    if (b.dying) {
      if (Math.random() < dt * 10) createExplosion(b.distance + (Math.random() - .5) * 800, (Math.random() - .5) * 1.6 * w, [def.color, '#ffffff', '#ffd23f'][Math.floor(Math.random() * 3)], .9);
      if (Math.random() < dt * 5) playExplosionSound(1.3);
      if (time - b.dying > 2.4) { screenFlash = 1; shake = 2.2; playExplosionSound(3); tboss = null; }
      return false;
    }
    if (b.leaving) { if (b.gap > 28000) tboss = null; return false; }
    if (time - b.started > TB_STAY || tbossBlocked(seg) && b.phase !== 'arrive') {
      b.leaving = time; b.phase = 'idle'; showMessage(`THE ${def.name} RETREATS`, 1.3);
      tbossNextAt = Infinity; tbossReturnLap = laps.length + 1;
      return false;
    }
    if (b.phase === 'arrive' && b.gap < TB_AHEAD + 300) { b.phase = 'idle'; b.t = 0; }
    else if (b.phase === 'idle' && b.t > .9) {
      b.attacks++;
      if (b.attacks % 3 === 0) { b.phase = 'open'; b.t = 0; playToneSweep(400, 900, .5, 'triangle', .05); }
      else { b.phase = 'warn'; b.t = 0; b.lane = clamp(playerX / w, -.7, .7); playToneSweep(220, 620, .8, 'square', .04); }
    } else if (b.phase === 'warn' && b.t > TB_WARN) {
      b.phase = 'strike'; b.t = 0;
      const at = b.distance - TB_REACH;
      scars.push({ distance: at, lane: b.lane, at: time, type: def.scar });
      createExplosion(at, b.lane * w, def.color, 1.1); playExplosionSound(1.6); playNoiseBurst(.7, .3, 180, 30); shake = Math.max(shake, 1.2); buzz(50);
    } else if (b.phase === 'strike' && b.t > .35) { b.phase = 'idle'; b.t = 0; }
    else if (b.phase === 'open' && b.t > TB_OPEN) { b.phase = 'idle'; b.t = 0; }
    return false;
  }
  // Laser: the open weak spot can be hit from its lane.
  function hitTrackBoss() {
    const b = tboss, track = tracks[trackIndex];
    if (!b || b.dying || b.leaving || b.phase !== 'open' || Math.abs(tbossWeakLane(b) * track.width - playerX) > .4 * track.width) return false;
    const def = TRACK_BOSSES[b.kind];
    if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
    laserShots.push({ distance: b.distance - 600, lane: tbossWeakLane(b) * track.width, air: true, color: def.color, mega: hyper(), started: time, duration: .2, x: W * .5, y: H * .79 });
    playLaserSound(); b.hp = Math.max(0, b.hp - (hyper() ? 3 : 1)); b.hitFlash = time;
    if (b.hp > 0) { showMessage(`${def.name} HIT  ${'▮'.repeat(b.hp)}`, .6); playImpactSound(.6); return true; }
    b.dying = time; b.phase = 'idle';
    showMessage(`${def.name} DEFEATED!`, 1.8); showCallout(`${def.name} DOWN`, def.color); addCredits(200, def.name);
    const beaten = profile.stats.trackBosses = profile.stats.trackBosses || {};
    beaten[b.kind] = (beaten[b.kind] || 0) + 1; saveProfile(); tbossVisits = 99; // beaten: it stays away for the rest of the race
    if (Object.keys(TRACK_BOSSES).every(k => beaten[k])) unlockAchievement('tamer');
    robotSay('Beast defeated!', 'beast-down');
    return true;
  }
  function resetTrackBoss() { tboss = null; scars = []; tbossVisits = 0; tbossNextAt = 0; tbossReturnLap = 0; tbossLap = 0; tbossWaitLap = 0; }
  // ---- Drawing (called per road segment, like the mech): scars on the road, the warning, the beast itself.
  function drawTrackBossParts(s, a, b, t) {
    for (const c of scars) {
      if (Math.floor(mod(c.distance, LENGTH) / SEG) !== s.index || s.depth < 2) continue;
      const x = b.x + b.w * c.lane, r = b.w * .3, age = time - c.at;
      ctx.save();
      if (c.type === 'ice') {
        ctx.fillStyle = 'rgba(190,250,255,.75)'; ctx.beginPath(); ctx.ellipse(x, b.y, r, r * .28, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, r * .03);
        for (let i = 0; i < 5; i++) { const an = i * 1.3; line(x, b.y, x + Math.cos(an) * r * .8, b.y + Math.sin(an) * r * .2, '#ffffffb0', Math.max(1, r * .03)); }
      } else {
        const rim = c.type === 'lava' ? '#ff6a1a' : c.type === 'sand' ? '#ffc94a' : '#ff7ad9';
        ctx.fillStyle = c.type === 'lava' ? `rgba(255,${90 + 40 * Math.sin(time * 6)},20,.9)` : '#120a14';
        ctx.beginPath(); ctx.ellipse(x, b.y, r, r * .28, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = rim; ctx.globalAlpha = .55 + .45 * Math.max(0, 1 - age / 5); ctx.lineWidth = Math.max(1.5, r * .1); ctx.stroke();
        if (c.type === 'lava' && !lowFx()) { ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { const k = mod(time * 1.5 + i / 3, 1); ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(x + (i - 1) * r * .4, b.y - k * r * .3, r * .06, 0, TAU); ctx.fill(); } }
      }
      ctx.restore();
    }
    const m = tboss; if (!m) return;
    const def = TRACK_BOSSES[m.kind], bodySeg = Math.floor(mod(m.distance, LENGTH) / SEG), hitSeg = Math.floor(mod(m.distance - TB_REACH, LENGTH) / SEG);
    if (s.index === hitSeg && s.depth > 3 && m.phase === 'warn' && !m.dying && !m.leaving) {
      const tx = b.x + b.w * m.lane, pulse = .5 + .4 * Math.sin(time * 16);
      ctx.save(); ctx.strokeStyle = def.color; ctx.globalAlpha = pulse; ctx.lineWidth = Math.max(2, b.w * .02);
      for (const k of [1, .55]) { ctx.beginPath(); ctx.ellipse(tx, b.y, b.w * .3 * k, b.w * .085 * k, 0, 0, TAU); ctx.stroke(); }
      // What is coming: sand ripples, a tentacle's shadow, a falling boulder or comet.
      const f = Math.min(1, m.t / TB_WARN);
      if (m.kind === 'golem' || m.kind === 'comet') {
        const sy = b.y - b.w * 2.2 * (1 - f), sx = tx + (m.kind === 'comet' ? b.w * 1.4 * (1 - f) : 0), r = b.w * (.08 + f * .1);
        ctx.globalAlpha = 1; ctx.fillStyle = m.kind === 'golem' ? '#3a1a10' : '#fff0fb'; ctx.shadowColor = def.color; ctx.shadowBlur = lowFx() ? 0 : 20;
        if (m.kind === 'comet') line(sx, sy, sx + b.w * .8, sy - b.w * .7, def.color, Math.max(2, r * .8));
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill(); ctx.strokeStyle = def.color; ctx.lineWidth = Math.max(1, r * .2); ctx.stroke();
      } else if (m.kind === 'worm') {
        ctx.globalAlpha = .7; ctx.strokeStyle = '#ffe2a0';
        for (let i = 0; i < 3; i++) { const k = mod(time * 2 + i / 3, 1); ctx.lineWidth = Math.max(1, b.w * .01); ctx.beginPath(); ctx.ellipse(tx, b.y, b.w * .32 * k, b.w * .09 * k, 0, 0, TAU); ctx.stroke(); }
      } else {
        ctx.globalAlpha = .35 * f; ctx.fillStyle = '#04121c'; ctx.beginPath(); ctx.ellipse(tx, b.y, b.w * .22, b.w * .06, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    if (s.index === bodySeg && s.depth > 3) drawTrackBossBody(m, def, a, b, t);
  }
  function drawTrackBossBody(m, def, a, b, t) {
    const u = b.w * (m.kind === 'kraken' ? 1.15 : .95), sink = m.dying ? Math.min(1, (time - m.dying) / 2.4) : 0, flash = m.hitFlash && time - m.hitFlash < .12;
    const open = m.phase === 'open' && !m.dying && !m.leaving, wx = b.x + b.w * tbossWeakLane(m), glowR = u * (.22 + .05 * Math.sin(time * 10));
    ctx.save(); ctx.translate(0, sink * u * 2);
    const weakSpot = (x, y, r) => {
      ctx.save(); ctx.shadowColor = def.color; ctx.shadowBlur = lowFx() ? 0 : 30; ctx.fillStyle = flash ? '#ffffff' : open ? def.color : def.color + '50';
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
      if (open) { ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = .5 + .5 * Math.sin(time * 14); ctx.lineWidth = Math.max(1.5, r * .12); ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, TAU); ctx.stroke(); ctx.restore(); }
      if (open) { ctx.fillStyle = '#ffd23f'; for (let i = 0; i < m.hp; i++) ctx.fillRect(x - m.hp * r * .14 + i * r * .28, y - r * 2.1, r * .2, r * .14); }
    };
    if (m.kind === 'worm') {
      // A segmented worm arching out of the sand; when open, its head rears up over the lane with the mouth wide.
      const body = flash ? '#ffffff' : '#b98444', hx = open ? wx : b.x + b.w * .55, hy = b.y - (open ? u * 2.2 : u * .9 + Math.sin(time * 2) * u * .1);
      const bx = b.x + b.w * 1.35, by = b.y, cx = (bx + hx) / 2 + b.w * .35, cy = Math.min(by, hy) - u * 1.1;
      const at = k => [(1 - k) ** 2 * bx + 2 * (1 - k) * k * cx + k * k * hx, (1 - k) ** 2 * by + 2 * (1 - k) * k * cy + k * k * hy];
      ctx.lineCap = 'round'; ctx.strokeStyle = '#6e4620'; ctx.lineWidth = u * .62; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx, cy, hx, hy); ctx.stroke();
      ctx.strokeStyle = body; ctx.lineWidth = u * .5; ctx.stroke();
      for (let i = 1; i < 10; i++) { const [x, y] = at(i / 10); ctx.fillStyle = '#7a4e22'; ctx.beginPath(); ctx.ellipse(x, y, u * .26, u * .07, Math.sin(i) * .3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#e8c98a'; ctx.beginPath(); ctx.ellipse(bx, by, u * .7, u * .16, 0, 0, TAU); ctx.fill(); // the sand it bursts from
      if (!lowFx()) for (let i = 0; i < 8; i++) { const k = mod(time * 1.6 + i / 8, 1); ctx.fillStyle = `rgba(232,201,138,${1 - k})`; ctx.beginPath(); ctx.arc(bx + (random(i) - .5) * u * 1.4, by - k * u * .9, u * .05, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#5a3412'; ctx.beginPath(); ctx.arc(hx, hy, u * .34, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4e6c8'; for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; polygon([[hx + Math.cos(an) * u * .3, hy + Math.sin(an) * u * .3], [hx + Math.cos(an + .15) * u * .18, hy + Math.sin(an + .15) * u * .18], [hx + Math.cos(an - .15) * u * .18, hy + Math.sin(an - .15) * u * .18]], '#f4e6c8'); }
      weakSpot(hx, hy, glowR * (open ? 1 : .6));
    } else if (m.kind === 'kraken') {
      // A frozen kraken behind the road: a dome of a head, tentacles curling on both sides, one huge eye.
      const hx = b.x, hy = b.y - u * 1.6, skin = flash ? '#ffffff' : '#2c5a78';
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = skin; ctx.lineCap = 'round'; ctx.lineWidth = u * (.18 - i * .04); ctx.beginPath(); ctx.moveTo(hx + side * u * (.4 + i * .2), hy + u * .5);
        for (let k = 1; k <= 6; k++) ctx.lineTo(hx + side * u * (.5 + i * .35 + k * .28), hy + u * .5 + k * u * .2 - Math.sin(time * 2.5 + k + i) * u * .25);
        ctx.stroke();
      }
      ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(hx, hy, u * .9, u * 1.05, 0, Math.PI, TAU); ctx.ellipse(hx, hy, u * .9, u * .45, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#bff6ff60'; for (let i = 0; i < 6; i++) ctx.fillRect(hx - u * .6 + i * u * .22, hy - u * .7 + (i % 2) * u * .2, u * .06, u * .2);
      if (open) weakSpot(hx, hy - u * .1, glowR * 1.3);
      else { ctx.fillStyle = '#0a1a26'; ctx.beginPath(); ctx.ellipse(hx, hy - u * .1, u * .3, u * .03, 0, 0, TAU); ctx.fill(); }
    } else if (m.kind === 'golem') {
      // A golem of black rock on the road, glowing cracks; when open its chest splits to show the molten core.
      const gx = b.x, gy = b.y, rock = flash ? '#ffffff' : '#4a2a22', glow = '#ff6a1a';
      const raise = m.phase === 'warn' ? Math.min(1, m.t / .4) : 0;
      for (const l of [-1, 1]) polygon([[gx + l * u * .2, gy], [gx + l * u * .55, gy], [gx + l * u * .45, gy - u * 1.1], [gx + l * u * .15, gy - u * 1.1]], rock, glow + '80', 1);
      polygon([[gx - u * .7, gy - u * 1.05], [gx + u * .7, gy - u * 1.05], [gx + u * .85, gy - u * 2.4], [gx - u * .85, gy - u * 2.4]], rock, glow, 1.5);
      for (const l of [-1, 1]) polygon([[gx + l * u * .85, gy - u * 2.3], [gx + l * u * 1.25, gy - u * (2.1 + raise * 1.2)], [gx + l * u * 1.1, gy - u * (1.3 + raise * 1.8)], [gx + l * u * .8, gy - u * 1.6]], rock, glow + '80', 1);
      polygon([[gx - u * .3, gy - u * 2.4], [gx + u * .3, gy - u * 2.4], [gx + u * .25, gy - u * 2.85], [gx - u * .25, gy - u * 2.85]], rock);
      line(gx - u * .15, gy - u * 2.62, gx + u * .15, gy - u * 2.62, glow, Math.max(2, u * .06));
      for (let i = 0; i < 4; i++) line(gx - u * .5 + i * u * .3, gy - u * 1.2, gx - u * .35 + i * u * .25, gy - u * 2.2, glow + 'a0', Math.max(1, u * .02));
      if (raise > 0) { ctx.fillStyle = '#3a1a10'; ctx.beginPath(); ctx.arc(gx, gy - u * 3.2 * raise - u * .3, u * .35, 0, TAU); ctx.fill(); ctx.strokeStyle = glow; ctx.lineWidth = Math.max(1, u * .04); ctx.stroke(); }
      weakSpot(gx, gy - u * 1.75, glowR * (open ? 1.2 : .5));
    } else {
      // The comet swarm: small comets streaking around one big core comet that weaves from side to side.
      for (let i = 0; i < 6; i++) {
        const an = time * (1 + i * .2) + i, x = b.x + Math.cos(an) * b.w * (.6 + i * .12), y = b.y - u * (1.8 + Math.sin(an * 1.3) * .6);
        line(x, y, x + u * .5, y - u * .4, def.color + '80', Math.max(1, u * .05)); ctx.fillStyle = '#fff0fb'; ctx.beginPath(); ctx.arc(x, y, u * .08, 0, TAU); ctx.fill();
      }
      const cy = b.y - u * 1.9;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(wx, cy, wx + u * 2, cy - u * 1.6); g.addColorStop(0, def.color + 'c0'); g.addColorStop(1, def.color + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(wx - u * .3, cy); ctx.lineTo(wx + u * 2, cy - u * 1.6); ctx.lineTo(wx + u * .3, cy); ctx.fill(); ctx.restore();
      ctx.fillStyle = flash ? '#ffffff' : '#4a2a5a'; ctx.beginPath(); ctx.arc(wx, cy, u * .42, 0, TAU); ctx.fill();
      weakSpot(wx, cy, glowR * (open ? 1.1 : .55));
    }
    ctx.restore();
  }
  // ==== First-run tutorial.
  // ---- First-run tutorial: short prompts during the first race that advance when you do the thing.
  const touchUI = () => !!window.matchMedia?.('(pointer: coarse)').matches;
  const TUTORIAL = [
    { id: 'steer', text: () => touchUI() ? (settings.steering === 'gyro' ? 'TILT YOUR DEVICE TO STEER' : 'DRAG LEFT / RIGHT ON THE TRACK TO STEER') : 'STEER WITH  A / D  OR  ◀ ▶', done: t => t.steered > .8 },
    { id: 'boost', text: () => touchUI() ? 'SLIDE UP (OR TAP ϟ) TO BOOST' : 'HOLD  SPACE  TO BOOST', done: t => t.boosted > .5 },
    { id: 'laser', text: () => touchUI() ? 'TAP THE TRACK (OR ◎) TO FIRE YOUR LASER' : 'PRESS  X  TO FIRE YOUR LASER', done: t => t.fired },
    { id: 'pads', text: () => 'CYAN PADS RECHARGE BOOST, SHIELD AND LASER', done: t => t.pad || t.stepTime > 7 },
    { id: 'extras', text: () => 'GRAB POWER-UP BOXES  ·  FLY THROUGH ✦ STAR GATES FOR HYPERDRIVE', done: t => t.stepTime > 7 },
    { id: 'goal', text: () => 'FINISH TOP 3 TO UNLOCK THE NEXT CIRCUIT  ·  WIN TO FACE THE INVASION!', done: t => t.stepTime > 6 },
  ];
  let tutorial = null;
  function startTutorial() {
    tutorial = { step: 0, stepTime: 0, steered: 0, boosted: 0, fired: false, pad: false };
    $('tutorial').classList.add('visible'); document.body.classList.add('tutoring'); renderTutorial();
  }
  function endTutorial(skipped) {
    tutorial = null; $('tutorial').classList.remove('visible'); document.body.classList.remove('tutoring'); profile.tutorialDone = true; saveProfile();
    if (!skipped) { showMessage("YOU'RE READY, PILOT!", 1.4); playToneSweep(500, 1500, .3, 'triangle', .05); }
  }
  function renderTutorial() {
    if (!tutorial) return;
    const s = TUTORIAL[tutorial.step];
    $('tutorial-step').textContent = `TUTORIAL ${tutorial.step + 1}/${TUTORIAL.length}`; $('tutorial-text').textContent = s.text();
  }
  function updateTutorial(dt, steer) {
    if (!tutorial || mode !== 'racing') return;
    tutorial.stepTime += dt; if (Math.abs(steer) > .3) tutorial.steered += dt; if (boosting) tutorial.boosted += dt;
    if (TUTORIAL[tutorial.step].done(tutorial)) {
      tutorial.step++; tutorial.stepTime = 0; playToneSweep(900, 1400, .12, 'square', .03);
      if (tutorial.step >= TUTORIAL.length) endTutorial(false); else renderTutorial();
    }
  }
  // ==== Wingman: NOVA, an AI teammate who races alongside (switched on in the garage). Press C (or the 🤝 touch
  // button) to cycle the order: DRAFT (drives just ahead in your lane, so you sit in its slipstream), GUARD (stays
  // behind you and shoots down incoming missiles) and ATTACK (hunts the next rival ahead and rams it). NOVA is not a
  // racer in the standings. Every race earns NOVA experience; higher levels mean shorter cooldowns.
  const WING_ORDERS = ['draft', 'guard', 'attack'];
  const WING_INFO = { draft: { icon: '➤', name: 'DRAFT' }, guard: { icon: '🛡', name: 'GUARD' }, attack: { icon: '⚔', name: 'ATTACK' } };
  const WING_LINES = {
    draft: 'Get in my slipstream!', guard: 'I have got your back!', attack: 'Going in hot!',
    takedown: 'Splash one!', save: 'Missile intercepted!', level: 'Wingman level up!',
  };
  const WING_COLOR = '#3dffa6', WING_MAX_LEVEL = 10;
  /** @type {any} */
  let wing = null;
  let fieldCache = null, fieldCacheAt = -1;
  const wingXp = () => (profile.wing && profile.wing.xp) || 0;
  const wingLevel = () => Math.min(WING_MAX_LEVEL, 1 + Math.floor(wingXp() / 100));
  const wingCooldown = () => Math.max(8, 20 - wingLevel() * 1.2);
  // Wingman races in the modes with a full field: grand prix, championship and knock-out (not in tests or the tour).
  const wingAllowed = () => !!settings.wingman && ['race', 'cup', 'knockout'].includes(gameMode()) && !licTest && !tourRun;
  // The racers to draw: the rivals plus NOVA (one array per frame).
  function drawField() {
    if (!wing) return rivals;
    if (fieldCacheAt !== time || !fieldCache || fieldCache.length !== rivals.length + 1 || fieldCache[0] !== rivals[0]) { fieldCache = rivals.concat(wing); fieldCacheAt = time; }
    return fieldCache;
  }
  // Called by startRace.
  function spawnWing() {
    wing = null; fieldCache = null; $('wing-order').classList.add('hidden');
    if (!wingAllowed()) return;
    wing = { wing: true, alive: true, dying: null, distance: distance + 1050 + 700, x: .32, lane: .32, speed: 0, color: WING_COLOR, dark: '#063a22', seed: 77, hull: 0, boosting: false, forkSide: 1, order: 'draft', readyAt: 0, takedowns: 0, saves: 0 };
    renderWingOrder(); $('wing-order').classList.remove('hidden');
  }
  function wingRadio(kind) {
    const line = WING_LINES[kind]; if (!line) return;
    radioAt = time; radioUntil = time + 3;
    const box = $('radio');
    if (box) {
      if (box.style && box.style.setProperty) box.style.setProperty('--radio', WING_COLOR);
      $('radio-icon').textContent = '🤝'; $('radio-name').textContent = `🤝 NOVA  ·  WINGMAN LV ${wingLevel()}`; $('radio-text').textContent = line.toUpperCase();
      box.classList.remove('hidden'); box.classList.remove('radio-down');
    }
    playNoiseBurst(.14, .04, 2600, 900); robotSay(line, `wing-${kind}`);
  }
  function cycleWingOrder() {
    if (!wing || (mode !== 'racing' && mode !== 'countdown')) return;
    wing.order = WING_ORDERS[(WING_ORDERS.indexOf(wing.order) + 1) % WING_ORDERS.length];
    renderWingOrder(); wingRadio(wing.order);
  }
  function renderWingOrder() {
    if (!wing) return;
    const info = WING_INFO[wing.order]; $('wing-order').textContent = `🤝 ${info.icon} ${info.name}`;
  }
  // The rival NOVA goes after: the nearest one ahead of NOVA within reach.
  function wingPrey() {
    let best = null;
    for (const r of rivals) if (r.alive && !r.dying && r.distance > wing.distance - 400 && r.distance - wing.distance < 12000 && (!best || r.distance < best.distance)) best = r;
    return best;
  }
  function updateWing(dt, track) {
    if (!wing || mode !== 'racing') return;
    const p = distance + 1050, ready = time >= wing.readyAt;
    let target, lane = clamp(playerX / track.width, -.7, .7), prey = null;
    if (wing.order === 'draft') target = p + 1300;
    else if (wing.order === 'guard') target = p - 900;
    else { prey = wingPrey(); if (prey) { target = prey.distance - (ready ? 0 : 700); lane = prey.x; } else target = p + 2200; }
    const gap = target - wing.distance, push = wing.order === 'attack' ? 9000 : 5000;
    const want = Math.max(1500, speed + clamp(gap * 1.6, -5000, push));
    wing.speed = lerp(wing.speed, want, Math.min(1, dt * 2.5)); wing.distance += wing.speed * dt;
    wing.x = lerp(wing.x, lane, Math.min(1, dt * (wing.order === 'attack' ? 3 : 1.6))); wing.lane = wing.x;
    wing.boosting = wing.speed > speed + 1500; wing.forkSide = forkSide || (wing.x < 0 ? -1 : 1);
    if (prey && ready && Math.abs(prey.distance - wing.distance) < 260) {
      wing.readyAt = time + wingCooldown();
      createExplosion(prey.distance, prey.x * track.width, WING_COLOR, .6);
      if (hitRival(prey, HEAVY_HIT * 2)) { wing.takedowns++; showCallout('NOVA TAKEDOWN!', WING_COLOR); wingRadio('takedown'); }
    }
    if (wing.order === 'guard' && ready && rivalMissiles.length) {
      const m = rivalMissiles.shift(); wing.readyAt = time + wingCooldown(); wing.saves++;
      createExplosion(m.distance, m.lane * track.width, WING_COLOR, .8); showCallout('MISSILE INTERCEPTED', WING_COLOR); wingRadio('save');
    }
  }
  // NOVA's slipstream counts like a rival's.
  const wingSlip = track => { if (!wing) return false; const gap = wing.distance - (distance + 1050); return gap > 380 && gap < 2600 && Math.abs(wing.x * track.width - playerX) < .2 * track.width; };
  // Called at the finish: experience for NOVA. Returns the line for the results screen ('' without a wingman).
  function wingFinish(placed) {
    if (!wing) return '';
    const before = wingLevel(), xp = 20 + wing.takedowns * 15 + wing.saves * 10 + (placed <= 3 ? 10 : 0);
    profile.wing = { xp: wingXp() + xp }; saveProfile();
    const lv = wingLevel();
    if (lv > before) { showCallout(`NOVA LEVEL ${lv}!`, WING_COLOR); wingRadio('level'); }
    if (lv >= 5) unlockAchievement('wing5');
    return `🤝 NOVA  ·  +${xp} XP  ·  LV ${lv}${lv > before ? ' ▲' : ''}  ·  ${wing.takedowns} TAKEDOWNS  ·  ${wing.saves} SAVES`;
  }
  function renderWingToggle() {
    const b = $('toggle-wing'); if (!b) return;
    b.textContent = `🤝 WINGMAN NOVA  ·  LV ${wingLevel()}  ·  ${settings.wingman ? 'ON' : 'OFF'}`; b.classList.toggle('selected', !!settings.wingman);
  }
  $('toggle-wing').addEventListener('click', () => { setSetting('wingman', settings.wingman ? 'off' : 'on'); renderWingToggle(); });
  $('wing-order').addEventListener('click', cycleWingOrder);
  window.addEventListener('keydown', e => { if (e.code === 'KeyC' && !e.repeat) cycleWingOrder(); });
  renderWingToggle();
  // ==== Workshop: put the ship together from parts (wings, engine, cockpit, weapon; the table is in 02-profile.js).
  // Every part shows on the ship (drawn on top of it by drawShip) and changes some stats. Parts cost credits or unlock
  // at a pilot level; owned parts can be swapped freely. The preview copies the garage ship from the main canvas.
  const SLOT_NAMES = { wings: 'WINGS', engine: 'ENGINE', cockpit: 'COCKPIT', weapon: 'WEAPON' };
  let menuShipBox = null; // where the garage draws the player's ship (set by the renderer)
  const partKey = (slot, id) => `${slot}:${id}`;
  function partOwned(slot, p) { return !p.cost && !p.level || (profile.parts && profile.parts.owned || []).includes(partKey(slot, p.id)) || (!!p.level && (profile.level || 1) >= p.level); }
  // The stats of a part as a short line, good ones first.
  function partInfo(p) {
    const out = []; // [text, good]
    const pct = (v, label, lowerIsBetter = false) => { const d = Math.round((v - 1) * 100); out.push([`${d > 0 ? '+' : ''}${d}% ${label}`, lowerIsBetter ? d < 0 : d > 0]); };
    if (p.top) pct(p.top, 'TOP SPEED'); if (p.handling) pct(p.handling, 'HANDLING'); if (p.drift) pct(p.drift, 'DRIFT BOOST');
    if (p.drain) pct(p.drain, 'BOOST DRAIN', true); if (p.damage) pct(p.damage, 'DAMAGE', true); if (p.magnet) pct(p.magnet, 'MAGNET REACH'); if (p.aim) pct(p.aim, 'AIM CONE');
    if (p.laserCap) out.push([`${p.laserCap > 0 ? '+' : ''}${p.laserCap} LASER CELLS`, p.laserCap > 0]); if (p.laserDmg) out.push(['2× LASER DAMAGE', true]);
    return out.length ? out.sort((a, b) => Number(b[1]) - Number(a[1])).map(x => x[0]).join('  ·  ') : 'BALANCED';
  }
  function pickPart(slot, id) {
    const p = PARTS[slot].find(x => x.id === id); if (!p) return;
    profile.parts = profile.parts || { owned: [] }; profile.parts.owned = profile.parts.owned || [];
    if (!partOwned(slot, p)) {
      if (!p.cost || profile.credits < p.cost) { playToneSweep(220, 120, .2, 'square', .04); return; }
      profile.credits -= p.cost; profile.parts.owned.push(partKey(slot, p.id)); playToneSweep(500, 1200, .25, 'triangle', .05);
    }
    profile.parts[slot] = p.id;
    if (PART_SLOTS.every(s => partOf(s) !== PARTS[s][0])) unlockAchievement('gearhead');
    saveProfile(); renderWorkshop(); if (typeof renderShop === 'function') renderShop();
  }
  function renderWorkshop() {
    const list = $('workshop-list'); if (!list) return;
    $('workshop-credits').textContent = `${profile.credits} CR`;
    list.innerHTML = PART_SLOTS.map(slot => `<div class="workshop-slot"><h3>${SLOT_NAMES[slot]}</h3><div class="workshop-parts">${PARTS[slot].map(p => {
      const owned = partOwned(slot, p), on = partOf(slot) === p, price = owned ? (on ? '✓ EQUIPPED' : 'OWNED') : p.cost ? `${p.cost} CR` : `🔒 LEVEL ${p.level}`;
      const can = owned || (p.cost && profile.credits >= p.cost);
      return `<button type="button" class="workshop-part${on ? ' selected' : ''}${owned ? '' : ' locked'}" data-slot="${slot}" data-part="${p.id}"${can ? '' : ' disabled'}><b>${p.name}</b><small>${partInfo(p)}</small><em>${price}</em></button>`;
    }).join('')}</div></div>`).join('');
  }
  // Copy the garage ship into the preview canvas while the workshop is open.
  function workshopPreview() {
    const screen = $('workshop-screen'); if (!screen || screen.classList.contains('hidden')) return;
    const pv = /** @type {HTMLCanvasElement} */ ($('workshop-preview')), pc = pv.getContext && pv.getContext('2d');
    if (pc && menuShipBox) {
      const { x, y, s } = menuShipBox, sx = (x - s * 1.25) * dpr, sy = (y - s * 1.05) * dpr, sw = s * 2.5 * dpr, sh = s * 2.1 * dpr;
      pc.fillStyle = '#07071a'; pc.fillRect(0, 0, pv.width, pv.height);
      try { pc.drawImage(canvas, sx, sy, sw, sh, 0, 0, pv.width, pv.height); } catch { /* canvas not ready */ }
    }
    requestAnimationFrame(workshopPreview);
  }
  // The parts on the ship, in the ship's own coordinates (drawShip: 100 units across, nose at -81).
  function drawShipParts(color, dark) {
    const w = partOf('wings').id, e = partOf('engine').id, c = partOf('cockpit').id, g = partOf('weapon').id;
    for (const s of [-1, 1]) {
      if (w === 'swept') polygon([[s * 84, -1], [s * 116, -26], [s * 104, 4], [s * 96, 22]], color, dark, 1.5);
      if (w === 'delta') polygon([[s * 47, 17], [s * 96, 22], [s * 118, 34], [s * 40, 30]], dark, color, 1.5);
      if (w === 'canard') polygon([[s * 20, -52], [s * 46, -62], [s * 40, -50], [s * 24, -40]], color, '#ffffff', 1);
      if (e === 'twin') { polygon([[s * 24, 22], [s * 34, 22], [s * 33, 36], [s * 25, 36]], '#2a2a44', color, 1); const f = 24 + Math.sin(time * 40 + s) * 6 + (boosting ? 30 : 0); polygon([[s * 25, 36], [s * 33, 36], [s * 29, 36 + f]], '#9fe8ffcc'); }
      if (e === 'ion') { ctx.strokeStyle = '#4dd2ff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(s * 51, 8, 13, 5, 0, 0, TAU); ctx.stroke(); }
      if (g === 'twin') { line(s * 44, -18, s * 44, -50, '#d9e4f2', 4); line(s * 44, -50, s * 44, -56, '#ff5a8a', 3); }
      if (g === 'scatter') line(s * 3, -78, s * 14, -96, '#ffd35a', 3);
    }
    if (e === 'fusion') { ctx.save(); ctx.shadowColor = '#ff9a2a'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, 20, 7 + Math.sin(time * 12) * 1.5, 0, TAU); ctx.fill(); ctx.restore(); }
    if (c === 'armored') polygon([[0, -56], [-17, -28], [-15, -2], [15, -2], [17, -28]], '#5b6070', '#cfd6e4', 1.5);
    if (c === 'scanner') { polygon([[0, -54], [-15, -28], [-13, -4], [13, -4], [15, -28]], '#0d3a2a', '#3dffa6', 1.5); line(0, -54, 0, -70, '#3dffa6', 1.5); ctx.fillStyle = '#3dffa6'; ctx.beginPath(); ctx.arc(0, -71, 2.5 + Math.sin(time * 6), 0, TAU); ctx.fill(); }
    if (c === 'racing') polygon([[0, -54], [-15, -28], [-13, -4], [13, -4], [15, -28]], '#3a2a04', '#ffd35a', 1.5);
    if (g === 'rail') { line(0, -80, 0, -104, '#d9e4f2', 4); line(0, -104, 0, -110, '#4dd2ff', 3); }
    if (g === 'scatter') line(0, -81, 0, -98, '#ffd35a', 3);
  }
  $('open-workshop').addEventListener('click', () => { renderWorkshop(); openDialog('workshop-screen'); requestAnimationFrame(workshopPreview); });
  $('workshop-list').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-part]'); if (n) pickPart(n.getAttribute('data-slot'), n.getAttribute('data-part')); });
  // ==== Zero-g zone and teleporters.
  // ---- Zero-g: the road ends and the ship floats on through an asteroid field. Throttle runs by itself in there;
  // up/down (▲▼, W/S) float the ship up and down instead. Rocks can be dodged sideways, over or under, or shot.
  const ZEROG_START = 380, ZEROG_LEN = 90, ZEROG_TOP = 2600, ZEROG_EXIT = 14;
  const ZEROG_ROCK_LANES = [-.4, .45, 0, -.55, .3, .6, -.2, .1, -.5, .5, 0], ZEROG_ROCK_ALTS = [300, 1400, 2200, 900, 300, 2000, 1500, 600, 2300, 1100, 400];
  let zeroAlt = 0, zeroV = 0, zeroG = null; // zeroG: { hits, broken: Set of rock ids, lap } while in or near a zone
  const floatingAt = seg => !!(seg && seg.zerog && seg.zerog.k >= 0 && seg.zerog.k < seg.zerog.len);
  function updateZeroG(dt, seg, track, lift) {
    const z = seg.zerog, p = distance + 1050, lapId = Math.floor(p / LENGTH);
    if (!z || z.k >= z.len) {
      zeroAlt = Math.max(0, zeroAlt - dt * 5000); zeroV = 0;
      if (zeroG && !zeroG.done && z) {
        zeroG.done = true;
        if (!zeroG.hits) { energy = Math.min(100, energy + 20); showMessage('CLEAN FLIGHT!  +20 BOOST', 1.2); unlockAchievement('zerog'); playToneSweep(500, 1300, .4, 'sine', .07); }
      }
      if (!z) zeroG = null;
      return false;
    }
    if (!zeroG || zeroG.lap !== lapId) {
      zeroG = { hits: 0, broken: new Set(), lap: lapId, done: false };
      showMessage('ZERO-G AHEAD  /  ▲▼ TO FLOAT', 1.6); robotSay('Zero gravity!', 'zero-g'); playToneSweep(300, 900, .8, 'sine', .05);
    }
    if (z.k < 0) return false;
    if (z.k < z.len - ZEROG_EXIT) {
      zeroV += lift * 10000 * dt + Math.sin(time * 1.7) * 160 * dt; zeroV *= Math.pow(.05, dt);
      zeroAlt += zeroV * dt;
      if (zeroAlt < 0 || zeroAlt > ZEROG_TOP) { zeroAlt = clamp(zeroAlt, 0, ZEROG_TOP); zeroV = 0; }
    } else { zeroAlt = lerp(zeroAlt, 0, Math.min(1, dt * 3.5)); zeroV = 0; playerX = lerp(playerX, clamp(playerX, -.8 * track.width, .8 * track.width), Math.min(1, dt * 12)); }
    playerX = clamp(playerX, -1.15 * track.width, 1.15 * track.width);
    const rock = z.rock;
    if (rock && !zeroG.broken.has(rock.id) && Math.abs(playerX - rock.lane * track.width) < .3 * track.width && Math.abs(zeroAlt - rock.alt) < 520) {
      zeroG.broken.add(rock.id); zeroG.hits++; speed *= .7; buzz(70);
      createExplosion(p + 150, rock.lane * track.width, '#b9a7d8', .8); playImpactSound(1);
      showMessage('ASTEROID!  ' + shieldText(12), 1);
      if (damageShield(12)) return true;
    }
    return false;
  }
  // Laser: the nearest rock ahead in line with the ship.
  function hitAsteroid() {
    if (!zeroG) return false;
    const track = tracks[trackIndex], from = Math.floor(mod(distance + 1050, LENGTH) / SEG);
    for (let n = 1; n < 30; n++) {
      const s = segments[mod(from + n, COUNT)], rock = s.zerog && s.zerog.rock;
      if (!rock || zeroG.broken.has(rock.id) || Math.abs(rock.lane * track.width - playerX) > .35 * track.width || Math.abs(rock.alt - zeroAlt) > 800) continue;
      if (!hyper()) laserAmmo--; laserCooldown = hyper() ? .1 : .24;
      const at = distance + 1050 + n * SEG;
      laserShots.push({ distance: at, lane: rock.lane * track.width, air: true, color: track.second, mega: hyper(), started: time, duration: .2, x: W * .5, y: H * .79 });
      zeroG.broken.add(rock.id); createExplosion(at, rock.lane * track.width, '#b9a7d8', .9); playLaserSound(); playExplosionSound(.8);
      showMessage('ASTEROID BLASTED', .6); return true;
    }
    return false;
  }
  // ---- Teleporters: two portals across the road. One warps you far ahead, the other is a trap that throws you back
  // (which one changes every lap; the trap flickers red now and then, if you look closely).
  const TELEPORT_SEG = 80, TELEPORT_LANES = [-.45, .45], WARP_AHEAD = 90, TRAP_BACK = 45;
  let teleportsUsed = new Set(), warpFx = null;
  const trapSide = (index, lapId) => random(index * 7 + lapId * 13 + trackIndex * 3) < .5 ? 0 : 1;
  function updateTeleport(seg, track) {
    const p = distance + 1050, lapId = Math.floor(p / LENGTH), tp = seg.teleport;
    if (!tp) return false;
    const id = lapId * COUNT + tp.index;
    if (tp.k === -4 && !teleportsUsed.has(id) && !teleportsUsed.has('msg' + id)) { teleportsUsed.add('msg' + id); showMessage('TELEPORTERS  /  ONE OF THEM IS A TRAP', 1.4); robotSay('Choose a portal!', 'teleport'); }
    if (tp.k !== 0 || teleportsUsed.has(id) || jumpHeight > 90) return false;
    const lane = playerX / track.width, side = TELEPORT_LANES.findIndex(l => Math.abs(lane - l) < .3);
    if (side < 0) return false;
    teleportsUsed.add(id);
    const trap = side === trapSide(tp.index, lapId);
    distance += (trap ? -TRAP_BACK : WARP_AHEAD) * SEG;
    // Never land inside a tube, looping, fork, zero-g zone or on a bridge (custom tracks can put one anywhere).
    for (let n = 0; n < COUNT; n++) { const s = segments[Math.floor(mod(distance + 1050, LENGTH) / SEG)]; if (!(s.tube || s.loop || s.fork || s.zerog || s.collapse || s.teleport)) break; distance += SEG; }
    position = mod(distance, LENGTH);
    playerX = 0; raceInvulnUntil = Math.max(raceInvulnUntil, time + .8); warpFx = { at: time, trap };
    screenFlash = 1; buzz(trap ? [60, 40, 60] : 40);
    if (trap) { speed *= .5; showMessage('TRAP PORTAL!  THROWN BACK', 1.3); playToneSweep(900, 80, .7, 'sawtooth', .08); }
    else { showMessage('WARP!  JUMPED AHEAD', 1.2); playToneSweep(200, 2400, .5, 'sine', .08); playNoiseBurst(.3, .06, 4000, 900); }
    return false;
  }
  // ==== Per-frame update loop and HUD.
  let playClock = 0;
  function update(dt) {
    if (photo) return;
    // Photo finish: slow motion up to the line, then (almost) frozen while the photo is taken.
    const realDt = dt; finishPan = lerp(finishPan, photoFinish ? .8 : 0, Math.min(1, realDt * 2.5));
    if (photoFinish && mode === 'racing') {
      if (photoFinish.crossed && frameClock - photoFinish.crossed > PHOTO_HOLD) { photoFinish = null; finishRace(); return; }
      dt *= photoFinish.crossed ? .02 : .22;
    }
    dt *= focusScale(realDt);
    time += dt; screenFlash = Math.max(0, screenFlash - dt * 2.4);
    updateBoot(); tickAchievement(); updateClip(); if (catLeaps.length) catLeaps = catLeaps.filter(l => time - l.at < CAT_LEAP_TIME);
    if (frameClock - subtitleAt > 2.8 && $('subtitle')) $('subtitle').classList.remove('visible');
    if (['racing', 'final', 'respawning', 'countdown'].includes(mode)) { playClock += dt; if (playClock > 15) { profile.stats.seconds = (profile.stats.seconds || 0) + playClock; playClock = 0; saveProfile(); } }
    if (analyser && !audio.paused && !muted) { analyser.getByteFrequencyData(frequency); beat = lerp(beat, frequency.slice(0, 12).reduce((a, b) => a + b, 0) / (12 * 255), .2); } else beat *= .95;
    if (engineGain) {
      engineGain.gain.setTargetAtTime(mode === 'racing' && !muted ? .013 + speed / 15000 * .027 : 0, audioContext.currentTime, .1);
      engineOsc.frequency.setTargetAtTime(35 + speed / 85 + (boosting ? 35 : 0), audioContext.currentTime, .08);
    }
    if (jetGain) {
      const jet = mode === 'racing' && !muted ? (jumpBoostTimer > 0 ? 1 : boosting ? .8 : 0) : 0, now = audioContext.currentTime;
      jetGain.gain.setTargetAtTime(jet * .16, now, jet ? .05 : .25);
      jetFilter.frequency.setTargetAtTime(500 + speed / 9 + (jumpBoostTimer > 0 ? 900 : 0), now, .1);
      jetWhineGain.gain.setTargetAtTime(jet * .007, now, jet ? .08 : .3);
      jetWhine.frequency.setTargetAtTime(700 + speed / 8 + (jumpBoostTimer > 0 ? 600 : 0), now, .15);
    }
    if (mode === 'dj' && dj) { updateDJ(dt); return; }
    if (mode === 'intro' && intro) { updateIntro(dt); return; }
    if (mode === 'menu') { position = mod(position + dt * 2900, LENGTH); playerX = Math.sin(time * .14) * .18; return; }
    if (mode === 'invasion' || mode === 'final' || mode === 'disco') { updateFinale(dt); return; }
    if (mode === 'blackhole') { updateBlackHole(dt); return; }
    if (mode === 'maze') { updateMaze(dt); return; }
    if (mode === 'timetunnel') { updateTimeTunnel(); return; }
    if (mode === 'paused' || mode === 'finished') return;
    if (hintTime > 0) { hintTime -= dt; if (hintTime <= 0 || gesture.moved) { hintTime = 0; document.body.classList.remove('hinting'); } }
    if (mode === 'countdown') {
      // Hold the countdown until the soundtrack is fully downloaded (at most 15 s), then start the music with it.
      if (!soundtrackReady && musicHold < 15) {
        musicHold += dt; $('countdown').textContent = `LOADING MUSIC ${Math.round(soundtrackProgress * 100)}%`; document.body.classList.add('buffering');
        updateHUD(); return;
      }
      if (document.body.classList.contains('buffering')) { document.body.classList.remove('buffering'); if (audio.paused && !muted) playMusic(); }
      const old = Math.ceil(countdown); countdown -= dt;
      $('countdown').textContent = countdown > 0 ? String(Math.ceil(countdown)) : 'GO!';
      if (Math.ceil(countdown) !== old && countdown > 0) soundEffect(440, .13);
      if (countdown <= 0) { mode = 'racing'; launchGoTime = .8; soundEffect(880, .35); calibrateTilt(); const n = rivals.filter(r => r.nemesis), feud = n.find(r => r.feud); if (feud) { rivalRadio(feud, 'feud', true); showCallout(`⚔ FEUD: BEAT ${feud.nemesis.name}`, feud.nemesis.color); } else if (n.length) rivalRadio(n[Math.floor(Math.random() * n.length)], 'start', true); }
      updateHUD(); return;
    }
    if (mode === 'respawning') {
      elapsed += dt; shake *= Math.pow(.05, dt);
      for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 450 * dt; p.life -= dt; }
      particles = particles.filter(p => p.life > 0);
      if (messageTime > 0) { messageTime -= dt; if (messageTime <= 0) $('race-message').classList.remove('visible'); }
      if (time >= raceRespawnAt) {
        mode = 'racing'; shield = 100; speed = Math.min(speed, 4500); playerX = 0; raceInvulnUntil = time + 2.5;
        bombs = []; collisionCooldown = 1; showMessage('BACK IN THE RACE!', 1.2); playToneSweep(300, 1200, .5, 'sine', .07);
      }
      updateHUD(); return;
    }
    if (mode === 'wrecked') {
      shake *= Math.pow(.025, dt);
      explosions = explosions.filter(explosion => time - explosion.started < explosion.duration);
      if (time - wreckedAt > 1.15) showWreckResults();
      return;
    }
    if (launchGoTime > 0) { launchGoTime -= dt; if (launchGoTime <= 0) $('countdown').textContent = ''; }
    elapsed += dt; collisionCooldown = Math.max(0, collisionCooldown - dt); wallCooldown = Math.max(0, wallCooldown - dt); laserCooldown = Math.max(0, laserCooldown - dt); shake *= Math.pow(.008, dt);
    if (messageTime > 0) { messageTime -= dt; if (messageTime <= 0) $('race-message').classList.remove('visible'); }
    const machine = machines[shipIndex], track = tracks[trackIndex];
    // In a zero-g zone throttle runs by itself and up/down float the ship instead.
    const floating = floatingAt(segments[Math.floor(mod(position + 1050, LENGTH) / SEG)]);
    const downHeld = keys.has('ArrowDown') || keys.has('KeyS') || gesture.brake, upHeld = keys.has('ArrowUp') || keys.has('KeyW') || gesture.accel;
    const brake = downHeld && !floating;
    const accelerate = floating || (upHeld && !brake);
    const keySteer = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA')) || padSteer;
    // Upside down (gravity flip) steering stays on screen: right is still right.
    const steer = (keySteer || (gyroActive() ? tiltSteer() : gesture.steer)) * (Math.cos(flipRoll) < 0 ? -1 : 1);
    updateTutorial(dt, steer);
    const boostHeld = keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight') || gesture.boost;
    if (!boostHeld) boostLocked = false;
    const wasBoosting = boosting;
    if (hyper()) { energy = 100; boostLocked = false; }
    updateBeatSync(dt, boostHeld);
    boosting = boostHeld && !boostLocked && energy > 0 && speed > 2500 && !brake;
    if (boosting && !wasBoosting) { playBoostSound(1); playJetBlast(.75); raceStats.boost++; }
    if (boosting) {
      speed = Math.min((hyper() ? 19800 : 14900) * machine.top * topSpeed(), speed + (hyper() ? 14000 : 9000) * dt); if (!hyper()) energy = Math.max(0, energy - machine.drain * boostDrain() * partStat('drain') * dt);
      if (energy <= 0) { boostLocked = true; showMessage('BOOST DEPLETED', 1); }
    } else {
      const target = brake ? 3000 : accelerate ? 10700 * machine.top * topSpeed() : 6500;
      speed += clamp(target - speed, -(brake ? 10500 : 2200) * dt, (accelerate ? 5300 : 2900) * dt);
      energy = Math.min(100, energy + dt * 7);
    }
    jumpBoostTimer = Math.max(0, jumpBoostTimer - dt);
    if (hyperTime > 0) { hyperTime -= dt; if (hyperTime <= 0) endHyper(); }
    updateWeather(dt, track);
    if (mode === 'racing' && updateStorm(dt, track)) { updateHUD(); return; }
    if (jumpHeight > 0 || jumpVelocity > 0) {
      jumpHeight = Math.max(0, jumpHeight + jumpVelocity * dt);
      jumpVelocity -= (mutator('lowgrav') ? 620 : 1450) * dt;
      if (jumpHeight === 0 && jumpVelocity < 0) jumpVelocity = 0;
    }
    updateCrashingUfos(dt); updateBoss(dt);
    if (mode !== 'racing') { updateHUD(); return; }
    for (const ufo of ufos) {
      ufo.distance = distance + 6900 + ufo.slot * UFO_SLOTS_SPACING + Math.sin(time * .38 + ufo.seed) * 280;
      ufo.lane = Math.sin(time * .8 + ufo.seed * 2.1) * .58;
      ufo.dropCooldown -= dt * worldPace();
      if (ufo.dropCooldown <= 0) {
        const laneOffset = (random(Math.floor(time * 13) + ufo.seed * 77) - .5) * .62;
        const bombLane = clamp(playerX / track.width + laneOffset, -.68, .68);
        bombs.push({ distance: distance + Math.max(5300, speed * .72 + 1300) + ufo.seed * 360, lane: bombLane,
          droppedAt: time, fallTime: .72, landed: false, exploded: false, seed: ufo.seed + Math.floor(time * 10), color: '#ff9b42' });
        ufo.dropCooldown = 2.8 + random(Math.floor(time * 7) + ufo.seed * 19) * 2.1;
        showMessage('UFO BOMB RUN!  DODGE OR JUMP!', 1);
        playToneSweep(820, 260, .34, 'sawtooth', .045);
      }
    }
    const seg = segments[Math.floor(mod(position + 1050, LENGTH) / SEG)];
    playerX += steer * dt * focusSteer() * (1.08 + speed / 16000) * machine.handling * partStat('handling') * track.grip * (weather && weather.type === 'snow' ? .62 : 1);
    if (track.current) playerX += Math.sin(distance / 9000) * dt * track.current * track.width;
    if (weather && weather.type === 'gravity') playerX += Math.sin((time - weather.started) * 1.4) * dt * .55 * track.width;
    playerX -= seg.curve * curveWarp * dt * speed / 10700 * .62 * (1 - .55 * Math.abs(seg.bank || 0));
    updateDrift(dt, steer, seg);
    steerVisual = lerp(steerVisual, steer * (1 + drift * .6), Math.min(1, dt * 9));
    const fseg = updateFork(seg, track);
    if (updateTube(dt, fseg, track)) { updateHUD(); return; }
    bankRoll = lerp(bankRoll, -(seg.bank || 0) * .3, Math.min(1, dt * 4));
    if (updateLoop(seg, track)) { updateHUD(); return; }
    updatePit(dt, seg, track); updateRepairDrone(dt);
    if (updateTrackBoss(dt, seg, track) || updateCollapse(dt, seg, track) || updateMech(dt, seg, track) || updateZeroG(dt, seg, track, Number(upHeld) - Number(downHeld)) || updateTeleport(seg, track)) { updateHUD(); return; }
    updateGrind(dt, seg, track, steer); updateTalents(dt); updateEpoch();
    const edgeLimit = (.93 + (seg.fork && !forkSide ? forkSep(seg.fork.k, seg.fork.len) : 0)) * track.width;
    if (skyAlt > 0) playerX = clamp(playerX, -edgeLimit, edgeLimit);
    else if (!fseg.tube && !floatingAt(seg) && Math.abs(playerX) > edgeLimit) {
      const side = Math.sign(playerX); playerX = side * edgeLimit; speed = Math.max(2800, speed - dt * 15500); energy = Math.max(0, energy - dt * 10); shake = .5; screenFlash = Math.max(screenFlash, .08);
      for (let i = 0; i < 3; i++) particles.push({ x: W * .5 + side * 65, y: H * .81, vx: (random(time * 200 + i) - .5) * 600, vy: -random(time * 300 + i) * 260, life: .4, color: '#ffbd45' });
      if (wallCooldown <= 0) {
        wallCooldown = .85; showMessage('BARRIER CONTACT  /  ' + shieldText(10), .7); playImpactSound(.65);
        if (damageShield(10)) { updateHUD(); return; }
      }
    }
    if (seg.pad && Math.abs(playerX - seg.padLane * track.width) < .31 * track.width * magnetReach()) {
      // Cyan pads recharge everything: boost energy, hull shield and laser cells.
      energy = Math.min(100, energy + dt * track.recharge); speed = Math.min(15000, speed + dt * 6000);
      shield = Math.min(100, shield + dt * track.recharge * PAD_SHIELD);
      if (laserAmmo < laserCap()) {
        laserCharge += dt * track.recharge * PAD_LASER;
        while (laserCharge >= 1 && laserAmmo < laserCap()) { laserCharge -= 1; laserAmmo++; }
        if (laserAmmo === laserCap()) laserCharge = 0;
      }
      const id = Math.floor(distance / LENGTH) * COUNT + Math.floor(seg.index / track.padEvery);
      if (tutorial) tutorial.pad = true;
      if (lastPad !== id) { lastPad = id; showMessage('RECHARGE  /  BOOST + SHIELD + LASER', 1.1); soundEffect(1000, .2); }
    }
    const firstHazardSegment = Math.floor((distance + 1050 - SEG * .5) / SEG);
    const lastHazardSegment = Math.floor((distance + speed * dt + 1050 + SEG * .5) / SEG);
    for (let worldSegment = firstHazardSegment; worldSegment <= lastHazardSegment; worldSegment++) {
      const roadSegment = segments[mod(worldSegment, COUNT)], hazard = roadSegment.hazard;
      const id = Math.floor(worldSegment / COUNT) * COUNT + roadSegment.index;
      if (hazard && !hitHazards.has(id)) {
        const lane = hazardLane(hazard), jumpedClear = jumpHeight > 110 && hazard.type !== 'gate' && hazard.type !== 'drone';
        if (jumpedClear) hitHazards.add(id);
        else if (Math.abs(playerX - lane * track.width) < hazard.radius * track.width * (hazard.type === 'cat' ? magnetReach() : 1)) {
          hitHazards.add(id);
          if (hyper() && hazard.type !== 'cat') {
            createExplosion(worldSegment * SEG + SEG * .5, lane * track.width, '#7dfcff', 1); showMessage('SMASHED THROUGH!', .7); playExplosionSound(.7);
          } else if (hazard.type === 'cat') {
            speed = Math.max(3500, speed * .92); shake = Math.max(shake, .3); screenFlash = Math.max(screenFlash, .13);
            const previousAmmo = laserAmmo;
            laserAmmo = Math.min(laserCap(), laserAmmo + 1);
            createExplosion(worldSegment * SEG + SEG * .5, lane * track.width, hazard.color || '#ff9bf2', .82, true);
            if (stat('cats') >= 10) unlockAchievement('cats10'); raceStats.cats++; catPoof(hazard.color);
            showMessage(laserAmmo > previousAmmo ? 'CAT PIXEL-POOF!  LASER +1' : 'CAT PIXEL-POOF!  LASER FULL', 1.05);
            playCatPopSound();
            if (damageShield(4)) { updateHUD(); return; }
          } else {
            speed = Math.max(2500, speed * (1 - (track.hazardPenalty || .24)));
            energy = Math.max(0, energy - (12 + trackIndex * 1.4)); shake = .9; screenFlash = Math.max(screenFlash, .3);
            if (energy <= 0 && boostHeld) boostLocked = true;
            showMessage(hazard.type === 'debris' ? 'WRECKAGE HIT  /  ' + shieldText(17 + trackIndex * 1.5) : hazard.type === 'jelly' ? 'JELLYFISH STING  /  ' + shieldText(17 + trackIndex * 1.5) : hazard.type === 'gate' ? 'LASER GATE HIT  /  ' + shieldText(17 + trackIndex * 1.5) : hazard.type === 'drone' ? 'DRONE COLLISION  /  ' + shieldText(17 + trackIndex * 1.5) : 'MINE STRIKE  /  ' + shieldText(17 + trackIndex * 1.5), 1.1);
            playImpactSound(1 + trackIndex * .055); playExplosionSound(.85); collisionCooldown = Math.max(collisionCooldown, .55);
            createExplosion(worldSegment * SEG + SEG * .5, lane * track.width, hazard.type === 'gate' ? '#ff456d' : track.edge, .75);
            if (damageShield(17 + trackIndex * 1.5)) { updateHUD(); return; }
            for (let i = 0; i < 7; i++) particles.push({ x: W * .5, y: H * .78, vx: (random(time * 200 + i) - .5) * 740, vy: -random(time * 300 + i) * 460, life: .65, color: track.edge });
          }
        }
      }
      const cut = roadSegment.shortcut;
      if (cut && !hitShortcuts.has(id) && jumpHeight < 90) {
        const miss = Math.abs(playerX - cut.lane * track.width);
        if (miss < .1 * track.width) {
          hitShortcuts.add(id); stunt('SHORTCUT', 120); distance += SHORTCUT_SKIP * SEG; position = mod(distance, LENGTH); raceStats.shortcuts = (raceStats.shortcuts || 0) + 1; mission('shortcut');
          showCallout('⤳ SHORTCUT!', '#ff9b2e'); showMessage('TUNNEL WARP  /  +' + SHORTCUT_SKIP * SEG / 1000 + ' KM AHEAD', 1.2);
          screenFlash = Math.max(screenFlash, .3); playJetBlast(1); playToneSweep(200, 1400, .4, 'sawtooth', .05); buzz([15, 25, 15]);
        } else if (miss < .3 * track.width) {
          hitShortcuts.add(id); speed = Math.max(2500, speed * .7); shake = .9; screenFlash = Math.max(screenFlash, .25);
          showMessage('TUNNEL WALL!  ' + shieldText(12), 1); playImpactSound(1); createExplosion(worldSegment * SEG + SEG * .5, cut.lane * track.width, '#ff9b2e', .7);
          if (damageShield(12)) { updateHUD(); return; }
        }
      }
      const gate = roadSegment.stargate;
      if (gate && !hitGates.has(id) && Math.abs(playerX - gate.lane * track.width) < .3 * track.width * magnetReach()) { hitGates.add(id); activateHyper(); }
      collectTubeOrb(roadSegment, id, track); collectDataChip(roadSegment, track); hitEpochSite(roadSegment, id, track);
      const pickup = roadSegment.powerup;
      if (pickup && !hitPowerups.has(id) && Math.abs(playerX - pickup.lane * track.width) < .26 * track.width * magnetReach()) { hitPowerups.add(id); collectPowerup(pickup.type); }
      const trampoline = roadSegment.trampoline;
      if (trampoline && !hitRamps.has(id) && jumpHeight < 1 && jumpVelocity <= 0 && Math.abs(playerX - trampoline.lane * track.width) < .27 * track.width) {
        hitRamps.add(id); stunt('BIG AIR', 80); jumpHeight = 2; jumpVelocity = 850; jumpBoostTimer = 1.25; playJetBlast(1.25);
        speed = Math.min(14900 * machine.top * topSpeed(), speed + 2200); energy = Math.min(100, energy + 24);
        shake = Math.max(shake, .28); screenFlash = Math.max(screenFlash, .12);
        showMessage('TRAMPOLINE!  JUMP + BOOST!', 1.2); playToneSweep(250, 1300, .28, 'sine', .07); playBoostSound(.8);
        for (let i = 0; i < 12; i++) particles.push({ x: W * .5 + (random(time * 200 + i) - .5) * 120, y: H * .79, vx: (random(i + 9) - .5) * 340, vy: -random(i + 2) * 480, life: .55, color: i % 2 ? track.second : track.edge });
      }
    }
    for (const bomb of bombs) {
      if (time - bomb.droppedAt >= bomb.fallTime) bomb.landed = true;
      if (!bomb.landed || bomb.distance > distance + speed * dt + 1050 + SEG * .5) continue;
      const nearImpact = bomb.distance >= distance + 1050 - SEG * .5;
      const hit = nearImpact && jumpHeight < 105 && Math.abs(playerX - bomb.lane * track.width) < .2 * track.width;
      bomb.exploded = true; createExplosion(bomb.distance, bomb.lane * track.width, bomb.color, 1.05);
      if (hit) {
        if (!hyper()) speed = Math.max(2600, speed * .7); shake = 1; screenFlash = Math.max(screenFlash, .38);
        showMessage((bomb.meteor ? 'METEOR STRIKE!  ' : 'UFO BOMB HIT!  ') + shieldText(22), 1.1); playImpactSound(1.2); playExplosionSound(1.15);
        if (damageShield(22)) { updateHUD(); return; }
      } else if (nearImpact) showMessage('BOMB DODGED!', .65);
      else playExplosionSound(.55);
    }
    bombs = bombs.filter(bomb => !bomb.exploded && bomb.distance > distance - 1200);
    if (catKnock > 0) applyCatKnock(dt);
    const prevDistance = distance; distance += speed * dt; position = mod(distance, LENGTH);
    for (const r of rivals) {
      if (r.dying) { updateWreck(r, dt, track); continue; }
      if (!r.alive) continue;
      if (r.boosting) {
        r.boostRemaining -= dt;
        if (r.boostRemaining <= 0) { r.boosting = false; r.boostCooldown = 1.2 + random(Math.floor(time * 11) + r.seed) * 2.1; }
      } else {
        r.boostCooldown -= dt;
        if (r.boostCooldown <= 0 && empSlow(r) === 1) {
          r.boosting = true; r.boostRemaining = .82 + random(Math.floor(time * 7) + r.seed * 3) * .72;
          if (Math.abs(r.distance - distance) < 5200) playBoostSound(.42);
        }
      }
      r.distance += r.speed * (r.boosting ? 1.55 : 1) * (1 + .06 * Math.sin(time * .55 + r.seed)) * dt * worldPace() * empSlow(r);
      rivalAI(r, dt, track);
      r.x = r.lane + .13 * (r.dodging ? .25 : 1) * Math.sin(time * .8 + r.seed * 2);
      if (r.nemesis) {
        // Hunt the player: drift towards the player's lane when close, and taunt when overtaking.
        const gap = r.distance - distance;
        if (Math.abs(gap) < 9000) r.lane = lerp(r.lane, clamp(playerX / track.width, -.6, .6), dt * .6);
        if (gap > 0 && gap < 2200 && time - r.tauntAt > 25) nemesisTaunt(r);
      }
      r.laserCooldown -= dt * worldPace() * (r.nemesis ? 1.6 : 1);
      if (r.laserCooldown <= 0 && empSlow(r) === 1) {
        r.laserCooldown = 4.4 + random(Math.floor(time * 5) + r.seed * 31) * 3.2;
        if (r.distance > distance + 1700 && r.distance < distance + 17000 && Math.abs(r.x * track.width - playerX) < track.width * .48) {
          enemyShots.push({ from: r, sourceDistance: r.distance, sourceLane: r.x, targetLane: clamp(playerX / track.width, -.85, .85), color: r.color,
            started: time, impactAt: time + .46, expires: time + .76, resolved: false, x: W * .5, y: H * .5 });
          showMessage('RIVAL LASER LOCK!  BREAK LINE OF SIGHT', .9); playLaserSound();
        }
      }
      if (!seg.fork && Math.abs(r.distance - (distance + 1050)) < 340 && Math.abs(r.x * track.width - playerX) < .2 * track.width && collisionCooldown <= 0 && jumpHeight < 90 && zeroAlt < 400) {
        if (boosting || hyper()) {
          // Hyperdrive smashes straight through; a boost ram costs the rival three shield points and shoves it ahead.
          const destroyed = hyper() ? (knockOut(r), true) : hitRival(r, HEAVY_HIT);
          createExplosion(r.distance, r.x * track.width, r.color, .5); if (!hyper()) speed *= .94; collisionCooldown = .45;
          if (!destroyed) r.distance += 700;
          showMessage(destroyed ? 'BOOST RAM  /  RIVAL DESTROYED  /  ' + shieldText(6) : 'BOOST RAM  /  ' + shieldText(6), 1.15); playExplosionSound(1.35);
          if (damageShield(6)) { updateHUD(); return; }
        } else {
          playerX = clamp(playerX + (playerX >= r.x * track.width ? .15 : -.15) * track.width, -edgeLimit, edgeLimit); speed *= .78; shake = .8; collisionCooldown = 1;
          showMessage('HULL CONTACT  /  ' + shieldText(14), .7); playImpactSound(.9);
          if (damageShield(14)) { updateHUD(); return; }
        }
      }
    }
    updateAttacks(dt, track); updateSlipstream(dt, track); updateRivalMissiles(dt, track); updateSurvival(track);
    for (const shot of enemyShots) {
      if (shot.resolved || time < shot.impactAt) continue;
      shot.resolved = true;
      if (jumpHeight < 105 && Math.abs(playerX - shot.targetLane * track.width) < .21 * track.width) {
        shake = Math.max(shake, .55); screenFlash = Math.max(screenFlash, .18);
        const nem = shot.from && shot.from.nemesis;
        showMessage((nem ? `${nem.name} HIT YOU  /  ` : 'ENEMY LASER HIT  /  ') + shieldText(nem ? 11 : 8), .95); playImpactSound(.68);
        if (nem) nemesisTaunt(shot.from);
        if (damageShield(nem ? 11 : 8)) { updateHUD(); return; }
      }
    }
    enemyShots = enemyShots.filter(shot => time < shot.expires);
    if (laserAmmo < laserCap()) {
      laserCharge += dt / laserRecharge();
      if (laserCharge >= 1) { laserCharge -= 1; laserAmmo++; if (laserAmmo === laserCap()) laserCharge = 0; }
    } else laserCharge = 0;
    if (keys.has('KeyC')) { keys.delete('KeyC'); blink(); }
    if ((keys.has('KeyX') || keys.has('KeyF') || gesture.fire || gesture.fireQueued) && laserCooldown <= 0) { gesture.fireQueued = false; fireLaser(); }
    laserShots = laserShots.filter(shot => time - shot.started < shot.duration);
    explosions = explosions.filter(explosion => time - explosion.started < explosion.duration);
    rank = 1 + rivals.filter(r => r.alive && r.distance > distance + 1050).length; radioOvertakes(); updateRadio(); updateKnockout(); updateCheckpoints(dt, prevDistance); updateEscape(dt); updateProps(track); updateLicense(dt); closePasses(track); updateStunts(dt); updateWing(dt, track);
    checkPhotoFinish();
    if (Math.floor(distance / LENGTH) > Math.floor(prevDistance / LENGTH)) {
      laps.push(elapsed - lapStart); lapStart = elapsed;
      const endlessLaps = survival || cpRun || licRun || escapeRun;
      if (laps.length === LAP_COUNT && !endlessLaps) { if (photoFinish) takeFinishPhoto(); else finishRace(); } else if (!knockoutLap()) { lap = laps.length + 1; if (lap === LAP_COUNT && !endlessLaps) rivalRadio(closestNemesis(), 'last', true); if (!endlessLaps && !(knockout && KO_KEEP[laps.length - 1])) showMessage(lap === LAP_COUNT ? 'FINAL LAP — MAKE IT COUNT' : `LAP ${String(lap).padStart(2, '0')} / ${String(LAP_COUNT).padStart(2, '0')} — KEEP PUSHING`, 2.2); soundEffect(660, .4); }
    }
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 450 * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0).slice(lowFx() ? -30 : -100);
    document.body.classList.toggle('boosting', boosting || jumpBoostTimer > 0); updateHUD();
  }
  let powerChipsHtml = '';
  function updateHUD() {
    if (time - creditPopAt > 1.4) $('credit-pop').classList.remove('visible');
    const chips = POWERUP_ORDER.filter(powerOn).map(t => `<span style="--c:${POWERUPS[t].color}">${POWERUPS[t].icon} ${POWERUPS[t].name}${t === 'bubble' ? ' ×' + bubbleHits : ''} <b>${Math.max(0, power[t] - time).toFixed(1)}</b></span>`).join('');
    if (chips !== powerChipsHtml) { powerChipsHtml = chips; $('powerups').innerHTML = chips; }
    $('race-lives').textContent = '♥'.repeat(lives + (mode === 'respawning' ? 0 : 1));
    $('ufo-kills').textContent = `${String(ufoKills % BOSS_EVERY).padStart(2, '0')}/${BOSS_EVERY}`;
    document.body.classList.toggle('boss', !!boss);
    document.body.classList.toggle('hyper', hyper());
    if (hyper()) {
      $('hyper-time').textContent = hyperTime.toFixed(1); $('hyper-fill').style.width = (hyperTime / HYPER_TIME * 100) + '%';
      document.body.classList.toggle('hyper-ending', hyperTime < 3);
    } else document.body.classList.remove('hyper-ending');
    $('speed').textContent = String(Math.round(speed / 11.5)).padStart(3, '0');
    $('energy-fill').style.width = energy + '%'; $('energy-fill').style.background = energy < 20 ? '#ff4b85' : 'var(--acid)';
    $('shield-fill').style.width = shield + '%'; $('shield-fill').style.background = shield < 26 ? '#ff426e' : 'var(--cyan)';
    $('shield-text').textContent = Math.round(shield) + '%'; document.body.classList.toggle('critical', shield <= 25 && mode !== 'wrecked');
    $('energy-text').textContent = Math.round(energy) + '%'; $('position').textContent = String(rank).padStart(2, '0');
    $('laser-count').textContent = String(laserAmmo).padStart(2, '0');
    $('laser-fill').style.width = Math.min(100, (laserAmmo + laserCharge) / laserCap() * 100) + '%';
    document.body.classList.toggle('lasers-empty', laserAmmo === 0);
    $('lap').textContent = String(lap).padStart(2, '0'); $('timer').textContent = formatTime(cpRun ? cpRun.left : licRun ? licRun.left : elapsed);
    $('progress').style.width = (cpRun ? Math.min(100, cpRun.left / CP_START * 100) : licRun ? licRun.left / licTest.limit * 100 : survival ? mod(elapsed, SURVIVAL_LEVEL_TIME) / SURVIVAL_LEVEL_TIME * 100 : Math.min(100, distance / (LENGTH * LAP_COUNT) * 100)) + '%';
    const laserIncoming = enemyShots.some(shot => !shot.resolved && shot.impactAt - time < .55);
    const missileIncoming = rivalMissiles.length > 0;
    const bombIncoming = bombs.some(bomb => !bomb.exploded && bomb.distance - (distance + 1050) < 4200);
    $('boost-label').textContent = jumpHeight > 80 ? 'AIRBORNE  /  TRAMPOLINE BOOST' : missileIncoming ? 'WARNING  /  MISSILE ON YOUR TAIL' : laserIncoming ? 'WARNING  /  RIVAL LASER LOCK' : bombIncoming ? 'UFO BOMB RUN  /  DODGE!' : boosting ? 'ϟ OVERDRIVE ENGAGED ϟ' : slip > .5 ? 'SLIPSTREAM  /  BOOST CHARGING' : drift > .5 ? `DRIFT  ${driftTime.toFixed(1)} S` : energy < 20 ? 'LOW ENERGY / RECHARGING' : 'ANTI-GRAVITY DRIVE ONLINE';
    document.body.classList.toggle('air-raid', laserIncoming || bombIncoming || missileIncoming);
    drawMap();
  }
  // Inside a tube the walls are no barrier: steer on up them and over the ceiling (the screen turns so the ship stays at the
  // bottom). A looping carries the ship round once on its own. Near the exit the tube eases the ship back onto the floor.
  function updateTube(dt, seg, track) {
    const tube = seg.tube, w = track.width;
    if (tube && !tubeInside) {
      tubeInside = true;
      if (tube.loop) { showMessage('CORKSCREW!  HOLD ON TIGHT', 1.4); robotSay('Corkscrew!', 'corkscrew'); playToneSweep(300, 1400, 1.2, 'sawtooth', .05); }
      else { showMessage('TUBE!  DRIVE UP THE WALLS', 1.6); robotSay('Tube ride! Drive on the ceiling!', 'tube-ride'); playToneSweep(200, 900, .8, 'sine', .06); }
    } else if (!tube) tubeInside = false;
    if (tube) {
      const exitZone = tube.len - TUBE_EXIT;
      if (tube.loop && tube.k < exitZone) playerX += 4 * w * speed * dt / (exitZone * SEG);
      if (tube.k >= exitZone && Math.abs(playerX) > .8 * w) playerX -= Math.sign(playerX) * Math.min(Math.abs(playerX) - .8 * w, dt * 4.5 * w);
      if (Math.abs(playerX) > 2 * w) playerX -= Math.sign(playerX) * 4 * w;
    }
    tubeBlend = clamp(tubeBlend + (tube ? dt * 3 : -dt * 3), 0, 1);
    tubeRoll = playerX / w * Math.PI / 2 * tubeBlend;
    return updateWorm(dt, tube, w);
  }
  // ---- The fork. Where the two roads part, the side the ship is on picks the branch: from then on playerX counts from
  // the middle of that branch. The right branch ends at a ramp: a long flight (the camera rises with the ship) through a
  // chain of rings, each one worth boost, then a touchdown before the roads merge again.
  function updateFork(seg, track) {
    const w = track.width, d = mod(position + 1050, LENGTH), f = seg.fork;
    for (const r of rivals) {
      const rs = segments[Math.floor(mod(r.distance, LENGTH) / SEG)], rf = rs.fork, sep = rf ? forkSep(rf.k, rf.len) : 0;
      if (!rf || sep === 0) { r.forkSide = 0; continue; }
      if (!r.forkSide && sep >= 1) r.forkSide = r.x < 0 ? -1 : 1;
      if (r.forkSide && sep >= 1) { const lo = r.forkSide > 0 ? .05 : -.95, hi = lo + .9; r.x = clamp(r.x, lo, hi); r.lane = clamp(r.lane, lo, hi); }
    }
    if (!f) { forkSide = 0; skyAlt = 0; sky = null; return seg; }
    const kf = f.k + d % SEG / SEG, sep = forkSep(kf, f.len);
    if (!sky) {
      sky = { hit: 0, total: Math.ceil((f.len - 30 - 14) / 12), passed: new Set(), hitKs: new Set(), flying: false, landed: false };
      showMessage('FORK AHEAD  /  LEFT: CORKSCREW  ·  RIGHT: SKY JUMP', 1.8); playToneSweep(500, 900, .3, 'triangle', .04);
    }
    if (!forkSide && sep >= 1) {
      forkSide = playerX < 0 ? -1 : 1; playerX -= forkSide * Math.min(sep, 1.2) * w;
      if (forkSide > 0) showMessage('SKY JUMP!  HIT THE RAMP AT FULL SPEED', 1.2);
    }
    if (forkSide > 0 && kf >= 0 && kf < f.len) {
      skyAlt = skyAltAt(kf, f.len);
      if (!sky.flying && !sky.landed) {
        sky.flying = true; shake = .5; playJetBlast(1.2); buzz(40); robotSay('Sky jump!', 'sky-jump');
        showMessage('SKY JUMP!  FLY THROUGH THE RINGS', 1.4);
      }
      for (let k = 14, i = 0; k < f.len - 30; k += 12, i++) {
        if (k > kf || sky.passed.has(k)) continue;
        sky.passed.add(k);
        if (Math.abs(playerX - SKY_RING_LANES[i % SKY_RING_LANES.length] * w) < .3 * w) {
          sky.hit++; sky.hitKs.add(k); stunt('RING', 50); energy = Math.min(100, energy + 8); boostLocked = false; screenFlash = Math.max(screenFlash, .15);
          playToneSweep(700 + sky.hit * 90, 1500 + sky.hit * 90, .18, 'sine', .06); showMessage(`RING ${sky.hit}/${sky.total}  +8 BOOST`, .8);
        } else playToneSweep(300, 180, .15, 'square', .03);
      }
    } else {
      skyAlt = 0;
      if (sky.flying) {
        sky.flying = false; sky.landed = true; shake = .7; playImpactSound(.6); buzz([30, 20, 40]);
        if (sky.hit === sky.total) { energy = Math.min(100, energy + 20); showMessage('ALL RINGS!  +20 BOOST', 1.4); unlockAchievement('rings'); }
        else showMessage(`TOUCHDOWN  /  ${sky.hit}/${sky.total} RINGS`, 1.2);
      }
    }
    if (forkSide && sep === 0) forkSide = 0;
    return forkSide > 0 && seg.tube ? Object.assign({}, seg, { tube: null }) : seg;
  }
  // ---- The tube worm: in the long tube a neon worm lurks ahead. It locks on to where the ship is round the pipe (a red
  // wedge on the walls), then lunges: whoever is still in that spot gets bitten. Keep moving round the walls.
  const WORM_REST = .5, WORM_AIM = .85, WORM_SNAP = .35, WORM_REACH = .55;
  function updateWorm(dt, tube, w) {
    if (!tube || tube.loop || tube.k < 25 || tube.k > tube.len - TUBE_EXIT - 6) { worm = null; return false; }
    const angle = playerX / w * Math.PI / 2;
    if (!worm) {
      worm = { phase: 'rest', t: 0, angle, look: angle };
      showMessage('TUBE WORM!  KEEP MOVING ROUND THE PIPE', 1.6); robotSay('Tube worm!', 'tube-worm'); playToneSweep(140, 50, .9, 'sawtooth', .08);
    }
    worm.t += dt; worm.look += (angle - worm.look) * Math.min(1, dt * 3);
    if (worm.phase === 'rest' && worm.t > WORM_REST) { worm.phase = 'aim'; worm.t = 0; worm.angle = angle; playToneSweep(300, 520, .3, 'square', .03); }
    else if (worm.phase === 'aim' && worm.t > WORM_AIM) {
      worm.phase = 'snap'; worm.t = 0; playToneSweep(900, 140, .25, 'sawtooth', .07);
      if (Math.abs(mod(angle - worm.angle + Math.PI, TAU) - Math.PI) < WORM_REACH && jumpHeight < 90) {
        shake = .9; screenFlash = Math.max(screenFlash, .35); buzz([50, 30, 80]); playImpactSound(1); showMessage('WORM BITE!  ' + shieldText(12), 1);
        if (damageShield(12)) return true;
      } else showMessage('WORM DODGED!', .7);
    } else if (worm.phase === 'snap' && worm.t > WORM_SNAP) { worm.phase = 'rest'; worm.t = 0; worm.look = worm.angle; }
    return false;
  }
  // ---- Photo finish: when a rival is right alongside on the last few hundred metres of the final lap, time slows down and
  // the camera swings aside; on the line a photo is taken and shows the gap, then the results come up.
  const PHOTO_HOLD = 1.8;
  function checkPhotoFinish() {
    if (photoFinish || survival || cpRun || escapeRun || licRun || trialRun || mode !== 'racing' || laps.length !== LAP_COUNT - 1) return;
    if ((laps.length + 1) * LENGTH - distance > Math.max(2500, speed * .45)) return;
    if (!rivals.some(r => r.alive && Math.abs(r.distance - (distance + 1050)) < 900)) return;
    photoFinish = { started: frameClock, crossed: 0, gap: 0, won: false };
    showMessage('PHOTO FINISH!', 1.4); playToneSweep(400, 1200, .5, 'triangle', .05);
  }
  function takeFinishPhoto() {
    const gaps = rivals.filter(r => r.alive).map(r => r.distance - (distance + 1050)), g = gaps.reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a, 1e9);
    photoFinish.crossed = frameClock; photoFinish.won = g < 0; photoFinish.gap = Math.abs(g) / Math.max(speed, 1000);
    screenFlash = 1; playToneSweep(2400, 1200, .12, 'square', .05); soundEffect(180, .08, 'square');
  }
  // The looping: on the ring the ship is held on the road (the side rails keep it on, without scraping) and carried round
  // at a minimum speed, so it never stalls upside down. The picture itself is drawn by the looping camera (render).
  // At the top of the ring there is a gap: at full throttle the ship jumps it upside down, too slow and it falls through
  // (shield damage, back to the run-up). Returns true when the fall wrecked the ship.
  let loopInside = false, loopWarned = false, loopGap = null;
  function updateLoop(seg, track) {
    const k = seg.loop ? seg.loop.k : -1e9, onRing = k >= 0 && k < LOOP_ARC;
    if (k >= -28 && k < 0 && !loopWarned) { loopWarned = true; showMessage('GAP IN THE LOOPING  /  FULL THROTTLE!', 1.6); }
    if (!seg.loop) loopWarned = false;
    if (onRing && !loopInside) { showMessage('LOOPING!  HOLD ON TIGHT', 1.6); robotSay('Looping!', 'looping'); playToneSweep(220, 1600, 1.6, 'sawtooth', .05); buzz([30, 40, 30]); loopGap = null; }
    loopInside = onRing;
    if (!onRing) return false;
    speed = Math.max(speed, 8600);
    playerX = clamp(playerX, -.9 * track.width, .9 * track.width);
    const u = mod(distance + 1050 - loopArcIndex * SEG, LENGTH), inGap = Math.abs(u / LOOP_R - Math.PI) < LOOP_GAP / 2;
    if (inGap && !loopGap) {
      if (speed >= LOOP_GAP_SPEED) { loopGap = 'air'; showMessage('JUMP!', .6); playToneSweep(500, 1800, .5, 'triangle', .05); }
      else {
        loopGap = 'fell'; createExplosion(distance + 1100, playerX, '#ff8a2e', 1.1); playExplosionSound(1); shake = 1; screenFlash = Math.max(screenFlash, .5); buzz([60, 30, 120]);
        showMessage('TOO SLOW  /  FELL THROUGH THE GAP  /  ' + shieldText(15), 1.8);
        if (damageShield(15)) return true;
        distance -= u + 24 * SEG; position = mod(distance, LENGTH); speed = 6500; playerX = 0; loopInside = false; raceInvulnUntil = Math.max(raceInvulnUntil, time + 1.2);
      }
    } else if (!inGap && loopGap === 'air') {
      loopGap = 'cleared'; stunt('LOOP GAP', 150); energy = Math.min(100, energy + 15); showMessage('GAP CLEARED!  +15 BOOST', 1.1); soundEffect(1568, .12, 'triangle'); soundEffect(2093, .18, 'triangle');
    }
    return false;
  }
  // A boost orb on a tube wall or the ceiling: collected when the ship is at the same angle round the pipe.
  function collectTubeOrb(roadSegment, id, track) {
    const orb = roadSegment.tube && roadSegment.tube.orb;
    if (orb === undefined || hitPowerups.has(id) || jumpHeight >= 105 || Math.abs(mod(playerX / track.width - orb + 2, 4) - 2) >= .34) return;
    hitPowerups.add(id); stunt('WALL RIDE', 60); energy = Math.min(100, energy + 30); speed = Math.min(14900 * machines[shipIndex].top * topSpeed(), speed + 900);
    showMessage(Math.abs(orb) > 1.5 ? 'CEILING BONUS  +30 BOOST' : 'WALL BONUS  +30 BOOST', .9); soundEffect(1568, .12, 'triangle'); soundEffect(2093, .18, 'triangle');
  }
  // ==== Invasion, boss chain, final fight flow and disco.
  // ===================== FINALE: the alien invasion after a first-place finish =====================
  // RACE AGAIN after winning triggers an alarm and a 10 s countdown; the screen shatters into space,
  // the player blasts a hole through a wall of aliens and kills the overlord (10 hits); then: disco.
  let invasionArmed = false, finale = null, alarmNodes = null;
  let endlessRun = false;
  const FINALE_COLS = 11, FINALE_ROWS = 4, FINAL_BOSS_HP = 10, COUNTDOWN_START = 1.2, COUNTDOWN_LEN = 10;
  const CRITTER_COLORS = ['#7dff3a', '#ff4eb8', '#4df8ff', '#ffb347'];
  // After a win the main button leads on to the next circuit: first the invasion, then (from its results) the next race.
  let advanceTrack = false;
  function raceAgain() {
    if (tourRun) { garage(); openTour(); return; }
    if (licTest) { startLicense(licTest); return; }
    if (invasionArmed) startInvasion();
    else if (advanceTrack) { advanceTrack = false; selectTrack(1); startRace(); }
    else startRace();
  }
  function clearFinale() {
    stopAlarm(); finale = null; invasionArmed = false;
    $('again').classList.remove('alarm'); document.body.classList.remove('final', 'alarm', 'disco');
  }
  function startAlarm() {
    if (!audioContext || muted || alarmNodes) return;
    try {
      const now = audioContext.currentTime, osc = audioContext.createOscillator(), lfo = audioContext.createOscillator();
      const depth = audioContext.createGain(), gain = audioContext.createGain(), filter = audioContext.createBiquadFilter();
      osc.type = 'sawtooth'; osc.frequency.value = 760; lfo.type = 'triangle'; lfo.frequency.value = .85; depth.gain.value = 300;
      lfo.connect(depth); depth.connect(osc.frequency); filter.type = 'lowpass'; filter.frequency.value = 2600;
      osc.connect(filter); filter.connect(gain); gain.connect(sfxBus || audioContext.destination);
      gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(.06, now + .25);
      osc.start(now); lfo.start(now); alarmNodes = { osc, lfo, gain };
    } catch { alarmNodes = null; }
  }
  function stopAlarm() {
    if (!alarmNodes) return;
    const { osc, lfo, gain } = alarmNodes; alarmNodes = null;
    try { const now = audioContext.currentTime; gain.gain.setTargetAtTime(0, now, .04); osc.stop(now + .3); lfo.stop(now + .3); } catch { /* already stopped */ }
  }
  function startInvasion() {
    invasionArmed = false; keys.clear(); resetGesture(); confetti = [];
    mode = 'invasion'; finale = { phase: 'alarm', started: time, lastCount: null, voiced: false, resultsHidden: false, cracks: null };
    audio.pause(); updateMusic(); $('again').classList.add('alarm'); shake = .6;
    startAlarm(); playToneSweep(980, 260, .45, 'square', .06);
  }
  function finaleSnapshot() {
    try {
      if (typeof document.createElement !== 'function' || !canvas.width) return null;
      const snap = document.createElement('canvas'); snap.width = canvas.width; snap.height = canvas.height;
      snap.getContext('2d').drawImage(canvas, 0, 0); return snap;
    } catch { return null; }
  }
  function shatterIntoSpace() {
    stopAlarm();
    const snap = finaleSnapshot(), cols = 6, rows = 5, pts = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const edge = i === 0 || j === 0 || i === cols || j === rows;
      pts.push([W * i / cols + (edge ? 0 : (Math.random() - .5) * W / cols * .7), H * j / rows + (edge ? 0 : (Math.random() - .5) * H / rows * .7)]);
    }
    const P = (i, j) => pts[j * (cols + 1) + i], shards = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      for (const tri of [[P(i, j), P(i + 1, j), P(i + 1, j + 1)], [P(i, j), P(i + 1, j + 1), P(i, j + 1)]]) {
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const dx = cx - W / 2, dy = cy - H / 2, d = Math.hypot(dx, dy) || 1, speed = 250 + Math.random() * 750;
        shards.push({ tri, cx, cy, vx: dx / d * speed, vy: dy / d * speed - 220, vr: (Math.random() - .5) * 9 });
      }
    }
    screenFlash = 1; shake = 2.4;
    playNoiseBurst(1.1, .34, 9000, 2400); playNoiseBurst(1.7, .3, 1500, 50); playToneSweep(95, 24, 1.5, 'sawtooth', .18);
    startFinalFight({ snap, shards, at: time });
  }
  // ---------- boss chain: one more boss per difficulty step, each wave harder than the last
  const BOSS_TYPES = [
    { kind: 'overlord', name: 'ALIEN OVERLORD', attack: 'slime', color: '#7dff3a', blood: ['#7dff3a', '#3fc21f'], guts: ['#ff6fa8', '#b8417a'], splat: '#4fd31f', down: 'OVERLORD SPLATTERED!' },
    { kind: 'cyclops', name: 'CYCLOPS COMMANDER', attack: 'eyebeam', color: '#c38bff', blood: ['#b06bff', '#7a2fd0'], guts: ['#ffb0d8', '#d05a9a'], splat: '#8f45e0', down: 'CYCLOPS POPPED!' },
    { kind: 'swarm', name: 'SWARM HIVE', attack: 'drones', color: '#ffb020', blood: ['#ffcf4a', '#e08a10'], guts: ['#fff2a8', '#c9a020'], splat: '#d99a18', down: 'SWARM SCATTERED!' },
    { kind: 'maggot', name: 'MAGGOT QUEEN', attack: 'acid', color: '#f2e85a', blood: ['#e8e04a', '#b8b020'], guts: ['#ff8a6a', '#c9503a'], splat: '#cfc23a', down: 'MAGGOT SQUASHED!' },
    { kind: 'architect', name: 'THE ARCHITECT', attack: 'walls', color: '#4dffb8', blood: ['#4dffb8', '#1fb07a'], guts: ['#d6fff0', '#7af0c8'], splat: '#22c48a', down: 'ARCHITECT DEMOLISHED!' },
    { kind: 'robot', name: 'ROBO-TYRANT', attack: 'missiles', color: '#ff3b3b', blood: ['#26262c', '#4a4a52'], guts: ['#9aa3b5', '#c8ced8'], splat: '#1d1d22', down: 'ROBOT SCRAPPED!' },
    { kind: 'spider', name: 'CRYSTAL SPIDER', attack: 'web', color: '#7dfcff', blood: ['#bff8ff', '#5fd8ff'], guts: ['#e6fbff', '#8fe9ff'], splat: '#7dd8f0', down: 'SPIDER SHATTERED!' },
    { kind: 'shark', name: 'WORMHOLE SHARK', attack: 'portal', color: '#ff6a3d', blood: ['#ff3b3b', '#b0102a'], guts: ['#ff8aa2', '#c4566f'], splat: '#c0142e', down: 'SHARK SPLATTERED!' },
  ];
  const finaleWaveCount = () => clamp((tracks[trackIndex].difficulty || 3) - 2, 1, 6);
  const startLives = () => Math.max(0, finaleWaveCount() + diff().lives);
  function waveConfig(n) {
    const type = BOSS_TYPES[n % BOSS_TYPES.length];
    return { type, name: type.name + (n >= BOSS_TYPES.length ? ` MK ${['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(8, Math.floor(n / BOSS_TYPES.length) - 1)]}` : ''), hp: FINAL_BOSS_HP + n * 4, rows: Math.min(6, FINALE_ROWS + Math.floor(n / 2)),
      formVx: .09 + n * .035, rowSwing: n >= 2 ? .55 + n * .15 : 0, bossV: .38 + n * .07,
      invaderEvery: Math.max(.32, .75 - n * .08), bossEvery: Math.max(1.05, 1.8 - n * .13) };
  }
  function startWave(n) {
    const f = finale, cfg = waveConfig(n), invaders = [];
    for (let r = 0; r < cfg.rows; r++) for (let c = 0; c < FINALE_COLS; c++) invaders.push({ r, c, alive: true, seed: r * 31 + c * 7 + n * 101 });
    Object.assign(f, { phase: 'fight', wave: n, cfg, invaders, formX: 0, formVx: cfg.formVx, rowPhase: 0, rowSwing: cfg.rowSwing,
      boss: { off: 0, v: cfg.bossV, hp: cfg.hp, maxHp: cfg.hp, flash: 0, arrive: time }, bolts: [], waveStarted: time,
      nextInvaderShot: time + 2.6, nextBossShot: time + 3.6 });
    if (n > 0) {
      showCallout(f.endless ? `WAVE ${n + 1}: ${cfg.name}!` : `BOSS ${n + 1}/${f.waves}: ${cfg.name}!`, cfg.type.color);
      shield = Math.min(100, shield + 35);
      robotSay('Warning. Next boss approaching', 'next-boss');
      playToneSweep(300, 900, .5, 'square', .05); playToneSweep(40, 30, 1.6, 'sawtooth', .12);
    } else showCallout(f.endless ? 'ENDLESS BOSS RUSH — WAVE 1!' : f.waves > 1 ? `FINAL BOSS 1/${f.waves}!` : 'FINAL BOSS!', cfg.type.color);
  }
  function playDeathScream(kind) {
    robotSay('', `scream-${{ spider: 'cyclops', shark: 'overlord', swarm: 'maggot', architect: 'robot' }[kind] || kind}`);
    if (kind === 'swarm') { for (let i = 0; i < 4; i++) playToneSweep(1800 + i * 300, 200, 1 + i * .2, 'sawtooth', .03); playNoiseBurst(1, .16, 4000, 400); return; }
    if (kind === 'architect') { playToneSweep(600, 40, 2.4, 'square', .07); playToneSweep(1200, 80, 2, 'triangle', .05); playNoiseBurst(1.4, .2, 2000, 100); return; }
    if (kind === 'spider') { playToneSweep(3200, 600, 1.4, 'triangle', .05); playNoiseBurst(1.2, .2, 9000, 3000); playToneSweep(4400, 2000, .6, 'sine', .04); return; }
    if (kind === 'shark') { playToneSweep(160, 30, 2.2, 'sawtooth', .12); playToneSweep(90, 20, 2.4, 'square', .07); playNoiseBurst(1.4, .2, 1200, 80); return; }
    if (kind === 'overlord') { playToneSweep(220, 40, 2.4, 'sawtooth', .09); playNoiseBurst(1.6, .14, 900, 60); }
    else if (kind === 'cyclops') { playToneSweep(1400, 300, 1.8, 'triangle', .07); playToneSweep(1700, 420, 1.6, 'sawtooth', .03); }
    else if (kind === 'maggot') { playToneSweep(2200, 900, 1.2, 'square', .03); playNoiseBurst(1.1, .18, 500, 120); playToneSweep(120, 30, 1.2, 'sine', .14); }
    else { playToneSweep(880, 40, 2.6, 'square', .06); playToneSweep(660, 25, 2.8, 'sawtooth', .05); playNoiseBurst(.6, .1, 9000, 2000); }
  }
  function bossAttack(L, shipPx) {
    const f = finale, mx = L.bossX, my = L.bossY + L.bs * .22, dx = shipPx - mx, dy = L.shipY - my, aim = Math.atan2(dy, dx), attack = f.cfg.type.attack;
    if (attack === 'web') {
      // A sticky web falls on the player's spot; caught ships are slowed for a while.
      f.bolts.push({ kind: 'web', x: shipPx + (Math.random() - .5) * L.ship, y: my, vx: 0, vy: H * .34, dmg: 6, r: L.ship * .9 });
      for (const s of [-1, 1]) f.bolts.push({ kind: 'shard', x: mx + s * L.bs * .3, y: my, vx: s * H * .12 + dx * .18, vy: H * .45, dmg: 7, color: '#bff8ff' });
      playToneSweep(2600, 1200, .3, 'triangle', .04); return;
    }
    if (attack === 'portal') {
      // The shark dives into a wormhole and bursts out under the player: a telegraphed bite from below.
      f.bolts.push({ kind: 'bite', x: shipPx, y: L.shipY, vx: 0, vy: 0, dmg: 16, warnUntil: time + 1, until: time + 1.45 });
      f.boss.hidden = time + 1.5;
      playToneSweep(400, 60, 1, 'sine', .08); playNoiseBurst(.9, .1, 300, 2000); return;
    }
    if (attack === 'drones') {
      // The hive launches kamikaze drones that home in on the player (they turn slowly: keep moving).
      for (let i = 0; i < 4; i++) f.bolts.push({ kind: 'drone', x: mx + (i - 1.5) * L.bs * .25, y: my, vx: (i - 1.5) * H * .12, vy: H * .2, dmg: 6, color: '#ffb020' });
      playToneSweep(1600, 2400, .4, 'sawtooth', .03); return;
    }
    if (attack === 'walls') {
      // The architect rebuilds the arena: a laser wall sweeps down the whole width, with one gap to slip through.
      const gap = clamp(.15 + Math.random() * .7, .12, .88) * W;
      f.bolts.push({ kind: 'wall', x: W / 2, y: my, vx: 0, vy: H * .26, dmg: 12, gap, gapW: L.ship * 3.4 });
      playToneSweep(200, 900, .6, 'square', .04); return;
    }
    if (attack === 'eyebeam') {
      // Telegraphed death ray from the monocle eye straight down at the player's position.
      f.bolts.push({ kind: 'eyebeam', x: shipPx, y: L.shipY, vx: 0, vy: 0, dmg: 14, fromX: mx, fromY: L.bossY - L.bs * .03, warnUntil: time + .85, until: time + 1.35 });
      playToneSweep(500, 1400, .8, 'sawtooth', .04);
    } else if (attack === 'acid') {
      for (let i = -2; i <= 2; i++) { const a = aim + i * .22, sp = H * .38; f.bolts.push({ kind: 'acid', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: 8, color: '#e8e04a' }); }
      playNoiseBurst(.4, .09, 800, 150);
    } else if (attack === 'missiles') {
      for (let i = -1; i <= 1; i++) { const a = aim + i * .18, sp = H * .6, sx = mx + i * L.bs * .5; f.bolts.push({ kind: 'missile', x: sx, y: my + L.bs * .2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: 9, color: '#ff3b3b' }); }
      playToneSweep(900, 200, .35, 'sawtooth', .05);
    } else {
      const sp = H * .42, d = Math.hypot(dx, dy) || 1;
      f.bolts.push({ kind: 'slime', x: mx, y: my, vx: dx / d * sp, vy: dy / d * sp, dmg: 12, color: '#9dff5a' });
      playNoiseBurst(.35, .08, 600, 120); playToneSweep(180, 60, .3, 'sine', .07);
    }
  }
  function startFinalFight(shatter) {
    mode = 'final'; shield = 100; keys.clear(); resetGesture(); calibrateTilt();
    ufos = []; ufoRespawns = []; bombs = []; crashingUfos = []; smoke = []; boss = null; bossAttacks = []; enemyShots = []; laserShots = []; callout = null;
    finale = { phase: 'fight', started: time, shatter, shipX: .5, cool: 0, wave: 0, waves: endlessRun ? Infinity : finaleWaveCount(), endless: endlessRun, cleared: 0, lives, invulnUntil: 0, beams: [], bolts: [], gore: [], splats: [], bursts: [], msg: null };
    startWave(0);
    $('results').classList.add('hidden'); $('hud').classList.add('hidden');
    document.body.classList.remove('paused', 'alarm', 'critical', 'boosting', 'hyper', 'boss', 'hinting');
    document.body.classList.add('final');
    try { audio.currentTime = 0; } catch { /* not seekable yet */ }
    playMusic();
  }
  function finaleLayout() {
    const cw = Math.min(W * .062, 56, H * .072), ch = cw * .74, width = FINALE_COLS * cw;
    const travel = Math.max(0, (W - width) / 2 - cw * .4);
    const left = W / 2 - width / 2 + finale.formX * travel, top = H * (H < 520 ? .38 : .4);
    const bs = Math.min(W * .24, H * .21), ship = Math.min(W * .075, H * .075, 70);
    const bossX = left + width / 2 + finale.boss.off * Math.max(0, width / 2 - bs * .45);
    // Later waves: rows slide independently (alternating directions), so holes drift apart.
    const swing = Math.sin(finale.rowPhase || 0) * cw * 1.6, rowLeft = r => left + (finale.rowSwing ? swing * (r % 2 ? -1 : 1) : 0);
    const descend = Math.pow(1 - clamp((time - (finale.boss.arrive || 0)) / 1.4, 0, 1), 2) * H * .55;
    return { cw, ch, width, left, rowLeft, top, bs, bossX, bossY: top - bs * .55 - descend, ship, shipY: H - (H < 520 ? 70 : 112) };
  }
  function finaleMsg(text) { finale.msg = { text, at: time }; }
  // The player's ship goes out with a huge, layered blast and flying hull debris.
  function explodeShip(x, y, size) {
    const m = machines[shipIndex];
    megaBlasts.push({ x, y, started: time, duration: 2, color: '#ffec87', seed: 5, scale: 1.1 });
    megaBlasts.push({ x: x - size, y: y - size * .6, started: time + .15, duration: 1.6, color: m.color, seed: 9, scale: .7 });
    megaBlasts.push({ x: x + size, y: y - size * .3, started: time + .3, duration: 1.6, color: '#ff4eb8', seed: 21, scale: .7 });
    megaBlasts.push({ x, y: y - size * 1.4, started: time + .45, duration: 1.4, color: '#ff8a2e', seed: 33, scale: .5 });
    if (finale && finale.gore) for (let i = 0; i < 70; i++) {
      const a = Math.random() * TAU, sp = 300 + Math.random() * 900;
      finale.gore.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 400, rot: Math.random() * TAU, vr: (Math.random() - .5) * 16, kind: 'gut', r: 3 + Math.random() * 6, color: i % 3 ? m.color : '#c8ced8', life: 2 + Math.random() * 1.5 });
    }
    shake = 3.6; screenFlash = 1;
    playExplosionSound(3); playToneSweep(90, 18, 2.2, 'sawtooth', .2); playNoiseBurst(2.4, .32, 2400, 40);
  }
  function frontInvader(c) { return finale.invaders.filter(v => v.alive && v.c === c).sort((a, b) => b.r - a.r)[0]; }
  const invaderX = (L, v) => L.rowLeft(v.r) + (v.c + .5) * L.cw;
  function finaleFire(L) {
    const f = finale, x = f.shipX * W, startY = L.shipY - L.ship * .8;
    f.cool = .24; playLaserSound();
    // The beam stops at the first (lowest) alien in its path: one shot, one alien.
    const target = f.invaders.filter(v => v.alive && Math.abs(invaderX(L, v) - x) < L.cw * .5).sort((a, b) => b.r - a.r)[0];
    if (target) {
      target.alive = false;
      const ty = L.top + (target.r + .5) * L.ch;
      f.beams.push({ x, y0: startY, y1: ty, at: time });
      f.bursts.push({ x: invaderX(L, target), y: ty, at: time, color: CRITTER_COLORS[target.r % 4], s: L.cw });
      playToneSweep(760, 110, .14, 'square', .05);
      return;
    }
    if (time - f.boss.arrive > 1.2 && !(f.boss.hidden > time) && Math.abs(x - L.bossX) < L.bs * .45) {
      const hitY = L.bossY + L.bs * .15;
      f.beams.push({ x, y0: startY, y1: hitY, at: time }); f.boss.hp--; f.boss.flash = 1; shake = Math.max(shake, .6);
      megaBlasts.push({ x, y: hitY, started: time, duration: .45, color: f.cfg.type.color, seed: Math.floor(Math.random() * 999), scale: .1 });
      for (let i = 0; i < 18; i++) spawnGore(x, hitY, 'blood', 380);
      playImpactSound(.9); playNoiseBurst(.3, .14, 900, 160);
      if (f.boss.hp <= 0) killOverlord(L); else finaleMsg(`${f.cfg.type.kind.toUpperCase()} HIT  /  ${f.boss.hp} TO GO`);
      return;
    }
    f.beams.push({ x, y0: startY, y1: -20, at: time });
  }
  function spawnGore(x, y, kind, power = 900) {
    const a = Math.random() * TAU, speed = (.25 + Math.random() * .75) * power;
    finale.gore.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - power * .35, rot: Math.random() * TAU, vr: (Math.random() - .5) * 12, kind,
      r: kind === 'gut' ? 7 + Math.random() * 9 : kind === 'eye' ? 6 + Math.random() * 6 : 2 + Math.random() * 6,
      color: kind === 'blood' ? finale.cfg.type.blood[Math.random() < .5 ? 0 : 1] : kind === 'gut' ? finale.cfg.type.guts[Math.random() < .5 ? 0 : 1] : '#fff6d8',
      life: 2.4 + Math.random() * 2 });
  }
  function killOverlord(L) {
    stat('bosses');
    addCredits(150 + finale.wave * 50, 'BOSS DOWN');
    const f = finale; f.phase = 'won'; f.wonAt = time; f.bolts = [];
    const x = L.bossX, y = L.bossY;
    for (let i = 0; i < 3; i++) megaBlasts.push({ x: x + (i - 1) * L.bs * .3, y: y + (i % 2) * L.bs * .2, started: time + i * .12, duration: 1.8, color: ['#7dff3a', '#ff4eb8', '#ffb347'][i], seed: 13 + i * 7 });
    for (let i = 0; i < 260; i++) spawnGore(x, y, i % 8 === 0 ? 'gut' : i % 29 === 0 ? 'eye' : 'blood', 1100);
    for (let i = 0; i < 16; i++) f.splats.push({ x: W * (.05 + Math.random() * .9), y: H * (.05 + Math.random() * .8), r: Math.min(W, H) * (.04 + Math.random() * .07), at: time + Math.random() * .4, seed: Math.random() * 1000, color: f.cfg.type.splat });
    for (const v of f.invaders) if (v.alive) { v.alive = false; f.bursts.push({ x: invaderX(L, v), y: L.top + (v.r + .5) * L.ch, at: time + Math.random() * .4, color: CRITTER_COLORS[v.r % 4], s: L.cw }); }
    shake = 3.2; screenFlash = 1;
    playExplosionSound(3); playToneSweep(70, 14, 2.2, 'sawtooth', .22); playNoiseBurst(2.4, .32, 700, 40); playToneSweep(260, 40, .9, 'sine', .16);
    showCallout(f.cfg.type.down, f.cfg.type.color); playDeathScream(f.cfg.type.kind);
    if (f.endless) { f.cleared = f.wave + 1; finaleMsg(`WAVE ${f.wave + 1} CLEARED  /  NEXT ONE INCOMING`); }
    else if (f.wave + 1 < f.waves) finaleMsg(`BOSS ${f.wave + 1}/${f.waves} DOWN  /  NEXT ONE INCOMING`);
  }
  function enterDisco() {
    unlockAchievement('galaxy'); if (finale.waves >= 6) unlockAchievement('galaxy6');
    const f = finale; f.phase = 'disco'; f.discoAt = time; f.gore = []; f.splats = []; f.bolts = []; f.beams = [];
    mode = 'disco'; document.body.classList.remove('final'); document.body.classList.add('disco', 'paused');
    robotSay('Congratulations, earthling', 'congratulations');
    launchConfetti(); playToneSweep(200, 1600, .8, 'sine', .06);
  }
  function showFinaleResults(won) {
    const f = finale; f.resultsShown = true;
    if (won) addCredits(300, 'GALAXY SAVED');
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`;
    $('result-eyebrow').textContent = won ? 'INTERGALACTIC CHAMPION / INVASION REPELLED' : 'GAME OVER / THE INVASION WON';
    $('result-title').textContent = won ? 'GALAXY SAVED.' : 'ABDUCTED.';
    $('result-position').textContent = '01';
    $('result-record').textContent = won ? 'The alien overlord is disco dust now. Dance on, pilot.' : 'The overlord survived. Win another race to face it again.';
    if (f.endless) {
      const best = profile.stats.endlessBest || 0, record = f.cleared > best;
      if (record) { profile.stats.endlessBest = f.cleared; saveProfile(); }
      $('result-eyebrow').textContent = 'ENDLESS BOSS RUSH / GAME OVER'; $('result-title').textContent = `${f.cleared} WAVE${f.cleared === 1 ? '' : 'S'}.`;
      $('result-position').textContent = String(f.cleared).padStart(2, '0');
      $('result-record').textContent = record ? `✦ NEW ENDLESS RECORD! (previous best: ${best})` : `Best so far: ${best} waves. One more try?`;
    }
    $('results').classList.remove('hidden'); document.body.classList.add('paused');
  }
  function updateFinale(dt) {
    const f = finale; if (!f) return;
    if (f.phase === 'alarm') {
      const e = time - f.started;
      shake = Math.max(shake, .35 + Math.pow(clamp(e / (COUNTDOWN_START + COUNTDOWN_LEN), 0, 1), 1.5) * 2.6);
      if (e > 1 && !f.resultsHidden) { f.resultsHidden = true; $('results').classList.add('hidden'); $('hud').classList.add('hidden'); $('countdown').textContent = ''; $('again').classList.remove('alarm'); document.body.classList.add('alarm'); }
      if (e > 1.3 && !f.voiced) { f.voiced = true; robotSay('Warning. Invasion incoming', 'invasion-incoming'); }
      const left = COUNTDOWN_START + COUNTDOWN_LEN - e, count = Math.ceil(left);
      if (e >= COUNTDOWN_START && count > 0 && count !== f.lastCount) { f.lastCount = count; const tone = count <= 3 ? 1480 : 920; playToneSweep(tone, tone, .18, 'square', .07); }
      if (left <= 0) shatterIntoSpace();
      return;
    }
    shake *= Math.pow(.03, dt); screenFlash = Math.max(0, screenFlash - dt * 1.6);
    f.beams = f.beams.filter(b => time - b.at < .15);
    f.bursts = f.bursts.filter(b => time - b.at < .55);
    megaBlasts = megaBlasts.filter(b => time - b.started < b.duration);
    for (const g of f.gore) {
      g.vy += 1100 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.rot += g.vr * dt; g.life -= dt;
      if (g.y > H - 8) { g.y = H - 8; g.vy *= -.22; g.vx *= .55; g.vr *= .5; }
    }
    f.gore = f.gore.filter(g => g.life > 0);
    if (f.phase === 'disco') { if (!f.resultsShown && time - f.discoAt > 3.4) showFinaleResults(true); return; }
    if (f.phase === 'won') { if (time - f.wonAt > 3.4) { if (f.endless || f.wave + 1 < f.waves) startWave(f.wave + 1); else enterDisco(); } return; }
    if (f.phase === 'lost') { if (!f.resultsShown && time - f.lostAt > 2.6) showFinaleResults(false); return; }
    if (f.phase === 'respawn') {
      // Continue exactly where the ship blew up: same wave, same wall, same boss health.
      if (time - f.lostAt > 2.6) {
        f.phase = 'fight'; shield = 100; f.invulnUntil = time + 2.5; f.shipX = .5; f.cool = 0;
        f.nextBossShot = Math.max(f.nextBossShot, time + 2); f.nextInvaderShot = Math.max(f.nextInvaderShot, time + 1.2);
        finaleMsg('BACK IN THE FIGHT!'); playToneSweep(300, 1200, .5, 'sine', .07);
      }
      return;
    }
    // --- fight
    const keySteer = Number(keys.has('ArrowRight') || keys.has('KeyD')) - Number(keys.has('ArrowLeft') || keys.has('KeyA')) || padSteer;
    const steer = keySteer || (gyroActive() ? tiltSteer() : gesture.steer);
    f.shipX = clamp(f.shipX + steer * dt * .85 * (time < (f.webbedUntil || 0) ? .35 : 1), .05, .95);
    f.formX += f.formVx * dt; if (Math.abs(f.formX) > 1) { f.formX = Math.sign(f.formX); f.formVx *= -1; }
    f.rowPhase += f.rowSwing * dt;
    const b = f.boss; b.off += b.v * dt; if (Math.abs(b.off) > 1) { b.off = Math.sign(b.off); b.v *= -1; }
    b.flash = Math.max(0, b.flash - dt * 4); f.cool -= dt;
    const L = finaleLayout(), shipPx = f.shipX * W;
    const fire = keys.has('KeyX') || keys.has('KeyF') || keys.has('Space') || gesture.fire || gesture.fireQueued;
    if (fire && f.cool <= 0) { gesture.fireQueued = false; finaleFire(L); if (f.phase !== 'fight') return; }
    if (time >= f.nextInvaderShot) {
      const fronts = []; for (let c = 0; c < FINALE_COLS; c++) { const v = frontInvader(c); if (v) fronts.push(v); }
      if (fronts.length) {
        const v = fronts[Math.floor(Math.random() * fronts.length)];
        f.bolts.push({ kind: 'zap', x: invaderX(L, v), y: L.top + (v.r + 1) * L.ch, vx: 0, vy: H * (.5 + f.wave * .04), dmg: 7, color: CRITTER_COLORS[v.r % 4] });
        playToneSweep(420, 160, .12, 'square', .03);
      }
      f.nextInvaderShot = time + f.cfg.invaderEvery + Math.random() * .7;
    }
    if (time >= f.nextBossShot && time - f.boss.arrive > 1.4) {
      bossAttack(L, shipPx);
      f.nextBossShot = time + f.cfg.bossEvery + Math.random() * .9;
    }
    for (const bolt of f.bolts) {
      bolt.x += bolt.vx * dt; bolt.y += bolt.vy * dt;
      if (bolt.kind === 'bite') {
        if (time >= bolt.warnUntil && !bolt.fired) { bolt.fired = true; playToneSweep(90, 40, .4, 'sawtooth', .14); playNoiseBurst(.4, .2, 3000, 200); shake = Math.max(shake, 1.2); }
        if (bolt.fired && time < bolt.until && time > f.invulnUntil && Math.abs(bolt.x - shipPx) < L.ship * 1.1) {
          bolt.hit = true; shield = Math.max(0, shield - bolt.dmg * diff().dmg); screenFlash = Math.max(screenFlash, .4); playImpactSound(1.2); finaleMsg(`CHOMP!  SHIELD -${bolt.dmg}`);
        }
        continue;
      }
      if (bolt.kind === 'drone') bolt.vx = clamp(bolt.vx + Math.sign(shipPx - bolt.x) * H * .9 * dt, -H * .35, H * .35);
      if (bolt.kind === 'wall') {
        if (!bolt.passed && bolt.y >= L.shipY - L.ship * .2) {
          bolt.passed = true;
          if (time > f.invulnUntil && Math.abs(shipPx - bolt.gap) > bolt.gapW / 2) {
            shield = Math.max(0, shield - bolt.dmg * diff().dmg); shake = Math.max(shake, 1); screenFlash = Math.max(screenFlash, .3); playImpactSound(1); finaleMsg(`LASER WALL!  SHIELD -${bolt.dmg}`);
          } else finaleMsg('THROUGH THE GAP!');
        }
        continue;
      }
      if (bolt.kind === 'web' && time > f.invulnUntil && Math.abs(bolt.x - shipPx) < bolt.r && Math.abs(bolt.y - L.shipY) < L.ship * .6) {
        bolt.hit = true; f.webbedUntil = time + 2.2; shield = Math.max(0, shield - bolt.dmg * diff().dmg); playNoiseBurst(.3, .1, 2000, 400); finaleMsg('WEBBED!  SLOWED DOWN'); continue;
      }
      if (bolt.kind === 'eyebeam') {
        if (time >= bolt.warnUntil && !bolt.fired) { bolt.fired = true; playToneSweep(1800, 300, .5, 'sawtooth', .07); playNoiseBurst(.5, .12, 6000, 600); }
        if (bolt.fired && time < bolt.until && time > f.invulnUntil && Math.abs(bolt.x - shipPx) < L.ship * .75) {
          bolt.hit = true; shield = Math.max(0, shield - bolt.dmg * diff().dmg); shake = Math.max(shake, 1); screenFlash = Math.max(screenFlash, .35);
          playImpactSound(1); finaleMsg(`DEATH RAY!  SHIELD -${bolt.dmg}`);
        }
        continue;
      }
      if (time > f.invulnUntil && Math.abs(bolt.x - shipPx) < L.ship * .9 && Math.abs(bolt.y - L.shipY) < L.ship * .5) {
        bolt.hit = true; shield = Math.max(0, shield - bolt.dmg * diff().dmg); shake = Math.max(shake, .8); screenFlash = Math.max(screenFlash, .25);
        playImpactSound(.8); finaleMsg(`${{ slime: 'SLIMED!', acid: 'ACID BURN!', missile: 'MISSILE HIT!', shard: 'CRYSTAL SHARD!', drone: 'DRONE STRIKE!' }[bolt.kind] || 'ZAPPED!'}  SHIELD -${bolt.dmg}`);
      }
    }
    f.bolts = f.bolts.filter(bolt => bolt.kind === 'eyebeam' || bolt.kind === 'bite' ? !bolt.hit && time < bolt.until : !bolt.hit && bolt.y < H + 40 && bolt.x > -40 && bolt.x < W + 40);
    if (shield <= 0) {
      f.bolts = []; f.lostAt = time; explodeShip(shipPx, L.shipY, L.ship);
      if (f.lives > 0) { f.phase = 'respawn'; f.lives--; lives = f.lives; showCallout(`SHIP DESTROYED!  ${f.lives + 1} ${f.lives ? 'LIVES' : 'LIFE'} LEFT`, '#ff3b6b'); }
      else { f.phase = 'lost'; showCallout('SHIP DESTROYED!', '#ff3b6b'); }
    }
  }
  // ==== Boss and finale drawing.
  function drawJets(s, jx, jy, color, scale = 1) {
    for (const side of [-1, 1]) {
      const x = side * jx, flame = s * (.45 + Math.random() * .3) * scale;
      const g = ctx.createLinearGradient(0, jy, 0, jy + flame); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, color); g.addColorStop(.7, 'rgba(138,91,255,.5)'); g.addColorStop(1, 'rgba(138,91,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - s * .08 * scale, jy); ctx.lineTo(x + s * .08 * scale, jy); ctx.lineTo(x, jy + flame); ctx.fill();
      ctx.fillStyle = '#3b3550'; ctx.strokeStyle = '#9b8cff'; ctx.lineWidth = Math.max(1, s * .02); ctx.beginPath(); ctx.ellipse(x, jy - s * .06, s * .1 * scale, s * .13 * scale, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  function drawHitFlash(s, flash, rx = .55, ry = .45) {
    if (flash <= 0) return;
    ctx.globalAlpha = flash * .7; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, s * rx, s * ry, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  }
  // A one-eyed commander peering through a brass monocle (with a little top hat, of course).
  function drawCyclops(x, y, s, flash, look) {
    ctx.save(); ctx.translate(x, y);
    drawJets(s, s * .5, s * .3, '#ff9bf2', .9);
    for (let i = 0; i < 7; i++) { // tentacle beard
      const bx = (i - 3) * s * .09, ph = time * 2.6 + i;
      for (let k = 1; k <= 7; k++) { const t = k / 7, px = bx + Math.sin(ph + t * 3) * s * .07 * t, py = s * .3 + t * s * .38; ctx.fillStyle = k % 2 ? '#4a1d6e' : '#5c2688'; ctx.beginPath(); ctx.arc(px, py, s * .05 * (1 - t * .75), 0, TAU); ctx.fill(); }
    }
    const head = ctx.createRadialGradient(-s * .15, -s * .2, s * .05, 0, 0, s * .55); head.addColorStop(0, '#e2b8ff'); head.addColorStop(.5, '#8a45d0'); head.addColorStop(1, '#2a0d4a');
    ctx.fillStyle = head; ctx.shadowColor = '#c38bff'; ctx.shadowBlur = 28; ctx.beginPath(); ctx.ellipse(0, 0, s * .5, s * .44, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(40,0,60,.55)'; ctx.lineWidth = Math.max(1, s * .012);
    for (let w = 0; w < 4; w++) { ctx.beginPath(); ctx.arc(0, -s * .05, s * (.3 + w * .04), Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    ctx.fillStyle = '#111'; ctx.fillRect(-s * .14, -s * .66, s * .28, s * .24); ctx.fillRect(-s * .22, -s * .44, s * .44, s * .05); // top hat
    ctx.fillStyle = '#ff4eb8'; ctx.fillRect(-s * .14, -s * .49, s * .28, s * .04);
    const er = s * .2, px = look * er * .35;
    ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.arc(0, -s * .03, er, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = Math.max(.7, s * .006);
    for (let v = 0; v < 7; v++) { const a = v * .9 + .2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * er, -s * .03 + Math.sin(a) * er); ctx.quadraticCurveTo(Math.cos(a + .2) * er * .7, -s * .03 + Math.sin(a + .2) * er * .7, Math.cos(a) * er * .5, -s * .03 + Math.sin(a) * er * .5); ctx.stroke(); }
    const iris = ctx.createRadialGradient(px, -s * .03, 1, px, -s * .03, er * .55); iris.addColorStop(0, '#ffd34d'); iris.addColorStop(1, '#d0400f');
    ctx.fillStyle = iris; ctx.beginPath(); ctx.arc(px, -s * .03, er * .55, 0, TAU); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(px, -s * .03, er * .12, er * .45, 0, 0, TAU); ctx.fill();
    // the monocle: brass ring, crosshair, glint and chain
    const ring = ctx.createLinearGradient(-er, -er, er, er); ring.addColorStop(0, '#ffe08a'); ring.addColorStop(.5, '#c48a1a'); ring.addColorStop(1, '#7a520c');
    ctx.strokeStyle = ring; ctx.lineWidth = s * .045; ctx.beginPath(); ctx.arc(0, -s * .03, er * 1.18, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,40,40,.55)'; ctx.lineWidth = Math.max(.8, s * .006); line(-er, -s * .03, er, -s * .03, 'rgba(255,40,40,.55)', Math.max(.8, s * .006)); line(0, -s * .03 - er, 0, -s * .03 + er, 'rgba(255,40,40,.55)', Math.max(.8, s * .006));
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = s * .02; ctx.beginPath(); ctx.arc(0, -s * .03, er * .9, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    ctx.fillStyle = '#d9a43a';
    for (let k = 0; k < 9; k++) { const t = k / 8; ctx.beginPath(); ctx.arc(er * 1.05 + t * s * .18, -s * .03 + er * .6 + Math.sin(t * Math.PI) * s * .12 + t * s * .12, s * .014, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#2a0418'; ctx.beginPath(); ctx.ellipse(0, s * .27, s * .17, s * .05, 0, 0, TAU); ctx.fill(); // grin
    ctx.fillStyle = '#fff6d0'; for (let t = 0; t < 7; t++) { const tx = (t - 3) * s * .045; ctx.beginPath(); ctx.moveTo(tx - s * .015, s * .23); ctx.lineTo(tx + s * .015, s * .23); ctx.lineTo(tx, s * .27); ctx.fill(); }
    drawHitFlash(s, flash, .52, .46);
    ctx.restore();
  }
  // A pulsating larva with an exposed brain, a lamprey mouth, dozens of beady eyes, dripping pus and flies.
  function drawMaggot(x, y, s, flash, look) {
    ctx.save(); ctx.translate(x, y);
    for (let i = 4; i >= 0; i--) { // translucent segmented body
      const sy = s * (.36 - i * .02) - i * s * .02, sw = s * (.34 + i * .045) * (1 + Math.sin(time * 4 + i) * .04), sh = s * .14;
      ctx.fillStyle = i % 2 ? '#efd9a0' : '#f6e6b8'; ctx.beginPath(); ctx.ellipse(0, sy + i * s * .09, sw, sh, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,40,.5)'; ctx.lineWidth = Math.max(1, s * .01); ctx.stroke();
      ctx.fillStyle = 'rgba(90,50,30,.35)'; ctx.beginPath(); ctx.ellipse(Math.sin(time * 2 + i) * s * .06, sy + i * s * .09, sw * .4, sh * .45, 0, 0, TAU); ctx.fill();
    }
    const head = ctx.createRadialGradient(-s * .1, -s * .15, s * .04, 0, 0, s * .5); head.addColorStop(0, '#fff3c8'); head.addColorStop(.6, '#e6c47a'); head.addColorStop(1, '#8a6a2a');
    ctx.fillStyle = head; ctx.shadowColor = '#f2e85a'; ctx.shadowBlur = 24; ctx.beginPath(); ctx.ellipse(0, -s * .02, s * .42, s * .34, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff9fb8'; ctx.beginPath(); ctx.ellipse(0, -s * .28, s * .3, s * .17, 0, Math.PI, TAU); ctx.fill(); // exposed brain
    ctx.strokeStyle = '#c4566f'; ctx.lineWidth = Math.max(1, s * .012);
    for (let k = 0; k < 6; k++) { ctx.beginPath(); for (let t = 0; t <= 10; t++) { const bx = -s * .26 + t / 10 * s * .52, by = -s * .3 - k * s * .02 + Math.sin(t * 2.2 + k + time * 3) * s * .015; if (t) ctx.lineTo(bx, by); else ctx.moveTo(bx, by); } ctx.stroke(); }
    const mr = s * .17, mx = look * s * .03, my = s * .06; // lamprey mouth with rotating rings of teeth
    ctx.fillStyle = '#5a0614'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a0008'; ctx.beginPath(); ctx.arc(mx, my, mr * .35, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff2c8';
    for (let ringN = 0; ringN < 3; ringN++) {
      const rr = mr * (.92 - ringN * .22), n = 14 - ringN * 3, rot = time * (ringN % 2 ? -1.5 : 1.2);
      for (let t = 0; t < n; t++) { const a = t / n * TAU + rot; ctx.beginPath(); ctx.moveTo(mx + Math.cos(a - .12) * rr, my + Math.sin(a - .12) * rr); ctx.lineTo(mx + Math.cos(a + .12) * rr, my + Math.sin(a + .12) * rr); ctx.lineTo(mx + Math.cos(a) * rr * .72, my + Math.sin(a) * rr * .72); ctx.fill(); }
    }
    for (let e = 0; e < 14; e++) { // beady eyes
      const a = Math.PI * (1.05 + e / 13 * .9), d = s * (.27 + (e % 3) * .035), ex = Math.cos(a) * d * 1.2, ey = Math.sin(a) * d * .55 - s * .02;
      ctx.fillStyle = '#0b0b0b'; ctx.beginPath(); ctx.arc(ex, ey, s * (.018 + (e % 3) * .006), 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex - s * .005, ey - s * .006, s * .005, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#e6f04a'; // pustules and pus drips
    for (let p = 0; p < 6; p++) { const a = random(p + 300) * TAU, r = s * (.15 + random(p + 310) * .2); ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * .7, s * (.02 + random(p + 320) * .02), 0, TAU); ctx.fill(); }
    for (let d = 0; d < 4; d++) { const dx = (d - 1.5) * s * .14, ph = mod(time * .9 + d * .27, 1), dy = s * (.2 + ph * .55); ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.ellipse(dx, dy, s * .018, s * .03, 0, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (let fl = 0; fl < 6; fl++) { // flies
      const a = time * (3 + fl * .4) + fl * 1.1, fx = Math.cos(a) * s * (.55 + fl * .03), fy = Math.sin(a * 1.3) * s * .35 - s * .1;
      ctx.fillStyle = 'rgba(200,230,255,.6)'; ctx.beginPath(); ctx.ellipse(fx - s * .012, fy - s * .012, s * .014, s * .008, -.5, 0, TAU); ctx.ellipse(fx + s * .012, fy - s * .012, s * .014, s * .008, .5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(fx, fy, s * .012, 0, TAU); ctx.fill();
    }
    drawHitFlash(s, flash, .46, .5);
    ctx.restore();
  }
  // A chrome war machine: plated skull, scanning red visor, grille jaw, cannon arms and big thrusters.
  function drawRobot(x, y, s, flash, look) {
    ctx.save(); ctx.translate(x, y);
    drawJets(s, s * .32, s * .38, '#7dfcff', 1.25);
    for (const side of [-1, 1]) { // cannon arms
      ctx.save(); ctx.translate(side * s * .52, s * .02); ctx.rotate(side * (.25 + Math.sin(time * 1.5) * .08));
      ctx.fillStyle = '#6b7385'; ctx.fillRect(-s * .06, -s * .05, s * .12, s * .36);
      ctx.fillStyle = '#2b2f3a'; ctx.fillRect(-s * .045, s * .3, s * .09, s * .14);
      ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(0, s * .44, s * .03 + Math.abs(Math.sin(time * 6)) * s * .01, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#c8ced8'; ctx.lineWidth = Math.max(1, s * .012); ctx.beginPath(); ctx.arc(0, 0, s * .07, time * 3, time * 3 + 4.5); ctx.stroke();
      ctx.restore();
    }
    const plate = ctx.createLinearGradient(0, -s * .45, 0, s * .35); plate.addColorStop(0, '#e6ebf2'); plate.addColorStop(.5, '#8a93a6'); plate.addColorStop(1, '#3d4352');
    ctx.fillStyle = plate; ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.moveTo(-s * .38, -s * .3); ctx.lineTo(-s * .26, -s * .44); ctx.lineTo(s * .26, -s * .44); ctx.lineTo(s * .38, -s * .3); ctx.lineTo(s * .42, s * .14); ctx.lineTo(s * .24, s * .34); ctx.lineTo(-s * .24, s * .34); ctx.lineTo(-s * .42, s * .14); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(30,34,44,.7)'; ctx.lineWidth = Math.max(1, s * .01);
    line(-s * .4, -s * .1, s * .4, -s * .1, 'rgba(30,34,44,.7)', Math.max(1, s * .01)); line(0, -s * .44, 0, -s * .2, 'rgba(30,34,44,.7)', Math.max(1, s * .01));
    ctx.fillStyle = '#3d4352';
    for (const [rx, ry] of [[-.32, -.26], [.32, -.26], [-.36, .1], [.36, .1], [-.2, .28], [.2, .28]]) { ctx.beginPath(); ctx.arc(rx * s, ry * s, s * .016, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#1a0006'; ctx.fillRect(-s * .32, -s * .2, s * .64, s * .12); // visor
    const scan = Math.sin(time * 2.5) * .5 + .5, vg = ctx.createLinearGradient(-s * .32, 0, s * .32, 0);
    vg.addColorStop(0, '#5a0010'); vg.addColorStop(clamp(scan - .15, 0, 1), '#ff2030'); vg.addColorStop(clamp(scan, 0, 1), '#ffffff'); vg.addColorStop(clamp(scan + .15, 0, 1), '#ff2030'); vg.addColorStop(1, '#5a0010');
    ctx.fillStyle = vg; ctx.shadowColor = '#ff2030'; ctx.shadowBlur = 18; ctx.fillRect(-s * .3, -s * .18, s * .6, s * .08); ctx.shadowBlur = 0;
    for (const side of [-1, 1]) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(side * s * .14 + look * s * .05, -s * .14, s * .025, 0, TAU); ctx.fill(); }
    const open = Math.max(0, Math.sin(time * 3)) * s * .05; // grille jaw
    ctx.fillStyle = '#20232c'; ctx.fillRect(-s * .2, s * .06 + open * .3, s * .4, s * .16 + open);
    ctx.fillStyle = '#c8ced8'; for (let b = 0; b < 7; b++) ctx.fillRect(-s * .18 + b * s * .06, s * .08 + open * .3, s * .025, s * .12 + open);
    line(0, -s * .44, 0, -s * .62, '#c8ced8', Math.max(1, s * .015)); // antenna
    ctx.fillStyle = Math.sin(time * 8) > 0 ? '#ff2030' : '#5a0010'; ctx.beginPath(); ctx.arc(0, -s * .64, s * .03, 0, TAU); ctx.fill();
    drawHitFlash(s, flash, .44, .42);
    ctx.restore();
  }
  // A faceted ice-crystal spider: prism body, eight jointed legs, a cluster of glowing eyes and dripping fangs.
  function drawSpider(x, y, s, flash, look) {
    ctx.save(); ctx.translate(x, y);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { // legs
      const base = -.3 + i * .2, swing = Math.sin(time * 4 + i + (side > 0 ? 1.5 : 0)) * .12;
      const kx = side * s * (.45 + i * .04), ky = s * (base - .25 + swing), fx = side * s * (.72 + i * .02), fy = s * (base + .35 + swing * .5);
      ctx.strokeStyle = '#2b4d6b'; ctx.lineWidth = s * .05; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(side * s * .18, s * base * .6); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
      ctx.strokeStyle = '#9ff4ff'; ctx.lineWidth = s * .018; ctx.stroke();
      ctx.fillStyle = '#e6fbff'; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + side * s * .03, fy + s * .1); ctx.lineTo(fx - side * s * .02, fy + s * .02); ctx.fill();
    }
    const facets = [[-.32, 0], [-.18, -.28], [.18, -.28], [.32, 0], [.18, .3], [-.18, .3]];
    ctx.shadowColor = '#7dfcff'; ctx.shadowBlur = 28;
    for (let k = 0; k < 6; k++) { // abdomen made of crystal facets
      const [ax, ay] = facets[k], [bx, by] = facets[(k + 1) % 6];
      ctx.fillStyle = `hsla(${190 + k * 8},90%,${55 + (k % 3) * 12}%,.9)`; ctx.beginPath(); ctx.moveTo(0, s * .02); ctx.lineTo(ax * s, ay * s); ctx.lineTo(bx * s, by * s); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1, s * .008);
    ctx.beginPath(); facets.forEach(([fx, fy], k) => ctx[k ? 'lineTo' : 'moveTo'](fx * s, fy * s)); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#132a3d'; ctx.beginPath(); ctx.ellipse(0, s * .38, s * .2, s * .14, 0, 0, TAU); ctx.fill(); // head
    for (let e = 0; e < 8; e++) { // eye cluster
      const ex = (e % 4 - 1.5) * s * .07, ey = s * (.33 + Math.floor(e / 4) * .07), er = s * (e % 4 === 1 || e % 4 === 2 ? .035 : .022);
      ctx.fillStyle = '#ff2a5a'; ctx.shadowColor = '#ff2a5a'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(ex + look * s * .01, ey, er, 0, TAU); ctx.fill();
    }
    ctx.shadowBlur = 0;
    for (const side of [-1, 1]) { // fangs with dripping venom
      ctx.fillStyle = '#e6fbff'; ctx.beginPath(); ctx.moveTo(side * s * .06, s * .48); ctx.lineTo(side * s * .1, s * .62); ctx.lineTo(side * s * .02, s * .5); ctx.fill();
      const drip = mod(time * .8 + (side > 0 ? .5 : 0), 1); ctx.fillStyle = '#9dff5a'; ctx.globalAlpha = 1 - drip; ctx.beginPath(); ctx.arc(side * s * .09, s * (.63 + drip * .3), s * .015, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
    drawHitFlash(s, flash, .4, .45);
    ctx.restore();
  }
  // A space shark that swims through wormholes: gills, rows of teeth, a dead eye and jet fins.
  function drawShark(x, y, s, flash, look, attacking = false) {
    ctx.save(); ctx.translate(x, y); if (attacking) ctx.rotate(-Math.PI / 2);
    if (!attacking) { // swirling wormhole behind it
      for (let r = 4; r > 0; r--) { ctx.strokeStyle = `hsla(${(time * 120 + r * 50) % 360},100%,60%,${.12 + r * .05})`; ctx.lineWidth = s * .03; ctx.beginPath(); ctx.ellipse(0, 0, s * (.45 + r * .14), s * (.2 + r * .07), time * (r % 2 ? 1 : -1) * .7, 0, TAU); ctx.stroke(); }
      drawJets(s, s * .38, s * .2, '#ffb347', .8);
    }
    const wag = Math.sin(time * 5) * .12;
    ctx.fillStyle = '#4a5a72'; ctx.beginPath(); ctx.moveTo(s * .45, 0); ctx.lineTo(s * .75, -s * .22 + wag * s); ctx.lineTo(s * .66, 0); ctx.lineTo(s * .75, s * .2 + wag * s); ctx.closePath(); ctx.fill(); // tail
    ctx.beginPath(); ctx.moveTo(-s * .02, -s * .14); ctx.lineTo(s * .12, -s * .42); ctx.lineTo(s * .2, -s * .14); ctx.fill(); // dorsal fin
    const body = ctx.createLinearGradient(0, -s * .2, 0, s * .2); body.addColorStop(0, '#7b8ca8'); body.addColorStop(.55, '#4a5a72'); body.addColorStop(.56, '#e9edf2'); body.addColorStop(1, '#c9d0da');
    ctx.fillStyle = body; ctx.shadowColor = '#ff6a3d'; ctx.shadowBlur = attacking ? 0 : 24;
    ctx.beginPath(); ctx.moveTo(-s * .55, s * .02); ctx.quadraticCurveTo(-s * .4, -s * .22, s * .1, -s * .17); ctx.quadraticCurveTo(s * .45, -s * .12, s * .5, 0); ctx.quadraticCurveTo(s * .4, s * .16, 0, s * .18); ctx.quadraticCurveTo(-s * .45, s * .2, -s * .55, s * .02); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#2b3445'; ctx.lineWidth = Math.max(1, s * .012); for (let gl = 0; gl < 4; gl++) { ctx.beginPath(); ctx.moveTo(-s * (.18 - gl * .05), -s * .08); ctx.quadraticCurveTo(-s * (.21 - gl * .05), 0, -s * (.18 - gl * .05), s * .08); ctx.stroke(); }
    const open = attacking ? .9 : .4 + Math.sin(time * 3) * .3; // jaws
    ctx.fillStyle = '#5a0614'; ctx.beginPath(); ctx.moveTo(-s * .55, s * .02); ctx.lineTo(-s * .3, -s * .02); ctx.lineTo(-s * .3, s * (.05 + open * .12)); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fffbe6'; for (let t = 0; t < 6; t++) { const tx = -s * (.52 - t * .04); ctx.beginPath(); ctx.moveTo(tx, s * .0); ctx.lineTo(tx + s * .02, s * .0); ctx.lineTo(tx + s * .01, s * .045); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx, s * (.05 + open * .1)); ctx.lineTo(tx + s * .02, s * (.05 + open * .1)); ctx.lineTo(tx + s * .01, s * (.01 + open * .1)); ctx.fill(); }
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-s * .36 + look * s * .005, -s * .06, s * .035, 0, TAU); ctx.fill(); // dead eye
    ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(-s * .365, -s * .065, s * .01, 0, TAU); ctx.fill();
    if (!attacking) drawHitFlash(s, flash, .55, .25);
    ctx.restore();
  }
  function drawFinalBoss(L, look) {
    const f = finale, kind = f.cfg.type.kind, y = L.bossY;
    if (kind === 'cyclops') drawCyclops(L.bossX, y, L.bs, f.boss.flash, look);
    else if (kind === 'maggot') drawMaggot(L.bossX, y, L.bs, f.boss.flash, look);
    else if (kind === 'robot') drawRobot(L.bossX, y, L.bs, f.boss.flash, look);
    else if (kind === 'spider') drawSpider(L.bossX, y, L.bs, f.boss.flash, look);
    else if (kind === 'shark') drawShark(L.bossX, y, L.bs, f.boss.flash, look);
    else if (kind === 'swarm') drawSwarm(L.bossX, y, L.bs, f.boss.flash, f.boss.hp / f.boss.maxHp);
    else if (kind === 'architect') drawArchitect(L.bossX, y, L.bs, f.boss.flash, look);
    else drawOverlord(L.bossX, y, L.bs, f.boss.flash, look);
  }
  // ---------- finale drawing
  function drawSpace() {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#05010f'); g.addColorStop(.6, '#13062b'); g.addColorStop(1, '#030008');
    ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const nx = W * (.15 + random(i + 500) * .7), ny = H * (.12 + random(i + 510) * .5), nr = Math.max(W, H) * (.25 + random(i + 520) * .2);
      const neb = ctx.createRadialGradient(nx, ny, 1, nx, ny, nr); neb.addColorStop(0, `hsla(${[280, 140, 320, 190][i]},90%,45%,.26)`); neb.addColorStop(1, 'hsla(0,0%,0%,0)');
      ctx.fillStyle = neb; ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }
    for (let i = 0; i < 150; i++) {
      const speed = .05 + random(i + 600) * .3, x = random(i + 610) * W, y = mod(random(i + 620) * H + time * H * speed, H);
      ctx.globalAlpha = .35 + random(i + 630) * .65; line(x, y, x, y + 2 + speed * 34, i % 5 ? '#cfe8ff' : '#ffb5f9', speed > .22 ? 2 : 1);
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawCritter(x, y, s, color, look, wob) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, s * .07);
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * .18, s * .12); ctx.quadraticCurveTo(i * s * .3 + Math.sin(wob + i) * s * .12, s * .28, i * s * .22 + Math.sin(wob * 1.3 + i * 2) * s * .1, s * .36); ctx.stroke(); }
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * s * .12, -s * .16); ctx.lineTo(side * s * .24, -s * .32 + Math.sin(wob * 2 + side) * s * .03); ctx.stroke(); ctx.beginPath(); ctx.arc(side * s * .24, -s * .32, s * .05, 0, TAU); ctx.fill(); }
    ctx.shadowColor = color; ctx.shadowBlur = 10; ctx.beginPath(); ctx.ellipse(0, 0, s * .36, s * .23, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -s * .02, s * .13, 0, TAU); ctx.fill();
    ctx.fillStyle = '#120018'; ctx.beginPath(); ctx.arc(look * s * .05, -s * .01, s * .06, 0, TAU); ctx.fill();
    ctx.fillRect(-s * .13, s * .12, s * .26, s * .035);
    ctx.restore();
  }
  function drawOverlord(x, y, s, flash, look) {
    ctx.save(); ctx.translate(x, y);
    for (const side of [-1, 1]) { // rocket jets
      const jx = side * s * .6, jy = s * .14, flame = s * (.5 + Math.random() * .3);
      const g = ctx.createLinearGradient(0, jy, 0, jy + flame); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, '#7dfcff'); g.addColorStop(.7, 'rgba(138,91,255,.55)'); g.addColorStop(1, 'rgba(138,91,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(jx - s * .08, jy); ctx.lineTo(jx + s * .08, jy); ctx.lineTo(jx, jy + flame); ctx.fill();
      ctx.fillStyle = '#3b3550'; ctx.strokeStyle = '#9b8cff'; ctx.lineWidth = Math.max(1, s * .02); ctx.beginPath(); ctx.ellipse(jx, jy - s * .07, s * .11, s * .15, 0, 0, TAU); ctx.fill(); ctx.stroke();
    }
    for (let i = 0; i < 8; i++) { // tentacles
      const baseX = (i - 3.5) * s * .12, phase = time * 2.3 + i * .9, len = s * (.7 + (i % 3) * .14);
      for (let k = 1; k <= 12; k++) {
        const t = k / 12, px = baseX + Math.sin(phase + t * 4) * s * .15 * t + (i - 3.5) * s * .05 * t, py = s * .22 + t * len;
        ctx.fillStyle = k % 2 ? '#7a2a63' : '#93367a'; ctx.beginPath(); ctx.arc(px, py, s * .065 * (1 - t * .8), 0, TAU); ctx.fill();
        if (k % 2 === 0 && k < 11) { ctx.fillStyle = '#f7a8d4'; ctx.beginPath(); ctx.arc(px + s * .028 * (1 - t), py, s * .016 * (1 - t * .6), 0, TAU); ctx.fill(); }
      }
    }
    ctx.beginPath(); // lumpy body
    for (let k = 0; k <= 48; k++) { const a = k / 48 * TAU, r = s * .5 * (1 + .07 * Math.sin(5 * a + time * 2) + .05 * Math.sin(9 * a - time * 3)); const px = Math.cos(a) * r, py = Math.sin(a) * r * .8; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.closePath();
    const body = ctx.createRadialGradient(-s * .15, -s * .2, s * .05, 0, 0, s * .6); body.addColorStop(0, '#c9ff7a'); body.addColorStop(.45, '#5fae2a'); body.addColorStop(1, '#1d3a10');
    ctx.fillStyle = body; ctx.shadowColor = '#7dff3a'; ctx.shadowBlur = 30; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#4b1a4a'; ctx.lineWidth = Math.max(1, s * .012);
    for (let v = 0; v < 6; v++) { const a = v / 6 * TAU + .3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * .15, Math.sin(a) * s * .12); ctx.quadraticCurveTo(Math.cos(a + .4) * s * .3, Math.sin(a + .4) * s * .25, Math.cos(a + .1) * s * .45, Math.sin(a + .1) * s * .36); ctx.stroke(); }
    for (let p = 0; p < 8; p++) { const a = random(p + 70) * TAU, r = s * (.2 + random(p + 80) * .24); ctx.fillStyle = '#e9ff9a'; ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * .78, s * (.02 + random(p + 90) * .025), 0, TAU); ctx.fill(); }
    const open = .5 + .5 * Math.sin(time * 3), mh = s * (.06 + open * .07), my = s * .2; // mouth with fangs and drool
    ctx.fillStyle = '#2a0418'; ctx.beginPath(); ctx.ellipse(0, my, s * .26, mh, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff6d0';
    for (let t = 0; t < 9; t++) {
      const tx = (t - 4) * s * .055;
      ctx.beginPath(); ctx.moveTo(tx - s * .02, my - mh * .85); ctx.lineTo(tx + s * .02, my - mh * .85); ctx.lineTo(tx, my - s * .005); ctx.fill();
      ctx.beginPath(); ctx.moveTo(tx - s * .02, my + mh * .85); ctx.lineTo(tx + s * .02, my + mh * .85); ctx.lineTo(tx, my + s * .005); ctx.fill();
    }
    ctx.strokeStyle = '#9dff5a'; ctx.fillStyle = '#9dff5a'; ctx.lineWidth = Math.max(1, s * .014);
    for (let d = 0; d < 3; d++) { const dx = (d - 1) * s * .12, dl = s * (.1 + (Math.sin(time * 1.7 + d * 2) * .5 + .5) * .26), ex = dx + Math.sin(time * 2 + d) * s * .02; ctx.beginPath(); ctx.moveTo(dx, my + mh * .7); ctx.lineTo(ex, my + dl); ctx.stroke(); ctx.beginPath(); ctx.arc(ex, my + dl, s * .018, 0, TAU); ctx.fill(); }
    [[-.24, -.16, .11], [.22, -.18, .13], [0, -.31, .08], [-.05, -.05, .055], [.36, 0, .06], [-.38, .02, .05]].forEach(([ex, ey, er], i) => {
      const blink = Math.sin(time * 1.3 + i * 1.7) > .97 ? .15 : 1, R = er * s;
      ctx.save(); ctx.translate(ex * s, ey * s); ctx.scale(1, blink);
      ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = Math.max(.6, s * .006);
      for (let v = 0; v < 4; v++) { const a = v * 1.7 + i; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a) * R * .5, Math.sin(a) * R * .5); ctx.stroke(); }
      ctx.fillStyle = '#d01818'; ctx.beginPath(); ctx.arc(look * R * .35, 0, R * .5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(look * R * .35, 0, R * .12, R * .42, 0, 0, TAU); ctx.fill();
      ctx.restore();
    });
    if (flash > 0) { ctx.globalAlpha = flash * .7; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, s * .55, s * .45, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  function drawGoreAndSplats() {
    const f = finale;
    for (const g of f.gore) {
      ctx.save(); ctx.globalAlpha = clamp(g.life, 0, 1); ctx.translate(g.x, g.y);
      if (g.kind === 'blood') { ctx.rotate(Math.atan2(g.vy, g.vx)); ctx.fillStyle = g.color; ctx.beginPath(); ctx.ellipse(0, 0, g.r * (1 + Math.min(2.2, Math.hypot(g.vx, g.vy) / 420)), g.r, 0, 0, TAU); ctx.fill(); }
      else if (g.kind === 'gut') {
        ctx.rotate(g.rot); ctx.lineCap = 'round'; ctx.strokeStyle = g.color; ctx.lineWidth = g.r;
        ctx.beginPath(); ctx.moveTo(-g.r * 1.6, 0); ctx.bezierCurveTo(-g.r * .5, -g.r * 1.2, g.r * .5, g.r * 1.2, g.r * 1.6, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,220,235,.45)'; ctx.lineWidth = g.r * .3; ctx.stroke();
      } else {
        ctx.rotate(g.rot); ctx.fillStyle = g.color; ctx.beginPath(); ctx.arc(0, 0, g.r, 0, TAU); ctx.fill();
        ctx.fillStyle = '#d01818'; ctx.beginPath(); ctx.arc(g.r * .25, 0, g.r * .5, 0, TAU); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(g.r * .3, 0, g.r * .2, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    for (const sp of f.splats) { // alien blood on the "glass", dripping down
      const age = time - sp.at; if (age < 0) continue;
      ctx.save(); ctx.globalAlpha = clamp(Math.min(age * 6, (6.5 - age) / 1.5), 0, .82); ctx.fillStyle = sp.color || '#4fd31f';
      const grow = Math.min(1, age * 5); ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r * grow, 0, TAU); ctx.fill();
      for (let i = 0; i < 9; i++) { const a = random(sp.seed + i) * TAU, d = sp.r * (1 + random(sp.seed + i + 20) * .9) * grow; ctx.beginPath(); ctx.arc(sp.x + Math.cos(a) * d, sp.y + Math.sin(a) * d, sp.r * (.12 + random(sp.seed + i + 40) * .2), 0, TAU); ctx.fill(); }
      for (let i = 0; i < 3; i++) { const dx = (random(sp.seed + i + 60) - .5) * sp.r * 1.4, len = sp.r * Math.min(3.2, age * (.4 + random(sp.seed + i + 70) * .6)), w = sp.r * .14; ctx.fillRect(sp.x + dx - w / 2, sp.y, w, len); ctx.beginPath(); ctx.arc(sp.x + dx, sp.y + len, w * .9, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(220,255,190,.35)'; ctx.beginPath(); ctx.arc(sp.x - sp.r * .3, sp.y - sp.r * .3, sp.r * .25 * grow, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  function drawShards() {
    const s = finale.shatter; if (!s) return;
    const t = time - s.at; if (t > 2 || !s.snap) { if (t > 2) finale.shatter = null; return; }
    ctx.save(); ctx.globalAlpha = clamp(2 - t, 0, 1);
    for (const sh of s.shards) {
      ctx.save(); ctx.translate(sh.cx + sh.vx * t, sh.cy + sh.vy * t + 520 * t * t); ctx.rotate(sh.vr * t); ctx.translate(-sh.cx, -sh.cy);
      ctx.beginPath(); ctx.moveTo(sh.tri[0][0], sh.tri[0][1]); ctx.lineTo(sh.tri[1][0], sh.tri[1][1]); ctx.lineTo(sh.tri[2][0], sh.tri[2][1]); ctx.closePath();
      ctx.save(); ctx.clip(); ctx.drawImage(s.snap, 0, 0, W, H); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  function drawFinaleHud(L) {
    const f = finale, small = H < 520, mono = `'Share Tech Mono', monospace`;
    ctx.save(); ctx.textBaseline = 'middle';
    const bw = Math.min(W * .5, 420), bx = W / 2 - bw / 2, by = small ? 60 : 96;
    ctx.font = `${small ? 11 : 12}px ${mono}`; ctx.textAlign = 'center'; ctx.fillStyle = '#b9ff7a';
    ctx.fillStyle = f.cfg.type.color;
    ctx.fillText(`☣ ${f.cfg.name}  ${Math.max(0, f.boss.hp)}/${f.boss.maxHp}${f.endless ? `   ·   WAVE ${f.wave + 1}  ·  BEST ${profile.stats.endlessBest || 0}` : f.waves > 1 ? `   ·   BOSS ${f.wave + 1}/${f.waves}` : ''}`, W / 2, by - 9, W * .94);
    for (let i = 0; i < f.boss.maxHp; i++) { const sw = bw / f.boss.maxHp; ctx.fillStyle = i < f.boss.hp ? f.cfg.type.color : 'rgba(255,255,255,.14)'; ctx.fillRect(bx + i * sw + (sw > 6 ? 1 : 0), by, sw - (sw > 6 ? 2 : 0), 7); }
    const sw = Math.min(W * .32, 220), sx = Math.max(16, W * .03), sy = H - (small ? 58 : 92), alive = f.invaders.filter(v => v.alive).length;
    ctx.textAlign = 'left'; ctx.fillStyle = '#c3b6d3'; ctx.fillText('HULL SHIELD', sx, sy - 9);
    ctx.fillStyle = '#ff6a8a'; ctx.fillText(`LIVES ${'♥'.repeat(f.lives + (f.phase === 'respawn' || f.phase === 'lost' ? 0 : 1)) || '—'}`, sx, sy + 18);
    ctx.textAlign = 'right'; ctx.fillText(Math.max(0, Math.round(shield)) + '%', sx + sw, sy - 9);
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(sx, sy, sw, 6); ctx.fillStyle = shield < 26 ? '#ff426e' : '#4df8ff'; ctx.fillRect(sx, sy, sw * clamp(shield / 100, 0, 1), 6);
    ctx.fillStyle = '#ff8fd0'; ctx.fillText(`ALIEN WALL ${alive}/${f.invaders.length}`, W - Math.max(16, W * .03), sy - 9);
    if (f.phase === 'fight' && time - f.started < 6) {
      ctx.globalAlpha = clamp(6 - (time - f.started), 0, 1); ctx.textAlign = 'center'; ctx.font = `${small ? 11 : 13}px ${mono}`; ctx.fillStyle = '#ddff46';
      ctx.fillText('◀ ▶ MOVE  ·  FIRE: BLAST A HOLE IN THE WALL, THEN HIT THE OVERLORD', W / 2, L.top + FINALE_ROWS * L.ch + (L.shipY - L.top - FINALE_ROWS * L.ch) * .45, W * .92);
      ctx.globalAlpha = 1;
    }
    if (f.msg && time - f.msg.at < 1.1) {
      ctx.globalAlpha = clamp(1.1 - (time - f.msg.at), 0, 1); ctx.textAlign = 'center'; ctx.font = `italic 800 ${small ? 18 : 26}px 'Barlow Condensed', Impact, sans-serif`;
      ctx.fillStyle = '#ddff46'; ctx.shadowColor = '#7dff3a'; ctx.shadowBlur = 16; ctx.fillText(f.msg.text, W / 2, L.shipY - L.ship * 1.9, W * .9);
    }
    ctx.restore();
  }
  function drawAlarm() {
    const f = finale, e = time - f.started, total = COUNTDOWN_START + COUNTDOWN_LEN, k = clamp(e / total, 0, 1);
    ctx.save();
    const pulse = Math.pow(Math.abs(Math.sin(time * Math.PI * 1.7)), 2);
    ctx.fillStyle = `rgba(255,20,45,${.1 + pulse * (.16 + k * .24)})`; ctx.fillRect(-60, -60, W + 120, H + 120);
    ctx.globalCompositeOperation = 'lighter';
    for (const [ox, oy, dir] of [[W * .08, H * .12, 1], [W * .92, H * .12, -1], [W * .5, H * .02, 1]]) {
      const len = Math.max(W, H) * 1.5;
      for (const off of [0, Math.PI]) {
        const a = time * 3.4 * dir + off, g = ctx.createRadialGradient(ox, oy, 0, ox, oy, len);
        g.addColorStop(0, 'rgba(255,70,70,.6)'); g.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, len, a - .2, a + .2); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ff3040'; ctx.beginPath(); ctx.arc(ox, oy, 12, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const left = total - e;
    if (left < 3.2) { // the screen starts to crack
      if (!f.cracks) { f.cracks = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + Math.random() * .3, pts = [[W / 2, H / 2]]; let r = 0; while (r < Math.max(W, H)) { r += 40 + Math.random() * 90; pts.push([W / 2 + Math.cos(a + (Math.random() - .5) * .25) * r, H / 2 + Math.sin(a + (Math.random() - .5) * .25) * r]); } f.cracks.push(pts); } }
      const grow = clamp((3.2 - left) / 3.2, 0, 1);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6; ctx.shadowColor = '#fff'; ctx.shadowBlur = 6;
      for (const pts of f.cracks) { const n = Math.max(2, Math.ceil(pts.length * grow)); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); }
      ctx.shadowBlur = 0;
    }
    const big = `'Barlow Condensed', Impact, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (Math.sin(time * 9) > -.3) {
      ctx.font = `italic 900 ${Math.min(W * .075, 64)}px ${big}`; ctx.lineWidth = 8; ctx.strokeStyle = '#1a0006';
      ctx.strokeText('⚠ INVASION INCOMING ⚠', W / 2, H * .22, W * .94); ctx.fillStyle = '#ff3b55'; ctx.fillText('⚠ INVASION INCOMING ⚠', W / 2, H * .22, W * .94);
    }
    if (e >= COUNTDOWN_START) {
      const n = Math.max(0, Math.ceil(left)), frac = n - left, size = Math.min(W, H) * .34 * (1.45 - .45 * Math.min(1, frac * 4));
      ctx.font = `italic 900 ${size}px ${big}`; ctx.lineWidth = 14; ctx.strokeStyle = '#2a0008'; ctx.strokeText(String(n), W / 2, H * .55);
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ff1e3c'; ctx.shadowBlur = 40; ctx.fillText(String(n), W / 2, H * .55);
    }
    ctx.restore();
  }
  function drawDisco() {
    const f = finale, bpm = 2.05, ph = mod(time * bpm, 1), pulse = Math.pow(1 - ph, 3), beatN = Math.floor(time * bpm);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#13021f'); g.addColorStop(1, '#050010'); ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120);
    const horizon = H * .56;
    for (let r = 0; r < 8; r++) { // perspective dance floor
      const y0 = horizon + (H - horizon) * Math.pow(r / 8, 1.5), y1 = horizon + (H - horizon) * Math.pow((r + 1) / 8, 1.5);
      const xw = y => W * .18 + (y - horizon) / (H - horizon) * W * 1.25;
      for (let c = -6; c < 6; c++) {
        const lit = (r + c + beatN) % 2 === 0, hue = (mod(r * 2 + c + beatN, 6)) * 60;
        ctx.fillStyle = lit ? `hsl(${hue},100%,${42 + pulse * 26}%)` : `hsl(${hue},60%,10%)`;
        ctx.beginPath(); ctx.moveTo(W / 2 + c / 6 * xw(y0), y0); ctx.lineTo(W / 2 + (c + 1) / 6 * xw(y0), y0); ctx.lineTo(W / 2 + (c + 1) / 6 * xw(y1), y1); ctx.lineTo(W / 2 + c / 6 * xw(y1), y1); ctx.closePath(); ctx.fill();
      }
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { // sweeping spotlights
      const ox = i < 3 ? W * .06 : W * .94, ang = Math.PI / 2 + Math.sin(time * (.8 + i * .17) + i * 1.3) * .75, len = H * 1.4, sp = .11, hue = (i * 60 + time * 50) % 360;
      const lg = ctx.createLinearGradient(ox, -10, ox + Math.cos(ang) * len, Math.sin(ang) * len); lg.addColorStop(0, `hsla(${hue},100%,65%,.5)`); lg.addColorStop(1, `hsla(${hue},100%,60%,0)`);
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(ox, -10); ctx.lineTo(ox + Math.cos(ang - sp) * len, Math.sin(ang - sp) * len); ctx.lineTo(ox + Math.cos(ang + sp) * len, Math.sin(ang + sp) * len); ctx.fill();
    }
    const bx = W / 2, by = H * .17, R = Math.min(W, H) * .085;
    for (let i = 0; i < 90; i++) { // light specks thrown by the disco ball
      const a = i * 2.39996 + time * .55, d = Math.max(W, H) * (.15 + random(i + 700) * .8);
      ctx.globalAlpha = .55; ctx.fillStyle = `hsl(${(i * 37 + time * 80) % 360},100%,75%)`; ctx.beginPath(); ctx.arc(bx + Math.cos(a) * d, by + Math.sin(a) * d * .7, 1.5 + random(i + 710) * 2.5, 0, TAU); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    line(bx, -10, bx, by - R, '#c7c2d8', 2); // the disco ball
    ctx.save(); ctx.beginPath(); ctx.arc(bx, by, R, 0, TAU); ctx.clip();
    ctx.fillStyle = '#4a4560'; ctx.fillRect(bx - R, by - R, R * 2, R * 2);
    for (let la = -6; la < 6; la++) for (let lo = 0; lo < 16; lo++) {
      const lat = (la + .5) / 6 * Math.PI / 2, lon = lo / 16 * TAU + time * 1.2, z = Math.cos(lon) * Math.cos(lat); if (z < 0) continue;
      const fx = bx + Math.sin(lon) * Math.cos(lat) * R, fy = by + Math.sin(lat) * R, sz = R / 6 * Math.max(.3, z);
      ctx.fillStyle = `hsl(${(lo * 22 + la * 40 + time * 120) % 360},40%,${45 + z * 45 * (random(lo * 13 + la + Math.floor(time * 6)) > .85 ? 1.2 : .8)}%)`;
      ctx.fillRect(fx - sz / 2, fy - R / 13, sz * .9, R / 7);
    }
    ctx.restore();
    for (let i = 0; i < 4; i++) { const tw = Math.sin(time * 6 + i * 2); if (tw < .6) continue; const sx = bx + Math.cos(i * 1.7) * R * .6, sy = by + Math.sin(i * 2.3) * R * .6; ctx.globalAlpha = tw; line(sx - 9, sy, sx + 9, sy, '#fff', 2); line(sx, sy - 9, sx, sy + 9, '#fff', 2); }
    ctx.globalAlpha = 1;
    const m = machines[shipIndex], hop = Math.abs(Math.sin(time * bpm * Math.PI)) * H * .04, size = Math.min(W * .1, H * .12, 110);
    drawShip(W / 2, H * .74 - hop, size, m.color, m.dark, Math.sin(time * bpm * Math.PI) * .6, true);
    for (let i = 0; i < 6; i++) { // dancing aliens (the friendly ones)
      const side = i < 3 ? -1 : 1, k = i % 3, x = W / 2 + side * (W * (.18 + k * .12)), y = H * (.8 + k * .04) - Math.abs(Math.sin(time * bpm * Math.PI + i)) * H * .05;
      drawCritter(x, y, Math.min(W * .07, 60) * (1 + k * .15), CRITTER_COLORS[i % 4], Math.sin(time * 3 + i), time * 8 + i);
    }
    const tsize = Math.min(W * .095, 92) * (1 + pulse * .07), hue = (time * 160) % 360;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `italic 900 ${tsize}px 'Barlow Condensed', Impact, sans-serif`;
    ctx.lineWidth = 10; ctx.strokeStyle = '#12001c'; ctx.strokeText('CONGRATULATIONS!', W / 2, H * .38, W * .94);
    ctx.fillStyle = `hsl(${hue},100%,65%)`; ctx.shadowColor = `hsl(${(hue + 120) % 360},100%,60%)`; ctx.shadowBlur = 30; ctx.fillText('CONGRATULATIONS!', W / 2, H * .38, W * .94);
    ctx.restore();
  }
  function renderFinale() {
    const f = finale;
    ctx.save();
    if (shakeAmount() > .03) ctx.translate(Math.sin(time * 121) * shakeAmount() * 8, Math.cos(time * 93) * shakeAmount() * 5);
    if (f.phase === 'disco') { drawDisco(); ctx.restore(); return; }
    drawSpace();
    const L = finaleLayout(), shipPx = f.shipX * W;
    if ((f.phase !== 'won' || time - f.wonAt < .15) && !(f.boss.hidden > time)) drawFinalBoss(L, clamp((shipPx - L.bossX) / (W * .25), -1, 1));
    for (const v of f.invaders) if (v.alive) {
      const x = invaderX(L, v), y = L.top + (v.r + .5) * L.ch;
      drawCritter(x, y + Math.sin(time * 3 + v.seed) * L.ch * .05, L.cw * .92, CRITTER_COLORS[v.r % 4], clamp((shipPx - x) / (W * .3), -1, 1), time * 6 + v.seed);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of f.beams) { const a = clamp(1 - (time - b.at) / .15, 0, 1); ctx.globalAlpha = a; line(b.x, b.y0, b.x, b.y1, '#7dfcff', 12); line(b.x, b.y0, b.x, b.y1, '#ffffff', 3); }
    for (const b of f.bursts) {
      const k = clamp((time - b.at) / .55, 0, 1); if (time < b.at) continue; ctx.globalAlpha = 1 - k; ctx.fillStyle = b.color;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = b.s * (.2 + k * 1.1), p = b.s * .12 * (1 - k * .5); ctx.fillRect(b.x + Math.cos(a) * d - p / 2, b.y + Math.sin(a) * d - p / 2, p, p); }
    }
    ctx.restore(); ctx.globalAlpha = 1;
    for (const b of f.bolts) {
      if (b.kind === 'web') {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(time * .6); ctx.strokeStyle = 'rgba(220,250,255,.85)'; ctx.lineWidth = 1.5;
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; line(0, 0, Math.cos(a) * b.r, Math.sin(a) * b.r, 'rgba(220,250,255,.85)', 1.5); }
        for (let ring = 1; ring <= 3; ring++) { ctx.beginPath(); for (let k = 0; k <= 8; k++) { const a = k / 8 * TAU, rr = b.r * ring / 3; ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.stroke(); }
        ctx.restore(); continue;
      }
      if (b.kind === 'shard') { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(time * 8); ctx.fillStyle = '#bff8ff'; ctx.shadowColor = '#7dfcff'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.moveTo(0, -L.ship * .25); ctx.lineTo(L.ship * .1, 0); ctx.lineTo(0, L.ship * .25); ctx.lineTo(-L.ship * .1, 0); ctx.fill(); ctx.restore(); continue; }
      if (b.kind === 'bite') {
        ctx.save();
        if (!b.fired) {
          const k = clamp(1 - (b.warnUntil - time), 0, 1); cbMark(b.x, L.shipY + L.ship * .35, L.ship * .9); ctx.translate(b.x, L.shipY + L.ship * .35);
          for (let r = 4; r > 0; r--) { ctx.fillStyle = `hsla(${(time * 200 + r * 60) % 360},100%,55%,${.3 + k * .25})`; ctx.beginPath(); ctx.ellipse(0, 0, L.ship * (.8 + r * .5) * (.4 + k * .6), L.ship * (.18 + r * .1), time * 3, 0, TAU); ctx.fill(); }
          ctx.font = `bold ${Math.max(12, L.ship * .35)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.fillStyle = Math.sin(time * 20) > 0 ? '#ff6a3d' : '#ffffff'; ctx.fillText('⚠ WORMHOLE — MOVE!', 0, -L.ship * 1.3);
        } else {
          const k = clamp((time - b.warnUntil) / .45, 0, 1), up = Math.sin(k * Math.PI) * L.ship * 3.2; ctx.translate(b.x, L.shipY + L.ship * 1.4 - up);
          drawShark(0, 0, L.ship * 3.4, 0, 0, true);
        }
        ctx.restore(); continue;
      }
      if (b.kind === 'eyebeam') {
        ctx.save();
        if (!b.fired) { cbMark(b.x, L.shipY + L.ship * .3, L.ship * .8); ctx.globalAlpha = Math.sin(time * 30) > 0 ? .7 : .25; line(b.x, b.fromY, b.x, H, '#ff3b55', 2); ctx.fillStyle = 'rgba(255,40,70,.35)'; ctx.beginPath(); ctx.ellipse(b.x, L.shipY + L.ship * .3, L.ship, L.ship * .25, 0, 0, TAU); ctx.fill(); }
        else { ctx.globalCompositeOperation = 'lighter'; line(b.fromX, b.fromY, b.x, H, 'rgba(255,60,90,.55)', L.ship * 1.2); line(b.fromX, b.fromY, b.x, H, '#ff9aa8', L.ship * .45); line(b.fromX, b.fromY, b.x, H, '#ffffff', 4); }
        ctx.restore(); continue;
      }
      if (b.kind === 'drone') { drawDrone(b.x, b.y, L.ship * .45, Math.atan2(b.vy, b.vx)); continue; }
      if (b.kind === 'wall') {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const h = L.ship * .22, a = b.gap - b.gapW / 2, c = b.gap + b.gapW / 2;
        for (const [x0, x1] of [[0, a], [c, W]]) { ctx.fillStyle = 'rgba(77,255,184,.28)'; ctx.fillRect(x0, b.y - h * 2, x1 - x0, h * 4); ctx.fillStyle = '#b8ffe4'; ctx.fillRect(x0, b.y - h / 2, x1 - x0, h); }
        ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#4dffb8'; ctx.font = `bold ${Math.max(12, L.ship * .4)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center';
        ctx.fillText('▼', b.gap, b.y - h * 2.4); cbMark(a, b.y, h * 2); cbMark(c, b.y, h * 2); ctx.restore(); continue;
      }
      if (b.kind === 'missile') {
        const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a);
        ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-L.ship * .5, 0); ctx.lineTo(-L.ship * (.8 + Math.random() * .3), -L.ship * .07); ctx.lineTo(-L.ship * (.8 + Math.random() * .3), L.ship * .07); ctx.fill();
        ctx.fillStyle = '#c8ced8'; ctx.fillRect(-L.ship * .5, -L.ship * .07, L.ship * .5, L.ship * .14); ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.moveTo(0, -L.ship * .07); ctx.lineTo(L.ship * .16, 0); ctx.lineTo(0, L.ship * .07); ctx.fill();
        ctx.restore(); continue;
      }
      if (b.kind === 'zap') { ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 5; i++) { const yy = b.y - i * 6, xx = b.x + (i % 2 ? 4 : -4); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); }
      else { ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(b.x, b.y, L.ship * .22, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = .45; ctx.beginPath(); ctx.arc(b.x - b.vx * .04, b.y - b.vy * .04, L.ship * .14, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    }
    if (f.phase !== 'lost' && f.phase !== 'respawn' && (time > f.invulnUntil || Math.sin(time * 40) > 0)) { const m = machines[shipIndex]; drawShip(shipPx, L.shipY, L.ship, m.color, m.dark, clamp(gesture.steer || 0, -1, 1) * -.5, true); }
    drawGoreAndSplats();
    drawCrashLayer();
    drawShards();
    drawFinaleHud(L);
    if (flashAmount(screenFlash) > .015) { ctx.fillStyle = `rgba(255,255,240,${flashAmount(screenFlash) * .55})`; ctx.fillRect(-60, -60, W + 120, H + 120); }
    ctx.restore();
  }
  // A honeycomb hive guarded by a cloud of drones; every hit knocks one drone out of the sky.
  function drawSwarm(x, y, s, flash, health) {
    ctx.save(); ctx.translate(x, y);
    const drones = 3 + Math.ceil(health * 11);
    for (let i = 0; i < drones; i++) {
      const a = time * (1.2 + (i % 3) * .3) + i / drones * TAU, r = s * (.42 + (i % 4) * .07);
      drawDrone(Math.cos(a) * r, Math.sin(a) * r * .55, s * .09, a + Math.PI / 2);
    }
    ctx.shadowColor = '#ffb020'; ctx.shadowBlur = 26;
    for (let k = 0; k < 7; k++) { // honeycomb core
      const a = k / 6 * TAU, cx = k === 6 ? 0 : Math.cos(a) * s * .15, cy = k === 6 ? 0 : Math.sin(a) * s * .15, r = s * .085;
      ctx.fillStyle = k === 6 ? '#ff7a1a' : k % 2 ? '#ffcf4a' : '#e8a020'; ctx.strokeStyle = '#5a3a08'; ctx.lineWidth = Math.max(1, s * .012);
      ctx.beginPath(); for (let j = 0; j < 6; j++) { const b = j / 6 * TAU + Math.PI / 6; ctx[j ? 'lineTo' : 'moveTo'](cx + Math.cos(b) * r, cy + Math.sin(b) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.shadowBlur = 0; ctx.fillStyle = '#1a0f02'; ctx.beginPath(); ctx.arc(0, 0, s * .03 + Math.sin(time * 6) * s * .008, 0, TAU); ctx.fill();
    drawHitFlash(s, flash, .3, .25); ctx.restore();
  }
  function drawDrone(x, y, s, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * s * .55, -s * .15, s * .45, s * .2 + Math.abs(Math.sin(time * 40)) * s * .1, side * .5, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.ellipse(0, 0, s * .35, s * .6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2a1a04'; for (let i = -1; i <= 1; i++) ctx.fillRect(-s * .35, i * s * .22 - s * .05, s * .7, s * .1);
    ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(0, s * .45, s * .12, 0, TAU); ctx.fill(); ctx.restore();
  }
  // A rotating geometric construct that rebuilds the arena with laser walls.
  function drawArchitect(x, y, s, flash, look) {
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#4dffb8'; ctx.shadowColor = '#4dffb8'; ctx.shadowBlur = 22; ctx.lineWidth = Math.max(1.5, s * .015);
    for (let ring = 0; ring < 3; ring++) { ctx.save(); ctx.rotate(time * (ring % 2 ? -.6 : .8) + ring); ctx.globalAlpha = .7 - ring * .15; ctx.beginPath(); ctx.ellipse(0, 0, s * (.5 + ring * .1), s * (.18 + ring * .05), 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    const spin = time * .9, pts = [0, 1, 2, 3].map(k => [Math.cos(spin + k * Math.PI / 2) * s * .28, Math.sin(spin + k * Math.PI / 2) * s * .1]);
    ctx.fillStyle = '#0c2a22'; ctx.beginPath(); ctx.moveTo(0, -s * .38); for (const [px, py] of pts) ctx.lineTo(px, py); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const [px, py] of pts) { ctx.beginPath(); ctx.moveTo(0, -s * .38); ctx.lineTo(px, py); ctx.lineTo(0, s * .3); ctx.stroke(); }
    ctx.shadowBlur = 0; ctx.fillStyle = '#eafff6'; ctx.beginPath(); ctx.arc(look * s * .04, -s * .04, s * .06, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff3b6b'; ctx.beginPath(); ctx.arc(look * s * .06, -s * .04, s * .025, 0, TAU); ctx.fill();
    for (const side of [-1, 1]) { ctx.strokeStyle = 'rgba(77,255,184,.6)'; ctx.beginPath(); ctx.moveTo(side * s * .28, 0); ctx.lineTo(side * s * .45, s * .35 + Math.sin(time * 3 + side) * s * .05); ctx.stroke(); }
    drawHitFlash(s, flash, .35, .3); ctx.restore();
  }
  // ==== Race rendering and the frame loop.
  function polygon(points, fill, stroke, lineWidth = 1) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }
  function line(x1, y1, x2, y2, color, width = 1) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function background() {
    const t = tracks[trackIndex], horizon = H * .45;
    const sky = ctx.createLinearGradient(0, 0, 0, H * .7); sky.addColorStop(0, t.sky[0]); sky.addColorStop(.57, t.sky[1]); sky.addColorStop(1, t.sky[2]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 95; i++) {
      const x = mod(random(i + 40) * W - playerX * 16, W), y = random(i + 80) * H * .46;
      ctx.fillStyle = i % 4 === 0 ? '#ffb5f9' : '#ccf4ff'; ctx.globalAlpha = .25 + random(i) * .6;
      ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
    const sx = W * .72 - playerX * 35, sy = H * .29, radius = Math.min(W * .105, H * .17);
    const glow = ctx.createRadialGradient(sx, sy, radius * .3, sx, sy, radius * 2.8); glow.addColorStop(0, t.sun + '60'); glow.addColorStop(.4, '#ff4fa028'); glow.addColorStop(1, '#ff4fa000');
    ctx.fillStyle = glow; ctx.fillRect(sx - radius * 3, sy - radius * 3, radius * 6, radius * 6);
    ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, radius * (1 + beat * .025), 0, TAU); ctx.clip();
    const sun = ctx.createLinearGradient(0, sy - radius, 0, sy + radius); sun.addColorStop(0, '#ffeb8f'); sun.addColorStop(.45, t.sun); sun.addColorStop(1, '#ff4098');
    ctx.fillStyle = sun; ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
    for (let i = 0; i < 9; i++) { const y = sy + i * radius * .12; ctx.fillStyle = t.sky[1]; ctx.fillRect(sx - radius, y, radius * 2, 1 + i * .9); }
    ctx.restore();
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-.35); ctx.scale(1, .34); ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.6, radius * 1.6, 0, Math.PI * .05, Math.PI * .98); ctx.strokeStyle = '#ff80e29a'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    if (t.fx) drawSkyFx(t);
    // Layered mountain silhouettes behind the megacity.
    for (let layer = 0; layer < 2; layer++) {
      const pts = [[0, H * .64]];
      for (let i = 0; i <= 24; i++) pts.push([i / 24 * W, horizon - random(i + layer * 60) * H * .12 + layer * 34]);
      pts.push([W, H * .64]); polygon(pts, layer ? '#19143e' : '#30205b', layer ? '#7e37a660' : '#a257b860');
    }
    // The megacity skyline scrolls as one strip, so it is drawn once into an offscreen canvas and placed twice per frame.
    const sky2 = skylineLayer(t, horizon), shift = mod(-playerX * 45 + Math.sin(position / LENGTH * TAU) * 75, sky2.span) - 35;
    for (const x of [shift - sky2.span, shift]) ctx.drawImage(sky2.canvas, x, sky2.top, sky2.span, sky2.height);
    if (hyperTime > 0 && mode !== 'menu') drawHyperSpace();
    const ground = ctx.createLinearGradient(0, H * .5, 0, H); ground.addColorStop(0, t.fog); ground.addColorStop(.12, '#311248'); ground.addColorStop(1, '#0e0925');
    ctx.fillStyle = ground; ctx.fillRect(0, H * .55, W, H * .45);
    const gridHorizon = H * .51;
    for (let i = -14; i <= 14; i++) line(W / 2 + i * 22 - playerX * 15, gridHorizon, W / 2 + i * W / 7 - playerX * 130, H, t.edge + (beatPulse() > .5 ? '55' : '28'));
    for (let i = 0; i < 22; i++) { const q = mod(i / 22 + position / 50000, 1); const y = gridHorizon + q ** 3 * (H - gridHorizon); line(0, y, W, y, t.edge + '35'); }
  }
  let skylineCache = null;
  function skylineLayer(t, horizon) {
    const key = `${trackIndex}|${W}|${H}|${dpr}`;
    if (skylineCache && skylineCache.key === key) return skylineCache;
    const span = W + 70, top = Math.floor(horizon + H * .09 - (25 + H * .26) - 22), bottom = Math.ceil(horizon + H * .19), height = bottom - top;
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(span * dpr)); c.height = Math.max(1, Math.round(height * dpr));
    const g = c.getContext('2d');
    if (g) {
      g.scale(dpr, dpr); g.translate(0, -top);
      const stroke = (x1, y1, x2, y2, color) => { g.strokeStyle = color; g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
      for (let i = 0; i < 65; i++) {
        const x = i / 65 * span, width = 10 + random(i + 12) * 37, height2 = 25 + random(i + 5) ** 2 * H * .26, y = horizon + H * .09 - height2;
        g.fillStyle = i % 2 ? '#11102e' : '#181336'; g.fillRect(x, y, width, height2 + H * .1);
        const color = i % 3 === 0 ? t.edge : t.second;
        stroke(x, y, x + width, y, color + '60');
        if (i % 4 === 0) { stroke(x + width / 2, y, x + width / 2, y - 18, color + '90'); g.fillStyle = color; g.fillRect(x + width / 2 - 1, y - 20, 2, 2); }
        for (let row = 0; row < height2 / 10; row++) for (let col = 0; col < width / 7 - 1; col++) {
          if (random(i * 400 + row * 17 + col) > .48) { g.fillStyle = color + (row % 3 === 0 ? '90' : '38'); g.fillRect(x + 4 + col * 7, y + 6 + row * 10, 2, 3); }
        }
      }
    }
    skylineCache = { key, canvas: c, span, top, height };
    return skylineCache;
  }
  function project(p, worldX, worldY, z, cameraY) {
    p.scale = DEPTH / Math.max(1, z); p.x = W * .5 + p.scale * worldX * W * .5;
    p.y = H * .45 - p.scale * (worldY - cameraY) * H * .5;
    p.w = p.scale * ROAD * W * .5 * tracks[trackIndex].width;
  }
  function roadStrip(a, b, left, right, color) {
    polygon([[a.x + a.w * left, a.y], [a.x + a.w * right, a.y], [b.x + b.w * right, b.y], [b.x + b.w * left, b.y]], color);
  }
  function hazardLane(hazard) {
    if (hazard.type === 'cat') return Math.sin(time * 1.55 + hazard.phase) * .64;
    return hazard.lane + (hazard.type === 'drone' ? Math.sin(time * 1.7 + hazard.phase) * .17 : hazard.type === 'jelly' ? Math.sin(time * .9 + hazard.phase) * .24 : 0);
  }
  function drawCat(s) {
    const a = s.p1, b = s.p2, width = lerp(a.w, b.w, .5), hazard = s.hazard;
    const size = width * .085, x = lerp(a.x, b.x, .5) + width * hazardLane(hazard), y = lerp(a.y, b.y, .5);
    if (size < 2) return;
    const color = hazard.color || '#ff9bf2', stride = Math.sin(time * 16 + hazard.phase) * .13;
    ctx.save(); ctx.translate(x, y); ctx.scale(Math.cos(time * 1.55 + hazard.phase) < 0 ? -1 : 1, 1);
    ctx.shadowColor = color; ctx.shadowBlur = Math.min(20, size * .55);
    ctx.beginPath(); ctx.moveTo(-size * .28, -size * .3); ctx.quadraticCurveTo(-size * .95, -size * .9 + stride * size, -size * .73, -size * 1.2); ctx.strokeStyle = '#d9d5f2'; ctx.lineWidth = size * .095; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-size * .12, -size * .38, size * .43, size * .24, -.08, 0, TAU); ctx.fillStyle = '#201d38'; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, size * .04); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(size * .26, -size * .54, size * .27, size * .24, 0, 0, TAU); ctx.fillStyle = '#27213e'; ctx.fill();
    polygon([[size * .07, -size * .65], [size * .09, -size * 1.02], [size * .3, -size * .77]], '#292441', color, Math.max(1, size * .035));
    polygon([[size * .35, -size * .74], [size * .56, -size * 1.03], [size * .54, -size * .56]], '#292441', color, Math.max(1, size * .035));
    for (let leg = 0; leg < 4; leg++) {
      const lx = (leg < 2 ? -1 : 1) * size * (.3 + (leg % 2) * .22), phase = stride * (leg % 2 ? -1 : 1);
      line(lx, -size * .26, lx + phase * size, size * .015, '#e3d8f7', size * .07);
    }
    ctx.fillStyle = '#fffcac'; ctx.shadowColor = color; ctx.shadowBlur = size * .25;
    ctx.beginPath(); ctx.arc(size * .34, -size * .56, size * .045, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(size * .49, -size * .56, size * .045, 0, TAU); ctx.fill();
    line(size * .1, -size * .2, size * .35, -size * .2, color, size * .075);
    ctx.restore();
  }
  function drawHazard(s, t) {
    const hazard = s.hazard, a = s.p1, b = s.p2, width = lerp(a.w, b.w, .5), y = lerp(a.y, b.y, .5);
    if (hazard.type === 'cat') { drawCat(s); return; }
    if (hazard.type === 'debris') { drawDebris(s); return; }
    const x = lerp(a.x, b.x, .5) + width * hazardLane(hazard), size = width * (hazard.type === 'gate' ? .17 : .135);
    if (size < 2) return;
    const color = hazard.type === 'gate' ? '#ff456d' : hazard.type === 'drone' ? '#eaff55' : hazard.type === 'jelly' ? '#ff7ae6' : '#ff783e';
    ctx.save(); ctx.translate(x, y); ctx.shadowColor = color; ctx.shadowBlur = Math.min(28, size * .45);
    if (hazard.type === 'gate') {
      line(-size, 0, size, 0, '#60184b', size * .24);
      line(-size * .92, -size * .02, size * .92, -size * .02, color, size * .1);
      for (const side of [-1, 1]) {
        line(side * size * .86, 0, side * size * .86, -size * 1.45, '#ffad4a', size * .12);
        ctx.fillStyle = '#fff4a3'; ctx.fillRect(side * size * .86 - size * .08, -size * 1.5, size * .16, size * .12);
      }
      line(-size * .8, -size * .72, size * .8, -size * .72, '#ffd7ea', size * .055);
    } else if (hazard.type === 'jelly') {
      // A glowing jellyfish bobbing above the road, trailing stinging tentacles.
      const bob = Math.sin(time * 2 + hazard.phase) * size * .25; ctx.translate(0, -size * .9 + bob);
      for (let i = 0; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo((i - 2.5) * size * .22, 0);
        for (let k = 1; k <= 6; k++) ctx.lineTo((i - 2.5) * size * .22 + Math.sin(time * 4 + i + k * .8) * size * .12, k * size * .2);
        ctx.strokeStyle = 'rgba(255,170,240,.8)'; ctx.lineWidth = Math.max(1, size * .05); ctx.stroke();
      }
      const g = ctx.createRadialGradient(0, -size * .2, size * .1, 0, 0, size * 1.1); g.addColorStop(0, '#ffe6fb'); g.addColorStop(.5, 'rgba(255,122,230,.85)'); g.addColorStop(1, 'rgba(160,60,255,.4)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, size * (1 + Math.sin(time * 3 + hazard.phase) * .08), size * .7, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
    } else if (hazard.type === 'drone') {
      const spin = time * 2.5 + hazard.phase;
      ctx.rotate(spin * .15);
      polygon([[-size * 1.3, 0], [-size * .52, -size * .32], [0, -size * .75], [size * .52, -size * .32], [size * 1.3, 0], [size * .52, size * .32], [0, size * .75], [-size * .52, size * .32]], '#432d45', color, Math.max(1, size * .06));
      ctx.fillStyle = '#fcffff'; ctx.beginPath(); ctx.arc(0, 0, size * .17, 0, TAU); ctx.fill();
      for (const side of [-1, 1]) {
        ctx.save(); ctx.rotate(spin * side); ctx.beginPath(); ctx.ellipse(side * size * .82, 0, size * .2, size * .055, 0, 0, TAU); ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, size * .045); ctx.stroke(); ctx.restore();
      }
    } else {
      ctx.rotate(time * .55 + hazard.phase);
      const points = [];
      for (let i = 0; i < 12; i++) { const angle = i / 12 * TAU; const radius = size * (i % 2 ? .68 : 1); points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]); }
      polygon(points, '#732e36', color, Math.max(1, size * .065));
      ctx.fillStyle = '#fff1a5'; ctx.beginPath(); ctx.arc(0, 0, size * .19, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, size * 1.24, 0, TAU); ctx.strokeStyle = color + '90'; ctx.lineWidth = Math.max(1, size * .025); ctx.stroke();
    }
    ctx.restore();
  }
  function drawShortcutLead(s) {
    const a = s.p1, b = s.p2, lane = s.shortcutLead;
    if (s.index % 4 === 0) { const cx = b.x + b.w * lane, w = b.w * .1; polygon([[cx - w, a.y], [cx, b.y], [cx + w, a.y], [cx, lerp(a.y, b.y, .45)]], '#ff9b2ecc'); }
    else if (s.index % 4 === 2) roadStrip(a, b, lane - .12, lane + .12, '#ff9b2e22');
  }
  function drawShortcut(s) {
    const a = s.p1, b = s.p2, lane = s.shortcut.lane, w = lerp(a.w, b.w, .5), x = lerp(a.x, b.x, .5) + w * lane, y = lerp(a.y, b.y, .5);
    const size = w * .2; if (size < 2) return;
    ctx.save(); ctx.translate(x, y);
    // Tunnel mouth: dark hole in a striped frame with a sign above.
    ctx.fillStyle = '#05030c'; ctx.beginPath(); ctx.ellipse(0, -size * .55, size * .62, size * .62, 0, Math.PI, 0); ctx.lineTo(size * .62, 0); ctx.lineTo(-size * .62, 0); ctx.fill();
    ctx.lineWidth = Math.max(2, size * .14); ctx.strokeStyle = Math.sin(time * 8) > 0 ? '#ff9b2e' : '#ffe600'; ctx.setLineDash([size * .2, size * .14]);
    ctx.beginPath(); ctx.ellipse(0, -size * .55, size * .7, size * .7, 0, Math.PI, 0); ctx.lineTo(size * .7, 0); ctx.moveTo(-size * .7, 0); ctx.lineTo(-size * .7, -size * .55); ctx.stroke(); ctx.setLineDash([]);
    if (size > 14) { ctx.fillStyle = '#ff9b2e'; ctx.font = `bold ${Math.max(9, size * .22)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.fillText('⤳ SHORTCUT', 0, -size * 1.42); }
    ctx.restore();
  }
  function drawTrampoline(s, t) {
    const a = s.p1, b = s.p2, lane = s.trampoline.lane, width = lerp(a.w, b.w, .5), x = lerp(a.x, b.x, .5) + width * lane, y = lerp(a.y, b.y, .5);
    const size = width * .24;
    if (size < 2) return;
    roadStrip(a, b, lane - .27, lane + .27, '#183447');
    roadStrip(a, b, lane - .235, lane + .235, t.second + 'a0');
    ctx.save(); ctx.translate(x, y); ctx.shadowColor = t.second; ctx.shadowBlur = Math.min(24, size * .5);
    polygon([[-size, 0], [size, 0], [size * .72, -size * .25], [size * .42, -size * .7], [-size * .42, -size * .7], [-size * .72, -size * .25]], '#28264c', t.second, Math.max(1, size * .06));
    line(-size * .55, -size * .18, size * .55, -size * .18, t.edge, Math.max(1, size * .055));
    for (let i = -1; i <= 1; i++) {
      const ax = i * size * .35;
      line(ax, -size * .32, ax, -size * (.48 + .08 * Math.sin(time * 9 + i)), '#fff3a2', Math.max(1, size * .06));
      line(ax - size * .1, -size * .42, ax, -size * .53, '#fff3a2', Math.max(1, size * .05));
      line(ax + size * .1, -size * .42, ax, -size * .53, '#fff3a2', Math.max(1, size * .05));
    }
    ctx.restore();
  }
  function drawExplosion(x, y, width, explosion) {
    const progress = clamp((time - explosion.started) / explosion.duration, 0, 1);
    const radius = Math.max(2, width * (.07 + progress * .14) * explosion.size);
    ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - progress;
    if (explosion.cartoon) {
      const colors = ['#fff6ae', '#ff80e8', '#58f8ff', '#e2ff59', '#a88aff'];
      ctx.beginPath(); ctx.arc(0, 0, radius * (1 + progress * 2.4), 0, TAU); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, width * .015 * (1 - progress)); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, radius * (.6 + progress * 2.8), 0, TAU); ctx.strokeStyle = '#ff82ec'; ctx.lineWidth = Math.max(1, width * .03 * (1 - progress)); ctx.stroke();
      for (let i = 0; i < 22; i++) {
        const angle = i / 22 * TAU + explosion.seed, reach = radius * (.5 + progress * 2.3 + random(explosion.seed + i) * .7);
        const px = Math.cos(angle) * reach, py = Math.sin(angle) * reach, pixel = Math.max(2, width * (.018 + random(i + explosion.seed * 2) * .025));
        ctx.save(); ctx.translate(px, py); ctx.rotate(angle + progress * 3); ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(-pixel / 2, -pixel / 2, pixel, pixel); ctx.restore();
      }
      ctx.restore(); return;
    }
    ctx.beginPath(); ctx.arc(0, 0, radius * (1.1 + progress * 1.5), 0, TAU); ctx.strokeStyle = '#fff7d0'; ctx.lineWidth = Math.max(1, width * .012 * (1 - progress)); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, radius * (.55 + progress * 2.2), 0, TAU); ctx.strokeStyle = explosion.color; ctx.lineWidth = Math.max(1, width * .025 * (1 - progress)); ctx.stroke();
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, radius);
    core.addColorStop(0, '#ffffff'); core.addColorStop(.22, '#fff18b'); core.addColorStop(.57, explosion.color); core.addColorStop(1, explosion.color + '00');
    ctx.fillStyle = core; ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    for (let i = 0; i < 13; i++) {
      const angle = i / 13 * TAU + explosion.seed, reach = radius * (.6 + random(explosion.seed + i) * 1.7);
      line(Math.cos(angle) * radius * .24, Math.sin(angle) * radius * .24, Math.cos(angle) * reach, Math.sin(angle) * reach,
        i % 3 === 0 ? '#fff3a1' : explosion.color, Math.max(1, width * .009 * (1 - progress)));
    }
    ctx.restore();
  }
  function drawRoad() {
    const t = tracks[trackIndex], base = Math.floor(position / SEG), percent = position % SEG / SEG;
    const playerSeg = mod(base + 5, COUNT), elevation = lerp(segments[playerSeg].y, segments[mod(playerSeg + 1, COUNT)].y, percent);
    const pd = mod(position + 1050, LENGTH), pf = segments[Math.floor(pd / SEG)].fork;
    const forkCam = forkSide && pf ? forkSide * forkSep(pf.k + pd % SEG / SEG, pf.len) * t.width : 0;
    const cameraY = elevation + 1030 + skyAlt + zeroAlt + (photo ? photo.h * 900 : 0), camX = playerX * (1 - tubeBlend) + forkCam + (photo ? photo.x : 0) + finishPan;
    let x = 0, dx = -segments[base].curve * curveWarp * percent, clipY = H + 500, ring = null;
    const visible = [];
    // With the looping ahead, its ring segments are not road on the ground: the circuit after it starts at the ring's foot,
    // beside the entry (the ring is drawn on its own). pull: how far the later segments move forward.
    const footAhead = loopArcIndex >= 0 && mod(loopArcIndex - base, COUNT) < 185 && !(segments[base].loop && segments[base].loop.k >= 0);
    let pull = 0;
    for (let n = 0; n < 185 + (footAhead ? LOOP_ARC : 0); n++) {
      const index = mod(base + n, COUNT), s = segments[index], next = segments[mod(index + 1, COUNT)];
      if (footAhead && s.loop && s.loop.k >= 0 && s.loop.k < LOOP_ARC) {
        if (s.loop.k === 0) ring = { x: x - camX * ROAD, y: s.y - cameraY, z: (n - percent) * SEG - pull, depth: n - pull / SEG };
        s.clip = clipY; s.depth = -1; pull += SEG; if (s.loop.k === LOOP_ARC - 1) x += LOOP_SHIFT * ROAD * t.width; continue; }
      const z = (n - percent) * SEG - pull;
      project(s.p1, x - camX * ROAD, s.y, z, cameraY);
      project(s.p2, x + dx - camX * ROAD, next.y, z + SEG, cameraY);
      if (s.fork) {
        // The two branches of the fork: copies of the road pushed apart to either side.
        const f = s.fork, sa = forkSep(f.k, f.len) * ROAD * t.width, sb = forkSep(f.k + 1, f.len) * ROAD * t.width;
        f.on = sa > 0 || sb > 0;
        if (f.on) for (const side of [-1, 1]) { const q = f.q[side > 0 ? 1 : 0]; project(q.p1, x - camX * ROAD + side * sa, s.y, z, cameraY); project(q.p2, x + dx - camX * ROAD + side * sb, next.y, z + SEG, cameraY); }
      }
      x += dx; dx += s.curve * curveWarp;
      s.clip = clipY; s.depth = n - pull / SEG;
      if (z <= DEPTH || s.p2.y >= s.p1.y || s.p2.y >= clipY) continue;
      visible.push(s); clipY = s.p2.y;
    }
    const drawRing = () => {
      // The looping seen from the road ahead of it: a giant ring of road (hidden below crests like everything else).
      const f = ring; ring = null;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, segments[loopArcIndex].clip); ctx.clip();
      if (f.depth > 120) ctx.globalAlpha = Math.max(0, 1 - (f.depth - 120) / 65);
      drawLoopRing((l, h, fw) => [f.x + l, f.y + h, f.z + fw], t);
      ctx.restore();
    };
    // One segment (or one branch copy of it): part 1 is the road with its items and the rivals, part 2 the shots, bombs,
    // UFOs and explosions (drawn once, on the player's branch).
    const drawSeg = (s, a, b, side, part) => {
      const skyGap = side > 0 && s.fork.k >= 3 && s.fork.k < s.fork.len - 30;
      ctx.save();
      const fall = part & 1 && mode !== 'menu' ? collapseFall(s) : -1;
      if (fall >= 0) { drawFallingSegment(s, a, b, t, fall); ctx.restore(); return; }
      if (part & 1) {
        if (s.tube) drawTubeSegment(s, a, b, t);
        else if (floatingAt(s)) drawZeroGSegment(s, a, b, t);
        else if (skyGap) { if (s.fork.ring !== undefined) drawSkyRing(s, a, b); }
        else {
        ctx.beginPath(); ctx.rect(0, 0, W, s.clip); ctx.clip();
        const alt = Math.floor(s.index / 3) % 2;
        roadStrip(a, b, -1.12, 1.12, '#070e26');
        const bp = beatPulse(); roadStrip(a, b, -1.055 - bp * .035, 1.055 + bp * .035, alt ? t.edge : t.second);
        roadStrip(a, b, -1, 1, alt ? t.road : '#11102e');
        roadStrip(a, b, -.986, -.974, '#ffffff80'); roadStrip(a, b, .974, .986, '#ffffff80');
        if (s.index % 9 < 4) { roadStrip(a, b, -.338, -.332, '#b6c7ff55'); roadStrip(a, b, .332, .338, '#b6c7ff55'); }
        if (s.index % 6 === 0) line(b.x - b.w, b.y, b.x + b.w, b.y, t.second + '20');
        if (s.pad) {
          roadStrip(a, b, s.padLane - .29, s.padLane + .29, s.index % 3 === 0 || bp > .6 ? '#d1ffff' : '#15bccc');
          if (s.index % 3 === 1) { const cx = b.x + b.w * s.padLane; polygon([[cx - b.w * .18, a.y], [cx, b.y], [cx + b.w * .18, a.y], [cx, lerp(a.y, b.y, .5)]], '#a5ffff'); }
        }
        if (s.rail) drawRail(s, a, b, t);
        if (s.epoch && mode !== 'menu') drawEpochSite(s);
        if (s.shortcutLead !== undefined && mode !== 'menu') drawShortcutLead(s);
        if (s.shortcut && mode !== 'menu' && s.depth > 3) drawShortcut(s);
        if (side > 0 && s.fork.k >= -8 && s.fork.k < 3) drawSkyRamp(s, a, b);
        if (s.trampoline) drawTrampoline(s, t);
        if (s.stargate && mode !== 'menu' && s.depth > 3) drawStarGate(s, t);
        if (s.powerup && mode !== 'menu' && s.depth > 3 && !hitPowerups.has(Math.floor((distance + (s.index * SEG < mod(distance, LENGTH) ? LENGTH : 0)) / LENGTH) * COUNT + s.index)) drawPowerupPickup(s);
        if (s.chip && mode !== 'menu' && s.depth > 3 && !chipHas(trackIndex, s.chip.n)) drawDataChip(s);
        if (s.hazard) drawHazard(s, t);
        for (const bomb of bombs) {
          const worldPosition = mod(bomb.distance, LENGTH);
          if (mode !== 'menu' && Math.floor(worldPosition / SEG) === s.index && s.depth > 4) drawBomb(s, bomb, t);
        }
        if (s.index < 5) {
          for (let c = 0; c < 14; c++) roadStrip(a, b, -1 + c / 7, -1 + (c + 1) / 7, (c + s.index) % 2 ? '#ebf7ff' : '#202047');
        }
        // Raised luminous barrier strips give the floating road its shape.
        const railA = Math.min(40, a.w * .052), railB = Math.min(40, b.w * .052);
        for (const side of [-1, 1]) {
          polygon([[a.x + a.w * side * 1.06, a.y], [b.x + b.w * side * 1.06, b.y], [b.x + b.w * side * 1.06, b.y - railB], [a.x + a.w * side * 1.06, a.y - railA]], alt ? t.edge + 'a0' : t.second + '80');
          line(a.x + a.w * side * 1.06, a.y - railA, b.x + b.w * side * 1.06, b.y - railB, side === -1 ? t.edge : t.second, Math.max(1, a.w * .003));
        }
        if (s.pit && mode !== 'menu') drawPitLane(s, a, b, t);
        if (cpRun && mode !== 'menu' && isCheckpoint(s.index) && s.depth > 2) drawCheckpointGate(s, b);
        if (s.collapse && s.collapse.k >= 0) drawBridge(s, a, b, t);
        if (s.zerog && s.zerog.k < 0 && s.zerog.k >= -3) roadStrip(a, b, -1, 1, s.index % 2 ? '#ffd23f' : '#1a1530');
        if (s.teleport && s.teleport.k === 0 && s.depth > 2) drawPortals(s, a, b);
        if (Math.abs(s.bank || 0) > .45 && s.index % 6 === 0 && s.depth > 4 && s.depth < 120) drawBankChevrons(s, t);
        if (s.tower && s.depth > 9 && s.depth < 145 && !(hyperTime > 0 && hyperFade() > .5)) drawScenery(s, t);
        if (s.prop && s.depth > 2 && s.depth < 150) drawProp(s, t);
        if (s.arch && s.depth > 6) drawArch(s, t);
        }
        if (s.depth > 90 && !s.tube && !skyGap && !floatingAt(s)) { ctx.globalAlpha = (s.depth - 90) / 95 * .6; roadStrip(a, b, -1.09, 1.09, t.fog); ctx.globalAlpha = 1; }
        if (mode !== 'menu') {
          for (const r of drawField()) {
            if (!r.alive && !r.dying) continue;
            const rz = mod(r.distance, LENGTH);
            const rs = side ? r.forkSide || (r.x < 0 ? -1 : 1) : 0;
            if (rs === side && Math.floor(rz / SEG) === s.index && s.depth > 5 && !(s.loop && s.loop.k >= 0 && s.loop.k < LOOP_ARC)) {
              const f = rz % SEG / SEG, rw = lerp(a.w, b.w, f), lx = side ? r.x - rs * Math.min(1, forkSep(s.fork.k + f, s.fork.len)) : r.x;
              let rx = lerp(a.x, b.x, f) + rw * lx, ry = lerp(a.y, b.y, f) - rw * .035 - (side > 0 ? skyAltAt(s.fork.k + f, s.fork.len) * lerp(a.scale, b.scale, f) * H * .5 : 0), roll = 0;
              if (s.tube) { const ring = tubeRingAt(a, b, f), phi = lx * Math.PI / 2; rx = ring.x + Math.sin(phi) * ring.r * .95; ry = ring.y + Math.cos(phi) * ring.r * .95; roll = -phi; }
              r.screen = { x: rx, y: ry, size: rw * .115, at: time };
              if (r.dying) {
                // Spin accelerates and the ship sags as its anti-gravity fails.
                const t = clamp((time - r.dying.started) / WRECK_TIME, 0, 1);
                const flicker = Math.sin(time * 40) > .3 ? '#ffffff' : r.color;
                if (fruitRace) drawFruitRacer(rx, ry + rw * .02 * t, rw * .115, r, r.dying.spin * (t * t * 14 + t * 2));
                else drawShip(rx, ry + rw * .02 * t, rw * .115, t > .7 ? flicker : r.color, '#1d1828', 0, false, false, false, r.dying.spin * (t * t * 14 + t * 2));
                drawSmoke(rx, ry, rw * .115, r);
              } else {
                if (fruitRace) drawFruitRacer(rx, ry, rw * .115, r, roll); else drawShip(rx, ry, rw * .115, r.color, r.dark || '#393156', Math.sin(time + r.seed) * .1, false, r.boosting, false, roll);
                if (r.bubbleUntil > time) { ctx.save(); ctx.strokeStyle = '#4df8ff'; ctx.globalAlpha = .55 + .25 * Math.sin(time * 8); ctx.lineWidth = Math.max(1.5, rw * .006); ctx.beginPath(); ctx.ellipse(rx, ry - rw * .03, rw * .16, rw * .1, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
                if (r.wing && rw * .115 > 22) {
                  const fs = Math.max(11, Math.min(15, rw * .03)); ctx.save(); ctx.font = `${fs}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center';
                  const label = `🤝 NOVA  ${WING_INFO[r.order].icon}`, w = ((ctx.measureText(label) || {}).width || label.length * fs * .6) + 12, ty = ry - rw * .14;
                  ctx.fillStyle = '#09091acc'; ctx.fillRect(rx - w / 2, ty - fs, w, fs + 6); ctx.fillStyle = WING_COLOR; ctx.fillText(label, rx, ty); ctx.restore();
                }
                if (r.nemesis && rw * .115 > 26) {
                  const fs = Math.max(11, Math.min(15, rw * .03)); ctx.save(); ctx.font = `${fs}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center';
                  const label = `${r.feud ? '⚔' : '☠'} ${r.nemesis.name}  ${'▮'.repeat(Math.max(0, r.hull))}`; const w = ((ctx.measureText(label) || {}).width || label.length * fs * .6) + 12, ty = ry - rw * .115 * .95;
                  ctx.fillStyle = '#09091acc'; ctx.fillRect(rx - w / 2, ty - fs, w, fs + 6); ctx.fillStyle = r.nemesis.color; ctx.fillText(label, rx, ty); ctx.restore();
                }
              }
            }
          }
        }
      }
      if (part & 2) {
        if (mode !== 'menu') { drawMechParts(s, a, b, t); drawTrackBossParts(s, a, b, t); if (strikes.length) drawStrikes(s, a, b); }
        for (const ufo of ufos) {
          const worldPosition = mod(ufo.distance, LENGTH);
          if (mode !== 'menu' && Math.floor(worldPosition / SEG) === s.index && s.depth > 6 && s.depth < 150) drawUfo(s, ufo);
        }
        for (const m of missiles) {
          const wp = mod(m.distance, LENGTH);
          if (mode !== 'menu' && Math.floor(wp / SEG) === s.index && s.depth > 4) { const f = wp % SEG / SEG, rw = lerp(a.w, b.w, f); drawMissile(lerp(a.x, b.x, f) + rw * m.lane, lerp(a.y, b.y, f) - rw * .06, rw, m); }
        }
        for (const explosion of explosions) {
          const worldPosition = mod(explosion.distance, LENGTH);
          if (Math.floor(worldPosition / SEG) === s.index && s.depth > 5) {
            const f = worldPosition % SEG / SEG, rw = lerp(a.w, b.w, f);
            drawExplosion(lerp(a.x, b.x, f) + rw * explosion.lane, lerp(a.y, b.y, f) - rw * .035, rw * .36, explosion);
          }
        }
        for (const shot of laserShots) {
          if (shot.screen) continue;
          const worldPosition = mod(shot.distance, LENGTH);
          if (Math.floor(worldPosition / SEG) === s.index && s.depth > 4) {
            const f = worldPosition % SEG / SEG, rw = lerp(a.w, b.w, f);
            shot.x = lerp(a.x, b.x, f) + rw * shot.lane;
            shot.y = lerp(a.y, b.y, f) - rw * (shot.air ? .43 : .035);
          }
        }
        for (const shot of enemyShots) {
          const worldPosition = mod(shot.sourceDistance, LENGTH);
          if (Math.floor(worldPosition / SEG) === s.index && s.depth > 5) {
            const f = worldPosition % SEG / SEG, rw = lerp(a.w, b.w, f);
            shot.x = lerp(a.x, b.x, f) + rw * shot.sourceLane;
            shot.y = lerp(a.y, b.y, f) - rw * .14;
          }
        }
      }
      ctx.restore();
    };
    const drawForkCopies = s => {
      const f = s.fork, p1 = s.p1, p2 = s.p2, tube = s.tube;
      for (const side of forkSide > 0 ? [-1, 1] : [1, -1]) {
        const q = f.q[side > 0 ? 1 : 0]; s.p1 = q.p1; s.p2 = q.p2; if (side > 0) s.tube = null;
        drawSeg(s, q.p1, q.p2, side, 1); s.tube = tube;
      }
      const main = forkSide ? f.q[forkSide > 0 ? 1 : 0] : { p1, p2 };
      s.p1 = main.p1; s.p2 = main.p2; drawSeg(s, main.p1, main.p2, 0, 2); s.p1 = p1; s.p2 = p2;
      if ((f.k === -36 || f.k === -20) && s.depth > 3 && mode !== 'menu') drawForkMarks(s, t);
    };
    for (let i = visible.length - 1; i >= 0; i--) {
      const s = visible[i];
      if (ring && s.depth < ring.depth) drawRing();
      if (s.fork && s.fork.on) drawForkCopies(s); else drawSeg(s, s.p1, s.p2, 0, 3);
    }
    if (ring && ring.z > 0) drawRing();
  }
  // ---- Collapsing bridge: pillars and cracks while it stands; broken pieces tumbling into the depth once it goes.
  function drawBridge(s, a, b, t) {
    if (s.index % 10 === 0 && s.depth > 2) for (const side of [-1, 1]) {
      const x = b.x + side * b.w * .9, pw = Math.max(2, b.w * .07);
      ctx.fillStyle = '#0c0a1c'; ctx.fillRect(x - pw, b.y, pw * 2, b.w * 2.4); ctx.fillStyle = t.second + '55'; ctx.fillRect(x - pw, b.y, pw * .5, b.w * 2.4);
    }
    if (s.index % 3 === 0) {
      const hot = collapse && collapse.active && collapse.lapBase + s.index * SEG - collapse.front < 4000, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, w = (a.w + b.w) / 2, j = random(s.index) - .5;
      line(cx - w * (.6 + j * .3), cy, cx - w * .1, cy + (a.y - b.y) * .3, hot ? '#ff7a2a' : '#00000088', Math.max(1, w * .012));
      line(cx - w * .1, cy + (a.y - b.y) * .3, cx + w * (.4 - j * .4), cy - (a.y - b.y) * .2, hot ? '#ff7a2a' : '#00000088', Math.max(1, w * .012));
    }
  }
  // The break chasing the ship: a jagged abyss eats up the screen from the bottom edge, with chunks tumbling into it.
  function drawCollapseChasm() {
    if (!collapse || !collapse.active || mode === 'menu') return;
    const gap = distance + 1050 - collapse.front, k = clamp(1 - (gap - 200) / 1700, 0, 1);
    if (k <= 0) return;
    const top = H - k * H * .3, n = 18;
    ctx.save();
    const g = ctx.createLinearGradient(0, top - H * .08, 0, H); g.addColorStop(0, '#ff7a2a00'); g.addColorStop(.35, '#ff7a2a55'); g.addColorStop(1, '#05030c');
    ctx.fillStyle = g; ctx.fillRect(0, top - H * .08, W, H);
    const pts = [[0, H]];
    for (let i = 0; i <= n; i++) pts.push([i / n * W, top + (random(i * 13 + Math.floor(time * 6)) - .5) * H * .05 * (1 + k)]);
    pts.push([W, H]); polygon(pts, '#05030c');
    ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 2; ctx.beginPath(); pts.slice(1, -1).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const f = (time * (.8 + random(i) * .6) + random(i * 7)) % 1, x = random(i * 3) * W, y = top + f * (H - top), sz = H * .025 * (1 - f) * (.6 + random(i * 5));
      ctx.globalAlpha = 1 - f; ctx.fillStyle = i % 2 ? '#2a2540' : '#11102e'; ctx.fillRect(x - sz, y - sz * .6, sz * 2, sz * 1.2);
    }
    ctx.restore();
  }
  function drawFallingSegment(s, a, b, t, fall) {
    if (fall > 1.4) return;
    ctx.globalAlpha = Math.max(0, 1 - fall / 1.4);
    for (let c = 0; c < 3; c++) {
      const l = -1 + c * 2 / 3, r = l + 2 / 3, k = .8 + random(s.index * 3 + c) * .5, drop = .5 * 9000 * fall * fall * k;
      const da = drop * a.scale * H * .5, db = drop * b.scale * H * .5, tw = (random(s.index * 7 + c) - .5) * fall * a.w * .3;
      polygon([[a.x + a.w * l + tw, a.y + da], [a.x + a.w * r + tw, a.y + da + tw * .3], [b.x + b.w * r + tw, b.y + db], [b.x + b.w * l + tw, b.y + db - tw * .3]], c === 1 ? t.road : '#11102e');
      line(a.x + a.w * l + tw, a.y + da, a.x + a.w * r + tw, a.y + da + tw * .3, '#ff7a2a', Math.max(1, a.w * .01));
    }
    ctx.globalAlpha = 1;
  }
  // ---- Zero-g: no road, just a void with stars, a corridor of glowing guide lines and tumbling asteroids.
  function drawZeroGSegment(s, a, b, t) {
    ctx.beginPath(); ctx.rect(0, 0, W, s.clip); ctx.clip();
    const top = h => (ZEROG_TOP + 500) * h.scale * H * .5;
    roadStrip(a, b, -1.6, 1.6, '#03020dd0');
    ctx.fillStyle = '#ffffffaa';
    for (let i = 0; i < 2; i++) { const f = random(s.index * 5 + i), x = lerp(a.x, b.x, f) + lerp(a.w, b.w, f) * (random(s.index * 11 + i) - .5) * 3, y = lerp(a.y, b.y, f); ctx.fillRect(x, y, 1.5, 1.5); }
    if (s.index % 2 === 0) for (const side of [-1, 1]) {
      line(a.x + a.w * side * 1.1, a.y, b.x + b.w * side * 1.1, b.y, t.second + 'aa', Math.max(1, a.w * .006));
      line(a.x + a.w * side * 1.1, a.y - top(a), b.x + b.w * side * 1.1, b.y - top(b), t.edge + '88', Math.max(1, a.w * .006));
    }
    if (s.index % 10 === 0 && s.depth > 2) {
      ctx.save(); ctx.strokeStyle = t.second; ctx.globalAlpha = Math.min(.8, s.depth / 20); ctx.lineWidth = Math.max(1, b.w * .01); ctx.shadowColor = t.second; ctx.shadowBlur = lowFx() ? 0 : 12;
      ctx.strokeRect(b.x - b.w * 1.1, b.y - top(b), b.w * 2.2, top(b)); ctx.restore();
    }
    const rock = s.zerog.rock;
    if (rock && s.depth > 1 && !(zeroG && zeroG.broken.has(rock.id))) {
      const sc = (a.scale + b.scale) / 2, w = (a.w + b.w) / 2, x = (a.x + b.x) / 2 + w * rock.lane, y = (a.y + b.y) / 2 - rock.alt * sc * H * .5, r = w * .24, spin = time * .5 + rock.id;
      const pts = []; for (let i = 0; i < 9; i++) { const ang = spin + i / 9 * TAU, rr = r * (.75 + .35 * random(rock.id * 9 + i)); pts.push([x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * .9]); }
      ctx.save(); if (s.depth > 110) ctx.globalAlpha = Math.max(0, 1 - (s.depth - 110) / 60);
      polygon(pts, '#4a3f66'); ctx.strokeStyle = '#b9a7d8'; ctx.lineWidth = Math.max(1, r * .06); ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#2c2440'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(spin * 1.3 + i * 2) * r * .4, y + Math.sin(spin * 1.3 + i * 2) * r * .35, r * (.12 + i * .04), 0, TAU); ctx.fill(); }
      ctx.restore();
    }
  }
  // ---- Teleporters: two swirling portals; the trap one gives itself away with a short red flicker now and then.
  function drawPortals(s, a, b) {
    const lapId = Math.floor((distance + 1050) / LENGTH), used = teleportsUsed.has(lapId * COUNT + s.index), trap = trapSide(s.index, lapId);
    TELEPORT_LANES.forEach((lane, i) => {
      const rx = b.w * .25, ry = b.w * .4, cx = b.x + b.w * lane, cy = b.y - ry * 1.02, flick = mode !== 'menu' && i === trap && (time + s.index) % 1.9 < .09;
      const color = flick ? '#ff2a6d' : i ? '#7dfcff' : '#c77dff';
      ctx.save(); ctx.globalAlpha = used ? .35 : 1;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, color + 'cc'); g.addColorStop(1, '#1a0a3a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = Math.max(1, rx * .05);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(cx, cy, rx * (.3 + k * .22), ry * (.3 + k * .22), 0, time * (2 + k) + k, time * (2 + k) + k + 2.2); ctx.stroke(); }
      ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = lowFx() ? 0 : 22; ctx.lineWidth = Math.max(2, rx * .14); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = '#ffffff'; ctx.font = `900 ${Math.max(8, rx * .7)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('?', cx, cy - ry * 1.15);
      ctx.restore();
    });
  }
  // The bolt itself is drawn over the picture: it hits right where the ship is, so its road segment is soon behind the camera.
  function drawBolts() {
    for (const st of strikes) {
      const after = time - st.at;
      if (after < 0 || after >= .25 || st.sx === undefined) continue;
      const x = st.sx, y = Math.min(st.sy, H), b = { w: st.sw };
      ctx.save();
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffffff'; ctx.shadowColor = '#d47dff'; ctx.shadowBlur = lowFx() ? 0 : 30; ctx.globalAlpha = 1 - after / .25;
      for (let pass = 0; pass < 2; pass++) {
        ctx.lineWidth = pass ? clamp(b.w * .018, 2, 7) : clamp(b.w * .05, 4, 18); ctx.strokeStyle = pass ? '#ffffff' : '#d47dff'; ctx.beginPath(); ctx.moveTo(x + (random(st.seed) - .5) * W * .3, 0);
        for (let i = 1; i <= 8; i++) ctx.lineTo(x + (i < 8 ? (random(st.seed + i) - .5) * Math.min(b.w, W * .4) * .5 * (1 - i / 8) : 0), y * i / 8);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawWarpFx() {
    if (!warpFx) return;
    const k = (time - warpFx.at) / .7;
    if (k >= 1) { warpFx = null; return; }
    const color = warpFx.trap ? '#ff2a6d' : '#7dfcff';
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = color; ctx.lineWidth = 6 * (1 - k) + 1;
    for (let i = 0; i < 4; i++) { const r = (k * 1.4 + i * .18) * Math.max(W, H) * .5; ctx.beginPath(); ctx.ellipse(W / 2, H * .45, r, r * .6, 0, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 24; i++) { const ang = random(i * 3) * TAU, r0 = (.1 + k) * W * .3, r1 = r0 + W * .25; line(W / 2 + Math.cos(ang) * r0, H * .45 + Math.sin(ang) * r0 * .6, W / 2 + Math.cos(ang) * r1, H * .45 + Math.sin(ang) * r1 * .6, color, 2); }
    ctx.restore();
  }
  // ---- Neon storm: the warning glow grows on the road, then the bolt comes down from the sky and leaves a scorch mark.
  function drawStrikes(s, a, b) {
    for (const st of strikes) {
      if (Math.floor(mod(st.distance, LENGTH) / SEG) !== s.index || s.depth < 1.5) continue;
      const x = b.x + b.w * st.lane, y = b.y, warn = clamp(1 - (st.at - time) / STRIKE_WARN, 0, 1), after = time - st.at;
      st.sx = x; st.sy = y; st.sw = b.w; // where the bolt comes down (kept once the spot slips under the camera)
      ctx.save();
      if (after < 0) {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, y, 0, x, y, b.w * STRIKE_RING); g.addColorStop(0, `rgba(255,255,255,${.5 * warn})`); g.addColorStop(STRIKE_CORE / STRIKE_RING, `rgba(255,90,220,${.6 * warn})`); g.addColorStop(1, 'rgba(160,80,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, b.w * STRIKE_RING, b.w * STRIKE_RING * .28, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#d47dff'; ctx.lineWidth = Math.max(1, b.w * .012); ctx.globalAlpha = .4 + .6 * warn * (.6 + .4 * Math.sin(time * 30));
        ctx.beginPath(); ctx.ellipse(x, y, b.w * STRIKE_RING, b.w * STRIKE_RING * .28, 0, 0, TAU); ctx.stroke();
      } else {
        ctx.globalAlpha = Math.max(0, 1 - after / 1.2); ctx.fillStyle = '#1a0a24'; ctx.beginPath(); ctx.ellipse(x, y, b.w * STRIKE_CORE * 1.4, b.w * STRIKE_CORE * .4, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }
  // ---- The giant mech: body beside the road at its segment; the fist (raised over your lane or slamming) at its
  // target segment, so it is drawn over the road in between; craters where it struck.
  function drawMechParts(s, a, b, t) {
    for (const c of craters) {
      if (Math.floor(mod(c.distance, LENGTH) / SEG) !== s.index || s.depth < 2) continue;
      const x = b.x + b.w * c.lane, r = b.w * .3, glow = Math.max(0, 1 - (time - c.at) / 6);
      ctx.save(); ctx.fillStyle = '#120a14'; ctx.beginPath(); ctx.ellipse(x, b.y, r, r * .28, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ff7a2a'; ctx.globalAlpha = .5 + glow * .5; ctx.lineWidth = Math.max(1.5, r * .1); ctx.stroke(); ctx.restore();
    }
    const m = mech; if (!m) return;
    const bodySeg = Math.floor(mod(m.distance, LENGTH) / SEG), fistSeg = Math.floor(mod(m.distance - MECH_REACH, LENGTH) / SEG);
    if (s.index === bodySeg && s.depth > 3) drawMechBody(m, a, b, t);
    if (s.index === fistSeg && s.depth > 3 && !m.dying && !m.leaving) drawMechFist(m, a, b);
  }
  function drawMechBody(m, a, b, t) {
    const u = b.w * .62, by = b.y + (m.dying ? Math.min(1, (time - m.dying) / 2.6) * u * 1.6 : 0), bx = b.x + m.side * b.w * 2.5, step = Math.sin(time * 3.2) * u * .12;
    const tilt = m.dying ? m.side * Math.min(1, (time - m.dying) / 2.6) * .5 : 0, flash = m.hitFlash && time - m.hitFlash < .12;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(tilt); ctx.translate(-bx, -by);
    const metal = flash ? '#ffffff' : '#2a2540', edge = t.second;
    // Legs.
    for (const l of [-1, 1]) {
      const fx = bx + l * u * .35 + l * step, kx = bx + l * u * .3 - l * step * .5;
      polygon([[fx - u * .16, by], [fx + u * .16, by], [kx + u * .13, by - u * .85], [kx - u * .13, by - u * .85]], metal);
      polygon([[kx - u * .13, by - u * .85], [kx + u * .13, by - u * .85], [bx + l * u * .2 + u * .14, by - u * 1.6], [bx + l * u * .2 - u * .14, by - u * 1.6]], '#211c35');
      polygon([[fx - u * .24, by], [fx + u * .24, by], [fx + u * .2, by - u * .1], [fx - u * .2, by - u * .1]], edge);
    }
    // Torso, core and head.
    const torso = [[bx - u * .55, by - u * 1.55], [bx + u * .55, by - u * 1.55], [bx + u * .72, by - u * 2.95], [bx - u * .72, by - u * 2.95]];
    polygon(torso, metal);
    ctx.save(); ctx.strokeStyle = edge; ctx.shadowColor = edge; ctx.shadowBlur = lowFx() ? 0 : 10; ctx.lineWidth = Math.max(1.5, u * .03); ctx.beginPath(); torso.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 3; i++) line(bx - u * .45, by - u * (1.75 + i * .14), bx + u * .45, by - u * (1.75 + i * .14), edge + '66', Math.max(1, u * .015));
    ctx.save(); ctx.shadowColor = '#ff2a6d'; ctx.shadowBlur = lowFx() ? 0 : 24; ctx.fillStyle = '#ff2a6d'; ctx.beginPath(); ctx.arc(bx, by - u * 2.25, u * (.16 + .03 * Math.sin(time * 6)), 0, TAU); ctx.fill(); ctx.restore();
    polygon([[bx - u * .26, by - u * 2.95], [bx + u * .26, by - u * 2.95], [bx + u * .22, by - u * 3.4], [bx - u * .22, by - u * 3.4]], metal);
    line(bx - u * .17, by - u * 3.17, bx + u * .17, by - u * 3.17, '#ff2a6d', Math.max(2, u * .06));
    // Arms: the outer one hangs down; the inner one too unless it is reaching over the road (drawn with the fist).
    const shoulder = side => [bx + side * u * .8, by - u * 2.8];
    for (const [i, side] of [[0, m.side], [1, -m.side]]) {
      const [sx, sy] = shoulder(side), alive = m.arms[i] > 0, reaching = alive && i === m.arm && (m.phase === 'raise' || m.phase === 'slam') && !m.dying && !m.leaving;
      if (reaching) { m.shoulder = [sx, sy]; continue; }
      if (!alive) { polygon([[sx - u * .14, sy], [sx + u * .14, sy], [sx + u * .1, sy + u * .3], [sx - u * .1, sy + u * .3]], '#16131f'); if (Math.random() < .3) particles.push({ x: sx, y: sy + u * .3, vx: (Math.random() - .5) * 200, vy: -Math.random() * 200, life: .3, color: '#ffd23f' }); continue; }
      polygon([[sx - u * .13, sy], [sx + u * .13, sy], [sx + side * u * .1 + u * .11, sy + u * 1.2], [sx + side * u * .1 - u * .11, sy + u * 1.2]], metal);
      ctx.fillStyle = edge; ctx.fillRect(sx + side * u * .1 - u * .18, sy + u * 1.2, u * .36, u * .3);
    }
    ctx.restore();
  }
  function drawMechFist(m, a, b) {
    if (!(m.phase === 'raise' || m.phase === 'slam') || !m.shoulder) return;
    const fu = b.w, tx = b.x + fu * m.lane, ty = b.y;
    // The target on the road below the fist.
    ctx.save(); ctx.strokeStyle = '#ff2a6d'; ctx.globalAlpha = .5 + .4 * Math.sin(time * 16); ctx.lineWidth = Math.max(2, fu * .02);
    ctx.beginPath(); ctx.ellipse(tx, ty, fu * .3, fu * .085, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(tx, ty, fu * .15, fu * .04, 0, 0, TAU); ctx.stroke(); ctx.restore();
    const lift = m.phase === 'raise' ? Math.min(1, m.t / .5) * (1 + .05 * Math.sin(time * 9)) : 1 - Math.min(1, m.t / .16), fy = ty - fu * .7 * lift - fu * .18, [sx, sy] = m.shoulder;
    const flash = m.hitFlash && time - m.hitFlash < .12, mid = [(sx + tx) / 2, Math.min(sy, fy) - fu * .4];
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = flash ? '#ffffff' : '#2a2540'; ctx.lineWidth = Math.max(4, fu * .2);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(mid[0], mid[1]); ctx.lineTo(tx, fy); ctx.stroke();
    ctx.strokeStyle = tracks[trackIndex].second; ctx.lineWidth = Math.max(1, fu * .03); ctx.stroke();
    ctx.fillStyle = flash ? '#ffffff' : '#3a3358'; ctx.fillRect(tx - fu * .26, fy - fu * .1, fu * .52, fu * .4);
    ctx.fillStyle = '#ff2a6d'; for (let i = 0; i < 4; i++) ctx.fillRect(tx - fu * .22 + i * fu * .12, fy + fu * .22, fu * .07, fu * .06);
    const hp = m.arms[m.arm]; ctx.fillStyle = '#ffd23f'; for (let i = 0; i < hp; i++) ctx.fillRect(tx - fu * .15 + i * fu * .11, fy - fu * .2, fu * .08, fu * .05);
    ctx.restore();
  }
  // ---- The fork: the sign gantry, the split pillar, the ramp and the rings of the sky jump.
  function drawForkMarks(s, t) {
    const L = s.fork.q[0].p2, R = s.fork.q[1].p2, w = L.w;
    if (s.fork.k === -20) {
      const cx = (L.x + R.x) / 2, y = L.y, pw = w * .14, ph = w * .55;
      ctx.save(); ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = lowFx() ? 0 : 16;
      polygon([[cx - pw, y], [cx + pw, y], [cx + pw * .6, y - ph], [cx - pw * .6, y - ph]], '#16131f');
      for (let i = 0; i < 4; i++) polygon([[cx - pw * .8, y - ph * (i + .2) / 4], [cx + pw * .8, y - ph * (i + .2) / 4], [cx + pw * .7, y - ph * (i + .6) / 4], [cx - pw * .7, y - ph * (i + .6) / 4]], '#ffd23f');
      ctx.restore(); return;
    }
    const left = L.x - w * 1.12, right = R.x + R.w * 1.12, y = L.y, top = y - w * .95, ph = w * .3, fs = Math.max(8, w * .12);
    ctx.save(); ctx.lineWidth = Math.max(2, w * .025);
    line(left, y, left, top, '#8c87b8', Math.max(2, w * .03)); line(right, y, right, top, '#8c87b8', Math.max(2, w * .03)); line(left, top, right, top, '#8c87b8', Math.max(2, w * .03));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${fs}px 'Share Tech Mono', monospace`;
    for (const [P, side, color, label] of [[L, -1, '#ff4eb8', 'CORKSCREW'], [R, 1, '#4df8ff', 'SKY JUMP']]) {
      const pw = w * .8, cy = top + ph * .65;
      ctx.fillStyle = '#0b0a1ee6'; ctx.fillRect(P.x - pw, cy - ph / 2, pw * 2, ph);
      ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = lowFx() ? 0 : 12; ctx.strokeRect(P.x - pw, cy - ph / 2, pw * 2, ph);
      ctx.fillStyle = color; ctx.fillText(label, P.x + side * fs * .5, cy);
      const ax = P.x - side * pw * .8, ah = ph * .28;
      polygon([[ax + side * ah * .8, cy - ah], [ax - side * ah * .8, cy], [ax + side * ah * .8, cy + ah]], color); ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
  function drawSkyRamp(s, a, b) {
    const k = s.fork.k;
    roadStrip(a, b, -1, 1, k % 2 ? '#ffd23f' : '#1d1830');
    if (k % 2 === 0) { const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, aw = (a.w + b.w) / 2; for (const l of [-.5, 0, .5]) polygon([[cx + aw * (l - .12), a.y], [cx + aw * l, b.y], [cx + aw * (l + .12), a.y], [cx + aw * l, cy]], '#ffd23f'); }
    if (k === 2) { const lip = b.w * .16; polygon([[b.x - b.w, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y - lip], [b.x - b.w, b.y - lip]], '#ffd23f'); line(b.x - b.w, b.y - lip, b.x + b.w, b.y - lip, '#ffffff', Math.max(1, lip * .2)); }
  }
  function drawSkyRing(s, a, b) {
    if (s.depth < 2 || s.depth > 150) return;
    const f = s.fork, scale = (a.scale + b.scale) / 2, rw = (a.w + b.w) / 2, x = (a.x + b.x) / 2 + rw * f.ring;
    const y = (a.y + b.y) / 2 - (skyAltAt(f.k + .5, f.len) + 250) * scale * H * .5, r = rw * .3;
    const done = sky && sky.passed.has(f.k), hit = done && sky.hitKs.has(f.k), color = hit ? '#7dff4a' : done ? '#55507a' : '#ffd23f';
    ctx.save(); ctx.globalAlpha = s.depth > 110 ? Math.max(0, 1 - (s.depth - 110) / 40) : 1;
    ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = lowFx() || done ? 0 : 20;
    ctx.lineWidth = Math.max(2, r * .16 * (done ? .6 : 1 + .15 * Math.sin(time * 6 + f.k)));
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.05, 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = Math.max(1, r * .04); ctx.strokeStyle = '#ffffff'; ctx.globalAlpha *= .6; ctx.beginPath(); ctx.ellipse(x, y, r * .86, r * .9, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // ---- Tubes: each segment is a ring around the camera axis (the floor of the ring is the road).
  const TUBE_R = 1030;
  function tubeRing(p) { const r = p.scale * TUBE_R * H * .5; return { x: p.x, y: p.y - r, r }; }
  function tubeRingAt(a, b, f) { const A = tubeRing(a), B = tubeRing(b); return { x: lerp(A.x, B.x, f), y: lerp(A.y, B.y, f), r: lerp(A.r, B.r, f) }; }
  // The tube worm: its body runs along the pipe wall ahead, the head turns to where it will bite; a red wedge on the near
  // walls shows the spot while it takes aim.
  function drawWorm(s, a, b) {
    if (!worm || mode === 'menu') return;
    const ahead = worm.phase === 'snap' ? lerp(2600, 450, Math.min(1, worm.t / WORM_SNAP)) : 2600 + Math.sin(time * 3) * 150;
    const head = Math.floor(mod(distance + 1050 + ahead, LENGTH) / SEG), off = mod(s.index - head, COUNT), phi0 = worm.phase === 'rest' ? worm.look : worm.angle;
    if (worm.phase === 'aim' && s.depth < 16) {
      const A = tubeRing(a), B = tubeRing(b), at = (ring, phi, k) => [ring.x + Math.sin(phi) * ring.r * k, ring.y + Math.cos(phi) * ring.r * k], pts = [];
      for (let i = 0; i <= 6; i++) pts.push(at(A, phi0 - WORM_REACH + i / 6 * WORM_REACH * 2, .99));
      for (let i = 6; i >= 0; i--) pts.push(at(B, phi0 - WORM_REACH + i / 6 * WORM_REACH * 2, .99));
      ctx.globalAlpha = .25 + .2 * Math.sin(time * 18); polygon(pts, '#ff2a6d'); ctx.globalAlpha = 1;
    }
    if (off > 36 || off % 2) return;
    const ring = tubeRingAt(a, b, .5), phi = phi0 + Math.sin(time * 4 - off * .4) * .18 * (off / 36), rr = ring.r * (off ? .62 : .5);
    const x = ring.x + Math.sin(phi) * rr, y = ring.y + Math.cos(phi) * rr, size = ring.r * (off ? .26 * (1 - off / 60) : .4);
    ctx.save(); ctx.shadowColor = '#7dff4a'; ctx.shadowBlur = lowFx() ? 0 : 18;
    ctx.fillStyle = off % 4 ? '#2fd06a' : '#1a9c4c'; ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    if (!off) {
      // The head: wide jaws (open while aiming, snapping shut in the lunge) and two glowing eyes.
      const open = worm.phase === 'aim' ? .5 + .15 * Math.sin(time * 20) : worm.phase === 'snap' ? .55 * (1 - Math.min(1, worm.t / WORM_SNAP)) : .2;
      ctx.fillStyle = '#16051c'; ctx.beginPath(); ctx.ellipse(x, y + size * .1, size * .75, size * open, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4ffe9'; for (let i = -3; i <= 3; i++) { const tx = x + i * size * .2; polygon([[tx - size * .07, y + size * .1 - size * open], [tx + size * .07, y + size * .1 - size * open], [tx, y + size * .1 - size * open * .4]], '#f4ffe9'); polygon([[tx - size * .07, y + size * .1 + size * open], [tx + size * .07, y + size * .1 + size * open], [tx, y + size * .1 + size * open * .4]], '#f4ffe9'); }
      ctx.fillStyle = worm.phase === 'aim' ? '#ff2a6d' : '#ddff46';
      for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(x + e * size * .45, y - size * .55, size * .14, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  function drawTubeSegment(s, a, b, t) {
    const A = tubeRing(a), B = tubeRing(b), tube = s.tube, n = s.depth > 70 ? 12 : 24, alt = Math.floor(s.index / 3) % 2;
    const at = (ring, phi) => [ring.x + Math.sin(phi) * ring.r, ring.y + Math.cos(phi) * ring.r];
    // In a looping the stripes wind once round the pipe.
    const twist = tube.loop ? clamp(tube.k / (tube.len - TUBE_EXIT), 0, 1) * TAU : 0;
    for (let i = 0; i < n; i++) {
      const p0 = (i - .5) / n * TAU, p1 = (i + .5) / n * TAU, lane = mod(i / n * TAU - twist + Math.PI / 4, Math.PI / 2) < TAU / n;
      polygon([at(A, p0), at(A, p1), at(B, p1), at(B, p0)], lane ? (alt ? t.edge : t.second) : alt ? (i % 2 ? '#1a1640' : '#141133') : (i % 2 ? '#100e2a' : '#0c0a22'));
    }
    if (s.index % 3 === 0) { ctx.strokeStyle = alt ? t.edge + '90' : t.second + '70'; ctx.lineWidth = Math.max(1, B.r * .012); ctx.beginPath(); ctx.arc(B.x, B.y, B.r, 0, TAU); ctx.stroke(); }
    if (tube.k === 0 || tube.k === tube.len - 1) { ctx.strokeStyle = t.edge; ctx.shadowColor = t.edge; ctx.shadowBlur = 20; ctx.lineWidth = Math.max(3, A.r * .07); ctx.beginPath(); ctx.arc(A.x, A.y, A.r, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0; }
    if (s.depth > 90) { ctx.globalAlpha = (s.depth - 90) / 95 * .6; ctx.fillStyle = t.fog; ctx.beginPath(); ctx.arc(A.x, A.y, A.r, 0, TAU); ctx.arc(B.x, B.y, B.r, 0, TAU, true); ctx.fill(); ctx.globalAlpha = 1; }
    // Boost orbs on the walls and ceiling.
    if (tube.orb !== undefined && s.depth > 3 && mode !== 'menu' && !hitPowerups.has(Math.floor((distance + (s.index * SEG < mod(distance, LENGTH) ? LENGTH : 0)) / LENGTH) * COUNT + s.index)) {
      const ring = tubeRingAt(a, b, .5), phi = tube.orb * Math.PI / 2, ox = ring.x + Math.sin(phi) * ring.r * .86, oy = ring.y + Math.cos(phi) * ring.r * .86, or = ring.r * .07 * (1 + Math.sin(time * 6) * .1);
      ctx.save(); ctx.shadowColor = '#ddff46'; ctx.shadowBlur = 25; ctx.fillStyle = '#ddff46'; ctx.beginPath(); ctx.arc(ox, oy, or, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ox - or * .3, oy - or * .3, or * .35, 0, TAU); ctx.fill(); ctx.restore();
    }
    drawWorm(s, a, b);
  }
  // Photo finish: cinema bars during the slow motion, then a photo frame with the gap.
  function drawPhotoFinish() {
    if (!photoFinish || mode !== 'racing') return;
    const bar = H * .09 * Math.min(1, (frameClock - photoFinish.started) * 3);
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
    if (!photoFinish.crossed) return;
    const k = Math.min(1, (frameClock - photoFinish.crossed) * 4), m = Math.min(W, H) * .05 * k, foot = Math.min(W, H) * .16 * k;
    ctx.fillStyle = '#f7f3ea'; ctx.fillRect(0, 0, W, m); ctx.fillRect(0, 0, m, H); ctx.fillRect(W - m, 0, m, H); ctx.fillRect(0, H - foot, W, foot);
    if (k < 1) return;
    const fs = Math.max(16, Math.min(34, W * .035));
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#16131f'; ctx.font = `bold ${fs}px 'Share Tech Mono', monospace`;
    ctx.fillText('PHOTO FINISH', W / 2, H - foot * .58);
    ctx.font = `${fs * .7}px 'Share Tech Mono', monospace`; ctx.fillStyle = photoFinish.won ? '#0b8f4d' : '#c2185b';
    ctx.fillText(`${photoFinish.won ? 'WON BY' : 'BEHIND BY'} ${photoFinish.gap.toFixed(3)} S`, W / 2, H - foot * .24);
    ctx.restore();
  }
  // ---- The looping: a vertical ring of road standing on a straight, drawn in true 3D. Ring-local coordinates: l lateral,
  // h height above the ring's ground, f forward from the ring's foot. A camera maps them to camera space [x right, y up, z ahead].
  const LOOP_NEAR = 40, LOOP_CAM_OUT = LOOP_R * 1.4, LOOP_SHIFT = 2.5; // the ring sidesteps 2.5 road widths, so the exit runs beside the entry
  function loopU(d) { return mod(d - loopArcIndex * SEG, LENGTH); } // track distance → distance past the ring's foot
  // While the camera itself is on the ring (and a little beyond, until the ring is behind it) the looping camera draws the picture.
  function loopCamera() { const u = loopU(position); return u < LOOP_ARC * SEG + LOOP_CAM_OUT ? u : null; }
  function camPoint(c) { const z = Math.max(LOOP_NEAR, c[2]); return [W * .5 + DEPTH / z * c[0] * W * .5, H * .45 - DEPTH / z * c[1] * H * .5]; }
  // A flat polygon in camera space, clipped to the near plane.
  function poly3(pts, fill) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ina = a[2] >= LOOP_NEAR, inb = b[2] >= LOOP_NEAR;
      if (ina) out.push(a);
      if (ina !== inb) { const k = (LOOP_NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, LOOP_NEAR]); }
    }
    if (out.length > 2) polygon(out.map(camPoint), fill);
  }
  function line3(a, b, color, width) {
    if (a[2] < LOOP_NEAR && b[2] < LOOP_NEAR) return;
    if (a[2] < LOOP_NEAR || b[2] < LOOP_NEAR) { const k = (LOOP_NEAR - a[2]) / (b[2] - a[2]), m = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, LOOP_NEAR]; if (a[2] < LOOP_NEAR) a = m; else b = m; }
    const A = camPoint(a), B = camPoint(b), z = Math.min(a[2], b[2]);
    line(A[0], A[1], B[0], B[1], color, Math.max(1, width * DEPTH / z * W * .5));
  }
  // The ring and the racers on it, sorted back to front. extra: more depth-sorted drawables (racers on the ground).
  function drawLoopRing(cam, t, extra = []) {
    const R = LOOP_R, half = ROAD * t.width, n = lowFx() ? 48 : 84, items = extra.slice(), side = LOOP_SHIFT * half / TAU;
    const at = (th, l, lift = 0) => { const s = Math.sin(th), c = Math.cos(th); return cam(l + side * th, R * (1 - c) + c * lift, R * s - s * lift); };
    for (let i = 0; i < n; i++) {
      const t0 = i / n * TAU, t1 = (i + 1) / n * TAU, tm = (t0 + t1) / 2, mid = at(tm, 0), up = at(tm, 0, 100);
      const inside = -(mid[0] * (up[0] - mid[0]) + mid[1] * (up[1] - mid[1]) + mid[2] * (up[2] - mid[2])) > 0;
      // The gap at the top; the slices on either side carry hazard stripes.
      const gapOff = Math.abs(tm - Math.PI) - LOOP_GAP / 2;
      if (gapOff < 0) continue;
      const edgeOfGap = gapOff < TAU / n;
      items.push({ z: mid[2], draw() {
        const alt = Math.floor(i / 2) % 2, band = (a, b, color) => poly3([at(t0, a * half), at(t0, b * half), at(t1, b * half), at(t1, a * half)], color);
        if (inside) {
          // A glass road: the world shows through it (upside down at the top of the ring).
          band(-1.12, -1, alt ? t.edge : t.second); band(1, 1.12, alt ? t.edge : t.second);
          ctx.globalAlpha = .5; band(-1, 1, alt ? t.road : '#11102e'); ctx.globalAlpha = 1;
          band(-.986, -.974, '#ffffff80'); band(.974, .986, '#ffffff80');
          if (i % 4 < 2) { band(-.34, -.326, '#b6c7ff90'); band(.326, .34, '#b6c7ff90'); }
          if (i % 3 === 0) line3(at(t0, -half), at(t0, half), t.second + '70', 12);
          if (edgeOfGap) for (let q = -5; q < 5; q++) band(q / 5 + .02, (q + 1) / 5 - .02, q % 2 ? '#ddff46' : '#160d22');
        } else {
          band(-1.12, 1.12, i % 2 ? '#16112f' : '#120c2a'); band(-.06, .06, alt ? t.edge + '90' : t.second + '70');
        }
        // Side rails standing up from the road surface, and neon edges that trace the ring from afar.
        for (const side of [-1, 1]) {
          poly3([at(t0, side * 1.06 * half), at(t1, side * 1.06 * half), at(t1, side * 1.06 * half, 150), at(t0, side * 1.06 * half, 150)], alt ? t.edge + 'a0' : t.second + '80');
          line3(at(t0, side * 1.12 * half, 150), at(t1, side * 1.12 * half, 150), side < 0 ? t.edge : t.second, 22);
        }
      } });
    }
    for (const r of mode === 'menu' ? [] : drawField()) {
      if (!r.alive && !r.dying) continue;
      const u = loopU(r.distance);
      if (u >= LOOP_ARC * SEG) continue;
      const th = u / R, p = at(th, r.x * half, 60), q = at(th, r.x * half, 600);
      if (p[2] > LOOP_NEAR) items.push({ z: p[2] - 1, draw() { drawLoopRacer(r, p, q, t); } });
    }
    items.sort((a, b) => b.z - a.z);
    for (const item of items) item.draw();
  }
  // A racer at camera-space point p, upright along the direction towards q.
  function drawLoopRacer(r, p, q, t) {
    const [x, y] = camPoint(p), [qx, qy] = camPoint(q), size = DEPTH / p[2] * ROAD * W * .5 * t.width * .115, roll = Math.atan2(qx - x, y - qy);
    r.screen = { x, y, size, at: time };
    const spin = r.dying ? r.dying.spin * clamp((time - r.dying.started) / WRECK_TIME, 0, 1) * 14 : 0;
    if (fruitRace) drawFruitRacer(x, y, size, r, roll + spin);
    else drawShip(x, y, size, r.color, r.dark || '#393156', 0, false, r.boosting, false, roll + spin);
  }
  // The picture while the camera rides the ring: it pitches with the road, so at the top the sky is below and the ground above.
  function drawLoopView(u) {
    const t = tracks[trackIndex], arc = LOOP_ARC * SEG, R = LOOP_R, half = ROAD * t.width, ringY = segments[loopArcIndex].y;
    let th = 0, cf, ch;
    if (u < arc) { th = u / R; cf = (R - 1030) * Math.sin(th); ch = R - (R - 1030) * Math.cos(th); }
    else {
      const base = Math.floor(position / SEG), percent = position % SEG / SEG, ps = mod(base + 5, COUNT);
      cf = u - arc; ch = lerp(segments[ps].y, segments[mod(ps + 1, COUNT)].y, percent) + 1030 - ringY;
    }
    const shiftX = LOOP_SHIFT * half, cx = playerX * ROAD + (u < arc ? shiftX * th / TAU : shiftX), sn = Math.sin(th), cs = Math.cos(th);
    const cam = (l, h, f) => { const dy = h - ch, dz = f - cf; return [l - cx, dy * cs - dz * sn, dy * sn + dz * cs]; };
    // Sky and city: the horizon moves with the pitch; past vertical the picture is upside down.
    const shift = clamp(DEPTH * H * .5 * Math.tan(th), -50 * H, 50 * H);
    ctx.save();
    if (cs >= 0) ctx.translate(0, shift);
    else { ctx.translate(W / 2, H * .45 + shift); ctx.rotate(Math.PI); ctx.translate(-W / 2, -H * .45); }
    ctx.fillStyle = t.sky[0]; ctx.fillRect(-W, -60 * H, 3 * W, 60 * H + 1);
    ctx.fillStyle = '#0e0925'; ctx.fillRect(-W, H - 1, 3 * W, 60 * H);
    background();
    ctx.restore();
    // The road on the ground: the run-up behind the ring and the circuit after it (with its bends, as the normal view shows them).
    const road = (x0, x1, h0, h1, f0, f1, alt, color = null) => {
      const q = (a, b, c) => poly3([cam(x0 + a * half, h0, f0), cam(x0 + b * half, h0, f0), cam(x1 + b * half, h1, f1), cam(x1 + a * half, h1, f1)], c);
      if (color) { q(-1.09, 1.09, color); return; }
      q(-1.12, 1.12, '#070e26'); q(-1.055, 1.055, alt ? t.edge : t.second); q(-1, 1, alt ? t.road : '#11102e');
      q(-.986, -.974, '#ffffff80'); q(.974, .986, '#ffffff80');
      for (const side of [-1, 1]) poly3([cam(x0 + side * 1.06 * half, h0, f0), cam(x1 + side * 1.06 * half, h1, f1), cam(x1 + side * 1.06 * half, h1 + 150, f1), cam(x0 + side * 1.06 * half, h0 + 150, f0)], alt ? t.edge + 'a0' : t.second + '80');
    };
    const end = mod(loopArcIndex + LOOP_ARC, COUNT), ahead = [];
    let x = shiftX, dx = 0;
    for (let j = 0; j < 150; j++) { const s = segments[mod(end + j, COUNT)], next = segments[mod(end + j + 1, COUNT)]; ahead.push({ s, x0: x, x1: x + dx, h0: s.y - ringY, h1: next.y - ringY, f0: j * SEG }); x += dx; dx += s.curve; }
    for (let j = ahead.length - 1; j >= 0; j--) {
      const a = ahead[j]; if (a.f0 + SEG < cf - 2000 && th === 0) continue;
      road(a.x0, a.x1, a.h0, a.h1, a.f0, a.f0 + SEG, Math.floor(a.s.index / 3) % 2);
      if (j > 90) { ctx.globalAlpha = (j - 90) / 60 * .6; road(a.x0, a.x1, a.h0, a.h1, a.f0, a.f0 + SEG, 0, t.fog); ctx.globalAlpha = 1; }
    }
    for (let j = 50; j >= 1; j--) road(0, 0, 0, 0, -j * SEG, -(j - 1) * SEG, Math.floor(mod(loopArcIndex - j, COUNT) / 3) % 2);
    // Racers on the ground join the ring's back-to-front order.
    const extra = [];
    for (const r of mode === 'menu' ? [] : drawField()) {
      if (!r.alive && !r.dying) continue;
      const v = loopU(r.distance); let p, q;
      if (v >= arc && v < arc + 149 * SEG) { const a = ahead[Math.floor((v - arc) / SEG)], f = (v - arc) / SEG % 1, lx = lerp(a.x0, a.x1, f) + r.x * half, h = lerp(a.h0, a.h1, f); p = cam(lx, h + 60, v - arc); q = cam(lx, h + 600, v - arc); }
      else if (v > LENGTH - 50 * SEG) { p = cam(r.x * half, 60, v - LENGTH); q = cam(r.x * half, 600, v - LENGTH); }
      if (p && p[2] > LOOP_NEAR) extra.push({ z: p[2], draw() { drawLoopRacer(r, p, q, t); } });
    }
    drawLoopRing(cam, t, extra);
  }
  // Warning boards on the outside of a banked bend, arrows pointing the way it turns.
  function drawBankChevrons(s, t) {
    const p = s.p1, dir = Math.sign(s.bank), x = p.x - dir * p.w * 1.2, h = p.w * .16, w = p.w * .3;
    if (w < 6) return;
    polygon([[x - w / 2, p.y - h * 1.9], [x + w / 2, p.y - h * 1.9], [x + w / 2, p.y - h * .9], [x - w / 2, p.y - h * .9]], '#120a24', t.edge, Math.max(1, w * .03));
    ctx.fillStyle = '#ddff46';
    for (let i = -1; i <= 1; i++) {
      const cx = x + i * w * .28, cy = p.y - h * 1.4, a = w * .1;
      polygon([[cx - dir * a, cy - h * .35], [cx + dir * a * .2, cy - h * .35], [cx + dir * a * 1.2, cy], [cx + dir * a * .2, cy + h * .35], [cx - dir * a, cy + h * .35], [cx, cy]], '#ddff46');
    }
  }
  function drawScenery(s, t) {
    const a = s.p1, side = s.index % 18 === 0 ? -1 : 1;
    const x = a.x + side * a.w * (1.5 + random(s.index) * .8), width = a.w * (.13 + random(s.index + 1) * .18);
    const height = a.w * (.5 + random(s.index + 2) * 1.1), y = a.y;
    const color = s.index % 27 === 0 ? '#deff43' : side < 0 ? t.edge : t.second;
    polygon([[x, y], [x, y - height], [x + width, y - height - width * .2], [x + width, y]], '#131032', color + '90', 1);
    polygon([[x + width, y], [x + width, y - height - width * .2], [x + width * 1.4, y - height], [x + width * 1.4, y]], '#221340', color + '40');
    for (let k = 1; k < 9; k++) line(x + width * .15, y - height * k / 10, x + width * .8, y - height * k / 10, color + (k % 3 === 0 ? '99' : '35'), Math.max(1, a.w * .009));
    if (s.index % 36 === 0) {
      ctx.save(); ctx.translate(x + width * .5, y - height * .55); ctx.rotate(-Math.PI / 2); ctx.fillStyle = color;
      ctx.font = `800 ${Math.max(6, width * .55)}px ${'sans-serif'}`; ctx.textAlign = 'center'; ctx.fillText(s.index % 72 === 0 ? 'NEON' : '2097', 0, 0); ctx.restore();
    }
  }
  function drawArch(s, t) {
    const p = s.p1, height = p.w * .68, thickness = Math.max(1, p.w * .038);
    for (const side of [-1, 1]) {
      const x = p.x + side * p.w * 1.1;
      line(x, p.y, x, p.y - height, '#271841', thickness * 2.5);
      line(x, p.y, x, p.y - height, side < 0 ? t.edge : t.second, thickness * .4);
    }
    polygon([[p.x - p.w * 1.13, p.y - height], [p.x - p.w * .78, p.y - height * 1.23], [p.x + p.w * .78, p.y - height * 1.23], [p.x + p.w * 1.13, p.y - height]], '#241238', t.edge, thickness * .4);
    line(p.x - p.w * .7, p.y - height * 1.16, p.x + p.w * .7, p.y - height * 1.16, t.second, thickness * .25);
    if (p.w > 80) {
      ctx.textAlign = 'center'; ctx.font = `bold ${Math.min(14, Math.max(7, p.w * .025))}px monospace`; ctx.fillStyle = '#f5f2ff';
      ctx.fillText(s.index === 30 ? 'MORBID  /  RACERS' : `${t.class}  /  HYPER VELOCITY`, p.x, p.y - height * 1.035);
    }
  }
  function drawShip(x, y, width, color, dark, steer, player, rivalBoost = false, airborne = false, spin = 0) {
    if (width < 1) return;
    let paint = null;
    if (player) { paint = playerPaint(machines[shipIndex]); color = paint.color; dark = paint.dark; }
    ctx.save(); ctx.translate(x, y); ctx.scale(width / 100, width / 100); ctx.rotate(steer * (player ? .1 : .06) + spin);
    const bob = Math.sin(time * 8) * (player ? 2 : 1); ctx.translate(0, bob);
    const boosted = player ? boosting || jumpBoostTimer > 0 : rivalBoost;
    const shadow = ctx.createRadialGradient(0, 24, 1, 0, 24, 110); shadow.addColorStop(0, color + '60'); shadow.addColorStop(1, color + '00');
    if (!airborne) { ctx.save(); ctx.scale(1, .25); ctx.fillStyle = shadow; ctx.fillRect(-120, -80, 240, 240); ctx.restore(); }
    for (const side of [-1, 1]) {
      const flame = (boosted ? 150 : 52) + Math.sin(time * 40 + side) * 13 + beat * 24;
      const fire = ctx.createLinearGradient(0, 5, 0, flame); fire.addColorStop(0, '#ffffff'); fire.addColorStop(.18, color); fire.addColorStop(.55, boosted ? '#d9ff45cf' : '#5685ff80'); fire.addColorStop(1, '#4efaff00');
      polygon([[side * 51 - 11, 5], [side * 51 + 11, 5], [side * 51 + 7, flame * .55], [side * 51, flame], [side * 51 - 7, flame * .55]], fire);
    }
    ctx.shadowColor = boosted ? '#f4ff54' : color; ctx.shadowBlur = player ? 12 + beat * 9 : boosted ? 18 : 5;
    polygon([[-22, -61], [-38, -28], [-84, -1], [-96, 22], [-47, 17], [-27, 31], [27, 31], [47, 17], [96, 22], [84, -1], [38, -28], [22, -61], [0, -81]], dark, color, 2);
    ctx.shadowBlur = 0;
    polygon([[-84, -1], [-43, -15], [-35, 6], [-96, 22]], color);
    polygon([[84, -1], [43, -15], [35, 6], [96, 22]], color);
    const hull = ctx.createLinearGradient(-28, 0, 30, 0); hull.addColorStop(0, color); hull.addColorStop(.48, '#e3f5ff'); hull.addColorStop(.55, '#b3cbdf'); hull.addColorStop(1, dark);
    polygon([[0, -81], [-24, -45], [-30, 14], [0, 27], [30, 14], [24, -45]], hull);
    if (paint && paint.pattern === 'flames') for (const s of [-1, 1]) { polygon([[s * 40, -12], [s * 92, 18], [s * 70, 4], [s * 80, 16], [s * 58, 2], [s * 62, 12], [s * 44, 4]], paint.accent); polygon([[s * 42, -6], [s * 78, 14], [s * 60, 6], [s * 52, 8]], '#ffffff'); }
    if (paint && paint.pattern === 'stripes') { polygon([[-7, -80], [7, -80], [9, 26], [-9, 26]], paint.accent); polygon([[-3, -80], [3, -80], [4, 26], [-4, 26]], color); }
    if (paint && paint.pattern === 'spots') { ctx.fillStyle = paint.accent; for (const [sx, sy, r] of [[-60, 6, 5], [62, 4, 6], [-14, -30, 4], [16, -10, 5], [-74, 14, 3], [80, 14, 3]]) { ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill(); } }
    if (paint && paint.pattern === 'rainbow') for (let i = 0; i < 5; i++) line(-90 + i * 4, 20 - i * 3, 90 - i * 4, 20 - i * 3, `hsl(${(time * 90 + i * 60) % 360},100%,65%)`, 2);
    polygon([[0, -54], [-15, -28], [-13, -4], [13, -4], [15, -28]], '#10132f', '#86d9ef', 1.5);
    polygon([[0, -49], [-10, -28], [10, -28]], '#7568b6');
    polygon([[-49, -25], [-63, -14], [-66, 13], [-43, 13]], '#16152c', '#ddf9ff', 1);
    polygon([[49, -25], [63, -14], [66, 13], [43, 13]], '#16152c', '#ddf9ff', 1);
    for (const side of [-1, 1]) { line(side * 43, 14, side * 61, 14, '#fff', 3); line(side * 44, 19, side * 60, 19, color, 4); }
    line(0, 1, 0, 18, '#fff', 2);
    if (player) { drawShipParts(color, dark); drawSponsorLogo(); ctx.fillStyle = '#142439'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center'; ctx.fillText('07', 0, 11); }
    ctx.restore();
  }
  function drawLaserBeams() {
    if (!laserShots.length && !enemyShots.length) return;
    // Beams always leave the racer's nose, wherever it is (including mid-jump).
    const shipWidth = Math.min(W * .074, 110), startX = W * .5 + steerVisual * 12, startY = H * .79 - jumpHeight - shipWidth * .76;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const shot of laserShots) {
      if (shot.screen) continue; // drawn on top of the mothership in drawBossBeams()
      const alpha = clamp(1 - (time - shot.started) / shot.duration, 0, 1);
      ctx.globalAlpha = alpha;
      if (shot.mega) {
        const hue = (time * 720) % 360;
        line(startX, startY, shot.x, shot.y, `hsl(${hue},100%,60%)`, 26); line(startX, startY, shot.x, shot.y, `hsl(${(hue + 120) % 360},100%,65%)`, 12);
      } else line(startX, startY, shot.x, shot.y, shot.color, 8);
      line(startX, startY, shot.x, shot.y, '#ffffff', shot.mega ? 5 : 2.2);
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = shot.color; ctx.shadowBlur = 25;
      ctx.beginPath(); ctx.arc(startX, startY, 5 + alpha * 4, 0, TAU); ctx.fill();
    }
    for (const shot of enemyShots) {
      const alpha = clamp(1 - (time - shot.started) / (shot.expires - shot.started), 0, 1);
      const targetX = W * .5 + steerVisual * 12, targetY = H * .79 - jumpHeight;
      ctx.globalAlpha = alpha * .9;
      line(shot.x, shot.y, targetX, targetY, shot.color, 7);
      line(shot.x, shot.y, targetX, targetY, '#fff1c2', 1.5);
    }
    ctx.restore();
  }
  function drawMap() {
    map.clearRect(0, 0, 190, 125);
    const point = f => {
      const a = f * TAU, t = tracks[trackIndex];
      return [95 + Math.cos(a) * (64 + Math.sin(a * (trackIndex + 2)) * (2 + t.curve * .9)),
        61 + Math.sin(a) * (37 + Math.cos(a * (trackIndex + 1)) * (2 + t.hill * .55))];
    };
    map.beginPath(); for (let i = 0; i <= 180; i++) { const [x, y] = point(i / 180); i ? map.lineTo(x, y) : map.moveTo(x, y); }
    map.strokeStyle = '#ffffff18'; map.lineWidth = 9; map.stroke(); map.strokeStyle = tracks[trackIndex].second; map.lineWidth = 1.5; map.stroke();
    for (const r of drawField()) { if (!r.alive) continue; const [x, y] = point(mod(r.distance, LENGTH) / LENGTH); map.fillStyle = r.color; map.beginPath(); map.arc(x, y, r.nemesis || r.wing ? 4 : 2.5, 0, TAU); map.fill(); }
    const [x, y] = point(position / LENGTH); map.shadowColor = '#ddff46'; map.shadowBlur = 9; map.fillStyle = '#ddff46'; map.beginPath(); map.arc(x, y, 4, 0, TAU); map.fill(); map.shadowBlur = 0;
  }
  function drawStick() {
    const dx = clamp(gesture.x - gesture.originX, -STICK, STICK), dy = clamp(gesture.y - gesture.originY, -STICK, STICK);
    ctx.save(); ctx.globalAlpha = .55; ctx.lineWidth = 2;
    ctx.strokeStyle = gesture.boost ? '#ddff46' : gesture.brake ? '#ff4eb8' : '#4df8ff';
    ctx.beginPath(); ctx.arc(gesture.originX, gesture.originY, STICK, 0, TAU); ctx.stroke();
    ctx.globalAlpha = .8; ctx.fillStyle = ctx.strokeStyle; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(gesture.originX + dx, gesture.originY + dy, 18, 0, TAU); ctx.fill(); ctx.restore();
  }
  function render() {
    if (mode === 'dj' && dj) { renderDJ(); return; }
    if (mode === 'intro' && intro) { renderIntro(); return; }
    if (finale && (mode === 'final' || mode === 'disco')) { renderFinale(); return; }
    if (mode === 'timetunnel' && timeTunnel) { renderTimeTunnel(); return; }
    if (maze) { renderMaze(); return; }
    ctx.save();
    if (photo && photo.zoom !== 1) { ctx.translate(W / 2, H * .55); ctx.scale(photo.zoom, photo.zoom); ctx.translate(-W / 2, -H * .55); }
    if (shakeAmount() > .03 && (mode === 'racing' || mode === 'wrecked' || mode === 'invasion' || mode === 'respawning')) ctx.translate(Math.sin(time * 121) * shakeAmount() * 8, Math.cos(time * 93) * shakeAmount() * 5);
    // In a tube the whole picture turns with the ship, so the ship always stays at the bottom.
    // Banked curves lean it a little (zoomed in so no corner shows); a gravity flip turns it upside down.
    const roll = mode === 'menu' ? 0 : tubeRoll + bankRoll, flip = mode === 'menu' ? 0 : flipRoll;
    if (roll || flip) {
      ctx.fillStyle = '#05040f'; ctx.fillRect(0, 0, W, H); ctx.save();
      if (flip) { ctx.translate(W / 2, H / 2); ctx.rotate(flip); ctx.translate(-W / 2, -H / 2); }
      const zoom = 1 + 1.15 * Math.abs(Math.sin(bankRoll)) + .12 * Math.abs(Math.sin(flip));
      ctx.translate(W / 2, H * .45); ctx.rotate(roll); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H * .45);
    }
    const loopCam = photo ? null : loopCamera();
    if (loopCam !== null) drawLoopView(loopCam); else { background(); drawRoad(); drawLaserBeams(); drawCollapseChasm(); drawWarpFx(); if (strikes.length) drawBolts(); }
    if (roll || flip) ctx.restore();
    const isMenu = mode === 'menu';
    const m = machines[shipIndex];
    const shipX = isMenu ? W * .56 : W * .5 + steerVisual * 12 - (photo ? photo.x * W * .42 : 0) - finishPan * W * .42;
    const groundShipY = isMenu ? H * .73 : H * .79 + (photo ? photo.h * H * .12 : 0), shipY = groundShipY - jumpHeight;
    const shipSize = Math.min(W * (isMenu ? .085 : .074), isMenu ? 130 : 110);
    if (mutator('night') && !isMenu) drawNight(shipX, shipY);
    if (mode === 'racing') drawEscapeHole();
    if (mode === 'wrecked' && wreckBurst) drawExplosion(shipX, shipY, shipSize * .9, wreckBurst);
    else if (mode === 'respawning' || mode === 'blackhole' || (photo && photo.hideShip) || (time < raceInvulnUntil && Math.sin(time * 40) < 0)) { /* exploded / blinking / hidden for a photo */ }
    else {
      if (jumpHeight > 30 && mode === 'racing') {
        ctx.save(); ctx.globalAlpha = clamp(1 - jumpHeight / 420, .18, .7); ctx.fillStyle = m.color; ctx.shadowColor = m.color; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.ellipse(shipX, groundShipY + shipSize * .12, shipSize * (.52 + jumpHeight / 650), shipSize * .12, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      drawShip(shipX, shipY, shipSize, m.color, m.dark, isMenu ? -.12 : -steerVisual, true, false, jumpHeight > 75);
      if (mode === 'racing') { drawBeatRing(shipX, shipY, shipSize); drawFocus(shipX, shipY, shipSize); }
      if (isMenu) menuShipBox = { x: shipX, y: shipY, s: shipSize };
      if (!isMenu) { drawShipDamage(shipX, shipY, shipSize); drawPowerupAura(shipX, shipY, shipSize); drawRepairDrone(shipX, shipY, shipSize); }
    }
    if (boosting && mode === 'racing') {
      for (let i = 0; i < 45; i++) {
        const angle = random(i * 5) * TAU, progress = mod(time * (1.6 + random(i)) + random(i + 9), 1);
        const r = .22 + progress * .7, x = W * .5 + Math.cos(angle) * W * r, y = H * .45 + Math.sin(angle) * H * r;
        const length = 15 + progress * 100;
        ctx.globalAlpha = progress * .65; line(x, y, x + Math.cos(angle) * length, y + Math.sin(angle) * length, i % 2 ? '#ddff46' : '#5cfbff', 1 + progress * 2);
      }
      ctx.globalAlpha = 1;
      const glow = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); glow.addColorStop(0, '#6d29ff00'); glow.addColorStop(1, '#7644ff40'); ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    }
    for (const p of particles) { ctx.globalAlpha = Math.min(1, p.life * 3); line(p.x, p.y, p.x - p.vx * .03, p.y - p.vy * .03, p.color, 2); } ctx.globalAlpha = 1;
    drawWeather(); drawSlipstream(); if (tracks[trackIndex].underwater && mode !== 'menu') drawUnderwater(); if (tracks[trackIndex].fx && mode !== 'menu') drawTrackFx();
    if (hyperTime > 0 && mode !== 'menu') drawWarpOverlay();
    if (mode !== 'menu') drawCrashLayer();
    if (flashAmount(screenFlash) > .015) {
      const flash = ctx.createRadialGradient(W * .5, H * .62, 2, W * .5, H * .62, Math.max(W, H) * .72);
      flash.addColorStop(0, `rgba(255,246,205,${flashAmount(screenFlash) * .45})`);
      flash.addColorStop(.24, `rgba(255,55,153,${flashAmount(screenFlash) * .2})`); flash.addColorStop(1, '#ff3b9a00');
      ctx.fillStyle = flash; ctx.fillRect(0, 0, W, H);
    }
    drawPhotoFinish();
    if (gesture.id !== null && (mode === 'racing' || mode === 'countdown')) drawStick();
    if (mode === 'invasion' && finale) drawAlarm();
    if (blackHole && mode === 'blackhole') drawBlackHole(shipX, shipY, shipSize);
    if (catLeaps.length) drawCatLeaps();
    if (sceneShatter) drawSceneShatter();
    // A light scanline texture ties the entire scene together.
    ctx.fillStyle = '#05051b12'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    ctx.restore();
  }
  // Underwater circuit: light shafts from the surface, drifting bubbles that show the current, a blue tint.
  // The skies of the long circuits: northern lights, a ringed planet, a molten glow or a dust haze.
  function drawSkyFx(t) {
    ctx.save();
    if (t.fx === 'aurora') {
      ctx.globalCompositeOperation = 'lighter';
      ['90,255,170', '150,120,255', '80,220,255'].forEach((rgb, band) => {
        const top = i => H * (.06 + band * .055) + Math.sin(i * .33 + time * (.35 + band * .12) + band * 2) * H * .035 - playerX * 6;
        ctx.beginPath();
        for (let i = 0; i <= 32; i++) { const x = i / 32 * W; if (i) ctx.lineTo(x, top(i)); else ctx.moveTo(x, top(i)); }
        for (let i = 32; i >= 0; i--) ctx.lineTo(i / 32 * W, top(i) + H * (.08 + .035 * Math.sin(i * .21 + time * .3 + band)));
        const g = ctx.createLinearGradient(0, H * .03, 0, H * .34); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.45, `rgba(${rgb},.26)`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.fill();
      });
    }
    if (t.fx === 'planet') {
      const px = W * .24 - playerX * 20, py = H * .19, r = Math.min(W * .09, H * .14);
      const ring = (from, to) => { ctx.save(); ctx.translate(px, py); ctx.rotate(-.3); ctx.scale(1, .28); ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 1.9, 0, from, to); ctx.strokeStyle = '#ffd9f4aa'; ctx.lineWidth = r * .5; ctx.stroke(); ctx.restore(); };
      ring(Math.PI, TAU);
      const g = ctx.createRadialGradient(px - r * .4, py - r * .4, r * .1, px, py, r); g.addColorStop(0, '#a8e6ff'); g.addColorStop(.55, '#4058c8'); g.addColorStop(1, '#140c3c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
      ring(0, Math.PI);
    }
    if (t.fx === 'embers' || t.fx === 'sand') {
      const g = ctx.createLinearGradient(0, H * .3, 0, H * .55), c = t.fx === 'embers' ? '255,90,20' : '255,190,120';
      g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},${t.fx === 'embers' ? .35 : .22})`); ctx.fillStyle = g; ctx.fillRect(0, H * .3, W, H * .25);
    }
    ctx.restore();
  }
  // In front of the race: sand blown across the screen (with the crosswind warning) or embers rising from the forge.
  function drawTrackFx() {
    const t = tracks[trackIndex], n = lowFx() ? 18 : 46;
    ctx.save();
    if (t.fx === 'sand') {
      const push = Math.sin(distance / 9000);
      ctx.strokeStyle = 'rgba(255,214,160,.35)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < n; i++) {
        const k = mod(time * (.6 + random(i) * .6) + random(i + 9), 1), x = mod(random(i + 20) * W + push * k * W * .8, W), y = H * (.15 + random(i + 40) * .8), len = 20 + random(i + 60) * 40;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sign(push || 1) * len, y + len * .08); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(160,90,40,.1)'; ctx.fillRect(0, 0, W, H);
      if (Math.abs(push) > .5 && mode === 'racing') { ctx.fillStyle = t.edge; ctx.font = `bold ${Math.max(14, W * .022)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.globalAlpha = .55 + .25 * Math.sin(time * 6); ctx.fillText(push > 0 ? 'CROSSWIND ≫' : '≪ CROSSWIND', W / 2, H * .64); }
    }
    if (t.fx === 'embers') {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const k = mod(time * (.12 + random(i) * .18) + random(i + 3), 1), x = mod(random(i + 50) * W + Math.sin(time * 1.3 + i) * 14 - playerX * 30, W), y = H * (1.05 - k * 1.1);
        ctx.fillStyle = i % 3 ? `rgba(255,${120 + Math.floor(random(i + 5) * 100)},40,${.8 * (1 - k)})` : `rgba(255,230,120,${.9 * (1 - k)})`;
        ctx.beginPath(); ctx.arc(x, y, 1.2 + random(i + 7) * 2.4, 0, TAU); ctx.fill();
      }
    }
    if (t.fx === 'aurora' || t.fx === 'planet') {
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = t.fx === 'aurora' ? 'rgba(200,255,240,.5)' : 'rgba(220,230,255,.55)';
      for (let i = 0; i < n / 2; i++) {
        const k = mod(time * (.2 + random(i) * .3) + random(i + 3), 1), x = mod(random(i + 70) * W - playerX * 40 + (t.fx === 'aurora' ? Math.sin(time + i) * 10 : 0), W), y = t.fx === 'aurora' ? H * k : H * (.1 + random(i + 90) * .4);
        if (t.fx === 'aurora') { ctx.beginPath(); ctx.arc(x, y, 1 + random(i + 7) * 2, 0, TAU); ctx.fill(); } else { ctx.globalAlpha = .3 + .7 * Math.abs(Math.sin(time * 2 + i)); ctx.fillRect(x, y, 2, 2); }
      }
    }
    ctx.restore();
  }
  function drawUnderwater() {
    const t = tracks[trackIndex];
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x = W * (.1 + i * .17) + Math.sin(time * .3 + i) * W * .05, w = W * (.04 + (i % 3) * .02);
      const g = ctx.createLinearGradient(0, 0, 0, H * .7); g.addColorStop(0, 'rgba(160,240,255,.16)'); g.addColorStop(1, 'rgba(160,240,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w * 3, H * .7); ctx.lineTo(x - w * 1.5, H * .7); ctx.fill();
    }
    const push = Math.sin(distance / 9000), drift = push * W * .12;
    ctx.fillStyle = 'rgba(200,250,255,.5)';
    for (let i = 0; i < 40; i++) {
      const k = mod(time * (.15 + random(i) * .2) + random(i + 3), 1), x = mod(random(i + 50) * W + drift * k * 3 + Math.sin(time + i) * 8, W), y = H * (1 - k);
      ctx.beginPath(); ctx.arc(x, y, 1.5 + random(i + 7) * 3, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(0,40,70,.18)'; ctx.fillRect(0, 0, W, H);
    if (Math.abs(push) > .5 && mode === 'racing') { ctx.fillStyle = t.edge; ctx.font = `bold ${Math.max(14, W * .022)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.globalAlpha = .55 + .25 * Math.sin(time * 6); ctx.fillText(push > 0 ? 'CURRENT ≫' : '≪ CURRENT', W / 2, H * .64); }
    ctx.restore();
  }
  // Night mutator: darkness everywhere except the cone of the ship's headlights.
  function drawNight(x, y) {
    ctx.save();
    const g = ctx.createRadialGradient(x, y - H * .2, H * .04, x, y - H * .16, Math.max(W, H) * .62);
    g.addColorStop(0, 'rgba(3,2,14,0)'); g.addColorStop(.22, 'rgba(3,2,14,.5)'); g.addColorStop(.5, 'rgba(3,2,14,.93)'); g.addColorStop(1, 'rgba(3,2,14,.98)');
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .1; ctx.fillStyle = '#fff4c8';
    ctx.beginPath(); ctx.moveTo(x - W * .03, y - H * .02); ctx.lineTo(x - W * .32, H * .44); ctx.lineTo(x + W * .32, H * .44); ctx.lineTo(x + W * .03, y - H * .02); ctx.fill();
    ctx.restore();
  }
  function frame(now) {
    frameClock = now / 1000; pollGamepad();
    const dt = previousTime ? Math.min((now - previousTime) / 1000, .05) : 1 / 60; previousTime = now;
    // One broken frame must not freeze the game: log the error and keep the loop running.
    try { measureFps(dt); update(dt); render(); updateConfetti(dt); if (sharedPending) checkSharedTrack(); } catch (err) { recordError(err && err.message, `frame (${mode})`, err && err.stack); }
    requestAnimationFrame(frame);
  }
  // ==== Gamepad polling.
  // ---- Gamepad (standard mapping): stick/D-pad steer, A/RT accelerate, B/LT brake, X/RB laser, Y/LB boost,
  // START pause; in menus A starts / races again / resumes. Buttons are fed in as virtual keys.
  const PAD_KEYS = { ArrowUp: [0, 7], ArrowDown: [1, 6], KeyX: [2, 5], Space: [3, 4], KeyC: [10, 11], KeyQ: [8] };
  let padHeld = new Set(), padSteer = 0, padVert = 0, padFire = false, padPrev = {}, padSeen = false;
  function pollGamepad() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const pad = pads[0];
    if (!pad) { if (padHeld.size) { padHeld.forEach(k => keys.delete(k)); padHeld.clear(); } padSteer = 0; padVert = 0; padFire = false; return; }
    if (!padSeen) { padSeen = true; document.body.classList.add('gamepad'); showMessage('🎮 GAMEPAD CONNECTED', 1.4); }
    const pressed = i => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > .4));
    const edge = i => { const now = pressed(i), was = padPrev[i]; padPrev[i] = now; return now && !was; };
    const stick = pad.axes[0] || 0;
    padSteer = Math.abs(stick) > .18 ? clamp((stick - Math.sign(stick) * .18) / .7, -1, 1) : pressed(15) ? 1 : pressed(14) ? -1 : 0;
    const vert = pad.axes[1] || 0; padVert = Math.abs(vert) > .5 ? Math.sign(vert) : pressed(13) ? 1 : pressed(12) ? -1 : 0; // the black hole maze
    padFire = pressed(0) || pressed(2) || pressed(5);
    for (const [code, buttons] of Object.entries(PAD_KEYS)) {
      const on = buttons.some(pressed) && (mode === 'racing' || mode === 'countdown' || mode === 'final' || mode === 'respawning');
      if (on && !padHeld.has(code)) { padHeld.add(code); keys.add(code); } else if (!on && padHeld.has(code)) { padHeld.delete(code); keys.delete(code); }
    }
    const a = edge(0), start = edge(9);
    if ((a || start) && document.body.classList.contains('splash-open')) { startFromSplash(); return; }
    if (start && ['racing', 'countdown', 'paused', 'maze'].includes(mode)) pauseRace();
    if (a && !document.body.classList.contains('dialog-open')) {
      if (mode === 'menu') startRace(); else if (mode === 'paused') pauseRace();
      else if (mode === 'finished' || (finale && finale.resultsShown)) raceAgain();
    } else if (a && !$('health-screen').classList.contains('hidden')) $('health-accept').click();
  }
  // ==== Keyboard, buttons and touch gestures.
  const keys = new Set();
  // Touch gestures: a floating stick anywhere on the track. Drag sideways to steer, slide up to boost,
  // slide down to brake, tap (or touch with a second finger) to fire. Holding a finger accelerates.
  const gesture = { id: null, originX: 0, originY: 0, x: 0, y: 0, startTime: 0, moved: false, steer: 0, accel: false, brake: false, boost: false, fire: false, fireQueued: false, extra: new Set() };
  let hintTime = 0;
  const STICK = 64, DEADZONE = 7, VERTICAL = 42;
  function resetGesture() { gesture.id = null; gesture.steer = 0; gesture.accel = gesture.brake = gesture.boost = gesture.fire = gesture.fireQueued = false; gesture.extra.clear(); }
  $('start').addEventListener('click', startRace); $('again').addEventListener('click', raceAgain);
  $('pause').addEventListener('click', pauseRace); $('resume').addEventListener('click', pauseRace);
  $('quit').addEventListener('click', garage); $('garage').addEventListener('click', garage);
  $('prev-track').addEventListener('click', () => selectTrack(-1)); $('next-track').addEventListener('click', () => selectTrack(1));
  document.querySelectorAll('[data-ship]').forEach(button => button.addEventListener('click', () => selectShip(Number(button.dataset.ship))));
  renderShips(); window.morbidShips = { select: selectShip };
  $('music-toggle').addEventListener('click', toggleMusic);
  $('sound').addEventListener('click', toggleMute);
  audio.addEventListener('play', updateMusic); audio.addEventListener('pause', updateMusic);
  audio.addEventListener('error', () => { $('music-status').textContent = 'SOUNDTRACK / FILE UNAVAILABLE'; });
  $('fullscreen').addEventListener('click', async () => {
    try { if (fullscreenElement()) await exitFullscreen(); else await enterFullscreen(); } catch { /* Fullscreen may be unavailable in embedded browsers. */ }
  });
  // No fullscreen API (iPhone Safari) or already running as an installed app: the button would do nothing.
  if (nativeApp || !fullscreenAvailable() || (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) || /** @type {any} */ (navigator).standalone) $('fullscreen').classList.add('hidden');
  window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code) && event.target.tagName !== 'BUTTON') event.preventDefault();
    if (!event.repeat) {
      if (event.code === 'Enter' && !['BUTTON', 'A'].includes(event.target.tagName) && !document.body.classList.contains('dialog-open')) { if (mode === 'menu') startRace(); else if (mode === 'finished' || (finale && finale.resultsShown)) raceAgain(); else if (mode === 'paused') pauseRace(); }
      if (event.code === 'Escape' || event.code === 'KeyP') pauseRace();
      if (event.code === 'KeyM') toggleMute();
    }
    if (mode === 'racing' || mode === 'countdown' || mode === 'final' || mode === 'maze') {
      if (event.code === 'Space') { event.preventDefault(); if (event.target.tagName === 'BUTTON') event.target.blur(); }
      keys.add(event.code);
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); resetGesture(); if (mode === 'racing' || mode === 'countdown' || mode === 'maze') pauseRace(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && (mode === 'racing' || mode === 'countdown' || mode === 'maze')) pauseRace(); else if (!document.hidden) wakeAudio(); });
  // iOS suspends ("interrupts") the audio context for calls, Siri or app switches; the next touch brings the sound back.
  window.addEventListener('pointerdown', wakeAudio, { capture: true, passive: true });
  window.addEventListener('keydown', wakeAudio, { capture: true, passive: true });
  document.querySelectorAll('[data-key]').forEach(button => {
    button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(/** @type {PointerEvent} */ (event).pointerId); keys.add(button.dataset.key); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => keys.delete(button.dataset.key));
  });
  const gestureActive = () => mode === 'racing' || mode === 'countdown' || mode === 'final' || mode === 'maze';
  function updateGesture() {
    let dx = gesture.x - gesture.originX, dy = gesture.y - gesture.originY;
    // Float the origin behind the finger so reversing direction responds instantly.
    if (Math.abs(dx) > STICK) { gesture.originX += dx - Math.sign(dx) * STICK; dx = Math.sign(dx) * STICK; }
    if (Math.abs(dy) > STICK) { gesture.originY += dy - Math.sign(dy) * STICK; dy = Math.sign(dy) * STICK; }
    if (Math.hypot(dx, dy) > 14) gesture.moved = true;
    gesture.steer = gyroActive() || Math.abs(dx) < DEADZONE ? 0 : clamp((dx - Math.sign(dx) * DEADZONE) / (STICK * .7 - DEADZONE), -1, 1);
    gesture.boost = dy < -VERTICAL; gesture.brake = dy > VERTICAL; gesture.accel = !gesture.brake;
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' || !gestureActive()) return;
    event.preventDefault();
    try { canvas.setPointerCapture(event.pointerId); } catch { /* Synthetic pointers cannot be captured. */ }
    if (gesture.id === null) {
      Object.assign(gesture, { id: event.pointerId, originX: event.clientX, originY: event.clientY, x: event.clientX, y: event.clientY, startTime: performance.now(), moved: false });
      updateGesture();
    } else { gesture.extra.add(event.pointerId); if (mode === 'racing' || mode === 'final') gesture.fireQueued = true; }
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== gesture.id) return;
    event.preventDefault(); gesture.x = event.clientX; gesture.y = event.clientY; updateGesture();
  });
  function endGesture(event) {
    if (gesture.extra.delete(event.pointerId)) return;
    if (event.pointerId !== gesture.id) return;
    const tap = !gesture.moved && performance.now() - gesture.startTime < 260;
    const extra = new Set(gesture.extra); resetGesture(); gesture.extra = extra;
    if (tap && (mode === 'racing' || mode === 'final')) gesture.fireQueued = true;
  }
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, endGesture);
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  // ==== Settings wiring, stats/profile transfer, health warning, changelog, easter egg.
  document.querySelectorAll('[data-steer]').forEach(button => button.addEventListener('click', async () => {
    if (button.dataset.steer === 'gyro') {
      setupNote('ASKING FOR MOTION SENSOR ACCESS…');
      if (!await enableGyro()) { settings.steering = 'touch'; setupNote('GYRO NOT AVAILABLE — USING TOUCH'); renderSettings(); return; }
      setupNote('GYRO ON — HOLD YOUR DEVICE NEUTRAL WHEN THE RACE STARTS');
    } else setupNote('DRAG ON THE TRACK TO STEER');
    settings.steering = button.dataset.steer; saveSettings(); renderSettings();
  }));
  document.querySelectorAll('[data-mutator]').forEach(button => button.addEventListener('click', () => toggleMutator(button.dataset.mutator)));
  renderMutators(); window.morbidMutators = { toggle: toggleMutator };
  document.querySelectorAll('[data-setting]').forEach(button => button.addEventListener('click', () => setSetting(button.dataset.setting, button.dataset.value)));
  settingHooks.gameMode = () => renderGameMode();
  renderGameMode(); renderDaily();
  // ---- Statistics and profile transfer (a copy-paste code, no server needed).
  function renderStats() {
    const s = profile.stats, fav = Object.entries(s.perTrack || {}).sort((a, b) => b[1] - a[1])[0];
    const hours = Math.floor((s.seconds || 0) / 3600), mins = Math.floor((s.seconds || 0) % 3600 / 60);
    const rows = [
      ['RACES', s.races || 0], ['WINS', s.wins || 0], ['PODIUMS', s.podiums || 0], ['DISTANCE', `${Math.round(s.km || 0).toLocaleString()} KM`],
      ['PLAY TIME', `${hours}H ${String(mins).padStart(2, '0')}M`], ['FAVOURITE', fav ? tracks[fav[0]].name : '—'],
      ['RIVALS DESTROYED', s.rivals || 0], ['UFOs SHOT DOWN', s.ufos || 0], ['CATS POPPED', s.cats || 0], ['BOSSES DEFEATED', s.bosses || 0],
      ['ENDLESS RECORD', `${s.endlessBest || 0} WAVES`], ['DAILY STREAK', `${profile.daily.streak || 0} DAYS`],
      ['PILOT LEVEL', `${profile.level || 1} · ${rankOf(profile.level || 1)}`], ['CREDIT BONUS', `+${Math.round((levelBonus() - 1) * 100)} %`],
      ['DATA CHIPS', `${chipTotal()}/${CHIP_TOTAL}`], ['FEUDS SETTLED', NEMESES.reduce((sum, n) => sum + feudOf(n.id).won, 0)],
      ['TROPHIES', `${Object.keys(profile.achievements).length}/${ACHIEVEMENTS.length}`], ['CREDITS', `${profile.credits} CR`],
    ];
    $('stats-list').innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    renderRivalTrophies(); renderDataLog();
    $('profile-code').value = ''; $('profile-note').textContent = ''; renderErrorLog();
  }
  const exportCode = () => 'MR1-' + btoa(unescape(encodeURIComponent(JSON.stringify({ profile, settings, best: Object.fromEntries(tracks.map((_, i) => { try { return [i, localStorage.getItem(trackBestKey(i))]; } catch { return [i, null]; } })), mirrorBest: Object.fromEntries(tracks.map((_, i) => [i, mirrorBest(i) || null])) }))));
  function importCode(code) {
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/^MR1-/, '')))));
      if (!data || typeof data.profile !== 'object') throw new Error('bad');
      localStorage.setItem(PROFILE_KEY, JSON.stringify(data.profile));
      if (data.settings) localStorage.setItem(SETTINGS_KEY, JSON.stringify(data.settings));
      for (const [i, v] of Object.entries(data.best || {})) if (v) { if (tracks[Number(i)]) localStorage.setItem(trackBestKey(Number(i)), v); }
      for (const [i, v] of Object.entries(data.mirrorBest || {})) if (v && tracks[Number(i)]) localStorage.setItem(trackBestKey(Number(i)) + '-mirror', String(v));
      return true;
    } catch { return false; }
  }
  $('open-stats').addEventListener('click', () => { renderStats(); openDialog('stats-screen'); });
  $('profile-export').addEventListener('click', async () => {
    const code = exportCode(); $('profile-code').value = code;
    try { await navigator.clipboard.writeText(code); $('profile-note').textContent = 'CODE COPIED — PASTE IT ON YOUR OTHER DEVICE.'; } catch { $('profile-note').textContent = 'COPY THE CODE BELOW AND PASTE IT ON YOUR OTHER DEVICE.'; }
  });
  $('profile-import').addEventListener('click', () => {
    if (!$('profile-code').value.trim()) { $('profile-note').textContent = 'PASTE A PROFILE CODE INTO THE BOX FIRST.'; return; }
    if (importCode($('profile-code').value)) { $('profile-note').textContent = 'PROFILE IMPORTED — RESTARTING…'; setTimeout(() => location.reload(), 700); }
    else $('profile-note').textContent = 'THAT CODE DOES NOT LOOK RIGHT. CHECK IT AND TRY AGAIN.';
  });
  window.morbidProfile = { exportCode, importCode };
  $('tutorial-skip').addEventListener('click', () => endTutorial(true));
  $('tutorial-replay').addEventListener('click', () => { profile.tutorialDone = false; saveProfile(); setupNote('THE TUTORIAL RUNS IN YOUR NEXT GRAND PRIX'); });
  $('daily-go').addEventListener('click', () => { const d = dailyChallenge(); if (gameMode() !== 'race') setSetting('gameMode', 'race'); selectTrack(d.track - trackIndex); });
  settingHooks.difficulty = () => setupNote(`DIFFICULTY: ${diff().name} · ${diff().lives > 0 ? '+1 LIFE, ' : diff().lives < 0 ? '-1 LIFE, ' : ''}${Math.round(diff().credits * 100)}% CREDITS`);
  window.morbidSettings = { set: setSetting, get: () => settings };
  document.querySelectorAll('[data-haptics]').forEach(button => button.addEventListener('click', () => {
    settings.haptics = button.dataset.haptics === 'on'; saveSettings(); renderSettings();
    const buzzes = canVibrate();
    if (settings.haptics && buzzes) try { vibrate([40, 40, 80]); } catch { /* ignore */ }
    setupNote(settings.haptics ? (buzzes ? 'VIBRATION ON' : 'THIS DEVICE CANNOT VIBRATE FROM THE WEB') : 'VIBRATION OFF');
  }));
  document.querySelectorAll('[data-screen]').forEach(button => button.addEventListener('click', () => {
    settings.screen = button.dataset.screen; saveSettings(); renderSettings(); applyScreenSetting(true);
    setupNote(`SCREEN: ${settings.screen.toUpperCase()}`);
  }));
  $('rotate-switch').addEventListener('click', () => { settings.screen = settings.screen === 'portrait' ? 'landscape' : 'portrait'; saveSettings(); renderSettings(); });
  window.matchMedia?.('(orientation: landscape)').addEventListener?.('change', () => setTimeout(checkOrientation, 50));
  // A remembered gyro choice needs the sensor again; iOS will re-ask on the next tap of GYRO.
  if (settings.steering === 'gyro') enableGyro().then(ok => { if (!ok && typeof /** @type {any} */ (window.DeviceOrientationEvent)?.requestPermission !== 'function') { settings.steering = 'touch'; renderSettings(); } });
  renderSettings();
  renderLock();
  // ---- Home screen dialogs: settings and changelog.
  function openDialog(id) { $(id).classList.remove('hidden'); document.body.classList.add('dialog-open'); }
  function closeDialogs() { ['settings-screen', 'mixer-screen', 'changelog-screen', 'shop-screen', 'trophy-screen', 'stats-screen', 'story-screen', 'missions-screen', 'builder-screen', 'ending-screen', 'tour-screen', 'license-screen', 'workshop-screen', 'bounty-screen', 'bet-screen', 'talent-screen', 'sponsor-screen'].forEach(id => $(id).classList.add('hidden')); if ($('health-screen').classList.contains('hidden')) document.body.classList.remove('dialog-open'); }
  // Before a cutscene or the club plays, nothing may stay open over it: dialogs, results, pause menu, cup table.
  function closeForVideo() { closeDialogs(); ['results', 'pause-screen', 'cup-standings', 'story-new'].forEach(id => { const e = $(id); if (e) e.classList.add('hidden'); }); if ($('health-screen').classList.contains('hidden')) document.body.classList.remove('dialog-open'); }
  // Health warning: shown on every visit (not again after an in-app update reload within the same session).
  let healthSeen = false;
  try { healthSeen = sessionStorage.getItem('morbid-health-ok') === '1'; } catch { /* show it */ }
  function showHealthWarning() { $('health-screen').classList.remove('hidden'); document.body.classList.add('dialog-open', 'health-open'); }
  // ---- Start-up: a loading bar while the first Morbid Fingers song downloads, then PRESS START (browsers only play
  // sound after a tap). The tap starts the song, the robot announces the game and MORBID RACERS races into view over
  // the track; then the health warning. Not again after an in-app update reload within the same session.
  const splash = { active: !healthSeen, ready: false, started: false, at: 0, said: false, hidden: false, welcomeOut: false, done: false };
  if (splash.active) { document.body.classList.add('dialog-open', 'splash-open'); if ($('splash-song')) $('splash-song').textContent = `♫ MORBID FINGERS — ${SONGS[songIndex].title}`; }
  else { $('splash').classList.add('hidden'); }
  function updateSplash() {
    if (!splash.active || splash.done) return;
    if (splash.started) {
      // The announcer's clip is decoded once the audio starts: wait for it briefly, else the system voice says it.
      const t = time - splash.at;
      if (!splash.said && (voiceBuffers.has('title') || t > 1.5)) { splash.said = true; robotSay('Morbid Racers', 'title'); }
      if (t > .7 && !splash.hidden) { splash.hidden = true; $('splash').classList.add('hidden'); }
      if (t > 4.3 && !splash.welcomeOut) { splash.welcomeOut = true; $('welcome').classList.add('out'); document.body.classList.remove('welcoming'); showHealthWarning(); }
      if (t > 5.2) { splash.done = true; $('welcome').classList.add('hidden'); }
      return;
    }
    const ready = downloadsReady(), pct = ready ? 100 : Math.min(99, Math.round(bootProgress() * 100));
    $('splash-fill').style.width = `${pct}%`; $('splash-pct').textContent = `${pct}%`;
    if (ready && !splash.ready) {
      splash.ready = true; $('splash-text').textContent = 'SYSTEM READY';
      $('splash-start').classList.remove('hidden'); try { $('splash-start').focus(); } catch { /* not focusable yet */ }
    }
  }
  function startFromSplash() {
    if (!splash.active || splash.started || !splash.ready) return;
    splash.started = true; splash.at = time; playMusic();
    document.body.classList.remove('splash-open', 'dialog-open'); document.body.classList.add('welcoming');
    $('splash').classList.add('out'); $('welcome').classList.remove('hidden');
  }
  $('splash-start').addEventListener('click', startFromSplash);
  $('health-accept').addEventListener('click', () => {
    $('health-screen').classList.add('hidden'); document.body.classList.remove('dialog-open', 'health-open');
    try { sessionStorage.setItem('morbid-health-ok', '1'); } catch { /* ignore */ }
  });
  const escapeHtml = text => text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // Minimal renderer for the semantic-release CHANGELOG.md (headings, bullet lists, links reduced to text).
  function renderChangelog(markdown) {
    const html = [];
    let list = false;
    for (const raw of markdown.split('\n')) {
      const line = raw.replace(/\s*\(\[[0-9a-f]{7,}\]\([^)]*\)\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
      const item = /^[*-]\s+(.*)/.exec(line), heading = /^(#{1,3})\s+(.*)/.exec(line);
      if (!item && list) { html.push('</ul>'); list = false; }
      if (heading) {
        if (heading[2] === 'Changelog') continue;
        const level = heading[1].length < 3 ? 'h3' : 'h4';
        html.push(`<${level}>${escapeHtml(heading[2])}</${level}>`);
      } else if (item) { if (!list) { html.push('<ul>'); list = true; } html.push(`<li>${escapeHtml(item[1])}</li>`); }
    }
    if (list) html.push('</ul>');
    return html.join('') || '<p>No changes recorded yet.</p>';
  }
  async function showChangelog() {
    openDialog('changelog-screen'); $('changelog-body').innerHTML = '<p>LOADING…</p>';
    try {
      const response = await fetch('CHANGELOG.md', { cache: 'no-cache' });
      if (!response.ok) throw new Error(String(response.status));
      $('changelog-body').innerHTML = renderChangelog(await response.text());
    } catch { $('changelog-body').innerHTML = '<p>The changelog is not available offline yet.</p>'; }
  }
  $('open-settings').addEventListener('click', () => openDialog('settings-screen'));
  $('open-changelog').addEventListener('click', showChangelog);
  document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', closeDialogs));
  window.addEventListener('keydown', event => { if (event.code === 'Escape' && document.body.classList.contains('dialog-open')) closeDialogs(); });
  // Easter egg: tap the big MORBID RACERS title 5 times quickly (or type B-O-S-S on the start screen)
  // to skip the race and go straight to the invasion; the number of bosses follows the selected circuit.
  let eggTaps = [], eggTyped = '';
  function startEndless() { endlessRun = true; trialRun = false; bossRush(true); }
  function bossRush(endless = false) {
    if (!endless) { unlockAchievement('egg'); endlessRun = false; }
    eggTaps = []; eggTyped = '';
    setupAudio(); primeSpeech();
    $('menu').classList.add('hidden'); $('hud').classList.add('hidden');
    document.body.classList.add('racing'); document.body.classList.remove('paused');
    rivals = []; ufos = []; bombs = []; shield = 100; lives = startLives(); raceEarned = 0;
    startInvasion();
  }
  $('title-egg').addEventListener('click', () => {
    if (mode !== 'menu' || document.body.classList.contains('dialog-open')) return;
    eggTaps = eggTaps.filter(t => Date.now() - t < 2500); eggTaps.push(Date.now());
    const title = $('title-egg'); title.classList.remove('egg-tap'); void title.offsetWidth; title.classList.add('egg-tap');
    playToneSweep(300 + eggTaps.length * 180, 400 + eggTaps.length * 220, .08, 'square', .03);
    if (eggTaps.length >= 5) bossRush();
  });
  window.addEventListener('keydown', event => {
    if (mode !== 'menu' || !/^Key[A-Z]$/.test(event.code)) return;
    eggTyped = (eggTyped + event.code.slice(3)).slice(-4);
    if (eggTyped === 'BOSS') bossRush();
  });
  // ---- Story: one comic chapter per circuit, unlocked together with the circuit.
  const STORY = [
    { title: "THE SIGNAL", panels: [{ art: "🌃📡", text: "2097. Night City never sleeps — and tonight the sky is humming." }, { art: "🛸📺", text: "A signal hijacks every screen: “EARTHLINGS. ENTERTAIN US.”" }, { art: "🏁🔥", text: "The Grand Prix goes on. If they want a show, we give them speed." }] },
    { title: "FIRST CONTACT", panels: [{ art: "☀️🛸", text: "The saucers follow the race to the solar fields. They drop gifts: bombs." }, { art: "🐱✨", text: "Someone keeps beaming cats onto the track. Nobody knows why." }, { art: "💬😈", text: "VEX: “Aliens or not — first place is mine.”" }] },
    { title: "THE MOTHERSHIP", panels: [{ art: "🌌🛸", text: "Over the ion seas a shadow swallows the stars. The mothership is here." }, { art: "📡🎯", text: "Mission control: “Down ten saucers and it shows itself. Then shoot it!”" }, { art: "⚡🙌", text: "Your laser cells hum. The crowd goes wild." }] },
    { title: "SYSTEM GLITCH", panels: [{ art: "🏙️⚠️", text: "The aliens hack the city grid. Drones and laser gates rise from the road." }, { art: "🤖💬", text: "NULL-9 laughs: “I helped them. Faster tracks, better ratings.”" }, { art: "✦🚀", text: "Your mechanic whispers a trick: star gates. Light speed, ten seconds." }] },
    { title: "COLD FRONT", panels: [{ art: "❄️🏔️", text: "They freeze the canyon. Grip is gone, the margins are zero." }, { art: "🛸💬", text: "The signal again: “YOUR SPECIES IS… AMUSING. CONTINUE.”" }, { art: "🔥💪", text: "KRONOS: “Amusing? Let's see how they like losing.”" }] },
    { title: "GRAVITY WARS", panels: [{ art: "🕳️🌙", text: "Beyond the moon, gravity bends. The track pulls you sideways." }, { art: "👁️🌑", text: "Something huge watches from the void. A cyclops? A commander?" }, { art: "🏁👀", text: "Only a winner gets close enough to find out." }] },
    { title: "NO BRAKES", panels: [{ art: "🔴🌪️", text: "Plasma storms. Laser gates. The aliens raise the stakes." }, { art: "💬😎", text: "BLAZE: “Whoever wins here gets the invitation. It's mine.”" }, { art: "🎟️🌌", text: "The invitation: a seat at the final fight above the galaxy." }] },
    { title: "THE LAST LINE", panels: [{ art: "🌀⚫", text: "The singularity. The final, impossible line." }, { art: "👾👾", text: "Win, and the invasion comes for you. Bosses wait in the dark." }, { art: "🪩💃", text: "And if you beat them too… the whole galaxy will dance." }] },
    { title: "THE DEEP", panels: [{ art: "🌊🕳️", text: "Below the singularity, the track dives into an ocean nobody has charted." }, { art: "🪼⚡", text: "Glowing jellyfish drift across the line. One touch and your hull sparks." }, { art: "🫧🏁", text: "The currents pull you sideways. Ride them — and the deep is yours." }] },
    { title: "GLASS DESERT", panels: [{ art: "🏜️🛸", text: "The deep spits you out into a desert of melted glass. The saucers hide in the dust." }, { art: "🌪️💨", text: "Sandstorms blow across the track. Lean into the wind or it throws you off the line." }, { art: "🌅🏁", text: "Out here the laps are long. Only the patient ones reach the mirage at the end." }] },
    { title: "POLAR NIGHT", panels: [{ art: "🌌❄️", text: "At the top of the world the sky is on fire — green, violet, silent." }, { art: "🧊😬", text: "Black ice. Your ship slides like a puck. Brake early, steer softly." }, { art: "📡👽", text: "Under the northern lights the aliens are listening. Something big is coming." }] },
    { title: "THE FORGE", panels: [{ art: "🌋🏭", text: "Deep inside the planet the aliens forge their war fleet in rivers of steel." }, { art: "🔥⚡", text: "Embers rain down, laser gates hum. Every lap is hotter than the last." }, { art: "🛠️💥", text: "Win here and their factory goes cold. They will not forget your name." }] },
    { title: "STARLINE", panels: [{ art: "🪐🛣️", text: "The last road is not on any planet. It circles the whole system." }, { art: "🌠🏎️", text: "The longest lap ever raced. Thirty pilots, one starline, no way back." }, { art: "👑✨", text: "Finish first and the stars will know who rules the race." }] },
  ];
  let storyChapter = 0;
  const storyUnlocked = () => Math.min(STORY.length, profile.unlocked || 1);
  const storyUnseen = () => STORY.slice(0, storyUnlocked()).some((_, i) => !(profile.storySeen || []).includes(i));
  function renderStoryButton() { const b = $('open-story'); if (b) b.classList.toggle('new', storyUnseen()); }
  function openStory(chapter = 0) {
    storyChapter = clamp(chapter, 0, storyUnlocked() - 1); renderStory(); openDialog('story-screen');
  }
  function renderStory() {
    const c = STORY[storyChapter];
    profile.storySeen = [...new Set([...(profile.storySeen || []), storyChapter])]; saveProfile(); renderStoryButton();
    $('story-chapter').textContent = `CHAPTER ${storyChapter + 1} / ${STORY.length}  ·  ${tracks[storyChapter].name}`;
    $('story-title').textContent = c.title;
    $('story-panels').innerHTML = c.panels.map((p, i) => `<figure class="comic-panel" style="--tilt:${[-1.2, .8, -.5][i]}deg"><div class="comic-art">${p.art}</div><figcaption>${escapeHtml(p.text)}</figcaption></figure>`).join('');
    $('story-prev').disabled = storyChapter === 0; $('story-next').disabled = storyChapter >= storyUnlocked() - 1;
    $('story-locked').textContent = storyUnlocked() < STORY.length ? `🔒 ${STORY.length - storyUnlocked()} MORE CHAPTERS — UNLOCK CIRCUITS TO READ ON` : '';
  }
  $('open-story').addEventListener('click', () => openStory(Math.max(0, storyUnlocked() - 1)));
  $('story-prev').addEventListener('click', () => { storyChapter = Math.max(0, storyChapter - 1); renderStory(); });
  $('story-next').addEventListener('click', () => { storyChapter = Math.min(storyUnlocked() - 1, storyChapter + 1); renderStory(); });
  $('story-new').addEventListener('click', () => openStory(storyUnlocked() - 1));
  renderStoryButton(); renderPilot(); window.morbidStory = { open: openStory };
  $('open-missions').addEventListener('click', () => { renderMissions(); openDialog('missions-screen'); });
  renderMissionsButton(); window.morbidMissions = { list: () => weeklyMissions().map(m => ({ id: m.id, target: m.target })), week: weekKey };
  // ---- Error log on the stats page.
  function renderErrorLog() {
    const list = readErrors(), n = list.reduce((sum, e) => sum + (e.count || 1), 0);
    if ($('error-count')) $('error-count').textContent = n ? `${n} ${n === 1 ? 'ERROR' : 'ERRORS'} RECORDED` : 'NO ERRORS RECORDED';
    if ($('error-copy')) $('error-copy').disabled = !n; if ($('error-clear')) $('error-clear').disabled = !n;
  }
  function errorReport() {
    const lines = [`Morbid Racers ${($('app-version') && $('app-version').textContent) || 'dev'} — error report ${new Date().toISOString()}`,
      `Device: ${navigator.userAgent || '?'} · screen ${typeof screen !== 'undefined' ? `${screen.width}x${screen.height}` : '?'} · window ${innerWidth}x${innerHeight}`,
      `Settings: lang ${settings.lang}, perf ${settings.perf}${settings.perfAuto ? ' (auto low)' : ''}, steering ${settings.steering}, screen ${settings.screen}`, ''];
    for (const e of readErrors()) lines.push(`[${e.at}${e.count > 1 ? ` · ${e.count}x, last ${e.last}` : ''}] ${e.message}${e.where ? ` @ ${e.where}` : ''}`, ...(e.stack ? [e.stack, ''] : ['']));
    return lines.join('\n');
  }
  $('error-copy').addEventListener('click', async () => {
    const text = errorReport(); $('error-report').value = text; $('error-report').classList.remove('hidden');
    try { await navigator.clipboard.writeText(text); $('error-count').textContent = 'REPORT COPIED — PASTE IT INTO A MESSAGE'; } catch { $('error-report').select && $('error-report').select(); }
  });
  $('error-clear').addEventListener('click', () => { try { localStorage.removeItem(ERROR_KEY); } catch { /* ignore */ } $('error-report').classList.add('hidden'); renderErrorLog(); });
  renderErrorLog(); window.morbidErrors = { report: errorReport, list: readErrors };
  // ==== Track builder: paint pieces into 12 slots, see the shape, race it, share it as a link (the layout is in the link).
  let builderPick = '1';
  const CUSTOM_KEY = 'morbid-custom-track';
  function builderTrack() {
    if (!customTrack) { try { customTrack = decodeTrack(localStorage.getItem(CUSTOM_KEY)); } catch { customTrack = null; } }
    if (!customTrack) customTrack = { theme: Math.max(0, Math.min(trackIndex, (profile.unlocked || 1) - 1)), slots: normaliseSlots('0120375a-640') };
    return customTrack;
  }
  function saveBuilder() { try { localStorage.setItem(CUSTOM_KEY, encodeTrack(builderTrack())); } catch { /* private mode */ } }
  function paintSlot(i, id) {
    const c = builderTrack(), chars = c.slots.split('');
    if (i < 0 || i >= BUILDER_SLOTS) return false;
    if (chars[i] === '-') i--; // painting over the second half of a two-slot piece replaces the whole piece
    if (pieceById(chars[i]).special === 2) chars[i + 1] = '0';
    if (pieceById(id).special === 2 && chars[i + 1] && pieceById(chars[i + 1]).special === 2) chars[i + 2] = '0';
    if (pieceById(id).once) chars.forEach((x, j) => { if (x === id) { chars[j] = '0'; if (chars[j + 1] === '-') chars[j + 1] = '0'; } });
    chars[i] = id; if (pieceById(id).special === 2 && i + 1 < BUILDER_SLOTS) chars[i + 1] = '-';
    const before = c.slots; c.slots = normaliseSlots(chars.join('')); saveBuilder(); renderBuilder();
    if (c.slots[i] !== id) builderNote(i === 0 ? 'THE START NEEDS A PLAIN PIECE' : 'NO ROOM FOR THAT PIECE HERE');
    return c.slots !== before;
  }
  function randomTrack() {
    const pool = '11223344556677889abcde', chars = ['0'];
    for (let i = 1; i < BUILDER_SLOTS; i++) chars.push(pool[Math.floor(Math.random() * pool.length)]);
    builderTrack().slots = normaliseSlots(chars.join('')); saveBuilder(); renderBuilder(); builderNote('');
  }
  function builderNote(text) { $('builder-note').textContent = text; }
  function renderBuilder() {
    const c = builderTrack(), slots = c.slots.split('');
    $('builder-theme').textContent = tracks[c.theme].name;
    $('builder-slots').innerHTML = slots.map((id, i) => {
      const p = pieceById(id === '-' ? slots[i - 1] : id), cont = id === '-';
      return `<button class="builder-slot${p.special ? ' special' : ''}${cont ? ' cont' : ''}" type="button" data-slot="${i}"><small>${i + 1}</small><i>${cont ? '↳' : p.icon}</i><span>${p.name}</span></button>`;
    }).join('');
    $('builder-pieces').innerHTML = PIECES.map(p => `<button class="builder-piece${p.id === builderPick ? ' selected' : ''}" type="button" data-piece="${p.id}"><i>${p.icon}</i><span>${p.name}</span></button>`).join('');
    drawBuilderMap();
  }
  // The preview: the circuit seen from above (heading integrated along the curves); tubes, looping and forks marked.
  function drawBuilderMap() {
    const cv = $('builder-map'); if (!cv || typeof cv.getContext !== 'function') return;
    const g = cv.getContext('2d'); if (!g || typeof g.beginPath !== 'function') return;
    const c = builderTrack(), shape = customShape(c.slots, 1, 1), pts = [];
    let x = 0, y = 0, a = -Math.PI / 2;
    for (let i = 0; i < COUNT; i += 3) { pts.push([x, y, c.slots[Math.floor(i / SLOT_LEN)], i]); a += shape.curve[i] * 3 * TAU * .6 / SLOT_LEN; x += Math.cos(a); y += Math.sin(a); }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), w = cv.width, h = cv.height;
    const sc = Math.min((w - 40) / Math.max(1, Math.max(...xs) - Math.min(...xs)), (h - 40) / Math.max(1, Math.max(...ys) - Math.min(...ys)));
    const ox = w / 2 - (Math.max(...xs) + Math.min(...xs)) / 2 * sc, oy = h / 2 - (Math.max(...ys) + Math.min(...ys)) / 2 * sc, P = p => [ox + p[0] * sc, oy + p[1] * sc];
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      const id = pts[i][2] === '-' ? c.slots[Math.floor(pts[i][3] / SLOT_LEN) - 1] : pts[i][2], [x0, y0] = P(pts[i - 1]), [x1, y1] = P(pts[i]);
      const tube = id === '7' || id === '8', fork = id === 'a', loop = id === '9', event = { b: '#ff7a2a', c: '#b9a7d8', d: '#7dfcff', e: '#ff2a6d' }[id];
      g.strokeStyle = tube ? (id === '8' ? '#ff4eb8' : '#4df8ff') : fork ? '#ffd23f' : loop ? '#ddff46' : event || '#e6e0f5'; g.lineWidth = tube ? 9 : event ? 7 : 5;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    const at = i => P(pts[Math.floor(i / 3)]);
    [...c.slots].forEach((id, i) => {
      if (id === '9') { const [lx, ly] = at(i * SLOT_LEN + 60); g.strokeStyle = '#ddff46'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 12, 0, TAU); g.stroke(); }
      if (id === 'a') { const [fx, fy] = at(i * SLOT_LEN + 100); g.fillStyle = '#ffd23f'; g.font = 'bold 16px monospace'; g.fillText('Y', fx + 8, fy - 8); }
    });
    const [sx, sy] = P(pts[0]); g.fillStyle = '#ffffff'; g.fillRect(sx - 8, sy - 3, 16, 6); g.fillStyle = '#16131f'; g.fillRect(sx - 8, sy - 3, 4, 3); g.fillRect(sx, sy - 3, 4, 3); g.fillRect(sx - 4, sy, 4, 3); g.fillRect(sx + 4, sy, 4, 3);
  }
  function openBuilder(note) { if (customTrack && customTrack.weekly) customTrack = null; builderTrack(); renderBuilder(); builderNote(note || ''); openDialog('builder-screen'); }
  function raceCustom() {
    const c = builderTrack(); closeDialogs();
    customRun = true; trackIndex = c.theme; selectTrack(0); startRace();
  }
  function builderLink() {
    const base = nativeApp ? WEB_URL : typeof location === 'object' && location ? `${location.origin}${location.pathname}` : '';
    return `${base}#track=${encodeTrack(builderTrack())}`;
  }
  async function shareTrack() {
    const url = builderLink();
    if (nativeApp) { if (await nativeShare({ title: 'Morbid Racers track', text: 'Race my track!', url })) builderNote('TRACK SHARED'); return; }
    try {
      if (navigator.share) { await navigator.share({ title: 'Morbid Racers track', text: 'Race my track!', url }); builderNote('TRACK SHARED'); return; }
      await navigator.clipboard.writeText(url); builderNote('LINK COPIED — SEND IT TO A FRIEND');
    } catch { builderNote(url); }
  }
  // ---- Weekly track: every week the same generated layout for everybody (from the ISO week number, no server needed).
  function isoWeek(d = new Date()) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = t.getUTCFullYear();
    return { y, w: Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7) };
  }
  function weeklyTrack(d) {
    const { y, w } = isoWeek(d);
    let seed = (y * 53 + w) * 2654435761 % 2147483647 || 1;
    const rnd = () => { seed = seed * 48271 % 2147483647; return seed / 2147483647; };
    const pool = '1122334455667789abcde', chars = ['0'];
    for (let i = 1; i < BUILDER_SLOTS; i++) chars.push(pool[Math.floor(rnd() * pool.length)]);
    const slots = normaliseSlots(chars.join(''));
    return { theme: Math.floor(rnd() * tracks.length), slots, weekly: `${y}-${w}`, week: w };
  }
  const weeklyBest = () => { try { return Number(localStorage.getItem(`chroma-best-custom-${encodeTrack(weeklyTrack())}`)) || 0; } catch { return 0; } };
  function renderWeekly() {
    const b = $('open-weekly'); if (!b) return;
    const best = weeklyBest(), won = (() => { try { return localStorage.getItem('morbid-weekly-won') === weeklyTrack().weekly; } catch { return false; } })();
    b.textContent = `📅 WEEKLY TRACK · WEEK ${weeklyTrack().week}${best ? ` · ★ ${formatTime(best)}` : ''}${won ? ' · 🏆' : ''}`;
  }
  function raceWeekly() {
    closeDialogs(); customTrack = weeklyTrack(); customRun = true; trackIndex = customTrack.theme; selectTrack(0); startRace();
  }
  // Called when a custom race ends: winning this week's track is worth credits and (once) a trophy.
  function weeklyFinished(place) {
    if (!(customRun && customTrack && customTrack.weekly) || place !== 1) return;
    let first = true; try { first = localStorage.getItem('morbid-weekly-won') !== customTrack.weekly; localStorage.setItem('morbid-weekly-won', customTrack.weekly); } catch { /* private mode */ }
    if (first) { addCredits(250, 'WEEKLY WIN'); showCallout('WEEKLY TRACK WON!', '#ffd23f'); }
    unlockAchievement('weekly');
  }
  $('open-weekly').addEventListener('click', raceWeekly);
  renderWeekly();
  $('open-builder').addEventListener('click', () => openBuilder());
  $('builder-slots').addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('[data-slot]') : null; if (b) { paintSlot(Number(b.dataset.slot), builderPick); soundEffect(520, .05); } });
  $('builder-pieces').addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('[data-piece]') : null; if (b) { builderPick = b.dataset.piece; renderBuilder(); soundEffect(760, .04); } });
  $('builder-prev').addEventListener('click', () => { const c = builderTrack(); c.theme = mod(c.theme - 1, Math.max(1, Math.min(tracks.length, profile.unlocked || 1))); saveBuilder(); renderBuilder(); });
  $('builder-next').addEventListener('click', () => { const c = builderTrack(); c.theme = mod(c.theme + 1, Math.max(1, Math.min(tracks.length, profile.unlocked || 1))); saveBuilder(); renderBuilder(); });
  $('builder-random').addEventListener('click', randomTrack);
  $('builder-clear').addEventListener('click', () => { builderTrack().slots = normaliseSlots(''); saveBuilder(); renderBuilder(); builderNote(''); });
  $('builder-share').addEventListener('click', shareTrack);
  $('builder-race').addEventListener('click', raceCustom);
  // A shared link (…#track=CODE) opens the builder with that track, ready to race, once the garage is free (after the
  // health note and the start-up splash).
  let sharedPending = false;
  function checkSharedTrack() {
    const b = document.body.classList;
    if (mode !== 'menu' || b.contains('dialog-open') || b.contains('welcoming') || b.contains('splash-open')) return;
    sharedPending = false; openBuilder('SHARED TRACK LOADED — RACE IT!');
  }
  function loadSharedTrack() {
    const m = typeof location === 'object' && location && /[#&]track=([0-9a-z-]+)/i.exec(location.hash || '');
    const shared = m && decodeTrack(m[1]);
    if (!shared) return false;
    customTrack = shared; saveBuilder(); sharedPending = true;
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
    return true;
  }
  window.morbidBuilder = { weekly: d => encodeTrack(weeklyTrack(d)), raceWeekly, code: () => encodeTrack(builderTrack()), load: code => { const t = decodeTrack(code); if (t) { customTrack = t; saveBuilder(); } return !!t; }, paint: paintSlot, race: raceCustom, open: openBuilder, link: builderLink };
  loadSharedTrack();
  // ==== Upgrade and paint shop.
  // ---- Upgrade shop in the garage.
  function renderShop() {
    renderWorkshop(); renderBountyButton();
    $('shop-credits').textContent = `${profile.credits} CR`;
    $('open-shop').textContent = `🛠 UPGRADES · ${profile.credits} CR`;
    $('shop-list').innerHTML = Object.entries(UPGRADES).map(([key, u]) => {
      const lvl = profile.upgrades[key], cost = UPGRADE_COST[lvl], maxed = lvl >= UPGRADE_MAX;
      const pips = Array.from({ length: UPGRADE_MAX }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      return `<div class="shop-row"><div class="shop-info"><b>${u.icon} ${u.name}</b><span class="pips">${pips}</span><small>${maxed ? 'MAXED OUT — ' : 'NOW: '}${u.info(lvl)}${maxed ? '' : `<br>NEXT: ${u.info(lvl + 1)}`}</small></div>`
        + `<button class="setup-option shop-buy" data-buy="${key}" ${maxed || profile.credits < cost ? 'disabled' : ''}>${maxed ? 'MAX' : `UPGRADE · ${cost} CR`}</button></div>`;
    }).join('');
    $('paint-list').innerHTML = PAINTS.map(p => {
      const owned = paintOwned(p), active = (profile.paint || 'factory') === p.id;
      const swatch = p.pattern === 'rainbow' ? 'linear-gradient(90deg,#ff4eb8,#ddff46,#4df8ff,#a88aff)' : p.id === 'factory' ? machines[shipIndex].color : `linear-gradient(135deg,${p.color} 55%,${p.accent} 55%)`;
      const label = active ? 'EQUIPPED' : owned ? 'EQUIP' : p.trophy ? `🏆 ${ACHIEVEMENTS.find(a => a.id === p.trophy).name}` : p.chips ? `💾 ${p.chips} DATA CHIPS` : p.season ? SEASONS[p.season].name : p.sponsor ? `📝 ${SPONSORS.find(x => x.id === p.sponsor).name}` : `BUY · ${p.cost} CR`;
      return `<button class="paint ${active ? 'active' : ''} ${owned ? 'owned' : ''}" data-paint="${p.id}" ${!owned && (p.trophy || p.chips || p.season || p.sponsor || profile.credits < p.cost) ? 'disabled' : ''}><i style="background:${swatch}"></i><b>${p.name}</b><small>${label}</small></button>`;
    }).join('');
  }
  function choosePaint(id) {
    const p = PAINTS.find(x => x.id === id); if (!p) return false;
    if (p.season && paintOwned(p) && !profile.paints.includes(p.id)) profile.paints.push(p.id);
    if (!paintOwned(p)) { if (p.trophy || p.chips || p.season || p.sponsor || profile.credits < p.cost) return false; profile.credits -= p.cost; profile.paints.push(p.id); playToneSweep(500, 1500, .3, 'square', .05); }
    profile.paint = p.id; saveProfile(); renderShop(); return true;
  }
  if ($('paint-list').addEventListener) $('paint-list').addEventListener('click', event => { const b = event.target && event.target.closest && event.target.closest('[data-paint]'); if (b) choosePaint(b.dataset.paint); });
  function buyUpgrade(key) {
    const lvl = profile.upgrades[key], cost = UPGRADE_COST[lvl];
    if (lvl >= UPGRADE_MAX || profile.credits < cost) return false;
    profile.credits -= cost; profile.upgrades[key] = lvl + 1; saveProfile(); renderShop();
    unlockAchievement('upgrade'); if (Object.values(profile.upgrades).every(v => v >= UPGRADE_MAX)) unlockAchievement('maxed');
    playToneSweep(500, 1500, .3, 'square', .05); return true;
  }
  if ($('shop-list').addEventListener) $('shop-list').addEventListener('click', event => { const b = event.target && event.target.closest && event.target.closest('[data-buy]'); if (b) buyUpgrade(b.dataset.buy); });
  $('open-shop').addEventListener('click', () => { renderShop(); openDialog('shop-screen'); });
  renderShop(); renderTrophyButton();
  $('open-trophies').addEventListener('click', () => { renderTrophies(); openDialog('trophy-screen'); });
  window.morbidShop = { buy: buyUpgrade, paint: choosePaint, profile };
  // Seasonal banner, and season paints are kept for good once the event is seen.
  function renderSeason() {
    const sz = season(), el = $('season-badge');
    document.body.classList.toggle('season-halloween', sz === 'halloween'); document.body.classList.toggle('season-xmas', sz === 'xmas');
    if (el) { el.classList.toggle('hidden', !sz); if (sz) el.innerHTML = `<b>${SEASONS[sz].name}</b><span>${SEASONS[sz].info}</span>`; }
    if (sz) { for (const p of PAINTS) if (p.season === sz && !profile.paints.includes(p.id)) profile.paints.push(p.id); saveProfile(); }
  }
  renderSeason(); window.morbidSeason = { set: id => { seasonOverride = id; renderSeason(); renderShop(); }, get: date => season(date ? new Date(date) : undefined) };
  // ==== Share card.
  // ---- Share card: a 1200×630 image of the result, shared via the system share sheet (or downloaded).
  function shareCard() {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const g = c.getContext('2d');
    const t = tracks[trackIndex], won = finale && finale.phase === 'disco';
    const sky = g.createLinearGradient(0, 0, 0, 630); sky.addColorStop(0, t.sky[0]); sky.addColorStop(.6, t.sky[1]); sky.addColorStop(1, '#09091a');
    g.fillStyle = sky; g.fillRect(0, 0, 1200, 630);
    const sun = g.createLinearGradient(0, 120, 0, 420); sun.addColorStop(0, '#ffeb8f'); sun.addColorStop(1, '#ff4098');
    g.fillStyle = sun; g.beginPath(); g.arc(920, 280, 160, 0, TAU); g.fill();
    g.fillStyle = t.sky[1]; for (let i = 0; i < 8; i++) g.fillRect(760, 300 + i * 18, 320, 3 + i * 1.5);
    g.strokeStyle = t.edge + '88'; g.lineWidth = 2; for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(600 + i * 40, 430); g.lineTo(600 + i * 160, 630); g.stroke(); }
    for (let i = 0; i < 6; i++) { const y = 430 + Math.pow(i / 6, 2) * 200; g.beginPath(); g.moveTo(0, y); g.lineTo(1200, y); g.stroke(); }
    g.font = 'italic 900 110px "Barlow Condensed", Impact, sans-serif'; g.fillStyle = '#ffffff'; g.fillText('MORBID', 60, 150); g.fillStyle = '#ddff46'; g.fillText('RACERS', 60, 250);
    g.font = '22px "Share Tech Mono", monospace'; g.fillStyle = '#ff4eb8'; g.fillText(won ? 'GALAXY SAVED · INVASION REPELLED' : `${t.name} · ${t.class}`, 64, 305);
    g.font = 'italic 900 150px "Barlow Condensed", Impact, sans-serif'; g.fillStyle = '#ddff46'; g.fillText($('result-position').textContent || '--', 60, 470);
    g.font = 'italic 700 46px "Barlow Condensed", Impact, sans-serif'; g.fillStyle = '#c9c2dc'; g.fillText(`/ ${PILOT_COUNT}`, 250, 470);
    g.font = '26px "Share Tech Mono", monospace'; g.fillStyle = '#ffffff';
    g.fillText(`TIME ${$('result-time').textContent}   BEST LAP ${$('result-lap').textContent}`, 64, 535);
    g.fillStyle = '#4df8ff'; g.fillText(won ? `${finale.waves} BOSS${finale.waves > 1 ? 'ES' : ''} SPLATTERED · ${ufoKills} UFOs` : `${ufoKills} UFOs SHOT DOWN · ${Object.keys(profile.achievements).length} TROPHIES`, 64, 580);
    g.font = '20px "Share Tech Mono", monospace'; g.fillStyle = '#c9c2dc'; g.fillText('jan-frederic.github.io/Zero', 900, 600);
    return c;
  }
  $('share').addEventListener('click', async () => {
    const c = shareCard(), text = `I just finished P${$('result-position').textContent} in Morbid Racers! Can you beat me? 🏁`, url = 'https://jan-frederic.github.io/Zero/';
    const blob = await new Promise(done => c.toBlob(done, 'image/png'));
    if (await shareFile(blob, 'morbid-racers.png', text, url)) unlockAchievement('share');
  });
  // Shares a file through the system share sheet, or downloads it where sharing files is not possible.
  async function shareFile(blob, name, text, url) {
    if (!blob) return false;
    if (nativeApp) return nativeShare({ title: 'Morbid Racers', text, url, blob, name });
    const file = typeof File === 'function' ? new File([blob], name, { type: blob.type }) : null;
    const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true; };
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text, url, title: 'Morbid Racers' });
      else return download();
      return true;
    } catch (e) {
      // Dismissed share sheet: nothing to do. Safari refuses the share when rendering the picture took too long
      // after the tap (NotAllowedError): save the file instead.
      return e && e.name === 'AbortError' ? false : download();
    }
  }
  // ---- Photo mode: freeze the race, move the camera, pick a filter and save the shot.
  const PHOTO_FILTERS = [['NONE', 'none'], ['NOIR', 'grayscale(1) contrast(1.35)'], ['VHS', 'saturate(1.7) hue-rotate(-14deg) contrast(1.15) blur(.4px)'], ['NEON', 'saturate(2.1) brightness(1.12)'], ['SEPIA', 'sepia(.85) contrast(1.1)']];
  let photo = null;
  function enterPhoto() {
    if (mode !== 'paused') return;
    photo = { x: 0, h: 0, zoom: 1, filter: 0, hideShip: false };
    document.body.classList.add('photo'); $('pause-screen').classList.add('hidden'); renderPhoto();
  }
  function exitPhoto() {
    if (!photo) return;
    photo = null; canvas.style.filter = ''; document.body.classList.remove('photo'); $('pause-screen').classList.remove('hidden');
  }
  function photoAdjust(what, delta) {
    if (!photo) return;
    if (what === 'x') photo.x = clamp(photo.x + delta, -1.2, 1.2);
    if (what === 'h') photo.h = clamp(photo.h + delta, -.6, 2.5);
    if (what === 'zoom') photo.zoom = clamp(photo.zoom + delta, 1, 2.2);
    if (what === 'filter') photo.filter = mod(photo.filter + delta, PHOTO_FILTERS.length);
    if (what === 'ship') photo.hideShip = !photo.hideShip;
    renderPhoto();
  }
  function renderPhoto() {
    canvas.style.filter = PHOTO_FILTERS[photo.filter][1] === 'none' ? '' : PHOTO_FILTERS[photo.filter][1];
    $('photo-filter').textContent = `FILTER: ${PHOTO_FILTERS[photo.filter][0]}`; $('photo-ship').textContent = photo.hideShip ? 'SHIP: HIDDEN' : 'SHIP: SHOWN';
  }
  function photoShot() {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const g = c.getContext('2d');
    const f = PHOTO_FILTERS[photo ? photo.filter : 0][1]; if (f !== 'none' && 'filter' in g) g.filter = f;
    g.drawImage(canvas, 0, 0); g.filter = 'none';
    const s = c.width / 1200; g.font = `italic 900 ${Math.round(42 * s)}px "Barlow Condensed", Impact, sans-serif`; g.textAlign = 'right';
    g.fillStyle = '#ffffffcc'; g.fillText('MORBID', c.width - 150 * s, c.height - 34 * s); g.fillStyle = '#ddff46'; g.fillText('RACERS', c.width - 28 * s, c.height - 34 * s);
    return c;
  }
  async function savePhoto() {
    const c = photoShot(); const blob = await new Promise(done => c.toBlob(done, 'image/png'));
    if (await shareFile(blob, 'morbid-racers-photo.png', `${tracks[trackIndex].name} in Morbid Racers 📸`, 'https://jan-frederic.github.io/Zero/')) unlockAchievement('share');
  }
  $('photo-mode').addEventListener('click', enterPhoto);
  document.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => { const [what, d] = b.dataset.photo.split(':'); photoAdjust(what, Number(d) || 0); }));
  $('photo-save').addEventListener('click', savePhoto); $('photo-exit').addEventListener('click', exitPhoto);
  window.addEventListener('keydown', event => {
    if (!photo) return;
    const map = { ArrowLeft: ['x', -.1], ArrowRight: ['x', .1], ArrowUp: ['h', .15], ArrowDown: ['h', -.15], Equal: ['zoom', .1], Minus: ['zoom', -.1], KeyF: ['filter', 1] };
    if (event.code === 'Escape') { event.stopImmediatePropagation(); exitPhoto(); } else if (map[event.code]) { event.preventDefault(); photoAdjust(...map[event.code]); }
  }, true);
  window.morbidPhoto = { enter: enterPhoto, exit: exitPhoto, adjust: photoAdjust, shot: photoShot, state: () => photo && { ...photo } };
  // ---- Highlight clip: the last ~10 s of the final lap are recorded (picture and sound) and can be shared after a win.
  const CLIP_TYPES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  let clip = null, clipBlob = null, clipDest = null;
  function clipSupported() { return typeof MediaRecorder === 'function' && typeof canvas.captureStream === 'function'; }
  function startClip() {
    if (clip || !clipSupported()) return;
    try {
      const video = canvas.captureStream(30), tracks = [...video.getVideoTracks()];
      if (audioContext && audioContext.createMediaStreamDestination) {
        if (!clipDest) { clipDest = audioContext.createMediaStreamDestination(); musicGain.connect(clipDest); for (const bus of [sfxBus, boomBus, engineBus, voiceBus]) if (bus) bus.connect(clipDest); }
        tracks.push(...clipDest.stream.getAudioTracks());
      }
      const stream = typeof MediaStream === 'function' ? new MediaStream(tracks) : video;
      const type = CLIP_TYPES.find(t => !MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(t)) || '';
      const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 4e6 } : undefined), chunks = [];
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => { clipBlob = chunks.length ? new Blob(chunks, { type: rec.mimeType || type || 'video/webm' }) : null; renderClipButton(); };
      rec.start(500); clip = { rec, started: time, stopAt: 0 }; clipBlob = null;
    } catch { clip = null; }
  }
  function stopClip() { if (!clip) return; const rec = clip.rec; clip = null; try { if (rec.state !== 'inactive') rec.stop(); } catch { /* already stopped */ } }
  function cancelClip() { stopClip(); clipBlob = null; renderClipButton(); }
  function updateClip() {
    if (clip && clip.stopAt && time >= clip.stopAt) stopClip();
    if (mode === 'racing' && !clip && !clipBlob && lap === LAP_COUNT && !trialRun && (LENGTH * LAP_COUNT - distance) / Math.max(speed, 3000) < 10) startClip();
  }
  function finishClip() { if (clip) clip.stopAt = time + 1.5; }
  function renderClipButton() { const b = $('share-clip'); if (b) b.classList.toggle('hidden', !(clipBlob && mode === 'finished' && rank === 1)); }
  $('share-clip').addEventListener('click', () => {
    if (!clipBlob) return;
    const ext = /mp4/.test(clipBlob.type) ? 'mp4' : 'webm';
    shareFile(clipBlob, `morbid-racers-finish.${ext}`, `My finish in Morbid Racers 🏁 ${tracks[trackIndex].name}`, 'https://jan-frederic.github.io/Zero/').then(ok => { if (ok) unlockAchievement('share'); });
  });
  // ==== Cat chaos: cats leap at the screen and poof the ship back; the 5th cat opens a black hole that swallows the
  // race, and inside it waits a maze full of fruit guarded by terminator cats. Eat every fruit and the singularity
  // swallows the maze: a time tunnel throws the pilot back onto the track, where every rival is now a fruit.
  const CAT_KNOCK = 1500, CAT_HOLE_AT = 5, CAT_LEAP_TIME = .95, HOLE_PULL = 3.2, HOLE_SWALLOW = 1.3;
  let catPoofs = 0, catKnock = 0, catLeaps = [], blackHole = null, maze = null, timeTunnel = null, holeUsed = false, fruitRace = false;
  const TUNNEL_SWALLOW = 1.4, TUNNEL_TIME = 4.2;
  function resetCatChaos() {
    catPoofs = 0; catKnock = 0; catLeaps = []; blackHole = null; maze = null; timeTunnel = null; holeUsed = false; fruitRace = false;
    document.body.classList.remove('maze', 'blackhole');
  }
  // The black hole opens once per race, and only in a grand prix.
  const holeAllowed = () => gameMode() === 'race' && !tutorial && !finale && !blackHole && !holeUsed && mode === 'racing';
  // ---- Cat hit on the track: the cat leaps at the screen and the ship is poofed back.
  function catPoof(color) {
    catPoofs++; catKnock = CAT_KNOCK; speed = Math.min(speed, 1200);
    catLeaps.push({ at: time, color: color || '#ff9bf2', side: Math.random() < .5 ? -1 : 1, seed: Math.random() * 1000 });
    shake = Math.max(shake, .8); buzz([30, 40, 70]);
    playToneSweep(300, 1400, .22, 'square', .05); playNoiseBurst(.35, .16, 6000, 900);
    if (holeAllowed() && catPoofs >= CAT_HOLE_AT) { startBlackHole(); return; }
    showCallout(holeAllowed() && catPoofs === CAT_HOLE_AT - 1 ? '⚠ ONE MORE CAT = BLACK HOLE' : `🐱 POOF ×${catPoofs}`, color || '#ff9bf2');
  }
  // Pushes the ship back along the track (never behind the start of the current lap, so laps count once).
  function applyCatKnock(dt) {
    const back = Math.min(catKnock, dt * 5200); catKnock -= back;
    distance = Math.max(Math.floor(distance / LENGTH) * LENGTH + 1, distance - back); position = mod(distance, LENGTH);
    speed = Math.min(speed, 1200);
  }
  function drawCatLeaps() {
    catLeaps = catLeaps.filter(l => time - l.at < CAT_LEAP_TIME);
    for (const l of catLeaps) {
      const t = (time - l.at) / CAT_LEAP_TIME, big = Math.min(W, H);
      if (t < .62) {
        const k = t / .62, e = k * k;
        drawLeapCat(W * (.5 + l.side * .16 * (1 - k)), H * (.74 - .32 * Math.sin(k * Math.PI * .75)), big * (.1 + e * 1.05), l.color, k);
      } else drawPixelPoof(W * .5, H * .46, big, l.color, (t - .62) / .38, l.seed);
    }
  }
  // A cat face leaping at the viewer: claws out, mouth wide open.
  function drawLeapCat(x, y, s, color, k) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(k * 9) * .08);
    ctx.shadowColor = color; ctx.shadowBlur = Math.min(40, s * .12);
    // Front paws reaching out of the screen.
    for (const side of [-1, 1]) {
      const px = side * s * (.42 + k * .18), py = s * (.32 - k * .1);
      ctx.beginPath(); ctx.ellipse(px, py, s * .16, s * .13, side * .3, 0, TAU); ctx.fillStyle = '#2a2444'; ctx.fill(); ctx.lineWidth = Math.max(1, s * .02); ctx.strokeStyle = color; ctx.stroke();
      for (let c = -1; c <= 1; c++) line(px + c * s * .06, py - s * .1, px + c * s * .08 + side * s * .02, py - s * .2 - k * s * .05, '#fffcac', Math.max(1, s * .018));
    }
    // Head and ears.
    polygon([[-s * .42, -s * .18], [-s * .38, -s * .62], [-s * .12, -s * .38]], '#27213e', color, Math.max(1, s * .02));
    polygon([[s * .42, -s * .18], [s * .38, -s * .62], [s * .12, -s * .38]], '#27213e', color, Math.max(1, s * .02));
    ctx.beginPath(); ctx.ellipse(0, 0, s * .46, s * .4, 0, 0, TAU); ctx.fillStyle = '#201d38'; ctx.fill(); ctx.lineWidth = Math.max(1, s * .025); ctx.strokeStyle = color; ctx.stroke();
    // Glowing slit eyes.
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(side * s * .17, -s * .1, s * .09, s * .07, 0, 0, TAU); ctx.fillStyle = '#fffcac'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(side * s * .17, -s * .1, s * .018, s * .06, 0, 0, TAU); ctx.fillStyle = '#120e22'; ctx.fill();
    }
    // Nose, wide open mouth with fangs, whiskers.
    polygon([[-s * .04, s * .02], [s * .04, s * .02], [0, s * .07]], '#ff7ab8');
    ctx.beginPath(); ctx.ellipse(0, s * .17, s * (.1 + k * .06), s * (.05 + k * .09), 0, 0, TAU); ctx.fillStyle = '#5a0a2a'; ctx.fill();
    for (const side of [-1, 1]) polygon([[side * s * .07, s * .1], [side * s * .03, s * .1], [side * s * .05, s * (.17 + k * .03)]], '#ffffff');
    for (const side of [-1, 1]) for (let w = 0; w < 3; w++) line(side * s * .14, s * (.06 + w * .04), side * s * .46, s * (.0 + w * .07), '#d9d5f2', Math.max(1, s * .008));
    ctx.restore();
  }
  // The leaping cat bursts into pixels.
  function drawPixelPoof(x, y, big, color, k, seed) {
    ctx.save(); ctx.globalAlpha = 1 - k;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, big * (.3 + k * .6)); glow.addColorStop(0, '#ffffffcc'); glow.addColorStop(.4, color + '66'); glow.addColorStop(1, color + '00');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    const colors = [color, '#fffcac', '#201d38', '#d9d5f2'];
    for (let i = 0; i < 70; i++) {
      const a = random(seed + i) * TAU, d = big * (.08 + random(seed + i + 99) * .5) * (.3 + k * 1.6), size = big * (.02 + random(seed + i + 7) * .04) * (1 - k * .6);
      ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(x + Math.cos(a) * d - size / 2, y + Math.sin(a) * d - size / 2, size, size);
    }
    ctx.font = `900 ${Math.round(big * .13)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, big * .012); ctx.strokeStyle = '#120e22'; ctx.strokeText('POOF!', x, y - big * k * .1); ctx.fillStyle = color; ctx.fillText('POOF!', x, y - big * k * .1);
    ctx.restore();
  }
  // ---- Black hole: the race scene spirals into it, then the ship is swallowed.
  function startBlackHole() {
    mode = 'blackhole'; holeUsed = true; catKnock = 0; keys.clear(); resetGesture(); cancelClip();
    boss = null; bossAttacks = []; hyperTime = 0; document.body.classList.remove('boss', 'hyper', 'boosting', 'critical', 'hinting'); document.body.classList.add('blackhole');
    const kinds = ['ship', 'ufo', 'cat', 'rock'], colors = ['#ff46bc', '#ffda46', '#9d6aff', '#3dffa6', '#66aaff', '#ff774b'];
    blackHole = { at: time, buf: null, debris: Array.from({ length: 34 }, (_, i) => ({ kind: kinds[i % 4], a: random(i * 3 + time) * TAU, r: .45 + random(i * 7 + time) * .6, delay: random(i * 11 + time) * 1.6, s: 10 + random(i * 5) * 16, color: colors[i % colors.length], spin: (random(i) - .5) * 12 })) };
    showCallout('⚠ BLACK HOLE ⚠', '#ff9b2e'); robotSay('Whoa whoa whoa! Massive black hole. Terminator cats attack!', 'black-hole');
    playToneSweep(90, 18, 4.4, 'sawtooth', .14); playNoiseBurst(4.5, .2, 1600, 50); buzz([80, 60, 200, 80, 400]);
  }
  function updateBlackHole(dt) {
    const t = time - blackHole.at;
    speed *= Math.pow(.35, dt); position = mod(position + speed * dt, LENGTH); shake = Math.max(shake, .2 + Math.min(t, 3) * .18);
    if (t > HOLE_PULL + HOLE_SWALLOW) startMaze();
  }
  function drawBlackHole(shipX, shipY, shipSize) {
    const bh = blackHole, t = time - bh.at, k = clamp(t / HOLE_PULL, 0, 1), e = k * k * (3 - 2 * k), swallow = clamp((t - HOLE_PULL) / HOLE_SWALLOW, 0, 1);
    const cx = W * .5, cy = H * .42, big = Math.max(W, H);
    // The rendered scene, copied and drawn back rotated and shrunk: everything spirals into the hole.
    if (!bh.buf) try { bh.buf = document.createElement('canvas'); } catch { bh.buf = false; }
    const buf = bh.buf;
    if (buf && canvas.width) {
      if (buf.width !== canvas.width || buf.height !== canvas.height) { buf.width = canvas.width; buf.height = canvas.height; }
      const g = buf.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, buf.width, buf.height); g.drawImage(canvas, 0, 0);
      ctx.fillStyle = '#02010a'; ctx.fillRect(-40, -40, W + 80, H + 80);
      for (let i = 0; i < 3; i++) {
        const scale = Math.max(.01, 1 - e * (.8 + i * .08) - swallow * .2), rot = e * (2.4 + i * 1.4) + swallow * 3;
        ctx.save(); ctx.globalAlpha = i ? .3 : 1; ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(scale, scale); ctx.translate(-cx, -cy); ctx.drawImage(buf, 0, 0, W, H); ctx.restore();
      }
    }
    const dark = ctx.createRadialGradient(cx, cy, 1, cx, cy, big * .75); dark.addColorStop(0, '#000000'); dark.addColorStop(.25, `rgba(4,2,16,${.2 + e * .5})`); dark.addColorStop(1, `rgba(4,2,16,${e * .75})`);
    ctx.fillStyle = dark; ctx.fillRect(-40, -40, W + 80, H + 80);
    // Debris from the race (rivals, saucers, cats, rocks) spiralling in.
    for (const d of bh.debris) {
      const life = clamp((t - d.delay) / 2.4, 0, 1); if (life <= 0 || life >= 1) continue;
      const r = d.r * big * Math.pow(1 - life, 1.5), a = d.a + life * 8, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .62, s = d.s * (1 - life * .85);
      ctx.save(); ctx.translate(x, y); ctx.rotate(d.spin * life); ctx.globalAlpha = 1 - life * .5;
      if (d.kind === 'ship') polygon([[0, -s], [s * .7, s * .7], [-s * .7, s * .7]], d.color, '#ffffff', 1);
      else if (d.kind === 'ufo') { ctx.fillStyle = '#9ab0c8'; ctx.beginPath(); ctx.ellipse(0, 0, s, s * .32, 0, 0, TAU); ctx.fill(); ctx.fillStyle = d.color; ctx.beginPath(); ctx.ellipse(0, -s * .2, s * .4, s * .3, 0, Math.PI, TAU); ctx.fill(); }
      else if (d.kind === 'cat') { ctx.fillStyle = '#201d38'; ctx.beginPath(); ctx.arc(0, 0, s * .5, 0, TAU); ctx.fill(); polygon([[-s * .45, -s * .1], [-s * .35, -s * .7], [-s * .05, -s * .4]], '#201d38'); polygon([[s * .45, -s * .1], [s * .35, -s * .7], [s * .05, -s * .4]], '#201d38'); ctx.fillStyle = '#fffcac'; ctx.fillRect(-s * .25, -s * .1, s * .14, s * .1); ctx.fillRect(s * .11, -s * .1, s * .14, s * .1); }
      else polygon([[-s * .6, -s * .2], [-s * .1, -s * .6], [s * .6, -s * .3], [s * .4, s * .5], [-s * .4, s * .5]], '#4a3d5c', '#8b7aa8', 1);
      ctx.restore();
    }
    // Accretion disc, light ring and the event horizon.
    const R = Math.min(W, H) * (.035 + e * .15 + swallow * .06) + Math.sin(time * 9) * 1.5;
    ctx.save(); ctx.translate(cx, cy);
    for (let j = 0; j < 3; j++) {
      ctx.save(); ctx.rotate(time * (1.1 + j * .5) * (j % 2 ? -1 : 1)); ctx.shadowColor = ['#ff9b2e', '#ff4eb8', '#9d6aff'][j]; ctx.shadowBlur = R * .6;
      ctx.beginPath(); ctx.ellipse(0, 0, R * (2.5 - j * .35), R * (.66 - j * .1), 0, 0, TAU); ctx.lineWidth = R * (.2 - j * .04); ctx.strokeStyle = ['#ffb14acc', '#ff4eb8aa', '#9d6aff88'][j]; ctx.stroke(); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, R * 1.14, 0, TAU); ctx.lineWidth = Math.max(2, R * .08); ctx.strokeStyle = '#ffe2a8'; ctx.shadowColor = '#ffe2a8'; ctx.shadowBlur = R * .5; ctx.stroke();
    ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fillStyle = '#000000'; ctx.fill();
    ctx.restore();
    // The player's ship: dragged towards the hole, then spun into it.
    const m = machines[shipIndex];
    let sx = lerp(shipX, cx, e * .18) + Math.sin(time * 47) * e * 4, sy = lerp(shipY, cy, e * .12), size = shipSize, spin = e * Math.sin(time * 5) * .3;
    if (swallow > 0) {
      const a = Math.atan2(sy - cy, sx - cx) + swallow * 9, d = Math.hypot(sx - cx, sy - cy) * (1 - swallow);
      sx = cx + Math.cos(a) * d; sy = cy + Math.sin(a) * d * .7; size = shipSize * (1 - swallow * .95); spin = swallow * 14;
    }
    drawShip(sx, sy, size, m.color, m.dark, 0, true, false, true, spin);
    // Warning sign, then a white-out as the ship crosses the horizon.
    if (swallow === 0 && Math.sin(time * 10) > -.3) {
      ctx.font = `900 ${Math.round(Math.min(W * .09, 64))}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = '#120e22'; ctx.strokeText('⚠ BLACK HOLE ⚠', W / 2, H * .14); ctx.fillStyle = '#ff9b2e'; ctx.fillText('⚠ BLACK HOLE ⚠', W / 2, H * .14);
    }
    if (swallow > .8) { ctx.fillStyle = `rgba(255,255,255,${(swallow - .8) * 5})`; ctx.fillRect(-40, -40, W + 80, H + 80); }
  }
  // ---- The maze inside the black hole. Original layout: '#' wall, '.' fruit, 'O' super candy, 'P' player start, 'C' terminator cat.
  // A super candy lets the pilot eat the terminator cats for a while; an eaten cat is off the board for a few seconds.
  const MAZE_MAP = [
    '###############',
    '#O.....#.....O#',
    '#.##.#.#.#.##.#',
    '#.#..#...#..#.#',
    '#.#.###.###.#.#',
    '#.............#',
    '###.##.#.##.###',
    '#.....#C#.....#',
    '#.###..C..###.#',
    '#.....#C#.....#',
    '###.##.#.##.###',
    '#.............#',
    '#.#.###.###.#.#',
    '#.#..#.P.#..#.#',
    '#.##.#.#.#.##.#',
    '#O.....#.....O#',
    '###############',
  ];
  const MAZE_DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const MAZE_PLAYER_SPEED = 6.2, MAZE_CAT_SPEED = 3, MAZE_HEARTS = 5, MAZE_READY = 2.2, FRUIT_KINDS = 3;
  const CANDY_TIME = 8, CAT_GONE_TIME = 6, SCARED_PACE = .55, LASER_COOLDOWN = .6;
  // Retro touch controls: a D-pad on the left (slide the thumb to change direction) and a FIRE button on the right.
  const mazePad = { dir: null, fire: false };
  (() => {
    const pad = $('maze-dpad'), fire = $('maze-fire');
    if (!pad || !fire || !pad.addEventListener) return;
    const names = ['up', 'right', 'down', 'left'];
    const aim = e => {
      const r = pad.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const i = Math.hypot(dx, dy) < r.width * .1 ? -1 : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
      mazePad.dir = i < 0 ? null : MAZE_DIRS[i]; pad.dataset.dir = i < 0 ? '' : names[i];
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* synthetic */ } aim(e); });
    pad.addEventListener('pointermove', e => { if (mazePad.dir || e.pressure > 0 || e.buttons) aim(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, () => { mazePad.dir = null; pad.dataset.dir = ''; });
    fire.addEventListener('pointerdown', e => { e.preventDefault(); mazePad.fire = true; try { fire.setPointerCapture(e.pointerId); } catch { /* synthetic */ } });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) fire.addEventListener(type, () => { mazePad.fire = false; });
  })();
  const mazePadShown = () => !!window.matchMedia?.('(pointer: coarse)')?.matches;
  function startMaze() {
    const rows = MAZE_MAP.length, cols = MAZE_MAP[0].length, wall = new Uint8Array(rows * cols), fruit = new Map(), candies = new Set(), cats = [];
    let start = { c: 1, r: 1 };
    MAZE_MAP.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === '#') wall[r * cols + c] = 1;
      else if (ch === '.') fruit.set(r * cols + c, (r * 7 + c * 3) % FRUIT_KINDS);
      else if (ch === 'O') candies.add(r * cols + c);
      else if (ch === 'P') start = { c, r };
      else if (ch === 'C') cats.push({ home: { c, r }, c, r, t: 0, d: null, kind: cats.length, releaseAt: 0, scaredUntil: 0, goneUntil: 0 });
    }));
    // No fruit in dead ends: they hold more super candies instead.
    const isOpen = (c, r) => c >= 0 && r >= 0 && c < cols && r < rows && !wall[r * cols + c];
    for (const cell of [...fruit.keys()]) {
      const c = cell % cols, r = Math.floor(cell / cols);
      if (MAZE_DIRS.filter(([dc, dr]) => isOpen(c + dc, r + dr)).length === 1) { fruit.delete(cell); candies.add(cell); }
    }
    maze = { rows, cols, wall, fruit, candies, candyUntil: 0, catsEaten: 0, total: fruit.size, eaten: 0, start, cats, hearts: MAZE_HEARTS, at: time, invulnUntil: 0, clearedAt: 0, lostAt: 0, chomp: 0, want: null, dist: null, distFrom: -1,
      player: { c: start.c, r: start.r, t: 0, d: null, face: 0, aim: [0, -1] }, laserReadyAt: 0, beam: null, hits: [], booms: [], nextBoom: 0, bumpAt: -9 };
    resetMazeActors(MAZE_READY);
    mode = 'maze'; blackHole = null; screenFlash = 1; keys.clear(); resetGesture();
    document.body.classList.remove('blackhole'); document.body.classList.add('maze');
  }
  function resetMazeActors(delay) {
    const z = maze; z.readyUntil = time + delay; z.invulnUntil = z.readyUntil + .8;
    Object.assign(z.player, { c: z.start.c, r: z.start.r, t: 0, d: null, aim: [0, -1], face: 0 }); z.want = null;
    z.candyUntil = 0;
    z.cats.forEach((cat, i) => Object.assign(cat, { c: cat.home.c, r: cat.home.r, t: 0, d: null, releaseAt: z.readyUntil + i * 3, scaredUntil: 0, goneUntil: 0 }));
  }
  const mazeOpen = (c, r) => { const z = maze; return c >= 0 && r >= 0 && c < z.cols && r < z.rows && !z.wall[r * z.cols + c]; };
  const mazeX = a => a.c + .5 + (a.d ? a.d[0] * a.t : 0), mazeY = a => a.r + .5 + (a.d ? a.d[1] * a.t : 0);
  // Moves an actor along the grid; at every cell centre `decide` picks the next direction (or null to stop).
  function mazeMove(a, spd, dt, decide, arrive) {
    let left = spd * dt, guard = 0;
    while (left > 1e-6 && guard++ < 8) {
      if (a.t === 0) { a.d = decide(a); if (!a.d) return; }
      const go = Math.min(1 - a.t, left); a.t += go; left -= go;
      if (a.t >= 1 - 1e-9) { a.c += a.d[0]; a.r += a.d[1]; a.t = 0; if (arrive) arrive(a); }
    }
  }
  // Held direction (the ship only moves while one is held): arrow/WASD keys (the most recent wins), the D-pad,
  // the gamepad, or a drag on the screen.
  function mazeInput() {
    let want = mazePad.dir;
    for (const k of keys) {
      const d = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 }[k];
      if (d !== undefined) want = MAZE_DIRS[d];
    }
    if (Math.abs(padSteer) > .5) want = MAZE_DIRS[padSteer > 0 ? 1 : 3];
    else if (padVert) want = MAZE_DIRS[padVert > 0 ? 2 : 0];
    if (gesture.id !== null) {
      const dx = gesture.x - gesture.originX, dy = gesture.y - gesture.originY;
      if (Math.hypot(dx, dy) > 16) want = Math.abs(dx) > Math.abs(dy) ? MAZE_DIRS[dx > 0 ? 1 : 3] : MAZE_DIRS[dy > 0 ? 2 : 0];
    }
    return want;
  }
  // Path distances from the player's cell (breadth-first), used by the chasing cats.
  function mazeDistances() {
    const z = maze, from = z.player.r * z.cols + z.player.c;
    if (z.distFrom === from && z.dist) return z.dist;
    const dist = new Int16Array(z.rows * z.cols).fill(-1), queue = [from]; dist[from] = 0;
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i], c = cell % z.cols, r = Math.floor(cell / z.cols);
      for (const [dc, dr] of MAZE_DIRS) { const nc = c + dc, nr = r + dr, n = nr * z.cols + nc; if (mazeOpen(nc, nr) && dist[n] < 0) { dist[n] = dist[cell] + 1; queue.push(n); } }
    }
    z.dist = dist; z.distFrom = from; return dist;
  }
  // Terminator cat brains: #0 hunts along the shortest path, #1 cuts the player off ahead, #2 hunts or prowls at random.
  function catDecide(cat) {
    const z = maze, p = z.player, back = cat.d ? [-cat.d[0], -cat.d[1]] : null;
    let options = MAZE_DIRS.filter(d => mazeOpen(cat.c + d[0], cat.r + d[1]) && !(back && d[0] === back[0] && d[1] === back[1]));
    if (!options.length) options = back ? [back] : [];
    if (options.length < 2) return options[0] || null;
    const dist = mazeDistances(), at = d => { const v = dist[(cat.r + d[1]) * z.cols + cat.c + d[0]]; return v < 0 ? 999 : v; };
    if (time < cat.scaredUntil) return options.reduce((best, d) => at(d) > at(best) ? d : best);
    if (cat.kind === 2 && random(time * 13 + cat.c * 7 + cat.r) < .35) return options[Math.floor(random(time * 31 + cat.r) * options.length)];
    if (cat.kind === 1) {
      const ahead = p.d || [0, 0], tx = p.c + ahead[0] * 3, ty = p.r + ahead[1] * 3;
      return options.reduce((best, d) => Math.hypot(cat.c + d[0] - tx, cat.r + d[1] - ty) < Math.hypot(cat.c + best[0] - tx, cat.r + best[1] - ty) ? d : best);
    }
    return options.reduce((best, d) => at(d) < at(best) ? d : best);
  }
  function updateMaze(dt) {
    const z = maze;
    if (z.clearedAt) { if (time - z.clearedAt > 2.4 && mode === 'maze') startTimeTunnel(); return; }
    if (z.lostAt) { if (!z.over && time - z.lostAt > 2) showMazeLost(); return; }
    z.want = mazeInput();
    if (time < z.readyUntil) return;
    // Player: moves only while a direction is held; instant reversals, and a held turn waits for the next opening.
    const p = z.player;
    if (z.want && p.d && p.t > 0 && z.want[0] === -p.d[0] && z.want[1] === -p.d[1]) { p.c += p.d[0]; p.r += p.d[1]; p.t = 1 - p.t; p.d = z.want; }
    if (z.want) mazeMove(p, MAZE_PLAYER_SPEED, dt, a => (mazeOpen(a.c + z.want[0], a.r + z.want[1]) ? z.want : a.d && mazeOpen(a.c + a.d[0], a.r + a.d[1]) ? a.d : null), a => {
      const cell = a.r * z.cols + a.c;
      if (z.fruit.has(cell)) {
        z.fruit.delete(cell); z.eaten++; z.chomp = time;
        playToneSweep(660 + (z.eaten % 4) * 110, 990 + (z.eaten % 4) * 110, .07, 'square', .035);
        if (!z.fruit.size) mazeCleared();
      }
      if (z.candies.has(cell)) { z.candies.delete(cell); eatSuperCandy(); }
    });
    if (z.want) p.aim = p.d && p.t > 0 ? p.d : z.want;
    p.face = Math.atan2(p.aim[1], p.aim[0]) + Math.PI / 2;
    if (z.clearedAt) return;
    // Laser: Space / X / F, the FIRE button or the gamepad's A, X or RB.
    if ((keys.has('Space') || keys.has('KeyX') || keys.has('KeyF') || mazePad.fire || padFire) && time >= z.laserReadyAt) mazeFire();
    // Cats get a little faster as the fruit disappears; scared cats crawl.
    const pace = MAZE_CAT_SPEED * (1 + .2 * z.eaten / z.total);
    for (const cat of z.cats) {
      if (cat.goneUntil) {
        if (time < cat.goneUntil) continue;
        Object.assign(cat, { c: cat.home.c, r: cat.home.r, t: 0, d: null, goneUntil: 0, scaredUntil: 0, releaseAt: time + .8 }); // respawn in the den
        playToneSweep(200, 900, .3, 'sawtooth', .04);
      }
      if (time < cat.releaseAt) continue;
      const scared = time < cat.scaredUntil;
      mazeMove(cat, pace * (scared ? SCARED_PACE : 1), dt, catDecide);
      if (Math.hypot(mazeX(cat) - mazeX(p), mazeY(cat) - mazeY(p)) < .62) {
        if (scared) eatTerminatorCat(cat);
        else if (time > z.invulnUntil) { mazeCaught(); return; }
      }
    }
  }
  // The laser runs along the corridor the ship faces, up to the next wall, and blows up every cat in its way.
  function mazeFire() {
    const z = maze, p = z.player, d = p.aim, px = mazeX(p), py = mazeY(p);
    let c = Math.floor(px), r = Math.floor(py), steps = 0;
    while (mazeOpen(c + d[0], r + d[1]) && steps++ < 40) { c += d[0]; r += d[1]; }
    const ex = c + .5 + d[0] * .42, ey = r + .5 + d[1] * .42, reach = Math.abs(ex - px) + Math.abs(ey - py);
    z.beam = { x1: px, y1: py, x2: ex, y2: ey, at: time }; z.laserReadyAt = time + LASER_COOLDOWN;
    playToneSweep(1900, 260, .16, 'square', .05);
    for (const cat of z.cats) {
      if (cat.goneUntil) continue;
      const cx = mazeX(cat), cy = mazeY(cat), along = (cx - px) * d[0] + (cy - py) * d[1], across = Math.abs((cx - px) * d[1] - (cy - py) * d[0]);
      if (along > -.3 && along <= reach + .3 && across < .5) blastTerminatorCat(cat);
    }
  }
  function blastTerminatorCat(cat) {
    const z = maze; cat.goneUntil = time + CAT_GONE_TIME; cat.scaredUntil = 0;
    z.hits.push({ x: mazeX(cat), y: mazeY(cat), at: time });
    addCredits(15, 'CAT BLASTED'); showCallout('CAT BLASTED!', '#ff9b2e'); playExplosionSound(.6); buzz([40, 30, 60]);
  }
  // Super candy: every cat on the board turns scared (and turns around) for a while.
  function eatSuperCandy() {
    const z = maze; z.candyUntil = time + CANDY_TIME; z.chomp = time;
    for (const cat of z.cats) if (!cat.goneUntil) { cat.scaredUntil = z.candyUntil; if (cat.d && cat.t > 0) { cat.c += cat.d[0]; cat.r += cat.d[1]; cat.t = 1 - cat.t; cat.d = [-cat.d[0], -cat.d[1]]; } }
    showCallout('🍬 SUPER CANDY! EAT THE CATS!', '#80faff'); playToneSweep(300, 1600, .45, 'triangle', .07); buzz([30, 30, 30]);
  }
  function eatTerminatorCat(cat) {
    const z = maze; z.catsEaten++; cat.goneUntil = time + CAT_GONE_TIME; cat.scaredUntil = 0;
    addCredits(25 * Math.min(4, z.catsEaten), 'CAT CRUNCHED');
    showCallout('CAT CRUNCHED!', '#80faff'); playNoiseBurst(.25, .2, 5000, 400); playToneSweep(1200, 200, .3, 'square', .06);
  }
  function mazeCaught() {
    const z = maze; z.hearts--; z.bumpAt = time; screenFlash = .8; buzz([120, 60, 240]);
    playExplosionSound(1); playToneSweep(520, 60, .8, 'sawtooth', .09);
    if (z.hearts <= 0) { z.lostAt = time; showCallout('CAUGHT!', '#ff456d'); return; }
    showCallout(`CAUGHT! ${z.hearts} ♥ LEFT`, '#ff456d'); resetMazeActors(1.6);
  }
  function mazeCleared() {
    const z = maze; z.clearedAt = time;
    unlockAchievement('maze'); addCredits(z.total * 2 + 150, 'BLACK HOLE MAZE');
    showCallout('MAZE CLEARED!', '#3dffa6'); launchConfetti(); playFanfare();
  }
  // ---- All fruit eaten: the singularity swallows the maze and a time tunnel throws the pilot back onto the track.
  function startTimeTunnel() {
    mode = 'timetunnel'; timeTunnel = { at: time, buf: null, voiced: false }; keys.clear(); resetGesture();
    playToneSweep(70, 2600, 3.8, 'sawtooth', .07); playNoiseBurst(4, .12, 300, 9000); buzz([40, 40, 40, 40, 300]);
  }
  function updateTimeTunnel() {
    const tt = timeTunnel, t = time - tt.at;
    if (t > TUNNEL_SWALLOW && maze) { maze = null; document.body.classList.remove('maze'); document.body.classList.add('blackhole'); screenFlash = 1; }
    if (t > TUNNEL_SWALLOW + .3 && !tt.voiced) { tt.voiced = true; robotSay('Time warp! Your rivals are fruit now!', 'time-tunnel'); }
    if (t > TUNNEL_TIME) resumeFruitRace();
  }
  // Back in the race where it was left, catapulted at top speed, and every rival is a fruit now.
  function resumeFruitRace() {
    timeTunnel = null; fruitRace = true; mode = 'racing'; catPoofs = 0; catKnock = 0;
    document.body.classList.remove('maze', 'blackhole'); $('hud').classList.remove('hidden');
    rivals.forEach((r, i) => { r.fruitKind = i % FRUIT_KINDS; });
    speed = Math.max(speed, 12000 * machines[shipIndex].top); raceInvulnUntil = time + 2.5; screenFlash = 1; shake = .8; keys.clear(); resetGesture();
    showCallout('🍒 FRUIT RACE! 🍋', '#ddff46'); showMessage('BACK ON THE TRACK  ·  ALL RIVALS ARE FRUIT', 2.6);
    updateHUD();
  }
  function renderTimeTunnel() {
    const tt = timeTunnel, t = time - tt.at, cx = W / 2, cy = H / 2, big = Math.max(W, H);
    if (maze) {
      // The maze spirals into a white-hot singularity.
      renderMaze();
      const e = Math.pow(clamp(t / TUNNEL_SWALLOW, 0, 1), 2);
      if (!tt.buf) try { tt.buf = document.createElement('canvas'); } catch { tt.buf = false; }
      if (tt.buf && canvas.width) {
        const buf = tt.buf; if (buf.width !== canvas.width || buf.height !== canvas.height) { buf.width = canvas.width; buf.height = canvas.height; }
        const g = buf.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, buf.width, buf.height); g.drawImage(canvas, 0, 0);
        ctx.save(); ctx.fillStyle = '#02010a'; ctx.fillRect(-20, -20, W + 40, H + 40);
        ctx.translate(cx, cy); ctx.rotate(e * 5); ctx.scale(Math.max(.01, 1 - e * .97), Math.max(.01, 1 - e * .97)); ctx.translate(-cx, -cy); ctx.drawImage(buf, 0, 0, W, H); ctx.restore();
      }
      const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, big * (.03 + e * .45));
      glow.addColorStop(0, '#ffffff'); glow.addColorStop(.25, '#bff8ffee'); glow.addColorStop(.6, '#9d6aff55'); glow.addColorStop(1, '#9d6aff00');
      ctx.fillStyle = glow; ctx.fillRect(-20, -20, W + 40, H + 40);
      return;
    }
    // The time tunnel: rainbow rings rushing past, star streaks, the ship in the middle.
    const k = clamp((t - TUNNEL_SWALLOW) / (TUNNEL_TIME - TUNNEL_SWALLOW), 0, 1);
    ctx.save(); ctx.fillStyle = '#03010f'; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 60; i++) {
      const a = random(i) * TAU, d = mod(random(i + 7) + time * (1.2 + random(i + 3)), 1), r1 = big * d * d * .8, r2 = r1 + big * .05 * d;
      ctx.globalAlpha = d; line(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, i % 2 ? '#ffffff' : '#80faff', 1 + d * 2);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 24; i++) {
      const depth = 1 - mod(i / 24 + time * .9, 1), r = big * .05 / Math.max(.04, depth);
      if (r > big * 1.5) continue;
      const ox = Math.sin(time * 1.7 + depth * 4) * W * .06 * (1 - depth), oy = Math.cos(time * 1.3 + depth * 3) * H * .05 * (1 - depth);
      ctx.save(); ctx.translate(cx + ox, cy + oy); ctx.rotate(time * .6 + i * .3);
      ctx.strokeStyle = `hsl(${(i * 28 + time * 220) % 360},100%,62%)`; ctx.globalAlpha = clamp(1.2 - depth, .15, 1); ctx.lineWidth = Math.max(1.5, r * .06);
      ctx.beginPath(); for (let j = 0; j <= 6; j++) { const a = j * TAU / 6; if (j) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * .8); else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r * .8); } ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    const m = machines[shipIndex];
    drawShip(cx + Math.sin(time * 3) * W * .02, cy + H * .2 + Math.cos(time * 4) * H * .01, Math.min(W * .1, 130) * (.8 + k * .4), m.color, m.dark, Math.sin(time * 3) * .4, true, false, true);
    ctx.font = `900 ${Math.round(Math.min(W * .08, 56))}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = '#03010f'; ctx.strokeText('⏳ TIME TUNNEL', W / 2, H * .14); ctx.fillStyle = '#80faff'; ctx.fillText('⏳ TIME TUNNEL', W / 2, H * .14);
    if (k > .85) { ctx.fillStyle = `rgba(255,255,255,${(k - .85) / .15})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
    if (flashAmount(screenFlash) > .015) { ctx.fillStyle = `rgba(255,255,255,${flashAmount(screenFlash) * .8})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
    ctx.restore();
  }
  // A rival in the fruit race: a big hovering fruit with two little jets.
  function drawFruitRacer(x, y, w, r, spin = 0) {
    const s = w * .42;
    ctx.save(); ctx.translate(x, y - s * .4 + Math.sin(time * 6 + r.seed) * s * .08); ctx.rotate(spin + Math.sin(time * 2 + r.seed) * .12);
    ctx.shadowColor = '#ffffff'; ctx.shadowBlur = Math.min(24, s * .5);
    for (const side of [-1, 1]) { const flame = s * (.5 + Math.random() * .3 + (r.boosting ? .5 : 0)); polygon([[side * s * .35 - s * .12, s * .55], [side * s * .35 + s * .12, s * .55], [side * s * .35, s * .55 + flame]], r.boosting ? '#5cfbff' : '#ffb14a'); }
    ctx.shadowBlur = 0; drawFruit(0, 0, s, r.fruitKind || 0);
    ctx.restore();
  }
  function showMazeLost() {
    const z = maze; z.over = true; mode = 'finished'; invasionArmed = false;
    $('hud').classList.add('hidden');
    $('result-eyebrow').textContent = `BLACK HOLE MAZE / ${tracks[trackIndex].name}`; $('result-title').textContent = 'CAUGHT BY TERMINATOR CATS.';
    $('result-position').textContent = '—'; $('result-time').textContent = formatTime(elapsed); $('result-lap').textContent = `${z.eaten}/${z.total}`;
    $('result-record').textContent = 'Eat every fruit to escape the black hole.';
    $('result-credits').textContent = `+${raceEarned} CR EARNED  ·  ${profile.credits} CR TOTAL`; renderResultXp();
    $('cup-standings').classList.add('hidden'); $('results').classList.remove('hidden');
  }
  // ---- Maze drawing.
  // Room for the giant cat's head above the board and its paws at the sides, and for the D-pad and FIRE button on touch screens.
  const MAZE_HEAD_ROWS = 3, MAZE_PAW_COLS = 2.4;
  function mazeLayout() {
    const z = maze, top = Math.max(46, H * .07), pad = mazePadShown(), landscape = W > H;
    const side = pad && landscape ? 190 : 8, bottom = pad && !landscape ? 200 : 8;
    const availW = W - side * 2, availH = H - top - bottom;
    const cell = Math.max(6, Math.floor(Math.min(availW / (z.cols + MAZE_PAW_COLS), availH / (z.rows + MAZE_HEAD_ROWS + .8))));
    const ox = Math.round((W - cell * z.cols) / 2), oy = Math.round(top + (availH - cell * (z.rows + MAZE_HEAD_ROWS + .8)) / 2 + cell * MAZE_HEAD_ROWS);
    return { cell, ox, oy, top };
  }
  // Explosions keep going off in the background, far away in the black hole.
  function drawMazeBooms(z) {
    if (time >= z.nextBoom) {
      z.booms.push({ x: random(time * 7) * W, y: random(time * 13 + 1) * H, at: time, size: 18 + random(time * 3) * 70, hue: 10 + random(time * 5) * 40 });
      z.nextBoom = time + .18 + random(time * 11) * .35;
      if (random(time * 17) < .12) playNoiseBurst(.7, .035, 380, 50);
    }
    z.booms = z.booms.filter(b => time - b.at < 1);
    for (const b of z.booms) {
      const k = (time - b.at) / 1, r = b.size * (.3 + k * 1.2);
      ctx.globalAlpha = 1 - k;
      const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, r); g.addColorStop(0, '#fff6c8'); g.addColorStop(.35, `hsl(${b.hue},100%,58%)`); g.addColorStop(1, `hsla(${b.hue},100%,40%,0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = `hsl(${b.hue + 20},100%,70%)`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, r * 1.25, 0, TAU); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + b.at; line(b.x + Math.cos(a) * r * .9, b.y + Math.sin(a) * r * .9, b.x + Math.cos(a) * r * 1.6, b.y + Math.sin(a) * r * 1.6, '#ffd27a', 1.5); }
    }
    ctx.globalAlpha = 1;
  }
  // A giant chrome paw gripping one side of the board, claws curled over its edge.
  function drawGiantPaw(x, y, cell, side) {
    ctx.save(); ctx.translate(x, y); ctx.scale(-side, 1); // the paw sits outside the board, claws pointing onto it
    const metal = ctx.createLinearGradient(0, -cell * 2, 0, cell * 2); metal.addColorStop(0, '#e2e8f3'); metal.addColorStop(.5, '#8e97a9'); metal.addColorStop(1, '#4a5162');
    ctx.shadowColor = '#ff2020'; ctx.shadowBlur = cell * .6;
    ctx.beginPath(); ctx.ellipse(-cell * .9, 0, cell * 1.3, cell * 1.9, 0, 0, TAU); ctx.fillStyle = metal; ctx.fill(); ctx.lineWidth = Math.max(1, cell * .08); ctx.strokeStyle = '#2b3040'; ctx.stroke();
    ctx.shadowBlur = 0;
    for (let i = -1; i <= 1; i++) {
      const cy = i * cell * .95;
      ctx.beginPath(); ctx.ellipse(cell * .05, cy, cell * .55, cell * .36, 0, 0, TAU); ctx.fillStyle = metal; ctx.fill(); ctx.stroke();
      polygon([[cell * .45, cy - cell * .18], [cell * .95, cy + cell * .02], [cell * .45, cy + cell * .16]], '#f2f5fb', '#2b3040', Math.max(1, cell * .05));
    }
    ctx.restore();
  }
  function renderMaze() {
    const z = maze, L = mazeLayout(), { cell, ox, oy } = L, bw = cell * z.cols, bh = cell * z.rows;
    ctx.save();
    // Inside the black hole: a slowly turning swirl of stars.
    ctx.fillStyle = '#04020e'; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 120; i++) {
      const a = random(i) * TAU + time * (.05 + random(i + 3) * .1), r = Math.max(W, H) * (.05 + random(i + 9) * .7);
      ctx.fillStyle = i % 3 ? '#8f7ad8' : '#ffb14a'; ctx.globalAlpha = .35 + random(i + 5) * .5; ctx.fillRect(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .7, 2, 2);
    }
    ctx.globalAlpha = 1;
    drawMazeBooms(z);
    // A giant terminator cat holds the whole board and gently rocks it.
    const bump = Math.max(0, 1 - (time - z.bumpAt) * 2.5), sway = Math.sin(time * .55) * .028 + Math.sin((time - z.bumpAt) * 28) * .03 * bump;
    const bx = Math.sin(time * .4) * cell * .35, by = Math.cos(time * .33) * cell * .25 + bump * cell * .2;
    ctx.save(); ctx.translate(ox + bw / 2 + bx, oy + bh / 2 + by); ctx.rotate(sway); ctx.translate(-(ox + bw / 2), -(oy + bh / 2));
    drawTerminatorCat(ox + bw / 2, oy + .07 * bw - cell * 1.3, bw, false, { kind: 0, d: null, scaredUntil: 0 }, cell * .8);
    ctx.fillStyle = '#0b0620'; ctx.fillRect(ox - cell * .3, oy - cell * .3, bw + cell * .6, bh + cell * .6);
    ctx.strokeStyle = '#8e97a9'; ctx.lineWidth = Math.max(2, cell * .14); ctx.strokeRect(ox - cell * .3, oy - cell * .3, bw + cell * .6, bh + cell * .6);
    // Walls: dark blocks with a neon rim wherever they meet the corridors.
    for (let r = 0; r < z.rows; r++) for (let c = 0; c < z.cols; c++) {
      if (!z.wall[r * z.cols + c]) continue;
      const x = ox + c * cell, y = oy + r * cell;
      ctx.fillStyle = '#1a0d38'; ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = '#ff46bc'; ctx.lineWidth = Math.max(1.5, cell * .09); ctx.shadowColor = '#ff46bc'; ctx.shadowBlur = cell * .35;
      ctx.beginPath();
      if (mazeOpen(c, r - 1)) { ctx.moveTo(x, y); ctx.lineTo(x + cell, y); }
      if (mazeOpen(c, r + 1)) { ctx.moveTo(x, y + cell); ctx.lineTo(x + cell, y + cell); }
      if (mazeOpen(c - 1, r)) { ctx.moveTo(x, y); ctx.lineTo(x, y + cell); }
      if (mazeOpen(c + 1, r)) { ctx.moveTo(x + cell, y); ctx.lineTo(x + cell, y + cell); }
      ctx.stroke(); ctx.shadowBlur = 0;
    }
    // The cats' den: a tiny black hole in the middle of the maze.
    const den = z.cats[1] ? z.cats[1].home : z.cats[0].home, dx = ox + (den.c + .5) * cell, dy = oy + (den.r + .5) * cell;
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(time * 2); ctx.strokeStyle = '#ff9b2e88'; ctx.lineWidth = cell * .12; ctx.beginPath(); ctx.ellipse(0, 0, cell * 1.1, cell * .35, 0, 0, TAU); ctx.stroke(); ctx.restore();
    // Fruit: cherries, lemons and grapes (bobbing).
    for (const [cellIndex, kind] of z.fruit) {
      const c = cellIndex % z.cols, r = Math.floor(cellIndex / z.cols), x = ox + (c + .5) * cell, y = oy + (r + .5) * cell + Math.sin(time * 4 + cellIndex) * cell * .04;
      drawFruit(x, y, cell * .2, kind);
    }
    for (const cellIndex of z.candies) drawSuperCandy(ox + (cellIndex % z.cols + .5) * cell, oy + (Math.floor(cellIndex / z.cols) + .5) * cell, cell * .36, cellIndex);
    // Terminator cats (eaten ones are off the board until they respawn).
    for (const cat of z.cats) if (!cat.goneUntil) drawTerminatorCat(ox + mazeX(cat) * cell, oy + mazeY(cat) * cell, cell * .92, time < cat.releaseAt, cat);
    // The player's ship, facing where it flies; blinking while protected.
    const p = z.player, m = machines[shipIndex];
    if (!z.lostAt && !(time < z.invulnUntil && time > z.readyUntil && Math.sin(time * 30) < 0)) drawShip(ox + mazeX(p) * cell, oy + mazeY(p) * cell, cell * .82, m.color, m.dark, 0, true, false, true, p.face);
    if (time - z.chomp < .2) { ctx.globalAlpha = 1 - (time - z.chomp) * 5; ctx.fillStyle = '#ddff46'; ctx.beginPath(); ctx.arc(ox + mazeX(p) * cell, oy + mazeY(p) * cell, cell * (.3 + (time - z.chomp) * 3), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    // Laser beam and blasted cats.
    if (z.beam && time - z.beam.at < .18) {
      const b = z.beam, k = 1 - (time - b.at) / .18;
      ctx.globalAlpha = k; ctx.shadowColor = '#ff2b6a'; ctx.shadowBlur = cell * .6;
      line(ox + b.x1 * cell, oy + b.y1 * cell, ox + b.x2 * cell, oy + b.y2 * cell, '#ff2b6a', cell * .28); line(ox + b.x1 * cell, oy + b.y1 * cell, ox + b.x2 * cell, oy + b.y2 * cell, '#ffffff', cell * .1);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
    z.hits = z.hits.filter(h => time - h.at < .8);
    for (const h of z.hits) {
      const k = (time - h.at) / .8, x = ox + h.x * cell, y = oy + h.y * cell, r = cell * (.4 + k * 1.4);
      ctx.globalAlpha = 1 - k; const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, '#ff9b2e'); g.addColorStop(1, '#ff2b2b00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + h.at, d = r * 1.1; ctx.fillStyle = i % 2 ? '#c9d2e3' : '#ff1a1a'; ctx.fillRect(x + Math.cos(a) * d - cell * .07, y + Math.sin(a) * d - cell * .07, cell * .14, cell * .14); }
      ctx.globalAlpha = 1;
    }
    drawGiantPaw(ox - cell * .3, oy + bh * .55, cell, -1); drawGiantPaw(ox + bw + cell * .3, oy + bh * .55, cell, 1);
    ctx.restore();
    // Top line: hearts, title, fruit count.
    const fs = Math.max(12, Math.min(20, W * .035));
    ctx.fillStyle = '#04020ecc'; ctx.fillRect(0, 0, W, L.top);
    ctx.font = `700 ${fs}px 'Barlow Condensed', sans-serif`; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillStyle = '#ff456d'; ctx.fillText('♥'.repeat(Math.max(0, z.hearts)) + '♡'.repeat(Math.max(0, MAZE_HEARTS - z.hearts)), 14, L.top / 2);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ddff46'; ctx.fillText('BLACK HOLE MAZE', W / 2, L.top / 2);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.fillText(`FRUIT ${z.eaten}/${z.total}`, W - 64, L.top / 2);
    // Super candy timer under the title.
    const candyLeft = z.candyUntil - time;
    if (candyLeft > 0 && !z.clearedAt) {
      const bw = Math.min(W * .5, 260), bx = W / 2 - bw / 2, by = L.top - 8;
      ctx.fillStyle = '#ffffff22'; ctx.fillRect(bx, by, bw, 5); ctx.fillStyle = candyLeft < 2 && Math.sin(time * 20) < 0 ? '#ffffff' : '#80faff'; ctx.fillRect(bx, by, bw * candyLeft / CANDY_TIME, 5);
    }
    // Big centre messages.
    const msg = z.over ? null : z.clearedAt ? ['MAZE CLEARED!', 'THE SINGULARITY AWAKENS…'] : z.lostAt ? ['CAUGHT!', ''] : time < z.readyUntil ? ['EAT ALL THE FRUIT!', mazePadShown() ? 'D-PAD TO STEER · FIRE = LASER' : 'ARROW KEYS / WASD · SPACE = LASER', '🍬 SUPER CANDY: EAT THE CATS FOR A WHILE'] : null;
    if (msg) {
      ctx.textAlign = 'center'; ctx.font = `900 ${Math.round(Math.min(W * .08, 54))}px 'Barlow Condensed', sans-serif`;
      ctx.lineWidth = 6; ctx.strokeStyle = '#04020e'; ctx.strokeText(msg[0], W / 2, H * .44); ctx.fillStyle = z.lostAt ? '#ff456d' : '#ddff46'; ctx.fillText(msg[0], W / 2, H * .44);
      if (msg[2]) { ctx.font = `700 ${Math.round(Math.max(12, Math.min(W * .032, 20)))}px 'Barlow Condensed', sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = '#04020e'; ctx.strokeText(msg[2], W / 2, H * .44 + Math.min(W * .07, 44) * 1.8); ctx.fillStyle = '#80faff'; ctx.fillText(msg[2], W / 2, H * .44 + Math.min(W * .07, 44) * 1.8); }
      if (msg[1]) { ctx.font = `700 ${Math.round(Math.max(12, Math.min(W * .032, 20)))}px 'Barlow Condensed', sans-serif`; ctx.lineWidth = 4; ctx.strokeText(msg[1], W / 2, H * .44 + Math.min(W * .07, 44)); ctx.fillStyle = '#fff'; ctx.fillText(msg[1], W / 2, H * .44 + Math.min(W * .07, 44)); }
    }
    if (flashAmount(screenFlash) > .015) { ctx.fillStyle = `rgba(255,255,255,${flashAmount(screenFlash) * .7})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
    ctx.fillStyle = '#05051b12'; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    ctx.restore();
  }
  function drawFruit(x, y, s, kind) {
    ctx.save(); ctx.translate(x, y);
    if (kind === 0) { // cherries
      line(-s * .4, -s * .1, s * .1, -s * 1.1, '#5fd36a', Math.max(1, s * .14)); line(s * .45, -s * .05, s * .1, -s * 1.1, '#5fd36a', Math.max(1, s * .14));
      for (const [cx, cy] of [[-s * .45, s * .2], [s * .45, s * .3]]) { ctx.beginPath(); ctx.arc(cx, cy, s * .48, 0, TAU); ctx.fillStyle = '#ff2f5e'; ctx.fill(); ctx.fillStyle = '#ffd1dc'; ctx.fillRect(cx - s * .2, cy - s * .25, s * .14, s * .14); }
    } else if (kind === 1) { // lemon
      ctx.beginPath(); ctx.ellipse(0, 0, s * .85, s * .6, -.4, 0, TAU); ctx.fillStyle = '#ffe24a'; ctx.fill(); ctx.fillStyle = '#fff6b0'; ctx.fillRect(-s * .35, -s * .3, s * .2, s * .14);
    } else { // grapes
      for (const [gx, gy] of [[-s * .3, -s * .3], [s * .3, -s * .3], [0, 0], [-s * .3, s * .3], [s * .3, s * .3], [0, s * .6]]) { ctx.beginPath(); ctx.arc(gx, gy, s * .3, 0, TAU); ctx.fillStyle = '#a45cff'; ctx.fill(); }
      line(0, -s * .55, s * .2, -s * .95, '#5fd36a', Math.max(1, s * .12));
    }
    ctx.restore();
  }
  // Super candy: a big wrapped sweet, pulsing in rainbow colours.
  function drawSuperCandy(x, y, s, seed) {
    const pulse = 1 + Math.sin(time * 6 + seed) * .12, hue = (time * 120 + seed * 40) % 360;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 2 + seed) * .3); ctx.scale(pulse, pulse);
    ctx.shadowColor = `hsl(${hue},100%,65%)`; ctx.shadowBlur = s * 1.2;
    for (const side of [-1, 1]) polygon([[side * s * .7, 0], [side * s * 1.35, -s * .55], [side * s * 1.35, s * .55]], `hsl(${(hue + 120) % 360},100%,70%)`);
    ctx.beginPath(); ctx.arc(0, 0, s * .78, 0, TAU); ctx.fillStyle = `hsl(${hue},100%,62%)`; ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = Math.max(1, s * .16);
    ctx.beginPath(); ctx.arc(0, 0, s * .45, -2.4, .2); ctx.stroke();
    ctx.restore();
  }
  // Chrome cat skull with one glowing red eye and steel fangs; scared it turns blue, with a wobbly mouth.
  function drawTerminatorCat(x, y, s, waiting, cat, glow = s * .4) {
    const scaredLeft = cat.scaredUntil - time;
    if (scaredLeft > 0) { drawScaredCat(x, y, s, scaredLeft < 2 && Math.sin(time * 18) < 0); return; }
    ctx.save(); ctx.translate(x, y); if (waiting) ctx.globalAlpha = .55 + Math.sin(time * 6 + cat.kind) * .2;
    const look = cat.d ? cat.d[0] : 0, step = Math.sin(time * 14 + cat.kind) * s * .05;
    ctx.shadowColor = '#ff2020'; ctx.shadowBlur = glow;
    for (const side of [-1, 1]) polygon([[side * s * .4, -s * .05], [side * s * .36, -s * .52], [side * s * .1, -s * .3]], '#5d6474', '#c9d2e3', Math.max(1, s * .04));
    const metal = ctx.createLinearGradient(0, -s * .4, 0, s * .4); metal.addColorStop(0, '#e2e8f3'); metal.addColorStop(.5, '#8e97a9'); metal.addColorStop(1, '#4a5162');
    ctx.beginPath(); ctx.ellipse(0, 0, s * .42, s * .36, 0, 0, TAU); ctx.fillStyle = metal; ctx.fill(); ctx.lineWidth = Math.max(1, s * .03); ctx.strokeStyle = '#2b3040'; ctx.stroke();
    // One red eye (the other a steel plate with a bolt).
    ctx.beginPath(); ctx.arc(-s * .15 + look * s * .04, -s * .07, s * .09, 0, TAU); ctx.fillStyle = '#ff1a1a'; ctx.fill();
    ctx.fillStyle = '#ffd0d0'; ctx.beginPath(); ctx.arc(-s * .15 + look * s * .04, -s * .07, s * .03, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#3a4050'; ctx.fillRect(s * .06, -s * .14, s * .2, s * .13); ctx.fillStyle = '#c9d2e3'; ctx.beginPath(); ctx.arc(s * .16, -s * .075, s * .025, 0, TAU); ctx.fill();
    // Steel grin.
    ctx.fillStyle = '#1b1e28'; ctx.fillRect(-s * .2, s * .1, s * .4, s * .12);
    ctx.fillStyle = '#e8edf5'; for (let i = 0; i < 5; i++) ctx.fillRect(-s * .19 + i * s * .08, s * .1, s * .05, s * .06 + (i % 2) * s * .03);
    // Scurrying paws.
    ctx.fillStyle = '#8e97a9'; ctx.fillRect(-s * .32, s * .3 + step, s * .14, s * .1); ctx.fillRect(s * .18, s * .3 - step, s * .14, s * .1);
    ctx.restore();
  }
  function drawScaredCat(x, y, s, blink) {
    ctx.save(); ctx.translate(x + Math.sin(time * 30) * s * .03, y);
    const body = blink ? '#f2f4ff' : '#3b4fd8', rim = blink ? '#ff456d' : '#9fb0ff';
    for (const side of [-1, 1]) polygon([[side * s * .4, -s * .05], [side * s * .36, -s * .52], [side * s * .1, -s * .3]], body, rim, Math.max(1, s * .04));
    ctx.beginPath(); ctx.ellipse(0, 0, s * .42, s * .36, 0, 0, TAU); ctx.fillStyle = body; ctx.fill(); ctx.lineWidth = Math.max(1, s * .03); ctx.strokeStyle = rim; ctx.stroke();
    ctx.fillStyle = blink ? '#3b4fd8' : '#ffffff';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * s * .15, -s * .07, s * .06, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = blink ? '#3b4fd8' : '#ffffff'; ctx.lineWidth = Math.max(1, s * .05); ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const mx = -s * .22 + i * s * .073, my = s * .16 + (i % 2 ? -1 : 1) * s * .04; if (i) ctx.lineTo(mx, my); else ctx.moveTo(mx, my); }
    ctx.stroke(); ctx.restore();
  }
  // ==== Music UI, "Chill with DJ MoFi" and the elevator intro: the sound desk, the pause-menu player, DJ MoFi's club
  // (every Morbid Fingers song on the jukebox) and the elevator ride that plays before the very first race.
  // ---- Sound desk (settings → MUSIC & FX): one slider per channel, a short test sound after each change.
  const VOLUME_TESTS = {
    fx: () => soundEffect(880, .25), boom: () => playExplosionSound(.7), engine: () => playJetBlast(.6),
    voice: () => robotSay('Hyperdrive initiated', 'hyperdrive-initiated'), music: () => {},
  };
  function renderMixer() {
    document.querySelectorAll('[data-volume]').forEach(el => { const input = /** @type {HTMLInputElement} */ (el); input.value = String(Math.round(vol(input.dataset.volume) * 100)); });
    document.querySelectorAll('[data-volume-value]').forEach(out => { out.textContent = `${Math.round(vol(out.dataset.volumeValue) * 100)}%`; });
    if ($('dj-volume')) $('dj-volume').value = String(Math.round(vol('music') * 100));
  }
  function setVolume(key, percent) {
    settings.vol = Object.assign({}, settings.vol, { [key]: clamp(percent / 100, 0, 1.5) });
    saveSettings(); applyVolumes(); renderMixer();
  }
  document.querySelectorAll('[data-volume]').forEach(el => {
    const input = /** @type {HTMLInputElement} */ (el);
    input.addEventListener('input', () => { setupAudio(); setVolume(input.dataset.volume, Number(input.value)); });
    input.addEventListener('change', () => { const test = VOLUME_TESTS[input.dataset.volume]; if (test) test(); });
  });
  if ($('open-mixer')) $('open-mixer').addEventListener('click', () => { closeDialogs(); renderMixer(); openDialog('mixer-screen'); });
  if ($('open-dj')) $('open-dj').addEventListener('click', () => { closeDialogs(); startDJ(); });
  // ---- Pause-menu player.
  if ($('pp-prev')) {
    $('pp-prev').addEventListener('click', () => { setupAudio(); musicWanted = true; prevSong(); });
    $('pp-play').addEventListener('click', toggleMusic);
    $('pp-next').addEventListener('click', () => { setupAudio(); musicWanted = true; nextSong(true); });
  }

  // ---- Chill with DJ MoFi: straight into the club.
  let dj = null, posterImage = null, djSeeking = false;
  function loadPoster() { if (!posterImage && typeof Image === 'function') { posterImage = new Image(); posterImage.src = 'images/poster-8-bit-fingers.jpg'; } }
  // Unlocks the music element inside the player's tap (Safari), then keeps it quiet until the scene wants music.
  function unlockQuietly() {
    setupAudio(); primeSpeech();
    const unlock = audio.play(); if (unlock && unlock.catch) unlock.catch(() => {});
    audio.pause(); cancelTuning(); musicWanted = false; musicBlocked = false;
  }
  function startDJ() {
    if (mode !== 'menu') return;
    unlockQuietly(); loadPoster();
    closeForVideo(); mode = 'dj'; dj = { at: time, discs: [], record: null, shown: false };
    $('menu').classList.add('hidden'); document.body.classList.add('dj');
    enterClub();
  }
  function leaveDJ() {
    if (!dj) return;
    dj = null; mode = 'menu';
    $('dj-club').classList.add('hidden'); $('menu').classList.remove('hidden');
    document.body.classList.remove('dj');
  }
  function enterClub() {
    dj.shown = true; $('dj-club').classList.remove('hidden');
    robotSay('Yo yo yo! DJ MoFi in the house! Party!', 'dj-mofi');
    renderMixer(); djPlay(songIndex);
  }

  // ---- Cutscenes before the first races. Running gag: each one ends with our racer blowing up, the picture bursts
  // into shards, and the race starts behind them.
  // 1. Elevator: the racer waddles in to elevator music, a pink racer gets on and flirts, our racer turns red and is
  //    so embarrassed that it comes under tension and explodes.
  // 2. Car wash: rinse (too cold), brushes (too ticklish), foam, then a terminator cat pulls the TURBO WAX lever.
  const ELEV = { open1: 1.4, walkIn: 2, close1: 4.4, ride1: 5, open2: 8.4, pinkIn: 9, flirt: 10.6, pinkOut: 13.8, close2: 15.4, ride2: 16, tension: 16.2, boom: 18.4 };
  const WASH = { rollIn: 1.2, rinse: 3.4, cold: 3.7, brushes: 5.8, tickle: 6.4, foam: 9.2, lever: 11.4, turbo: 11.6, tension: 12.6, boom: 15 };
  /** @type {{ id: string, t: any, draw: (t: number) => void, music?: () => any, lines: any[], dings?: number[], sounds?: any[], update?: (t: number, dt: number, state: any) => void }[]} */
  const CUTSCENES = [
    { id: 'elevator', t: ELEV, draw: t => drawElevator(t), music: () => startMuzak(), lines: [[ELEV.flirt + .1, 'Oh hey, you here too?', 'pink-hi'], [ELEV.pinkOut + .1, 'Toodle-oo!', 'pink-bye']],
      dings: [ELEV.open1 - .2, ELEV.open2 - .2] },
    { id: 'wash', t: WASH, draw: t => drawCarWash(t), music: () => startMuzak(WASH_BARS, 152), lines: [[WASH.cold, 'Brrr! Cold!', 'wash-cold'], [WASH.tickle, 'Hihi! That tickles!', 'wash-tickle'], [WASH.turbo, 'Turbo wax activated.', 'wash-turbo']],
      dings: [WASH.rollIn - .2, WASH.lever - .2] },
  ];
  const SCENES_KEY = 'morbid-scenes-v1', INTRO_KEY = 'morbid-intro-v1', SCENE_LAST_KEY = 'morbid-scene-last';
  let intro = null, sceneShatter = null;
  // How many cutscenes this pilot has seen (the first version only remembered the elevator).
  function scenesSeen() {
    try { const n = Number(localStorage.getItem(SCENES_KEY)); return n || (localStorage.getItem(INTRO_KEY) === '1' ? 1 : 0); } catch { return CUTSCENES.length; }
  }
  // The scenes play in order first; after that a random one before every race (never the same twice in a row).
  // They can be switched off in the settings (SCENES).
  function nextCutscene() {
    if (settings.cutscenes === false) return -1;
    const seen = scenesSeen(); if (seen < CUTSCENES.length) return seen;
    let last = -1; try { last = Number(localStorage.getItem(SCENE_LAST_KEY) ?? -1); } catch { /* no storage */ }
    const pick = Math.floor(Math.random() * (CUTSCENES.length - 1));
    return pick >= last && last >= 0 ? pick + 1 : pick;
  }
  // One cutscene per race start: the race right after a cutscene starts without the next one.
  let cutsceneJustPlayed = false;
  function cutsceneDue() { if (cutsceneJustPlayed) { cutsceneJustPlayed = false; return false; } return nextCutscene() >= 0; }
  function startIntro(scene = Math.max(0, nextCutscene())) {
    unlockQuietly();
    const def = CUTSCENES[scene];
    closeForVideo(); mode = 'intro'; intro = { scene, def, at: time, said: {}, muzak: def.music ? def.music() : null, burst: null, hero: null, nextCrackle: 0, state: {} };
    $('menu').classList.add('hidden'); document.body.classList.add('dj'); $('dj-skip').classList.remove('hidden');
  }
  function skipIntro() {
    if (!intro || time - intro.at >= intro.def.t.boom - .3) return;
    intro.at = time - (intro.def.t.boom - .3); intro.def.lines.forEach((_, i) => { intro.said[i] = 1; }); stopMuzak(intro);
  }
  // The picture bursts into shards; the race starts right behind them.
  function finishIntro() {
    const snap = finaleSnapshot(), scene = intro.scene;
    stopMuzak(intro); intro = null; megaBlasts = [];
    try { localStorage.setItem(SCENES_KEY, String(Math.max(scenesSeen(), scene + 1))); localStorage.setItem(INTRO_KEY, '1'); localStorage.setItem(SCENE_LAST_KEY, String(scene)); } catch { /* private mode: it plays again next time */ }
    document.body.classList.remove('dj'); $('dj-skip').classList.add('hidden'); mode = 'menu';
    sceneShatter = snap ? { snap, shards: makeShards(), at: time } : null; cutsceneJustPlayed = true;
    playNoiseBurst(1.1, .3, 9000, 2400); playToneSweep(95, 24, 1.2, 'sawtooth', .14);
    startRace();
  }
  function makeShards() {
    const cols = 6, rows = 5, pts = [], shards = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const edge = i === 0 || j === 0 || i === cols || j === rows;
      pts.push([W * i / cols + (edge ? 0 : (Math.random() - .5) * W / cols * .7), H * j / rows + (edge ? 0 : (Math.random() - .5) * H / rows * .7)]);
    }
    const P = (i, j) => pts[j * (cols + 1) + i];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      for (const tri of [[P(i, j), P(i + 1, j), P(i + 1, j + 1)], [P(i, j), P(i + 1, j + 1), P(i, j + 1)]]) {
        const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
        const dx = cx - W / 2, dy = cy - H / 2, d = Math.hypot(dx, dy) || 1, speed = 250 + Math.random() * 750;
        shards.push({ tri, cx, cy, vx: dx / d * speed, vy: dy / d * speed - 220, vr: (Math.random() - .5) * 9 });
      }
    }
    return shards;
  }
  // Drawn over the race start (called at the end of the race render).
  function drawSceneShatter() {
    const s = sceneShatter, t = time - s.at;
    if (t > 1.8) { sceneShatter = null; return; }
    ctx.save(); ctx.globalAlpha = clamp(1.8 - t, 0, 1);
    for (const sh of s.shards) {
      ctx.save(); ctx.translate(sh.cx + sh.vx * t, sh.cy + sh.vy * t + 520 * t * t); ctx.rotate(sh.vr * t); ctx.translate(-sh.cx, -sh.cy);
      ctx.beginPath(); ctx.moveTo(sh.tri[0][0], sh.tri[0][1]); ctx.lineTo(sh.tri[1][0], sh.tri[1][1]); ctx.lineTo(sh.tri[2][0], sh.tri[2][1]); ctx.closePath();
      ctx.save(); ctx.clip(); ctx.drawImage(s.snap, 0, 0, W, H); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  function updateIntro(dt) {
    const def = intro.def, T = def.t, t = time - intro.at, at = moment => t >= moment && t - dt < moment;
    def.lines.forEach(([moment, text, clip], i) => { if (t > moment && !intro.said[i]) { intro.said[i] = 1; robotSay(text, clip); } });
    // "Ding-dong".
    for (const moment of def.dings || []) { if (at(moment)) soundEffect(1319, .7); if (at(moment + .22)) soundEffect(1047, .9); }
    for (const [moment, play] of def.sounds || []) if (at(moment)) play();
    if (def.update && t < T.boom) def.update(t, dt, intro.state);
    // Under tension: crackling sparks, faster and faster, then the blast – the same one as a wreck in the race.
    if (t > T.tension && t < T.boom && time >= intro.nextCrackle) {
      const k = (t - T.tension) / (T.boom - T.tension); intro.nextCrackle = time + .22 - k * .17;
      playNoiseBurst(.08, .05 + k * .08, 7000, 2000); playToneSweep(2400, 600, .06, 'square', .02 + k * .03); buzz(20);
    }
    if (at(T.tension)) stopMuzak(intro);
    if (t >= T.boom && !intro.burst) {
      const h = intro.hero || { x: W / 2, y: H / 2, size: 100 };
      intro.burst = { started: time, duration: 1.6, color: '#ffec87', size: 5, seed: Math.floor(time * 1000), cartoon: false };
      megaBlasts.push({ x: h.x, y: h.y, started: time, duration: 2, color: '#ffec87', seed: 5, scale: 1 });
      megaBlasts.push({ x: h.x - h.size, y: h.y - h.size * .3, started: time + .2, duration: 1.6, color: machines[shipIndex].color, seed: 9, scale: .65 });
      megaBlasts.push({ x: h.x + h.size, y: h.y - h.size * .1, started: time + .35, duration: 1.6, color: '#ff4eb8', seed: 21, scale: .65 });
      shake = 2.2; screenFlash = 1; playExplosionSound(2.2); buzz([120, 40, 90, 40, 260], 0);
    }
    if (at(T.boom + .3)) playExplosionSound(1.4);
    megaBlasts = megaBlasts.filter(b => time - b.started < b.duration);
    shake *= Math.pow(.08, dt); screenFlash = Math.max(0, screenFlash - dt * 1.2);
    if (t >= T.boom + .65) finishIntro();
  }
  function renderIntro() {
    ctx.save();
    if (shakeAmount() > .03) ctx.translate(Math.sin(time * 121) * shakeAmount() * 8, Math.cos(time * 93) * shakeAmount() * 6);
    intro.def.draw(time - intro.at);
    if (flashAmount(screenFlash) > .015) { ctx.fillStyle = `rgba(255,255,255,${flashAmount(screenFlash) * .85})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
    ctx.restore();
  }
  // Sparks crackling around the racer and a red glow, growing with the tension (0-1).
  function drawTension(x, y, size, tension) {
    if (tension <= 0) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2 + Math.floor(tension * 6); i++) {
      const a = Math.random() * TAU, r0 = size * .35, r1 = size * (.6 + tension * .5);
      ctx.strokeStyle = i % 2 ? '#7dfcff' : '#fff36a'; ctx.lineWidth = Math.max(1.5, size * .025); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      for (let k = 1; k <= 4; k++) { const rr = lerp(r0, r1, k / 4), aa = a + (Math.random() - .5) * .5; ctx.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); }
      ctx.stroke();
    }
    const glow = ctx.createRadialGradient(x, y, 1, x, y, size * (.7 + tension * .6)); glow.addColorStop(0, `rgba(255,80,80,${.25 + tension * .45})`); glow.addColorStop(1, 'rgba(255,40,40,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, size * (.7 + tension * .6), 0, TAU); ctx.fill(); ctx.restore();
  }
  // DJ MoFi puts the record on (see changeSong): it flies from the crate onto the deck, a scratch, then the song.
  function djPlay(i) { if (!dj) return; playScratch(); playSongNow(i); }
  function renderJukebox() {
    const list = $('dj-list'); if (!list || !list.appendChild) return;
    if (!list.children || list.children.length !== SONGS.length) {
      list.innerHTML = '';
      SONGS.forEach((song, i) => {
        const item = document.createElement('li'), button = document.createElement('button');
        button.type = 'button'; button.textContent = song.title; button.setAttribute('data-no-i18n', '');
        button.addEventListener('click', () => djPlay(i)); item.appendChild(button); list.appendChild(item);
      });
    }
    [...list.children].forEach((item, i) => item.classList.toggle('active', i === songIndex));
    if ($('dj-now')) $('dj-now').textContent = tuning ? '📻 ~ ~ ~' : SONGS[songIndex].title;
  }
  if ($('dj-leave')) {
    $('dj-leave').addEventListener('click', leaveDJ);
    $('dj-skip').addEventListener('click', skipIntro);
    $('dj-play').addEventListener('click', toggleMusic);
    // In the club the DJ changes records directly (no radio in between).
    $('dj-prev').addEventListener('click', () => { musicWanted = true; playScratch(); if (playlistPos > 0 && audio.currentTime < 4) playlistPos--; changeSong(playlist[playlistPos]); });
    $('dj-next').addEventListener('click', () => { musicWanted = true; playScratch(); upcomingSong(); playlistPos++; changeSong(playlist[playlistPos]); });
    $('dj-volume').addEventListener('input', () => { setupAudio(); setVolume('music', Number($('dj-volume').value)); });
    $('dj-seek').addEventListener('pointerdown', () => { djSeeking = true; });
    $('dj-seek').addEventListener('change', () => { djSeeking = false; if (audio.duration) try { audio.currentTime = Number($('dj-seek').value) / 1000 * audio.duration; } catch { /* not seekable */ } });
  }
  window.addEventListener('keydown', event => { if (mode === 'dj' && event.code === 'Escape') leaveDJ(); if (mode === 'intro' && event.code === 'Escape') skipIntro(); });
  function updateDJ(dt) {
    // DJ MoFi hurls a record across the room now and then.
    if (Math.random() < dt * .5) {
      const fromLeft = Math.random() < .5;
      dj.discs.push({ x: .5, y: .45, vx: (fromLeft ? -1 : 1) * (.35 + Math.random() * .6), vy: -(.3 + Math.random() * .5), at: time, spin: (Math.random() - .5) * 30 });
    }
    dj.discs = dj.discs.filter(d => time - d.at < 2.2);
    for (const d of dj.discs) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 1.1 * dt; }
    const seek = $('dj-seek');
    if (seek && dj.shown && audio.duration && !djSeeking) seek.value = String(Math.round((audio.currentTime || 0) / audio.duration * 1000));
  }

  // ---- Elevator music: an original, gentle bossa nova loop (electric piano, vibraphone, bass, shaker), synthesized.
  const MUZAK_BPM = 128;
  const MUZAK_BARS = [
    { chord: [57, 60, 64, 65], bass: [41, 48], melody: [[0, 69, 3], [3, 72, 2], [5, 76, 3]] },
    { chord: [57, 60, 64, 65], bass: [41, 48], melody: [[0, 74, 4], [4, 72, 4]] },
    { chord: [59, 62, 65, 67], bass: [43, 50], melody: [[0, 71, 3], [3, 74, 2], [5, 77, 3]] },
    { chord: [59, 62, 65, 67], bass: [43, 50], melody: [[0, 76, 6]] },
    { chord: [58, 62, 65, 67], bass: [43, 50], melody: [[0, 70, 3], [3, 74, 2], [5, 77, 3]] },
    { chord: [58, 60, 64, 67], bass: [36, 43], melody: [[0, 76, 3], [3, 74, 2], [5, 72, 3]] },
    { chord: [57, 60, 64, 65], bass: [41, 48], melody: [[0, 69, 8]] },
    { chord: [58, 60, 64, 67], bass: [36, 43], melody: [[0, 67, 3], [3, 69, 2], [5, 70, 3]] },
  ];
  // Car-wash jingle: a bouncy, original little shuffle in C.
  const WASH_BARS = [
    { chord: [60, 64, 67, 69], bass: [36, 43], melody: [[0, 72, 2], [2, 76, 2], [4, 79, 2], [6, 76, 2]] },
    { chord: [60, 64, 67, 69], bass: [36, 43], melody: [[0, 77, 2], [3, 76, 1], [4, 74, 4]] },
    { chord: [57, 60, 65, 69], bass: [41, 48], melody: [[0, 72, 2], [2, 77, 2], [4, 81, 2], [6, 77, 2]] },
    { chord: [59, 62, 65, 67], bass: [43, 50], melody: [[0, 79, 3], [3, 77, 1], [4, 74, 4]] },
  ];
  const COMP = [0, 3, 5], SHAKE = [1, .4, .7, .4, 1, .4, .7, .5];
  const midiHz = n => 440 * Math.pow(2, (n - 69) / 12);
  function startMuzak(bars = MUZAK_BARS, bpm = MUZAK_BPM) {
    if (!audioContext || !analyser || muted) return null;
    const EIGHTH = 60 / bpm / 2;
    const out = audioContext.createGain(); out.gain.value = 1.6; out.connect(analyser);
    const m = { out, next: audioContext.currentTime + .2, step: 0, timer: 0 };
    const note = (type, freq, at, dur, level, vibrato = 0) => {
      const o = audioContext.createOscillator(), g = audioContext.createGain(); o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + .015); g.gain.exponentialRampToValueAtTime(level * .35, at + dur * .5); g.gain.exponentialRampToValueAtTime(.0005, at + dur);
      if (vibrato) { const lfo = audioContext.createOscillator(), depth = audioContext.createGain(); lfo.frequency.value = 5.2; depth.gain.value = level * vibrato; lfo.connect(depth); depth.connect(g.gain); lfo.start(at); lfo.stop(at + dur); }
      o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + .05);
    };
    const shaker = (at, level) => {
      const len = Math.floor(audioContext.sampleRate * .05), buf = audioContext.createBuffer(1, len, audioContext.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioContext.createBufferSource(), f = audioContext.createBiquadFilter(), g = audioContext.createGain();
      src.buffer = buf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = .05 * level; src.connect(f); f.connect(g); g.connect(out); src.start(at);
    };
    const schedule = () => {
      while (m.next < audioContext.currentTime + .4) {
        const bar = bars[Math.floor(m.step / 8) % bars.length], slot = m.step % 8, at = m.next;
        if (COMP.includes(slot)) for (const n of bar.chord) { note('sine', midiHz(n), at, EIGHTH * 2.4, .028); note('triangle', midiHz(n + 12), at, EIGHTH * 1.2, .008); }
        if (slot === 0 || slot === 4) note('triangle', midiHz(bar.bass[0]), at, EIGHTH * 2.8, .12);
        if (slot === 3 || slot === 7) note('triangle', midiHz(bar.bass[1]), at, EIGHTH * 1.2, .09);
        for (const [s, n, len] of bar.melody) if (s === slot) note('sine', midiHz(n), at, EIGHTH * len * 1.1, .05, .35);
        shaker(at, SHAKE[slot]);
        m.next += EIGHTH; m.step++;
      }
    };
    schedule(); m.timer = setInterval(schedule, 120);
    return m;
  }
  function stopMuzak(holder) {
    const m = holder && holder.muzak; if (!m) return;
    clearInterval(m.timer); holder.muzak = null;
    try { m.out.gain.setTargetAtTime(0, audioContext.currentTime, .05); setTimeout(() => m.out.disconnect(), 600); } catch { /* gone */ }
  }
  function playScratch() {
    if (!audioContext || muted) return;
    withBus(sfxBus, () => { playNoiseBurst(.18, .25, 4000, 600); playToneSweep(300, 1400, .09, 'sawtooth', .05); setTimeout(() => playToneSweep(1300, 250, .12, 'sawtooth', .05), 100); });
  }

  // ---- Drawing.
  function djStage() {
    if (!dj || !dj.shown) return { x: 0, y: 0, w: W, h: H };
    return W >= H ? { x: 0, y: 0, w: W - Math.min(380, W * .4), h: H } : { x: 0, y: 0, w: W, h: H * .52 };
  }
  function renderDJ() {
    ctx.save();
    drawClub(time - dj.at);
    for (const d of dj.discs) drawVinyl(d.x * W, d.y * H, Math.min(W, H) * .045, (time - d.at) * d.spin);
    ctx.restore();
  }
  function drawVinyl(x, y, r, spin) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(spin);
    ctx.fillStyle = '#0d0d12'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a2a36'; ctx.lineWidth = Math.max(1, r * .03); for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.arc(0, 0, r * (.45 + i * .12), 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#ff2b6a'; ctx.beginPath(); ctx.arc(0, 0, r * .32, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r * .05, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = Math.max(1, r * .08); ctx.beginPath(); ctx.arc(0, 0, r * .75, -.6, .1); ctx.stroke();
    ctx.restore();
  }
  // A racer with little legs, waddling from side to side; `blush` turns it red with embarrassment.
  function drawWalker(x, y, size, walking, look, blush = 0) {
    const step = walking ? Math.sin(time * 12) : 0, m = machines[shipIndex];
    ctx.save(); ctx.translate(x, y); ctx.rotate(step * .16);
    drawShip(0, 0, size, m.color, m.dark, look * .3, true, false, true);
    for (const side of [-1, 1]) {
      const lift = walking ? Math.max(0, Math.sin(time * 12 + (side > 0 ? Math.PI : 0))) * size * .1 : 0;
      line(side * size * .16, size * .22, side * size * .2, size * .56 - lift, '#c9d2e3', size * .05);
      line(side * size * .2, size * .56 - lift, side * size * .2 + (look || side) * size * .1, size * .56 - lift, '#e8edf5', size * .07);
    }
    if (blush > 0) {
      ctx.globalAlpha = blush * .55; const g = ctx.createRadialGradient(0, -size * .05, 1, 0, -size * .05, size * .6); g.addColorStop(0, '#ff2040'); g.addColorStop(1, '#ff204000');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -size * .05, size * .6, 0, TAU); ctx.fill(); ctx.globalAlpha = blush;
      for (const side of [-1, 1]) { ctx.fillStyle = '#ff6f8f'; ctx.beginPath(); ctx.ellipse(side * size * .2, -size * .02, size * .09, size * .05, 0, 0, TAU); ctx.fill(); for (let k = 0; k < 3; k++) line(side * size * (.14 + k * .05), -size * .1, side * size * (.11 + k * .05), -size * .0, '#c0103a', Math.max(1, size * .015)); }
      ctx.fillStyle = '#9fe6ff'; ctx.beginPath(); ctx.ellipse(size * .3, -size * .35 + Math.sin(time * 3) * size * .03, size * .04, size * .07, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function drawPinkRacer(x, y, size, walking, wink) {
    const step = walking ? Math.sin(time * 12 + 1) : 0;
    ctx.save(); ctx.translate(x, y); ctx.rotate(step * .16);
    drawShip(0, 0, size, '#ff7ad9', '#7a1f5c', 0, false, false, true);
    for (const side of [-1, 1]) {
      const lift = walking ? Math.max(0, Math.sin(time * 12 + (side > 0 ? Math.PI : 0) + 1)) * size * .1 : 0;
      line(side * size * .16, size * .22, side * size * .2, size * .56 - lift, '#ffd0ef', size * .05);
      line(side * size * .2, size * .56 - lift, side * size * .28, size * .56 - lift, '#ff2fa8', size * .08);
    }
    // A bow on top and long lashes.
    polygon([[0, -size * .42], [-size * .16, -size * .52], [-size * .16, -size * .32]], '#ff2fa8'); polygon([[0, -size * .42], [size * .16, -size * .52], [size * .16, -size * .32]], '#ff2fa8');
    ctx.fillStyle = '#ffe0f4'; ctx.beginPath(); ctx.arc(0, -size * .42, size * .04, 0, TAU); ctx.fill();
    if (wink) for (const side of [-1, 1]) line(side * size * .06, -size * .2, side * size * .14, -size * .24, '#2a0a20', Math.max(1, size * .02));
    ctx.restore();
  }
  function drawHeart(x, y, s, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y + s * .35);
    ctx.bezierCurveTo(x - s * .9, y - s * .3, x - s * .35, y - s * .9, x, y - s * .35); ctx.bezierCurveTo(x + s * .35, y - s * .9, x + s * .9, y - s * .3, x, y + s * .35); ctx.fill();
  }
  function drawBubble(x, y, text, color) {
    const fs = Math.max(13, Math.min(24, W * .028));
    ctx.font = `700 ${fs}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = tr(text), w = ((ctx.measureText(label) || {}).width || label.length * fs * .55) + fs * 1.4, h = fs * 2;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h, w, h, h / 2); else ctx.rect(x - w / 2, y - h, w, h); ctx.fill(); ctx.stroke();
    polygon([[x - fs * .3, y - 1], [x + fs * .3, y - 1], [x, y + fs * .6]], '#ffffff');
    ctx.fillStyle = '#2a0a20'; ctx.fillText(text, x, y - h / 2);
  }
  function drawElevator(t) {
    // Shaft: brick wall and floor slabs that scroll past while the cabin rides.
    const ride = clamp((t - ELEV.ride1) / (ELEV.open2 - ELEV.ride1), 0, 1) + clamp((t - ELEV.ride2) / (ELEV.boom - ELEV.ride2), 0, 1);
    const ease = x => x * x * (3 - 2 * x), scroll = (ease(Math.min(1, ride)) + ease(Math.max(0, ride - 1))) * H * 1.2;
    ctx.fillStyle = '#16121f'; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#211a2e';
    for (let y = -40 + (scroll % 40); y < H + 40; y += 40) for (let x = ((y / 40) % 2) * 40 - 40; x < W + 80; x += 80) ctx.fillRect(x + 2, y + 2, 76, 36);
    for (let k = -1; k < 3; k++) { const y = mod(H * .9 + scroll, H * 1.2) - H * .2 + k * H * 1.2; ctx.fillStyle = '#3a3050'; ctx.fillRect(0, y, W, 14); }
    // Cabin slides up into view, then waits.
    const ch = Math.min(H * .8, W * .95), cw = ch * .78, cx = W / 2, slide = 1 - ease(clamp(t / ELEV.open1, 0, 1)), top = Math.max(H * .14, (H - ch) / 2) + slide * H * 1.1;
    const doors = Math.max(ease(clamp((t - ELEV.open1) / .6, 0, 1)) * (1 - ease(clamp((t - ELEV.close1) / .6, 0, 1))), ease(clamp((t - ELEV.open2) / .6, 0, 1)) * (1 - ease(clamp((t - ELEV.close2) / .6, 0, 1))));
    const left = cx - cw / 2, floorY = top + ch * .9;
    // Interior: warm wood panels, a checkered floor, a handrail and the button panel.
    const wood = ctx.createLinearGradient(left, top, left + cw, top); wood.addColorStop(0, '#5a3a22'); wood.addColorStop(.5, '#8a5a32'); wood.addColorStop(1, '#5a3a22');
    ctx.fillStyle = wood; ctx.fillRect(left, top, cw, ch);
    for (let i = 1; i < 5; i++) line(left + cw * i / 5, top + ch * .05, left + cw * i / 5, floorY, '#4a2e1a', 2);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#d8d0c0' : '#2a2a2a'; ctx.fillRect(left + cw * i / 8, floorY, cw / 8, ch * .1); }
    line(left + cw * .05, top + ch * .55, left + cw * .95, top + ch * .55, '#d9c48a', Math.max(2, ch * .015));
    ctx.fillStyle = '#9aa3b5'; ctx.fillRect(left + cw * .82, top + ch * .3, cw * .1, ch * .2);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i === Math.min(5, Math.floor(ride * 2.5)) ? '#ffd24a' : '#40465a'; ctx.beginPath(); ctx.arc(left + cw * (.85 + (i % 2) * .04), top + ch * (.33 + Math.floor(i / 2) * .055), ch * .012, 0, TAU); ctx.fill(); }
    // The racers inside.
    const size = Math.min(cw * .24, 120), standY = floorY - size * .58;
    const walkIn = clamp((t - ELEV.walkIn) / (ELEV.close1 - ELEV.walkIn - .2), 0, 1), heroX = lerp(W + size, cx + cw * .14, walkIn);
    const pinkIn = clamp((t - ELEV.pinkIn) / (ELEV.flirt - ELEV.pinkIn), 0, 1), pinkOut = clamp((t - ELEV.pinkOut) / (ELEV.close2 - ELEV.pinkOut), 0, 1);
    const pinkX = t < ELEV.pinkOut ? lerp(-size, cx - cw * .2, pinkIn) : lerp(cx - cw * .2, -size * 1.5, pinkOut), pinkHere = t > ELEV.pinkIn && pinkOut < 1;
    const blush = t > ELEV.flirt + .8 ? Math.min(1, (t - ELEV.flirt - .8) * 1.5) * (t < ELEV.ride2 + .6 ? 1 : Math.max(0, 1 - (t - ELEV.ride2 - .6))) : 0;
    if (pinkHere) drawPinkRacer(pinkX, standY, size, (t < ELEV.flirt) || t > ELEV.pinkOut, t > ELEV.flirt + .5 && t < ELEV.pinkOut && Math.sin(time * 3) > .6);
    const tapping = walkIn >= 1 && !pinkHere && Math.sin(time * 6) > 0;
    // So embarrassed it is under tension: shaking harder and harder, sparks crackling around it, then it blows up.
    const tension = clamp((t - ELEV.tension) / (ELEV.boom - ELEV.tension), 0, 1);
    const jx = tension ? (Math.random() - .5) * size * .18 * tension : 0, jy = tension ? (Math.random() - .5) * size * .1 * tension : 0;
    intro.hero = { x: heroX, y: standY, size };
    if (t < ELEV.boom) {
      drawWalker(heroX + jx, standY - (tapping ? size * .02 : 0) + jy, size, walkIn > 0 && walkIn < 1, walkIn < 1 ? -1 : pinkHere ? -1 : 0, Math.max(blush, tension));
      drawTension(heroX, standY, size, tension);
    } else if (intro.burst) drawExplosion(heroX, standY, size * .9, intro.burst);
    // Flirting: hearts float up, speech bubbles.
    if (t > ELEV.flirt && t < ELEV.pinkOut + .4) for (let i = 0; i < 5; i++) { const k = mod(t * .6 + i / 5, 1); ctx.globalAlpha = 1 - k; drawHeart(pinkX + Math.sin(time * 2 + i) * size * .3, standY - size * (.4 + k * 1.2), size * .14, '#ff4fa8'); ctx.globalAlpha = 1; }
    if (t > ELEV.flirt && t < ELEV.flirt + 2.6) drawBubble(pinkX, standY - size * .6, 'Oh hey, you here too?', '#ff4fa8');
    if (t > ELEV.pinkOut && t < ELEV.pinkOut + 1.6) drawBubble(pinkX + size * .3, standY - size * .6, 'Toodle-oo!', '#ff4fa8');
    // Glass doors in front, the frame and the floor display above.
    for (const side of [-1, 1]) {
      const w = cw / 2 * (1 - doors * .96), x = side < 0 ? left : left + cw - w;
      ctx.fillStyle = 'rgba(150,220,255,.16)'; ctx.fillRect(x, top, w, ch);
      ctx.strokeStyle = '#c9d2e3'; ctx.lineWidth = Math.max(2, cw * .012); ctx.strokeRect(x, top, w, ch);
      line(x + w * .2, top + ch * .1, x + w * .5, top + ch * .4, 'rgba(255,255,255,.25)', Math.max(2, cw * .02));
    }
    ctx.strokeStyle = '#8e97a9'; ctx.lineWidth = Math.max(4, cw * .03); ctx.strokeRect(left - cw * .02, top - ch * .02, cw * 1.04, ch * 1.04);
    const floorNo = 1 + Math.floor(ride * 3);
    ctx.fillStyle = '#0b0a12'; ctx.fillRect(cx - cw * .14, top - ch * .11, cw * .28, ch * .08);
    ctx.fillStyle = '#ff9b2e'; ctx.font = `700 ${Math.round(ch * .055)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${(t > ELEV.ride1 && t < ELEV.open2) || (t > ELEV.ride2) ? '▲' : '•'} ${floorNo}`, cx, top - ch * .07);
    // The blast, as big as a wreck in the race.
    if (t >= ELEV.boom) drawCrashLayer();
  }
  // The car wash "MORBID WASH 3000": conveyor, rinse jets, spinning brushes, foam, and the TURBO WAX lever.
  function drawCarWash(t) {
    const T = WASH, big = Math.min(W, H), size = Math.min(big * .22, 160), floorY = H * .8, m = machines[shipIndex];
    // Tiled wall, the tunnel frame with its neon sign and chasing bulbs.
    ctx.fillStyle = '#0f2a33'; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.strokeStyle = '#174552'; ctx.lineWidth = 2;
    for (let y = 0; y < H; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (let x = 0; x < W; x += 34) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    const fx = W * .06, fw = W * .88, fy = H * .1;
    ctx.fillStyle = '#081a20'; ctx.fillRect(fx, fy, fw, floorY - fy);
    ctx.strokeStyle = '#4df8ff'; ctx.lineWidth = 4; ctx.strokeRect(fx, fy, fw, floorY - fy);
    for (let i = 0; i < 24; i++) { const on = Math.floor(time * 8 + i) % 3 === 0; ctx.fillStyle = on ? '#ffe86a' : '#5a5020'; ctx.beginPath(); ctx.arc(fx + fw * (i + .5) / 24, fy, 4, 0, TAU); ctx.fill(); }
    ctx.font = `900 ${Math.round(Math.min(W * .06, 46))}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff46bc'; ctx.shadowBlur = 16; ctx.fillStyle = '#ff46bc'; ctx.fillText('MORBID WASH 3000', W / 2, fy - Math.min(W * .035, 26)); ctx.shadowBlur = 0;
    const program = t >= T.turbo ? '⚠ TURBO WAX ⚠' : t >= T.foam ? 'FOAM' : t >= T.brushes ? 'BRUSHES' : t >= T.rinse ? 'RINSE' : '';
    if (program) { ctx.font = `700 ${Math.round(Math.min(W * .03, 22))}px 'Share Tech Mono', monospace`; ctx.fillStyle = t >= T.turbo && Math.sin(time * 12) > 0 ? '#ff456d' : '#7dfcff'; ctx.fillText(program, W / 2, fy + Math.min(W * .035, 26)); }
    // Pipe with nozzles, the conveyor belt.
    const pipeY = fy + big * .12; line(fx + 10, pipeY, fx + fw - 10, pipeY, '#8e97a9', 10);
    ctx.fillStyle = '#2b3040'; ctx.fillRect(fx, floorY - 8, fw, 22);
    for (let x = -40 + mod(time * 140, 40); x < fw; x += 40) line(fx + x, floorY + 12, fx + x + 18, floorY - 6, '#ffd24a', 5);
    // The racer rolls in on the conveyor and stays in the middle.
    const roll = clamp((t - T.rollIn) / 2, 0, 1), x0 = lerp(-size, W * .42, 1 - Math.pow(1 - roll, 2)), y0 = floorY - size * .55;
    const cold = t > T.rinse && t < T.brushes, tickled = t > T.brushes + .3 && t < T.foam;
    const tension = clamp((t - T.tension) / (T.boom - T.tension), 0, 1), spinning = clamp((t - T.turbo) / (T.boom - T.turbo), 0, 1);
    const jx = cold ? (Math.random() - .5) * size * .05 : tension ? (Math.random() - .5) * size * .18 * tension : 0;
    const tilt = tickled ? Math.sin(time * 22) * .9 : 0, spin = spinning * spinning * (time - intro.at - T.turbo) * 9;
    intro.hero = { x: x0, y: y0, size };
    // Rinse: cold water jets from the nozzles.
    if (t > T.rinse && t < T.brushes) for (let i = -2; i <= 2; i++) {
      const nx = x0 + i * size * .35; ctx.globalAlpha = .55; line(nx, pipeY + 6, x0 + i * size * .2, y0 - size * .2, '#7dd8ff', 6); ctx.globalAlpha = 1;
      for (let k = 0; k < 4; k++) { const q = mod(time * 2.2 + k / 4 + i * .13, 1); ctx.fillStyle = '#bfefff'; ctx.beginPath(); ctx.arc(lerp(nx, x0 + i * size * .2, q), lerp(pipeY, y0 - size * .2, q), 3, 0, TAU); ctx.fill(); }
    }
    if (t < T.boom) {
      drawShip(x0 + jx, y0 + (cold ? Math.sin(time * 60) * 2 : 0), size, m.color, m.dark, tilt, true, false, true, spin);
      if (cold) { ctx.globalAlpha = .35; ctx.fillStyle = '#7dd8ff'; ctx.beginPath(); ctx.arc(x0, y0 - size * .1, size * .55, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      if (tickled) for (const side of [-1, 1]) { ctx.fillStyle = '#ff6f8f'; ctx.beginPath(); ctx.ellipse(x0 + side * size * .2, y0 - size * .02, size * .09, size * .05, 0, 0, TAU); ctx.fill(); }
      // Turbo wax: a mirror shine.
      if (t > T.turbo) for (let i = 0; i < 6; i++) { const a = time * 3 + i, r = size * (.5 + .1 * Math.sin(time * 7 + i)); const sx = x0 + Math.cos(a) * r, sy = y0 - size * .1 + Math.sin(a) * r * .6; line(sx - 6, sy, sx + 6, sy, '#ffffff', 2); line(sx, sy - 6, sx, sy + 6, '#ffffff', 2); }
      drawTension(x0, y0 - size * .1, size, tension);
    } else if (intro.burst) drawExplosion(x0, y0, size * .9, intro.burst);
    // Brushes: two spinning cylinders closing in.
    if (t > T.brushes && t < T.foam + .8) {
      const close = clamp((t - T.brushes) / .8, 0, 1) * (1 - clamp((t - T.foam) / .8, 0, 1)), gap = lerp(size * 1.7, size * .62, close), bh = size * 1.6, bw = size * .42;
      for (const side of [-1, 1]) {
        const bx = x0 + side * gap - bw / 2, by = y0 - bh * .6;
        ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
        for (let k = -1; k < 12; k++) { const yy = by + mod(k * bh / 10 + time * 420 * side, bh + bh / 10) - bh / 10; ctx.fillStyle = ['#ff4eb8', '#4df8ff', '#ffe24a'][(k + 3) % 3]; ctx.fillRect(bx, yy, bw, bh / 20); }
        ctx.restore(); line(bx + bw / 2, pipeY, bx + bw / 2, by, '#8e97a9', 6);
      }
    }
    // Foam piles up until only a shape is left, then the dryers blow it away.
    const foam = clamp((t - T.foam) / 1.8, 0, 1) * (1 - clamp((t - T.turbo) / .9, 0, 1));
    if (foam > 0) for (let i = 0; i < 70 * foam; i++) {
      const a = random(i) * TAU, r = size * (.2 + random(i + 7) * .7), bx = x0 + Math.cos(a) * r, by = y0 - size * .1 + Math.sin(a) * r * .7 - (1 - foam) * size;
      ctx.fillStyle = i % 4 ? 'rgba(255,255,255,.9)' : 'rgba(255,190,240,.9)'; ctx.beginPath(); ctx.arc(bx, by + Math.sin(time * 3 + i) * 2, size * (.08 + random(i + 3) * .1), 0, TAU); ctx.fill();
    }
    // Dryers at full blast.
    if (t > T.turbo && t < T.boom) for (let i = 0; i < 18; i++) { const q = mod(time * 2.5 + random(i), 1), yy = y0 - size * .7 + random(i + 1) * size * 1.2; ctx.globalAlpha = .5 * (1 - q); for (const side of [-1, 1]) line(x0 + side * (size * 2.2 - q * size * 1.4), yy, x0 + side * (size * 1.8 - q * size * 1.4), yy, '#ffffff', 2); ctx.globalAlpha = 1; }
    // The attendant's booth: a terminator cat with the TURBO WAX lever.
    const bw2 = big * .26, bh2 = big * .34, boothX = W * .8, boothY = W < H ? H * .3 : floorY - bh2; // on the wall above the belt on tall screens
    ctx.fillStyle = '#1b1e28'; ctx.fillRect(boothX - bw2 / 2, boothY, bw2, bh2); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3; ctx.strokeRect(boothX - bw2 / 2, boothY, bw2, bh2);
    if (t > T.foam - .4) drawTerminatorCat(boothX, boothY + bh2 * .32, bw2 * .7, false, { kind: 0, d: null, scaredUntil: 0 }, big * .02);
    const leverAngle = lerp(-.9, .9, clamp((t - T.lever) / .4, 0, 1)), lx = boothX - bw2 / 2 - 6, ly = boothY + bh2 * .7;
    line(lx, ly, lx + Math.sin(leverAngle) * bh2 * .5, ly - Math.cos(leverAngle) * bh2 * .5, '#c9d2e3', 6);
    ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(lx + Math.sin(leverAngle) * bh2 * .5, ly - Math.cos(leverAngle) * bh2 * .5, 9, 0, TAU); ctx.fill();
    if (t > T.turbo) {
      for (const bxp of [fx + 24, fx + fw - 24]) { const a = time * 8; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,120,40,.35)'; ctx.beginPath(); ctx.moveTo(bxp, fy + 20); ctx.arc(bxp, fy + 20, big * .5, a, a + .5); ctx.fill(); ctx.restore(); ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.arc(bxp, fy + 20, 10, 0, TAU); ctx.fill(); }
      ctx.fillStyle = `rgba(255,40,60,${.08 + Math.max(0, Math.sin(time * 10)) * .12})`; ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    // Speech bubbles.
    if (t > T.cold && t < T.cold + 2) drawBubble(x0, y0 - size * .75, 'Brrr! Cold!', '#7dd8ff');
    if (t > T.tickle && t < T.tickle + 2.4) drawBubble(x0, y0 - size * .75, 'Hihi! That tickles!', '#ff4fa8');
    if (t > T.turbo && t < T.turbo + 2) drawBubble(boothX, boothY - 8, 'Turbo wax activated.', '#ff2b2b');
    if (t >= T.boom) drawCrashLayer();
  }
  function drawClub(t) {
    const S = djStage(), cx = S.x + S.w / 2, k = clamp(t / .9, 0, 1), big = Math.min(S.w, S.h), pulse = beat;
    ctx.fillStyle = '#0c0618'; ctx.fillRect(-20, -20, W + 40, H + 40);
    // Back wall with the poster, lit by a spot.
    const spot = ctx.createRadialGradient(cx, S.h * .3, 1, cx, S.h * .3, big * .55); spot.addColorStop(0, '#3a1f5c'); spot.addColorStop(1, '#0c061800');
    ctx.fillStyle = spot; ctx.fillRect(S.x, 0, S.w, S.h);
    const ps = Math.min(S.w * .32, S.h * .5), px = S.x + S.w * .05, py = S.h * .12, pcx = px + ps / 2;
    ctx.save(); ctx.translate(pcx, py + ps / 2); ctx.rotate(-.04); ctx.translate(-pcx, -(py + ps / 2));
    ctx.fillStyle = '#000'; ctx.fillRect(px - 6, py - 6, ps + 12, ps + 12);
    if (posterImage && posterImage.complete && posterImage.naturalWidth) ctx.drawImage(posterImage, px, py, ps, ps);
    else { ctx.fillStyle = '#1a1020'; ctx.fillRect(px, py, ps, ps); ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(ps * .09)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.fillText('8-BIT FINGERS', pcx, py + ps * .2); }
    ctx.fillStyle = '#e8e2c8cc'; for (const [x, y] of [[px, py], [px + ps, py]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(x === px ? -.6 : .6); ctx.fillRect(-ps * .08, -ps * .025, ps * .16, ps * .05); ctx.restore(); }
    ctx.restore();
    // Disco ball and sweeping light beams.
    const ballR = big * .065, ballX = cx + S.w * .12, ballY = ballR + 14;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 2 + Math.sin(time * (.7 + i * .13) + i) * 1.1, len = big * 1.3, hue = (i * 60 + time * 40) % 360;
      ctx.fillStyle = `hsla(${hue},100%,60%,${.12 + pulse * .2})`; ctx.beginPath(); ctx.moveTo(ballX, ballY);
      ctx.lineTo(ballX + Math.cos(a - .08) * len, ballY + Math.sin(a - .08) * len); ctx.lineTo(ballX + Math.cos(a + .08) * len, ballY + Math.sin(a + .08) * len); ctx.fill();
    }
    ctx.restore();
    line(ballX, 0, ballX, ballY - ballR, '#8e97a9', 2);
    ctx.save(); ctx.beginPath(); ctx.arc(ballX, ballY, ballR, 0, TAU); ctx.clip();
    for (let y = -ballR; y < ballR; y += ballR / 4) for (let x = -ballR; x < ballR; x += ballR / 4) { const lit = Math.sin(time * 4 + x * 3 + y * 5) > .4; ctx.fillStyle = lit ? '#ffffff' : (x + y) % 2 ? '#9aa3b5' : '#5d6474'; ctx.fillRect(ballX + x + mod(time * 30, ballR / 4) - ballR / 4, ballY + y, ballR / 4 - 1, ballR / 4 - 1); }
    ctx.restore();
    for (let i = 0; i < 10; i++) { const a = random(i) * TAU + time * .4, r = big * (.2 + random(i + 3) * .5), x = ballX + Math.cos(a) * r, y = ballY + Math.abs(Math.sin(a)) * r * 1.2; if (Math.sin(time * 6 + i) > .3) { line(x - 4, y, x + 4, y, '#ffffff', 2); line(x, y - 4, x, y + 4, '#ffffff', 2); } }
    // Dance floor tiles flashing to the beat.
    const floorTop = S.h * .78, tile = S.w / 10;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const on = Math.sin(time * 5 + i * 1.7 + j * 2.3 + pulse * 6) > 0; ctx.fillStyle = on ? `hsl(${(i * 36 + j * 50 + time * 60) % 360},90%,${45 + pulse * 25}%)` : '#1c1030'; ctx.fillRect(S.x + i * tile + 1, floorTop + j * (S.h - floorTop) / 3 + 1, tile - 2, (S.h - floorTop) / 3 - 2); }
    // DJ booth: two decks, DJ MoFi with headphones behind them.
    const boothW = big * .62, boothH = big * .14, bx = cx - boothW / 2, by = floorTop - boothH;
    const mofiSize = big * .42, bob = Math.sin(time * MUZAK_BPM / 60 * Math.PI) * big * .012 * (1 + pulse * 2);
    const enter = 1 - Math.pow(1 - k, 3);
    drawTerminatorCat(cx, by - mofiSize * .18 + bob + (1 - enter) * S.h * .6, mofiSize, false, { kind: 0, d: null, scaredUntil: 0 }, big * .04);
    // Headphones and shades.
    const hy = by - mofiSize * .18 + bob + (1 - enter) * S.h * .6;
    ctx.strokeStyle = '#1b1e28'; ctx.lineWidth = Math.max(3, mofiSize * .04); ctx.beginPath(); ctx.arc(cx, hy - mofiSize * .05, mofiSize * .44, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    for (const side of [-1, 1]) { ctx.fillStyle = '#ff2b6a'; ctx.beginPath(); ctx.ellipse(cx + side * mofiSize * .42, hy - mofiSize * .02, mofiSize * .07, mofiSize * .11, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#0b0a12'; ctx.fillRect(cx - mofiSize * .26, hy - mofiSize * .14, mofiSize * .52, mofiSize * .1);
    ctx.fillStyle = '#ff1a1a'; ctx.fillRect(cx - mofiSize * .2, hy - mofiSize * .11, mofiSize * .1, mofiSize * .03);
    ctx.fillStyle = '#1b1e28'; ctx.fillRect(bx, by, boothW, boothH); ctx.strokeStyle = '#ff46bc'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, boothW, boothH);
    ctx.fillStyle = '#ff46bc'; ctx.font = `900 ${Math.round(boothH * .32)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DJ MOFI', cx, by + boothH * .62);
    for (const side of [-1, 1]) {
      const dx = cx + side * boothW * .32, dy = by + boothH * .15, rr = boothH * .55;
      ctx.fillStyle = '#2b3040'; ctx.beginPath(); ctx.ellipse(dx, dy, rr * 1.15, rr * .45, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(dx, dy); ctx.scale(1, .4); drawVinyl(0, 0, rr, time * 6 * side); ctx.restore();
    }
    // The record for the chosen song flies from the crate onto the left deck.
    if (dj.record && time - dj.record.at < .7) {
      const q = (time - dj.record.at) / .7, fx = lerp(bx - boothW * .2, cx - boothW * .32, q), fy = lerp(by - big * .3, by + boothH * .15, q) - Math.sin(q * Math.PI) * big * .15;
      drawVinyl(fx, fy, boothH * .55, q * 12);
    }
    // Our racer dancing on the floor.
    const m = machines[shipIndex], dance = Math.sin(time * MUZAK_BPM / 60 * Math.PI);
    drawShip(S.x + S.w * .82, floorTop + (S.h - floorTop) * .35 - Math.abs(dance) * big * .03, big * .16, m.color, m.dark, dance * .6, true, false, true, dance * .2);
  }
  // ==== More cutscenes (after the elevator and the car wash): a random one before every race once all have been seen.
  // Running gag in each: it ends with our racer under tension, blowing up, and the picture bursting into the race.
  const sceneSize = () => Math.min(Math.min(W, H) * .24, 170);
  const sceneFloor = () => H * .8;
  // Our racer in a scene: walking or standing (or without legs), shaking and sparking before the blast, then the blast.
  function sceneHero(t, T, x, y, size, o = {}) {
    const tension = clamp((t - T.tension) / (T.boom - T.tension), 0, 1), m = machines[shipIndex];
    intro.hero = { x, y, size };
    if (t >= T.boom) { if (intro.burst) drawExplosion(x, y, size * .9, intro.burst); return; }
    const jx = tension ? (Math.random() - .5) * size * .18 * tension : 0, jy = (tension ? (Math.random() - .5) * size * .1 * tension : 0) + (o.dy || 0);
    if (o.legs === false) drawShip(x + jx, y + jy, size, m.color, m.dark, o.tilt || 0, true, false, true, o.spin || 0);
    else drawWalker(x + jx, y + jy, size, !!o.walking, o.look || 0, Math.max(o.blush || 0, tension));
    if (o.overlay) o.overlay(x + jx, y + jy);
    drawTension(x, y + (o.dy || 0), size, tension);
  }
  const walkX = (t, t0, t1, from, to) => lerp(from, to, 1 - Math.pow(1 - clamp((t - t0) / (t1 - t0), 0, 1), 2));
  function sceneTitle(text, color, y = H * .09) {
    ctx.font = `900 ${Math.round(Math.min(W * .065, 48))}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = color; ctx.shadowBlur = 16; ctx.fillStyle = color; ctx.fillText(text, W / 2, y); ctx.shadowBlur = 0;
  }
  function sceneEnd(t, T) { if (t >= T.boom) drawCrashLayer(); }
  function partyHat(x, y, s) { polygon([[x - s * .5, y], [x + s * .5, y], [x, y - s * 1.2]], '#ffd24a', '#ff4eb8', 2); ctx.fillStyle = '#ff4eb8'; ctx.beginPath(); ctx.arc(x, y - s * 1.2, s * .15, 0, TAU); ctx.fill(); }
  function bigText(text, x, y, color, sizePx, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `900 ${Math.round(sizePx)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(3, sizePx * .08); ctx.strokeStyle = '#0b0712'; ctx.strokeText(text, 0, 0); ctx.fillStyle = color; ctx.fillText(text, 0, 0); ctx.restore();
  }
  const PARTY_BARS = [
    { chord: [60, 64, 67, 72], bass: [36, 43], melody: [[0, 72, 1], [1, 74, 1], [2, 76, 2], [4, 79, 2], [6, 76, 2]] },
    { chord: [57, 60, 65, 69], bass: [41, 48], melody: [[0, 77, 2], [2, 76, 2], [4, 74, 4]] },
    { chord: [59, 62, 67, 71], bass: [43, 50], melody: [[0, 74, 1], [1, 76, 1], [2, 77, 2], [4, 79, 2], [6, 74, 2]] },
    { chord: [60, 64, 67, 72], bass: [36, 43], melody: [[0, 72, 6]] },
  ];

  // ---- 3. Birthday party: blow out the candles... trick candles. Blow harder... and harder.
  const BDAY = { walkIn: .3, sing: 2.6, wish: 4.6, blow1: 5.6, relight1: 6.3, blow2: 7, relight2: 7.6, trick: 7.9, blow3: 8.7, relight3: 9.3, tension: 9.6, boom: 12 };
  function drawBirthday(t) {
    const T = BDAY, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a1250'); bg.addColorStop(1, '#14061f'); ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);
    // Garland and balloons.
    for (let i = 0; i < 14; i++) { const x = W * i / 13, y = H * .16 + Math.sin(i * 1.3) * 6; polygon([[x - W / 30, y], [x + W / 30, y], [x, y + big * .06]], ['#ff4eb8', '#4df8ff', '#ffd24a', '#7dff3a'][i % 4]); }
    line(0, H * .16, W, H * .16, '#ffffff66', 2);
    for (let i = 0; i < 5; i++) { const x = W * (.08 + i * .21), y = H * .32 + Math.sin(time * 1.5 + i) * 10; line(x, y + big * .05, x + Math.sin(time + i) * 6, y + big * .2, '#ffffff88', 1.5); ctx.fillStyle = ['#ff4eb8', '#4df8ff', '#ffd24a', '#9d6aff', '#7dff3a'][i]; ctx.beginPath(); ctx.ellipse(x, y, big * .04, big * .05, 0, 0, TAU); ctx.fill(); }
    sceneTitle('HAPPY BIRTHDAY', '#ffd24a', H * .08);
    ctx.fillStyle = '#2a1238'; ctx.fillRect(-20, floorY, W + 40, H);
    // Table with the cake and five (trick) candles.
    const tableX = W * .66, tableY = floorY - size * .45, tw = size * 1.8;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(tableX - tw / 2, tableY, tw, size * .12); line(tableX - tw * .4, tableY, tableX - tw * .4, floorY, '#c9b8d8', 6); line(tableX + tw * .4, tableY, tableX + tw * .4, floorY, '#c9b8d8', 6);
    const cw = size * 1.1, cy = tableY - size * .45;
    ctx.fillStyle = '#ff9bd2'; ctx.fillRect(tableX - cw / 2, cy, cw, size * .45); ctx.fillStyle = '#fff0f8'; ctx.fillRect(tableX - cw / 2, cy, cw, size * .1);
    for (let i = 0; i < 7; i++) { ctx.fillStyle = '#fff0f8'; ctx.beginPath(); ctx.arc(tableX - cw / 2 + cw * (i + .5) / 7, cy + size * .1, size * .05, 0, Math.PI); ctx.fill(); }
    const out = (t > T.blow1 + .15 && t < T.relight1) || (t > T.blow2 + .15 && t < T.relight2) || (t > T.blow3 + .15 && t < T.relight3);
    for (let i = 0; i < 5; i++) {
      const x = tableX - cw * .35 + cw * .7 * i / 4, top = cy - size * .22;
      ctx.fillStyle = ['#4df8ff', '#ffd24a', '#ff4eb8', '#7dff3a', '#9d6aff'][i]; ctx.fillRect(x - size * .025, top, size * .05, size * .22);
      if (!out) { const f = 1 + Math.sin(time * 20 + i) * .15; ctx.fillStyle = '#ffb14a'; ctx.beginPath(); ctx.ellipse(x, top - size * .06, size * .035 * f, size * .07 * f, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.ellipse(x, top - size * .05, size * .015, size * .035, 0, 0, TAU); ctx.fill(); }
      else { ctx.globalAlpha = .5; line(x, top, x + Math.sin(time * 3 + i) * size * .05, top - size * .25, '#cfcfcf', 2); ctx.globalAlpha = 1; }
    }
    // Guests in party hats: the pink racer and a terminator cat.
    const guestY = floorY - size * .58;
    drawPinkRacer(W * .16, guestY, size * .8, false, Math.sin(time * 3) > .7); partyHat(W * .16, guestY - size * .45, size * .18);
    drawTerminatorCat(tableX + tw * .45, tableY - size * .45, size * .8, false, { kind: 0, d: null, scaredUntil: 0 }, size * .1); partyHat(tableX + tw * .45, tableY - size * .78, size * .16);
    // Confetti while they sing.
    if (t > T.sing && t < T.sing + 3) for (let i = 0; i < 60; i++) { const q = mod((t - T.sing) * .5 + random(i), 1); ctx.fillStyle = ['#ff4eb8', '#4df8ff', '#ffd24a', '#7dff3a'][i % 4]; ctx.fillRect(random(i + 9) * W + Math.sin(time * 3 + i) * 10, q * H, 6, 10); }
    // Our racer walks up to the cake and blows... and blows.
    const x = walkX(t, T.walkIn, T.walkIn + 2, -size, tableX - tw * .62), y = floorY - size * .58;
    const blowing = [T.blow1, T.blow2, T.blow3].find(b => t > b - .1 && t < b + .5);
    sceneHero(t, T, x, y, size, { walking: t > T.walkIn && t < T.walkIn + 2, blush: t > T.trick ? .6 : 0, overlay: blowing === undefined ? null : (hx, hy) => {
      const power = blowing === T.blow3 ? 2 : 1;
      for (let i = 0; i < 6 * power; i++) { const q = mod(time * 3 + i / 6, 1); ctx.globalAlpha = 1 - q; line(hx + size * .3 + q * size * 1.2, hy - size * .1 + (i - 3) * 6, hx + size * .5 + q * size * 1.2, hy - size * .1 + (i - 3) * 6, '#ffffff', 2); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#ff9bd2'; for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + side * size * .2, hy - size * .02, size * .1, 0, TAU); ctx.fill(); }
    } });
    if (t > T.sing && t < T.sing + 2) drawBubble(W * .16, guestY - size * .7, 'Happy birthday!', '#ff4fa8');
    if (t > T.wish && t < T.wish + 1.6) drawBubble(tableX + tw * .45, tableY - size * 1.05, 'Make a wish!', '#ff2b2b');
    if (t > T.trick && t < T.trick + 1.8) drawBubble(x, y - size * .75, 'Trick candles?!', machines[shipIndex].color);
    sceneEnd(t, T);
  }

  // ---- 4. Red light: it stays red. And red. Green for a blink, then red. A snail crosses. It finally turns green... too late.
  const REDL = { rollIn: .3, comeOn: 2.8, green: 5, seriously: 5.6, snail: 6.4, rev: 8.6, tension: 9.4, boom: 11.8 };
  function drawRedLight(t) {
    const T = REDL, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#070b1e'; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 50; i++) { ctx.fillStyle = '#ffffff'; ctx.globalAlpha = .3 + random(i) * .6; ctx.fillRect(random(i + 1) * W, random(i + 2) * H * .5, 2, 2); } ctx.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const w = W / 9, h = H * (.2 + random(i + 30) * .3); ctx.fillStyle = '#121a36'; ctx.fillRect(i * w, floorY - h, w - 4, h); for (let k = 0; k < 6; k++) if (random(i * 9 + k) > .5) { ctx.fillStyle = '#ffd24a55'; ctx.fillRect(i * w + 8 + (k % 2) * w * .4, floorY - h + 12 + Math.floor(k / 2) * 22, w * .2, 10); } }
    ctx.fillStyle = '#1c1f2c'; ctx.fillRect(-20, floorY, W + 40, H);
    for (let i = 0; i < 7; i++) { ctx.fillStyle = '#e8e8e8'; ctx.fillRect(W * .52 + i * size * .32, floorY + 8, size * .18, H - floorY - 16); }
    line(W * .5, floorY + 4, W * .5, H, '#ffffff', 6);
    // The traffic light: red, red, red... green for a blink... red. Green at last, just as it is too late.
    const green = (t > T.green && t < T.green + .25) || t > T.boom - .2, lx = W * .8, ly = H * .22, lw = big * .1;
    line(lx, ly, lx, floorY, '#5d6474', 8);
    ctx.fillStyle = '#1b1e28'; ctx.fillRect(lx - lw / 2, ly - lw * 1.6, lw, lw * 3.2); ctx.strokeStyle = '#8e97a9'; ctx.lineWidth = 3; ctx.strokeRect(lx - lw / 2, ly - lw * 1.6, lw, lw * 3.2);
    for (const lamp of [{ k: -1, color: '#ff2b2b', on: !green }, { k: 0, color: '#ffb14a', on: false }, { k: 1, color: '#3dff7a', on: green }]) { ctx.fillStyle = lamp.on ? lamp.color : '#2b2f3e'; if (lamp.on) { ctx.shadowColor = lamp.color; ctx.shadowBlur = 30; } ctx.beginPath(); ctx.arc(lx, ly + lamp.k * lw * 1.02, lw * .38, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; }
    // A snail in a helmet takes its time across the crosswalk.
    if (t > T.snail) {
      const sx = lerp(W * .95, W * .55, clamp((t - T.snail) / 6, 0, 1)), sy = floorY + (H - floorY) * .45, s = size * .3;
      ctx.fillStyle = '#c9a26a'; ctx.beginPath(); ctx.ellipse(sx, sy, s * .7, s * .22, 0, 0, TAU); ctx.fill();
      line(sx - s * .55, sy - s * .15, sx - s * .7, sy - s * .5, '#c9a26a', 3); line(sx - s * .45, sy - s * .15, sx - s * .5, sy - s * .5, '#c9a26a', 3);
      ctx.fillStyle = '#b05a2a'; ctx.beginPath(); ctx.arc(sx + s * .1, sy - s * .3, s * .38, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + s * .1, sy - s * .3, s * .2, 0, TAU * .8); ctx.stroke();
      ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(sx + s * .1, sy - s * .55, s * .25, Math.PI, TAU); ctx.fill();
    }
    // Our racer waits at the line, tapping, then revs the engine harder and harder.
    const x = walkX(t, T.rollIn, T.rollIn + 1.7, -size, W * .36), y = floorY - size * .58, revving = t > T.rev;
    sceneHero(t, T, x, y, size, { walking: t > T.rollIn && t < T.rollIn + 1.7, dy: !revving && t > 2 && Math.sin(time * 8) > .5 ? -size * .02 : 0, overlay: revving ? (hx, hy) => {
      for (const side of [-1, 1]) { const f = size * (.4 + Math.random() * .4 + (t - T.rev) * .2); polygon([[hx + side * size * .3 - size * .06, hy + size * .25], [hx + side * size * .3 + size * .06, hy + size * .25], [hx + side * size * .3, hy + size * .25 + f]], Math.random() > .5 ? '#5cfbff' : '#ffb14a'); }
    } : null });
    if (t > T.comeOn && t < T.comeOn + 2) drawBubble(x, y - size * .75, 'Come on... come on!', machines[shipIndex].color);
    if (t > T.seriously && t < T.seriously + 1.8) drawBubble(x, y - size * .75, 'Seriously?!', '#ff2b2b');
    sceneEnd(t, T);
  }

  // ---- 5. Hiccups: water does not help, holding the breath does not help... a terminator cat yells BOO!
  const HIC = { walkIn: .3, water: 3.6, hold: 6, boo: 8.5, tension: 9, boom: 11.4, hics: [1.7, 2.6, 3.3, 4.9, 5.6, 7.3, 8.1] };
  function drawHiccups(t) {
    const T = HIC, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#2a2f3a'; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#3a4050'; ctx.fillRect(W * .1, H * .15, W * .8, H * .4);
    for (let i = 0; i < 12; i++) for (let k = 0; k < 5; k++) { ctx.fillStyle = '#2a2f3a'; ctx.beginPath(); ctx.arc(W * .12 + i * W * .067, H * .18 + k * H * .08, 3, 0, TAU); ctx.fill(); }
    line(W * .2, H * .25, W * .2, H * .42, '#c9d2e3', 6); line(W * .3, H * .22, W * .36, H * .38, '#ffd24a', 8); ctx.strokeStyle = '#ff7a2e'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W * .75, H * .32, big * .05, 0, TAU); ctx.stroke();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#3a3f4c' : '#20232c'; ctx.fillRect(W * i / 12, floorY, W / 12 + 1, H); }
    sceneTitle('HIC!', '#7dfcff', H * .08);
    const x = walkX(t, T.walkIn, T.walkIn + 1.4, -size, W * .42), baseY = floorY - size * .58;
    const lastHic = T.hics.filter(h => t >= h).pop(), sinceHic = lastHic === undefined ? 9 : t - lastHic;
    let dy = sinceHic < .3 ? -Math.sin(sinceHic / .3 * Math.PI) * size * .25 : 0;
    if (t > T.boo) dy = -Math.sin(clamp((t - T.boo) / .5, 0, 1) * Math.PI) * size * .7;
    const holding = t > T.hold && t < T.hold + 2.2;
    // A glass of water with a straw.
    if (t > T.water && t < T.hold) { const gx = x + size * .55, gy = floorY - size * .45, level = 1 - clamp((t - T.water - .4) / 1.8, 0, 1); ctx.fillStyle = '#7dd8ff88'; ctx.fillRect(gx - size * .1, gy + size * .4 * (1 - level), size * .2, size * .4 * level); ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 2; ctx.strokeRect(gx - size * .1, gy, size * .2, size * .4); line(gx, gy + size * .3, gx - size * .25, gy - size * .25, '#ff4eb8', 3); }
    // The terminator cat sneaks up from behind the bench and yells BOO!
    const catRise = clamp((t - (T.boo - .8)) / .5, 0, 1);
    if (catRise > 0) drawTerminatorCat(x + size * 1.2, floorY - size * .4 - catRise * size * .5, size * 1.1, false, { kind: 0, d: null, scaredUntil: 0 }, size * .15);
    ctx.fillStyle = '#5a4030'; ctx.fillRect(x + size * .7, floorY - size * .35, size, size * .35);
    sceneHero(t, T, x, baseY, size, { walking: t > T.walkIn && t < T.walkIn + 1.4, dy, overlay: holding ? (hx, hy) => {
      ctx.globalAlpha = .45; ctx.fillStyle = '#4a7dff'; ctx.beginPath(); ctx.arc(hx, hy - size * .1, size * .55, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#9fb8ff'; for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(hx + side * size * .22, hy - size * .02, size * .12, 0, TAU); ctx.fill(); }
    } : null });
    if (sinceHic < .6 && t < T.boo) bigText('HIC!', x + size * .5, baseY - size * .7 - sinceHic * 40, '#7dfcff', Math.min(W * .07, 46), -.2);
    if (t > T.water && t < T.water + 2) drawBubble(x, baseY - size * .8, 'Hic! Water... hic!', machines[shipIndex].color);
    if (holding) drawBubble(x, baseY - size * .8, 'Hmmmmph!', '#4a7dff');
    if (t > T.boo && t < T.boo + 1.6) bigText('BOO!', x + size * 1.3, floorY - size * 1.6, '#ff2b2b', Math.min(W * .12, 90), .15);
    sceneEnd(t, T);
  }

  // ---- 6. Meditation: ommm... a fly. Ommm... more flies. Ommmmm...
  const ZEN = { sit: .3, om: 1.4, fly: 3, land: 4.6, calm: 6, flies: 7.6, tension: 9.6, boom: 12 };
  function zenFly(t, i, x, y, size) {
    const k = t * (1.3 + i * .21) + i * 2, fx = x + Math.cos(k * 2.1) * size * (.9 + i * .1), fy = y - size * .4 + Math.sin(k * 3.3) * size * .5;
    return [fx, fy];
  }
  function drawFlyAt(fx, fy) {
    ctx.fillStyle = '#ffffff88'; const flap = Math.sin(time * 60) * 3; ctx.beginPath(); ctx.ellipse(fx - 3, fy - 4, 4, 2 + flap * .3, -.5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(fx + 3, fy - 4, 4, 2 - flap * .3, .5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#111111'; ctx.beginPath(); ctx.arc(fx, fy, 3.5, 0, TAU); ctx.fill();
  }
  function drawZen(t) {
    const T = ZEN, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, floorY); bg.addColorStop(0, '#ff9b5a'); bg.addColorStop(1, '#ff5a8a'); ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(W / 2, floorY - big * .05, big * .2, Math.PI, TAU); ctx.fill();
    for (const bx of [W * .06, W * .12, W * .88, W * .94]) { line(bx, 0, bx, floorY, '#2f7a3a', 10); for (let y = 40; y < floorY; y += 60) line(bx - 6, y, bx + 6, y, '#1f5a2a', 4); }
    ctx.fillStyle = '#e8d8b8'; ctx.fillRect(-20, floorY, W + 40, H);
    ctx.strokeStyle = '#c9b48a'; ctx.lineWidth = 2; for (let r = 1; r < 6; r++) { ctx.beginPath(); ctx.ellipse(W / 2, floorY + (H - floorY) * .5, r * W * .09, r * (H - floorY) * .12, 0, 0, TAU); ctx.stroke(); }
    sceneTitle('OMMM', '#ffffff', H * .08);
    const x = W / 2, y = floorY - size * .45, breathe = Math.sin(time * 1.4) * size * .03;
    const flies = t < T.fly ? 0 : t < T.flies ? 1 : 1 + Math.min(5, Math.floor((t - T.flies) * 3));
    const vein = clamp((t - T.calm) / 3, 0, 1);
    sceneHero(t, T, x, y, size, { legs: false, dy: breathe, overlay: vein > 0 ? (hx, hy) => {
      const vx = hx + size * .25, vy = hy - size * .35, s = size * .08 * (1 + vein);
      for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) line(vx + Math.cos(a) * s * .3, vy + Math.sin(a) * s * .3, vx + Math.cos(a + .4) * s, vy + Math.sin(a + .4) * s, '#ff2b2b', 3);
    } : null });
    for (let i = 0; i < flies && t < T.boom; i++) {
      let [fx, fy] = zenFly(t, i, x, y, size);
      if (i === 0 && t > T.land && t < T.land + 1.2) [fx, fy] = [x, y - size * .55];
      drawFlyAt(fx, fy);
    }
    if (t > T.om && t < T.om + 2.4) drawBubble(x, y - size * .8, 'Ommm...', '#ffffff');
    if (t > T.calm && t < T.calm + 2.6) drawBubble(x, y - size * .8, 'Ommm... calm... ommm...', '#ffffff');
    sceneEnd(t, T);
  }
  function zenUpdate(t, dt, state) {
    if (t < ZEN.fly || time < (state.nextBuzz || 0)) return;
    const flies = t < ZEN.flies ? 1 : 1 + Math.min(5, Math.floor((t - ZEN.flies) * 3));
    state.nextBuzz = time + .18; playToneSweep(190 + Math.random() * 60, 230 + Math.random() * 60, .2, 'sawtooth', .006 + flies * .003);
  }

  // ---- 7. Gas station: "Fill her up!" – the price counter does not stop.
  const GAS = { rollIn: .3, fill: 2.4, pump: 3.4, shock: 8, tension: 9, boom: 11.4 };
  const gasPrice = t => t < GAS.pump ? 0 : Math.floor(Math.pow(10, 1 + (t - GAS.pump) * .95));
  function drawGasStation(t) {
    const T = GAS, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#0a0716'; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#1b1e28'; ctx.fillRect(W * .05, H * .14, W * .9, big * .08);
    ctx.strokeStyle = '#4df8ff'; ctx.lineWidth = 3; ctx.strokeRect(W * .05, H * .14, W * .9, big * .08);
    sceneTitle('⚡ PLASMA STATION ⚡', '#4df8ff', H * .14 + big * .04);
    for (const px of [W * .2, W * .8]) line(px, H * .14 + big * .08, px, floorY, '#5d6474', 10);
    ctx.fillStyle = '#16131f'; ctx.fillRect(-20, floorY, W + 40, H);
    // The pump with its display; the hose goes to the racer.
    const pumpX = W * .7, pw = big * .16, ph = big * .42, pumpY = floorY - ph;
    ctx.fillStyle = '#c0143c'; ctx.fillRect(pumpX - pw / 2, pumpY, pw, ph); ctx.fillStyle = '#0b0a12'; ctx.fillRect(pumpX - pw * .4, pumpY + ph * .1, pw * .8, ph * .32);
    const price = gasPrice(t), shown = t > T.shock + .6 ? '∞ CR' : `${price.toLocaleString('en-US').replace(/,/g, ' ')} CR`;
    ctx.font = `700 ${Math.round(pw * .14)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7dff3a'; ctx.fillText('PLASMA 98', pumpX, pumpY + ph * .17); ctx.fillStyle = t > T.shock ? (Math.sin(time * 14) > 0 ? '#ff2b2b' : '#ffd24a') : '#ffd24a'; ctx.fillText(shown, pumpX, pumpY + ph * .32);
    const x = walkX(t, T.rollIn, T.rollIn + 1.8, -size, W * .36), y = floorY - size * .58;
    if (t > T.pump - .4) { ctx.strokeStyle = '#1b1e28'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(pumpX - pw / 2, pumpY + ph * .6); ctx.quadraticCurveTo(lerp(pumpX, x, .5), floorY + 20, x + size * .35, y - size * .05); ctx.stroke(); }
    const shocked = t > T.shock;
    sceneHero(t, T, x, y, size, { walking: t > T.rollIn && t < T.rollIn + 1.8, dy: shocked && t < T.shock + .4 ? -Math.sin((t - T.shock) / .4 * Math.PI) * size * .4 : 0, overlay: shocked ? (hx, hy) => { bigText('!!', hx, hy - size * .7, '#ff2b2b', size * .4); } : null });
    if (t > T.fill && t < T.fill + 1.8) drawBubble(x, y - size * .8, 'Fill her up, please!', machines[shipIndex].color);
    if (t > T.shock + .1 && t < T.shock + 1.8) drawBubble(x, y - size * .95, 'How much?!', '#ff2b2b');
    sceneEnd(t, T);
  }
  function gasUpdate(t, dt, state) {
    if (t < GAS.pump || time < (state.nextTick || 0)) return;
    state.nextTick = time + Math.max(.03, .14 - (t - GAS.pump) * .02); soundEffect(1800 + Math.random() * 400, .03, 'square');
  }

  // ---- 8. Driving test: park between the cones. Cone. Other cone. FAILED.
  const TEST = { walkIn: .3, park: 2.3, try1: 3.4, bump1: 4.1, try2: 4.6, bump2: 5.3, parked: 5.9, failed: 6.6, tension: 8.8, boom: 11 };
  function drawDrivingTest(t) {
    const T = TEST, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#7fb8e8'; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#ffffffcc'; const cx = mod(W * (i * .3 + .1) + time * 12, W + 200) - 100; ctx.beginPath(); ctx.ellipse(cx, H * (.15 + i * .07), big * .1, big * .035, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#3a3f4c'; ctx.fillRect(-20, floorY - size * .1, W + 40, H);
    line(0, floorY + (H - floorY) * .5, W, floorY + (H - floorY) * .5, '#ffffff', 4);
    sceneTitle('DRIVING TEST', '#ffffff', H * .08);
    // Two cones; each one gets knocked flying.
    const coneL = W * .44, coneR = W * .66, cy = floorY + size * .05;
    for (const [cx0, hit, dir] of [[coneL, T.bump2, -1], [coneR, T.bump1, 1]]) {
      const k = t > hit ? t - hit : 0, cx = cx0 + dir * k * size * 2.5, cyy = cy - (k ? Math.sin(Math.min(k, 1) * Math.PI) * size * .8 : 0);
      ctx.save(); ctx.translate(cx, cyy); ctx.rotate(dir * k * 8);
      polygon([[-size * .12, 0], [size * .12, 0], [0, -size * .38]], '#ff7a2e'); ctx.fillStyle = '#ffffff'; ctx.fillRect(-size * .07, -size * .2, size * .14, size * .05); ctx.restore();
    }
    // The examiner: a terminator cat with glasses and a clipboard.
    const ex = W * .86, ey = floorY - size * .7;
    drawTerminatorCat(ex, ey, size * 1.1, false, { kind: 0, d: null, scaredUntil: 0 }, size * .1);
    ctx.strokeStyle = '#0b0712'; ctx.lineWidth = 3; for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(ex + side * size * .17, ey - size * .08, size * .1, 0, TAU); ctx.stroke(); } line(ex - size * .07, ey - size * .08, ex + size * .07, ey - size * .08, '#0b0712', 3);
    ctx.fillStyle = '#c9a26a'; ctx.fillRect(ex - size * .5, ey + size * .25, size * .32, size * .42); ctx.fillStyle = '#ffffff'; ctx.fillRect(ex - size * .47, ey + size * .3, size * .26, size * .34);
    // Our racer: in, too far, back, too far, finally in the gap.
    let x = walkX(t, T.walkIn, T.walkIn + 1.8, -size, W * .24);
    if (t > T.try1) x = walkX(t, T.try1, T.bump1, W * .24, coneR - size * .15);
    if (t > T.try2) x = walkX(t, T.try2, T.bump2, coneR - size * .15, coneL + size * .15);
    if (t > T.parked) x = walkX(t, T.parked, T.parked + .5, coneL + size * .15, (coneL + coneR) / 2);
    const y = floorY - size * .58, moving = (t > T.walkIn && t < T.walkIn + 1.8) || (t > T.try1 && t < T.bump1) || (t > T.try2 && t < T.bump2) || (t > T.parked && t < T.parked + .5);
    sceneHero(t, T, x, y, size, { walking: moving, look: t > T.try2 && t < T.bump2 ? -1 : 0, blush: t > T.failed ? .8 : 0 });
    if (t > T.park && t < T.park + 1.8) drawBubble(ex, ey - size * .6, 'Park between the cones, please.', '#ff2b2b');
    if (t > T.failed) {
      const k = clamp((t - T.failed) / .25, 0, 1);
      bigText('FAILED', W / 2, H * .42, '#ff2b2b', Math.min(W * .16, 130) * (2 - k), -.18);
      if (t < T.failed + 1.6) drawBubble(ex, ey - size * .6, 'Failed!', '#ff2b2b');
    }
    sceneEnd(t, T);
  }

  // ---- 9. Flower meadow: pollen. "Ah... ah..." – gone. A butterfly lands on the nose. "Ah... ah... AAAH..." ACHOO = BOOM.
  const SNEEZE = { walkIn: .3, pollen: 1.8, ah1: 2.8, gone: 4.6, fly: 5.4, land: 6.6, ah2: 7, tension: 8, boom: 10.6 };
  function drawSneeze(t) {
    const T = SNEEZE, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, floorY); bg.addColorStop(0, '#5ec8ff'); bg.addColorStop(1, '#c8f0ff'); ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#fff3a0'; ctx.shadowColor = '#ffe14a'; ctx.shadowBlur = 40; ctx.beginPath(); ctx.arc(W * .85, H * .14, big * .07, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#6ccf4a'; ctx.beginPath(); ctx.ellipse(W * .25, floorY + 10, W * .45, H * .12, 0, Math.PI, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(W * .8, floorY + 10, W * .4, H * .09, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#4fb33a'; ctx.fillRect(-20, floorY, W + 40, H);
    sceneTitle('SPRING', '#ff4eb8', H * .08);
    // Flowers sway in the breeze.
    for (let i = 0; i < 16; i++) {
      const fx = W * (i + .5) / 16 + (random(i + 70) - .5) * 20, fy = floorY + (H - floorY) * (.15 + random(i + 80) * .7), sway = Math.sin(time * 2 + i) * 5, s = big * (.018 + random(i + 90) * .012);
      line(fx, fy, fx + sway, fy - s * 3, '#2f7a2a', 2);
      ctx.fillStyle = ['#ff4eb8', '#ffd24a', '#ffffff', '#9d6aff', '#ff7a2e'][i % 5]; for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + time * .3; ctx.beginPath(); ctx.arc(fx + sway + Math.cos(a) * s, fy - s * 3 + Math.sin(a) * s, s * .7, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.arc(fx + sway, fy - s * 3, s * .6, 0, TAU); ctx.fill();
    }
    const x = walkX(t, T.walkIn, T.walkIn + 1.5, -size, W * .4), y = floorY - size * .58;
    // Pollen drifts around the racer, thicker and thicker.
    const pollen = t < T.pollen ? 0 : Math.min(70, Math.floor((t - T.pollen) * 9));
    for (let i = 0; i < pollen; i++) { const a = time * (.4 + random(i) * .6) + i, r = size * (.5 + random(i + 3) * 1.3); ctx.fillStyle = '#ffe14acc'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y - size * .2 + Math.sin(a * 1.3) * r * .6, 2 + random(i + 5) * 2, 0, TAU); ctx.fill(); }
    // "Ah... ah...": the racer leans back and swells up; the second time it does not stop.
    const ah = t > T.ah1 && t < T.gone ? clamp((t - T.ah1) / 1.4, 0, 1) * (t < T.gone - .3 ? 1 : (T.gone - t) / .3) : t > T.ah2 ? clamp((t - T.ah2) / 1.2, 0, 1) : 0;
    sceneHero(t, T, x, y, size * (1 + ah * .12), { walking: t > T.walkIn && t < T.walkIn + 1.5, dy: -ah * size * .12, blush: ah * .4, overlay: ah > 0 ? (hx, hy) => {
      ctx.fillStyle = '#ff8fb0'; ctx.beginPath(); ctx.arc(hx + size * .42, hy - size * .05, size * (.06 + ah * .05 + Math.sin(time * 30) * .01), 0, TAU); ctx.fill();
    } : null });
    // A butterfly flutters in and lands right on the nose.
    if (t > T.fly && t < T.boom) {
      const k = clamp((t - T.fly) / (T.land - T.fly), 0, 1), bx = lerp(W * 1.05, x + size * .42, k) + (k < 1 ? Math.sin(time * 5) * size * .3 : 0), by = lerp(H * .3, y - size * .18, k) + (k < 1 ? Math.cos(time * 7) * size * .2 : 0);
      const flap = Math.abs(Math.sin(time * (k < 1 ? 16 : 5))), wing = size * .14;
      for (const side of [-1, 1]) { ctx.fillStyle = side < 0 ? '#ff7ad9' : '#9d6aff'; ctx.beginPath(); ctx.ellipse(bx + side * wing * .5 * flap, by - wing * .2, wing * .55 * flap + 1, wing * .5, side * .4, 0, TAU); ctx.fill(); }
      line(bx, by - wing * .5, bx, by + wing * .3, '#1a1020', 3);
    }
    if (t > T.ah1 && t < T.ah1 + 1.6) drawBubble(x, y - size * .85, 'Ah... ah...', machines[shipIndex].color);
    if (t > T.gone && t < T.gone + 1.4) drawBubble(x, y - size * .85, 'Phew. Gone.', machines[shipIndex].color);
    if (t > T.ah2 && t < T.boom) drawBubble(x, y - size * 1, 'Ah... ah... AAAH...', '#ff2b2b');
    if (t > T.boom) bigText('ACHOO!', W / 2, H * .3, '#ffe14a', Math.min(W * .16, 130) * (1 + clamp(.2 - (t - T.boom), 0, .2) * 3), -.12);
    sceneEnd(t, T);
  }

  // ---- 10. Gym: a terminator cat coach keeps adding plates. "One more!" The bar bends... and so does the racer.
  const GYM = { walkIn: .3, lift: 2, more1: 3, light: 4.2, more2: 6.2, tension: 8, boom: 10.4, plates: [2, 3.5, 4.8, 5.6, 6.5, 7, 7.4, 7.8] };
  function drawGym(t) {
    const T = GYM, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#1d1a24'; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#2a2533' : '#24202d'; ctx.fillRect(W * i / 8, 0, W / 8 + 1, floorY); }
    // A wall mirror and a poster.
    ctx.fillStyle = '#9fb8d830'; ctx.fillRect(W * .06, H * .2, W * .26, H * .42); ctx.strokeStyle = '#c9d2e3'; ctx.lineWidth = 3; ctx.strokeRect(W * .06, H * .2, W * .26, H * .42);
    line(W * .1, H * .25, W * .16, H * .35, '#ffffff40', 3);
    sceneTitle('NO PAIN NO GAIN', '#ff7a2e', H * .08);
    ctx.fillStyle = '#121016'; ctx.fillRect(-20, floorY, W + 40, H); for (let i = 0; i < 10; i++) line(W * i / 10, floorY, W * i / 10 - 30, H, '#2a2533', 2);
    // Spare plates on a rack.
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#3a3a48'; ctx.beginPath(); ctx.arc(W * .9, floorY - size * (.2 + i * .14), size * .16, 0, TAU); ctx.fill(); }
    const x = walkX(t, T.walkIn, T.walkIn + 1.4, -size, W * .45), plates = T.plates.filter(p => t >= p).length;
    const strain = clamp((plates - 2) / 6, 0, 1), y = floorY - size * .58 + strain * size * .08;
    // Reps: up and down, slower with every plate; at the end the bar barely moves and shakes.
    const lifted = t > T.lift ? clamp((t - T.lift) / .4, 0, 1) : 0, rep = (Math.sin((t - T.lift) * (3 - strain * 2.4)) * .5 + .5) * (1 - strain * .8);
    sceneHero(t, T, x, y, size, { walking: t > T.walkIn && t < T.walkIn + 1.4, blush: strain * .8, overlay: lifted > 0 ? (hx, hy) => {
      const barY = hy - size * (.45 + lifted * (.25 + rep * .2)) + (strain > .6 ? Math.sin(time * 40) * 2 : 0), half = size * .95, sag = strain * size * .22;
      for (const side of [-1, 1]) line(hx + side * size * .3, hy - size * .05, hx + side * size * .45, barY + sag * .3, '#c9d2e3', size * .06);
      ctx.strokeStyle = '#d8dde8'; ctx.lineWidth = size * .05; ctx.beginPath(); ctx.moveTo(hx - half, barY + sag); ctx.quadraticCurveTo(hx, barY - sag * .6, hx + half, barY + sag); ctx.stroke();
      for (const side of [-1, 1]) for (let k = 0; k < plates; k++) {
        const px = hx + side * (half - size * .06 - k * size * .07), r = size * (.2 + (k % 2) * .04);
        ctx.fillStyle = ['#ff2b2b', '#2b6bff', '#ffd24a', '#3dff7a'][k % 4]; ctx.fillRect(px - size * .03, barY + sag - r, size * .06, r * 2);
      }
    } : null });
    // The coach with a whistle, hopping in place.
    const cx = W * .78, cy = floorY - size * .7 - Math.abs(Math.sin(time * 4)) * size * .05;
    drawTerminatorCat(cx, cy, size * 1.1, false, { kind: 0, d: null, scaredUntil: 0 }, size * .12);
    ctx.fillStyle = '#ffd24a'; ctx.fillRect(cx - size * .38, cy + size * .12, size * .14, size * .07); line(cx - size * .24, cy + size * .15, cx - size * .05, cy - size * .02, '#ffd24a', 2);
    if ((t > T.more1 && t < T.more1 + 1.4) || (t > T.more2 && t < T.more2 + 1.6)) drawBubble(cx, cy - size * .65, 'One more!', '#ff2b2b');
    if (t > T.light && t < T.light + 1.6) drawBubble(x, y - size * 1.25, 'Light weight...', machines[shipIndex].color);
    sceneEnd(t, T);
  }

  // ---- 11. Chili palace: "Is it spicy?" – "Nah, totally mild!" The gauge on the wall disagrees.
  const CHILI = { walkIn: .3, ask: 2, mild: 3.3, eat: 4.8, hot: 6, fire: 7.4, water: 7.8, tension: 8.6, boom: 11 };
  function drawChili(t) {
    const T = CHILI, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#3a0f12'; ctx.fillRect(-20, -20, W + 40, H + 40);
    for (let i = 0; i < 12; i++) { const cx = W * (i + .5) / 12; line(cx, 0, cx, H * .06 + (i % 2) * 8, '#2a0a0c', 2); polygon([[cx - 6, H * .06 + (i % 2) * 8], [cx + 6, H * .06 + (i % 2) * 8], [cx, H * .06 + (i % 2) * 8 + big * .06]], '#e8231f'); }
    sceneTitle('🌶 CHILI PALACE 🌶', '#ffd24a', H * .17);
    // The spiciness gauge on the wall.
    const heat = t < T.eat ? 0 : clamp((t - T.eat) / (T.boom - T.eat), 0, 1), gx = W * .16, gy = H * .45, gr = big * .12;
    ctx.fillStyle = '#f4e6c8'; ctx.beginPath(); ctx.arc(gx, gy, gr * 1.1, Math.PI, TAU); ctx.fill(); ctx.fillRect(gx - gr * 1.1, gy, gr * 2.2, gr * .5);
    ['#3dff7a', '#ffd24a', '#ff2b2b'].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = gr * .2; ctx.beginPath(); ctx.arc(gx, gy, gr * .85, Math.PI * (1 + i / 3), Math.PI * (1 + (i + 1) / 3)); ctx.stroke(); });
    const na = Math.PI + Math.min(1.05, heat * 1.1) * Math.PI + (heat > .8 ? Math.sin(time * 40) * .08 : 0);
    line(gx, gy, gx + Math.cos(na) * gr * .9, gy + Math.sin(na) * gr * .9, '#1a0607', 4);
    ctx.font = `700 ${Math.round(gr * .24)}px 'Barlow Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3a0f12';
    ctx.fillText(heat < .33 ? 'MILD' : heat < .66 ? 'SPICY' : 'NUCLEAR', gx, gy + gr * .3);
    // Table, bowl and the guests.
    const tableX = W * .55, tableY = floorY - size * .35;
    ctx.fillStyle = '#6a2a14'; ctx.fillRect(tableX - size * 1.2, tableY, size * 2.4, size * .1); line(tableX - size, tableY, tableX - size, floorY, '#4a1a0a', 6); line(tableX + size, tableY, tableX + size, floorY, '#4a1a0a', 6);
    ctx.fillStyle = '#2a0a0c'; ctx.fillRect(-20, floorY, W + 40, H);
    const x = walkX(t, T.walkIn, T.walkIn + 1.5, -size, tableX - size * .95), y = floorY - size * .58;
    const bowlX = tableX - size * .05, bowlY = tableY;
    if (t > T.mild - .6) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bowlX, bowlY - size * .02, size * .26, 0, Math.PI); ctx.fill(); ctx.fillStyle = '#d0201a'; ctx.beginPath(); ctx.ellipse(bowlX, bowlY - size * .02, size * .24, size * .05, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = .5; const q = mod(time * .6 + i / 3, 1); ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.arc(bowlX + Math.sin(time * 2 + i) * size * .1, bowlY - size * .1 - q * size * .5, size * .04 * (1 - q) + 1, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    // The waitress: the pink racer, very relaxed about it.
    const wx = walkX(t, T.ask + .4, T.mild, W * 1.1, tableX + size * 1.15);
    drawPinkRacer(wx, floorY - size * .58, size * .85, t > T.ask + .4 && t < T.mild, t > T.mild && Math.sin(time * 3) > .6);
    const spoon = t > T.eat && t < T.hot + .5 ? Math.max(0, Math.sin((t - T.eat) * 6)) : 0;
    sceneHero(t, T, x, y, size, { walking: t > T.walkIn && t < T.walkIn + 1.5, blush: heat * 1.4, overlay: (hx, hy) => {
      if (spoon > 0) line(hx + size * .3, hy, lerp(bowlX, hx + size * .35, spoon), lerp(bowlY - size * .05, hy - size * .05, spoon), '#d8dde8', 3);
      if (t > T.hot) for (let i = 0; i < 4; i++) { const q = mod(time * 1.5 + i / 4, 1); ctx.globalAlpha = (1 - q) * .8; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx + (i - 1.5) * size * .15, hy - size * .45 - q * size * .7, size * (.06 + q * .1), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      if (t > T.fire) { const f = size * (.6 + Math.random() * .5 + (t - T.fire) * .2); polygon([[hx + size * .4, hy - size * .1], [hx + size * .4, hy + size * .08], [hx + size * .4 + f, hy - size * .01 + (Math.random() - .5) * size * .2]], Math.random() > .5 ? '#ff7a2e' : '#ffd24a'); }
    } });
    if (t > T.ask && t < T.ask + 1.4) drawBubble(x, y - size * .85, 'Is it spicy?', machines[shipIndex].color);
    if (t > T.mild && t < T.mild + 1.6) drawBubble(wx, floorY - size * 1.15, 'Nah, totally mild!', '#ff4fa8');
    if (t > T.water && t < T.boom) drawBubble(x, y - size * .95, 'WATER!', '#ff2b2b');
    sceneEnd(t, T);
  }

  // ---- 12. Photo studio: "Say cheese!" Flash. "One more!" Flash, flash, flash... the smile does not hold.
  const PHOTO = { walkIn: .3, cheese: 2, again: 3.6, dizzy: 6.6, tension: 8.2, boom: 10.6, flashes: [2.8, 4.2, 4.6, 5, 5.3, 5.6, 5.9, 6.2, 6.4, 6.6, 6.8, 7, 7.2, 7.4, 7.6, 7.8, 8, 8.2] };
  function drawPhoto(t) {
    const T = PHOTO, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#16121f'; ctx.fillRect(-20, -20, W + 40, H + 40);
    // A paper backdrop curving into the floor.
    const bg = ctx.createLinearGradient(0, H * .12, 0, floorY); bg.addColorStop(0, '#4df8ff'); bg.addColorStop(1, '#9d6aff'); ctx.fillStyle = bg; ctx.fillRect(W * .18, H * .12, W * .5, floorY - H * .12 + size * .2);
    line(W * .16, H * .12, W * .7, H * .12, '#8e97a9', 6);
    ctx.fillStyle = '#0e0b16'; ctx.fillRect(-20, floorY + size * .2, W + 40, H);
    sceneTitle('SAY CHEESE', '#ffffff', H * .06);
    // An umbrella light.
    const ux = W * .1, uy = H * .3; line(ux, uy, ux, floorY + size * .2, '#5d6474', 4); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ux + 10, uy, big * .09, -Math.PI * .5, Math.PI * .5); ctx.fill();
    const flashes = T.flashes.filter(f => t >= f), sinceFlash = flashes.length ? t - flashes[flashes.length - 1] : 9;
    // Photos pile up on the floor.
    for (let i = 0; i < flashes.length; i++) { ctx.save(); ctx.translate(W * (.25 + random(i + 40) * .5), floorY + size * (.3 + random(i + 50) * .3)); ctx.rotate((random(i + 60) - .5) * 1.2); ctx.fillStyle = '#ffffff'; ctx.fillRect(-size * .13, -size * .15, size * .26, size * .3); ctx.fillStyle = ['#ff4eb8', '#4df8ff', '#ffd24a'][i % 3]; ctx.fillRect(-size * .1, -size * .12, size * .2, size * .18); ctx.restore(); }
    // The pink racer behind a camera on a tripod.
    const camX = W * .82, camY = floorY - size * .35;
    drawPinkRacer(camX + size * .35, floorY - size * .45, size * .75, false, t > T.cheese && Math.sin(time * 4) > .5);
    for (const dx of [-1, 0, 1]) line(camX, camY + size * .1, camX + dx * size * .3, floorY + size * .2, '#5d6474', 3);
    ctx.fillStyle = '#2b2f3e'; ctx.fillRect(camX - size * .28, camY - size * .2, size * .4, size * .3); ctx.fillStyle = '#0b0a12'; ctx.beginPath(); ctx.arc(camX - size * .3, camY - size * .05, size * .11, 0, TAU); ctx.fill();
    if (sinceFlash < .12) { ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 50; ctx.beginPath(); ctx.arc(camX - size * .1, camY - size * .3, size * .12, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; }
    // Our racer grins wider and wider – and after enough flashes sees stars.
    const x = walkX(t, T.walkIn, T.walkIn + 1.5, -size, W * .43), y = floorY - size * .45, dizzy = clamp((t - T.dizzy) / 1, 0, 1);
    sceneHero(t, T, x, y, size, { walking: t > T.walkIn && t < T.walkIn + 1.5, blush: clamp((flashes.length - 4) / 10, 0, .7), overlay: t > T.cheese ? (hx, hy) => {
      const grin = clamp((t - T.cheese) / 5, .3, 1); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, size * .03); ctx.beginPath(); ctx.arc(hx, hy + size * .02, size * .14 * grin, .15, Math.PI - .15); ctx.stroke();
      for (let i = 0; i < 5 * dizzy; i++) { const a = time * 4 + i * TAU / 5; bigText('★', hx + Math.cos(a) * size * .45, hy - size * .5 + Math.sin(a) * size * .12, '#ffe14a', size * .2); }
    } : null });
    if (t > T.cheese && t < T.cheese + 1.4) drawBubble(camX, floorY - size * 1, 'Say cheese!', '#ff4fa8');
    if (t > T.again && t < T.again + 2) drawBubble(camX, floorY - size * 1, 'One more! And another!', '#ff4fa8');
    sceneEnd(t, T);
  }

  // ---- 13. Dance-off: the pink racer shows a move, "Your move!" – our racer spins faster and faster until it overheats.
  const DANCE = { walkIn: .3, show: 1.8, yourMove: 3.6, dance: 4.2, pinkSpin: 6, faster: 7.2, spin: 7.6, tension: 8.4, boom: 10.8 };
  function drawDance(t) {
    const T = DANCE, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H), beat = Math.floor(time * 4);
    ctx.fillStyle = '#0c0618'; ctx.fillRect(-20, -20, W + 40, H + 40);
    // Light beams from the mirror ball.
    const bx = W / 2, by = H * .12;
    for (let i = 0; i < 8; i++) { const a = time * .8 + i * TAU / 8; ctx.globalAlpha = .12; polygon([[bx, by], [bx + Math.cos(a) * W, by + Math.abs(Math.sin(a)) * H], [bx + Math.cos(a + .12) * W, by + Math.abs(Math.sin(a + .12)) * H]], ['#ff4eb8', '#4df8ff', '#ffd24a', '#7dff3a'][i % 4]); } ctx.globalAlpha = 1;
    line(bx, 0, bx, by - big * .05, '#8e97a9', 2);
    ctx.fillStyle = '#c9d2e3'; ctx.beginPath(); ctx.arc(bx, by, big * .05, 0, TAU); ctx.fill();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = (i + beat) % 3 ? '#ffffff' : '#7a8396'; ctx.fillRect(bx - big * .04 + (i % 4) * big * .02, by - big * .03 + Math.floor(i / 4) * big * .02, big * .016, big * .016); }
    sceneTitle('DANCE-OFF', '#ff4eb8', H * .24);
    // A light-up floor.
    const rows = 3, cols = 10;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { ctx.fillStyle = (r + c + beat) % 3 === 0 ? ['#ff4eb8', '#4df8ff', '#ffd24a'][(r + c) % 3] : '#1b1230'; ctx.fillRect(W * c / cols + 1, floorY + (H - floorY) * r / rows + 1, W / cols - 2, (H - floorY) / rows - 2); }
    // The pink racer: a little bounce, then a pirouette.
    const px = W * .7, py = floorY - size * .58 - (t > T.show ? Math.abs(Math.sin(time * 8)) * size * .1 : 0);
    ctx.save(); ctx.translate(px, py); if (t > T.pinkSpin && t < T.pinkSpin + 1) ctx.rotate((t - T.pinkSpin) * TAU); else if (t > T.show) ctx.rotate(Math.sin(time * 8) * .2);
    drawPinkRacer(0, 0, size * .85, t > T.show, false); ctx.restore();
    // Our racer: waddles in, copies the bounce, then spins – faster and faster.
    const x = walkX(t, T.walkIn, T.walkIn + 1.4, -size, W * .32), spinning = t > T.spin;
    const spin = spinning ? Math.pow(t - T.spin, 2) * 9 : 0;
    sceneHero(t, T, x, floorY - size * .58 - (t > T.dance && !spinning ? Math.abs(Math.sin(time * 8)) * size * .1 : 0), size, { walking: (t > T.walkIn && t < T.walkIn + 1.4) || (t > T.dance && !spinning), legs: !spinning, spin, blush: spinning ? clamp((t - T.spin) / 2, 0, 1) : 0,
      overlay: spinning ? (hx, hy) => { for (let i = 0; i < 3; i++) { ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, size * (.55 + i * .08), spin + i, spin + i + 1.2); ctx.stroke(); } } : null });
    if (t > T.yourMove && t < T.yourMove + 1.6) drawBubble(px, py - size * .7, 'Your move!', '#ff4fa8');
    if (t > T.faster && t < T.faster + 1.6) drawBubble(x, floorY - size * 1.4, 'Faster? Faster!', machines[shipIndex].color);
    sceneEnd(t, T);
  }

  // ---- 14. Library: a phone rings. "Shhh!" It rings again. Louder. It does not stop.
  const LIB = { walkIn: .3, ring1: 2.4, shh1: 3.3, sorry: 4, ring2: 5, shh2: 6.2, ring3: 7, tension: 8.2, boom: 10.6 };
  const libRinging = t => (t > LIB.ring1 && t < LIB.ring1 + .8) || (t > LIB.ring2 && t < LIB.ring2 + 1.1) || (t > LIB.ring3 && t < LIB.boom);
  function drawLibrary(t) {
    const T = LIB, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#2a1a12'; ctx.fillRect(-20, -20, W + 40, H + 40);
    // Bookshelves full of books.
    for (let sh = 0; sh < 4; sh++) {
      const sy = H * .14 + sh * (floorY - H * .14) / 4, sh2 = (floorY - H * .14) / 4;
      ctx.fillStyle = '#4a2c1a'; ctx.fillRect(0, sy + sh2 - 8, W, 8);
      for (let bx = 4, i = 0; bx < W; i++) { const bw = 8 + random(sh * 97 + i) * 14, bh = sh2 * (.6 + random(sh * 31 + i) * .3); ctx.fillStyle = ['#8a2a2a', '#2a4a8a', '#2a7a4a', '#8a7a2a', '#5a2a7a'][Math.floor(random(i + sh * 13) * 5)]; ctx.fillRect(bx, sy + sh2 - 8 - bh, bw - 2, bh); bx += bw; }
    }
    ctx.fillStyle = '#1a0f0a'; ctx.fillRect(-20, floorY, W + 40, H);
    sceneTitle('LIBRARY', '#ffd27a', H * .07);
    // Reading table with a lamp and the phone.
    const tx = W * .4, ty = floorY - size * .3;
    ctx.fillStyle = '#6a3a1a'; ctx.fillRect(tx - size * 1.1, ty, size * 2.2, size * .1); line(tx - size, ty, tx - size, floorY, '#4a2a10', 6); line(tx + size, ty, tx + size, floorY, '#4a2a10', 6);
    line(tx + size * .8, ty, tx + size * .8, ty - size * .5, '#2a5a2a', 3); ctx.fillStyle = '#2f8a3a'; polygon([[tx + size * .6, ty - size * .45], [tx + size, ty - size * .45], [tx + size * .9, ty - size * .6], [tx + size * .7, ty - size * .6]], '#2f8a3a');
    const ringing = libRinging(t), loud = t > T.ring3 ? 1 + (t - T.ring3) * .6 : t > T.ring2 ? 1.3 : 1;
    const phx = tx + size * .45 + (ringing ? (Math.random() - .5) * 6 * loud : 0), phy = ty - size * .06;
    ctx.fillStyle = '#111'; ctx.fillRect(phx - size * .08, phy - size * .04, size * .16, size * .06); if (ringing) { ctx.fillStyle = '#4df8ff'; ctx.fillRect(phx - size * .06, phy - size * .03, size * .12, size * .03); }
    if (ringing) for (let i = 0; i < 3 + loud * 3; i++) { const q = mod(time * 1.2 + i / 6, 1); ctx.globalAlpha = 1 - q; bigText('♪', phx + Math.sin(i * 2 + time) * size * .5 * q, phy - q * size * 1.2, '#4df8ff', size * .16 * loud); } ctx.globalAlpha = 1;
    // The librarian: a terminator cat with glasses behind the desk.
    const cx = W * .82, cy = floorY - size * .75;
    drawTerminatorCat(cx, cy, size * 1.1, false, { kind: 0, d: null, scaredUntil: 0 }, size * .1);
    ctx.strokeStyle = '#0b0712'; ctx.lineWidth = 3; for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + side * size * .17, cy - size * .08, size * .1, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#4a2c1a'; ctx.fillRect(cx - size * .8, floorY - size * .45, size * 1.6, size * .45);
    // Our racer with a book, getting redder with every ring.
    const x = walkX(t, T.walkIn, T.walkIn + 1.6, -size, tx - size * .45), y = floorY - size * .58;
    sceneHero(t, T, x, y, size, { walking: t > T.walkIn && t < T.walkIn + 1.6, blush: t > T.sorry ? .5 + clamp((t - T.ring3) / 2, 0, .5) : 0, overlay: (hx, hy) => {
      ctx.fillStyle = '#8a2a2a'; ctx.fillRect(hx - size * .2, hy + size * .02, size * .4, size * .26); ctx.fillStyle = '#f4e6c8'; ctx.fillRect(hx - size * .18, hy + size * .04, size * .36, size * .22); line(hx, hy + size * .04, hx, hy + size * .26, '#8a2a2a', 2);
    } });
    if ((t > T.shh1 && t < T.shh1 + 1.4)) drawBubble(cx, cy - size * .65, 'Shhh! Quiet please!', '#ff2b2b');
    if (t > T.shh2 && t < T.shh2 + 1.6) bigText('SHHH!', cx, cy - size * .9, '#ff2b2b', Math.min(W * .1, 80), .1);
    if (t > T.sorry && t < T.sorry + 1.4) drawBubble(x, y - size * .8, 'Sorry! Sorry!', machines[shipIndex].color);
    sceneEnd(t, T);
  }
  function libUpdate(t, dt, state) {
    if (!libRinging(t) || time < (state.next || 0)) return;
    const loud = t > LIB.ring3 ? 1 + (t - LIB.ring3) * .6 : 1; state.k = (state.k || 0) + 1; state.next = time + .1;
    soundEffect(state.k % 2 ? 1320 : 1760, .08 * Math.min(2, loud), 'square');
  }

  // ---- 15. Bowling: gutter ball. Gutter ball again. "Fine. I'll do it myself!" – STRIKE.
  const BOWL = { walkIn: .3, throw1: 1.9, gutter1: 3.1, throw2: 3.8, gutter2: 5, myself: 5.8, roll: 7.2, strike: 8.6, tension: 8.6, boom: 10.6 };
  function drawBowling(t) {
    const T = BOWL, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    ctx.fillStyle = '#10142a'; ctx.fillRect(-20, -20, W + 40, H + 40);
    // The scoreboard above the lane.
    const sbW = big * .5, sbX = W / 2 - sbW / 2, sbY = H * .13;
    ctx.fillStyle = '#05060c'; ctx.fillRect(sbX, sbY, sbW, big * .12); ctx.strokeStyle = '#4df8ff'; ctx.lineWidth = 2; ctx.strokeRect(sbX, sbY, sbW, big * .12);
    const marks = [t > T.gutter1 ? '0' : '', t > T.gutter2 ? '0' : '', t > T.strike ? 'X' : ''];
    ctx.font = `700 ${Math.round(big * .07)}px 'Share Tech Mono', monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    marks.forEach((m, i) => { ctx.fillStyle = m === 'X' ? '#ffd24a' : '#ff2b2b'; ctx.fillText(m, sbX + sbW * (i + .5) / 3, sbY + big * .06); if (i) line(sbX + sbW * i / 3, sbY, sbX + sbW * i / 3, sbY + big * .12, '#4df8ff55', 2); });
    sceneTitle('BOWLING', '#4df8ff', H * .06);
    // The lane: wooden boards with a gutter on each side.
    const laneTop = floorY - size * .15, laneBot = H * .97;
    ctx.fillStyle = '#c99a5a'; ctx.fillRect(-20, laneTop, W + 40, laneBot - laneTop);
    for (let y = laneTop; y < laneBot; y += 10) line(0, y, W, y, '#b0864a', 1);
    ctx.fillStyle = '#2b2f3e'; ctx.fillRect(-20, laneTop - 12, W + 40, 12); ctx.fillRect(-20, laneBot, W + 40, H);
    const laneMid = (laneTop + laneBot) / 2;
    for (let i = 0; i < 5; i++) polygon([[W * (.35 + i * .04), laneMid - 6 + (i % 2) * 12], [W * (.35 + i * .04) + 12, laneMid + (i % 2) * 12], [W * (.35 + i * .04), laneMid + 6 + (i % 2) * 12]], '#7a4a1a');
    // Ten pins in a triangle; at the strike they fly.
    const pinX = W * .86, pinS = size * .1;
    for (let row = 0, k = 0; row < 4; row++) for (let i = 0; i <= row; i++, k++) {
      let x = pinX + row * pinS * 1.6, y = laneMid + (i - row / 2) * pinS * 1.6, rot = 0;
      if (t > T.strike) { const q = t - T.strike; x += (random(k + 3) - .3) * q * W * .5; y -= Math.sin(Math.min(q * 3, Math.PI)) * size * (1 + random(k) * 2) + (random(k + 9) - .5) * q * H * .4; rot = q * (5 + random(k) * 10); }
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -pinS * .6, pinS * .35, pinS * .8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff2b2b'; ctx.fillRect(-pinS * .3, -pinS * .9, pinS * .6, pinS * .12); ctx.restore();
    }
    // The ball heads for the pins... and drifts into the gutter, twice.
    const startX = W * .26;
    for (const [t0, t1, side] of [[T.throw1, T.gutter1, -1], [T.throw2, T.gutter2, 1]]) {
      if (t < t0 || t > t1 + .4) continue;
      const k = clamp((t - t0) / (t1 - t0), 0, 1), bx = lerp(startX, pinX - size * .2, k), by = laneMid + side * Math.pow(k, 2) * (laneBot - laneTop) * .55;
      ctx.fillStyle = '#3a2a7a'; ctx.beginPath(); ctx.arc(bx, by, size * .14, 0, TAU); ctx.fill(); ctx.fillStyle = '#0b0712'; for (let h = 0; h < 3; h++) { const a = -k * 20 + h * .5; ctx.beginPath(); ctx.arc(bx + Math.cos(a) * size * .06, by + Math.sin(a) * size * .06, size * .025, 0, TAU); ctx.fill(); }
    }
    // Our racer: stands at the line, then rolls itself down the lane.
    const rolling = t > T.roll, standX = walkX(t, T.walkIn, T.walkIn + 1.4, -size, W * .16);
    const x = rolling ? lerp(standX, pinX - size * .3, Math.pow(clamp((t - T.roll) / (T.strike - T.roll), 0, 1), 1.6)) : standX, y = rolling ? laneMid - size * .1 : floorY - size * .58;
    sceneHero(t, T, x, y, rolling ? size * .8 : size, { walking: t > T.walkIn && t < T.walkIn + 1.4, legs: !rolling, spin: rolling ? (t - T.roll) * 14 : 0, blush: t > T.gutter2 ? .6 : 0 });
    if (t > T.gutter1 && t < T.gutter1 + 1.2) drawBubble(W * .5, laneTop - size * .3, 'Gutter ball!', '#ff2b2b');
    if (t > T.gutter2 && t < T.gutter2 + .8) drawBubble(W * .5, laneTop - size * .3, 'Gutter ball!', '#ff2b2b');
    if (t > T.myself && t < T.myself + 1.6) drawBubble(standX, floorY - size * 1.3, "Fine. I'll do it myself!", machines[shipIndex].color);
    if (t > T.strike && t < T.boom) bigText('STRIKE!', W / 2, H * .45, '#ffd24a', Math.min(W * .15, 120) * (1 + clamp(.15 - (t - T.strike), 0, .15) * 4), -.1);
    sceneEnd(t, T);
  }

  // ---- 16. Ice cream: way too fast. Brain freeze. Frozen solid. Cracks...
  const ICE = { walkIn: .3, yum: 2, gulp: 3, freeze: 5.2, frozen: 6.6, tension: 8, boom: 10.4 };
  function drawIceCream(t) {
    const T = ICE, size = sceneSize(), floorY = sceneFloor(), big = Math.min(W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, floorY); bg.addColorStop(0, '#ffb14a'); bg.addColorStop(1, '#ffe2a8'); ctx.fillStyle = bg; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = '#fff6c8'; ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 50; ctx.beginPath(); ctx.arc(W * .15, H * .16, big * .08, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#4ac8ff'; ctx.fillRect(-20, floorY - H * .08, W + 40, H * .08);
    ctx.fillStyle = '#f2d59a'; ctx.fillRect(-20, floorY, W + 40, H);
    sceneTitle('GELATO', '#ff4eb8', H * .08);
    // The ice cream stand with a striped awning; the pink racer serves.
    const sx = W * .76, sw = big * .34, sy = floorY - big * .3;
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#ff7ad9'; ctx.fillRect(sx - sw / 2 + i * sw / 6, sy - big * .12, sw / 6, big * .06); }
    line(sx - sw / 2, sy - big * .06, sx - sw / 2, floorY, '#c9b8d8', 5); line(sx + sw / 2, sy - big * .06, sx + sw / 2, floorY, '#c9b8d8', 5);
    drawPinkRacer(sx, sy + big * .02, size * .7, false, Math.sin(time * 3) > .6);
    ctx.fillStyle = '#4df8ff'; ctx.fillRect(sx - sw / 2, sy + big * .12, sw, floorY - sy - big * .12);
    const x = walkX(t, T.walkIn, T.walkIn + 1.5, -size, W * .4), y = floorY - size * .58;
    const eaten = clamp((t - T.gulp) / 1.8, 0, 1), cold = clamp((t - T.freeze) / 1.4, 0, 1), ice = clamp((t - T.frozen) / .6, 0, 1);
    sceneHero(t, T, x, y, size, { walking: t > T.walkIn && t < T.walkIn + 1.5, dy: t > T.gulp && t < T.freeze ? Math.sin(time * 18) * size * .02 : 0, overlay: (hx, hy) => {
      // A huge three-scoop cone, gone in a few gulps.
      if (t > T.walkIn + 1.5 && eaten < 1) {
        const cx = hx + size * .55, cy = hy - size * .05;
        polygon([[cx - size * .12, cy], [cx + size * .12, cy], [cx, cy + size * .35]], '#d8a050');
        for (let k = 0; k < 3; k++) if (eaten < 1 - k / 3) { ctx.fillStyle = ['#ff9bd2', '#fff0c8', '#8a5a3a'][k]; ctx.beginPath(); ctx.arc(cx, cy - size * (.06 + k * .14), size * .13, 0, TAU); ctx.fill(); }
      }
      if (cold > 0) { ctx.globalAlpha = cold * .45; ctx.fillStyle = '#4ac8ff'; ctx.beginPath(); ctx.arc(hx, hy - size * .05, size * .55, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      if (cold > 0) { ctx.font = `700 ${Math.round(size * .16)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6 * cold; i++) ctx.fillText('❄', hx + Math.cos(i + time) * size * .6, hy - size * .5 + Math.sin(i * 2 + time) * size * .2); }
      if (ice > 0) {
        ctx.globalAlpha = ice * .6; ctx.fillStyle = '#bff0ff'; ctx.fillRect(hx - size * .7, hy - size * .65, size * 1.4, size * 1.3); ctx.globalAlpha = ice; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.strokeRect(hx - size * .7, hy - size * .65, size * 1.4, size * 1.3);
        line(hx - size * .55, hy - size * .5, hx - size * .3, hy - size * .55, '#ffffffcc', 4); ctx.globalAlpha = 1;
        const cracks = clamp((t - T.tension) / (T.boom - T.tension), 0, 1);
        for (let i = 0; i < cracks * 8; i++) { let px = hx + (random(i + 1) - .5) * size * 1.2, py = hy + (random(i + 2) - .5) * size * 1.1; for (let k = 0; k < 3; k++) { const nx = px + (random(i * 3 + k + 5) - .5) * size * .4, ny = py + (random(i * 3 + k + 7) - .5) * size * .4; line(px, py, nx, ny, '#ffffff', 2); px = nx; py = ny; } }
      }
    } });
    if (t > T.yum && t < T.yum + 1.2) drawBubble(x, y - size * .8, 'Mmm, ice cream!', machines[shipIndex].color);
    if (t > T.freeze && t < T.freeze + 1.8) drawBubble(x, y - size * .85, 'Brain... freeze...', '#4ac8ff');
    sceneEnd(t, T);
  }

  CUTSCENES.push(
    { id: 'birthday', t: BDAY, draw: drawBirthday, music: () => startMuzak(PARTY_BARS, 140),
      lines: [[BDAY.sing, 'Happy birthday!', 'bday-sing'], [BDAY.wish, 'Make a wish!', 'bday-wish'], [BDAY.trick, 'Trick candles?!', 'bday-trick']],
      sounds: [[BDAY.sing, playFanfare], ...[BDAY.blow1, BDAY.blow2].map(at => [at, () => playNoiseBurst(.5, .12, 2000, 300)]), [BDAY.blow3, () => playNoiseBurst(.9, .25, 3000, 200)],
        ...[BDAY.relight1, BDAY.relight2, BDAY.relight3].map(at => [at, () => soundEffect(1500, .15, 'triangle')])] },
    { id: 'redlight', t: REDL, draw: drawRedLight, music: () => startMuzak(), lines: [[REDL.comeOn, 'Come on... come on!', 'red-come-on'], [REDL.seriously, 'Seriously?!', 'red-seriously']],
      sounds: [[REDL.green, () => soundEffect(880, .12)], ...[0, .5, 1, 1.4, 1.8, 2.1, 2.4].map(d => [REDL.rev + d, () => playBoostSound(1 + d * .3)])] },
    { id: 'hiccups', t: HIC, draw: drawHiccups, music: () => startMuzak(), lines: [[HIC.water, 'Hic! Water... hic!', 'hic-water'], [HIC.boo, 'BOO!', 'hic-boo']],
      sounds: [...HIC.hics.map(h => [h, () => { playToneSweep(520, 980, .08, 'square', .06); playNoiseBurst(.06, .05, 3000, 800); }]), [HIC.boo, () => playToneSweep(220, 70, .5, 'sawtooth', .12)]] },
    { id: 'zen', t: ZEN, draw: drawZen, update: zenUpdate, music: () => startMuzak(), lines: [[ZEN.om, 'Ommm...', 'zen-om'], [ZEN.calm, 'Ommm... calm... ommm...', 'zen-calm']],
      sounds: [[.4, () => playToneSweep(180, 170, 2.5, 'sine', .08)], [ZEN.flies, () => playToneSweep(180, 170, 1.5, 'sine', .05)]] },
    { id: 'gas', t: GAS, draw: drawGasStation, update: gasUpdate, music: () => startMuzak(WASH_BARS, 118),
      lines: [[GAS.fill, 'Fill her up, please!', 'gas-fill'], [GAS.shock + .1, 'How much?!', 'gas-what']], sounds: [[GAS.shock, () => playToneSweep(900, 180, .6, 'sawtooth', .08)]] },
    { id: 'drivingtest', t: TEST, draw: drawDrivingTest, music: () => startMuzak(MUZAK_BARS, 100),
      lines: [[TEST.park, 'Park between the cones, please.', 'test-park'], [TEST.failed, 'Failed!', 'test-failed']],
      sounds: [[TEST.bump1, () => playImpactSound(.6)], [TEST.bump2, () => playImpactSound(.6)], [TEST.failed, () => { playNoiseBurst(.15, .3, 800, 100); playToneSweep(120, 60, .3, 'square', .1); }]] },
    { id: 'sneeze', t: SNEEZE, draw: drawSneeze, music: () => startMuzak(),
      lines: [[SNEEZE.ah1, 'Ah... ah...', 'sneeze-ah'], [SNEEZE.gone, 'Phew. Gone.', 'sneeze-gone'], [SNEEZE.ah2, 'Ah... ah...', 'sneeze-ah']],
      sounds: [[SNEEZE.land, () => soundEffect(1760, .1, 'triangle')], [SNEEZE.boom, () => playNoiseBurst(.6, .35, 6000, 600)]] },
    { id: 'gym', t: GYM, draw: drawGym, music: () => startMuzak(PARTY_BARS, 128),
      lines: [[GYM.more1, 'One more!', 'gym-more'], [GYM.light, 'Light weight...', 'gym-light'], [GYM.more2, 'One more!', 'gym-more']],
      sounds: [...GYM.plates.map(at => [at, () => playImpactSound(.35)]), [GYM.more1 - .2, () => playToneSweep(2600, 2500, .35, 'square', .05)], [GYM.more2 - .2, () => playToneSweep(2600, 2500, .35, 'square', .05)]] },
    { id: 'chili', t: CHILI, draw: drawChili, music: () => startMuzak(WASH_BARS, 132),
      lines: [[CHILI.ask, 'Is it spicy?', 'chili-spicy'], [CHILI.mild, 'Nah, totally mild!', 'chili-mild'], [CHILI.water, 'WATER!', 'chili-water']],
      sounds: [[CHILI.hot, () => playToneSweep(400, 1600, .8, 'sine', .06)], [CHILI.fire, () => playNoiseBurst(1.2, .18, 1500, 400)]] },
    { id: 'photo', t: PHOTO, draw: drawPhoto, music: () => startMuzak(),
      lines: [[PHOTO.cheese, 'Say cheese!', 'photo-cheese'], [PHOTO.again, 'One more! And another!', 'photo-again']],
      sounds: PHOTO.flashes.map(at => [at, () => { screenFlash = Math.max(screenFlash, .35); playNoiseBurst(.05, .08, 6000, 3000); soundEffect(2200, .04, 'square'); }]) },
    { id: 'dance', t: DANCE, draw: drawDance, music: () => startMuzak(PARTY_BARS, 150),
      lines: [[DANCE.yourMove, 'Your move!', 'dance-move'], [DANCE.faster, 'Faster? Faster!', 'dance-faster']],
      sounds: [[DANCE.pinkSpin, () => playToneSweep(400, 1200, .8, 'triangle', .06)], [DANCE.spin, () => playToneSweep(200, 2400, 3, 'sawtooth', .05)]] },
    { id: 'library', t: LIB, draw: drawLibrary, update: libUpdate, music: () => startMuzak(MUZAK_BARS, 90),
      lines: [[LIB.shh1, 'Shhh! Quiet please!', 'lib-shh'], [LIB.sorry, 'Sorry! Sorry!', 'lib-sorry'], [LIB.shh2, 'Shhh!', 'lib-shh2']] },
    { id: 'bowling', t: BOWL, draw: drawBowling, music: () => startMuzak(WASH_BARS, 124),
      lines: [[BOWL.gutter1, 'Gutter ball!', 'bowl-gutter'], [BOWL.gutter2, 'Gutter ball!', 'bowl-gutter'], [BOWL.myself, "Fine. I'll do it myself!", 'bowl-myself']],
      sounds: [[BOWL.throw1, () => playNoiseBurst(1.2, .06, 400, 200)], [BOWL.throw2, () => playNoiseBurst(1.2, .06, 400, 200)], [BOWL.gutter1, () => playImpactSound(.3)], [BOWL.gutter2, () => playImpactSound(.3)],
        [BOWL.roll, () => playNoiseBurst(1.4, .1, 500, 200)], [BOWL.strike, () => { playImpactSound(1); playNoiseBurst(.4, .25, 5000, 1500); playFanfare(); }]] },
    { id: 'icecream', t: ICE, draw: drawIceCream, music: () => startMuzak(PARTY_BARS, 120),
      lines: [[ICE.yum, 'Mmm, ice cream!', 'ice-yum'], [ICE.freeze, 'Brain... freeze...', 'ice-freeze']],
      sounds: [...[0, .5, 1, 1.4].map(d => [ICE.gulp + d, () => playToneSweep(300, 150, .12, 'sine', .08)]), [ICE.frozen, () => { playToneSweep(3000, 800, .6, 'triangle', .06); playNoiseBurst(.4, .1, 8000, 4000); }]] },
  );
  // ==== Start-up.
  // Lets the update job wait until no race is in progress.
  window.morbidBusy = () => ['countdown', 'racing', 'respawning', 'paused', 'wrecked', 'invasion', 'final'].includes(mode) || (mode === 'disco' && !(finale && finale.resultsShown));
  window.addEventListener('resize', resize);
  // iOS reports the new size a moment after rotating (and when the toolbar collapses): measure again.
  window.addEventListener('orientationchange', () => { setTimeout(resize, 120); setTimeout(resize, 500); });
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (Math.abs(innerHeight - H) > 1 || Math.abs(innerWidth - W) > 1) resize(); });
  // Music and voices download after the page has loaded, so they do not compete with the first paint.
  function startDownloads() { preloadSoundtrack(); prefetchVoices(); }
  if (document.readyState === 'loading' || document.readyState === 'interactive') window.addEventListener('load', startDownloads, { once: true }); else startDownloads();
  // Safari clears a website's saved data after 7 days without a visit unless the site is on the home screen or the
  // storage is marked persistent: ask for that, so credits and progress survive. (Only on Apple: Firefox would show a prompt.)
  try { if (appleWebKit && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch { /* not supported */ }
  applyPerf(); applyLanguage(); resize(); buildTrack(); requestAnimationFrame(frame);
})();
