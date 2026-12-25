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
