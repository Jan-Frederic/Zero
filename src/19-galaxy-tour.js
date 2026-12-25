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
