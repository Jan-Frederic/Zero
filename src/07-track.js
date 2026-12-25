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
