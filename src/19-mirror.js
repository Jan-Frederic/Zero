  // ==== Mirror circuits: every circuit has a mirrored twin (the MIRROR mutator, or New Game+, which mirrors too). The
  // twin keeps its own lap record and its own medal: 🥉 for a top-10 finish, 🥈 for the podium, 🥇 for the win. The garage
  // shows the medal and record under the circuit and switches between the two with one tap.
  const MIRROR_MEDALS = ['', '🥉', '🥈', '🥇'], MIRROR_NAMES = ['', 'BRONZE', 'SILVER', 'GOLD'];
  const mirrored = () => mutator('mirror') || mutator('ngplus');
  const mirrorEligible = () => !trialRun && !licTest && !tourRun && !customRun && !survival && !cpRun && !escapeRun;
  const mirrorMedal = i => (profile.mirror && profile.mirror[i]) || 0;
  function mirrorBest(i) { try { return Number(localStorage.getItem(trackBestKey(i) + '-mirror')) || 0; } catch { return 0; } }
  // At the finish of a mirrored race: the medal for the rank (kept if better than before).
  function mirrorFinish(rank) {
    if (!mirrored() || !mirrorEligible()) return '';
    const medal = rank === 1 ? 3 : rank <= 3 ? 2 : rank <= 10 ? 1 : 0, before = mirrorMedal(trackIndex);
    if (medal <= before) return medal ? `⇋ MIRROR MEDAL: ${MIRROR_MEDALS[before]} ${MIRROR_NAMES[before]}` : '';
    (profile.mirror = profile.mirror || {})[trackIndex] = medal;
    if (tracks.filter((_, i) => mirrorMedal(i) === 3).length >= 3) unlockAchievement('glass');
    saveProfile(); return `⇋ NEW MIRROR MEDAL: ${MIRROR_MEDALS[medal]} ${MIRROR_NAMES[medal]}`;
  }
  function renderMirror() {
    const btn = $('mirror-info'); if (!btn) return;
    const on = mirrored(), medal = mirrorMedal(trackIndex), best = mirrorBest(trackIndex);
    btn.innerHTML = `<b>${on ? '⇋ MIRROR CIRCUIT ON' : '⇋ MIRROR CIRCUIT'}</b><span>${medal ? `${MIRROR_MEDALS[medal]} ${MIRROR_NAMES[medal]}` : 'NO MEDAL YET'}</span><span>${best ? `BEST ${formatTime(best)}` : 'BEST — —:—'}</span>`;
    btn.classList.toggle('selected', on); btn.classList.toggle('hidden', trackIndex >= profile.unlocked);
    document.body.classList.toggle('mirror-on', on);
  }
  $('mirror-info').addEventListener('click', () => { if (!mutator('ngplus')) toggleMutator('mirror'); renderMirror(); });
