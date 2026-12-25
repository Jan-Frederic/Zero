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
