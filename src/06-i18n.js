  // ==== English → German translation (DOM and canvas text).
  // ---- Language: English (source text) or German. DOM text is swapped by a MutationObserver, canvas text in fillText,
  // so game code keeps writing English. Exact phrases first, then patterns for text with numbers, then " / " and " · " pieces.
  const DE = {
    // Home, modes, garage
    'ANTI-GRAVITY RACING SYSTEM': 'ANTI-GRAVITATIONS-RENNSYSTEM', 'THE FUTURE HAS NO SPEED LIMIT': 'DIE ZUKUNFT KENNT KEIN TEMPOLIMIT',
    'Zero gravity. Full throttle.': 'Null Schwerkraft. Vollgas.', 'Leave the ordinary in another dimension.': 'Lass das Gewöhnliche in einer anderen Dimension zurück.',
    'ENTER THE RACE': 'ZUM RENNEN', 'MUSIC': 'MUSIK', 'ENTER': 'ENTER', 'TO LAUNCH': 'ZUM STARTEN', 'TAP TO LAUNCH': 'TIPPEN ZUM STARTEN', 'LOCKED CIRCUIT': 'STRECKE GESPERRT',
    'GAME MODE': 'SPIELMODUS', '🏁 GRAND PRIX': '🏁 GRAND PRIX', '⏱ TIME TRIAL': '⏱ ZEITFAHREN', '☣ ENDLESS': '☣ ENDLOS', 'TIME TRIAL': 'ZEITFAHREN', 'GRAND PRIX': 'GRAND PRIX',
    'YOUR MACHINE': 'DEIN GLEITER', 'SELECT LEVEL': 'STRECKE WÄHLEN', 'CLASS': 'KLASSE', 'DISTANCE': 'DISTANZ', 'DIFFICULTY': 'SCHWIERIGKEIT',
    'BALANCED / PRECISION HANDLING': 'AUSGEWOGEN / PRÄZISES HANDLING', 'AGGRESSIVE / HIGH TOP SPEED': 'AGGRESSIV / HOHE SPITZE', 'AGILE / EXTENDED OVERDRIVE': 'WENDIG / LANGER OVERDRIVE',
    'THE ELECTRIC METROPOLIS': 'DIE ELEKTRISCHE METROPOLE', 'BURN THROUGH THE AFTERGLOW': 'BRENN DURCH DAS ABENDROT', 'DIVE INTO THE ULTRAVIOLET': 'TAUCH INS ULTRAVIOLETT',
    'THREAD THE FRACTURED SKYLINE': 'DURCH DIE ZERBROCHENE SKYLINE', 'LOW GRIP / ZERO MARGIN': 'WENIG GRIP / NULL SPIELRAUM', 'RIDE THE GRAVITY SHEAR': 'REITE DIE SCHWERKRAFTSCHERE',
    'LASER GATES / NO BRAKES': 'LASERTORE / KEINE BREMSEN', 'THE FINAL IMPOSSIBLE LINE': 'DIE LETZTE UNMÖGLICHE LINIE',
    'SANDSTORM / CROSSWIND / MIRAGES': 'SANDSTURM / SEITENWIND / FATA MORGANA', 'NORTHERN LIGHTS / BLACK ICE': 'NORDLICHTER / BLITZEIS', 'MOLTEN STEEL / EMBER RAIN': 'FLÜSSIGER STAHL / GLUTREGEN',
    'THE LONGEST LAP IN THE SYSTEM': 'DIE LÄNGSTE RUNDE IM SYSTEM', 'CROSSWIND ≫': 'SEITENWIND ≫', '≪ CROSSWIND': '≪ SEITENWIND',
    'PIT LANE AHEAD  /  KEEP RIGHT FOR REPAIRS': 'BOXENGASSE VORAUS  /  RECHTS HALTEN ZUM REPARIEREN', 'REPAIR DRONE': 'REPARATURDROHNE', 'FLIES ALONGSIDE AND PATCHES YOUR HULL': 'FLIEGT NEBEN DIR UND FLICKT DEINE HÜLLE',
    'PIT CREW': 'BOXENCREW', 'Get 50% shield back in one pit stop.': 'Hol dir bei einem Boxenstopp 50% Schild zurück.', 'PIT ▸ REPAIRS': 'BOX ▸ REPARATUR', 'PIT': 'BOX',
    'SAND WORM!  DODGE THE MARKED LANE  /  SHOOT ITS MOUTH': 'SANDWURM!  WEICH DER MARKIERTEN SPUR AUS  /  SCHIESS IHM INS MAUL',
    'ICE KRAKEN!  AVOID THE ICE  /  SHOOT THE EYE IN THE CENTRE': 'EIS-KRAKE!  MEIDE DAS EIS  /  SCHIESS AUF DAS AUGE IN DER MITTE',
    'LAVA GOLEM!  DODGE THE BOULDERS  /  SHOOT ITS CORE': 'LAVA-GOLEM!  WEICH DEN BROCKEN AUS  /  SCHIESS AUF SEINEN KERN',
    'COMET SWARM!  DODGE THE IMPACTS  /  SHOOT THE CORE COMET': 'KOMETENSCHWARM!  WEICH DEN EINSCHLÄGEN AUS  /  SCHIESS AUF DEN KERNKOMETEN',
    'SAND WORM': 'SANDWURM', 'ICE KRAKEN': 'EIS-KRAKE', 'LAVA GOLEM': 'LAVA-GOLEM', 'COMET SWARM': 'KOMETENSCHWARM',
    'BEAST TAMER': 'BESTIENBÄNDIGER', 'Defeat the boss of each of the four long circuits.': 'Besiege den Boss jeder der vier langen Strecken.',
    'GLASS DESERT': 'GLASWÜSTE', 'POLAR NIGHT': 'POLARNACHT', 'THE FORGE': 'DIE SCHMIEDE', 'STARLINE': 'STERNENBAHN',
    'The deep spits you out into a desert of melted glass. The saucers hide in the dust.': 'Die Tiefe spuckt dich in eine Wüste aus geschmolzenem Glas. Die Untertassen verstecken sich im Staub.',
    'Sandstorms blow across the track. Lean into the wind or it throws you off the line.': 'Sandstürme fegen über die Strecke. Lehn dich in den Wind, sonst wirft er dich von der Linie.',
    'Out here the laps are long. Only the patient ones reach the mirage at the end.': 'Hier draußen sind die Runden lang. Nur die Geduldigen erreichen die Fata Morgana am Ende.',
    'At the top of the world the sky is on fire — green, violet, silent.': 'Am Dach der Welt brennt der Himmel — grün, violett, lautlos.',
    'Black ice. Your ship slides like a puck. Brake early, steer softly.': 'Blitzeis. Dein Schiff rutscht wie ein Puck. Früh bremsen, sanft lenken.',
    'Under the northern lights the aliens are listening. Something big is coming.': 'Unter den Nordlichtern lauschen die Aliens. Etwas Großes kommt.',
    'Deep inside the planet the aliens forge their war fleet in rivers of steel.': 'Tief im Planeten schmieden die Aliens ihre Kriegsflotte in Flüssen aus Stahl.',
    'Embers rain down, laser gates hum. Every lap is hotter than the last.': 'Glut regnet herab, Lasertore summen. Jede Runde ist heißer als die letzte.',
    'Win here and their factory goes cold. They will not forget your name.': 'Gewinn hier und ihre Fabrik erkaltet. Deinen Namen vergessen sie nie.',
    'The last road is not on any planet. It circles the whole system.': 'Die letzte Straße liegt auf keinem Planeten. Sie umkreist das ganze System.',
    'The longest lap ever raced. Thirty pilots, one starline, no way back.': 'Die längste Runde, die je gefahren wurde. Dreißig Piloten, eine Sternenbahn, kein Zurück.',
    'Finish first and the stars will know who rules the race.': 'Werde Erster und die Sterne wissen, wer das Rennen regiert.',
    '📅 DAILY CHALLENGE': '📅 TAGES-CHALLENGE', 'DAILY CHALLENGE': 'TAGES-CHALLENGE', 'GO ›': 'LOS ›', 'COME BACK TOMORROW': 'KOMM MORGEN WIEDER',
    '📊 STATS': '📊 STATISTIK', '⚙ SETTINGS': '⚙ EINSTELLUNGEN', '☰ CHANGELOG': '☰ NEUIGKEITEN', 'LIVE CIRCUIT FEED': 'LIVE-STRECKENBILD',
    'NO RIVALS, NO UFOS': 'KEINE RIVALEN, KEINE UFOS',
    // HUD
    'POSITION': 'PLATZ', 'LIVES': 'LEBEN', 'LIFE': 'LEBEN', 'LAP': 'RUNDE', 'PAUSE': 'PAUSE', 'CIRCUIT TELEMETRY': 'STRECKEN-TELEMETRIE', '✦ HYPERDRIVE': '✦ HYPERANTRIEB',
    'ANTI-GRAVITY DRIVE ONLINE': 'ANTI-GRAVITATIONSANTRIEB AKTIV', 'LOW ENERGY / RECHARGING': 'WENIG ENERGIE / LÄDT', 'HULL SHIELD': 'RUMPFSCHILD', 'BOOST ENERGY': 'BOOST-ENERGIE',
    'LASER CELLS': 'LASERZELLEN', 'UFO KILLS → MOTHERSHIP': 'UFO-ABSCHÜSSE → MUTTERSCHIFF', 'SPACE': 'LEER', 'BOOST': 'BOOST', 'LASER': 'LASER', '↟ CYAN PADS': '↟ CYAN-PADS',
    'TUTORIAL': 'TUTORIAL', 'SKIP ›': 'ÜBERSPRINGEN ›', 'DRAG ◀ ▶': 'ZIEHEN ◀ ▶', 'TILT ◀ ▶': 'KIPPEN ◀ ▶', 'STEER': 'LENKEN', 'SLIDE ▲': 'WISCHEN ▲', 'SLIDE ▼': 'WISCHEN ▼',
    'BRAKE': 'BREMSE', 'TAP': 'TIPPEN', 'ACCELERATE': 'GAS', 'ESC': 'ESC', 'BEST — —:—': 'BESTZEIT — —:—',
    // Health warning
    '⚠ PLEASE READ BEFORE PLAYING': '⚠ BITTE VOR DEM SPIELEN LESEN', 'HEALTH WARNING': 'GESUNDHEITSHINWEIS', 'Photosensitive seizures.': 'Lichtempfindliche Anfälle.',
    'This game contains flashing lights, rapidly changing colours, strobe-like explosions and fast-moving patterns. A very small percentage of people may experience seizures or blackouts when exposed to such images, even without any history of epilepsy.':
      'Dieses Spiel enthält Blitzlichter, schnell wechselnde Farben, stroboskopartige Explosionen und schnelle Muster. Bei einem sehr kleinen Teil der Menschen können solche Bilder Anfälle oder Bewusstseinsverlust auslösen, auch ohne bekannte Epilepsie.',
    'Stop playing immediately and consult a doctor': 'Hör sofort auf zu spielen und suche einen Arzt auf,',
    'if you or anyone watching experiences dizziness, altered vision, eye or muscle twitching, disorientation, involuntary movements or convulsions. Parents should supervise children while they play.':
      'wenn du oder jemand, der zusieht, Schwindel, Sehstörungen, Augen- oder Muskelzucken, Orientierungslosigkeit, unwillkürliche Bewegungen oder Krämpfe bemerkt. Eltern sollten Kinder beim Spielen beaufsichtigen.',
    'Play safely:': 'Sicher spielen:',
    'sit at a distance from the screen, play in a well-lit room, take a 10–15 minute break every hour and do not play when tired. Motion steering (gyro) and the speed effects can cause motion sickness — switch to touch steering in Settings if you feel unwell. Keep the volume at a comfortable level, especially with headphones.':
      'halte Abstand zum Bildschirm, spiele in einem hellen Raum, mach jede Stunde 10–15 Minuten Pause und spiele nicht, wenn du müde bist. Bewegungssteuerung (Gyro) und die Geschwindigkeitseffekte können Übelkeit verursachen — wechsle in den Einstellungen zur Touch-Steuerung, wenn dir unwohl ist. Halte die Lautstärke angenehm, besonders mit Kopfhörern.',
    'I UNDERSTAND': 'VERSTANDEN',
    // Shop, paints, trophies, stats
    'GARAGE / SHIP UPGRADES': 'GARAGE / SCHIFFS-UPGRADES', 'UPGRADES': 'UPGRADES', 'CREDITS': 'CREDITS',
    'Earn credits for finishing positions, podiums, rival and UFO kills, motherships and bosses.': 'Credits gibt es für Platzierungen, Podien, Abschüsse von Rivalen und UFOs, Mutterschiffe und Bosse.',
    '🛡 HULL ARMOR': '🛡 RUMPFPANZER', '◎ LASER BANK': '◎ LASERSPEICHER', 'ϟ BOOST CORE': 'ϟ BOOST-KERN', 'MAX': 'MAX',
    'PAINT SHOP': 'LACKIEREREI', 'Change the look of your ship. Trophy paint jobs unlock with the named trophy.': 'Ändere das Aussehen deines Schiffs. Trophäen-Lackierungen schaltest du mit der genannten Trophäe frei.',
    'FACTORY': 'WERKSLACK', 'EQUIPPED': 'AUSGERÜSTET', 'STEALTH': 'TARNKAPPE', 'CHROME': 'CHROM', 'HOT RODS': 'FLAMMEN', 'RACING STRIPES': 'RENNSTREIFEN', '24K GOLD': '24K GOLD',
    'NEON KITTY': 'NEON-KÄTZCHEN', 'HYPER RAINBOW': 'HYPER-REGENBOGEN', 'BACK TO THE GARAGE': 'ZURÜCK IN DIE GARAGE',
    'HALL OF FAME': 'RUHMESHALLE', 'TROPHIES': 'TROPHÄEN', 'UNLOCKED': 'FREIGESCHALTET', 'ACHIEVEMENT UNLOCKED': 'ERFOLG FREIGESCHALTET',
    'Finish your first race.': 'Beende dein erstes Rennen.', 'Fly through every ring of the sky jump.': 'Flieg bei der Schanze durch alle Ringe.',
    'FORK AHEAD  /  LEFT: CORKSCREW  ·  RIGHT: SKY JUMP': 'GABELUNG  /  LINKS: KORKENZIEHER  ·  RECHTS: SCHANZE', 'SKY JUMP!  HIT THE RAMP AT FULL SPEED': 'SCHANZE!  VOLLGAS AUF DIE RAMPE',
    'SKY JUMP!  FLY THROUGH THE RINGS': 'SCHANZE!  FLIEG DURCH DIE RINGE', 'ALL RINGS!  +20 BOOST': 'ALLE RINGE!  +20 BOOST', 'CORKSCREW': 'KORKENZIEHER', 'SKY JUMP': 'SCHANZE',
    "UNSTABLE BRIDGE  /  DON'T SLOW DOWN!": 'BRÜCKE INSTABIL  /  NICHT LANGSAMER WERDEN!', 'GIANT MECH!  DODGE ITS FIST  /  SHOOT THE RAISED ARM': 'RIESEN-MECH!  WEICH DER FAUST AUS  /  SCHIESS AUF DEN ERHOBENEN ARM',
    'THE MECH STOMPS OFF': 'DER MECH STAMPFT DAVON',
    'BRIDGE': 'BRÜCKE', 'ZERO-G': 'SCHWERELOS', 'PORTALS': 'PORTALE', 'MECH': 'MECH', 'WEEKLY TRACK WON!': 'WOCHENSTRECKE GEWONNEN!', 'WEEKLY WIN': 'WOCHENSIEG', 'TRACK OF THE WEEK': 'STRECKE DER WOCHE', 'Win the weekly track.': 'Gewinne die Wochenstrecke.',
    'THE VIPER QUEEN': 'DIE VIPERNKÖNIGIN', 'THE IRON TITAN': 'DER EISERNE TITAN', 'THE ROGUE AI': 'DIE ABTRÜNNIGE KI', 'THE SHOW-OFF': 'DER ANGEBER',
    '⚡ NEON STORM': '⚡ NEON-STURM', 'LIGHTNING!  GRAZE THE GLOW, AVOID THE CORE': 'BLITZE!  STREIF DAS LEUCHTEN, MEIDE DEN KERN', 'CHARGED!  +25 BOOST  +1 LASER': 'AUFGELADEN!  +25 BOOST  +1 LASER',
    'Get charged by lightning three times in one race.': 'Lass dich in einem Rennen dreimal vom Blitz aufladen.',
    "VEX HERE. TRY TO KEEP UP, ROOKIE.": "HIER IST VEX. VERSUCH MITZUHALTEN, ANFÄNGER.", "TOO SLOW! SEE YOU AT THE FINISH.": "ZU LANGSAM! WIR SEHEN UNS IM ZIEL.", "ENJOY THE LEAD WHILE IT LASTS!": "GENIESS DIE FÜHRUNG, SOLANGE SIE HÄLT!", "LAST LAP. SAY GOODBYE TO YOUR SHIELD.": "LETZTE RUNDE. VERABSCHIEDE DICH VON DEINEM SCHILD.", "VEX HERE. YOU ARE GOING DOWN, ROOKIE!": "HIER IST VEX. DU GEHST UNTER, ANFÄNGER!", "IMPOSSIBLE! VEX IS OUT!": "UNMÖGLICH! VEX IST RAUS!", "KRONOS IS ON THE GRID. TREMBLE.": "KRONOS STEHT AM START. ZITTERE.", "OUT OF MY WAY, INSECT!": "AUS DEM WEG, INSEKT!", "KRONOS LETS YOU PASS. FOR NOW.": "KRONOS LÄSST DICH VORBEI. VORERST.", "FINAL LAP. KRONOS NEVER LOSES TWICE.": "LETZTE RUNDE. KRONOS VERLIERT NIE ZWEIMAL.", "KRONOS OWNS THIS TRACK!": "KRONOS BEHERRSCHT DIESE STRECKE!", "KRONOS WILL RETURN!": "KRONOS WIRD ZURÜCKKEHREN!", "NULL NINE ONLINE. CALCULATING YOUR DEFEAT.": "NULL NEUN ONLINE. BERECHNE DEINE NIEDERLAGE.", "OVERTAKE COMPLETE. EFFICIENCY ONE HUNDRED PERCENT.": "ÜBERHOLEN ABGESCHLOSSEN. EFFIZIENZ HUNDERT PROZENT.", "ERROR. RECALCULATING.": "FEHLER. NEUBERECHNUNG.", "FINAL LAP. PROBABILITY OF YOUR VICTORY: ZERO.": "LETZTE RUNDE. WAHRSCHEINLICHKEIT DEINES SIEGES: NULL.", "NULL NINE. TARGET ACQUIRED.": "NULL NEUN. ZIEL ERFASST.", "NULL NINE. OFFLINE.": "NULL NEUN. OFFLINE.", "CAMERAS ON ME, BABY!": "KAMERAS AUF MICH, BABY!", "WOO! DID YOU SEE THAT MOVE?": "JUHU! HAST DU DEN MOVE GESEHEN?", "HEY! THAT WAS MY SPOTLIGHT!": "HEY! DAS WAR MEIN SCHEINWERFERLICHT!", "LAST LAP! TIME FOR THE BIG FINALE!": "LETZTE RUNDE! ZEIT FÜR DAS GROSSE FINALE!", "HA! EAT MY EXHAUST!": "HA! FRISS MEINE ABGASE!", "NOOOO, MY BEAUTIFUL SHIP!": "NEEEIN, MEIN WUNDERSCHÖNES SCHIFF!",
    'ZERO-G AHEAD  /  ▲▼ TO FLOAT': 'SCHWERELOS-ZONE  /  ▲▼ ZUM SCHWEBEN', 'CLEAN FLIGHT!  +20 BOOST': 'SAUBERER FLUG!  +20 BOOST', 'ASTEROID BLASTED': 'ASTEROID ZERSCHOSSEN',
    'TELEPORTERS  /  ONE OF THEM IS A TRAP': 'TELEPORTER  /  EINER IST EINE FALLE', 'TRAP PORTAL!  THROWN BACK': 'FALLE!  ZURÜCKGEWORFEN', 'WARP!  JUMPED AHEAD': 'WARP!  WEIT NACH VORN',
    'Float through a zero-g zone without touching an asteroid.': 'Schwebe durch eine Schwerelos-Zone, ohne einen Asteroiden zu berühren.', 'MECH ARM BLOWN OFF!': 'MECH-ARM ABGESCHOSSEN!', 'MECH DOWN!': 'MECH ZERSTÖRT!', 'MECH DOWN': 'MECH ZERSTÖRT', 'Bring down the giant mech.': 'Bring den Riesen-Mech zu Fall.',
    '🧱 TRACK BUILDER': '🧱 STRECKEN-BAUKASTEN', 'TRACK BUILDER': 'STRECKEN-BAUKASTEN', 'BUILD · RACE · SHARE': 'BAUEN · FAHREN · TEILEN', 'PICK A PIECE, THEN TAP A SLOT': 'BAUTEIL WÄHLEN, DANN EIN FELD ANTIPPEN',
    '🎲 RANDOM': '🎲 ZUFALL', '⌫ CLEAR': '⌫ LEEREN', '🔗 SHARE LINK': '🔗 LINK TEILEN', 'RACE THIS TRACK': 'DIESE STRECKE FAHREN', 'STRAIGHT': 'GERADE', 'LEFT': 'LINKS', 'RIGHT': 'RECHTS', 'HARD LEFT': 'SCHARF LINKS', 'HARD RIGHT': 'SCHARF RECHTS',
    'S-BEND': 'S-KURVE', 'HILLS': 'HÜGEL', 'TUBE': 'RÖHRE', 'FORK': 'GABELUNG', 'THE START NEEDS A PLAIN PIECE': 'DER START BRAUCHT EIN EINFACHES TEIL', 'NO ROOM FOR THAT PIECE HERE': 'HIER IST KEIN PLATZ FÜR DIESES TEIL',
    'LINK COPIED — SEND IT TO A FRIEND': 'LINK KOPIERT — SCHICK IHN EINEM FREUND', 'TRACK SHARED': 'STRECKE GETEILT', 'SHARED TRACK LOADED — RACE IT!': 'GETEILTE STRECKE GELADEN — FAHR SIE!', 'Finish in the top 3.': 'Komm unter die Top 3.', 'Win a race.': 'Gewinne ein Rennen.',
    'Win a race without losing a life.': 'Gewinne ein Rennen, ohne ein Leben zu verlieren.', 'Pixel-poof 10 cats.': 'Pixel-poffe 10 Katzen.', 'Shoot down 25 UFOs.': 'Schieß 25 UFOs ab.',
    'Destroy 50 rivals.': 'Zerstöre 50 Rivalen.', 'Destroy a mothership.': 'Zerstöre ein Mutterschiff.', 'Fly through a star gate.': 'Flieg durch ein Sternentor.',
    'Collect all four power-up types.': 'Sammle alle vier Power-up-Arten.', 'Defeat the final boss and reach the disco.': 'Besiege den Endboss und erreiche die Disco.',
    'Beat all six bosses of Singularity Run.': 'Besiege alle sechs Bosse von Singularity Run.', 'Buy your first upgrade.': 'Kauf dein erstes Upgrade.',
    'Max out every upgrade.': 'Bau jedes Upgrade voll aus.', 'Unlock every circuit.': 'Schalte jede Strecke frei.', 'Find the secret on the title screen.': 'Finde das Geheimnis auf dem Startbildschirm.',
    'Share a race result.': 'Teile ein Rennergebnis.', 'Destroy all three nemeses in one race.': 'Zerstöre alle drei Erzfeinde in einem Rennen.',
    'PILOT RECORD': 'PILOTENAKTE', 'STATS': 'STATISTIK', 'RACES': 'RENNEN', 'WINS': 'SIEGE', 'PODIUMS': 'PODIEN', 'PLAY TIME': 'SPIELZEIT', 'FAVOURITE': 'LIEBLINGSSTRECKE',
    'RIVALS DESTROYED': 'RIVALEN ZERSTÖRT', 'UFOs SHOT DOWN': 'UFOS ABGESCHOSSEN', 'CATS POPPED': 'KATZEN GEPOFFT', 'BOSSES DEFEATED': 'BOSSE BESIEGT',
    'ENDLESS RECORD': 'ENDLOS-REKORD', 'DAILY STREAK': 'TAGESSERIE', 'MOVE YOUR PROGRESS': 'FORTSCHRITT ÜBERTRAGEN',
    'Export a code on this device and import it on another one — credits, upgrades, paints, trophies, circuits, records and settings come along.':
      'Exportiere auf diesem Gerät einen Code und importiere ihn auf einem anderen — Credits, Upgrades, Lackierungen, Trophäen, Strecken, Rekorde und Einstellungen kommen mit.',
    '⤴ EXPORT CODE': '⤴ CODE EXPORTIEREN', '⤵ IMPORT CODE': '⤵ CODE IMPORTIEREN',
    'CODE COPIED — PASTE IT ON YOUR OTHER DEVICE.': 'CODE KOPIERT — FÜGE IHN AUF DEINEM ANDEREN GERÄT EIN.', 'COPY THE CODE BELOW AND PASTE IT ON YOUR OTHER DEVICE.': 'KOPIERE DEN CODE UNTEN UND FÜGE IHN AUF DEINEM ANDEREN GERÄT EIN.',
    'PASTE A PROFILE CODE INTO THE BOX FIRST.': 'FÜGE ZUERST EINEN PROFILCODE IN DAS FELD EIN.', 'THAT CODE DOES NOT LOOK RIGHT. CHECK IT AND TRY AGAIN.': 'DER CODE SIEHT NICHT RICHTIG AUS. PRÜFE IHN UND VERSUCH ES NOCHMAL.',
    // Settings
    'CONTROLS & DISPLAY': 'STEUERUNG & ANZEIGE', 'SETTINGS': 'EINSTELLUNGEN', 'STEERING': 'LENKUNG', '⟲ GYRO': '⟲ GYRO', '☝ TOUCH / KEYS': '☝ TOUCH / TASTEN',
    'EASY': 'LEICHT', 'NORMAL': 'NORMAL', 'HARD': 'SCHWER', 'VIBRATION': 'VIBRATION', '〰 ON': '〰 AN', '∅ OFF': '∅ AUS', 'ON': 'AN', 'OFF': 'AUS',
    'CALM MODE': 'RUHIGER MODUS', 'LESS SHAKE & FLASHING': 'WENIGER WACKELN & BLITZE', 'COLOUR-BLIND': 'FARBENBLIND', '⚠ DANGER MARKS': '⚠ GEFAHRENMARKER',
    'PERFORMANCE': 'LEISTUNG', 'AUTO · WATCHING FPS': 'AUTO · BEOBACHTET FPS', 'AUTO · LOW FPS DETECTED': 'AUTO · NIEDRIGE FPS ERKANNT', 'FEWER EFFECTS': 'WENIGER EFFEKTE', 'ALL EFFECTS': 'ALLE EFFEKTE',
    'AUTO': 'AUTO', 'LOW FX': 'WENIG FX', 'FULL': 'VOLL', 'SUBTITLES': 'UNTERTITEL', 'FOR VOICES': 'FÜR STIMMEN', '↺ PLAY IT AGAIN': '↺ NOCHMAL SPIELEN',
    'SCREEN': 'BILDSCHIRM', '▭ LANDSCAPE': '▭ QUER', '▯ PORTRAIT': '▯ HOCH', 'LANDSCAPE': 'QUERFORMAT', 'PORTRAIT': 'HOCHFORMAT', 'DONE': 'FERTIG', 'LANGUAGE': 'SPRACHE',
    "WHAT'S NEW": 'WAS IST NEU', 'CHANGELOG': 'NEUIGKEITEN', 'CLOSE': 'SCHLIESSEN',
    'ASKING FOR MOTION SENSOR ACCESS…': 'FRAGE NACH ZUGRIFF AUF DEN BEWEGUNGSSENSOR…', 'GYRO NOT AVAILABLE — USING TOUCH': 'GYRO NICHT VERFÜGBAR — TOUCH WIRD GENUTZT',
    'GYRO ON — HOLD YOUR DEVICE NEUTRAL WHEN THE RACE STARTS': 'GYRO AN — HALTE DEIN GERÄT BEIM START NEUTRAL', 'DRAG ON THE TRACK TO STEER': 'ZUM LENKEN AUF DER STRECKE ZIEHEN',
    'VIBRATION ON': 'VIBRATION AN', 'VIBRATION OFF': 'VIBRATION AUS', 'THIS DEVICE CANNOT VIBRATE FROM THE WEB': 'DIESES GERÄT KANN IM BROWSER NICHT VIBRIEREN',
    'THE TUTORIAL RUNS IN YOUR NEXT GRAND PRIX': 'DAS TUTORIAL LÄUFT IN DEINEM NÄCHSTEN GRAND PRIX', 'LOW FPS · PERFORMANCE MODE ON': 'NIEDRIGE FPS · LEISTUNGSMODUS AN',
    // Pause, results, soundtrack, rotate
    'TAKE A BREATH, PILOT': 'DURCHATMEN, PILOT', 'RACE PAUSED': 'RENNEN PAUSIERT', 'The future can wait a moment.': 'Die Zukunft kann einen Moment warten.',
    'BACK TO OVERDRIVE': 'ZURÜCK IN DEN OVERDRIVE', 'RETURN TO GARAGE': 'ZURÜCK IN DIE GARAGE', 'NEON GRAND PRIX / RACE COMPLETE': 'NEON GRAND PRIX / RENNEN BEENDET',
    'PODIUM FINISH.': 'PODIUMSPLATZ.', 'PODIUM FINISH': 'PODIUMSPLATZ', 'LIMITS REDEFINED.': 'GRENZEN NEU DEFINIERT.', 'PURE OVERDRIVE.': 'PURER OVERDRIVE.', 'SHIELDS DOWN.': 'SCHILDE WEG.',
    'RACE TIME': 'RENNZEIT', 'BEST LAP': 'BESTE RUNDE', 'RACE AGAIN': 'NOCHMAL FAHREN', '⤴ SHARE RESULT': '⤴ ERGEBNIS TEILEN', 'NEW BEST TIME!': 'NEUE BESTZEIT!', 'TIME TRIAL DONE.': 'ZEITFAHREN BEENDET.',
    'GALAXY SAVED.': 'GALAXIE GERETTET.', 'ABDUCTED.': 'ENTFÜHRT.', 'GALAXY SAVED': 'GALAXIE GERETTET', 'GALAXY SAVED · INVASION REPELLED': 'GALAXIE GERETTET · INVASION ABGEWEHRT',
    'INTERGALACTIC CHAMPION / INVASION REPELLED': 'INTERGALAKTISCHER CHAMPION / INVASION ABGEWEHRT', 'GAME OVER / THE INVASION WON': 'GAME OVER / DIE INVASION HAT GESIEGT',
    'ENDLESS BOSS RUSH / GAME OVER': 'ENDLOSER BOSS-ANSTURM / GAME OVER', 'TARGET ACQUIRED.': 'ZIEL ERFASST.',
    'SOUNDTRACK / PRESS PLAY': 'SOUNDTRACK / PLAY DRÜCKEN', 'NOW PLAYING / LOCAL SOUNDTRACK': 'LÄUFT GERADE / LOKALER SOUNDTRACK', 'SOUNDTRACK / FILE UNAVAILABLE': 'SOUNDTRACK / DATEI FEHLT',
    'SOUNDTRACK / MUTED': 'SOUNDTRACK / STUMM', 'SOUNDTRACK / TAP TO PLAY': 'SOUNDTRACK / TIPPEN ZUM ABSPIELEN',
    'SYSTEM READY · SINGULARITY STABLE · GO RACE!': 'SYSTEM BEREIT · SINGULARITÄT STABIL · AB INS RENNEN!',
    'ROTATE TO LANDSCAPE': 'INS QUERFORMAT DREHEN', 'ROTATE TO PORTRAIT': 'INS HOCHFORMAT DREHEN', 'Your screen setting is': 'Deine Bildschirm-Einstellung ist', '. Turn your device to play.': '. Dreh dein Gerät zum Spielen.',
    'SWITCH TO': 'WECHSELN ZU', 'INSTEAD': '', 'CONGRATULATIONS!': 'GLÜCKWUNSCH!',
    // Race messages
    'BACK IN THE FIGHT!': 'ZURÜCK IM KAMPF!', 'BACK IN THE RACE!': 'ZURÜCK IM RENNEN!', 'BARRIER CONTACT': 'BANDENKONTAKT', 'BOMB DODGED!': 'BOMBE AUSGEWICHEN!', 'JUMP!': 'SPRUNG!',
    'BOOST DEPLETED': 'BOOST LEER', 'BOOST RAM': 'BOOST-RAMME', 'RIVAL DESTROYED': 'RIVALE ZERSTÖRT', 'HULL CONTACT': 'RUMPFKONTAKT', 'HYPERDRIVE OFFLINE': 'HYPERANTRIEB AUS',
    'HYPERDRIVE!': 'HYPERANTRIEB!', 'LASER CELLS RECHARGING': 'LASERZELLEN LADEN', 'LEGENDARY!  SHIELD + LASER RESTORED': 'LEGENDÄR!  SCHILD + LASER WIEDERHERGESTELLT',
    'LIGHT SPEED': 'LICHTGESCHWINDIGKEIT', 'INVINCIBLE': 'UNVERWUNDBAR', 'MEGA LASER': 'MEGA-LASER', '∞ BOOST': '∞ BOOST', 'MEGA BLAST!': 'MEGA-EXPLOSION!',
    'MOTHERSHIP DESTROYED!': 'MUTTERSCHIFF ZERSTÖRT!', 'NEW UFO INBOUND!': 'NEUES UFO IM ANFLUG!', 'RECHARGE': 'AUFLADEN', 'BOOST + SHIELD + LASER': 'BOOST + SCHILD + LASER',
    'RIVAL LASER LOCK!  BREAK LINE OF SIGHT': 'RIVALE HAT DICH IM VISIER!  RAUS AUS DER SCHUSSLINIE', 'WARNING': 'WARNUNG', 'RIVAL LASER LOCK': 'RIVALE ZIELT',
    'SHIELDS DOWN': 'SCHILDE WEG', 'TOTAL CHAIN REACTION': 'TOTALE KETTENREAKTION', 'SHIP DESTROYED!': 'SCHIFF ZERSTÖRT!', 'SMASHED THROUGH!': 'DURCHGEBROCHEN!',
    'TARGET MISSED': 'DANEBEN', 'LASERS LOW': 'LASER FAST LEER', 'THE MOTHERSHIP HAS ARRIVED': 'DAS MUTTERSCHIFF IST DA', 'SHOOT IT DOWN!': 'SCHIESS ES AB!',
    'THE SKY CLEARS': 'DER HIMMEL KLART AUF', 'TRAMPOLINE!  JUMP + BOOST!': 'TRAMPOLIN!  SPRUNG + BOOST!', 'UFO BOMB RUN!  DODGE OR JUMP!': 'UFO-BOMBENANGRIFF!  AUSWEICHEN ODER SPRINGEN!',
    'UFO BOMB RUN': 'UFO-BOMBENANGRIFF', 'DODGE!': 'AUSWEICHEN!', 'UFO HIT': 'UFO GETROFFEN', 'IT IS GOING DOWN!': 'ES STÜRZT AB!', 'WARNING: MOTHERSHIP!': 'WARNUNG: MUTTERSCHIFF!',
    'WEBBED!  SLOWED DOWN': 'EINGESPONNEN!  VERLANGSAMT', '🎮 GAMEPAD CONNECTED': '🎮 GAMEPAD VERBUNDEN', 'AIRBORNE': 'IN DER LUFT', 'TRAMPOLINE BOOST': 'TRAMPOLIN-BOOST',
    'BUBBLE POPPED!': 'BLASE GEPLATZT!', 'CATASTROPHIC FAILURE / SHIELDS OFFLINE': 'TOTALAUSFALL / SCHILDE OFFLINE', 'CAT PIXEL-POOF!  LASER +1': 'KATZEN-PIXEL-POFF!  LASER +1', '⚠ ONE MORE CAT = BLACK HOLE': '⚠ NOCH EINE KATZE = SCHWARZES LOCH', '⚠ BLACK HOLE ⚠': '⚠ SCHWARZES LOCH ⚠', 'POOF!': 'POFF!',
    'MAZE CLEARED!': 'LABYRINTH GESCHAFFT!', 'TUNING IN THE FIRST SONG…': 'DER ERSTE SONG WIRD EINGESTELLT …', 'SYSTEM READY': 'SYSTEM BEREIT', '▶ PRESS START': '▶ START DRÜCKEN', '🎚 MUSIC & FX': '🎚 MUSIK & FX', '🐱 CHILL WITH DJ MOFI': '🐱 CHILLEN MIT DJ MOFI', 'MORBID FINGERS · SOUND DESK': 'MORBID FINGERS · MISCHPULT', 'MUSIC & FX': 'MUSIK & FX',
    '🎸 MUSIC': '🎸 MUSIK', '✨ EFFECTS': '✨ EFFEKTE', '💥 EXPLOSIONS': '💥 EXPLOSIONEN', '🔥 ENGINES & JETS': '🔥 MOTOREN & DÜSEN', '🤖 ANNOUNCER': '🤖 ANSAGER',
    'LEAVE THE CLUB ✕': 'CLUB VERLASSEN ✕', 'SKIP ▸▸': 'ÜBERSPRINGEN ▸▸', 'Oh hey, you here too?': 'Na, auch hier?', 'Toodle-oo!': 'Tschüsselchen!', 'Brrr! Cold!': 'Brrr! Kalt!', 'Hihi! That tickles!': 'Hihi! Das kitzelt!', 'Turbo wax activated.': 'Turbo-Wachs aktiviert.',
    'Happy birthday!': 'Alles Gute zum Geburtstag!', 'Make a wish!': 'Wünsch dir was!', 'Trick candles?!': 'Scherzkerzen?!', 'Come on... come on!': 'Na los... na los!', 'Seriously?!': 'Echt jetzt?!', 'Hic! Water... hic!': 'Hicks! Wasser... hicks!', 'BOO!': 'BUH!', 'Ommm... calm... ommm...': 'Ommm... ruhig... ommm...', 'Fill her up, please!': 'Volltanken, bitte!', 'How much?!': 'Wie viel?!', 'Park between the cones, please.': 'Bitte zwischen den Hütchen einparken.', 'Failed!': 'Durchgefallen!', 'HAPPY BIRTHDAY': 'ALLES GUTE', 'HIC!': 'HICKS!', 'Hmmmmph!': 'Hmmmmpf!', '⚡ PLASMA STATION ⚡': '⚡ PLASMA-TANKSTELLE ⚡', 'DRIVING TEST': 'FAHRPRÜFUNG', 'FAILED': 'DURCHGEFALLEN', 'SPRING': 'FRÜHLING', 'Ah... ah...': 'Ha... ha...', 'Phew. Gone.': 'Puh. Weg.', 'Ah... ah... AAAH...': 'Ha... ha... HAAA...', 'ACHOO!': 'HATSCHI!', 'NO PAIN NO GAIN': 'OHNE FLEISS KEIN PREIS', 'One more!': 'Noch eine!', 'Light weight...': 'Leichtgewicht...', '🌶 CHILI PALACE 🌶': '🌶 CHILI-PALAST 🌶', 'SPICY': 'SCHARF', 'NUCLEAR': 'ATOMAR', 'Is it spicy?': 'Ist das scharf?', 'Nah, totally mild!': 'Ach was, ganz mild!', 'WATER!': 'WASSER!', 'SAY CHEESE': 'BITTE LÄCHELN', 'Say cheese!': 'Bitte lächeln!', 'One more! And another!': 'Noch eins! Und noch eins!', 'DANCE-OFF': 'TANZDUELL', 'LOOPING!  HOLD ON TIGHT': 'LOOPING!  FESTHALTEN', 'CORKSCREW!  HOLD ON TIGHT': 'KORKENZIEHER!  FESTHALTEN', 'TUBE!  DRIVE UP THE WALLS': 'RÖHRE!  FAHR DIE WÄNDE HOCH', 'CEILING BONUS  +30 BOOST': 'DECKEN-BONUS  +30 BOOST', 'WALL BONUS  +30 BOOST': 'WAND-BONUS  +30 BOOST', 'Your move!': 'Du bist dran!', 'Faster? Faster!': 'Schneller? Schneller!', 'LIBRARY': 'BIBLIOTHEK', 'Shhh! Quiet please!': 'Psst! Ruhe bitte!', 'SHHH!': 'PSSST!', 'Sorry! Sorry!': 'Tschuldigung! Tschuldigung!', 'Gutter ball!': 'Rinne!', "Fine. I'll do it myself!": 'Na gut. Dann mach ich es selbst!', 'GELATO': 'EISDIELE', 'Mmm, ice cream!': 'Mmm, Eis!', 'Brain... freeze...': 'Hirn... friert... ein...', 'SCENES': 'SZENEN', 'BEFORE EACH RACE': 'VOR JEDEM RENNEN',
    'RINSE': 'SPÜLEN', 'BRUSHES': 'BÜRSTEN', 'FOAM': 'SCHAUM', '⚠ TURBO WAX ⚠': '⚠ TURBO-WACHS ⚠',
    'RADIO / TUNING IN…': 'RADIO / SENDERSUCHE …', 'VOL': 'LAUT', 'THE SINGULARITY AWAKENS…': 'DIE SINGULARITÄT ERWACHT …', '⏳ TIME TUNNEL': '⏳ ZEITTUNNEL', '🍒 FRUIT RACE! 🍋': '🍒 FRUCHT-RENNEN! 🍋', 'BACK ON THE TRACK': 'ZURÜCK AUF DER STRECKE', 'ALL RIVALS ARE FRUIT': 'ALLE GEGNER SIND FRÜCHTE', '🍬 SUPER CANDY! EAT THE CATS!': '🍬 SUPER-BONBON! FRISS DIE KATZEN!', 'CAT CRUNCHED!': 'KATZE VERSPEIST!', 'CAT CRUNCHED': 'KATZE VERSPEIST', '🍬 SUPER CANDY: EAT THE CATS FOR A WHILE': '🍬 SUPER-BONBON: FRISS EINE WEILE DIE KATZEN', 'CAUGHT!': 'ERWISCHT!', 'BLACK HOLE MAZE': 'LABYRINTH IM SCHWARZEN LOCH', 'EAT ALL THE FRUIT!': 'FRISS ALLE FRÜCHTE!',
    'D-PAD TO STEER · FIRE = LASER': 'STEUERKREUZ ZUM LENKEN · FEUER = LASER', 'ARROW KEYS / WASD · SPACE = LASER': 'PFEILTASTEN / WASD · LEERTASTE = LASER', 'FIRE': 'FEUER', 'CAT BLASTED!': 'KATZE GESPRENGT!', 'CAT BLASTED': 'KATZE GESPRENGT',
    'CAUGHT BY TERMINATOR CATS.': 'VON TERMINATOR-KATZEN ERWISCHT.', 'Eat every fruit to escape the black hole.': 'Friss jede Frucht, um dem Schwarzen Loch zu entkommen.',
    'EVENT HORIZON': 'EREIGNISHORIZONT', 'Escape the maze inside the black hole.': 'Entkomme dem Labyrinth im Schwarzen Loch.',
    'CAT PIXEL-POOF!  LASER FULL': 'KATZEN-PIXEL-POFF!  LASER VOLL', 'DRONE COLLISION': 'DROHNEN-KOLLISION', 'ENEMY LASER HIT': 'FEINDLICHER LASERTREFFER',
    'FINAL LAP — MAKE IT COUNT': 'LETZTE RUNDE — JETZT ZÄHLT ES', 'FINISH TOP 3 TO UNLOCK THE NEXT CIRCUIT  ·  WIN TO FACE THE INVASION!': 'TOP 3 SCHALTET DIE NÄCHSTE STRECKE FREI  ·  SIEG FÜHRT ZUR INVASION!',
    'HULL LOST / THE WHOLE PACK WENT NOVA': 'RUMPF VERLOREN / DAS GANZE FELD GING HOCH', 'LASER GATE HIT': 'LASERTOR GETROFFEN', 'MINE STRIKE': 'MINENTREFFER',
    'MOTHERSHIP LASER': 'MUTTERSCHIFF-LASER', 'LIGHTNING STRIKE': 'BLITZEINSCHLAG', 'METEOR STRIKE!': 'METEORTREFFER!', 'UFO BOMB HIT!': 'UFO-BOMBENTREFFER!',
    'RIVAL DESTROYED  /  +1 PLACE': 'RIVALE ZERSTÖRT  /  +1 PLATZ', 'BOSS DOWN': 'BOSS BESIEGT', 'RIVAL DOWN': 'RIVALE ERLEDIGT', 'UFO DOWN': 'UFO ERLEDIGT',
    'MOTHERSHIP DOWN': 'MUTTERSCHIFF ERLEDIGT', 'NEMESIS DOWN': 'ERZFEIND ERLEDIGT', 'DAILY STREAK BONUS': 'TAGESSERIEN-BONUS',
    'WATCH THE IMPACT MARKERS!': 'ACHTE AUF DIE EINSCHLAGMARKER!', 'VISIBILITY DROPPING': 'SICHT SINKT', 'THE TRACK PULLS YOU SIDEWAYS': 'DIE STRECKE ZIEHT DICH ZUR SEITE',
    '☄ METEOR SHOWER': '☄ METEORSCHAUER', '🌪 SANDSTORM': '🌪 SANDSTURM', '〰 GRAVITY WAVES': '〰 SCHWERKRAFTWELLEN', '⇅ GRAVITY FLIP': '⇅ SCHWERKRAFT-UMKEHR', 'UPSIDE DOWN!  STEERING STAYS ON SCREEN': 'KOPFÜBER!  LENKEN WIE AUF DEM BILDSCHIRM',
    'GAP IN THE LOOPING  /  FULL THROTTLE!': 'LÜCKE IM LOOPING  /  VOLLGAS!', 'GAP CLEARED!  +15 BOOST': 'LÜCKE GESCHAFFT!  +15 BOOST', 'TUBE WORM!  KEEP MOVING ROUND THE PIPE': 'RÖHRENWURM!  BLEIB IN BEWEGUNG', 'WORM DODGED!': 'WURM AUSGEWICHEN!',
    'PHOTO FINISH!': 'FOTOFINISH!', 'PHOTO FINISH': 'FOTOFINISH',
    'MAGNET': 'MAGNET', 'SHIELD BUBBLE': 'SCHUTZBLASE', 'TIME WARP': 'ZEITLUPE', 'MULTI-LASER': 'MULTI-LASER',
    'PULLS IN PADS, CATS, GATES AND POWER-UPS': 'ZIEHT PADS, KATZEN, TORE UND POWER-UPS AN', 'ABSORBS THE NEXT 3 HITS': 'FÄNGT DIE NÄCHSTEN 3 TREFFER AB',
    'EVERYONE ELSE MOVES IN SLOW MOTION': 'ALLE ANDEREN FAHREN IN ZEITLUPE', 'EVERY SHOT HITS UP TO 3 TARGETS': 'JEDER SCHUSS TRIFFT BIS ZU 3 ZIELE',
    'HOMING MISSILE': 'ZIELSUCH-RAKETE', 'MINE LAYER': 'MINENLEGER', 'EMP BLAST': 'EMP-STOSS', 'LOCKS ON TO THE NEXT RIVAL AHEAD': 'ERFASST DEN NÄCHSTEN RIVALEN VOR DIR',
    'THREE MINES DROPPED BEHIND YOU': 'DREI MINEN HINTER DIR ABGEWORFEN', 'RIVALS AHEAD LOSE BOOST AND LASERS': 'RIVALEN VOR DIR VERLIEREN BOOST UND LASER',
    'MISSILE HIT': 'RAKETENTREFFER', 'RIVAL HIT YOUR MINE!': 'RIVALE AUF DEINE MINE GEFAHREN!', 'SLIPSTREAM': 'WINDSCHATTEN', 'BOOST CHARGING': 'BOOST LÄDT',
    '🏆 CUP': '🏆 CUP', 'CHAMPIONSHIP': 'MEISTERSCHAFT', 'CUP STANDINGS': 'CUP-WERTUNG', 'FINAL STANDINGS': 'ENDSTAND', 'NEW CHAMPIONSHIP': 'NEUE MEISTERSCHAFT', 'CHAMPION!': 'CHAMPION!',
    '🏆 CHAMPION!': '🏆 CHAMPION!', 'YOU': 'DU', 'Win a championship.': 'Gewinne eine Meisterschaft.',
    '⤳ SHORTCUT!': '⤳ ABKÜRZUNG!', '⤳ SHORTCUT': '⤳ ABKÜRZUNG', 'TUNNEL WALL!': 'TUNNELWAND!',
    'MUTATORS': 'MUTATOREN', '⇋ MIRROR': '⇋ SPIEGEL', '☾ NIGHT': '☾ NACHT', '⇡ LOW GRAVITY': '⇡ WENIG SCHWERKRAFT', '⟲ REVERSE': '⟲ RÜCKWÄRTS', 'OPTIONAL TWISTS · EACH ONE +15% CREDITS': 'OPTIONALE KNIFFE · JEDER +15 % CREDITS',
    'TELEPORT DASH / PRESS C': 'TELEPORT-SPRUNG / TASTE C', 'TWIN LASER / TWO TARGETS PER SHOT': 'DOPPELLASER / ZWEI ZIELE PRO SCHUSS', 'BLINK!': 'BLINK!',
    'STORY': 'STORY', '📖 STORY': '📖 STORY', '📖 NEW CHAPTER — READ IT': '📖 NEUES KAPITEL — JETZT LESEN', '‹ PREVIOUS': '‹ ZURÜCK', 'NEXT ›': 'WEITER ›',
    "THE SIGNAL": "DAS SIGNAL",
    "2097. Night City never sleeps — and tonight the sky is humming.": "2097. Night City schläft nie — und heute Nacht summt der Himmel.",
    "A signal hijacks every screen: “EARTHLINGS. ENTERTAIN US.”": "Ein Signal kapert jeden Bildschirm: „ERDLINGE. UNTERHALTET UNS.“",
    "The Grand Prix goes on. If they want a show, we give them speed.": "Der Grand Prix geht weiter. Wenn sie eine Show wollen, kriegen sie Tempo.",
    "FIRST CONTACT": "ERSTKONTAKT",
    "The saucers follow the race to the solar fields. They drop gifts: bombs.": "Die Untertassen folgen dem Rennen in die Sonnenfelder. Sie werfen Geschenke ab: Bomben.",
    "Someone keeps beaming cats onto the track. Nobody knows why.": "Jemand beamt ständig Katzen auf die Strecke. Niemand weiß, warum.",
    "VEX: “Aliens or not — first place is mine.”": "VEX: „Aliens hin oder her — Platz eins gehört mir.“",
    "THE MOTHERSHIP": "DAS MUTTERSCHIFF",
    "Over the ion seas a shadow swallows the stars. The mothership is here.": "Über den Ionenmeeren verschluckt ein Schatten die Sterne. Das Mutterschiff ist da.",
    "Mission control: “Down ten saucers and it shows itself. Then shoot it!”": "Missionskontrolle: „Hol zehn Untertassen runter, dann zeigt es sich. Und dann schieß!“",
    "Your laser cells hum. The crowd goes wild.": "Deine Laserzellen summen. Die Menge tobt.",
    "SYSTEM GLITCH": "SYSTEMFEHLER",
    "The aliens hack the city grid. Drones and laser gates rise from the road.": "Die Aliens hacken das Stadtnetz. Drohnen und Lasertore wachsen aus der Fahrbahn.",
    "NULL-9 laughs: “I helped them. Faster tracks, better ratings.”": "NULL-9 lacht: „Ich habe ihnen geholfen. Schnellere Strecken, bessere Quoten.“",
    "Your mechanic whispers a trick: star gates. Light speed, ten seconds.": "Deine Mechanikerin flüstert dir einen Trick zu: Sternentore. Lichtgeschwindigkeit, zehn Sekunden.",
    "COLD FRONT": "KALTFRONT",
    "They freeze the canyon. Grip is gone, the margins are zero.": "Sie lassen den Canyon gefrieren. Kein Grip, null Spielraum.",
    "The signal again: “YOUR SPECIES IS… AMUSING. CONTINUE.”": "Wieder das Signal: „EURE SPEZIES IST … AMÜSANT. MACHT WEITER.“",
    "KRONOS: “Amusing? Let's see how they like losing.”": "KRONOS: „Amüsant? Mal sehen, wie ihnen Verlieren gefällt.“",
    "GRAVITY WARS": "SCHWERKRAFTKRIEGE",
    "Beyond the moon, gravity bends. The track pulls you sideways.": "Hinter dem Mond verbiegt sich die Schwerkraft. Die Strecke zieht dich zur Seite.",
    "Something huge watches from the void. A cyclops? A commander?": "Etwas Riesiges beobachtet dich aus der Leere. Ein Zyklop? Ein Kommandant?",
    "Only a winner gets close enough to find out.": "Nur wer gewinnt, kommt nah genug heran, um es herauszufinden.",
    "NO BRAKES": "KEINE BREMSEN",
    "Plasma storms. Laser gates. The aliens raise the stakes.": "Plasmastürme. Lasertore. Die Aliens erhöhen den Einsatz.",
    "BLAZE: “Whoever wins here gets the invitation. It's mine.”": "BLAZE: „Wer hier gewinnt, bekommt die Einladung. Die gehört mir.“",
    "The invitation: a seat at the final fight above the galaxy.": "Die Einladung: ein Platz beim letzten Kampf über der Galaxie.",
    "THE LAST LINE": "DIE LETZTE LINIE",
    "The singularity. The final, impossible line.": "Die Singularität. Die letzte, unmögliche Linie.",
    "Win, and the invasion comes for you. Bosses wait in the dark.": "Gewinne, und die Invasion kommt zu dir. In der Dunkelheit warten Bosse.",
    "And if you beat them too… the whole galaxy will dance.": "Und wenn du auch sie besiegst … tanzt die ganze Galaxie.",
    '🎃 HALLOWEEN EVENT': '🎃 HALLOWEEN-EVENT', '🎄 WINTER EVENT': '🎄 WINTER-EVENT', 'PUMPKIN UFOS · GHOST FOG · FREE PAINT: PUMPKIN PATCH': 'KÜRBIS-UFOS · GEISTERNEBEL · GRATIS-LACK: KÜRBISFELD',
    'SNOWFALL · SLIPPERY TRACKS · FREE PAINT: FROSTBITE': 'SCHNEEFALL · RUTSCHIGE STRECKEN · GRATIS-LACK: FROSTBISS', 'PUMPKIN PATCH': 'KÜRBISFELD', 'FROSTBITE': 'FROSTBISS',
    '❄ SNOWFALL': '❄ SCHNEEFALL', 'SLIPPERY TRACK — STEER GENTLY': 'RUTSCHIGE STRECKE — SANFT LENKEN', '👻 GHOST FOG': '👻 GEISTERNEBEL', 'SOMETHING IS WATCHING…': 'ETWAS BEOBACHTET DICH …',
    '📷 PHOTO MODE': '📷 FOTOMODUS', '📸 SAVE / SHARE': '📸 SPEICHERN / TEILEN', '✕ EXIT': '✕ BEENDEN', 'SHIP: HIDDEN': 'SCHIFF: AUS', 'SHIP: SHOWN': 'SCHIFF: AN',
    '🎬 SHARE CLIP': '🎬 CLIP TEILEN',
    'INCOMING MISSILE': 'RAKETE IM ANFLUG', 'DODGE OR JUMP!': 'AUSWEICHEN ODER SPRINGEN!', 'MISSILE DODGED!': 'RAKETE AUSGEWICHEN!', 'MISSILE ON YOUR TAIL': 'RAKETE IM NACKEN', 'RIVAL SHIELD POPPED': 'RIVALEN-SCHILD GEPLATZT',
    '♾ SURVIVAL': '♾ ÜBERLEBEN', 'SURVIVAL': 'ÜBERLEBEN', 'NEW RECORD!': 'NEUER REKORD!', 'GAME OVER.': 'GAME OVER.', 'FASTER RIVALS  ·  MORE UFOS': 'SCHNELLERE RIVALEN  ·  MEHR UFOS',
    'MISSIONS': 'MISSIONEN', '🎯 MISSION COMPLETE': '🎯 MISSION ERFÜLLT', 'WIN A CHAMPIONSHIP': 'GEWINNE EINE MEISTERSCHAFT',
    'PILOT LEVEL': 'PILOTENLEVEL', 'CREDIT BONUS': 'CREDIT-BONUS', 'ROOKIE': 'ROOKIE', 'STREET RACER': 'STRASSENRENNER', 'PRO PILOT': 'PROFI-PILOT', 'ACE': 'ASS', 'STAR PILOT': 'STAR-PILOT', 'HYPERDRIVER': 'HYPERFAHRER', 'GALAXY HERO': 'GALAXIE-HELD', 'SINGULARITY LEGEND': 'SINGULARITÄTS-LEGENDE',
    'HUD SIZE': 'HUD-GRÖSSE', 'RACE INSTRUMENTS': 'RENN-ANZEIGEN', 'SMALL': 'KLEIN', 'LARGE': 'GROSS',
    'SWARM SCATTERED!': 'SCHWARM ZERSTREUT!', 'ARCHITECT DEMOLISHED!': 'ARCHITEKT ABGERISSEN!', 'THROUGH THE GAP!': 'DURCH DIE LÜCKE!', 'DRONE STRIKE!': 'DROHNEN-TREFFER!', 'LASER WALL!': 'LASERWAND!',
    'CURRENTS / JELLYFISH / NO SKY': 'STRÖMUNGEN / QUALLEN / KEIN HIMMEL', 'JELLYFISH STING': 'QUALLENSTICH', 'CURRENT ≫': 'STRÖMUNG ≫', '≪ CURRENT': '≪ STRÖMUNG', 'THE DEEP': 'DIE TIEFE',
    'Below the singularity, the track dives into an ocean nobody has charted.': 'Unter der Singularität taucht die Strecke in einen Ozean, den noch niemand kartiert hat.',
    'Glowing jellyfish drift across the line. One touch and your hull sparks.': 'Leuchtende Quallen treiben über die Linie. Eine Berührung, und dein Rumpf sprüht Funken.',
    'The currents pull you sideways. Ride them — and the deep is yours.': 'Die Strömungen ziehen dich zur Seite. Reite sie — und die Tiefe gehört dir.',
    '🐞 ERROR LOG': '🐞 FEHLERPROTOKOLL', 'NO ERRORS RECORDED': 'KEINE FEHLER AUFGEZEICHNET', '⧉ COPY REPORT': '⧉ BERICHT KOPIEREN', '✕ CLEAR': '✕ LEEREN', 'REPORT COPIED — PASTE IT INTO A MESSAGE': 'BERICHT KOPIERT — IN EINE NACHRICHT EINFÜGEN',
    // Tutorial
    'TILT YOUR DEVICE TO STEER': 'KIPPE DEIN GERÄT ZUM LENKEN', 'DRAG LEFT / RIGHT ON THE TRACK TO STEER': 'ZIEH AUF DER STRECKE NACH LINKS / RECHTS ZUM LENKEN',
    'STEER WITH  A / D  OR  ◀ ▶': 'LENKEN MIT  A / D  ODER  ◀ ▶', 'SLIDE UP (OR TAP ϟ) TO BOOST': 'NACH OBEN WISCHEN (ODER ϟ TIPPEN) FÜR BOOST', 'HOLD  SPACE  TO BOOST': 'HALTE  LEERTASTE  FÜR BOOST',
    'TAP THE TRACK (OR ◎) TO FIRE YOUR LASER': 'TIPP AUF DIE STRECKE (ODER ◎) FÜR DEN LASER', 'PRESS  X  TO FIRE YOUR LASER': 'DRÜCKE  X  FÜR DEN LASER',
    'CYAN PADS RECHARGE BOOST, SHIELD AND LASER': 'CYAN-PADS LADEN BOOST, SCHILD UND LASER', 'GRAB POWER-UP BOXES  ·  FLY THROUGH ✦ STAR GATES FOR HYPERDRIVE': 'SCHNAPP DIR POWER-UP-BOXEN  ·  FLIEG DURCH ✦ STERNENTORE FÜR DEN HYPERANTRIEB',
    // Finale
    '⚠ INVASION INCOMING ⚠': '⚠ INVASION IM ANMARSCH ⚠', '◀ ▶ MOVE  ·  FIRE: BLAST A HOLE IN THE WALL, THEN HIT THE OVERLORD': '◀ ▶ BEWEGEN  ·  FEUER: SPRENG EIN LOCH IN DIE WAND, DANN TRIFF DEN OBERHERRN',
    '⚠ WORMHOLE — MOVE!': '⚠ WURMLOCH — WEG DA!', 'FINAL BOSS!': 'ENDBOSS!', 'OVERLORD SPLATTERED!': 'OBERHERR ZERMATSCHT!', 'ENDLESS BOSS RUSH — WAVE 1!': 'ENDLOSER BOSS-ANSTURM — WELLE 1!',
    'HULL SHIELD ': 'RUMPFSCHILD ', 'SLIMED!': 'EINGESCHLEIMT!', 'ACID BURN!': 'SÄUREVERÄTZUNG!', 'MISSILE HIT!': 'RAKETENTREFFER!', 'CRYSTAL SHARD!': 'KRISTALLSPLITTER!', 'ZAPPED!': 'GEGRILLT!',
    'CHOMP!': 'HAPPS!', 'DEATH RAY!': 'TODESSTRAHL!', 'NEXT ONE INCOMING': 'DER NÄCHSTE KOMMT', 'SHARK SPLATTERED!': 'HAI ZERMATSCHT!', 'SPIDER SHATTERED!': 'SPINNE ZERSPLITTERT!',
    'MAGGOT SQUASHED!': 'MADE ZERQUETSCHT!', 'ROBOT SCRAPPED!': 'ROBOTER VERSCHROTTET!', 'CYCLOPS POPPED!': 'ZYKLOP GEPLATZT!',
  };
  const DE_RULES = [
    [/^(\d+) LAPS · (\d+) PILOTS · NO LIMITS$/, '$1 RUNDEN · $2 PILOTEN · OHNE LIMIT'],
    [/^(\d+) PILOTS · (\d+) LAPS · WIN TO FACE THE INVASION$/, '$1 PILOTEN · $2 RUNDEN · GEWINNE UND STELL DICH DER INVASION'],
    [/^CIRCUITS UNLOCKED: (.+)$/, 'STRECKEN FREI: $1'], [/^REWARD (\d+) CR$/, 'BELOHNUNG $1 CR'], [/^🔥 STREAK (\d+)$/, '🔥 SERIE $1'],
    [/^DESTROY (\d+) RIVALS ON (.+)$/, 'ZERSTÖRE $1 RIVALEN AUF $2'], [/^SHOOT DOWN (\d+) UFOs ON (.+)$/, 'SCHIESS $1 UFOS AB AUF $2'], [/^POP (\d+) CATS ON (.+)$/, 'POFFE $1 KATZEN AUF $2'], [/^🐱 POOF ×(\d+)$/, '🐱 POFF ×$1'], [/^CAUGHT! (\d+) ♥ LEFT$/, 'ERWISCHT! NOCH $1 ♥'], [/^FRUIT (\d+)\/(\d+)$/, 'FRÜCHTE $1/$2'], [/^BLACK HOLE MAZE \/ (.+)$/, 'LABYRINTH IM SCHWARZEN LOCH / $1'],
    [/^FINISH (.+) WITHOUT LOSING A LIFE$/, 'BEENDE $1 OHNE LEBENSVERLUST'], [/^TOP 3 ON (.+) WITHOUT BOOSTING$/, 'TOP 3 AUF $1 OHNE BOOST'], [/^PODIUM ON (.+) ON HARD$/, 'PODIUM AUF $1 AUF SCHWER'], [/^WIN (.+)$/, 'GEWINNE $1'],
    [/^✓ DONE — (.+)$/, (m, a) => `✓ GESCHAFFT — ${tr(a)}`], [/^📅 DAILY CHALLENGE COMPLETE!  🔥 (\d+)-DAY STREAK$/, '📅 TAGES-CHALLENGE GESCHAFFT!  🔥 $1-TAGE-SERIE'],
    [/^🛠 UPGRADES · (\d+) CR$/, '🛠 UPGRADES · $1 CR'], [/^🏆 TROPHIES (.+)$/, '🏆 TROPHÄEN $1'], [/^NOW: (.+)$/, (m, a) => `JETZT: ${tr(a)}`], [/^NEXT: (.+)$/, (m, a) => `NÄCHSTE: ${tr(a)}`],
    [/^MAXED OUT — (.+)$/, (m, a) => `VOLL AUSGEBAUT — ${tr(a)}`], [/^takes (\d+)% less damage$/, 'nimmt $1 % weniger Schaden'], [/^(\d+) cells, recharge (\d+)% faster$/, '$1 Zellen, lädt $2 % schneller'],
    [/^(\d+)% less drain, \+(\d+)% top speed$/, '$1 % weniger Verbrauch, +$2 % Spitze'], [/^UPGRADE · (\d+) CR$/, 'UPGRADE · $1 CR'], [/^BUY · (\d+) CR$/, 'KAUFEN · $1 CR'],
    [/^(\d+) WAVES?\.?$/, (m, a) => `${a} ${a === '1' ? 'WELLE' : 'WELLEN'}${m.endsWith('.') ? '.' : ''}`], [/^(\d+) DAYS$/, '$1 TAGE'], [/^(\d+)H (\d+)M$/, '$1 STD $2 MIN'],
    [/^BEST (.+)$/, 'BESTZEIT $1'], [/^LAP (\d+) \/ (\d+) — KEEP PUSHING$/, 'RUNDE $1 / $2 — WEITER SO'], [/^P(\d+) FINISH$/, 'PLATZ $1'], [/^TIME TRIAL \/ (.+)$/, 'ZEITFAHREN / $1'],
    [/^\+(\d+) CR EARNED  ·  (\d+) CR TOTAL$/, '+$1 CR VERDIENT  ·  $2 CR GESAMT'], [/^DIFFICULTY: (\w+) · (.*?)(\d+)% CREDITS$/, (m, d, l, c) => `SCHWIERIGKEIT: ${tr(d)} · ${l.replace('+1 LIFE', '+1 LEBEN').replace('-1 LIFE', '-1 LEBEN')}${c} % CREDITS`],
    [/^SHIP DESTROYED  \/  (\d+) LI(?:VES|FE) LEFT$/, 'SCHIFF ZERSTÖRT  /  NOCH $1 LEBEN'], [/^SHIP DESTROYED!  (\d+) LI(?:VES|FE) LEFT$/, 'SCHIFF ZERSTÖRT!  NOCH $1 LEBEN'],
    [/^MOTHERSHIP HIT  \/  (\d+)%$/, 'MUTTERSCHIFF GETROFFEN  /  $1 %'], [/^RIVAL HIT  \/  HULL (.+)$/, 'RIVALE GETROFFEN  /  RUMPF $1'], [/^MISSILE HIT  \/  HULL (.+)$/, 'RAKETENTREFFER  /  RUMPF $1'], [/^(.+) HIT  \/  HULL (\d+\/\d+)$/, '$1 GETROFFEN  /  RUMPF $2'],
    [/^EMP  \/  (\d+) RIVALS STALLED$/, 'EMP  /  $1 RIVALEN LAHMGELEGT'], [/^MISSILE GOT (.+)!$/, 'RAKETE ERWISCHT $1!'],
    [/^4 RACES · F1 POINTS · (.+)$/, '4 RENNEN · F1-PUNKTE · $1'], [/^CHAMPIONSHIP · RACE (\d+)\/(\d+)$/, 'MEISTERSCHAFT · RENNEN $1/$2'], [/^NEXT: (.+)$/, 'NÄCHSTES: $1'],
    [/^CUP P(\d+)\.$/, 'CUP PLATZ $1.'], [/^(\d+)\. (.+)$/, (m, n, name) => `${n}. ${tr(name)}`], [/^(\d+) PTS$/, '$1 PKT'],
    [/^TUNNEL WARP  \/  \+([\d.]+) KM AHEAD$/, 'TUNNEL-SPRUNG  /  +$1 KM VORAUS'], [/^TUNNEL WALL!  SHIELD -(\d+)$/, 'TUNNELWAND!  SCHILD -$1'], [/^RING (\d+)\/(\d+)  \+8 BOOST$/, 'RING $1/$2  +8 BOOST'], [/^TOUCHDOWN  \/  (\d+)\/(\d+) RINGS$/, 'LANDUNG  /  $1/$2 RINGE'], [/^CUSTOM · (.+)$/, (m, a) => `EIGENE · ${tr(a)}`], [/^THE BRIDGE COLLAPSED!  (.+)$/, (m, a) => `DIE BRÜCKE IST EINGESTÜRZT!  ${tr(a)}`], [/^LIGHTNING STRIKE!  (.+)$/, (m, a) => `BLITZEINSCHLAG!  ${tr(a)}`], [/^☠ (.+)  ·  (.+)$/, (m, a, b) => `☠ ${a}  ·  ${tr(b)}`], [/^📅 WEEKLY TRACK · WEEK (\d+)(.*)$/, '📅 WOCHENSTRECKE · KW $1$2'], [/^WEEKLY · WEEK (\d+) · (.+)$/, (m, w, t) => `WOCHE · KW ${w} · ${tr(t)}`], [/^BLACK ICE!  (.+)$/, (m, r) => `BLITZEIS!  ${tr(r)}`], [/^(SAND PIT|LAVA POOL|COMET IMPACT)!  (.+)$/, (m, k, r) => `${{ 'SAND PIT': 'SANDGRUBE', 'LAVA POOL': 'LAVAPFÜTZE', 'COMET IMPACT': 'KOMETENEINSCHLAG' }[k]}!  ${tr(r)}`],
    [/^⚠ (SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM)$/, (m, n) => `⚠ ${tr(n)}`], [/^(SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) HIT  (▮*)$/, (m, n, b) => `${tr(n)} GETROFFEN  ${b}`],
    [/^(SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) DEFEATED!$/, (m, n) => `${tr(n)} BESIEGT!`], [/^(SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) DOWN$/, (m, n) => `${tr(n)} ERLEDIGT`],
    [/^THE (SAND WORM|ICE KRAKEN|LAVA GOLEM|COMET SWARM) RETREATS$/, (m, n) => `${tr(n)} ZIEHT SICH ZURÜCK`],
    [/^PIT STOP  ·  REPAIRING (\d+)%$/, 'BOXENSTOPP  ·  REPARATUR $1%'], [/^PIT STOP DONE  \+(\d+)% SHIELD$/, 'BOXENSTOPP FERTIG  +$1% SCHILD'], [/^ASTEROID!  (.+)$/, (m, a) => `ASTEROID!  ${tr(a)}`], [/^CRATER!  (.+)$/, (m, a) => `KRATER!  ${tr(a)}`], [/^MECH ARM HIT  (▮*)$/, 'MECH-ARM GETROFFEN  $1'], [/^NEXT TRACK: (.+)$/, (m, a) => `NÄCHSTE STRECKE: ${tr(a)}`], [/^WORM BITE!  (.+)$/, (m, a) => `WURMBISS!  ${tr(a)}`], [/^WON BY ([\d.]+) S$/, 'GEWONNEN MIT $1 S VORSPRUNG'], [/^BEHIND BY ([\d.]+) S$/, '$1 S ZURÜCK'], [/^TOO SLOW  \/  FELL THROUGH THE GAP  \/  (.+)$/, (m, a) => `ZU LANGSAM  /  DURCH DIE LÜCKE GEFALLEN  /  ${tr(a)}`],
    [/^\+(\d+)% CREDITS$/, '+$1 % CREDITS'],
    [/^🔒 UNLOCK WITH THE TROPHY (.+)$/, '🔒 FREISCHALTEN MIT DER TROPHÄE $1'], [/^BLINK RECHARGING  \/  ([\d.]+) S$/, 'BLINK LÄDT  /  $1 S'],
    [/^CHAPTER (\d+) \/ (\d+)  ·  (.+)$/, 'KAPITEL $1 / $2  ·  $3'], [/^🔒 (\d+) MORE CHAPTERS — UNLOCK CIRCUITS TO READ ON$/, '🔒 NOCH $1 KAPITEL — SCHALTE STRECKEN FREI, UM WEITERZULESEN'],
    [/^FILTER: (\w+)$/, (m, f) => `FILTER: ${({ NONE: 'KEINER' })[f] || f}`],
    [/^DRIFT ([\d.]+) S  \/  \+(\d+) BOOST$/, 'DRIFT $1 S  /  +$2 BOOST'], [/^DRIFT  ([\d.]+) S$/, 'DRIFT  $1 S'],
    [/^ENDLESS TRACK, FASTER EVERY 30 S · RECORD ([\d.]+) KM$/, 'ENDLOSE STRECKE, ALLE 30 S SCHNELLER · REKORD $1 KM'], [/^LEVEL (\d+)$/, 'LEVEL $1'], [/^SURVIVAL \/ (.+)$/, 'ÜBERLEBEN / $1'],
    [/^✦ ([\d.]+) KM · LEVEL (\d+) — NEW RECORD$/, '✦ $1 KM · LEVEL $2 — NEUER REKORD'], [/^([\d.]+) KM · LEVEL (\d+)  ·  RECORD ([\d.]+) KM$/, '$1 KM · LEVEL $2  ·  REKORD $3 KM'],
    [/^🎯 WEEKLY MISSIONS (\d)\/3 ›$/, '🎯 WOCHEN-MISSIONEN $1/3 ›'], [/^WEEK (\d+)  ·  RESETS IN (\d+) DAYS?$/, (m, w, d) => `WOCHE ${w}  ·  NEU IN ${d} ${d === '1' ? 'TAG' : 'TAGEN'}`],
    [/^(✓ )?DESTROY (\d+) RIVALS WITH MISSILES$/, '$1ZERSTÖRE $2 RIVALEN MIT RAKETEN'], [/^(✓ )?DRIFT FOR (\d+) SECONDS IN TOTAL$/, '$1DRIFTE INSGESAMT $2 SEKUNDEN'], [/^(✓ )?TAKE (\d+) SHORTCUTS$/, '$1NIMM $2 ABKÜRZUNGEN'],
    [/^(✓ )?SHOOT DOWN (\d+) UFOs$/, '$1SCHIESS $2 UFOS AB'], [/^(✓ )?FINISH ON THE PODIUM (\d+) TIMES$/, '$1FAHR $2-MAL AUFS PODIUM'], [/^(✓ )?CATCH (\d+) SLIPSTREAMS$/, '$1NUTZE $2-MAL DEN WINDSCHATTEN'],
    [/^(✓ )?TAKE DOWN (\d+) NEMESES$/, '$1ERLEDIGE $2 ERZFEINDE'], [/^(✓ )?RACE (\d+) KM$/, '$1FAHRE $2 KM'], [/^(✓ )?REACH LEVEL (\d+) IN SURVIVAL$/, '$1ERREICHE LEVEL $2 IM ÜBERLEBEN'], [/^✓ WIN A CHAMPIONSHIP$/, '✓ GEWINNE EINE MEISTERSCHAFT'],
    [/^(\d+) \/ (\d+)  ·  (\d+) CR$/, '$1 / $2  ·  $3 CR'], [/^ALL THREE: \+(\d+) CR BONUS$/, 'ALLE DREI: +$1 CR BONUS'],
    [/^★ LV (\d+)$/, '★ LV $1'], [/^★ LEVEL (\d+)$/, '★ LEVEL $1'], [/^★ (.+)$/, (m, r) => `★ ${tr(r)}`], [/^NEW RANK  \/  \+(\d+) CR$/, 'NEUER RANG  /  +$1 CR'],
    [/^\+(\d+) XP  ·  LEVEL (\d+) (.+)  ·  (\d+) %$/, (m, x, l, r, p) => `+${x} XP  ·  LEVEL ${l} ${tr(r)}  ·  ${p} %`], [/^(\d+) · (.+)$/, (m, l, r) => `${l} · ${tr(r)}`], [/^\+(\d+) %$/, '+$1 %'],
    [/^(\d+) ERRORS? RECORDED$/, (m, n) => `${n} ${n === '1' ? 'FEHLER' : 'FEHLER'} AUFGEZEICHNET`],
    [/^NEMESIS (.+) DESTROYED!$/, 'ERZFEIND $1 ZERSTÖRT!'], [/^(.+) IS OUT!$/, '$1 IST RAUS!'], [/^(.+) HIT YOU$/, '$1 HAT DICH ERWISCHT'], [/^BUBBLE ABSORBED IT  \/  (\d+) LEFT$/, 'DIE BLASE HAT ES ABGEFANGEN  /  NOCH $1'],
    [/^([^/·]+)  SHIELD -(\d+)$/, (m, a, n) => `${tr(a)}  SCHILD -${n}`], [/^SHIELD -(\d+)$/, 'SCHILD -$1'], [/^([A-Z-]+) HIT  \/  (\d+) TO GO$/, '$1 GETROFFEN  /  NOCH $2'],
    [/^BOSS (\d+)\/(\d+) DOWN  \/  NEXT ONE INCOMING$/, 'BOSS $1/$2 BESIEGT  /  DER NÄCHSTE KOMMT'], [/^WAVE (\d+) CLEARED  \/  NEXT ONE INCOMING$/, 'WELLE $1 GESCHAFFT  /  DIE NÄCHSTE KOMMT'],
    [/^WAVE (\d+): (.+)$/, 'WELLE $1: $2'], [/^FINAL BOSS (\d+)\/(\d+)!$/, 'ENDBOSS $1/$2!'], [/^ALIEN WALL (.+)$/, 'ALIEN-WAND $1'], [/^LIVES (.*)$/, 'LEBEN $1'],
    [/^(\d+)% CREDITS$/, '$1 % CREDITS'], [/^LOADING MUSIC (\d+)%$/, 'MUSIK LÄDT $1 %'], [/^LOADING (\d+)%$/, 'LÄDT $1 %'], [/^SOUNDTRACK \/ LOADING (\d+)%$/, 'SOUNDTRACK / LÄDT $1 %'],
    [/^ROTATE TO (\w+)$/, (m, a) => `INS ${a === 'LANDSCAPE' ? 'QUERFORMAT' : 'HOCHFORMAT'} DREHEN`], [/^SCREEN: (\w+)$/, (m, a) => `BILDSCHIRM: ${tr(a)}`],
    [/^TUTORIAL (\d+)\/(\d+)$/, 'TUTORIAL $1/$2'], [/^🔒 LOCKED — FINISH TOP 3 ON (.+) TO UNLOCK$/, '🔒 GESPERRT — KOMM AUF $1 UNTER DIE TOP 3'], [/^🔓 NEW CIRCUIT UNLOCKED: (.+)!$/, '🔓 NEUE STRECKE FREI: $1!'],
    [/^✦ NEW ENDLESS RECORD! \(previous best: (\d+)\)$/, '✦ NEUER ENDLOS-REKORD! (bisher: $1)'], [/^BOSS AFTER BOSS UNTIL YOU FALL · RECORD (\d+) WAVES$/, 'BOSS UM BOSS, BIS DU FÄLLST · REKORD $1 WELLEN'],
    [/^(\d+) BOSS(?:ES)? SPLATTERED · (\d+) UFOs$/, '$1 BOSS(E) ZERMATSCHT · $2 UFOS'], [/^(\d+) UFOs SHOT DOWN · (\d+) TROPHIES$/, '$1 UFOS ABGESCHOSSEN · $2 TROPHÄEN'],
    [/^TIME (.+)   BEST LAP (.+)$/, 'ZEIT $1   BESTE RUNDE $2'], [/^(.+)  \/  HYPER VELOCITY$/, '$1  /  HYPERTEMPO'], [/^(\d[\d.,]*) KM$/, '$1 KM'],
    [/^☠ MOTHERSHIP  (\d+)%$/, '☠ MUTTERSCHIFF  $1 %'], [/^(.+) — UPGRADE$/, '$1 — UPGRADE'],
  ];
  const trCache = new Map();
  function trCore(core) {
    if (Object.prototype.hasOwnProperty.call(DE, core)) return DE[core];
    for (const [re, rep] of DE_RULES) if (re.test(core)) return core.replace(re, rep);
    return null;
  }
  function tr(text) {
    if (settings.lang !== 'de' || typeof text !== 'string' || !/[A-Za-z]{2}/.test(text)) return text;
    const hit = trCache.get(text); if (hit !== undefined) return hit;
    const lead = text.match(/^\s*/)[0], core = text.trim(), trail = core ? text.slice(lead.length + core.length) : '';
    let out = trCore(core);
    // Composite messages: translate each piece between " / " and " · " separators.
    if (out === null) out = /\s[\/·]\s/.test(core) ? core.split(/(\s+[\/·]\s+)/).map(p => /[\/·]/.test(p) && !p.trim().replace(/[\/·]/, '') ? p : (trCore(p.trim()) ?? p)).join('') : core;
    out = lead + out + trail; if (trCache.size > 1500) trCache.clear(); trCache.set(text, out); return out;
  }
  // DOM: remember each text node's English source so switching back and forth works, and re-translate whenever code writes text.
  const i18nNodes = new WeakMap();
  function trNode(n) {
    const rec = i18nNodes.get(n), cur = n.nodeValue, en = rec && cur === rec.out ? rec.en : cur, out = tr(en);
    i18nNodes.set(n, { en, out }); if (cur !== out) n.nodeValue = out;
  }
  function trTree(root) {
    if (!root || typeof document.createTreeWalker !== 'function') return;
    if (root.nodeType === 3) { trNode(root); return; }
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(root.nodeName) || root.closest?.('[data-no-i18n]')) return;
    const walker = document.createTreeWalker(root, 4); let n;
    while ((n = walker.nextNode())) if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) && !n.parentNode.closest?.('[data-no-i18n]')) trNode(n);
  }
  function applyLanguage() {
    trCache.clear();
    try { document.documentElement.lang = settings.lang === 'de' ? 'de' : 'en'; } catch { /* ignore */ }
    trTree(document.body);
  }
  if (typeof MutationObserver === 'function' && document.body) {
    new MutationObserver(list => { for (const m of list) { if (m.type === 'characterData') trNode(m.target); else m.addedNodes.forEach(trTree); } })
      .observe(document.body, { childList: true, characterData: true, subtree: true });
  }
  // Canvas text (callouts, finale, HUD on canvas) goes through the same table.
  try {
    const fill = ctx.fillText, stroke = ctx.strokeText;
    if (typeof fill === 'function') { ctx.fillText = function (t, ...a) { return fill.call(this, tr(t), ...a); }; ctx.strokeText = function (t, ...a) { return stroke.call(this, tr(t), ...a); }; }
  } catch { /* fixed context */ }
  settingHooks.lang = () => { applyLanguage(); voiceLanguageChanged(); };
  window.morbidI18n = { tr, apply: applyLanguage };
