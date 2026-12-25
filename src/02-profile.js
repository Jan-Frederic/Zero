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
