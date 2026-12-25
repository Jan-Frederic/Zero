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
