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
