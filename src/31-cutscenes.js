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
  );
