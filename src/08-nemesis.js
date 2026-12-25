  // ==== Named nemesis rivals (data is used by the voice clip list).
  const NEMESES = [
    { id: 'vex', name: 'VEX', title: 'THE VIPER QUEEN', color: '#ff2a8a', dark: '#4a0420' },
    { id: 'kronos', name: 'KRONOS', title: 'THE IRON TITAN', color: '#ffb347', dark: '#4a2a04' },
    { id: 'null9', name: 'NULL-9', title: 'THE ROGUE AI', color: '#7dfcff', dark: '#06343a' },
    { id: 'blaze', name: 'BLAZE', title: 'THE SHOW-OFF', color: '#ff5a1c', dark: '#3a0e02' },
  ];
  // ---- Rival radio: the nemeses talk to you over the radio (a panel with their name and a voice line): at the start,
  // when they overtake you or you overtake them, on the final lap, when they hit you and a last curse when they go down.
  const RADIO_LINES = {
    vex: { feud: 'You again? This time it is personal.', start: 'Vex here. Try to keep up, rookie.', pass: 'Too slow! See you at the finish.', passed: 'Enjoy the lead while it lasts!', last: 'Last lap. Say goodbye to your shield.', taunt: 'Vex here. You are going down, rookie!', down: 'Impossible! Vex is out!' },
    kronos: { feud: 'Kronos remembers. Kronos repays.', start: 'Kronos is on the grid. Tremble.', pass: 'Out of my way, insect!', passed: 'Kronos lets you pass. For now.', last: 'Final lap. Kronos never loses twice.', taunt: 'Kronos owns this track!', down: 'Kronos will return!' },
    null9: { feud: 'Grudge protocol loaded. Target: you.', start: 'Null nine online. Calculating your defeat.', pass: 'Overtake complete. Efficiency one hundred percent.', passed: 'Error. Recalculating.', last: 'Final lap. Probability of your victory: zero.', taunt: 'Null nine. Target acquired.', down: 'Null nine. Offline.' },
    blaze: { feud: 'Rematch! The cameras want a rematch!', start: 'Cameras on me, baby!', pass: 'Woo! Did you see that move?', passed: 'Hey! That was my spotlight!', last: 'Last lap! Time for the big finale!', taunt: 'Ha! Eat my exhaust!', down: 'Noooo, my beautiful ship!' },
  };
  const RADIO_KINDS = ['start', 'pass', 'passed', 'last', 'feud'];
  let radioUntil = 0, radioAt = -99;
  function rivalRadio(r, kind, force = false) {
    const n = r && r.nemesis, line = n && RADIO_LINES[n.id][kind];
    if (!line || (!force && time - radioAt < 7)) return false;
    radioAt = time; radioUntil = time + 3.6;
    const box = $('radio');
    if (box) {
      if (box.style && box.style.setProperty) box.style.setProperty('--radio', n.color); $('radio-icon').textContent = kind === 'feud' ? '⚔' : '📻'; $('radio-name').textContent = kind === 'feud' ? `⚔ FEUD  ·  ${n.name}` : `☠ ${n.name}  ·  ${n.title}`; $('radio-text').textContent = line.toUpperCase();
      box.classList.remove('hidden'); box.classList.toggle('radio-down', kind === 'down');
    }
    playNoiseBurst(.18, .05, 2400, 800); robotSay(line, kind === 'taunt' || kind === 'down' ? `${kind}-${n.id}` : `radio-${kind}-${n.id}`);
    return true;
  }
  function updateRadio() { if (radioUntil && time > radioUntil) hideRadio(); }
  function hideRadio() { radioUntil = 0; const box = $('radio'); if (box) box.classList.add('hidden'); }
  // Overtakes: a nemesis close by that changes sides with you comments on it.
  function radioOvertakes() {
    const p = distance + 1050;
    for (const r of rivals) {
      if (!r.nemesis || !r.alive) continue;
      const ahead = r.distance > p;
      if (r.radioAhead !== undefined && ahead !== r.radioAhead && Math.abs(r.distance - p) < 3000 && time - (r.radioOvertakeAt || 0) > 12) { r.radioOvertakeAt = time; rivalRadio(r, ahead ? 'pass' : 'passed'); }
      r.radioAhead = ahead;
    }
  }
  const closestNemesis = () => rivals.filter(r => r.nemesis && r.alive).sort((a, b) => Math.abs(a.distance - distance) - Math.abs(b.distance - distance))[0];
  function nemesisTaunt(r) {
    if (time - (r.tauntAt || 0) < 8) return; r.tauntAt = time;
    if (!rivalRadio(r, 'taunt')) showCallout(`${r.nemesis.name}: “${RADIO_LINES[r.nemesis.id].taunt.toUpperCase()}”`, r.nemesis.color);
  }
