const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

// Exercise the actual game loop with a deterministic clock and browser stand-ins.
function harness(opts = {}) {
  const gradient = { addColorStop() {} };
  const context = new Proxy({}, { get: (o, key) => o[key] || (String(key).startsWith('create') ? () => gradient : () => {}), set: (o, key, value) => (o[key] = value, true) });
  const elements = new Map();
  function element(id) {
    if (elements.has(id)) return elements.get(id);
    const classes = new Set(['menu'].includes(id) ? [] : ['hidden']);
    const listeners = {};
    const el = {
      style: {}, dataset: {}, textContent: '', innerHTML: '', tagName: 'DIV', paused: true,
      classList: { add: (...xs) => xs.forEach(x => classes.add(x)), remove: (...xs) => xs.forEach(x => classes.delete(x)), contains: x => classes.has(x), toggle: (x, force) => (force ?? !classes.has(x)) ? classes.add(x) : classes.delete(x) },
      addEventListener: (event, fn) => (listeners[event] ||= []).push(fn),
      fire: (event, data = {}) => (listeners[event] || []).forEach(fn => fn({ target: el, preventDefault() {}, ...data })),
      setAttribute() {}, getContext: () => context, blur() {},
      play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; },
    };
    elements.set(id, el); return el;
  }
  const ships = [0, 1, 2].map(n => { const el = element(`ship${n}`); el.dataset.ship = String(n); return el; });
  const hapticButtons = ['on', 'off'].map(v => { const el = element(`haptics-${v}`); el.dataset.haptics = v; return el; });
  const windowEvents = {}, storage = new Map([['morbid-settings-v2', JSON.stringify({ perf: opts.perf || 'full', ...(opts.intro ? {} : { cutscenes: false }) })], ...(opts.fresh ? [] : [['morbid-profile-v1', JSON.stringify(opts.profile || { unlocked: 8 })]]), ...(opts.intro ? [] : [['morbid-scenes-v1', '99']])]), vibrations = [];
  let frame, now = 0;
  const sandbox = {
    console, Math, Uint8Array, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'), escape, unescape, navigator: { vibrate: pattern => { vibrations.push(pattern); return true; } }, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
    document: { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => context, click() {}, remove() {} }), getElementById: element, querySelector: element, querySelectorAll: query => query === '[data-ship]' ? ships : query === '[data-haptics]' ? hapticButtons : [], body: element('body'), addEventListener() {} },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    requestAnimationFrame: fn => { frame = fn; },
    addEventListener: (event, fn) => (windowEvents[event] ||= []).push(fn),
    ...(opts.native ? { Capacitor: opts.native, KeyboardEvent: class { constructor(type, init) { Object.assign(this, init, { type }); } } } : {}),
  };
  sandbox.window = sandbox;
  const source = fs.readFileSync('game.js', 'utf8').replace('  applyPerf(); applyLanguage(); resize(); buildTrack(); requestAnimationFrame(frame);\n})();',
    '  applyPerf(); applyLanguage(); resize(); buildTrack(); requestAnimationFrame(frame);\n  window.__testState = () => ({ lapLength: LENGTH, tutorialStep: tutorial ? tutorial.step : -1,  weather: weather && weather.type, meteors: bombs.filter(b => b.meteor).length,  nemeses: rivals.filter(r => r.nemesis).map(r => ({ name: r.nemesis.name, hull: r.hull, alive: r.alive })),  power: Object.keys(power).filter(k => power[k] > time), slip, missiles: missiles.length, mines: mines.length, rivalsAlive: rivals.filter(r => r.alive).length, empd: rivals.filter(r => r.empUntil > time).length, bubbleHits, powerups: segments.filter(s => s.powerup).map(s => ({ index: s.index, lane: s.powerup.lane, type: s.powerup.type })), lives, raceInvulnUntil, speed,  racerCrashes: crashingUfos.filter(c => c.kind === \'racer\').length, blasts2: megaBlasts.length, ufoKills, boss: boss && { hp: boss.hp, lane: boss.lane, dying: !!boss.dying }, bossAttacks: bossAttacks.length, hyperTime, stargates: segments.filter(s => s.stargate).map(s => ({ index: s.index, lane: s.stargate.lane })), energy, ufoList: ufos.map(u => ({ lane: u.lane, slot: u.slot })), crashing: crashingUfos.length, blasts: megaBlasts.length, confetti: confetti.length, callout: callout && callout.text, dying: rivals.filter(r => r.dying).length, explosions: explosions.length, mode, cup: cup && { round: cup.round, done: !!cup.done, player: cup.player, tracks: cup.tracks.join() }, trackIndex, survival: survival && survival.level, ufoCount: ufos.length, rivalMissiles: rivalMissiles.length, hazardsAt: segments.filter(s => s.hazard && s.hazard.type !== "cat").map(s => ({ index: s.index, lane: s.hazard.lane, type: s.hazard.type })), drift, driftTime, segCurves: segments.map(s => s.curve), curves: [100, 400, 700].map(i => segments[i].curve), credits: profile.credits, jumpHeight, shortcuts: segments.filter(s => s.shortcut).map(s => ({ index: s.index, lane: s.shortcut.lane })), playerX, distance, shield, lap, rank, time, jumpHeight, jumpBoostTimer, laserAmmo, bombs: bombs.length, ufos: ufos.length, enemyShots: enemyShots.length, cats: segments.filter(s => s.hazard && s.hazard.type === \'cat\').map(s => ({ index: s.index, phase: s.hazard.phase })), trampolines: segments.filter(s => s.trampoline).map(s => ({ index: s.index, lane: s.trampoline.lane })), pads: segments.filter(s => s.pad).map(s => ({ index: s.index, lane: s.padLane })) });\n  window.__setReserves = (hull, cells, boost) => { shield = hull; laserAmmo = cells; laserCharge = 0; energy = boost; };\n  window.__setRacePosition = (d, x) => { distance = d; position = mod(d, LENGTH); playerX = x; };\n  window.__setUfoKills = n => { ufoKills = n; };\n  window.__placeSecond = (gap, lane) => { const r = rivals[1]; r.alive = true; r.distance = distance + 1050 + gap; r.lane = lane; r.x = lane; r.speed = speed; r.boostCooldown = 1e6; r.laserCooldown = 1e6; return r; };\n  window.__curves = () => segments.map(s => s.curve);\n  window.__mission = (id, n) => mission(id, n);\n  window.__finaleName = () => finale.cfg.name;\n  window.__wreck = () => { lives = 0; destroyPlayer(); };\n  window.__placeRival = (gap, lane) => { rivals.forEach(r => { r.distance = -1e7; r.speed = 0; r.laserCooldown = 1e6; }); const r = rivals[0]; r.alive = true; r.distance = distance + 1050 + gap; r.lane = lane; r.x = lane; r.speed = speed; r.boostCooldown = 1e6; return r; };\n  window.__setBossHp = n => { if (boss) boss.hp = n; };\n  window.__finaleAim = col => { finale.formVx = 0; finale.boss.v = 0; finale.boss.off = 0; finale.cool = 0; finale.rowSwing = 0; finale.rowPhase = 0; finale.boss.arrive = Math.min(finale.boss.arrive, time - 5); const L = finaleLayout(); finale.shipX = (L.left + (col + .5) * L.cw) / W; };\n  window.__finaleOpen = col => { finale.invaders.forEach(v => { if (v.c === col) v.alive = false; }); finale.boss.hp = 1; };\n  window.__wave = n => { finale.bolts = []; startWave(n); finale.boss.arrive -= 2; finale.nextBossShot = time + .1; };\n  window.__forceDaily = () => { DAILY_GOALS.length = 0; DAILY_GOALS.push({ id: "win", text: t => "WIN " + t, check: () => rank === 1 }); renderDaily(); };\n  window.__weatherNow = () => { nextWeatherAt = time; };\n  window.__say = text => robotSay(text);\n  window.__musicLoading = p => { soundtrackReady = false; soundtrackProgress = p; };\n  window.__musicLoaded = () => { soundtrackReady = true; soundtrackProgress = 1; };\n  window.__finaleKillShip = () => { shield = 0; finale.invulnUntil = 0; finale.bolts = [{ kind: "zap", x: finale.shipX * W, y: finaleLayout().shipY, vx: 0, vy: 0, dmg: 1 }]; };\n  window.__finale = () => finale && { lives: finale.lives, shield, phase: finale.phase, wall: finale.invaders && finale.invaders.filter(v => v.alive).length, hp: finale.boss && finale.boss.hp, wave: finale.wave, waves: finale.waves, kind: finale.cfg && finale.cfg.type.kind, rows: finale.cfg && finale.cfg.rows, attacks: finale.bolts && finale.bolts.filter(b => b.kind !== "zap").map(b => b.kind) };\n  window.__chaos = () => ({ fruitRace, poofs: catPoofs, knock: catKnock, leaps: catLeaps.length, hole: !!blackHole, song: songIndex, songSrc: String(audio.src || ""), maze: maze && { candies: maze.candies.size, scared: maze.cats.filter(c => time < c.scaredUntil).length, gone: maze.cats.filter(c => c.goneUntil).length, eaten: maze.eaten, total: maze.total, hearts: maze.hearts, cleared: !!maze.clearedAt, player: [maze.player.c, maze.player.r], pos: [mazeX(maze.player).toFixed(3), mazeY(maze.player).toFixed(3)].join(), reachable: (() => { const d = mazeDistances(); return [...maze.fruit.keys()].every(i => d[i] >= 0); })() } });\n  window.__catPoof = c => catPoof(c);\n  window.__mazeEatAll = () => { const z = maze; for (const cell of [...z.fruit.keys()]) { z.fruit.delete(cell); z.eaten++; } mazeCleared(); };\n  window.__mazeCatch = () => { maze.readyUntil = 0; maze.invulnUntil = 0; const p = maze.player, c = maze.cats[0]; Object.assign(c, { c: p.c, r: p.r, t: 0, d: null, releaseAt: 0 }); };\n  window.__mazeCandy = () => eatSuperCandy();\n  window.__mazeCatAt = (i, c, r) => { maze.readyUntil = 0; Object.assign(maze.cats[i], { c, r, t: 0, d: null, releaseAt: time + 60 }); };\n  window.__songCount = () => SONGS.length;\n  window.__vol = k => vol(k);\n  window.__sceneShatter = () => !!sceneShatter;\n  window.__cutscene = () => intro && intro.def.id;\n  window.__cutsceneCount = () => CUTSCENES.length;\n  window.__playScene = i => { mode = "menu"; startIntro(i); };\n  window.__setVolume = (k, v) => setVolume(k, v);\n  window.__sayClip = (text, clip) => robotSay(text, clip);\n  window.__eliminateRivals = () => { rivals.forEach(r => { r.distance = -1e7; r.speed = 0; r.laserCooldown = 1e6; }); };\n  window.__tube = () => ({ roll: tubeRoll, blend: tubeBlend, inside: tubeInside, w: tracks[trackIndex].width, segs: segments.filter(s => s.tube).map(s => ({ index: s.index, k: s.tube.k, loop: s.tube.loop, orb: s.tube.orb, items: !!(s.hazard || s.powerup || s.stargate || s.trampoline || s.shortcut || s.shortcutLead !== undefined || s.pad) })) });\n  window.__loop = () => ({ arc: loopArcIndex, len: LOOP_ARC, inside: loopInside, cam: loopCamera(), w: tracks[trackIndex].width, segs: segments.filter(s => s.loop).map(s => ({ index: s.index, k: s.loop.k, y: s.y, curve: s.curve, items: !!(s.hazard || s.powerup || s.stargate || s.trampoline || s.shortcut || s.shortcutLead !== undefined || s.pad) })) });\n  window.__worm = () => worm && { phase: worm.phase, angle: worm.angle };\n  window.__finalLap = () => { laps = Array(LAP_COUNT - 1).fill(30); lap = LAP_COUNT; return { LAP_COUNT, LENGTH }; };\n  window.__photoFinish = () => photoFinish && { crossed: !!photoFinish.crossed, won: photoFinish.won, gap: photoFinish.gap };\n  window.__fork = () => { const s = segments[Math.floor(mod(position + 1050, LENGTH) / SEG)]; return { side: forkSide, alt: skyAlt, inside: tubeInside, k: s.fork ? s.fork.k : null, start: forkStartIndex, lanes: SKY_RING_LANES, w: tracks[trackIndex].width, sky: sky && { hit: sky.hit, total: sky.total, landed: sky.landed } }; };\n  window.__px = x => { playerX = x; };\n  window.__collapse = () => ({ state: collapse && { active: collapse.active, done: !!collapse.done, gap: collapse.front !== undefined ? distance + 1050 - collapse.front : null }, start: segments.findIndex(s => s.collapse && s.collapse.k === 0) });\n  window.__mechNow = () => { startMech(); mech.gap = MECH_AHEAD; mech.phase = "idle"; mech.t = 0; };\n  window.__mech = () => mech && { phase: mech.phase, arms: mech.arms.slice(), dying: !!mech.dying, lane: mech.lane, craters: craters.length };\n  window.__zerog = () => ({ alt: zeroAlt, start: segments.findIndex(s => s.zerog && s.zerog.k === 0), rocks: segments.filter(s => s.zerog && s.zerog.rock).map(s => ({ index: s.index, lane: s.zerog.rock.lane, alt: s.zerog.rock.alt })), broken: zeroG ? zeroG.broken.size : 0, hits: zeroG ? zeroG.hits : 0 });\n  window.__zeroAlt = v => { zeroAlt = v; zeroV = 0; };\n  window.__teleport = () => { const index = segments.findIndex(s => s.teleport && s.teleport.k === 0); return { index, trap: trapSide(index, Math.floor((distance + 1050) / LENGTH)), lanes: TELEPORT_LANES.slice(), warp: WARP_AHEAD, back: TRAP_BACK }; };\n  window.__nemeses = () => rivals.filter(r => r.nemesis);\n  window.__knockOut = r => knockOut(r);\n  window.__strikes = () => strikes.map(s => ({ distance: s.distance, lane: s.lane, at: s.at, hit: s.hit }));\n  window.__zones = () => ({ bridge: segments.filter(s => s.collapse && s.collapse.k === 0).map(s => s.index), zerog: segments.filter(s => s.zerog && s.zerog.k === 0).map(s => s.index), portals: segments.filter(s => s.teleport && s.teleport.k === 0).map(s => s.index), mech: segments.filter(s => s.mechCall).map(s => s.index).slice(0, 1) });\n  window.__mechOn = () => !!mech;\n  window.__zoneCount = () => ({ tubes: new Set(segments.filter(s => s.tube).map(s => s.index - s.tube.k)).size, bridges: segments.filter(s => s.collapse && s.collapse.k === 0).length, zerog: segments.filter(s => s.zerog && s.zerog.k === 0).length, portals: segments.filter(s => s.teleport && s.teleport.k === 0).length });\n  window.__pitInfo = () => ({ start: segments.findIndex(s => s.pit && s.pit.k === 0), len: (segments.find(s => s.pit) || { pit: { len: 0 } }).pit.len, drones: segments.filter(s => s.powerup && s.powerup.type === "drone").map(s => s.index), droneOn: powerOn("drone") });\n  window.__calm = () => { weather = null; nextWeatherAt = time + 1e6; mech = null; mechNextAt = 1e9; shield = Math.max(shield, 60); };\n  window.__tb = () => tboss && { kind: tboss.kind, hp: tboss.hp, phase: tboss.phase, lane: tboss.lane, weak: tbossWeakLane(tboss), scars: scars.map(c => c.type) };\n  window.__tbStart = k => { startTrackBoss(k); tboss.gap = TB_AHEAD; tboss.phase = "idle"; tboss.t = 0; };\n  window.__tbOpen = () => { tboss.phase = "open"; tboss.t = 0; };\n  window.__chips = () => segments.filter(s => s.chip).map(s => ({ d: s.index * SEG, n: s.chip.n, x: s.chip.lane * tracks[trackIndex].width, high: s.chip.high }));\n  window.__setChips = c => { profile.chips = c; };\n  window.__jump = h => { jumpHeight = h; jumpVelocity = h ? 200 : 0; };\n  window.__feud = () => { const r = rivals.find(x => x.feud); return r ? r.nemesis.id : null; };\n  window.__feuds = f => Object.assign(profile.feuds, f);\n  window.__nemAhead = (id, d) => { const r = rivals.find(x => x.nemesis && x.nemesis.id === id); r.alive = true; r.distance = d; r.speed = 0; r.laserCooldown = 1e6; };\n  window.__alive = () => rivals.filter(r => r.alive).length;\n  window.__fieldAt = d => rivals.forEach(r => { if (r.alive) { r.distance = d; r.speed = 0; r.laserCooldown = 1e6; } });\n  window.__cp = () => cpRun && { left: cpRun.left, count: cpRun.count, seg: SEG };\n  window.__cpCount = n => { cpRun.count = n; };\n  window.__tbClear = () => { tboss = null; };\n  window.__stunt = (n, p) => stunt(n, p); window.__combo = () => combo && { ...combo }; window.__style = () => style; window.__hit = () => { raceInvulnUntil = 0; damageShield(5); };\n  window.__tour = () => profile.tour; window.__setShield = v => { shield = v; raceInvulnUntil = 1e9; }; window.__pick = (c, i) => pickTourNode(c, i); window.__buy = id => buyTourPerk(id); window.__rivalsAhead = () => rivals.forEach(r => { r.alive = true; r.distance = distance + 60000; r.speed = 20000; });\n  window.__lic = id => startLicense(licTests().find(t => t.id === id)); window.__licRun = () => licRun && { ...licRun, id: licTest.id }; window.__licTest = () => licTest && licTest.id; window.__dist = () => distance;\n  window.__wing = () => wing; window.__slip = () => slip; window.__rank = () => rank; window.__missile = () => rivalMissiles.push({ distance: distance + 1050 - 2500, lane: 0, from: rivals[0], started: time, speed: 15000 }); window.__missiles = () => rivalMissiles.length; window.__rivalAt = d => { const r = rivals[0]; r.alive = true; r.dying = null; r.distance = distance + 1050 + d; r.hull = 6; r.x = .2; r.speed = speed * .8; return r; };\n  window.__part = (slot, id) => pickPart(slot, id); window.__partStat = k => partStat(k); window.__laserCap = () => laserCap(); window.__topSpeed = () => topSpeed();\n  window.__prop = () => { const s = segments.find(x => x.prop); return s && { index: s.index, kind: s.prop.kind, side: s.prop.side, state: s.prop.state, hazard: s.hazard ? s.hazard.type : null, lane: s.hazard ? s.hazard.lane : null }; }; window.__propCount = () => segments.filter(x => x.prop).length; window.__fire = () => fireLaser(); window.__toProp = () => { const s = segments.find(x => x.prop); distance = s.index * SEG - 1050 - 6000; playerX = s.prop.side * tracks[trackIndex].width * .6; rivals.forEach(r => { r.alive = false; }); const r = rivals[0]; r.alive = true; r.dying = null; r.hull = 6; r.distance = s.index * SEG + SEG * .5; r.x = s.prop.side * .7; r.speed = 0; r.nemesis = null; return r.x; }; window.__rival0 = () => ({ alive: rivals[0].alive, dying: !!rivals[0].dying });\n  window.__pinRival = () => { const s = segments.find(x => x.prop), r = rivals[0]; if (r.alive && !r.dying) { r.distance = s.index * SEG + SEG * .5; r.x = r.lane = s.prop.side * .7; } };\n  window.__beat = () => ({ since: time - beatAt, period: beatPeriod, streak: beatStreak, speed, onBeat: onBeat() });\n  window.__railCount = () => segments.filter(x => x.rail && x.rail.k === 0).length; window.__toRail = double => { const s = segments.find(x => x.rail && x.rail.k === 0 && (x.rail.sides.length === 2) === double); distance = s.index * SEG - 1050 + SEG * 1.5; position = mod(distance, LENGTH); playerX = s.rail.sides[0] * .82 * tracks[trackIndex].width; rivals.forEach(r => { r.alive = false; }); ufos = []; bombs = []; grindCooldown = 0; return s.rail.sides; }; window.__grind = () => ({ on: !!grind, hop: !!(grind && grind.hop), side: grind && grind.side, x: playerX / tracks[trackIndex].width, style });\n  window.__focus = () => ({ focus, on: focusOn, used: focusUsed });\n  window.__talentState = () => ({ cap: laserCap(), aim: partStat(\"aim\"), dmg: partStat(\"damage\"), ammo: laserAmmo, shield, combo: combo && { pts: combo.pts, left: combo.left } });\n  window.__hit = n => { raceInvulnUntil = 0; return damageShield(n); };\n  window.__toEpoch = () => { const s = segments.find(x => x.epoch && x.index > 300); distance = (lap - 1) * LENGTH + s.index * SEG - 1050 - SEG * .5; position = mod(distance, LENGTH); playerX = s.epoch.lane * tracks[trackIndex].width; rivals.forEach(r => { r.alive = false; }); ufos = []; bombs = []; raceInvulnUntil = 0; jumpHeight = 0; shield = 100; speed = 3000; return s.index; }; window.__epoch = () => ({ idx: epochIndex, sites: segments.filter(x => x.epoch).length, hits: epochHits.size, shield, speed, lap }); window.__setLap = n => { lap = n; };\n  window.__escape = () => escapeRun && { gap: distance - escapeRun.hole, level: escapeRun.level, warp: curveWarp, swallowed: escapeRun.swallowed, km: escapeKm() };\n  window.__native = { vibrate, share: nativeShare, link: builderLink, buzz };\n  window.__noTeleports = () => segments.forEach(s => { delete s.teleport; });\n  window.__openRoad = () => segments.forEach(s => { for (const k of ["teleport", "zerog", "collapse", "tube", "loop", "fork"]) delete s[k]; });\n  window.__setSpeed = v => { speed = v; };\n  window.__forceWeather = type => { weather = { type, started: time, until: time + 9, nextMeteor: time + 99 }; };\n  window.__rolls = () => ({ bank: bankRoll, flip: flipRoll, banks: segments.map(s => s.bank), curves: segments.map(s => s.curve) });\n  window.__clearKey = key => segments.forEach(s => { delete s[key]; });\n  window.__noCats = () => segments.forEach(s => { if (s.hazard && s.hazard.type === "cat") delete s.hazard; });\n  window.__disableAirRaid = () => { ufos = []; bombs = []; enemyShots = []; rivals.forEach(r => { r.laserCooldown = 100000; }); };\n})();');
  vm.runInNewContext(source, sandbox);
  const step = seconds => { for (let i = 0; i < Math.ceil(seconds * 20); i++) { now += 50; frame(now); } };
  const key = (code, type = 'keydown') => (windowEvents[type] || []).forEach(fn => fn({ code, repeat: false, target: element('body'), preventDefault() {} }));
  sandbox.__fireWindow = (type, event) => (windowEvents[type] || []).forEach(fn => fn(event));
  return { sandbox, vibrations, element, step, key, storage, inspect: () => sandbox.__testState(), setRacePosition: (d, x) => sandbox.__setRacePosition(d, x), disableAirRaid: () => sandbox.__disableAirRaid(), setReserves: (h, c, b) => sandbox.__setReserves(h, c, b), eliminateRivals: () => sandbox.__eliminateRivals(), weatherNow: () => sandbox.__weatherNow(), finaleAim: c => sandbox.__finaleAim(c), finaleState: () => sandbox.__finale(), finaleOpen: c => sandbox.__finaleOpen(c), finaleKillShip: () => sandbox.__finaleKillShip(), musicLoading: p => sandbox.__musicLoading(p), musicLoaded: () => sandbox.__musicLoaded(), setUfoKills: n => sandbox.__setUfoKills(n), setBossHp: n => sandbox.__setBossHp(n), placeRival: (g, l) => sandbox.__placeRival(g, l) };
}

test('circuit selection, driving, boost, pause, full race, records and restart', () => {
  const { element: el, step, key, storage, inspect, disableAirRaid, sandbox } = harness();
  el('next-track').fire('click'); assert.equal(el('track-name').textContent, 'SOLAR RIOT');
  el('prev-track').fire('click'); assert.equal(el('track-name').textContent, 'NEON HORIZON');
  const laterLevels = ['SOLAR RIOT', 'ION DREAM', 'GLITCH SPIRE', 'CRYO CANYON', 'VOID CIRCUIT', 'PLASMA MAELSTROM', 'SINGULARITY RUN'];
  for (const name of laterLevels) { el('next-track').fire('click'); assert.equal(el('track-name').textContent, name); }
  assert.equal(el('.pill').textContent, '08 — 13');
  assert.equal((el('difficulty').innerHTML.match(/▰/g) || []).length, 8, 'difficulty meter scales through eight ranks');
  for (let i = 0; i < laterLevels.length; i++) el('prev-track').fire('click');
  assert.equal(el('track-name').textContent, 'NEON HORIZON');
  el('ship2').fire('click'); assert.match(el('ship-info').textContent, /EXTENDED/);
  el('start').fire('click');
  assert.equal(el('soundtrack').paused, false);
  assert.equal(el('hud').classList.contains('hidden'), false);
  assert.equal(el('position').textContent, '30');
  assert.equal(el('laser-count').textContent, '10');
  key('ArrowUp'); step(5);
  assert.ok(Number(el('speed').textContent) > 500, 'accelerator increases speed');
  key('Space'); step(1);
  assert.ok(Number.parseInt(el('energy-text').textContent) < 100, 'boost consumes energy');
  assert.match(el('boost-label').textContent, /ENGAGED/);
  key('Space', 'keyup'); const depleted = Number.parseInt(el('energy-text').textContent); step(.5);
  assert.ok(Number.parseInt(el('energy-text').textContent) > depleted, 'energy recharges');
  key('Escape'); const pausedTime = el('timer').textContent; step(2);
  assert.equal(el('timer').textContent, pausedTime, 'pause freezes the race clock');
  assert.equal(el('pause-screen').classList.contains('hidden'), false);
  el('resume').fire('click'); key('ArrowUp');
  key('ArrowRight'); step(2);
  assert.match(el('race-message').textContent, /BARRIER CONTACT/, 'wall collision is detected');
  key('ArrowRight', 'keyup');
  disableAirRaid(); sandbox.__noCats(); // the bot drives the centre lane: enough cats would pull it into the black hole maze
  let steering = null;
  key('KeyX');
  for (let i = 0; i < 900 && el('results').classList.contains('hidden'); i++) {
    sandbox.__calm(); // the bot tests a full race, not survival: no random storms or mechs, and it cannot be wrecked
    for (let frame = 0; frame < 20 && el('results').classList.contains('hidden'); frame++) {
      const x = inspect().playerX;
      const wanted = x > .1 ? 'ArrowLeft' : x < -.1 ? 'ArrowRight' : null;
      if (wanted !== steering) {
        if (steering) key(steering, 'keyup');
        if (wanted) key(wanted);
        steering = wanted;
      }
      step(.05);
    }
  }
  if (steering) key(steering, 'keyup'); key('KeyX', 'keyup');
  assert.equal(el('results').classList.contains('hidden'), false, 'six laps finish the race');
  assert.equal(el('lap').textContent, '06');
  assert.match(el('result-time').textContent, /^\d\d:\d\d\.\d{3}$/);
  assert.ok(Number(storage.get('chroma-best-0')) > 0, 'best lap persists');
  // (RACE AGAIN after a win starts the invasion finale, so restart via the garage here.)
  el('garage').fire('click'); el('start').fire('click');
  assert.equal(el('position').textContent, '30', 'restart resets ranking');
  assert.equal(el('lap').textContent, '01');
  assert.equal(el('timer').textContent, '00:00.000');
  assert.equal(el('energy-text').textContent, '100%');
  assert.equal(el('laser-count').textContent, '10');
  key('Escape'); el('quit').fire('click');
  assert.equal(el('menu').classList.contains('hidden'), false);
  assert.equal(el('hud').classList.contains('hidden'), true);
});

// Puts the ship on the line of the first laser gate a little before it, at full speed, and drives until it hits.
function driveIntoGate(inspect, setRacePosition, sandbox, step, el) {
  const gate = inspect().hazardsAt.find(h => h.type === 'gate');
  setRacePosition(gate.index * 200 - 1050 - 3000, gate.lane); sandbox.__setSpeed(10700);
  for (let i = 0; i < 20 && !/LASER GATE HIT/.test(el('race-message').textContent); i++) { sandbox.__px(gate.lane); step(.05); }
}

test('Singularity Run has live laser hazards with a collision penalty', () => {
  const { element: el, step, key, disableAirRaid, inspect, setRacePosition, sandbox } = harness();
  for (let i = 0; i < 7; i++) el('next-track').fire('click');
  assert.equal(el('track-name').textContent, 'SINGULARITY RUN');
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals();
  driveIntoGate(inspect, setRacePosition, sandbox, step, el);
  assert.match(el('race-message').textContent, /LASER GATE HIT/);
  assert.ok(Number.parseInt(el('energy-text').textContent) < 100, 'a gate hit drains boost energy');
  assert.ok(Number.parseInt(el('shield-text').textContent) < 100, 'a gate collision drains hull shields');
  assert.ok(Number(el('speed').textContent) < 700, 'a gate hit knocks the racer off top speed');
});

test('one laser shot damages a rival without destroying it', () => {
  const { element: el, step, key } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  key('KeyX'); step(.05);
  assert.equal(el('laser-count').textContent, '09');
  assert.match(el('race-message').textContent, /RIVAL HIT  \/  HULL 5\/6/);
  assert.equal(el('position').textContent, '30');
});

test('rival pilots fire hostile lasers that create a dodge warning', () => {
  const { element: el, step, key, inspect } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  let sawEnemyShot = false;
  for (let i = 0; i < 160; i++) {
    step(.05);
    if (inspect().enemyShots > 0) { sawEnemyShot = true; break; }
  }
  assert.equal(sawEnemyShot, true, 'rivals launch laser shots during a race');
});

test('UFOs drop bombs, trampolines jump and boost, and cats reload lasers', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness();
  const ramp = inspect().trampolines[0], cat = inspect().cats[0];
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  assert.equal(inspect().ufos, 2);
  step(1.2);
  assert.ok(inspect().bombs > 0, 'UFOs drop live bombs into the race');
  disableAirRaid();

  setRacePosition(ramp.index * 200 - 1050, ramp.lane);
  step(.05);
  assert.ok(inspect().jumpBoostTimer > 0, 'trampoline triggered its boost');
  step(.15);
  assert.ok(inspect().jumpHeight > 100, 'trampoline launches the racer');
  assert.ok(inspect().jumpBoostTimer > 0, 'trampoline grants a temporary boost');
  step(1.35);

  key('KeyX'); step(.05); key('KeyX', 'keyup');
  const ammoBeforeCat = Number(el('laser-count').textContent);
  setRacePosition(cat.index * 200 - 1050, Math.sin((inspect().time + .05) * 1.55 + cat.phase) * .64);
  step(.05);
  assert.equal(Number(el('laser-count').textContent), Math.min(10, ammoBeforeCat + 1));
  assert.match(el('race-message').textContent, /CAT PIXEL-POOF/);
  assert.equal(sandbox.__chaos().poofs, 1, 'the cat counts towards the black hole'); assert.equal(sandbox.__chaos().leaps, 1, 'and leaps at the screen');
});

test('shield reaches zero, triggers the chain explosion, and resets on retry', () => {
  const { element: el, step, key, inspect } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  key('ArrowRight');
  for (let i = 0; i < 60 && inspect().mode !== 'finished'; i++) step(1);
  assert.equal(inspect().mode, 'finished');
  assert.equal(el('shield-text').textContent, '0%');
  assert.equal(el('result-title').textContent, 'SHIELDS DOWN.');
  assert.match(el('result-record').textContent, /NOVA/);
  el('again').fire('click');
  assert.equal(el('shield-text').textContent, '100%');
});

test('laser cells recharge on their own and fill the laser bar', () => {
  const { element: el, step, key } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  for (let i = 0; i < 3; i++) { key('KeyX'); step(.05); key('KeyX', 'keyup'); step(.3); }
  assert.equal(el('laser-count').textContent, '07');
  assert.ok(Number.parseFloat(el('laser-fill').style.width) < 75, 'laser bar drops after firing');
  step(2.6);
  assert.equal(el('laser-count').textContent, '08', 'one cell recharges after 2.5 s');
  step(5.1);
  assert.equal(el('laser-count').textContent, '10');
  assert.equal(el('laser-fill').style.width, '100%');
  step(3);
  assert.equal(el('laser-count').textContent, '10', 'recharge stops at capacity');
});

test('the hull withstands twice as much damage before failing', () => {
  const { element: el, step, key, disableAirRaid, inspect, setRacePosition, sandbox } = harness();
  for (let i = 0; i < 7; i++) el('next-track').fire('click');
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals();
  driveIntoGate(inspect, setRacePosition, sandbox, step, el);
  assert.match(el('race-message').textContent, /LASER GATE HIT/);
  // A gate on Singularity Run deals 27.5 raw damage: 72% with the old hull, 86% with the doubled one.
  assert.equal(el('shield-text').textContent, '86%');
});

test('tubes: steer up the wall and over the ceiling – no barrier, the screen turns with the ship, back on the floor at the exit', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const info = sandbox.__tube(), plain = info.segs.filter(s => !s.loop), loop = info.segs.filter(s => s.loop);
  assert.ok(plain.length >= 100 && loop.length >= 60, 'a tube and a looping on the circuit');
  assert.ok(info.segs.every(s => !s.items), 'no pads, hazards or pickups inside a tube');
  setRacePosition(plain[1].index * 200 - 1050 + 10, 0); step(.1);
  assert.equal(sandbox.__tube().inside, true); assert.match(el('race-message').textContent, /TUBE/);
  key('ArrowRight'); let maxRoll = 0, wrapped = false;
  for (let i = 0; i < 60 && !wrapped; i++) { step(.05); const r = sandbox.__tube().roll; maxRoll = Math.max(maxRoll, r); if (maxRoll > 2.5 && r < 0) wrapped = true; }
  key('ArrowRight', 'keyup');
  assert.ok(maxRoll > Math.PI / 2, 'past the wall: the screen has turned more than 90°');
  assert.ok(wrapped, 'over the ceiling and round');
  assert.doesNotMatch(el('race-message').textContent, /BARRIER/, 'the tube walls are no barrier');
  for (let i = 0; i < 100 && sandbox.__tube().inside; i++) step(.05);
  step(.5);
  assert.equal(sandbox.__tube().inside, false);
  assert.ok(Math.abs(inspect().playerX) <= .93 * info.w + 1e-6, 'back on the floor after the exit');
  assert.ok(Math.abs(sandbox.__tube().roll) < .05, 'the screen is level again');
});

test('the corkscrew tube carries the ship once round the pipe; ceiling orbs refill boost', () => {
  const { element: el, step, key, setRacePosition, setReserves, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const info = sandbox.__tube(), loop = info.segs.filter(s => s.loop);
  setRacePosition(loop[1].index * 200 - 1050 + 10, -.4 * info.w); step(.05);
  assert.match(el('race-message').textContent, /CORKSCREW/);
  let top = false;
  for (let i = 0; i < 200 && sandbox.__tube().inside; i++) { step(.05); if (Math.abs(sandbox.__tube().roll) > 2.8) top = true; }
  assert.ok(top, 'upside down at the top of the looping without steering');
  step(.5); assert.ok(Math.abs(sandbox.__tube().roll) < .05, 'level again after the looping');
  const orb = info.segs.find(s => s.orb === 2);
  setReserves(100, 5, 10); setRacePosition(orb.index * 200 - 1050 - 60, 2 * info.w); step(.05);
  assert.ok(sandbox.__tube().roll > 2.5 || sandbox.__tube().roll < -2.5 || sandbox.__tube().blend < 1, 'on the ceiling');
  for (let i = 0; i < 6; i++) step(.05);
  assert.match(el('race-message').textContent, /CEILING BONUS/);
  assert.ok(sandbox.__testState().energy >= 35, 'the orb refills boost');
});

test('the looping: a ring of road on a level straight; the camera rides round it; full throttle jumps the gap at the top', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const info = sandbox.__loop(), ring = info.segs.filter(s => s.k >= 0 && s.k < info.len);
  assert.equal(ring.length, info.len, 'the whole ring is on the circuit');
  assert.ok(ring.every(s => !s.items), 'no pads, hazards or pickups on the ring');
  assert.ok(info.segs.every(s => s.curve === 0), 'the looping stands on a straight');
  assert.ok(ring.every(s => s.y === ring[0].y), 'and on level ground');
  const messages = new Set(), ride = (n, each = () => {}) => { for (let i = 0; i < n; i++) { step(.05); messages.add(el('race-message').textContent); each(); } };
  // Full throttle: up the ring, over the gap upside down, down again.
  setRacePosition(info.arc * 200 - 1050 - 2000, 0); sandbox.__setSpeed(10500);
  assert.equal(sandbox.__loop().cam, null, 'the normal view until the camera reaches the ring');
  let onRing = false;
  ride(70, () => { if (sandbox.__loop().cam !== null) onRing = true; });
  assert.ok(onRing, 'the camera rides the ring');
  assert.ok([...messages].some(m => /LOOPING/.test(m)), 'looping announced');
  assert.ok([...messages].some(m => /GAP CLEARED/.test(m)), 'jumped the gap');
  assert.ok(![...messages].some(m => /BARRIER|TOO SLOW/.test(m)), 'no scraping, no fall');
  assert.equal(el('shield-text').textContent, '100%');
  ride(40); assert.equal(sandbox.__loop().cam, null, 'the normal view again once the ring is behind');
  // Braking: the ring still carries the ship round, but too slowly to jump the gap; it falls back to the run-up.
  messages.clear(); setRacePosition(info.arc * 200 - 1050 - 1000, 0); key('ArrowUp', 'keyup'); key('ArrowDown');
  let fellAt = null;
  ride(80, () => { if (fellAt === null && /TOO SLOW/.test(el('race-message').textContent)) fellAt = inspect().distance + 1050; });
  key('ArrowDown', 'keyup');
  assert.ok(fellAt !== null, 'too slow: fell through the gap');
  assert.ok(Number.parseInt(el('shield-text').textContent) < 100, 'and it hurt');
  assert.ok(fellAt < info.arc * 200, 'back on the run-up before the ring');
});

test('banked curves: the sharpest bends tilt the picture and push the ship outwards less', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const { banks, curves } = sandbox.__rolls();
  const banked = banks.map((b, i) => i).filter(i => Math.abs(banks[i]) > .6);
  assert.ok(banked.length > 10, 'banked bends on the circuit');
  assert.ok(banked.every(i => Math.sign(banks[i]) === Math.sign(curves[i]) || curves[i] === 0), 'banked into the bend');
  const i = banked.reduce((a, b) => Math.abs(banks[b]) > Math.abs(banks[a]) ? b : a);
  setRacePosition(i * 200 - 1050, 0); step(1);
  assert.ok(Math.abs(sandbox.__rolls().bank) > .1, 'the picture leans');
  assert.equal(Math.sign(sandbox.__rolls().bank), -Math.sign(banks[i]), 'into the bend');
  for (let k = 0; k < 400 && Math.abs(banks[Math.floor((inspect().distance + 1050) / 200) % 1200]) > .01; k++) step(.1);
  step(1); assert.ok(Math.abs(sandbox.__rolls().bank) < .05, 'level again on the straight');
});

test('gravity flip: the world turns upside down, steering stays on screen, and it turns back', () => {
  const { element: el, step, key, inspect, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  sandbox.__forceWeather('flip'); step(1.2);
  assert.ok(Math.abs(sandbox.__rolls().flip - Math.PI) < .01, 'upside down');
  const x = inspect().playerX; key('ArrowRight'); step(.3); key('ArrowRight', 'keyup');
  assert.ok(inspect().playerX < x, 'right on screen is left on the (upside-down) road');
  step(9); assert.ok(Math.abs(sandbox.__rolls().flip) < .01, 'the right way up again');
});

test('tube worm: it locks on to the spot round the pipe and bites; moving round the wall dodges it', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const seg = sandbox.__tube().segs.find(s => !s.loop && s.k === 30);
  setRacePosition(seg.index * 200 - 1050, 0); step(.05);
  assert.ok(sandbox.__worm(), 'the worm appears'); assert.match(el('race-message').textContent, /TUBE WORM/);
  // Sitting still: bitten.
  let bitten = false;
  for (let i = 0; i < 60 && !bitten; i++) { step(.05); bitten = /WORM BITE/.test(el('race-message').textContent); }
  assert.ok(bitten, 'bitten when staying put'); assert.ok(Number.parseInt(el('shield-text').textContent) < 100);
  // Moving round the wall while it aims: dodged.
  setRacePosition(seg.index * 200 - 1050, 0); step(.05);
  for (let i = 0; i < 40 && sandbox.__worm().phase !== 'aim'; i++) step(.05);
  key('ArrowRight'); step(.3); key('ArrowRight', 'keyup');
  let dodged = false;
  for (let i = 0; i < 30 && !dodged; i++) { step(.05); dodged = /WORM DODGED/.test(el('race-message').textContent); }
  assert.ok(dodged, 'dodged by moving round the pipe');
  // Gone once out of the tube.
  for (let i = 0; i < 120 && sandbox.__worm(); i++) step(.05);
  assert.equal(sandbox.__worm(), null);
});

test('photo finish: a rival alongside near the line slows time, the line takes a photo, then the results', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, placeRival, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__noCats();
  const { LAP_COUNT, LENGTH } = sandbox.__finalLap();
  setRacePosition(LAP_COUNT * LENGTH - 2200, 0); sandbox.__setSpeed(10000);
  const r = placeRival(250, .5); r.speed = 10000;
  step(.05);
  assert.ok(sandbox.__photoFinish(), 'photo finish'); assert.match(el('race-message').textContent, /PHOTO FINISH/);
  const t0 = inspect().time; step(.5);
  assert.ok(inspect().time - t0 < .2, 'slow motion');
  for (let i = 0; i < 80 && !sandbox.__photoFinish().crossed; i++) step(.05);
  assert.equal(sandbox.__photoFinish().crossed, true, 'the photo is taken on the line');
  assert.ok(sandbox.__photoFinish().gap < .3, 'a close gap');
  assert.equal(inspect().mode, 'racing', 'the photo holds for a moment');
  step(2);
  assert.equal(inspect().mode, 'finished'); assert.equal(sandbox.__photoFinish(), null);
  assert.equal(el('results').classList.contains('hidden'), false, 'then the results');
});

test('fork, right branch: a ramp launches a flight through rings, each one worth boost, then a touchdown', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, setReserves, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const f0 = sandbox.__fork();
  setRacePosition((f0.start + 2) * 200 - 1050, .4 * f0.w); sandbox.__setSpeed(10500); step(.05);
  assert.match(el('race-message').textContent, /FORK AHEAD/);
  for (let i = 0; i < 60 && !sandbox.__fork().side; i++) step(.05);
  assert.equal(sandbox.__fork().side, 1, 'right of the split: the sky jump branch');
  setReserves(100, 10, 10);
  let maxAlt = 0, inside = false;
  for (let i = 0; i < 200 && !(sandbox.__fork().sky && sandbox.__fork().sky.landed); i++) {
    const f = sandbox.__fork(); if (f.k === null) break;
    const next = Math.max(0, Math.ceil((f.k - 17) / 12)); sandbox.__px(f.lanes[next % f.lanes.length] * f.w);
    step(.05); maxAlt = Math.max(maxAlt, sandbox.__fork().alt); inside = inside || sandbox.__fork().inside;
  }
  const f = sandbox.__fork();
  assert.ok(maxAlt > 1500, 'a real flight'); assert.equal(inside, false, 'the corkscrew is on the other branch');
  assert.equal(f.sky.landed, true); assert.equal(f.sky.hit, f.sky.total, 'every ring hit');
  assert.match(el('race-message').textContent, /ALL RINGS/);
  assert.ok(inspect().energy > 80, 'boost from the rings');
  assert.equal(inspect().shield, 100, 'no barrier contact on the way');
  for (let i = 0; i < 40 && sandbox.__fork().k !== null; i++) step(.05);
  step(.05);
  assert.equal(sandbox.__fork().side, 0, 'the roads merge again'); assert.equal(sandbox.__fork().alt, 0);
});

test('fork, left branch: into the corkscrew tube, no flight', () => {
  const { element: el, step, key, setRacePosition, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const f0 = sandbox.__fork();
  setRacePosition((f0.start + 2) * 200 - 1050, -.4 * f0.w); sandbox.__setSpeed(10500);
  let inside = false, alt = 0;
  for (let i = 0; i < 80 && !inside; i++) { step(.05); inside = sandbox.__fork().inside; alt = Math.max(alt, sandbox.__fork().alt); }
  assert.equal(sandbox.__fork().side, -1); assert.equal(inside, true, 'in the corkscrew'); assert.equal(alt, 0);
  assert.match(el('race-message').textContent, /CORKSCREW/);
});

test('track builder: layouts are repaired, raced with their own pieces, shared as a link, and leave the campaign alone', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, storage, sandbox } = harness();
  const B = sandbox.morbidBuilder;
  // Repairs: the start stays plain, two-slot pieces get their continuation, only one looping, bad codes are refused.
  assert.equal(B.load('09a2'), false, 'too short');
  assert.equal(B.load('0' + '9a2000000000'), true); assert.equal(B.code(), '0' + '0a-000000000');
  assert.equal(B.load('0' + '09-9-0000000'), true); assert.equal(B.code(), '0' + '09-000000000', 'one looping only');
  assert.equal(B.load('0' + '00000000000a'), true); assert.equal(B.code(), '0' + '000000000000', 'no room for a fork at the end');
  // Painting.
  B.load('0' + '0129-7a-8340');
  B.paint(0, '7'); assert.equal(B.code()[1], '0', 'the start needs a plain piece');
  B.paint(10, '9'); assert.equal(B.code(), '0' + '01200' + '7a-839-', 'the looping moves (only one)');
  B.paint(11, '6'); assert.equal(B.code(), '0' + '01200' + '7a-8360', 'painting over a two-slot piece replaces it');
  B.load('0' + '0129-7a-8340');
  assert.match(B.link(), /#track=00129-7a-8340$/);
  assert.equal(storage.get('morbid-custom-track'), '00129-7a-8340', 'remembered');
  // Racing it: the circuit is built from the pieces.
  const unlocked = JSON.parse(storage.get('morbid-profile-v1') || '{}').unlocked;
  B.race(); step(3.05);
  assert.equal(inspect().mode, 'racing'); assert.equal(el('hud-track').textContent, 'CUSTOM · NEON HORIZON');
  assert.equal(sandbox.__loop().arc, 3 * 100 + 30, 'the looping sits in slot 4');
  const tubes = sandbox.__tube().segs;
  assert.equal(tubes.filter(t => t.index >= 500 && t.index < 600 && !t.loop).length, 100, 'slot 6 is a tube');
  assert.equal(tubes.filter(t => t.index >= 800 && t.index < 900 && t.loop).length, 100, 'slot 9 is a corkscrew');
  assert.equal(sandbox.__fork().start, 600, 'the fork starts with slot 7');
  const curves = inspect().segCurves;
  assert.ok(curves.slice(120, 180).every(c => c < 0), 'slot 2 bends left'); assert.ok(curves.slice(220, 280).every(c => c > 0), 'slot 3 bends right');
  assert.ok(curves.slice(920, 980).every(c => c < 0) && Math.abs(curves[950]) > Math.abs(curves[150]), 'slot 10 is a hard left');
  // Winning it neither unlocks a circuit nor offers the next one; the lap record is kept for this layout.
  key('ArrowUp'); disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.equal(inspect().mode, 'finished'); assert.equal(el('result-position').textContent, '01');
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).unlocked, unlocked, 'no circuit unlocked');
  assert.ok(Number(storage.get('chroma-best-custom-00129-7a-8340')) > 0, 'record kept for the layout');
  assert.equal(storage.get('chroma-best-0'), undefined, 'not as the record of the circuit');
  // Back in the garage the real circuit returns.
  el('garage').fire('click');
  assert.equal(sandbox.__loop().arc, 780, 'the circuit has its own looping again');
});

test('collapsing bridge: full speed escapes the break, slowing down drops the ship with the road', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, setReserves, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats(); for (const k of ['hazard', 'trampoline', 'stargate', 'powerup']) sandbox.__clearKey(k);
  const start = sandbox.__collapse().start;
  assert.ok(start > 0, 'the circuit has a bridge');
  setRacePosition((start - 20) * 200 - 1050, 0); sandbox.__setSpeed(10700); step(.05);
  assert.match(el('race-message').textContent, /UNSTABLE BRIDGE/);
  let active = false, minGap = 1e9;
  for (let i = 0; i < 100 && !(sandbox.__collapse().state && sandbox.__collapse().state.done); i++) {
    step(.05); const c = sandbox.__collapse().state; if (c && c.active) { active = true; minGap = Math.min(minGap, c.gap); }
  }
  assert.ok(active, 'the bridge breaks behind the ship'); assert.ok(minGap < 1050, 'close enough to see it under the camera');
  assert.equal(inspect().shield, 100, 'escaped at full throttle');
  // Second try: braking on the bridge.
  setRacePosition((start - 20) * 200 - 1050, 0); sandbox.__setSpeed(10700); setReserves(100, 10, 0);
  for (let i = 0; i < 20 && !(sandbox.__collapse().state && sandbox.__collapse().state.active); i++) step(.05);
  key('ArrowUp', 'keyup'); key('ArrowDown');
  let fell = false;
  for (let i = 0; i < 80 && !fell; i++) { step(.05); fell = /BRIDGE COLLAPSED/.test(el('race-message').textContent); }
  key('ArrowDown', 'keyup');
  assert.ok(fell, 'caught by the collapse'); assert.ok(inspect().shield < 100);
  assert.ok(inspect().distance + 1050 > (start + 150) * 200, 'put back down past the bridge');
});

test('giant mech: its fist leaves a crater in your lane; three hits blow off an arm, both arms bring it down', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, setReserves, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats(); for (const k of ['hazard', 'trampoline', 'stargate', 'powerup', 'pad']) sandbox.__clearKey(k);
  sandbox.__noTeleports(); setRacePosition(2000, 0); sandbox.__mechNow();
  assert.match(el('race-message').textContent, /GIANT MECH/);
  // Staying in lane: the fist comes down, then the crater hurts.
  for (let i = 0; i < 60 && sandbox.__mech().craters === 0; i++) step(.05);
  assert.equal(sandbox.__mech().craters, 1, 'a crater');
  let hit = false;
  for (let i = 0; i < 30 && !hit; i++) { sandbox.__px(sandbox.__mech().lane * sandbox.__fork().w); step(.05); hit = /CRATER/.test(el('race-message').textContent); }
  assert.ok(hit, 'driving through the crater hurts'); assert.ok(inspect().shield < 100);
  // Shooting the raised arms.
  setReserves(100, 10, 100);
  const shootArm = () => {
    setRacePosition(2000, 0); // well before the bridge (the mech leaves when the road gets special)
    for (let i = 0; i < 80 && sandbox.__mech().phase !== 'raise'; i++) { sandbox.__px(0); step(.05); }
    for (let n = 0; n < 3; n++) { sandbox.__px(sandbox.__mech().lane * sandbox.__fork().w); key('KeyX'); step(.05); key('KeyX', 'keyup'); step(.22); }
  };
  shootArm();
  assert.ok(sandbox.__mech().arms.includes(0), 'one arm blown off'); assert.match(el('race-message').textContent, /ARM BLOWN OFF/);
  setReserves(100, 10, 100); shootArm();
  assert.equal(sandbox.__mech().dying, true, 'it topples'); assert.match(el('race-message').textContent, /MECH DOWN/);
  for (let i = 0; i < 70 && sandbox.__mech(); i++) step(.05);
  assert.equal(sandbox.__mech(), null, 'gone after the last explosion');
});

test('zero-g zone: no floor, throttle runs by itself, up/down float the ship; a clean flight earns boost and a trophy', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, storage, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const z = sandbox.__zerog(), w = sandbox.__fork().w;
  assert.ok(z.start > 0 && z.rocks.length >= 8, 'an asteroid field on the circuit');
  setRacePosition((z.start - 15) * 200 - 1050, 0); sandbox.__setSpeed(10700); step(.05);
  assert.match(el('race-message').textContent, /ZERO-G AHEAD/);
  key('ArrowUp', 'keyup');
  // Inside: up floats the ship upwards (no throttle key held, yet it keeps its speed).
  for (let i = 0; i < 40 && sandbox.__zerog().alt < 1300; i++) { sandbox.__px(-1.1 * w); key('ArrowUp'); step(.05); }
  key('ArrowUp', 'keyup');
  assert.ok(sandbox.__zerog().alt > 1200, 'floating high: ' + sandbox.__zerog().alt);
  assert.ok(inspect().speed > 9000, 'throttle runs by itself');
  key('ArrowDown');
  let high = 0; for (let i = 0; i < 4; i++) { sandbox.__px(-1.1 * w); step(.05); high = Math.max(high, sandbox.__zerog().alt); }
  for (let i = 0; i < 8; i++) { sandbox.__px(-1.1 * w); step(.05); }
  key('ArrowDown', 'keyup');
  assert.ok(sandbox.__zerog().alt < high, 'down floats the ship down again');
  assert.ok(inspect().speed > 9000, 'down does not brake in zero-g');
  // Out at the far side, back on the road: no rock touched.
  let clean = false;
  for (let i = 0; i < 80 && !clean; i++) { if (sandbox.__zerog().alt > 400) sandbox.__px(-1.1 * w); step(.05); clean = /CLEAN FLIGHT/.test(el('race-message').textContent); }
  assert.ok(clean, 'clean flight bonus'); assert.equal(sandbox.__zerog().alt, 0, 'back on the road');
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.zerog, 'SPACE WALKER');
});

test('zero-g zone: asteroids hurt when you float into them, and a laser shot blasts them away', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, setReserves, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const z = sandbox.__zerog(), w = sandbox.__fork().w, [r1, r2] = z.rocks;
  setRacePosition((z.start + 1) * 200 - 1050, r1.lane); key('ArrowUp', 'keyup');
  let hit = false;
  for (let i = 0; i < 40 && !hit; i++) { sandbox.__px(r1.lane * w); sandbox.__zeroAlt(r1.alt); step(.05); hit = /ASTEROID!/.test(el('race-message').textContent); }
  assert.ok(hit, 'crashed into the rock'); assert.ok(inspect().shield < 100);
  setReserves(100, 10, 100);
  sandbox.__px(r2.lane * w); sandbox.__zeroAlt(r2.alt); key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.match(el('race-message').textContent, /ASTEROID BLASTED/);
  const shield = inspect().shield;
  for (let i = 0; i < 20; i++) { sandbox.__px(r2.lane * w); sandbox.__zeroAlt(r2.alt); step(.05); }
  assert.equal(inspect().shield, shield, 'flew through where the rock was'); assert.equal(sandbox.__zerog().hits, 1);
});

test('teleporters: one portal warps you far ahead, the other one is a trap that throws you back', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats();
  const tp = sandbox.__teleport(), w = sandbox.__fork().w;
  assert.ok(tp.index > 30, 'teleporters on the circuit');
  const drive = side => {
    let msg = '';
    for (let i = 0; i < 30; i++) {
      sandbox.__px(tp.lanes[side] * w); const before = inspect().distance; step(.05);
      if (Math.abs(inspect().distance - before) > 5000) { msg = el('race-message').textContent; return { msg, jump: inspect().distance - before }; }
      if (/TELEPORTERS/.test(el('race-message').textContent)) msg = 'announced';
    }
    return { msg, jump: 0 };
  };
  setRacePosition((tp.index - 8) * 200 - 1050, 0); sandbox.__setSpeed(10700);
  const good = drive(1 - tp.trap);
  assert.match(good.msg, /WARP/); assert.ok(good.jump > tp.warp * 200 * .9, 'far ahead');
  // Next lap: the trap (it may have changed sides).
  setRacePosition(inspect().lapLength + (tp.index - 8) * 200 - 1050, 0); sandbox.__setSpeed(10700);
  const trap = sandbox.__teleport().trap, bad = drive(trap);
  assert.match(bad.msg, /TRAP PORTAL/); assert.ok(bad.jump < -tp.back * 200 * .9, 'thrown back');
  assert.ok(inspect().speed < 7000, 'and slowed down');
});

test('rival radio: a nemesis talks at the start, when overtaking or being overtaken, and curses when shot down', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, placeRival, sandbox } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp');
  const nem = sandbox.__nemeses();
  if (!nem.length) return; // no nemesis on this grid
  step(3.05);
  assert.equal(el('radio').classList.contains('hidden'), false, 'radio check at the start');
  assert.match(el('radio-name').textContent, /^☠ /);
  step(4); assert.equal(el('radio').classList.contains('hidden'), true, 'the panel closes again');
  step(3.5); // the radio keeps quiet for a few seconds between lines
  disableAirRaid(); sandbox.__noTeleports();
  const r = nem[0]; r.laserCooldown = 1e6; r.powerCooldown = 1e6;
  setRacePosition(60000, 0); step(.05);
  // The nemesis just behind overtakes.
  Object.assign(r, { distance: inspect().distance + 1050 - 200, speed: inspect().speed * 1.5, x: .7, lane: .7, baseLane: .7, radioAhead: false });
  let said = '';
  for (let i = 0; i < 20 && !said; i++) { step(.05); if (!el('radio').classList.contains('hidden')) said = el('radio-text').textContent; }
  assert.ok(said, 'radio on the overtake: ' + said);
  // Shot down: the last curse, always on air.
  sandbox.__knockOut(r);
  assert.equal(el('radio').classList.contains('hidden'), false); assert.equal(el('radio').classList.contains('radio-down'), true);
});

test('neon storm: the glow warns where lightning strikes; its edge charges boost, its core burns the shield', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, setReserves, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__eliminateRivals(); sandbox.__noCats(); sandbox.__openRoad();
  for (const k of ['hazard', 'trampoline', 'stargate', 'powerup', 'pad']) sandbox.__clearKey(k);
  setRacePosition(60000, 0); sandbox.__setSpeed(10700);
  const w = sandbox.__fork().w;
  // A strike aimed off-centre (the glow's edge): charged.
  setReserves(100, 2, 40); sandbox.__forceWeather('storm'); step(.05);
  const s1 = sandbox.__strikes()[0];
  assert.ok(s1 && s1.at > inspect().time + .8, 'announced about a second ahead');
  let charged = false;
  for (let i = 0; i < 30 && !charged; i++) { sandbox.__px((s1.lane + .25) * w); step(.05); charged = /CHARGED/.test(el('race-message').textContent); }
  assert.ok(charged, 'grazing the glow charges'); assert.ok(inspect().energy > 60);
  // Dead centre: burnt.
  let burnt = false;
  for (let i = 0; i < 60 && !burnt; i++) {
    const next = sandbox.__strikes().filter(s => !s.hit).sort((a, b) => a.at - b.at)[0];
    if (next) sandbox.__px(next.lane * w);
    step(.05); burnt = /LIGHTNING STRIKE/.test(el('race-message').textContent);
  }
  assert.ok(burnt, 'the core burns'); assert.ok(inspect().shield < 100);
});

test('track builder: bridge, zero-g, portals and mech pieces put their events where they are painted', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  const B = sandbox.morbidBuilder;
  assert.equal(B.load('0' + '0b0c0d0e0000'), true); assert.equal(B.code(), '0' + '0b0c0d0e0000', 'the new pieces are valid layout characters');
  B.race(); key('ArrowUp');
  const z = sandbox.__zones();
  assert.equal(JSON.stringify(z), JSON.stringify({ bridge: [125], zerog: [325], portals: [550], mech: [710] }), 'each event in its slot (after a 25-segment warning)');
  step(3.05); disableAirRaid(); sandbox.__eliminateRivals();
  assert.equal(sandbox.__mechOn(), false);
  setRacePosition(706 * 200 - 1050, 0); sandbox.__setSpeed(10700); for (let i = 0; i < 10; i++) step(.05);
  assert.equal(sandbox.__mechOn(), true, 'the mech piece calls the giant mech in');
});

test('longer circuits: later laps are longer, with extra set pieces, their own records, and four new circuits at the end', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, storage, sandbox } = harness({ profile: { unlocked: 13, tutorialDone: true } });
  assert.equal(inspect().lapLength, 240000, 'the first circuit keeps its classic lap');
  const z0 = sandbox.__zoneCount();
  for (let i = 0; i < 7; i++) el('next-track').fire('click');
  assert.equal(el('track-name').textContent, 'SINGULARITY RUN');
  assert.equal(inspect().lapLength, 480000, 'twice as long'); assert.equal(el('track-km').textContent, '14.4');
  const z7 = sandbox.__zoneCount();
  assert.ok(z7.tubes + z7.bridges + z7.zerog + z7.portals >= z0.tubes + z0.bridges + z0.zerog + z0.portals + 4, 'four extra set pieces on the second half');
  assert.ok(inspect().hazardsAt.length > 20, 'hazards spread over the whole lap');
  const names = [];
  for (let i = 0; i < 5; i++) { el('next-track').fire('click'); names.push(el('track-name').textContent + ' ' + inspect().lapLength / 200); }
  assert.deepEqual(names, ['ABYSS TUNNEL 2400', 'CHROME DUNES 2400', 'AURORA DRIFT 2700', 'MAGMA FOUNDRY 2700', 'STARLINE ORBIT 3000']);
  assert.equal(el('track-km').textContent, '18.0');
  // A full race on the longest lap; the record is kept under the circuit and its length.
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); sandbox.__openRoad();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.equal(inspect().mode, 'finished');
  assert.ok(Number(storage.get('chroma-best-12-3000')) > 0, 'record stored per length'); assert.equal(storage.get('chroma-best-12'), undefined);
  // The builder can use the new circuits as themes (codes a, b, c).
  assert.equal(sandbox.morbidBuilder.load('c' + '012345678000'), true); assert.equal(sandbox.morbidBuilder.code()[0], 'c');
});

test('pit lane on long circuits: keep right to repair at a speed limit; a repair drone patches the hull', () => {
  const { element: el, step, key, inspect, setRacePosition, setReserves, disableAirRaid, eliminateRivals, storage, sandbox } = harness({ profile: { unlocked: 13, tutorialDone: true } });
  assert.equal(sandbox.__pitInfo().start, -1, 'no pit lane on the classic 7.2 km lap'); assert.equal(sandbox.__pitInfo().drones.length, 0);
  el('next-track').fire('click'); // SOLAR RIOT, 9 km
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  const p = sandbox.__pitInfo();
  assert.equal(p.start, 1190); assert.equal(p.len, 85); assert.equal(p.drones.length, 0, 'a drone needs two extra blocks');
  // Staying on the left: no service.
  setRacePosition((p.start - 30) * 200 - 1050, -.4); sandbox.__setSpeed(10700); setReserves(30, 5, 50);
  for (let i = 0; i < 20; i++) { sandbox.__px(-.4); step(.1); }
  assert.match(el('race-message').textContent, /PIT LANE AHEAD|^$/); assert.ok(inspect().shield < 35, 'no repairs outside the lane');
  // Keeping right: speed limiter and repairs.
  setRacePosition((p.start - 10) * 200 - 1050, .7); sandbox.__setSpeed(10700); setReserves(30, 5, 50);
  let slowest = 99999, sawRepair = false;
  for (let i = 0; i < 60 && !/PIT STOP DONE/.test(el('race-message').textContent); i++) {
    sandbox.__px(.7); step(.1); slowest = Math.min(slowest, inspect().speed);
    if (/PIT STOP  ·  REPAIRING/.test(el('race-message').textContent)) sawRepair = true;
  }
  assert.ok(sawRepair); assert.ok(slowest < 5800, 'speed limiter in the pit lane');
  assert.match(el('race-message').textContent, /^PIT STOP DONE  \+\d+% SHIELD$/);
  assert.ok(inspect().shield >= 80, 'shield refilled');
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.pit, 'PIT CREW');
  // The repair drone: SINGULARITY RUN (14.4 km) has two.
  key('Escape'); el('quit').fire('click');
  for (let i = 0; i < 6; i++) el('next-track').fire('click');
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  const d = sandbox.__pitInfo().drones;
  assert.equal(d.length, 2, 'one in every second extra block');
  setRacePosition((d[0] - 12) * 200 - 1050, 0); sandbox.__setSpeed(10700); setReserves(40, 5, 50);
  for (let i = 0; i < 12 && !sandbox.__pitInfo().droneOn; i++) { sandbox.__px(0); step(.05); }
  assert.ok(sandbox.__pitInfo().droneOn, 'picked up the repair drone');
  for (const k of ['hazard', 'powerup', 'stargate', 'trampoline']) sandbox.__clearKey(k);
  const before = inspect().shield; sandbox.__openRoad(); for (let i = 0; i < 20; i++) { sandbox.__px(0); step(.1); }
  assert.ok(inspect().shield > before + 5, 'the drone patches the hull');
});

test('track bosses: the four long circuits each have a beast that marks a lane, strikes it and opens up to be shot', () => {
  const { element: el, step, key, inspect, setRacePosition, setReserves, disableAirRaid, eliminateRivals, storage, sandbox } = harness({ profile: { unlocked: 13, tutorialDone: true } });
  for (let i = 0; i < 9; i++) el('next-track').fire('click');
  assert.equal(el('track-name').textContent, 'CHROME DUNES');
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); sandbox.__openRoad();
  for (const k of ['hazard', 'powerup', 'stargate', 'trampoline']) sandbox.__clearKey(k);
  step(8); assert.equal(sandbox.__tb(), null, 'not on the first lap');
  setRacePosition(inspect().lapLength - 60, 0); step(.5); sandbox.__setSpeed(10000);
  let tb = null; for (let i = 0; i < 100 && !tb; i++) { sandbox.__px(0); step(.1); tb = sandbox.__tb(); }
  assert.ok(tb, 'the sand worm shows up on the second lap'); assert.equal(tb.kind, 'worm'); assert.equal(tb.hp, 6);
  assert.match(el('race-message').textContent, /SAND WORM!/);
  // It marks the player's lane, then strikes: a sand pit that hurts if you stay on the line.
  for (let i = 0; i < 60 && sandbox.__tb().phase !== 'warn'; i++) { sandbox.__px(.3); step(.05); }
  assert.equal(sandbox.__tb().phase, 'warn'); assert.ok(Math.abs(sandbox.__tb().lane - .3 / .8) < .05, 'aims at the player');
  for (let i = 0; i < 40 && !sandbox.__tb().scars.length; i++) { sandbox.__px(.3); step(.05); }
  assert.equal(sandbox.__tb().scars[0], 'sand');
  const shield = inspect().shield; let hit = false;
  for (let i = 0; i < 40 && !hit; i++) { sandbox.__px(.3); step(.05); hit = /SAND PIT!/.test(el('race-message').textContent); }
  assert.ok(hit, 'drove into the sand pit'); assert.ok(inspect().shield < shield);
  // Every third move it opens up: shoot the mouth from its lane until it is beaten.
  setReserves(100, 30, 100); sandbox.__tbOpen();
  const weak = sandbox.__tb().weak * .8; key('KeyX');
  for (let i = 0; i < 60 && sandbox.__tb() && sandbox.__tb().hp > 0; i++) { if (sandbox.__tb().phase !== 'open') sandbox.__tbOpen(); sandbox.__px(weak); setReserves(100, 30, 100); step(.1); }
  key('KeyX', 'keyup');
  assert.match(el('race-message').textContent, /SAND WORM DEFEATED!/);
  for (let i = 0; i < 40 && sandbox.__tb(); i++) step(.1);
  assert.equal(sandbox.__tb(), null, 'blown up');
  let profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.stats.trackBosses.worm, 1); assert.ok(!profile.achievements.tamer);
  // The other three: each weak spot only takes hits from its own lane (eye and core in the centre, the comet weaves).
  for (const kind of ['kraken', 'golem', 'comet']) {
    sandbox.__tbStart(kind); sandbox.__tbOpen(); key('KeyX');
    for (let i = 0; i < 80 && sandbox.__tb() && sandbox.__tb().hp > 0; i++) { if (sandbox.__tb().phase !== 'open') sandbox.__tbOpen(); sandbox.__px(sandbox.__tb().weak * .8); setReserves(100, 30, 100); step(.1); }
    key('KeyX', 'keyup');
    assert.ok(!sandbox.__tb() || sandbox.__tb().hp === 0, kind + ' beaten');
    for (let i = 0; i < 40 && sandbox.__tb(); i++) step(.1);
  }
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.ok(profile.achievements.tamer, 'BEAST TAMER after all four');
});

test('data chips: three per circuit (two at the barrier, one above a trampoline), lore in the data log, chip paints', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, storage, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); sandbox.__openRoad(); sandbox.__noCats();
  const chips = sandbox.__chips().sort((a, b) => a.n - b.n);
  assert.equal(chips.length, 3); assert.equal(chips.filter(c => c.high).length, 1, 'one floats above a trampoline');
  const credits = () => JSON.parse(storage.get('morbid-profile-v1')).credits || 0;
  const drive = (c, air) => {
    setRacePosition(c.d - 1050 - 900, c.x); sandbox.__setSpeed(3000);
    for (let i = 0; i < 30; i++) { sandbox.__px(c.x); sandbox.__jump(air ? 120 : 0); step(.05); }
  };
  const before = credits();
  drive(chips[0]);
  assert.equal(el('radio-name').textContent, '💾 DATA CHIP 1/3  ·  NEON HORIZON');
  assert.match(el('radio-text').textContent, /^LOG 0[1-3]: /);
  assert.equal(credits(), before + 50, '+50 credits');
  drive(chips[1]); assert.match(el('radio-name').textContent, /DATA CHIP 2\/3/);
  // The high chip can't be reached on the ground, only in the air.
  drive(chips[2]); assert.equal(JSON.parse(storage.get('morbid-profile-v1')).chips['0'], 3, 'missed on the ground');
  drive(chips[2], true); assert.equal(el('radio-name').textContent, '💾 DATA CHIP 3/3  ·  NEON HORIZON');
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).chips['0'], 7);
  // Chip totals unlock paints: the sixth chip brings the circuit board paint, the 39th the trophy.
  sandbox.__setChips({ 0: 6, 1: 7 }); drive(chips[0]);
  assert.equal(el('race-message').textContent, '🎨 NEW PAINT: CIRCUIT BOARD');
  sandbox.__setChips(Object.fromEntries(Array.from({ length: 13 }, (_, i) => [i, i ? 7 : 6]))); drive(chips[0]);
  assert.match(el('radio-name').textContent, /DATA CHIP 3\/3/);
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.archivist, 'DATA HOARDER');
  key('Escape'); el('quit').fire('click'); el('open-stats').fire('click');
  assert.equal(el('data-count').textContent, '39/39 CHIPS FOUND');
  assert.match(el('data-log').innerHTML, /LOG 39: /); assert.doesNotMatch(el('data-log').innerHTML, /class="locked"/);
});

test('rival feud: a nemesis who beats you calls a rematch; beat them next time for their trophy', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, storage, sandbox } = harness({ profile: { unlocked: 13, tutorialDone: true } });
  el('next-track').fire('click'); // SOLAR RIOT: VEX, NULL-9 and BLAZE are on the grid
  const finish = vexAhead => {
    el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); sandbox.__openRoad(); sandbox.__noCats();
    const { LAP_COUNT, LENGTH } = sandbox.__finalLap();
    setRacePosition(LAP_COUNT * LENGTH - 2600, 0); sandbox.__setSpeed(10000);
    if (vexAhead) sandbox.__nemAhead('vex', LAP_COUNT * LENGTH + 9000);
    for (let i = 0; i < 120 && inspect().mode === 'racing'; i++) { sandbox.__px(0); step(.05); }
    step(2.5); assert.equal(inspect().mode, 'finished');
  };
  const feuds = () => JSON.parse(storage.get('morbid-profile-v1')).feuds;
  finish(true);
  assert.equal(el('result-feud').textContent, '⚔ VEX WANTS A REMATCH'); assert.equal(el('result-feud').classList.contains('hidden'), false);
  assert.equal(feuds().vex.open, true);
  // The rematch: Vex opens on the radio and is marked; finish ahead of her to settle it.
  el('garage').fire('click'); el('start').fire('click');
  assert.equal(sandbox.__feud(), 'vex');
  step(3.05); assert.equal(el('radio-name').textContent, '⚔ FEUD  ·  VEX'); assert.equal(el('radio-text').textContent, 'YOU AGAIN? THIS TIME IT IS PERSONAL.');
  const credits = JSON.parse(storage.get('morbid-profile-v1')).credits;
  key('Escape'); el('quit').fire('click'); el('start').fire('click');
  disableAirRaid(); eliminateRivals(); sandbox.__openRoad(); sandbox.__noCats();
  const { LAP_COUNT, LENGTH } = sandbox.__finalLap(); key('ArrowUp'); step(3.05);
  setRacePosition(LAP_COUNT * LENGTH - 2600, 0); sandbox.__setSpeed(10000); eliminateRivals();
  for (let i = 0; i < 120 && inspect().mode === 'racing'; i++) { sandbox.__px(0); step(.05); }
  step(2.5);
  assert.equal(el('result-feud').textContent, '🏆 FEUD WITH VEX SETTLED  ·  +250 CR');
  assert.deepEqual(JSON.parse(JSON.stringify(feuds().vex)), { open: false, won: 1, lost: 0 });
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).credits >= credits + 250);
  // No feud and no nemesis ahead: nothing on the results screen.
  el('garage').fire('click'); finish(false); assert.equal(el('result-feud').classList.contains('hidden'), true);
  el('garage').fire('click'); el('open-stats').fire('click');
  assert.match(el('rival-trophies').innerHTML, /WON ×1/); assert.match(el('rival-trophies').innerHTML, /NO FEUD YET/);
  // Settling a feud with all four nemeses unlocks VENDETTA.
  sandbox.__feuds({ kronos: { open: false, won: 1, lost: 0 }, blaze: { open: false, won: 2, lost: 1 }, null9: { open: true, won: 0, lost: 3 } });
  el('garage').fire('click'); finish(false);
  assert.equal(el('result-feud').textContent, '🏆 FEUD WITH NULL-9 SETTLED  ·  +250 CR');
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.vendetta, 'VENDETTA');
});

test('weekly track: the same generated layout for everyone all week; winning it pays and earns a trophy', () => {
  const { element: el, step, key, inspect, setRacePosition, eliminateRivals, disableAirRaid, storage, sandbox } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  const B = sandbox.morbidBuilder;
  const mon = B.weekly(new Date(2026, 11, 21)), sun = B.weekly(new Date(2026, 11, 27)), next = B.weekly(new Date(2026, 11, 28));
  assert.equal(mon, sun, 'Monday to Sunday: one track'); assert.notEqual(mon, next, 'a new one next week');
  assert.match(mon, /^[0-9a-c][0-9a-e-]{12}$/); assert.equal(mon[1], '0', 'it starts on a plain piece');
  assert.match(el('open-weekly').textContent, /^📅 WEEKLY TRACK · WEEK \d+$/);
  el('again').firstElementChild = { textContent: '' };
  el('open-weekly').fire('click'); key('ArrowUp');
  assert.match(el('hud-track').textContent, /^WEEKLY · WEEK \d+ · /);
  step(3.05); disableAirRaid(); eliminateRivals(); sandbox.__openRoad();
  const credits = JSON.parse(storage.get('morbid-profile-v1') || '{}').credits || 0;
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.equal(inspect().mode, 'finished'); assert.equal(el('result-position').textContent, '01');
  const profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.ok(profile.achievements.weekly, 'TRACK OF THE WEEK'); assert.ok(profile.credits >= credits + 250);
  el('garage').fire('click');
  assert.match(el('open-weekly').textContent, /★ .* · 🏆$/, 'best time and the win on the button');
  // The builder still has its own layout, not the weekly one.
  B.open(); assert.notEqual(B.code(), B.weekly());
});

test('cyan pads recharge boost, shield and laser cells', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, setReserves } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid();
  const pad = inspect().pads[0];
  setReserves(40, 2, 20);
  setRacePosition(pad.index * 200 - 1050, pad.lane);
  step(.2);
  assert.match(el('race-message').textContent, /RECHARGE/);
  assert.ok(Number.parseInt(el('shield-text').textContent) > 40, 'pad repairs the hull shield');
  assert.ok(Number(el('laser-count').textContent) > 2, 'pad recharges laser cells');
  assert.ok(Number.parseInt(el('energy-text').textContent) > 20, 'pad refills boost energy');
});

test('a destroyed rival flies across the screen, smoking and spinning, then explodes', () => {
  const { element: el, step, key, inspect, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); sandbox.__clearKey('pad'); // a recharge pad message would cover the one we check
  const before = Number(el('position').textContent);
  // Rivals swerve now, so keep firing until one of them is destroyed.
  for (let i = 0; i < 30 && inspect().racerCrashes === 0; i++) { key('KeyX'); step(.05); key('KeyX', 'keyup'); step(.3); }
  assert.match(el('race-message').textContent, /RIVAL DESTROYED/);
  assert.ok(inspect().racerCrashes >= 1, 'the beaten rival careens across the screen');
  assert.ok(Number(el('position').textContent) < before, 'the place is gained right away');
  step(.8);
  assert.ok(inspect().racerCrashes >= 1, 'still smoking and spinning');
  for (let i = 0; i < 25 && inspect().racerCrashes > 0; i++) step(.2);
  assert.equal(inspect().racerCrashes, 0, 'the crash flight is over');
  assert.ok(inspect().blasts2 >= 1, 'it explodes at the end');
});

test('UFOs can be shot down: they careen, smoke, explode huge and are replaced', () => {
  const { element: el, step, key, inspect, setRacePosition } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05); step(.5);
  const total = inspect().ufos;
  assert.ok(total >= 2);
  // Line up under the first UFO, then fire.
  const lane = inspect().ufoList.find(u => u.slot === 0).lane;
  setRacePosition(inspect().distance, lane * .98);
  key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.equal(inspect().crashing, 1, 'the UFO is going down');
  assert.equal(inspect().ufos, total - 1);
  assert.ok(inspect().callout && inspect().callout.length > 3, 'the announcer shouts a kill call');
  assert.match(el('race-message').textContent, /UFO HIT/);
  step(2.7);
  assert.equal(inspect().crashing, 0);
  assert.ok(inspect().blasts > 0 || inspect().mode !== 'racing', 'a mega blast follows the crash');
  for (let i = 0; i < 80 && inspect().ufos < total && inspect().mode === 'racing'; i++) step(.1);
  if (inspect().mode === 'racing') assert.equal(inspect().ufos, total, 'a new UFO warps in');
});

test('winning a race throws confetti across the screen', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) {
    setRacePosition((lap + 1) * inspect().lapLength - 60, 0);
    step(.5);
  }
  assert.equal(inspect().mode, 'finished');
  assert.equal(el('result-position').textContent, '01');
  assert.ok(inspect().confetti > 100, 'confetti is launched');
});

test('star gates trigger 10 s of hyperdrive: invincible, infinite boost, mega laser', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid();
  const gates = inspect().stargates;
  assert.equal(gates.length, 2, 'two star gates per track');
  setRacePosition(gates[0].index * 200 - 1050, gates[0].lane);
  step(.1);
  assert.ok(inspect().hyperTime > 9, 'hyperdrive engaged');
  assert.equal(el('body').classList.contains('hyper'), true);
  // Infinite boost.
  key('Space'); step(3); key('Space', 'keyup');
  assert.equal(Number.parseInt(el('energy-text').textContent), 100, 'boost never drains');
  // Mega laser: no ammo used and one shot destroys a rival.
  key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.equal(el('laser-count').textContent, '10');
  // Invincible: scraping the wall costs nothing.
  key('ArrowRight'); step(2); key('ArrowRight', 'keyup');
  assert.equal(el('shield-text').textContent, '100%');
  assert.match(el('race-message').textContent, /INVINCIBLE|SMASHED|RIVAL|UFO|LIGHT SPEED|BARRIER|TRAMPOLINE|TUBE|LOOPING|BONUS/);
  sandbox.__clearKey('stargate'); // driving on, the ship could fly through the second gate and start a new hyperdrive
  step(11);
  assert.equal(inspect().hyperTime <= 0, true, 'hyperdrive ends after 10 s');
  assert.equal(el('body').classList.contains('hyper'), false);
});

test('the 10th UFO kill summons the mothership, which attacks and can be destroyed', () => {
  const { element: el, step, key, inspect, setRacePosition, setUfoKills, setBossHp, eliminateRivals } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05); step(.5);
  eliminateRivals(); setUfoKills(9);
  const aim = () => { const st = inspect(); setRacePosition(st.distance, (st.boss ? st.boss.lane : st.ufoList.find(u => u.slot === 0).lane) * .98); };
  aim(); key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.equal(inspect().ufoKills, 10);
  assert.ok(inspect().boss, 'the mothership appears');
  assert.equal(inspect().ufos, 0, 'regular UFOs make way');
  assert.equal(el('body').classList.contains('boss'), true, 'boss health bar is shown');
  let attacked = false;
  for (let i = 0; i < 80 && !attacked; i++) { step(.1); attacked = inspect().bossAttacks > 0; }
  assert.ok(attacked, 'the mothership fires lasers or lightning');
  const hp = inspect().boss.hp;
  step(.5); aim(); key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.ok(!inspect().boss || inspect().boss.hp < hp || inspect().mode !== 'racing', 'lasers damage the mothership');
  if (inspect().mode !== 'racing') return;
  setBossHp(1); step(.3); aim(); key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.equal(inspect().boss.dying, true);
  assert.match(el('race-message').textContent, /LEGENDARY/);
  assert.equal(el('shield-text').textContent, '100%', 'beating the boss restores the shield');
  step(2.6);
  assert.equal(inspect().boss, null, 'the mothership is gone');
  for (let i = 0; i < 80 && inspect().ufos === 0; i++) step(.1);
  assert.ok(inspect().ufos > 0, 'regular UFOs return afterwards');
});

test('stylesheets have balanced braces (a broken rule silently drops everything after it)', () => {
  for (const file of ['style.css', 'effects.css']) {
    const css = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    let depth = 0;
    for (const ch of css) { if (ch === '{') depth++; if (ch === '}') depth--; assert.ok(depth >= 0, `${file}: unexpected }`); }
    assert.equal(depth, 0, `${file}: unclosed {`);
    assert.doesNotMatch(css, /[^{};\s][^{};]*@media/, `${file}: @media inside a selector`);
  }
});

test('start-up: loading bar, PRESS START plays the first song, the title races in, then the health warning', () => {
  const { element: el, step } = harness();
  assert.equal(el('body').classList.contains('splash-open'), true, 'the loading screen comes first');
  step(.1);
  assert.equal(el('splash-fill').style.width, '100%'); assert.equal(el('splash-start').classList.contains('hidden'), false, 'PRESS START once the first song is there');
  assert.match(el('splash-song').textContent, /MORBID FINGERS — /);
  el('splash-start').fire('click');
  assert.equal(el('soundtrack').paused, false, 'the first song plays right away');
  assert.equal(el('welcome').classList.contains('hidden'), false, 'MORBID RACERS races into view');
  assert.equal(el('body').classList.contains('welcoming'), true);
  step(2); assert.equal(el('splash').classList.contains('hidden'), true);
  assert.equal(el('health-screen').classList.contains('hidden'), true, 'the welcome comes first');
  step(2.5);
  assert.equal(el('health-screen').classList.contains('hidden'), false, 'then the health warning');
  step(1); assert.equal(el('welcome').classList.contains('hidden'), true);
  el('health-accept').fire('click');
  assert.equal(el('health-screen').classList.contains('hidden'), true, 'acknowledging closes it');
  assert.equal(el('body').classList.contains('dialog-open'), false);
});

test('winning first place, then RACE AGAIN, starts the alien invasion finale', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, finaleAim, finaleState } = harness();
  el('again').firstElementChild = { textContent: '' };
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  key('ArrowUp', 'keyup');
  assert.equal(inspect().mode, 'finished'); assert.equal(el('result-position').textContent, '01');
  const next = el('again').firstElementChild.textContent;
  assert.match(next, /^NEXT TRACK: /, 'the winner moves on to the next circuit');
  el('again').fire('click');
  assert.equal(inspect().mode, 'invasion', 'but first the invasion alarm goes off');
  assert.equal(el('soundtrack').paused, true, 'music stops');
  assert.equal(el('again').classList.contains('alarm'), true, 'the button turns red');
  step(1.2);
  assert.equal(el('results').classList.contains('hidden'), true, 'results give way to the alarm');
  step(9.5); assert.equal(inspect().mode, 'invasion', 'countdown still running');
  step(.6); assert.equal(inspect().mode, 'final', 'at zero the screen shatters into space');
  assert.equal(el('soundtrack').paused, false, 'the music returns for the final fight');
  assert.equal(finaleState().wall, 44);
  const shoot = col => { finaleAim(col); key('KeyX'); step(.05); key('KeyX', 'keyup'); step(.3); };
  shoot(5);
  assert.equal(finaleState().wall, 43, 'one shot destroys exactly one alien');
  assert.equal(finaleState().hp, 10, 'the wall protects the overlord');
  for (let i = 0; i < 3; i++) shoot(5);
  assert.equal(finaleState().wall, 40, 'the column is open');
  shoot(5);
  assert.equal(finaleState().hp, 9, 'through the hole the laser hits the overlord');
  for (let i = 0; i < 9 && finaleState().phase === 'fight'; i++) shoot(5);
  assert.equal(finaleState().phase, 'won', 'ten hits finish the overlord');
  step(3.6);
  assert.equal(inspect().mode, 'disco', 'welcome to the disco');
  step(3.6);
  assert.equal(el('results').classList.contains('hidden'), false, 'the new-race button is back');
  assert.equal(el('result-title').textContent, 'GALAXY SAVED.');
  assert.equal(el('again').firstElementChild.textContent, next, 'still leading on to the next circuit');
  el('again').fire('click');
  assert.equal(inspect().mode, 'countdown', 'then the next race starts');
  assert.equal(inspect().trackIndex, 1, 'on the next circuit');
  assert.equal(el('again').firstElementChild.textContent, 'RACE AGAIN');
});

test('not first: the button stays RACE AGAIN, same circuit, no invasion', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, placeRival } = harness();
  el('again').firstElementChild = { textContent: '' };
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); const r = placeRival(30000, .8); r.speed = 0; step(.5); }
  key('ArrowUp', 'keyup');
  assert.equal(inspect().mode, 'finished'); assert.notEqual(el('result-position').textContent, '01');
  assert.equal(el('again').firstElementChild.textContent, 'RACE AGAIN');
  el('again').fire('click');
  assert.equal(inspect().mode, 'countdown'); assert.equal(inspect().trackIndex, 0, 'the same circuit again');
});

test('harder tracks chain more bosses, each different and tougher, behind a new wall', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, finaleAim, finaleState, finaleOpen } = harness();
  el('next-track').fire('click'); // SOLAR RIOT, difficulty 4 -> two bosses
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  key('ArrowUp', 'keyup');
  assert.equal(el('result-position').textContent, '01');
  el('again').fire('click'); step(11.4);
  assert.equal(inspect().mode, 'final');
  assert.equal(finaleState().waves, 2);
  assert.equal(finaleState().kind, 'overlord');
  const finish = () => { finaleOpen(5); finaleAim(5); key('KeyX'); step(.05); key('KeyX', 'keyup'); };
  finish();
  assert.equal(finaleState().phase, 'won');
  step(3.6);
  assert.equal(inspect().mode, 'final', 'no disco yet: another boss follows');
  assert.equal(finaleState().wave, 1);
  assert.equal(finaleState().kind, 'cyclops', 'the next boss looks different');
  assert.equal(finaleState().hp, 14, 'and is tougher');
  assert.equal(finaleState().wall, 44, 'behind a fresh wall of monsters');
  let attacks = [];
  for (let i = 0; i < 60 && !attacks.includes('eyebeam'); i++) { step(.1); attacks = finaleState().attacks || []; }
  assert.ok(attacks.includes('eyebeam'), 'the cyclops fires its monocle death ray');
  step(1); finish();
  assert.equal(finaleState().phase, 'won');
  step(3.6);
  assert.equal(inspect().mode, 'disco', 'the disco follows after the last boss');
});

test('easter egg: five quick taps on the title jump straight to the bosses', () => {
  const { element: el, step, inspect, finaleState } = harness();
  el('health-accept').fire('click');
  el('next-track').fire('click'); el('next-track').fire('click'); // ION DREAM, difficulty 5 -> 3 bosses
  for (let i = 0; i < 4; i++) el('title-egg').fire('click');
  assert.equal(inspect().mode, 'menu', 'four taps do nothing');
  el('title-egg').fire('click');
  assert.equal(inspect().mode, 'invasion', 'the fifth tap triggers the invasion');
  step(11.4);
  assert.equal(inspect().mode, 'final');
  assert.equal(finaleState().waves, 3, 'boss count follows the selected circuit');
  assert.equal(finaleState().lives, 3, 'one extra life per difficulty step');
});

test('extra lives let you continue the boss fight where you blew up', () => {
  const { element: el, step, inspect, finaleState, finaleKillShip, finaleAim, key } = harness();
  el('health-accept').fire('click');
  el('next-track').fire('click'); // SOLAR RIOT -> 2 bosses, 2 extra lives
  for (let i = 0; i < 5; i++) el('title-egg').fire('click');
  step(11.4);
  finaleAim(5); key('KeyX'); step(.05); key('KeyX', 'keyup');
  const wall = finaleState().wall;
  finaleKillShip(); step(.05);
  assert.equal(finaleState().phase, 'respawn', 'the ship explodes but a life is left');
  assert.equal(finaleState().lives, 1);
  step(2.8);
  assert.equal(finaleState().phase, 'fight', 'back in the fight');
  assert.equal(finaleState().shield, 100);
  assert.equal(finaleState().wall, wall, 'same wall as before');
  finaleKillShip(); step(.05); step(2.8);
  finaleKillShip(); step(.05);
  assert.equal(finaleState().phase, 'lost', 'out of lives');
  step(2.8);
  assert.equal(el('result-title').textContent, 'ABDUCTED.');
  assert.equal(inspect().mode, 'final');
});

test('the start button stays disabled until the soundtrack and voices are downloaded', () => {
  const { element: el, step, inspect, musicLoading, musicLoaded } = harness();
  el('start').firstElementChild = { textContent: '' };
  musicLoading(.4); step(.1);
  assert.equal(el('start').disabled, true, 'disabled while downloading');
  assert.equal(el('start').firstElementChild.textContent, 'LOADING 49%');
  el('start').fire('click'); step(1);
  assert.equal(inspect().mode, 'menu', 'no race while the files are missing');
  musicLoaded(); step(.1);
  assert.equal(el('start').disabled, false, 'enabled once everything is there');
  assert.equal(el('start').firstElementChild.textContent, 'ENTER THE RACE');
  el('start').fire('click');
  assert.equal(el('soundtrack').paused, false, 'the music starts inside the tap');
  step(3.1);
  assert.equal(inspect().mode, 'racing');
});

test('a stalled download unlocks the start button; the countdown then waits for the music', () => {
  const { element: el, step, inspect, musicLoading, musicLoaded } = harness();
  musicLoading(.4); step(.1);
  for (let i = 0; i < 27; i++) step(1);
  assert.equal(el('start').disabled, false, 'no progress for 25 s: the game is not locked');
  el('start').fire('click'); step(4);
  assert.equal(inspect().mode, 'countdown', 'the race does not start without the music');
  assert.equal(el('countdown').textContent, 'LOADING MUSIC 40%');
  musicLoaded(); step(3.1);
  assert.equal(inspect().mode, 'racing', 'once loaded the countdown runs and the race starts');
  assert.equal(el('soundtrack').paused, false, 'music is playing');
});

test('the start screen shows a playful boot status while files download', () => {
  const { element: el, step, musicLoading, musicLoaded } = harness();
  musicLoading(.4); step(.1);
  assert.equal(el('boot-pct').textContent, '49%', 'soundtrack and voices make up the progress');
  const first = el('boot-text').textContent; assert.ok(first.endsWith('…'), 'a funny loading line is shown');
  step(2);
  assert.notEqual(el('boot-text').textContent, first, 'the lines keep changing');
  musicLoaded(); step(.1);
  assert.match(el('boot-text').textContent, /SYSTEM READY/);
  assert.equal(el('boot').classList.contains('done'), true);
  step(4); assert.equal(el('boot').classList.contains('gone'), true, 'the panel fades away when ready');
});

test('extra lives also work in the race: you continue where you blew up', () => {
  const { element: el, step, key, inspect, disableAirRaid, setReserves } = harness();
  el('start').fire('click'); key('ArrowUp'); step(4);
  disableAirRaid();
  assert.equal(inspect().lives, 1, 'the first circuit gives one extra life');
  assert.equal(el('race-lives').textContent, '♥♥');
  const before = inspect().distance;
  setReserves(1, 10, 100); key('ArrowRight'); step(1.2); key('ArrowRight', 'keyup');
  assert.equal(inspect().mode, 'respawning', 'the ship explodes but the race goes on');
  assert.equal(inspect().lives, 0);
  assert.match(el('race-message').textContent, /SHIP DESTROYED/);
  step(2.5);
  assert.equal(inspect().mode, 'racing', 'back in the race');
  assert.equal(el('shield-text').textContent, '100%');
  assert.ok(inspect().distance >= before, 'same place on the track, not back at the start');
  assert.equal(el('race-lives').textContent, '♥');
  step(2.6); setReserves(1, 10, 100); key('ArrowRight'); step(1.2);
  assert.equal(inspect().mode, 'wrecked', 'without lives left the race ends as before');
});

test('vibration: hits and explosions buzz the phone, and it can be switched off', () => {
  const { element: el, step, key, vibrations, setReserves } = harness();
  el('start').fire('click'); key('ArrowUp'); step(4);
  vibrations.length = 0;
  setReserves(100, 10, 100); key('ArrowRight'); step(1.2); key('ArrowRight', 'keyup'); step(.2);
  assert.ok(vibrations.length > 0, 'hitting the barrier vibrates');
  el('garage').fire('click'); el('haptics-off').fire('click');
  el('start').fire('click'); key('ArrowUp'); step(4);
  vibrations.length = 0;
  key('ArrowRight'); step(1.2); key('ArrowRight', 'keyup');
  assert.equal(vibrations.length, 0, 'no vibration when switched off');
});

test('power-ups: pick-ups on the track grant magnet, bubble, time warp and multi-laser', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, setReserves } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid();
  const pickups = inspect().powerups.filter(p => !['missile', 'mine', 'emp'].includes(p.type));
  assert.equal(pickups.length, 6, 'six power-ups per circuit');
  assert.deepEqual([...new Set(pickups.map(p => p.type))].sort(), ['bubble', 'magnet', 'multi', 'warp']);
  const grab = type => { const p = pickups.find(q => q.type === type); setRacePosition(p.index * 200 - 1050, p.lane); step(.1); };
  grab('bubble');
  assert.ok(inspect().power.includes('bubble')); assert.equal(inspect().bubbleHits, 3);
  setReserves(100, 10, 100); key('ArrowRight'); step(1.2); key('ArrowRight', 'keyup');
  assert.equal(el('shield-text').textContent, '100%', 'the bubble absorbs the barrier hit');
  assert.ok(inspect().bubbleHits < 3);
  grab('multi'); assert.ok(inspect().power.includes('multi'));
  grab('magnet'); assert.ok(inspect().power.includes('magnet'));
  grab('warp'); assert.ok(inspect().power.includes('warp'));
  assert.match(el('powerups').innerHTML, /TIME WARP/);
});

test('credits: earned in races and boss fights, spent on ship upgrades that change the ship', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, storage, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.equal(el('result-position').textContent, '01');
  const profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.credits, 300 + 100 + 150, 'P1 pays placement + podium + win bonus');
  assert.match(el('result-credits').textContent, /\+550 CR EARNED/);
  el('garage').fire('click');
  assert.equal(sandbox.morbidShop.buy('laser'), true, 'laser bank upgrade bought');
  assert.equal(sandbox.morbidShop.buy('armor'), true, 'armor upgrade bought');
  assert.equal(sandbox.morbidShop.buy('armor'), false, 'not enough credits left for armor level 2');
  el('start').fire('click'); step(.1);
  assert.equal(el('laser-count').textContent, '12', 'laser bank holds two more cells');
});

test('campaign: later circuits unlock with a podium on the previous one', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals } = harness({ fresh: true });
  el('next-track').fire('click');
  assert.match(el('track-lock').textContent, /LOCKED/);
  el('start').fire('click');
  assert.equal(inspect().mode, 'menu', 'a locked circuit cannot be started');
  el('prev-track').fire('click');
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.match(el('result-record').textContent, /UNLOCKED: SOLAR RIOT/);
  el('garage').fire('click'); el('next-track').fire('click');
  assert.match(el('track-lock').textContent, /UNLOCKED: 2\/13/);
  el('start').fire('click');
  assert.equal(inspect().mode, 'countdown', 'the unlocked circuit starts');
});

test('achievements unlock and are listed in the trophy cabinet', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, storage } = harness({ fresh: true });
  el('health-accept').fire('click');
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  const got = Object.keys(JSON.parse(storage.get('morbid-profile-v1')).achievements);
  for (const id of ['first-race', 'podium', 'win', 'flawless']) assert.ok(got.includes(id), id);
  assert.match(el('achievement').innerHTML, /ACHIEVEMENT UNLOCKED/);
  el('garage').fire('click'); el('open-trophies').fire('click');
  assert.match(el('trophy-count').textContent, /^4 \/ 53$/);
  assert.match(el('open-trophies').textContent, /4\/53/);
});

test('the boss roster has eight different bosses before any MK II repeat', () => {
  const { element: el, step, finaleState, sandbox } = harness();
  el('health-accept').fire('click');
  for (let i = 0; i < 7; i++) el('next-track').fire('click');
  for (let i = 0; i < 5; i++) el('title-egg').fire('click');
  step(11.4);
  assert.equal(finaleState().waves, 6);
  const kinds = [];
  for (let n = 0; n < 8; n++) { sandbox.__wave(n); kinds.push(finaleState().kind); step(3); }
  assert.equal(kinds.join(), 'overlord,cyclops,swarm,maggot,architect,robot,spider,shark');
  sandbox.__wave(8); assert.match(sandbox.__finaleName(), /MK II/);
});

test('difficulty: easy gives an extra life and softer hits, hard the opposite', () => {
  const run = level => {
    const h = harness(); h.sandbox.morbidSettings.set('difficulty', level);
    h.element('start').fire('click'); h.key('ArrowUp'); h.step(4); h.disableAirRaid();
    const lives = h.inspect().lives; h.setReserves(100, 10, 100); h.key('ArrowRight'); h.step(1.2);
    return { lives, shield: Number.parseInt(h.element('shield-text').textContent) };
  };
  const easy = run('easy'), normal = run('normal'), hard = run('hard');
  assert.deepEqual([easy.lives, normal.lives, hard.lives], [2, 1, 0]);
  assert.ok(easy.shield > normal.shield && normal.shield > hard.shield, `${easy.shield} > ${normal.shield} > ${hard.shield}`);
});

test('time trial: alone on the track, best time saved, no invasion afterwards', () => {
  const { element: el, step, key, inspect, setRacePosition, sandbox, storage } = harness();
  sandbox.morbidSettings.set('gameMode', 'trial');
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  assert.equal(inspect().ufos, 0, 'no UFOs in a time trial');
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.equal(inspect().mode, 'finished');
  assert.match(el('result-title').textContent, /NEW BEST TIME/);
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).stats.trial[0] > 0);
  el('again').fire('click');
  assert.equal(inspect().mode, 'countdown', 'RACE AGAIN starts another trial, not the invasion');
});

test('endless boss rush keeps sending bosses and records the waves cleared', () => {
  const { element: el, step, key, inspect, finaleState, finaleOpen, finaleAim, finaleKillShip, sandbox, storage } = harness();
  el('health-accept').fire('click');
  sandbox.morbidSettings.set('gameMode', 'endless');
  el('start').fire('click'); step(11.4);
  assert.equal(inspect().mode, 'final');
  for (let w = 0; w < 9; w++) { finaleOpen(5); finaleAim(5); key('KeyX'); step(.05); key('KeyX', 'keyup'); step(3.6); }
  assert.equal(finaleState().wave, 9, 'past the eight regular bosses');
  assert.match(finaleState().kind, /overlord|cyclops/);
  for (let i = 0; i < 4 && finaleState().phase !== 'lost'; i++) { finaleKillShip(); step(.05); step(2.8); }
  step(3);
  assert.match(el('result-title').textContent, /9 WAVES/);
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).stats.endlessBest, 9);
});

test('paint shop: buy and equip a paint job, trophy paints stay locked', () => {
  const { storage, sandbox } = (() => { const h = harness(); return h; })();
  const shop = sandbox.morbidShop;
  shop.profile.credits = 700;
  assert.equal(shop.paint('gold'), false, 'trophy paint needs its trophy');
  assert.equal(shop.paint('chrome'), true, 'chrome bought');
  assert.equal(shop.profile.credits, 300);
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).paint, 'chrome');
  assert.equal(shop.paint('flames'), false, 'not enough credits for hot rods');
  assert.equal(shop.paint('factory'), true, 'factory paint is always available');
});

test('daily challenge: the goal of the day pays a bonus and starts a streak', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, sandbox, storage } = harness({ fresh: true }); // fresh pilot: only circuit 1 is open, so it is today's circuit
  // Force today's challenge to be 'win' on the first circuit.
  sandbox.__forceDaily();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.match(el('result-record').textContent, /DAILY CHALLENGE COMPLETE/);
  const daily = JSON.parse(storage.get('morbid-profile-v1')).daily;
  assert.equal(daily.streak, 1);
  assert.match(el('daily-text').textContent, /DONE/);
});

test('three named nemeses race with tougher hulls and pay a bounty', () => {
  const { element: el, step, key, inspect } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  const nem = inspect().nemeses;
  assert.equal(nem.length, 3);
  assert.ok(nem.every(n => n.hull === 10), 'nemeses take ten hits');
  assert.equal(new Set(nem.map(n => n.name)).size, 3);
});

test('weather events: a random event starts, does its thing and clears again', () => {
  const { element: el, step, key, inspect, weatherNow, setReserves, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(4);
  sandbox.__noCats(); // enough cats would pull the bot into the black hole maze, where the weather stops
  const seen = new Set();
  // Full shields every round: over 70 s the bot would otherwise be shot down and the race end mid-event.
  for (let i = 0; i < 6; i++) { setReserves(100, 10, 100); weatherNow(); step(.6); seen.add(inspect().weather); if (inspect().weather === 'meteors') { let most = 0; for (let k = 0; k < 20; k++) { step(.1); most = Math.max(most, inspect().meteors); } assert.ok(most > 0, 'meteors fall'); } step(9.5); }
  assert.ok(seen.size >= 2, `several event types: ${[...seen]}`);
  assert.equal(inspect().weather, null, 'events end');
});

test('first-run tutorial: prompts advance as the player steers, boosts and fires', () => {
  const { element: el, step, key, inspect, storage, setRacePosition, disableAirRaid } = harness({ fresh: true });
  el('health-accept').fire('click');
  el('start').fire('click'); step(3.05);
  assert.equal(inspect().tutorialStep, 0);
  assert.match(el('tutorial-text').textContent, /STEER/);
  key('ArrowLeft'); step(1); key('ArrowLeft', 'keyup');
  assert.equal(inspect().tutorialStep, 1, 'steering done');
  key('ArrowUp'); step(1.5); key('Space'); step(.8); key('Space', 'keyup');
  assert.equal(inspect().tutorialStep, 2, 'boost done');
  key('KeyX'); step(.1); key('KeyX', 'keyup');
  assert.equal(inspect().tutorialStep, 3, 'laser done');
  // Back to the middle and no air raid: the rest only needs the race to go on (stuck on the barrier, the bot got shot down).
  setRacePosition(inspect().distance, 0); disableAirRaid();
  step(22);
  assert.equal(inspect().tutorialStep, -1, 'tutorial finished');
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).tutorialDone, true);
});

test('gamepad: A starts the race, the stick steers, X fires', () => {
  const { element: el, step, inspect, sandbox } = harness();
  const pad = { axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  sandbox.navigator.getGamepads = () => [pad];
  const press = (i, on = true) => { pad.buttons[i] = { pressed: on, value: on ? 1 : 0 }; };
  step(.1); press(0); step(.05); press(0, false);
  assert.equal(el('welcome').classList.contains('hidden'), false, 'A also presses START on the loading screen');
  step(5); el('health-accept').fire('click');
  press(0); step(.05); press(0, false);
  assert.equal(inspect().mode, 'countdown', 'A starts the race');
  step(3.1); press(7); step(1);
  const x0 = inspect().playerX; pad.axes[0] = 1; step(.6); pad.axes[0] = 0;
  assert.ok(inspect().playerX > x0 + .2, 'stick steers right');
  const ammo = inspect().laserAmmo; press(2); step(.1); press(2, false); step(.05);
  assert.ok(inspect().laserAmmo < ammo, 'X fires the laser');
});

test('stats are counted and a profile code moves progress to another device', () => {
  const a = harness();
  a.element('start').fire('click'); a.key('ArrowUp'); a.step(3.05); a.disableAirRaid(); a.eliminateRivals();
  for (let lap = 0; lap < 6 && a.inspect().mode === 'racing'; lap++) { a.setRacePosition((lap + 1) * a.inspect().lapLength - 60, 0); a.step(.5); }
  const stats = JSON.parse(a.storage.get('morbid-profile-v1')).stats;
  assert.equal(stats.races, 1); assert.equal(stats.wins, 1); assert.ok(stats.km > 40);
  const code = a.sandbox.morbidProfile.exportCode();
  assert.match(code, /^MR1-/);
  const b = harness({ fresh: true });
  assert.equal(b.sandbox.morbidProfile.importCode('nonsense'), false, 'bad codes are rejected');
  assert.equal(b.sandbox.morbidProfile.importCode(code), true);
  assert.equal(JSON.parse(b.storage.get('morbid-profile-v1')).stats.wins, 1, 'progress arrives on the other device');
});

test('accessibility: calm mode removes shake and flashes, subtitles show voice lines', () => {
  const { element: el, step, key, sandbox } = harness();
  sandbox.morbidSettings.set('calm', 'on'); sandbox.morbidSettings.set('subtitles', 'on');
  assert.equal(el('body').classList.contains('calm'), true);
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  sandbox.__say('Alien killer');
  assert.match(el('subtitle').textContent, /ALIEN KILLER/);
  assert.equal(el('subtitle').classList.contains('visible'), true);
});

test('performance mode switches on automatically when the frame rate stays low', () => {
  const { element: el, step, key, storage, sandbox } = harness({ perf: 'auto' });
  el('health-accept').fire('click');
  el('start').fire('click'); key('ArrowUp'); step(3.2);
  assert.equal(sandbox.document.body.classList.contains('lowfx'), false);
  // 50 ms frames = 20 fps, sustained for several seconds.
  step(5);
  const saved = JSON.parse(storage.get('morbid-settings-v2'));
  assert.equal(saved.perfAuto, true);
  assert.equal(sandbox.document.body.classList.contains('lowfx'), true);
  el('settings-screen'); sandbox.morbidSettings.set('perf', 'full');
  assert.equal(sandbox.document.body.classList.contains('lowfx'), false);
  assert.equal(JSON.parse(storage.get('morbid-settings-v2')).perfAuto, false);
});

test('german translation covers fixed phrases, numbers and composite messages', () => {
  const { sandbox } = harness();
  sandbox.morbidSettings.set('lang', 'de');
  const tr = sandbox.morbidI18n.tr;
  assert.equal(tr('SETTINGS'), 'EINSTELLUNGEN');
  assert.equal(tr('  I UNDERSTAND '), '  VERSTANDEN ');
  assert.equal(tr('DESTROY 13 RIVALS ON NEON HORIZON'), 'ZERSTÖRE 13 RIVALEN AUF NEON HORIZON');
  assert.equal(tr('HULL CONTACT  /  SHIELD -12'), 'RUMPFKONTAKT  /  SCHILD -12');
  assert.equal(tr('ZAPPED!  SHIELD -2'), 'GEGRILLT!  SCHILD -2');
  assert.equal(tr('NEON HORIZON'), 'NEON HORIZON');
  assert.equal(tr('565'), '565');
  sandbox.morbidSettings.set('lang', 'en');
  assert.equal(tr('SETTINGS'), 'SETTINGS');
});

test('slipstream: tucking in behind a rival charges boost', () => {
  const { element: el, step, key, inspect, disableAirRaid, setReserves, placeRival } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  setReserves(100, 10, 10);
  for (let i = 0; i < 20; i++) { placeRival(1400, inspect().playerX / 1.2 || 0); step(.05); }
  assert.ok(inspect().slip > .5, 'slipstream active');
  assert.ok(Number.parseInt(el('energy-text').textContent) > 25, 'boost charged faster than normal');
  assert.match(el('boost-label').textContent, /SLIPSTREAM/);
});

test('attack items: missiles home in, mines catch rivals behind, EMP stalls the field', () => {
  const { element: el, step, key, inspect, disableAirRaid, setRacePosition, placeRival } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  const boxes = inspect().powerups.filter(p => ['missile', 'mine', 'emp'].includes(p.type));
  assert.equal(boxes.map(b => b.type).sort().join(), 'emp,mine,missile');
  let placed = null;
  const grab = type => { const p = boxes.find(q => q.type === type); setRacePosition(p.index * 200 - 1050 - 50, p.lane * 1.2); placed = placeRival(6000, 0); step(.05); };
  grab('missile'); assert.equal(inspect().missiles, 1);
  const hullBefore = placed.hull;
  step(3.2); assert.equal(inspect().missiles, 0);
  assert.equal(placed.hull, hullBefore - 3, 'the missile took three shield points'); assert.equal(placed.alive, true, 'one missile no longer destroys a rival');
  grab('emp'); assert.ok(inspect().empd > 0, 'rivals ahead are stalled');
  grab('mine'); assert.equal(inspect().mines, 3);
});

test('championship: four races with F1 points and a ceremony at the end', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, sandbox, storage } = harness();
  sandbox.morbidSettings.set('gameMode', 'cup');
  assert.match(el('mode-info').textContent, /4 RACES · F1 POINTS/);
  const circuits = [];
  for (let race = 0; race < 4; race++) {
    el(race ? 'again' : 'start').fire('click'); key('ArrowUp'); step(3.05);
    circuits.push(inspect().trackIndex);
    disableAirRaid(); eliminateRivals();
    for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
    assert.equal(inspect().mode, 'finished');
    assert.equal(inspect().cup.round, race + 1);
    assert.equal(inspect().cup.player, 25 * (race + 1), 'a win scores 25 points');
    assert.match(el('result-eyebrow').textContent, new RegExp(`RACE ${race + 1}/4`));
    assert.match(el('cup-standings').innerHTML, /1\. YOU/);
  }
  assert.equal(new Set(circuits).size, 4, 'four different circuits');
  assert.ok(inspect().cup.done);
  assert.equal(el('result-title').textContent, 'CHAMPION!');
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.cup, 'trophy unlocked');
});

test('shortcuts: hitting the tunnel portal warps ahead, clipping its wall hurts', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  const cuts = inspect().shortcuts;
  assert.equal(cuts.length, 2, 'two shortcuts per circuit');
  setRacePosition(cuts[0].index * 200 - 1050 - 60, cuts[0].lane); const before = inspect().distance; step(.05);
  assert.ok(inspect().distance - before > 7000, 'warped ahead');
  const shield = inspect().shield;
  setRacePosition(cuts[1].index * 200 - 1050 - 60, cuts[1].lane - Math.sign(cuts[1].lane) * .2); step(.05);
  assert.ok(inspect().shield < shield, 'hit the tunnel wall');
});

test('grand finale: open after winning all 13 circuits; all four nemeses, a boss per lap, then New Game+ and gold ranks', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, eliminateRivals, storage } = harness({ profile: { unlocked: 13, tutorialDone: true, trackWins: 8190 } });
  assert.equal(el('open-grand').textContent, '👑 GRAND FINALE  ·  12/13 WINS'); assert.equal(el('open-grand').disabled, true);
  sandbox.morbidMutators.toggle('ngplus'); assert.doesNotMatch(el('mutator-info').textContent, /NEW GAME/, 'New Game+ is locked');
  const win = () => {
    disableAirRaid(); eliminateRivals(); sandbox.__openRoad(); sandbox.__noCats(); sandbox.__tbClear();
    const { LAP_COUNT, LENGTH } = sandbox.__finalLap();
    setRacePosition(LAP_COUNT * LENGTH - 2600, 0); sandbox.__setSpeed(10000);
    for (let i = 0; i < 120 && inspect().mode === 'racing'; i++) { sandbox.__px(0); step(.05); }
    step(2.5); assert.equal(inspect().mode, 'finished'); assert.equal(el('result-position').textContent, '01');
  };
  // Winning the last missing circuit (NEON HORIZON) opens the grand finale.
  el('start').fire('click'); key('ArrowUp'); step(3.05); win();
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).trackWins, 8191);
  assert.equal(el('open-grand').textContent, '👑 GRAND FINALE'); assert.equal(el('open-grand').disabled, false);
  el('garage').fire('click'); el('open-grand').fire('click');
  assert.equal(el('track-name').textContent, 'STARLINE ORBIT'); assert.equal(el('hud-track').textContent, '👑 GRAND FINALE · STARLINE ORBIT');
  assert.equal(inspect().nemeses.length, 4, 'all four nemeses on the grid');
  key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); sandbox.__openRoad();
  const L = inspect().lapLength, bosses = [];
  for (let lap = 1; lap <= 4; lap++) {
    sandbox.__tbClear(); setRacePosition(lap * L - 60, 0); step(.5); sandbox.__setSpeed(10000);
    let tb = null; for (let i = 0; i < 100 && !tb; i++) { sandbox.__px(0); disableAirRaid(); step(.1); tb = sandbox.__tb(); }
    bosses.push(tb && tb.kind);
  }
  assert.deepEqual(bosses, ['worm', 'kraken', 'golem', 'comet'], 'a different beast on laps 2 to 5');
  const credits = JSON.parse(storage.get('morbid-profile-v1')).credits;
  win();
  assert.equal(el('ending-screen').classList.contains('hidden'), false, 'the ending');
  assert.equal(el('ending-ngplus').classList.contains('hidden'), false); assert.equal(el('result-title').textContent, 'ZERO POINT REACHED.');
  let profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.grandWon, true); assert.equal(profile.ngPlus, true); assert.ok(profile.achievements.grand, 'ZERO POINT');
  assert.ok(profile.credits >= credits + 1000);
  el('ending-close').fire('click'); assert.equal(el('ending-screen').classList.contains('hidden'), true);
  assert.equal(el('open-grand').textContent, '👑 GRAND FINALE  ·  🏆');
  // New Game+: mirrored circuits, +50 % credits, and a gold rank for each circuit won with it.
  el('garage').fire('click'); el('prev-track').fire('click');
  assert.equal(el('track-name').textContent, 'MAGMA FOUNDRY');
  const base = inspect().curves;
  sandbox.morbidMutators.toggle('ngplus');
  assert.equal(el('mutator-info').textContent, '👑 NEW GAME+  ·  +50% CREDITS');
  inspect().curves.forEach((c, i) => assert.ok(Math.abs(c + base[i]) < 1e-9, 'mirrored'));
  el('start').fire('click'); key('ArrowUp'); step(3.05); win();
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.gold, 1 << 11); assert.match(el('.pill').textContent, /🥇/);
  profile = null;
});

test('mutators: mirror and reverse change the track, low gravity floats, credits pay more', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid } = harness();
  const base = inspect().curves;
  sandbox.morbidMutators.toggle('mirror');
  inspect().curves.forEach((c, i) => assert.ok(Math.abs(c + base[i]) < 1e-9, 'mirrored curve'));
  sandbox.morbidMutators.toggle('mirror'); sandbox.morbidMutators.toggle('reverse');
  assert.notEqual(inspect().curves.join(), base.join(), 'reverse runs the circuit the other way');
  sandbox.morbidMutators.toggle('reverse');
  assert.equal(inspect().curves.join(), base.join());
  sandbox.morbidMutators.toggle('lowgrav'); sandbox.morbidMutators.toggle('night');
  assert.match(el('mutator-info').textContent, /\+30% CREDITS/);
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  const ramp = inspect().trampolines[0];
  setRacePosition(ramp.index * 200 - 1050, ramp.lane); step(.05);
  step(1.6);
  assert.ok(inspect().jumpHeight > 0, 'still airborne thanks to low gravity');
});

test('special machines: BLINK teleports, TWIN hits two rivals, both need a trophy', () => {
  const locked = harness();
  assert.equal(locked.sandbox.morbidShips.select(3), false, 'BLINK is locked');
  assert.match(locked.element('ship-info').textContent, /UNLOCK WITH THE TROPHY MOTHERSHIP DOWN/);
  const { element: el, step, key, inspect, sandbox, disableAirRaid, placeRival } = harness({ profile: { unlocked: 8, tutorialDone: true, achievements: { mothership: 1, ufo25: 1 } } });
  assert.equal(sandbox.morbidShips.select(3), true);
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  const d = inspect().distance; key('KeyC'); step(.05);
  assert.ok(inspect().distance - d > 1700, 'teleported forward');
  const d2 = inspect().distance; key('KeyC'); step(.05);
  assert.ok(inspect().distance - d2 < 1000, 'blink needs to recharge');
  el('quit').fire('click');
  assert.equal(sandbox.morbidShips.select(4), true);
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  const a = placeRival(4000, 0), b = sandbox.__placeSecond(6000, .2);
  key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.equal(a.hull, 5, 'main target hit'); assert.equal(b.hull, 5, 'twin beam hit a second rival');
});

test('story: one comic chapter per unlocked circuit, a new one after unlocking a circuit', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, eliminateRivals, storage } = harness({ profile: { unlocked: 2, tutorialDone: true } });
  el('open-story').fire('click');
  assert.match(el('story-chapter').textContent, /CHAPTER 2 \/ 13/);
  assert.equal(el('story-title').textContent, 'FIRST CONTACT');
  assert.match(el('story-panels').innerHTML, /comic-panel/);
  assert.equal(el('story-next').disabled, true, 'chapter 3 is still locked');
  el('story-prev').fire('click'); assert.equal(el('story-title').textContent, 'THE SIGNAL');
  el('next-track').fire('click');
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.equal(el('story-new').classList.contains('hidden'), false, 'new chapter offered after unlocking');
  el('story-new').fire('click'); assert.equal(el('story-title').textContent, 'THE MOTHERSHIP');
  assert.deepEqual(JSON.parse(storage.get('morbid-profile-v1')).storySeen.sort(), [0, 1, 2]);
  void sandbox;
});

test('seasonal events: dates pick the season, season paints are kept, snow makes the track slippery', () => {
  const { element: el, step, key, inspect, sandbox, storage, weatherNow, disableAirRaid } = harness();
  assert.equal(sandbox.morbidSeason.get('2026-10-31T12:00:00'), 'halloween');
  assert.equal(sandbox.morbidSeason.get('2026-12-24T12:00:00'), 'xmas');
  assert.equal(sandbox.morbidSeason.get('2027-01-05T12:00:00'), 'xmas');
  assert.equal(sandbox.morbidSeason.get('2026-07-01T12:00:00'), null);
  sandbox.morbidSeason.set('xmas');
  assert.match(el('season-badge').innerHTML, /WINTER EVENT/);
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).paints.includes('frost'), 'season paint granted');
  assert.equal(sandbox.morbidShop.paint('frost'), true);
  sandbox.morbidSeason.set('none');
  assert.equal(sandbox.morbidShop.paint('frost'), true, 'the paint stays after the event');
  sandbox.morbidSeason.set('xmas');
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  const seen = new Set();
  for (let i = 0; i < 30 && !seen.has('snow'); i++) { weatherNow(); step(.05); seen.add(inspect().weather); step(9.5); }
  assert.ok(seen.has('snow'), 'snowfall shows up in winter');
});

test('photo mode: freezes the race, moves the camera, cycles filters and makes a picture', () => {
  const { element: el, step, key, inspect, sandbox } = harness();
  el('start').fire('click'); key('ArrowUp'); step(4);
  key('Escape'); step(.1); assert.equal(inspect().mode, 'paused');
  el('photo-mode').fire('click');
  assert.ok(el('body').classList.contains('photo'));
  const t = inspect().time; step(1); assert.equal(inspect().time, t, 'the scene is frozen');
  sandbox.morbidPhoto.adjust('x', .5); sandbox.morbidPhoto.adjust('h', .3); sandbox.morbidPhoto.adjust('zoom', .4); sandbox.morbidPhoto.adjust('filter', 1); sandbox.morbidPhoto.adjust('ship');
  const st = sandbox.morbidPhoto.state();
  assert.equal(st.x, .5); assert.equal(st.zoom, 1.4); assert.equal(st.hideShip, true);
  assert.equal(el('photo-filter').textContent, 'FILTER: NOIR');
  step(.2);
  el('photo-exit').fire('click');
  assert.equal(el('body').classList.contains('photo'), false);
  assert.equal(el('pause-screen').classList.contains('hidden'), false);
});

test('highlight clip: the final seconds are recorded and offered after a win', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, eliminateRivals } = harness();
  const recorders = [];
  sandbox.MediaRecorder = class { constructor(stream, opts) { this.state = 'inactive'; this.mimeType = (opts && opts.mimeType) || 'video/webm'; recorders.push(this); }
    start() { this.state = 'recording'; } stop() { this.state = 'inactive'; this.ondataavailable({ data: { size: 10 } }); this.onstop(); } };
  sandbox.MediaRecorder.isTypeSupported = t => t === 'video/webm';
  sandbox.Blob = class { constructor(parts, o) { this.parts = parts; this.type = o.type; } };
  el('game').captureStream = () => ({ getVideoTracks: () => [] });
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 5; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.3); }
  assert.equal(recorders.length, 0, 'nothing recorded before the final lap');
  setRacePosition(6 * inspect().lapLength - 60000, 0); step(.1);
  assert.equal(recorders.length, 1); assert.equal(recorders[0].state, 'recording');
  setRacePosition(6 * inspect().lapLength - 60, 0); step(.3);
  assert.equal(inspect().mode, 'finished');
  step(2);
  assert.equal(recorders[0].state, 'inactive', 'stops shortly after the finish');
  assert.equal(el('share-clip').classList.contains('hidden'), false, 'clip offered after the win');
});

test('drift: steering hard into a tight curve charges boost and pays a bonus', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, setReserves } = harness();
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); step(2.5);
  const curves = inspect().segCurves, max = Math.max(...curves.map(Math.abs));
  let start = curves.findIndex((c, i) => i > 100 && curves.slice(i, i + 40).every(x => Math.abs(x) > max * .6 && Math.sign(x) === Math.sign(c)));
  assert.ok(start > 0, 'a long tight curve exists');
  const dir = Math.sign(curves[start]) > 0 ? 'ArrowRight' : 'ArrowLeft';
  setRacePosition(start * 200 - 1050, 0); setReserves(100, 10, 20);
  key(dir); step(.6);
  assert.ok(inspect().drift > .5, 'drifting'); assert.match(el('boost-label').textContent, /DRIFT/);
  key(dir, 'keyup'); step(.6);
  assert.ok(Number.parseInt(el('energy-text').textContent) > 25, 'boost charged by the drift');
});

test('rival AI: dodges hazards, blocks the player, fires missiles and raises a bubble', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, placeRival, sandbox } = harness();
  for (let i = 0; i < 6; i++) el('next-track').fire('click'); // a circuit with mines and laser gates
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); sandbox.__noTeleports(); step(1);
  // Dodge: a rival heading straight for a mine/gate swerves away.
  const hz = inspect().hazardsAt.find(h => h.type !== 'drone');
  setRacePosition(hz.index * 200 - 1050 - 4000, -.9);
  const r = placeRival(3000, hz.lane); r.seed = 1; r.baseLane = hz.lane; r.speed = 0;
  step(.6);
  assert.ok(Math.abs(r.lane - hz.lane) > .2, 'swerved around the hazard');
  // Block: an aggressive rival (seed divisible by 3) cuts across the player's line.
  // Nothing on the road that could shield the player from the missile (star gates, shield bubbles, jumps).
  for (const k of ['stargate', 'powerup', 'trampoline', 'hazard']) sandbox.__clearKey(k);
  setRacePosition(28000, .5); sandbox.__setSpeed(10700); // full speed again after scraping the barrier above
  const b = placeRival(1200, -.5); b.seed = 3; b.baseLane = -.5; b.speed = inspect().speed;
  for (let i = 0; i < 8; i++) { b.distance = inspect().distance + 1200; step(.1); } // it stays just ahead while it moves over
  assert.ok(b.lane > -.2, 'moved over to block');
  b.distance += 30000; // out of the way of the missile test
  // Missile from behind; staying on the line means getting hit.
  const m = placeRival(-2500, 0); m.seed = 1; m.powerCooldown = 0; m.speed = 0;
  const shield = inspect().shield; step(.05);
  assert.equal(inspect().rivalMissiles, 1); assert.match(el('boost-label').textContent, /MISSILE/);
  const line = inspect().playerX; for (let i = 0; i < 40; i++) { sandbox.__px(line); step(.05); } // holding the line (no drift in the curve)
  assert.equal(inspect().rivalMissiles, 0); assert.ok(inspect().shield < shield, 'missile hit');
  // Bubble: a rival ahead absorbs one laser hit.
  const s = placeRival(5000, inspect().playerX); s.seed = 1; s.powerCooldown = 1e6; s.bubbleUntil = inspect().time + 8; s.speed = inspect().speed;
  key('KeyX'); step(.05); key('KeyX', 'keyup');
  assert.equal(s.hull, 6, 'bubble absorbed the shot'); assert.ok(!(s.bubbleUntil > inspect().time));
  void sandbox;
});

test('survival: no finish line, a new level every 30 s, the run ends with the ship and sets a record', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, storage } = harness();
  sandbox.morbidSettings.set('gameMode', 'survival');
  assert.match(el('mode-info').textContent, /ENDLESS TRACK/);
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  assert.equal(el('lap-total').textContent, '∞');
  for (let lap = 0; lap < 7; lap++) { disableAirRaid(); setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  assert.equal(inspect().mode, 'racing', 'no finish after six laps');
  disableAirRaid(); step(27); disableAirRaid(); step(2);
  assert.ok(inspect().survival >= 2, 'level up after 30 s');
  sandbox.__wreck(); step(2.5);
  assert.equal(inspect().mode, 'finished');
  assert.match(el('result-eyebrow').textContent, /SURVIVAL/);
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).stats.survivalBest > 40, 'record saved in km');
});

test('knock-out: after every lap the back of the field is out; outside the cut the player is out', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, storage } = harness();
  sandbox.morbidSettings.set('gameMode', 'knockout');
  assert.match(el('mode-info').textContent, /OUT AFTER EVERY LAP/);
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); sandbox.__noCats();
  const L = inspect().lapLength;
  setRacePosition(L - 60, 0); step(.5);
  assert.equal(sandbox.__alive(), 23, 'cut to the top 24 after lap 1');
  assert.equal(el('race-message').textContent, '24 PILOTS LEFT  ·  NEXT CUT: TOP 18');
  // Behind the whole field in the second half of the lap: a warning, then out at the line.
  sandbox.__fieldAt(2 * L + 6000); setRacePosition(L * 1.6, 0); step(.1);
  assert.match(el('race-message').textContent, /^⛔ KNOCK-OUT ZONE  ·  P24  ·  TOP 18 GO THROUGH$/);
  setRacePosition(2 * L - 60, 0); step(.5);
  assert.equal(inspect().mode, 'finished');
  assert.equal(el('result-title').textContent, 'KNOCKED OUT.'); assert.equal(el('result-eyebrow').textContent, 'KNOCK-OUT / NEON HORIZON');
  assert.equal(el('result-position').textContent, '24'); assert.equal(el('result-record').textContent, 'OUT AFTER LAP 2  ·  ONLY THE TOP 18 WENT THROUGH');
  // Leading every lap: four are left for the final lap, and the win counts.
  el('again').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  for (let lap = 1; lap <= 5; lap++) { setRacePosition(lap * L - 60, 0); step(.5); }
  assert.equal(sandbox.__alive(), 3, 'the final four'); assert.equal(el('race-message').textContent, 'FINAL 4  ·  WIN IT!');
  setRacePosition(6 * L - 60, 0); step(.5); step(2);
  assert.equal(inspect().mode, 'finished'); assert.equal(el('result-position').textContent, '01');
  const profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.stats.koWins, 1); assert.ok(profile.achievements.knockout, 'LAST ONE STANDING');
});

test('checkpoint rush: a countdown, every gate adds time, no finish line, the run ends at zero', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, storage } = harness();
  sandbox.morbidSettings.set('gameMode', 'checkpoint');
  assert.match(el('mode-info').textContent, /BEAT THE CLOCK/);
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); sandbox.__noCats();
  assert.equal(el('lap-total').textContent, '∞'); assert.match(el('timer').textContent, /^00:(19|20)\./, 'the timer counts down');
  const { left, seg } = sandbox.__cp();
  setRacePosition(100 * seg - 1050 - 80, 0); sandbox.__setSpeed(8000); step(.1);
  assert.equal(sandbox.__cp().count, 1); assert.equal(el('race-message').textContent, 'CHECKPOINT 1');
  assert.ok(Math.abs(sandbox.__cp().left - (left + 6 - .1)) < .05, '+6 s');
  // Gates later in the run add less time; the 30th brings the trophy.
  sandbox.__cpCount(29); setRacePosition(300 * seg - 1050 - 80, 0); sandbox.__setSpeed(8000); step(.1);
  assert.equal(el('race-message').textContent, 'CHECKPOINT 30'); assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.clock, 'BEAT THE CLOCK');
  for (let lap = 1; lap <= 7; lap++) { disableAirRaid(); setRacePosition(lap * inspect().lapLength - 60, 0); step(.3); }
  assert.equal(inspect().mode, 'racing', 'no finish line');
  // Off the throttle the clock runs out.
  key('ArrowUp', 'keyup'); key('ArrowDown');
  for (let i = 0; i < 80 && inspect().mode === 'racing'; i++) { disableAirRaid(); step(.5); }
  assert.equal(inspect().mode, 'finished');
  assert.equal(el('result-eyebrow').textContent, 'CHECKPOINT RUSH / NEON HORIZON'); assert.equal(el('result-title').textContent, 'NEW RECORD!');
  const count = sandbox.__cp().count;
  assert.equal(el('result-position').textContent, String(count).padStart(2, '0'));
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).stats.cpBest['0'], count);
});

test('weekly missions: three per week, progress across races pays credits', () => {
  const { element: el, step, key, inspect, sandbox, storage, setRacePosition, disableAirRaid } = harness();
  assert.match(sandbox.morbidMissions.week(), /^\d{4}-W\d{2}$/);
  const list = sandbox.morbidMissions.list();
  assert.equal(list.length, 3); assert.equal(new Set(list.map(m => m.id)).size, 3);
  assert.match(el('open-missions').textContent, /0\/3/);
  el('open-missions').fire('click'); assert.match(el('missions-list').innerHTML, /mission-bar/);
  // Race one lap: the km mission (if drawn) or simply progress bookkeeping must not break the race.
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid();
  const credits = JSON.parse(storage.get('morbid-profile-v1')).credits || 0;
  for (const m of list) sandbox.__mission(m.id, m.target);
  const p = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(Object.keys(p.weekly.done).length, 3, 'all three missions done');
  assert.equal(p.weekly.bonus, true);
  assert.ok(p.credits > credits + 1000, 'rewards and bonus paid');
  assert.match(el('open-missions').textContent, /3\/3/);
  void inspect; void setRacePosition;
});

test('pilot level: credits earned are XP, levels raise the credit bonus, ranks pay out', () => {
  const { element: el, step, key, inspect, setRacePosition, disableAirRaid, eliminateRivals, storage, sandbox } = harness({ profile: { unlocked: 8, tutorialDone: true, level: 4, xp: 3150 } });
  assert.match(el('pilot-chip').innerHTML, /LV 4/); assert.match(el('pilot-chip').innerHTML, /ROOKIE/);
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  for (let lap = 0; lap < 6 && inspect().mode === 'racing'; lap++) { setRacePosition((lap + 1) * inspect().lapLength - 60, 0); step(.5); }
  const p = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(p.level, 5, 'level 4 needs 3200 XP: the win pays it');
  assert.ok(p.credits >= 550 * 1.03 + 500 - 1, 'win credits with the level bonus, plus the rank bonus: ' + p.credits);
  assert.match(el('pilot-chip').innerHTML, /STREET RACER/);
  assert.match(el('result-xp').textContent, /XP  ·  LEVEL 5 STREET RACER/);
  void sandbox;
});

test('HUD size: small, normal and large are remembered and applied', () => {
  const { element: el, sandbox, storage } = harness();
  assert.equal(el('body').classList.contains('hud-large'), false);
  sandbox.morbidSettings.set('hud', 'large');
  assert.equal(el('body').classList.contains('hud-large'), true);
  assert.equal(JSON.parse(storage.get('morbid-settings-v2')).hud, 'large');
  sandbox.morbidSettings.set('hud', 'small');
  assert.equal(el('body').classList.contains('hud-small'), true); assert.equal(el('body').classList.contains('hud-large'), false);
});

test('new bosses: the swarm sends homing drones, the architect builds laser walls with a gap', () => {
  const { element: el, step, finaleState, finaleAim, sandbox } = harness();
  el('health-accept').fire('click');
  for (let i = 0; i < 7; i++) el('next-track').fire('click');
  for (let i = 0; i < 5; i++) el('title-egg').fire('click');
  step(11.4);
  sandbox.__wave(2); assert.equal(finaleState().kind, 'swarm');
  step(4); assert.ok(finaleState().attacks.includes('drone'), 'drones launched');
  sandbox.__wave(4); assert.equal(finaleState().kind, 'architect');
  step(4); assert.ok(finaleState().attacks.includes('wall'), 'laser wall built');
  void finaleAim;
});

test('abyss tunnel: the ninth circuit has currents and jellyfish', () => {
  const { element: el, step, key, inspect, disableAirRaid, eliminateRivals, setRacePosition } = harness({ profile: { unlocked: 9, tutorialDone: true } });
  for (let i = 0; i < 8; i++) el('next-track').fire('click');
  assert.equal(el('track-name').textContent, 'ABYSS TUNNEL');
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  assert.ok(inspect().hazardsAt.some(h => h.type === 'jelly'), 'jellyfish on the track');
  // Without steering, the current carries the ship sideways.
  setRacePosition(9000 * Math.PI / 2, 0); step(.5);
  assert.ok(Math.abs(inspect().playerX) > .1, 'pushed by the current');
});

test('error log: crashes are recorded on the device and can be copied as a report', () => {
  const { element: el, sandbox, storage } = harness();
  el('open-stats').fire('click');
  assert.equal(el('error-count').textContent, 'NO ERRORS RECORDED');
  sandbox.__fireWindow('error', { message: 'Boom', filename: 'https://x/game.js', lineno: 12, colno: 3, error: { message: 'Boom', stack: 'Error: Boom\n  at f (game.js:12:3)' } });
  sandbox.__fireWindow('error', { message: 'Boom', filename: 'https://x/game.js', lineno: 12, colno: 3, error: { message: 'Boom', stack: '' } });
  sandbox.__fireWindow('unhandledrejection', { reason: { message: 'Nope', stack: '' } });
  const log = JSON.parse(storage.get('morbid-errors-v1'));
  assert.equal(log.length, 2, 'repeats are counted, not duplicated'); assert.equal(log[0].count, 2); assert.equal(log[0].where, 'game.js:12:3');
  assert.equal(el('error-count').textContent, '3 ERRORS RECORDED');
  assert.match(sandbox.morbidErrors.report(), /Boom @ game.js:12:3/);
  el('error-copy').fire('click');
  assert.match(el('error-report').value, /error report/);
  el('error-clear').fire('click');
  assert.equal(el('error-count').textContent, 'NO ERRORS RECORDED');
});

test('a cat leaps at the screen and poofs the ship back', () => {
  const { step, key, inspect, sandbox, disableAirRaid, eliminateRivals, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); step(2);
  const before = inspect().distance;
  sandbox.__catPoof('#ff9bf2'); step(.4);
  assert.ok(inspect().distance < before, 'pushed back along the track');
  assert.equal(inspect().callout, '🐱 POOF ×1');
  assert.equal(inspect().mode, 'racing');
  step(1); assert.equal(sandbox.__chaos().leaps, 0, 'the leap is over'); assert.ok(inspect().distance > before - 3000);
});

test('the fifth cat opens a black hole into the maze; clearing it sends the pilot through a time tunnel back into a fruit race', () => {
  const { step, key, inspect, sandbox, disableAirRaid, eliminateRivals, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals(); step(1);
  for (let i = 0; i < 4; i++) { sandbox.__catPoof(); step(.6); }
  assert.equal(inspect().mode, 'racing'); assert.equal(inspect().callout, '⚠ ONE MORE CAT = BLACK HOLE');
  sandbox.__catPoof(); step(.1);
  assert.equal(inspect().mode, 'blackhole'); assert.equal(el('body').classList.contains('blackhole'), true);
  step(4.6);
  assert.equal(inspect().mode, 'maze');
  const m = sandbox.__chaos().maze;
  assert.ok(m.total > 80, 'a maze full of fruit'); assert.equal(m.reachable, true, 'every fruit can be reached'); assert.equal(m.hearts, 5, 'five hearts');
  // Steering eats fruit.
  key('ArrowUp', 'keyup'); step(2.3); key('ArrowUp'); step(.6);
  assert.ok(sandbox.__chaos().maze.eaten >= 2, 'fruit eaten on the way');
  // Paused and resumed like a race.
  key('Escape'); assert.equal(inspect().mode, 'paused'); key('Escape'); assert.equal(inspect().mode, 'maze');
  sandbox.__mazeEatAll(); step(.1);
  assert.equal(sandbox.__chaos().maze.cleared, true); assert.equal(inspect().callout, 'MAZE CLEARED!');
  assert.ok(JSON.parse(sandbox.localStorage.getItem('morbid-profile-v1')).achievements.maze, 'trophy unlocked');
  const lapBefore = inspect().lap, distanceBefore = inspect().distance;
  step(2.6);
  assert.equal(inspect().mode, 'timetunnel', 'the singularity swallows the maze');
  step(1.6); assert.equal(sandbox.__chaos().maze, null);
  step(3);
  assert.equal(inspect().mode, 'racing', 'back on the track: the race simply goes on');
  assert.equal(sandbox.__chaos().fruitRace, true, 'every rival is a fruit now');
  assert.equal(inspect().lap, lapBefore); assert.ok(inspect().distance > distanceBefore, 'racing on from where the black hole struck');
  assert.equal(inspect().callout, '🍒 FRUIT RACE! 🍋');
  for (let i = 0; i < 6; i++) { sandbox.__catPoof(); step(.3); }
  assert.equal(inspect().mode, 'racing', 'only one black hole per race');
  sandbox.__eliminateRivals(); step(2);
  assert.equal(sandbox.localStorage.getItem('morbid-errors-v1'), undefined, 'no frame errors on the way');
});

test('terminator cats catching the pilot five times ends the run', () => {
  const { step, key, inspect, sandbox, disableAirRaid, eliminateRivals, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  for (let i = 0; i < 5; i++) sandbox.__catPoof();
  step(4.6); assert.equal(inspect().mode, 'maze');
  for (let i = 0; i < 5; i++) { sandbox.__mazeCatch(); step(.1); }
  assert.equal(sandbox.__chaos().maze.hearts, 0);
  step(2.2);
  assert.equal(inspect().mode, 'finished');
  assert.equal(el('result-title').textContent, 'CAUGHT BY TERMINATOR CATS.');
  assert.equal(el('results').classList.contains('hidden'), false);
});

test('no black hole outside the grand prix', () => {
  const { step, key, inspect, sandbox, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  sandbox.morbidSettings.set('gameMode', 'trial');
  el('start').fire('click'); key('ArrowUp'); step(3.05);
  for (let i = 0; i < 6; i++) { sandbox.__catPoof(); step(.3); }
  assert.equal(inspect().mode, 'racing');
});

test('the soundtrack is shuffled without repeats and moves on to the next song when one ends', () => {
  const { step, sandbox, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); step(.2);
  const played = [sandbox.__chaos().song], n = sandbox.__songCount();
  assert.equal(n, 12, 'twelve Morbid Fingers songs');
  for (let i = 0; i < n * 2 - 1; i++) { el('soundtrack').fire('ended'); played.push(sandbox.__chaos().song); }
  assert.equal(new Set(played.slice(0, n)).size, n, 'every song once before any repeat');
  assert.equal(new Set(played.slice(n, n * 2)).size, n, 'and again in a new order');
  assert.notEqual(played[n], played[n - 1], 'never the same song twice in a row');
  assert.equal(el('soundtrack').paused, false, 'the next song plays');
  assert.match(el('song-title').textContent, /^— /);
});

test('pause-menu player: next and previous song, play and pause', () => {
  const { step, key, sandbox, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); step(.2); key('Escape');
  const first = sandbox.__chaos().song;
  el('pp-next').fire('click'); const second = sandbox.__chaos().song;
  assert.notEqual(second, first);
  assert.equal(el('pp-title').textContent.length > 3, true);
  el('pp-prev').fire('click'); assert.equal(sandbox.__chaos().song, first, 'back to the song before');
  el('pp-play').fire('click'); assert.equal(el('soundtrack').paused, true, 'paused');
  el('pp-play').fire('click'); assert.equal(el('soundtrack').paused, false, 'playing again');
});

test('sound desk: each channel has its own level, saved with the settings', () => {
  const { sandbox, storage } = harness();
  assert.deepEqual(['music', 'fx', 'boom', 'engine', 'voice'].map(k => sandbox.__vol(k)), [1.5, .6, .6, .6, .6], 'defaults: music 150 %, everything else 60 %');
  sandbox.__setVolume('boom', 40); sandbox.__setVolume('music', 150); sandbox.__setVolume('voice', 0);
  const saved = JSON.parse(storage.get('morbid-settings-v2')).vol;
  assert.deepEqual([saved.boom, saved.music, saved.voice], [.4, 1.5, 0]);
  sandbox.__setVolume('fx', 400); assert.equal(JSON.parse(storage.get('morbid-settings-v2')).vol.fx, 1.5, 'capped at 150 %');
});

test('Chill with DJ MoFi goes straight into the club with the jukebox', () => {
  const { step, inspect, sandbox, element: el } = harness();
  el('open-dj').fire('click');
  assert.equal(inspect().mode, 'dj'); assert.equal(el('menu').classList.contains('hidden'), true);
  assert.equal(el('dj-club').classList.contains('hidden'), false, 'the club opens right away');
  assert.equal(el('soundtrack').paused, false, 'DJ MoFi drops a record');
  step(2);
  const first = sandbox.__chaos().song;
  el('dj-next').fire('click'); assert.notEqual(sandbox.__chaos().song, first, 'next record');
  el('dj-leave').fire('click');
  assert.equal(inspect().mode, 'menu'); assert.equal(el('menu').classList.contains('hidden'), false);
  assert.equal(sandbox.localStorage.getItem('morbid-errors-v1'), undefined, 'no frame errors');
});

test('cutscenes before the first two races: elevator, then car wash – each ends in a blast and bursts into the race', () => {
  const { step, inspect, sandbox, element: el, storage } = harness({ intro: true, profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click');
  assert.equal(inspect().mode, 'intro', 'the elevator ride starts instead of the first race');
  assert.equal(el('dj-skip').classList.contains('hidden'), false, 'it can be skipped');
  step(18); assert.equal(inspect().mode, 'intro', 'still blushing and shaking');
  step(1.2);
  assert.ok(['countdown', 'racing'].includes(inspect().mode), 'the picture bursts and the race starts');
  assert.equal(sandbox.__sceneShatter(), true, 'shards fly over the race start');
  assert.equal(storage.get('morbid-scenes-v1'), '1');
  el('quit').fire('click'); el('start').fire('click');
  assert.equal(inspect().mode, 'intro', 'the car wash before the second race');
  assert.equal(sandbox.__cutscene(), 'wash');
  step(14.5); assert.equal(inspect().mode, 'intro');
  step(1.5);
  assert.ok(['countdown', 'racing'].includes(inspect().mode), 'turbo wax, blast, race');
  assert.equal(storage.get('morbid-scenes-v1'), '2');
  el('quit').fire('click'); el('start').fire('click');
  assert.equal(inspect().mode, 'intro', 'a scene before every race');
  assert.equal(sandbox.__cutscene(), 'birthday', 'the new scenes come in order first');
  el('dj-skip').fire('click'); step(3); el('quit').fire('click');
  sandbox.morbidSettings.set('cutscenes', 'off'); el('start').fire('click');
  assert.equal(inspect().mode, 'countdown', 'switched off in the settings: straight into the race');
  assert.equal(sandbox.localStorage.getItem('morbid-errors-v1'), undefined, 'no frame errors');
});

test('pilots who saw the elevator ride in the earlier version get the car wash next', () => {
  const { inspect, sandbox, element: el, storage } = harness({ intro: true, profile: { unlocked: 8, tutorialDone: true } });
  storage.set('morbid-intro-v1', '1');
  el('start').fire('click');
  assert.equal(inspect().mode, 'intro'); assert.equal(sandbox.__cutscene(), 'wash');
});

test('skipping the elevator ride jumps to the blast and the race', () => {
  const { step, inspect, element: el } = harness({ intro: true, profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); step(1);
  el('dj-skip').fire('click'); step(3);
  assert.ok(['countdown', 'racing'].includes(inspect().mode));
  assert.equal(el('dj-skip').classList.contains('hidden'), true);
});

test('in German the announcer speaks German', () => {
  const { sandbox, element: el } = harness();
  sandbox.morbidSettings.set('subtitles', 'on'); sandbox.morbidSettings.set('lang', 'de');
  sandbox.__sayClip('First place. Flawless victory', 'first-place');
  assert.equal(el('subtitle').textContent, '🔊 ERSTER PLATZ. MAKELLOSER SIEG');
  sandbox.morbidSettings.set('lang', 'en');
  sandbox.__sayClip('First place. Flawless victory', 'first-place');
  assert.equal(el('subtitle').textContent, '🔊 FIRST PLACE. FLAWLESS VICTORY');
});

test('every German announcer line has a rendered clip', () => {
  const lines = require('node:child_process').execFileSync(process.execPath, ['tools/voice-de.js'], { encoding: 'utf8' }).trim().split('\n');
  assert.ok(lines.length >= 30);
  for (const clip of lines) for (const ext of ['mp3', 'webm']) assert.ok(fs.existsSync(`voice/de/${clip}.${ext}`), `voice/de/${clip}.${ext}`);
  for (const clip of ['black-hole', 'time-tunnel', 'pink-hi', 'pink-bye', 'dj-mofi', 'wash-cold', 'wash-tickle', 'wash-turbo']) assert.ok(fs.existsSync(`voice/${clip}.mp3`));
});

test('a super candy lets the pilot eat the terminator cats; they respawn later and the candy wears off', () => {
  const { step, key, inspect, sandbox, disableAirRaid, eliminateRivals, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  for (let i = 0; i < 5; i++) sandbox.__catPoof();
  step(4.6); assert.equal(inspect().mode, 'maze');
  assert.equal(sandbox.__chaos().maze.candies, 8, 'super candies in the four corners and the four dead ends');
  step(2.5);
  sandbox.__mazeCandy();
  assert.equal(sandbox.__chaos().maze.scared, 3, 'every cat turns scared');
  sandbox.__mazeCatch(); step(.1);
  let m = sandbox.__chaos().maze;
  assert.equal(m.hearts, 5, 'touching a scared cat does not cost a heart'); assert.equal(m.gone, 1, 'the cat is eaten');
  assert.equal(inspect().callout, 'CAT CRUNCHED!');
  step(8.2);
  m = sandbox.__chaos().maze;
  assert.equal(m.scared, 0, 'the candy wears off'); assert.equal(m.gone, 0, 'the eaten cat is back in its den');
  sandbox.__mazeCatch(); step(.1);
  assert.equal(sandbox.__chaos().maze.hearts, 4, 'normal cats catch again');
});

test('maze: the ship only moves while a direction is held, and the laser blows up a cat in the corridor ahead', () => {
  const { step, key, inspect, sandbox, disableAirRaid, eliminateRivals, element: el } = harness({ profile: { unlocked: 8, tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); eliminateRivals();
  for (let i = 0; i < 5; i++) sandbox.__catPoof();
  step(4.6); assert.equal(inspect().mode, 'maze');
  step(2.4);
  const start = sandbox.__chaos().maze.pos;
  step(1); assert.equal(sandbox.__chaos().maze.pos, start, 'no direction held: the ship stays put');
  key('ArrowUp'); step(.1); key('ArrowUp', 'keyup');
  const moved = sandbox.__chaos().maze.pos; assert.notEqual(moved, start, 'holding a direction moves the ship');
  step(1); assert.equal(sandbox.__chaos().maze.pos, moved, 'released: it stops again');
  // A cat further up the start corridor, in the line of fire.
  const [c, r] = sandbox.__chaos().maze.player; sandbox.__mazeCatAt(0, c, r - 2);
  key('Space'); step(.05); key('Space', 'keyup');
  assert.equal(sandbox.__chaos().maze.gone, 1, 'the laser blew the cat off the board');
  assert.equal(inspect().callout, 'CAT BLASTED!');
  assert.equal(sandbox.__chaos().maze.hearts, 5);
});

test('no dialog stays open over a cutscene', () => {
  const { inspect, element: el } = harness({ intro: true, profile: { unlocked: 8, tutorialDone: true } });
  for (const id of ['results', 'pause-screen', 'settings-screen', 'shop-screen', 'cup-standings']) el(id).classList.remove('hidden');
  el('body').classList.add('dialog-open');
  el('start').fire('click');
  assert.equal(inspect().mode, 'intro');
  for (const id of ['results', 'pause-screen', 'settings-screen', 'shop-screen', 'cup-standings']) assert.equal(el(id).classList.contains('hidden'), true, id + ' closed');
  assert.equal(el('body').classList.contains('dialog-open'), false);
});

test('every cutscene plays through to the blast and bursts into the race without errors', () => {
  const { step, inspect, sandbox, element: el } = harness({ intro: true, profile: { unlocked: 8, tutorialDone: true } });
  const n = sandbox.__cutsceneCount();
  assert.ok(n >= 16, 'sixteen cutscenes');
  const ids = [];
  for (let i = 0; i < n; i++) {
    sandbox.__playScene(i); assert.equal(inspect().mode, 'intro'); ids.push(sandbox.__cutscene());
    step(22);
    assert.ok(['countdown', 'racing'].includes(inspect().mode), `scene ${i} ends in the race`);
    el('quit').fire('click');
  }
  assert.equal(sandbox.localStorage.getItem('morbid-errors-v1'), undefined, 'no frame errors in any scene');
  assert.deepEqual(ids.slice(8, 16), ['sneeze', 'gym', 'chili', 'photo', 'dance', 'library', 'bowling', 'icecream'], 'the newest scenes come after the driving test');
});

test('after all cutscenes a random one plays, never the same twice in a row', () => {
  const { step, sandbox, element: el, storage } = harness({ intro: true, profile: { unlocked: 8, tutorialDone: true } });
  storage.set('morbid-scenes-v1', '99');
  const seen = [];
  for (let i = 0; i < 12; i++) { el('start').fire('click'); seen.push(sandbox.__cutscene()); el('dj-skip').fire('click'); step(2); el('quit').fire('click'); step(.1); }
  assert.ok(seen.every(Boolean), 'a scene before every race');
  assert.ok(seen.every((id, i) => i === 0 || id !== seen[i - 1]), 'never the same scene twice in a row');
  assert.ok(new Set(seen).size >= 4, 'a good mix');
});

test('stunt combos: chained stunts raise the multiplier, a hit breaks the combo, a quiet spell banks it and the finish grades the style', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, eliminateRivals, storage } = harness({ profile: { tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); sandbox.__openRoad(); sandbox.__noCats();
  assert.equal(el('combo').classList.contains('hidden'), true);
  sandbox.__stunt('DRIFT', 100); sandbox.__stunt('RING', 50);
  assert.equal(sandbox.__combo().mult, 1); assert.equal(el('combo').classList.contains('hidden'), false);
  sandbox.__stunt('BIG AIR', 80);
  assert.equal(sandbox.__combo().mult, 2, 'every third stunt raises the multiplier'); assert.equal(sandbox.__combo().pts, 100 + 50 + 160);
  assert.equal(el('combo-mult').textContent, '×2'); assert.equal(el('combo-last').textContent, 'BIG AIR');
  sandbox.__hit(); assert.equal(sandbox.__combo(), null, 'a hit breaks the combo'); assert.equal(sandbox.__style(), 0);
  for (let i = 0; i < 14; i++) sandbox.__stunt('TAKEDOWN', 100);
  assert.equal(sandbox.__combo().mult, 5, 'capped at ×5');
  eliminateRivals(); step(3.4); assert.equal(sandbox.__combo(), null, 'banked after a quiet spell'); assert.equal(sandbox.__style(), 4400);
  const banked = sandbox.__style();
  eliminateRivals(); const { LAP_COUNT, LENGTH } = sandbox.__finalLap();
  setRacePosition(LAP_COUNT * LENGTH - 2600, 0); sandbox.__setSpeed(10000);
  for (let i = 0; i < 120 && inspect().mode === 'racing'; i++) { sandbox.__px(0); step(.05); }
  step(2.5); assert.equal(inspect().mode, 'finished');
  assert.equal(el('result-style').classList.contains('hidden'), false);
  const line = el('result-style').textContent, pts = Number(line.match(/(\d+) PTS/)[1]);
  assert.match(line, /^STYLE [SABC]  ·  \d+ PTS  ·  BEST COMBO ×5$/); assert.ok(pts >= banked);
  const profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.stats.styleBest, pts); assert.ok(profile.achievements.combo5, 'ON FIRE');
});

test('galaxy tour: a star map run where hull and lives carry over, with perks, a lost life, the flagship and the payout', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, eliminateRivals, storage } = harness({ profile: { unlocked: 13, tutorialDone: true } });
  const finish = (winIt = true) => {
    disableAirRaid(); sandbox.__openRoad(); sandbox.__noCats(); sandbox.__tbClear();
    const { LAP_COUNT, LENGTH } = sandbox.__finalLap();
    if (winIt) eliminateRivals();
    setRacePosition(LAP_COUNT * LENGTH - 2600, 0); sandbox.__setSpeed(10000);
    if (!winIt) sandbox.__rivalsAhead();
    for (let i = 0; i < 120 && inspect().mode === 'racing'; i++) { sandbox.__px(0); step(.05); }
    step(2.5); assert.equal(inspect().mode, 'finished');
  };
  el('again').firstElementChild = { textContent: '' };
  assert.equal(el('open-tour').textContent, '🌌 GALAXY TOUR');
  el('open-tour').fire('click'); assert.equal(el('tour-screen').classList.contains('hidden'), false);
  el('tour-new').fire('click');
  const tour = sandbox.__tour();
  assert.equal(tour.map.length, 6); assert.equal(tour.map[5][0].t, 'final'); assert.ok([9, 10, 11, 12].includes(tour.map[5][0].k));
  assert.ok(tour.map[0].every(n => n.t === 'race'), 'sector 1 is all races');
  tour.map.slice(0, 5).forEach(col => col.forEach(n => assert.ok(n.l.length > 0, 'every node links on')));
  assert.equal(el('open-tour').textContent, '🌌 GALAXY TOUR  ·  SECTOR 1/6');
  const lives = tour.lives; assert.ok(lives >= 1);
  // Sector 1: a race. The hull it ends with is the hull of the next race.
  sandbox.__pick(0, 0); key('ArrowUp'); step(3.05);
  assert.match(el('hud-track').textContent, /^🌌 SECTOR 1\/6 · RACE · /); assert.equal(tour.pending, true);
  sandbox.__setShield(64); finish();
  assert.equal(el('result-tour').textContent, '🌌 SECTOR 1 CLEARED  ·  +120 CR TO THE TOUR BANK');
  assert.equal(el('again').firstElementChild.textContent, '🌌 BACK TO THE STAR MAP');
  assert.equal(tour.c, 0); assert.equal(tour.bank, 120); assert.equal(tour.pending, false); assert.ok(tour.hull <= 64 && tour.hull >= 10);
  el('again').fire('click'); assert.equal(inspect().mode, 'menu'); assert.equal(el('tour-screen').classList.contains('hidden'), false);
  // Sector 2: the black market. 150 CR a perk from the bank.
  tour.map[0][0].l = [0]; tour.map[1][0] = { t: 'shop', k: 0, l: [0] };
  sandbox.__pick(1, 1); assert.equal(tour.c, 0, 'not linked');
  sandbox.__pick(1, 0); assert.equal(tour.choice.length, 2);
  sandbox.__buy(tour.choice[0]); assert.equal(tour.bank, 120, 'too little in the bank');
  tour.bank = 320; const perk = tour.choice[0]; sandbox.__buy(perk);
  assert.equal(tour.bank, 170); assert.equal(tour.perks[perk], 1); assert.equal(tour.choice, null);
  // Sector 3: a repair dock.
  tour.map[2][0] = { t: 'repair', k: 0, l: [0] }; sandbox.__pick(2, 0); assert.equal(tour.hull, 100);
  // Sector 4: a race finished outside the top 3 costs a life and reopens the sector.
  tour.map[3][0] = { t: 'race', k: 1, l: [0] };
  const livesBefore = tour.lives;
  sandbox.__pick(3, 0); key('ArrowUp'); step(3.05); finish(false);
  assert.match(el('result-tour').textContent, /^🌌 P\d+  ·  TOP 3 NEEDED  ·  -1 LIFE, TRY AGAIN$/);
  assert.equal(tour.lives, livesBefore - 1); assert.equal(tour.c, 2); assert.equal(tour.i, 0);
  // An unfinished race cannot be skipped: back in the garage, only that race is open.
  el('again').fire('click'); sandbox.__pick(3, 0); el('garage').fire('click');
  sandbox.__pick(3, 1); assert.equal(tour.c, 3); assert.equal(tour.i, 0); assert.equal(tour.pending, true);
  sandbox.__pick(3, 0); key('ArrowUp'); step(3.05); finish();
  assert.equal(tour.c, 3); assert.equal(tour.pending, false);
  // Sector 5 is skipped here; the flagship must be won.
  tour.c = 4; tour.i = 0; tour.map[4][0].l = [0];
  const credits = JSON.parse(storage.get('morbid-profile-v1')).credits, bank = tour.bank;
  sandbox.__pick(5, 0); key('ArrowUp'); step(3.05); assert.match(el('hud-track').textContent, /· FLAGSHIP ·/); finish();
  assert.equal(tour.over, true); assert.equal(tour.won, true); assert.equal(tour.bank, bank + Math.round((120 + 5 * 60) * (tour.perks.salvage ? 1.25 : 1)) + 500);
  assert.match(el('result-tour').textContent, /^🌌 TOUR WON  ·  \d+ CR PAID OUT$/);
  assert.equal(el('again').firstElementChild.textContent, 'BACK TO THE GARAGE');
  const profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.ok(profile.credits >= credits + tour.bank); assert.ok(profile.achievements.tour, 'STAR SAILOR'); assert.equal(profile.stats.toursWon, 1);
  assert.equal(el('open-tour').textContent, '🌌 GALAXY TOUR');
  // A new tour, abandoned: half the bank is paid out.
  el('again').fire('click'); el('tour-new').fire('click');
  const next = sandbox.__tour(); next.bank = 300; const before = JSON.parse(storage.get('morbid-profile-v1')).credits;
  el('tour-abandon').fire('click');
  assert.equal(next.over, true); assert.ok(JSON.parse(storage.get('morbid-profile-v1')).credits >= before + 150);
});

test('pilot licenses: stunt tests against the clock start in front of their track piece, medals by time, a full license pays and opens the next', () => {
  const { element: el, step, key, sandbox, eliminateRivals, disableAirRaid, inspect, storage } = harness({ profile: { tutorialDone: true } });
  el('again').firstElementChild = { textContent: '' };
  assert.equal(el('open-licenses').textContent, '🎓 PILOT LICENSES  ·  0/12');
  el('open-licenses').fire('click'); assert.equal(el('license-screen').classList.contains('hidden'), false);
  assert.match(el('license-list').innerHTML, /PASS THE B LICENSE FIRST/); assert.match(el('license-list').innerHTML, /PASS THE A LICENSE FIRST/);
  const go = () => { key('ArrowUp'); step(3.05); disableAirRaid(); sandbox.__setShield(100); };
  // B2: two trampolines, started just before the first one; done at once: gold.
  sandbox.__lic('B2'); assert.equal(el('license-screen').classList.contains('hidden'), true); go();
  assert.equal(el('hud-track').textContent, '🎓 B2 · BIG AIR ×2 · NEON HORIZON'); assert.equal(el('lap-total').textContent, '∞');
  assert.ok(sandbox.__dist() > 10000, 'starts in front of the trampoline');
  assert.equal(el('lic-goal').textContent, '🎓 B2  ·  BIG AIR 0/2  ·  🥇 ≤ 12.5 S');
  sandbox.__stunt('DRIFT', 100); assert.equal(sandbox.__licRun().count, 0, 'other stunts do not count');
  sandbox.__stunt('BIG AIR', 80); assert.equal(el('lic-goal').textContent, '🎓 B2  ·  BIG AIR 1/2  ·  🥇 ≤ 12.5 S');
  sandbox.__stunt('BIG AIR', 80);
  assert.equal(inspect().mode, 'finished'); assert.equal(el('result-title').textContent, 'GOLD MEDAL.'); assert.equal(el('result-position').textContent, '🥇');
  assert.equal(el('again').firstElementChild.textContent, 'NEXT TEST: B3');
  // B3 (40 s): two UFOs after 25 s is silver.
  el('again').fire('click'); go(); assert.equal(sandbox.__licTest(), 'B3');
  step(25); sandbox.__stunt('UFO DOWN', 120); sandbox.__stunt('UFO DOWN', 120);
  assert.equal(el('result-title').textContent, 'SILVER MEDAL.');
  // B4: the clock runs out.
  el('again').fire('click'); go(); eliminateRivals(); assert.equal(sandbox.__licTest(), 'B4');
  step(41); assert.equal(inspect().mode, 'finished'); assert.equal(el('result-title').textContent, 'TEST FAILED.'); assert.equal(el('result-position').textContent, '✕');
  assert.equal(el('again').firstElementChild.textContent, 'RETRY TEST');
  el('again').fire('click'); go(); assert.equal(sandbox.__licTest(), 'B4'); sandbox.__stunt('SLIPSTREAM', 60); sandbox.__stunt('SLIPSTREAM', 60);
  assert.equal(el('result-title').textContent, 'GOLD MEDAL.');
  let profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.deepEqual(profile.licenses, { B2: 3, B3: 2, B4: 3 }); assert.ok(!profile.achievements['lic-b']);
  // B1 after 35 s: bronze, and with it the B license.
  const credits = profile.credits;
  sandbox.__lic('B1'); go(); step(35); sandbox.__stunt('DRIFT', 100); sandbox.__stunt('DRIFT', 100);
  assert.equal(el('result-title').textContent, 'BRONZE MEDAL.'); assert.equal(el('result-record').textContent, '🎓 B LICENSE EARNED!');
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.ok(profile.achievements['lic-b'], 'B LICENSE trophy'); assert.ok(profile.credits >= credits + 300);
  assert.equal(el('open-licenses').textContent, '🎓 PILOT LICENSES  ·  4/12  ·  🥇 2');
  assert.doesNotMatch(el('license-list').innerHTML, /PASS THE B LICENSE FIRST/); assert.match(el('license-list').innerHTML, /PASS THE A LICENSE FIRST/);
  // A3 starts in front of the fork; COMBO tests count the multiplier.
  el('garage').fire('click'); assert.equal(sandbox.__licTest(), null);
  sandbox.__lic('A3'); go(); assert.equal(el('track-name').textContent, 'SOLAR RIOT'); assert.ok(sandbox.__dist() > 0);
  sandbox.__lic('S3'); go(); for (let i = 0; i < 6; i++) sandbox.__stunt('RING', 50);
  assert.equal(el('result-title').textContent, 'GOLD MEDAL.');
  // A normal race afterwards is no test.
  el('garage').fire('click'); for (let i = 0; i < 3; i++) el('prev-track').fire('click');
  assert.equal(el('track-name').textContent, 'NEON HORIZON'); el('start').fire('click'); go();
  assert.equal(el('lic-goal').classList.contains('hidden'), true); assert.doesNotMatch(el('hud-track').textContent, /🎓/);
});

test('wingman NOVA: drafts ahead in your lane, guards against missiles, attacks rivals, is not in the standings and levels up', () => {
  const { element: el, step, key, sandbox, eliminateRivals, disableAirRaid, setRacePosition, inspect, storage } = harness({ profile: { tutorialDone: true, wing: { xp: 380 } } });
  el('again').firstElementChild = { textContent: '' };
  assert.equal(el('toggle-wing').textContent, '🤝 WINGMAN NOVA  ·  LV 4  ·  OFF');
  el('start').fire('click'); key('ArrowUp'); step(3.05); assert.equal(sandbox.__wing(), null, 'off by default');
  el('garage').fire('click');
  el('toggle-wing').fire('click'); assert.equal(el('toggle-wing').textContent, '🤝 WINGMAN NOVA  ·  LV 4  ·  ON');
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); sandbox.__openRoad(); sandbox.__noCats(); eliminateRivals(); sandbox.__setShield(100);
  const w = sandbox.__wing(); assert.ok(w && w.wing); assert.equal(w.order, 'draft');
  assert.equal(el('wing-order').classList.contains('hidden'), false); assert.equal(el('wing-order').textContent, '🤝 ➤ DRAFT');
  // DRAFT: NOVA settles just ahead in the player's lane, close enough for a slipstream; it is not counted as a rival.
  sandbox.__setSpeed(9000); for (let i = 0; i < 80; i++) { sandbox.__px(0); step(.05); }
  const gap = w.distance - (sandbox.__dist() + 1050);
  assert.ok(gap > 380 && gap < 2600, `drafting gap ${gap}`); assert.ok(sandbox.__slip() > .5, 'slipstream behind NOVA'); assert.equal(sandbox.__rank(), 1);
  // GUARD: an incoming missile is shot down.
  key('KeyC'); assert.equal(w.order, 'guard'); assert.equal(el('wing-order').textContent, '🤝 🛡 GUARD');
  sandbox.__missile(); assert.equal(sandbox.__missiles(), 1); step(.1);
  assert.equal(sandbox.__missiles(), 0); assert.equal(w.saves, 1);
  // ATTACK: NOVA rams the rival ahead.
  key('KeyC'); assert.equal(w.order, 'attack'); w.readyAt = 0;
  const prey = sandbox.__rivalAt(3000);
  for (let i = 0; i < 120 && prey.alive; i++) { sandbox.__px(0); step(.05); }
  assert.equal(prey.alive, false, 'knocked out'); assert.equal(w.takedowns, 1);
  key('KeyC'); assert.equal(w.order, 'draft');
  // The finish: experience, level 5 and the trophy.
  eliminateRivals(); const { LAP_COUNT, LENGTH } = sandbox.__finalLap();
  setRacePosition(LAP_COUNT * LENGTH - 2600, 0); sandbox.__setSpeed(10000);
  for (let i = 0; i < 120 && inspect().mode === 'racing'; i++) { sandbox.__px(0); step(.05); }
  step(2.5); assert.equal(inspect().mode, 'finished'); assert.equal(el('result-position').textContent, '01');
  assert.equal(el('result-wing').textContent, '🤝 NOVA  ·  +55 XP  ·  LV 5 ▲  ·  1 TAKEDOWNS  ·  1 SAVES');
  const profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.wing.xp, 435); assert.ok(profile.achievements.wing5, 'DREAM TEAM');
  // No wingman in a time trial.
  el('garage').fire('click'); sandbox.morbidSettings.set('gameMode', 'trial'); el('start').fire('click'); key('ArrowUp'); step(3.05);
  assert.equal(sandbox.__wing(), null); assert.equal(el('wing-order').classList.contains('hidden'), true);
});

test('workshop: parts are bought with credits or unlocked by level, change the stats and all four slots earn GEARHEAD', () => {
  const { element: el, step, key, sandbox, storage, inspect } = harness({ profile: { tutorialDone: true, credits: 3000, level: 12 } });
  const cap = sandbox.__laserCap(), top = sandbox.__topSpeed();
  el('open-workshop').fire('click'); assert.equal(el('workshop-screen').classList.contains('hidden'), false);
  assert.equal(el('workshop-credits').textContent, '3000 CR');
  assert.match(el('workshop-list').innerHTML, /SWEPT WINGS<\/b><small>\+8% HANDLING  ·  -2% TOP SPEED<\/small><em>400 CR/);
  assert.match(el('workshop-list').innerHTML, /CANARD FINS<\/b><small>[^<]*<\/small><em>🔒 LEVEL 8|CANARD FINS<\/b><small>[^<]*<\/small><em>OWNED/);
  // Buy and fit swept wings.
  sandbox.__part('wings', 'swept');
  let profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.credits, 2600); assert.equal(profile.parts.wings, 'swept'); assert.ok(profile.parts.owned.includes('wings:swept'));
  assert.equal(sandbox.__partStat('handling'), 1.08); assert.ok(Math.abs(sandbox.__topSpeed() - top * .98) < 1e-9);
  // The rail gun: double laser damage, fewer cells.
  sandbox.__part('weapon', 'rail'); assert.equal(sandbox.__partStat('laserDmg'), 1); assert.equal(sandbox.__laserCap(), cap - 4);
  // Level 12 unlocks the fusion core for free; swapping back to owned parts costs nothing.
  sandbox.__part('engine', 'fusion'); assert.equal(sandbox.__partStat('damage'), 1.1);
  sandbox.__part('wings', 'std'); sandbox.__part('wings', 'swept');
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.credits, 1800); assert.ok(!profile.achievements.gearhead);
  sandbox.__part('cockpit', 'armored');
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.credits, 1300); assert.ok(profile.achievements.gearhead, 'GEARHEAD');
  assert.ok(Math.abs(sandbox.__partStat('damage') - 1.1 * .85) < 1e-9);
  // Too expensive: nothing happens.
  sandbox.__part('engine', 'twin'); sandbox.__part('cockpit', 'scanner'); sandbox.__part('weapon', 'twin');
  profile = JSON.parse(storage.get('morbid-profile-v1')); assert.equal(profile.credits, 1300 - 700 - 450); assert.equal(profile.parts.weapon, 'rail', '150 CR left: no twin cannons');
  // The ship with all its parts drawn in a race.
  el('garage').fire('click'); el('start').fire('click'); key('ArrowUp'); step(4); assert.notEqual(inspect().mode, 'menu');
});

test('destructible scenery: the laser topples a prop onto the road, it crushes the rival beneath and stays as debris', () => {
  const { element: el, step, key, sandbox, storage } = harness({ profile: { tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(4.2);
  assert.ok(sandbox.__propCount() >= 3, 'props along the circuit');
  let prop = sandbox.__prop(); assert.equal(prop.state, 'up'); assert.equal(prop.hazard, null);
  sandbox.__toProp(); sandbox.__fire();
  prop = sandbox.__prop(); assert.equal(prop.state, 'falling');
  for (let i = 0; i < 45; i++) { sandbox.__pinRival(); step(.02); }
  prop = sandbox.__prop(); assert.equal(prop.state, 'down'); assert.equal(prop.hazard, 'debris'); assert.equal(Math.sign(prop.lane), prop.side);
  const r = sandbox.__rival0(); assert.ok(!r.alive || r.dying, 'the rival under the prop is crushed');
  const profile = JSON.parse(storage.get('morbid-profile-v1')); assert.equal(profile.stats.propKills, 1);
  // A new race puts the scenery back up.
  key('Escape'); el('quit').fire('click'); el('start').fire('click'); step(.1);
  prop = sandbox.__prop(); assert.equal(prop.state, 'up'); assert.equal(prop.hazard, null);
});

test('beat sync: a boost on the beat gives extra thrust, a streak of four earns IN THE GROOVE, off the beat resets it', () => {
  const { element: el, step, key, sandbox, storage } = harness({ profile: { tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(4.2); sandbox.__setShield(100);
  const b = sandbox.__beat(); assert.equal(b.period, .5, '120 BPM without music');
  const toBeat = () => { for (let i = 0; i < 60 && !(sandbox.__beat().since < .03); i++) step(.01); };
  for (let n = 1; n <= 4; n++) {
    toBeat(); const before = sandbox.__beat().speed;
    key('Space'); step(.01);
    const after = sandbox.__beat(); assert.equal(after.streak, n); assert.ok(after.speed > before + 500, `thrust on beat ${n}`);
    key('Space', 'keyup'); step(.1);
  }
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.groove, 'IN THE GROOVE');
  // Off the beat: the streak resets.
  toBeat(); step(.25); assert.equal(sandbox.__beat().onBeat, false);
  key('Space'); step(.01); assert.equal(sandbox.__beat().streak, 0); key('Space', 'keyup');
});

test('bounty board: three contracts with deadlines, expired ones are replaced, a met target pays at the finish', () => {
  const now = Date.now();
  const bounties = [
    { id: 'a', type: 'takedowns', n: 1, reward: 300, hours: 24, until: now + 5 * 3600e3 },
    { id: 'b', type: 'win', track: 3, reward: 500, hours: 12, until: now + 3600e3 },
    { id: 'c', type: 'ufos', n: 3, reward: 240, hours: 48, until: now - 1000 },
  ];
  const { element: el, step, key, sandbox, storage, setRacePosition, eliminateRivals, disableAirRaid, inspect } = harness({ profile: { tutorialDone: true, credits: 0, level: 3, bounties } });
  let profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.bounties.length, 3); assert.ok(!profile.bounties.some(b => b.id === 'c'), 'the expired bounty is replaced');
  assert.ok(profile.bounties.every(b => b.until > now && b.reward > 0));
  assert.match(el('open-bounties').textContent, /BOUNTIES 3/);
  el('open-bounties').fire('click'); assert.equal(el('bounty-screen').classList.contains('hidden'), false);
  assert.match(el('bounty-list').innerHTML, /TAKE DOWN A RIVAL IN ONE RACE<\/b><em>300 CR<\/em><small>⏱ 4H 59M LEFT/);
  assert.match(el('bounty-list').innerHTML, /WANTED · HOT[\s\S]*WIN ON GLITCH SPIRE<\/b><em>500 CR/);
  key('Escape');
  // One takedown in a race, then the finish: the takedown bounty pays, the win bounty (other circuit) does not.
  el('start').fire('click'); key('ArrowUp'); step(4.2);
  sandbox.__knockOut(sandbox.__rivalAt(3000)); eliminateRivals(); disableAirRaid(); sandbox.__noCats();
  const { LAP_COUNT, LENGTH } = sandbox.__finalLap(); setRacePosition(LAP_COUNT * LENGTH - 2200, 0); sandbox.__setSpeed(10000);
  for (let i = 0; i < 200 && inspect().mode !== 'finished'; i++) step(.05);
  assert.equal(inspect().mode, 'finished');
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.ok(profile.bounties.find(b => b.id === 'a').claimed); assert.ok(!profile.bounties.find(b => b.id === 'b').claimed);
  assert.match(el('result-bounty').textContent, /BOUNTY CLAIMED: TAKE DOWN A RIVAL IN ONE RACE  ·  \+300 CR/);
  assert.equal(profile.stats.bounties, 1);
  // The claimed contract shows as paid on the board once, then it is replaced.
  el('garage').fire('click'); el('open-bounties').fire('click');
  assert.match(el('bounty-list').innerHTML, /CLAIMED[\s\S]*TAKE DOWN A RIVAL IN ONE RACE[\s\S]*✓ PAID/);
  key('Escape'); el('open-bounties').fire('click');
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.bounties.length, 3); assert.ok(!profile.bounties.some(b => b.id === 'a'));
});

test('grind rails: the ship locks onto a rail, grinds faster, hops across double rails and earns a GRIND stunt when it leaves', () => {
  const { element: el, step, key, sandbox, storage, inspect } = harness({ profile: { tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(4.2); sandbox.__setShield(100); sandbox.__noCats();
  assert.ok(sandbox.__railCount() >= 2, 'rails along the circuit');
  // A single rail: lock on, stay on it, steer away to jump off.
  const [side] = sandbox.__toRail(false); step(.05);
  let g = sandbox.__grind(); assert.equal(g.on, true); assert.equal(g.side, side); assert.ok(Math.abs(g.x - side * .84) < 1e-9);
  step(.15); g = sandbox.__grind(); assert.equal(g.on, true, 'still grinding'); assert.match(el('race-message').textContent, /GRINDING/);
  key(side > 0 ? 'ArrowLeft' : 'ArrowRight'); step(.3); key(side > 0 ? 'ArrowLeft' : 'ArrowRight', 'keyup');
  g = sandbox.__grind(); assert.equal(g.on, false, 'jumped off'); assert.match(el('combo-last').textContent, /GRIND/);
  // A double rail: steering across hops to the other rail.
  const sides = sandbox.__toRail(true); step(.05); assert.equal(sandbox.__grind().side, sides[0]);
  key(sides[0] > 0 ? 'ArrowLeft' : 'ArrowRight'); step(.2); key(sides[0] > 0 ? 'ArrowLeft' : 'ArrowRight', 'keyup');
  assert.equal(sandbox.__grind().hop, true, 'hopping');
  step(.5); g = sandbox.__grind(); assert.equal(g.on, true); assert.equal(g.side, sides[1], 'landed on the other rail'); assert.match(el('combo-last').textContent, /RAIL HOP/);
  assert.equal(inspect().mode, 'racing');
});

test('focus: stunts fill the meter, holding Q slows the world down until the meter runs dry, five uses earn TIME BENDER', () => {
  const { element: el, step, key, sandbox, storage, inspect } = harness({ profile: { tutorialDone: true } });
  el('start').fire('click'); key('ArrowUp'); step(4.2); sandbox.__setShield(100); sandbox.__noCats();
  assert.equal(sandbox.__focus().focus, 0);
  sandbox.__stunt('DRIFT', 80); assert.equal(sandbox.__focus().focus, 10);
  // Below a quarter of the meter focus does not start.
  key('KeyQ'); step(.05); assert.equal(sandbox.__focus().on, false); key('KeyQ', 'keyup');
  sandbox.__stunt('TAKEDOWN', 150); sandbox.__stunt('TAKEDOWN', 150); assert.equal(sandbox.__focus().focus, 46);
  key('KeyQ'); step(.05);
  let f = sandbox.__focus(); assert.equal(f.on, true); assert.equal(el('body').classList.contains('focus'), true);
  const t0 = inspect().time; step(.5); assert.ok(Math.abs(inspect().time - t0 - .5 * .38) < .02, 'slow motion');
  f = sandbox.__focus(); assert.ok(f.focus < 46 - 14 && f.focus > 0, 'draining');
  step(2); f = sandbox.__focus(); assert.equal(f.focus, 0); assert.equal(f.on, false, 'ran dry'); key('KeyQ', 'keyup');
  assert.equal(el('body').classList.contains('focus'), false);
  for (let n = 0; n < 4; n++) { sandbox.__stunt('TAKEDOWN', 300); sandbox.__stunt('TAKEDOWN', 300); key('KeyQ'); step(.05); key('KeyQ', 'keyup'); step(.05); }
  assert.equal(sandbox.__focus().used, 5);
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.zen, 'TIME BENDER');
});

test('betting office: the stake is paid up front, a won bet pays stake × odds at the finish, wrecking or quitting loses it', () => {
  const { element: el, step, key, sandbox, storage, setRacePosition, eliminateRivals, disableAirRaid, inspect } = harness({ profile: { tutorialDone: true, credits: 1000 } });
  assert.match(el('open-bet').textContent, /BETTING OFFICE/);
  el('open-bet').fire('click'); assert.equal(el('bet-screen').classList.contains('hidden'), false);
  assert.match(el('bet-options').innerHTML, /TOP 10 FINISH<\/b><em>×[\d.]+[\s\S]*PODIUM FINISH[\s\S]*WIN THE RACE[\s\S]*FINISH AHEAD OF/);
  // A podium bet with 500 CR.
  el('bet-options').fire('click', { target: { closest: () => ({ getAttribute: k => k === 'data-bet' ? 'win' : '' }) } });
  el('bet-stakes').fire('click', { target: { closest: () => ({ getAttribute: () => '500' }) } });
  assert.match(el('bet-place-label').textContent, /PLACE BET  ·  500 CR → \d+ CR/);
  const payout = Number(el('bet-place-label').textContent.match(/→ (\d+) CR/)[1]);
  el('bet-place').fire('click');
  let profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.credits, 500); assert.deepEqual([profile.bet.type, profile.bet.stake], ['win', 500]);
  assert.match(el('bet-current').textContent, /ON THE BOOKS: WIN THE RACE  ·  500 CR/);
  // Cancelling in the garage refunds; placing again books it again.
  el('bet-cancel').fire('click'); assert.equal(JSON.parse(storage.get('morbid-profile-v1')).credits, 1000);
  el('bet-place').fire('click'); key('Escape');
  assert.match(el('open-bet').textContent, /BET: WIN THE RACE/);
  // Win the race: stake × odds is paid.
  el('start').fire('click'); key('ArrowUp'); step(4.2); eliminateRivals(); disableAirRaid(); sandbox.__noCats();
  const before = JSON.parse(storage.get('morbid-profile-v1')).credits;
  const { LAP_COUNT, LENGTH } = sandbox.__finalLap(); setRacePosition(LAP_COUNT * LENGTH - 2200, 0); sandbox.__setSpeed(10000);
  for (let i = 0; i < 200 && inspect().mode !== 'finished'; i++) step(.05);
  assert.equal(inspect().mode, 'finished');
  assert.match(el('result-bet').textContent, new RegExp(`BET WON: WIN THE RACE  ·  \\+${payout} CR`));
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.bet, undefined); assert.ok(profile.credits >= before + payout); assert.ok(profile.achievements.highroller, 'HIGH ROLLER');
  // A bet that is running when the player goes back to the garage (wrecked or quit) is lost.
  el('garage').fire('click'); el('open-bet').fire('click');
  el('bet-stakes').fire('click', { target: { closest: () => ({ getAttribute: () => '100' }) } }); el('bet-place').fire('click'); key('Escape');
  const left = JSON.parse(storage.get('morbid-profile-v1')).credits;
  el('start').fire('click'); key('ArrowUp'); step(4.2);
  assert.equal(JSON.parse(storage.get('morbid-profile-v1')).bet.active, true);
  key('Escape'); el('quit').fire('click');
  profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.bet, undefined); assert.equal(profile.credits, left);
  assert.match(el('open-bet').textContent, /BETTING OFFICE/);
});

test('talent tree: a point per level, branches unlock in order, talents change the ship, LAST STAND saves one fatal hit', () => {
  const { element: el, step, key, sandbox, storage, inspect } = harness({ profile: { tutorialDone: true, credits: 300, level: 6 } });
  assert.match(el('open-talents').textContent, /TALENTS · 5 PTS/);
  el('open-talents').fire('click'); assert.equal(el('talent-screen').classList.contains('hidden'), false);
  assert.match(el('talent-points').textContent, /^5 TALENT POINTS$/);
  assert.match(el('talent-tree').innerHTML, /🎯 <span>HUNTER[\s\S]*EXTRA CELLS[\s\S]*🌀 <span>ACROBAT[\s\S]*🛡 <span>SURVIVOR[\s\S]*LAST STAND/);
  const pick = id => el('talent-tree').fire('click', { target: { closest: () => ({ getAttribute: () => id }) } });
  const base = sandbox.__talentState();
  // Out of order does nothing; in order works.
  pick('s4'); assert.deepEqual(JSON.parse(storage.get('morbid-profile-v1')).talents || [], []);
  pick('h1'); pick('h2'); pick('s1');
  let t = sandbox.__talentState();
  assert.equal(t.cap, base.cap + 2); assert.ok(Math.abs(t.aim - base.aim * 1.25) < 1e-9); assert.ok(Math.abs(t.dmg - base.dmg * .9) < 1e-9);
  pick('s2'); pick('s3');
  assert.match(el('talent-points').textContent, /^0 TALENT POINTS$/);
  pick('s4'); assert.equal(JSON.parse(storage.get('morbid-profile-v1')).talents.length, 5, 'no points left');
  // Reset gives the points back for 200 CR.
  el('talent-reset').fire('click');
  let profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.deepEqual(profile.talents, []); assert.equal(profile.credits, 100); assert.match(el('talent-points').textContent, /^5 TALENT POINTS$/);
  for (const id of ['s1', 's2', 's3', 's4', 'a1']) pick(id);
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.master, 'MASTER OF ONE');
  key('Escape'); assert.match(el('open-talents').textContent, /^🌳 TALENTS$/);
  // In a race: NANO MESH regenerates below half, LAST STAND turns the first fatal hit into 10%.
  el('start').fire('click'); key('ArrowUp'); step(4.2); sandbox.__noCats();
  sandbox.__setShield(30); step(2); t = sandbox.__talentState(); assert.ok(t.shield > 31 && t.shield < 33, 'regenerates ~1%/s');
  sandbox.__setShield(1); sandbox.__hit(50);
  assert.equal(inspect().mode, 'racing'); assert.ok(Math.abs(sandbox.__talentState().shield - 10) < .2, 'last stand');
  sandbox.__setShield(1); sandbox.__hit(50); assert.notEqual(inspect().mode, 'racing', 'only once per race');
});

test('mirror circuits: the mirrored twin has its own lap record and a medal by finishing rank', () => {
  const { element: el, step, key, sandbox, storage, setRacePosition, eliminateRivals, disableAirRaid, inspect } = harness({ profile: { tutorialDone: true, unlocked: 4, mirror: { 1: 3, 2: 3 } } });
  storage.set('chroma-best-0', '70');
  assert.match(el('mirror-info').innerHTML, /<b>⇋ MIRROR CIRCUIT<\/b><span>NO MEDAL YET<\/span><span>BEST — —:—<\/span>/);
  // One tap mirrors the circuit; the plain record is not the mirror record.
  el('mirror-info').fire('click');
  assert.match(el('mirror-info').innerHTML, /⇋ MIRROR CIRCUIT ON/); assert.equal(el('mirror-info').classList.contains('selected'), true);
  assert.equal(el('body').classList.contains('mirror-on'), true);
  el('start').fire('click'); key('ArrowUp'); step(4.2);
  assert.match(el('hud-track').textContent, /^⇋ NEON HORIZON$/); assert.match(el('best-label').textContent, /BEST — —:—/);
  eliminateRivals(); disableAirRaid(); sandbox.__noCats();
  const { LAP_COUNT, LENGTH } = sandbox.__finalLap(); setRacePosition(LAP_COUNT * LENGTH - 2200, 0); sandbox.__setSpeed(10000);
  for (let i = 0; i < 200 && inspect().mode !== 'finished'; i++) step(.05);
  assert.equal(inspect().mode, 'finished');
  assert.match(el('result-mirror').textContent, /⇋ NEW MIRROR MEDAL: 🥇 GOLD/);
  const profile = JSON.parse(storage.get('morbid-profile-v1'));
  assert.equal(profile.mirror[0], 3); assert.ok(profile.achievements.glass, 'LOOKING GLASS');
  assert.ok(Number(storage.get('chroma-best-0-mirror')) > 0, 'own mirror record'); assert.equal(storage.get('chroma-best-0'), '70', 'plain record untouched');
  el('garage').fire('click');
  assert.match(el('mirror-info').innerHTML, /🥇 GOLD<\/span><span>BEST \d\d:/);
  // Switched back: a plain race shows no mirror line.
  el('mirror-info').fire('click'); assert.match(el('mirror-info').innerHTML, /<b>⇋ MIRROR CIRCUIT<\/b>/); assert.equal(el('body').classList.contains('mirror-on'), false);
});

test('epochs mutator: every lap is another era, pixel walls hurt in 1985, crystals slow the ship in 3000, 2097 is clear', () => {
  const { element: el, step, key, sandbox, storage, inspect } = harness({ profile: { tutorialDone: true } });
  assert.equal(sandbox.__epoch().sites, 0);
  sandbox.morbidMutators.toggle('epochs');
  assert.ok(sandbox.__epoch().sites >= 8, 'sites on the circuit');
  el('start').fire('click'); key('ArrowUp'); step(4.2); sandbox.__noCats();
  let e = sandbox.__epoch(); assert.equal(e.idx, 0); assert.equal(el('body').classList.contains('era-0'), true);
  // 1985: a pixel wall costs shield.
  sandbox.__toEpoch(); for (let i = 0; i < 20 && !sandbox.__epoch().hits; i++) step(.02);
  e = sandbox.__epoch(); assert.equal(e.hits, 1); assert.ok(e.shield < 100, 'wall hurts');
  // 2097: the same sites are empty.
  sandbox.__setLap(2); step(.05); assert.equal(sandbox.__epoch().idx, 1); assert.equal(el('body').classList.contains('era-1'), true); assert.equal(el('body').classList.contains('era-0'), false);
  sandbox.__toEpoch(); step(.3); assert.equal(sandbox.__epoch().hits, 1, 'nothing to hit in 2097');
  // 3000: a crystal slows the ship down but does not hurt.
  sandbox.__setLap(3); step(.05); assert.equal(sandbox.__epoch().idx, 2);
  sandbox.__toEpoch(); for (let i = 0; i < 20 && sandbox.__epoch().hits < 2; i++) step(.02);
  e = sandbox.__epoch(); assert.equal(e.hits, 2); assert.equal(e.shield, 100);
  // Lap 4 is 1985 again: four eras in one race.
  sandbox.__setLap(4); step(.05); assert.equal(sandbox.__epoch().idx, 0);
  assert.ok(JSON.parse(storage.get('morbid-profile-v1')).achievements.chrono, 'TIME TRAVELLER');
  el('pause').fire('click'); el('quit').fire('click'); assert.equal(el('body').classList.contains('era-0'), false);
});

test('sponsor contracts: three races with a condition each, bonus and paint when fulfilled, lost on a miss or a quit', () => {
  const { element: el, step, key, sandbox, storage, setRacePosition, eliminateRivals, disableAirRaid, inspect } = harness({ profile: { tutorialDone: true, level: 5, credits: 0 } });
  const prof = () => JSON.parse(storage.get('morbid-profile-v1'));
  const sign = id => { el('open-sponsors').fire('click'); el('sponsor-list').fire('click', { target: { closest: () => ({ getAttribute: () => id }) } }); key('Escape'); };
  const race = (hit) => {
    el('start').fire('click'); key('ArrowUp'); step(4.2); eliminateRivals(); disableAirRaid(); sandbox.__noCats();
    if (hit) sandbox.__hit(10);
    const { LAP_COUNT, LENGTH } = sandbox.__finalLap(); setRacePosition(LAP_COUNT * LENGTH - 2200, 0); sandbox.__setSpeed(10000);
    for (let i = 0; i < 200 && inspect().mode !== 'finished'; i++) step(.05);
    assert.equal(inspect().mode, 'finished'); const line = el('result-sponsor').textContent; el('garage').fire('click'); return line;
  };
  el('open-sponsors').fire('click');
  assert.match(el('sponsor-list').innerHTML, /VOLTA COLA[\s\S]*FINISH ON THE PODIUM IN EVERY RACE[\s\S]*ORBITAL INSURANCE[\s\S]*NEBULA NOODLES[\s\S]*PRISM OPTICS/);
  assert.match(el('sponsor-status').textContent, /^NO CONTRACT$/); key('Escape');
  sign('volta');
  assert.deepEqual(prof().contract, { id: 'volta', done: 0 }); assert.match(el('open-sponsors').textContent, /⚡ VOLTA COLA 0\/3/);
  assert.match(race(), /📝 VOLTA COLA 1\/3  ·  \+150 CR/);
  assert.match(race(), /📝 VOLTA COLA 2\/3/);
  assert.match(race(), /CONTRACT FULFILLED: VOLTA COLA  ·  \+750 CR  ·  🎨 VOLTA RED/);
  let p = prof(); assert.equal(p.contract, undefined); assert.deepEqual(p.sponsorsDone, ['volta']); assert.ok(p.achievements.ambassador);
  assert.match(el('open-sponsors').textContent, /^📝 SPONSORS$/);
  // ORBITAL INSURANCE: a hit on lap 1 loses it.
  sign('orbital'); assert.match(race(true), /CONTRACT LOST: ORBITAL INSURANCE/); assert.equal(prof().contract, undefined);
  // Quitting a contract race loses it too.
  sign('nebula'); el('start').fire('click'); key('ArrowUp'); step(4.2);
  assert.equal(prof().contract.racing, true); key('Escape'); el('quit').fire('click');
  assert.equal(prof().contract, undefined);
});

test('black hole escape: the hole closes in and speeds up, the track warps every 1.2 km, the run ends when it catches up', () => {
  const { element: el, step, key, inspect, sandbox, setRacePosition, disableAirRaid, storage } = harness();
  sandbox.morbidSettings.set('gameMode', 'escape');
  step(2); setRacePosition(40000, 0); // the garage ship has cruised on: the run must still start 6000 ahead of the hole
  assert.match(el('mode-info').textContent, /OUTRUN THE BLACK HOLE · THE TRACK GETS WILDER · RECORD 0.0 KM/);
  el('start').fire('click'); key('ArrowUp'); step(3.05); disableAirRaid(); sandbox.__noCats(); sandbox.__setShield(100);
  assert.equal(el('lap-total').textContent, '∞');
  step(.1); let e = sandbox.__escape();
  assert.ok(Math.abs(e.gap - 6000) < 400, 'starts 6000 behind'); assert.equal(e.warp, 1);
  // Far ahead, the hole is pulled up to 9000 behind; past 1.2 km the track warps.
  const lapKm = inspect().lapLength;
  setRacePosition(lapKm * 2 + 50, 0); step(.1); disableAirRaid();
  e = sandbox.__escape(); assert.ok(e.gap <= 9000 + 50, 'never more than 9000 behind'); assert.ok(e.level >= 1); assert.ok(e.warp > 1, 'curves warp');
  assert.equal(inspect().mode, 'racing', 'no finish line');
  // Off the throttle it catches up: the run ends with the distance as the score.
  key('ArrowUp', 'keyup'); key('ArrowDown');
  for (let i = 0; i < 80 && inspect().mode === 'racing'; i++) { disableAirRaid(); sandbox.__setShield(100); step(.25); }
  assert.equal(inspect().mode, 'finished');
  assert.equal(el('result-eyebrow').textContent, 'BLACK HOLE ESCAPE / NEON HORIZON'); assert.equal(el('result-title').textContent, 'NEW RECORD!');
  const best = JSON.parse(storage.get('morbid-profile-v1')).stats.escapeBest;
  assert.ok(best > 1, 'distance recorded'); assert.equal(el('result-position').textContent, best.toFixed(1));
  assert.equal(el('result-of').textContent, 'KM'); assert.equal(el('result-time-label').textContent, 'TIME SURVIVED');
  el('garage').fire('click'); assert.match(el('mode-info').textContent, new RegExp(`RECORD ${best.toFixed(1)} KM`));
  assert.equal(el('body').classList.contains('hole-near'), false);
});

test('native app: haptics, the share sheet and the back button go through the Capacitor plugins', async () => {
  const calls = [], listeners = {};
  const Plugins = {
    Haptics: { impact: o => { calls.push(['impact', o.style]); return Promise.resolve(); }, vibrate: o => { calls.push(['vibrate', o.duration]); return Promise.resolve(); } },
    Share: { share: o => { calls.push(['share', o.url, o.files]); return Promise.resolve(); } },
    App: { addListener: (event, fn) => { listeners[event] = fn; }, minimizeApp: () => calls.push(['minimize']) },
  };
  const { element: el, step, key, sandbox, vibrations } = harness({ native: { isNativePlatform: () => true, Plugins } });
  assert.equal(el('body').classList.contains('native-app'), true);
  // Short buzzes become taps, longer patterns one rumble; the web vibration API is not used.
  const n = sandbox.__native;
  n.vibrate(20); n.vibrate([40, 40, 80]); n.vibrate(400);
  assert.deepEqual(calls.splice(0), [['impact', 'LIGHT'], ['vibrate', 120], ['vibrate', 400]]);
  el('start').fire('click'); key('ArrowUp'); step(4.2); n.buzz(45, 0);
  assert.deepEqual(calls.pop(), ['impact', 'MEDIUM']); calls.length = 0; assert.equal(vibrations.length, 0, 'no web vibration');
  // Shared track links point at the web version, through the native share sheet.
  assert.match(n.link(), /^https:\/\/jan-frederic\.github\.io\/Zero\/#track=/);
  assert.equal(await n.share({ title: 'T', text: 'x', url: 'https://example.test/' }), true);
  assert.deepEqual(calls.splice(0), [['share', 'https://example.test/', undefined]]);
  // Back button: pauses a race like Escape; in the garage it sends the app to the background.
  el('body').dispatchEvent = event => sandbox.__fireWindow(event.type, { ...event, repeat: false, target: el('body'), preventDefault() {} });
  listeners.backButton(); step(.1);
  assert.equal(el('pause-screen').classList.contains('hidden'), false, 'paused');
  key('Escape', 'keyup'); el('quit').fire('click'); listeners.backButton();
  assert.deepEqual(calls.splice(0), [['minimize']]);
});
