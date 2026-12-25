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
