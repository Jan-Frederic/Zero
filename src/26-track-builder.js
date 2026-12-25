  // ==== Track builder: paint pieces into 12 slots, see the shape, race it, share it as a link (the layout is in the link).
  let builderPick = '1';
  const CUSTOM_KEY = 'morbid-custom-track';
  function builderTrack() {
    if (!customTrack) { try { customTrack = decodeTrack(localStorage.getItem(CUSTOM_KEY)); } catch { customTrack = null; } }
    if (!customTrack) customTrack = { theme: Math.max(0, Math.min(trackIndex, (profile.unlocked || 1) - 1)), slots: normaliseSlots('0120375a-640') };
    return customTrack;
  }
  function saveBuilder() { try { localStorage.setItem(CUSTOM_KEY, encodeTrack(builderTrack())); } catch { /* private mode */ } }
  function paintSlot(i, id) {
    const c = builderTrack(), chars = c.slots.split('');
    if (i < 0 || i >= BUILDER_SLOTS) return false;
    if (chars[i] === '-') i--; // painting over the second half of a two-slot piece replaces the whole piece
    if (pieceById(chars[i]).special === 2) chars[i + 1] = '0';
    if (pieceById(id).special === 2 && chars[i + 1] && pieceById(chars[i + 1]).special === 2) chars[i + 2] = '0';
    if (pieceById(id).once) chars.forEach((x, j) => { if (x === id) { chars[j] = '0'; if (chars[j + 1] === '-') chars[j + 1] = '0'; } });
    chars[i] = id; if (pieceById(id).special === 2 && i + 1 < BUILDER_SLOTS) chars[i + 1] = '-';
    const before = c.slots; c.slots = normaliseSlots(chars.join('')); saveBuilder(); renderBuilder();
    if (c.slots[i] !== id) builderNote(i === 0 ? 'THE START NEEDS A PLAIN PIECE' : 'NO ROOM FOR THAT PIECE HERE');
    return c.slots !== before;
  }
  function randomTrack() {
    const pool = '11223344556677889a', chars = ['0'];
    for (let i = 1; i < BUILDER_SLOTS; i++) chars.push(pool[Math.floor(Math.random() * pool.length)]);
    builderTrack().slots = normaliseSlots(chars.join('')); saveBuilder(); renderBuilder(); builderNote('');
  }
  function builderNote(text) { $('builder-note').textContent = text; }
  function renderBuilder() {
    const c = builderTrack(), slots = c.slots.split('');
    $('builder-theme').textContent = tracks[c.theme].name;
    $('builder-slots').innerHTML = slots.map((id, i) => {
      const p = pieceById(id === '-' ? slots[i - 1] : id), cont = id === '-';
      return `<button class="builder-slot${p.special ? ' special' : ''}${cont ? ' cont' : ''}" type="button" data-slot="${i}"><small>${i + 1}</small><i>${cont ? '↳' : p.icon}</i><span>${p.name}</span></button>`;
    }).join('');
    $('builder-pieces').innerHTML = PIECES.map(p => `<button class="builder-piece${p.id === builderPick ? ' selected' : ''}" type="button" data-piece="${p.id}"><i>${p.icon}</i><span>${p.name}</span></button>`).join('');
    drawBuilderMap();
  }
  // The preview: the circuit seen from above (heading integrated along the curves); tubes, looping and forks marked.
  function drawBuilderMap() {
    const cv = $('builder-map'); if (!cv || typeof cv.getContext !== 'function') return;
    const g = cv.getContext('2d'); if (!g || typeof g.beginPath !== 'function') return;
    const c = builderTrack(), shape = customShape(c.slots, 1, 1), pts = [];
    let x = 0, y = 0, a = -Math.PI / 2;
    for (let i = 0; i < COUNT; i += 3) { pts.push([x, y, c.slots[Math.floor(i / SLOT_LEN)], i]); a += shape.curve[i] * 3 * TAU * .6 / SLOT_LEN; x += Math.cos(a); y += Math.sin(a); }
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), w = cv.width, h = cv.height;
    const sc = Math.min((w - 40) / Math.max(1, Math.max(...xs) - Math.min(...xs)), (h - 40) / Math.max(1, Math.max(...ys) - Math.min(...ys)));
    const ox = w / 2 - (Math.max(...xs) + Math.min(...xs)) / 2 * sc, oy = h / 2 - (Math.max(...ys) + Math.min(...ys)) / 2 * sc, P = p => [ox + p[0] * sc, oy + p[1] * sc];
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      const id = pts[i][2] === '-' ? c.slots[Math.floor(pts[i][3] / SLOT_LEN) - 1] : pts[i][2], [x0, y0] = P(pts[i - 1]), [x1, y1] = P(pts[i]);
      const tube = id === '7' || id === '8', fork = id === 'a', loop = id === '9';
      g.strokeStyle = tube ? (id === '8' ? '#ff4eb8' : '#4df8ff') : fork ? '#ffd23f' : loop ? '#ddff46' : '#e6e0f5'; g.lineWidth = tube ? 9 : 5;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    const at = i => P(pts[Math.floor(i / 3)]);
    [...c.slots].forEach((id, i) => {
      if (id === '9') { const [lx, ly] = at(i * SLOT_LEN + 60); g.strokeStyle = '#ddff46'; g.lineWidth = 4; g.beginPath(); g.arc(lx, ly, 12, 0, TAU); g.stroke(); }
      if (id === 'a') { const [fx, fy] = at(i * SLOT_LEN + 100); g.fillStyle = '#ffd23f'; g.font = 'bold 16px monospace'; g.fillText('Y', fx + 8, fy - 8); }
    });
    const [sx, sy] = P(pts[0]); g.fillStyle = '#ffffff'; g.fillRect(sx - 8, sy - 3, 16, 6); g.fillStyle = '#16131f'; g.fillRect(sx - 8, sy - 3, 4, 3); g.fillRect(sx, sy - 3, 4, 3); g.fillRect(sx - 4, sy, 4, 3); g.fillRect(sx + 4, sy, 4, 3);
  }
  function openBuilder(note) { builderTrack(); renderBuilder(); builderNote(note || ''); openDialog('builder-screen'); }
  function raceCustom() {
    const c = builderTrack(); closeDialogs();
    customRun = true; trackIndex = c.theme; selectTrack(0); startRace();
  }
  function builderLink() {
    const base = typeof location === 'object' && location ? `${location.origin}${location.pathname}` : '';
    return `${base}#track=${encodeTrack(builderTrack())}`;
  }
  async function shareTrack() {
    const url = builderLink();
    try {
      if (navigator.share) { await navigator.share({ title: 'Morbid Racers track', text: 'Race my track!', url }); builderNote('TRACK SHARED'); return; }
      await navigator.clipboard.writeText(url); builderNote('LINK COPIED — SEND IT TO A FRIEND');
    } catch { builderNote(url); }
  }
  $('open-builder').addEventListener('click', () => openBuilder());
  $('builder-slots').addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('[data-slot]') : null; if (b) { paintSlot(Number(b.dataset.slot), builderPick); soundEffect(520, .05); } });
  $('builder-pieces').addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('[data-piece]') : null; if (b) { builderPick = b.dataset.piece; renderBuilder(); soundEffect(760, .04); } });
  $('builder-prev').addEventListener('click', () => { const c = builderTrack(); c.theme = mod(c.theme - 1, Math.max(1, Math.min(tracks.length, profile.unlocked || 1))); saveBuilder(); renderBuilder(); });
  $('builder-next').addEventListener('click', () => { const c = builderTrack(); c.theme = mod(c.theme + 1, Math.max(1, Math.min(tracks.length, profile.unlocked || 1))); saveBuilder(); renderBuilder(); });
  $('builder-random').addEventListener('click', randomTrack);
  $('builder-clear').addEventListener('click', () => { builderTrack().slots = normaliseSlots(''); saveBuilder(); renderBuilder(); builderNote(''); });
  $('builder-share').addEventListener('click', shareTrack);
  $('builder-race').addEventListener('click', raceCustom);
  // A shared link (…#track=CODE) opens the builder with that track, ready to race, once the garage is free (after the
  // health note and the start-up splash).
  let sharedPending = false;
  function checkSharedTrack() {
    const b = document.body.classList;
    if (mode !== 'menu' || b.contains('dialog-open') || b.contains('welcoming') || b.contains('splash-open')) return;
    sharedPending = false; openBuilder('SHARED TRACK LOADED — RACE IT!');
  }
  function loadSharedTrack() {
    const m = typeof location === 'object' && location && /[#&]track=([0-9a-z-]+)/i.exec(location.hash || '');
    const shared = m && decodeTrack(m[1]);
    if (!shared) return false;
    customTrack = shared; saveBuilder(); sharedPending = true;
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
    return true;
  }
  window.morbidBuilder = { code: () => encodeTrack(builderTrack()), load: code => { const t = decodeTrack(code); if (t) { customTrack = t; saveBuilder(); } return !!t; }, paint: paintSlot, race: raceCustom, open: openBuilder, link: builderLink };
  loadSharedTrack();
