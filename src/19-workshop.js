  // ==== Workshop: put the ship together from parts (wings, engine, cockpit, weapon; the table is in 02-profile.js).
  // Every part shows on the ship (drawn on top of it by drawShip) and changes some stats. Parts cost credits or unlock
  // at a pilot level; owned parts can be swapped freely. The preview copies the garage ship from the main canvas.
  const SLOT_NAMES = { wings: 'WINGS', engine: 'ENGINE', cockpit: 'COCKPIT', weapon: 'WEAPON' };
  let menuShipBox = null; // where the garage draws the player's ship (set by the renderer)
  const partKey = (slot, id) => `${slot}:${id}`;
  function partOwned(slot, p) { return !p.cost && !p.level || (profile.parts && profile.parts.owned || []).includes(partKey(slot, p.id)) || (!!p.level && (profile.level || 1) >= p.level); }
  // The stats of a part as a short line, good ones first.
  function partInfo(p) {
    const out = []; // [text, good]
    const pct = (v, label, lowerIsBetter = false) => { const d = Math.round((v - 1) * 100); out.push([`${d > 0 ? '+' : ''}${d}% ${label}`, lowerIsBetter ? d < 0 : d > 0]); };
    if (p.top) pct(p.top, 'TOP SPEED'); if (p.handling) pct(p.handling, 'HANDLING'); if (p.drift) pct(p.drift, 'DRIFT BOOST');
    if (p.drain) pct(p.drain, 'BOOST DRAIN', true); if (p.damage) pct(p.damage, 'DAMAGE', true); if (p.magnet) pct(p.magnet, 'MAGNET REACH'); if (p.aim) pct(p.aim, 'AIM CONE');
    if (p.laserCap) out.push([`${p.laserCap > 0 ? '+' : ''}${p.laserCap} LASER CELLS`, p.laserCap > 0]); if (p.laserDmg) out.push(['2× LASER DAMAGE', true]);
    return out.length ? out.sort((a, b) => Number(b[1]) - Number(a[1])).map(x => x[0]).join('  ·  ') : 'BALANCED';
  }
  function pickPart(slot, id) {
    const p = PARTS[slot].find(x => x.id === id); if (!p) return;
    profile.parts = profile.parts || { owned: [] }; profile.parts.owned = profile.parts.owned || [];
    if (!partOwned(slot, p)) {
      if (!p.cost || profile.credits < p.cost) { playToneSweep(220, 120, .2, 'square', .04); return; }
      profile.credits -= p.cost; profile.parts.owned.push(partKey(slot, p.id)); playToneSweep(500, 1200, .25, 'triangle', .05);
    }
    profile.parts[slot] = p.id;
    if (PART_SLOTS.every(s => partOf(s) !== PARTS[s][0])) unlockAchievement('gearhead');
    saveProfile(); renderWorkshop(); if (typeof renderShop === 'function') renderShop();
  }
  function renderWorkshop() {
    const list = $('workshop-list'); if (!list) return;
    $('workshop-credits').textContent = `${profile.credits} CR`;
    list.innerHTML = PART_SLOTS.map(slot => `<div class="workshop-slot"><h3>${SLOT_NAMES[slot]}</h3><div class="workshop-parts">${PARTS[slot].map(p => {
      const owned = partOwned(slot, p), on = partOf(slot) === p, price = owned ? (on ? '✓ EQUIPPED' : 'OWNED') : p.cost ? `${p.cost} CR` : `🔒 LEVEL ${p.level}`;
      const can = owned || (p.cost && profile.credits >= p.cost);
      return `<button type="button" class="workshop-part${on ? ' selected' : ''}${owned ? '' : ' locked'}" data-slot="${slot}" data-part="${p.id}"${can ? '' : ' disabled'}><b>${p.name}</b><small>${partInfo(p)}</small><em>${price}</em></button>`;
    }).join('')}</div></div>`).join('');
  }
  // Copy the garage ship into the preview canvas while the workshop is open.
  function workshopPreview() {
    const screen = $('workshop-screen'); if (!screen || screen.classList.contains('hidden')) return;
    const pv = /** @type {HTMLCanvasElement} */ ($('workshop-preview')), pc = pv.getContext && pv.getContext('2d');
    if (pc && menuShipBox) {
      const { x, y, s } = menuShipBox, sx = (x - s * 1.25) * dpr, sy = (y - s * 1.05) * dpr, sw = s * 2.5 * dpr, sh = s * 2.1 * dpr;
      pc.fillStyle = '#07071a'; pc.fillRect(0, 0, pv.width, pv.height);
      try { pc.drawImage(canvas, sx, sy, sw, sh, 0, 0, pv.width, pv.height); } catch { /* canvas not ready */ }
    }
    requestAnimationFrame(workshopPreview);
  }
  // The parts on the ship, in the ship's own coordinates (drawShip: 100 units across, nose at -81).
  function drawShipParts(color, dark) {
    const w = partOf('wings').id, e = partOf('engine').id, c = partOf('cockpit').id, g = partOf('weapon').id;
    for (const s of [-1, 1]) {
      if (w === 'swept') polygon([[s * 84, -1], [s * 116, -26], [s * 104, 4], [s * 96, 22]], color, dark, 1.5);
      if (w === 'delta') polygon([[s * 47, 17], [s * 96, 22], [s * 118, 34], [s * 40, 30]], dark, color, 1.5);
      if (w === 'canard') polygon([[s * 20, -52], [s * 46, -62], [s * 40, -50], [s * 24, -40]], color, '#ffffff', 1);
      if (e === 'twin') { polygon([[s * 24, 22], [s * 34, 22], [s * 33, 36], [s * 25, 36]], '#2a2a44', color, 1); const f = 24 + Math.sin(time * 40 + s) * 6 + (boosting ? 30 : 0); polygon([[s * 25, 36], [s * 33, 36], [s * 29, 36 + f]], '#9fe8ffcc'); }
      if (e === 'ion') { ctx.strokeStyle = '#4dd2ff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(s * 51, 8, 13, 5, 0, 0, TAU); ctx.stroke(); }
      if (g === 'twin') { line(s * 44, -18, s * 44, -50, '#d9e4f2', 4); line(s * 44, -50, s * 44, -56, '#ff5a8a', 3); }
      if (g === 'scatter') line(s * 3, -78, s * 14, -96, '#ffd35a', 3);
    }
    if (e === 'fusion') { ctx.save(); ctx.shadowColor = '#ff9a2a'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, 20, 7 + Math.sin(time * 12) * 1.5, 0, TAU); ctx.fill(); ctx.restore(); }
    if (c === 'armored') polygon([[0, -56], [-17, -28], [-15, -2], [15, -2], [17, -28]], '#5b6070', '#cfd6e4', 1.5);
    if (c === 'scanner') { polygon([[0, -54], [-15, -28], [-13, -4], [13, -4], [15, -28]], '#0d3a2a', '#3dffa6', 1.5); line(0, -54, 0, -70, '#3dffa6', 1.5); ctx.fillStyle = '#3dffa6'; ctx.beginPath(); ctx.arc(0, -71, 2.5 + Math.sin(time * 6), 0, TAU); ctx.fill(); }
    if (c === 'racing') polygon([[0, -54], [-15, -28], [-13, -4], [13, -4], [15, -28]], '#3a2a04', '#ffd35a', 1.5);
    if (g === 'rail') { line(0, -80, 0, -104, '#d9e4f2', 4); line(0, -104, 0, -110, '#4dd2ff', 3); }
    if (g === 'scatter') line(0, -81, 0, -98, '#ffd35a', 3);
  }
  $('open-workshop').addEventListener('click', () => { renderWorkshop(); openDialog('workshop-screen'); requestAnimationFrame(workshopPreview); });
  $('workshop-list').addEventListener('click', e => { const n = /** @type {HTMLElement} */ (e.target).closest?.('[data-part]'); if (n) pickPart(n.getAttribute('data-slot'), n.getAttribute('data-part')); });
