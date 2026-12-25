#!/usr/bin/env bash
# Generates the retro robot announcer clips in voice/ with espeak-ng + ffmpeg.
# Chain: espeak-ng robot variant -> ring modulation (metallic) -> short comb echo
# -> 7-bit crush at 11 kHz (8-bit-era sampler grit) -> band limit -> mono MP3.
# Usage: tools/make-voice.sh [all|en|de]   (ONLY="slug slug" renders just those clips)
# German clips go to voice/de/; their lines come from the VOICE_DE table in src/09-audio.js.
set -euo pipefail
cd "$(dirname "$0")/.."
WHAT="${1:-all}"; ONLY="${ONLY:-}"; OUT=voice
mkdir -p voice voice/de
wanted() { [ -z "$ONLY" ] || [[ " $ONLY " == *" $1 "* ]]; }
# Each clip as MP3 plus a smaller Opus copy (the game picks WebM where the browser plays it, else the MP3).
opus() { ffmpeg -hide_banner -loglevel error -y -i "$OUT/$1.mp3" -ac 1 -c:a libopus -b:a 32k "$OUT/$1.webm"; }
# Alien: croaky voice pitched up, wobbling ring modulation and a thick chorus.
say_alien() { # slug, text [voice]
  wanted "$1" || return 0
  local tmp; tmp=$(mktemp --suffix=.wav)
  espeak-ng -v "${3:-en-us+croak}" -s 92 -p 30 -a 190 -g 6 -w "$tmp" "$2"
  ffmpeg -loglevel error -y -i "$tmp" -af "asetrate=22050*1.18,aresample=22050,aeval='val(0)*(0.35+0.65*sin(2*PI*(90+40*sin(2*PI*3*t))*t))':c=same,chorus=0.6:0.9:40|55|70:0.5|0.4|0.35:0.3|0.25|0.4:2|1.5|2.5,aecho=0.8:0.6:60|120:0.4|0.25,highpass=f=150,lowpass=f=5000,volume=2.4,alimiter=limit=0.95" -ac 1 -ar 22050 -b:a 48k "$OUT/$1.mp3"
  rm -f "$tmp"; opus "$1"
}
say() { # slug, text [voice] [pitch]
  wanted "$1" || return 0
  local tmp; tmp=$(mktemp --suffix=.wav)
  espeak-ng -v "${3:-en-us+UniversalRobot}" -s 118 -p "${4:-18}" -a 190 -g 4 -w "$tmp" "$2"
  ffmpeg -loglevel error -y -i "$tmp" -af "aeval='val(0)*(0.45+0.55*sin(2*PI*58*t))':c=same,aecho=0.85:0.55:9|17:0.45|0.3,aresample=11025,acrusher=bits=7:mode=lin:mix=0.85:samples=2,highpass=f=180,lowpass=f=3600,volume=2.2,alimiter=limit=0.95" -ac 1 -ar 22050 -b:a 48k "$OUT/$1.mp3"
  rm -f "$tmp"; opus "$1"
}
# Boss death screams: a raw espeak cry bent into something inhuman for each boss.
scream() { # slug, text, voice, pitch, speed, ffmpeg filter chain
  wanted "$1" || return 0
  local tmp; tmp=$(mktemp --suffix=.wav)
  espeak-ng -v "$3" -s "$5" -p "$4" -a 200 -w "$tmp" "$2"
  ffmpeg -loglevel error -y -i "$tmp" -af "$6,highpass=f=90,lowpass=f=7000,volume=2.6,alimiter=limit=0.95" -ac 1 -ar 22050 -b:a 48k "$OUT/$1.mp3"
  rm -f "$tmp"; opus "$1"
}
if [ "$WHAT" != de ]; then
say alien-killer "Alien killer!"
say fatality "Fatality!"
say ufo-obliterated "U F O obliterated!"
say abduct-this "Abduct this!"
say invasion-cancelled "Invasion cancelled!"
say close-encounter "Close encounter of the fatal kind!"
say saucer-smashed "Saucer smashed!"
say green-men-down "Green men down!"
say probe-denied "Probe denied!"
say area-51 "Area fifty one says thank you!"
say toasted-saucer "Toasted saucer!"
say mothership "Mothership will hear about this!"
say ultra-kill "Ultra kill!"
say galactic-humiliation "Galactic humiliation!"
say no-parking "No parking in my sky!"
say return-to-sender "Return to sender!"
# Female robot voice for the hyperdrive.
say hyperdrive-initiated "Hyperdrive initiated!" en-us+anikaRobot 62
say first-place "First place. Flawless victory!"
say mothership-warning "Warning! Mothership approaching!"
say mothership-down "Mothership destroyed. You are a legend!"
say invasion-incoming "Warning! Invasion incoming!"
say_alien congratulations "Congratulations, earthling!"
say next-boss "Warning! Next boss approaching!"
scream scream-overlord "Aaaaaaarrrrrrrgggghhhhhh" en-us+croak 5 70 "asetrate=22050*0.72,aresample=22050,vibrato=f=6:d=0.6,aeval='val(0)*(0.4+0.6*sin(2*PI*28*t))':c=same,aecho=0.8:0.7:90|180:0.45|0.3"
scream scream-cyclops "Noooooooooooooooo" en-us+klatt3 95 75 "asetrate=22050*1.35,aresample=22050,vibrato=f=9:d=0.8,flanger=delay=4:depth=6:speed=1.5,aecho=0.8:0.6:120:0.4"
scream scream-maggot "Eeeeeeeeeeeeeeeeeeek" en-us+female5 99 90 "asetrate=22050*1.6,aresample=22050,vibrato=f=14:d=0.9,chorus=0.6:0.9:20|30:0.6|0.5:0.6|0.9:3|5,aecho=0.7:0.5:40:0.5"
scream scream-robot "Error. Error. System failure. Shutting dowwwn" en-us+UniversalRobot 25 115 "aeval='val(0)*(0.45+0.55*sin(2*PI*70*t))':c=same,aresample=8000,acrusher=bits=5:mode=lin:mix=0.9,aresample=22050,aecho=0.85:0.5:15|30:0.5|0.3"
# Nemesis rivals: a taunt and a defeat line each.
say taunt-vex "Vex here. You are going down, rookie!" en-us+female3 70
say down-vex "Impossible! Vex is out!" en-us+female3 70
say taunt-kronos "Kronos owns this track!" en-us+Mr_Serious 10
say down-kronos "Kronos will return!" en-us+Mr_Serious 10
say taunt-null9 "Null nine. Target acquired." en-us+UniversalRobot 5
say down-null9 "Null nine. Offline." en-us+UniversalRobot 5
say taunt-blaze "Ha! Eat my exhaust!" en-us+Andy 60
say down-blaze "Noooo, my beautiful ship!" en-us+Andy 60

say title "Morbid Racers!" en-us+Mr_Serious 4
say black-hole "Whoa whoa whoa! Massive black hole. Terminator cats attack!"
say time-tunnel "Time warp! Your rivals are fruit now!"
say looping "Loooping!"
say corkscrew "Corkscrew!"
say tube-worm "Tube worm!"
say sky-jump "Sky jump!"
say bridge "Unstable bridge!"
say giant-mech "Giant mech incoming!"
say mech-down "Mech destroyed"
say zero-g "Zero gravity!"
say pit-lane "Pit lane ahead!"
say repair-drone "Repair drone!"
say sand-worm "Sand worm incoming!"
say ice-kraken "Ice kraken incoming!"
say lava-golem "Lava golem incoming!"
say comet-swarm "Comet swarm incoming!"
say beast-down "Beast defeated!"
say feud-won "Feud settled!"
say knocked-out "Knocked out!"
say time-up "Time up!"
say new-game-plus "New game plus unlocked!"
say wing-draft "Get in my slipstream!"
say wing-guard "I have got your back!"
say wing-attack "Going in hot!"
say wing-takedown "Splash one!"
say wing-save "Missile intercepted!"
say wing-level "Wingman level up!"
say teleport "Choose a portal!"
say neon-storm "Neon storm!"
say radio-start-vex "Vex here. Try to keep up, rookie." en-us+female3 70
say radio-pass-vex "Too slow! See you at the finish." en-us+female3 70
say radio-passed-vex "Enjoy the lead while it lasts!" en-us+female3 70
say radio-last-vex "Last lap. Say goodbye to your shield." en-us+female3 70
say radio-feud-vex "You again? This time it is personal." en-us+female3 70
say radio-start-kronos "Kronos is on the grid. Tremble." en-us+Mr_Serious 10
say radio-pass-kronos "Out of my way, insect!" en-us+Mr_Serious 10
say radio-passed-kronos "Kronos lets you pass. For now." en-us+Mr_Serious 10
say radio-last-kronos "Final lap. Kronos never loses twice." en-us+Mr_Serious 10
say radio-feud-kronos "Kronos remembers. Kronos repays." en-us+Mr_Serious 10
say radio-start-null9 "Null nine online. Calculating your defeat." en-us+UniversalRobot 5
say radio-pass-null9 "Overtake complete. Efficiency one hundred percent." en-us+UniversalRobot 5
say radio-passed-null9 "Error. Recalculating." en-us+UniversalRobot 5
say radio-last-null9 "Final lap. Probability of your victory: zero." en-us+UniversalRobot 5
say radio-feud-null9 "Grudge protocol loaded. Target: you." en-us+UniversalRobot 5
say radio-start-blaze "Cameras on me, baby!" en-us+Andy 60
say radio-pass-blaze "Woo! Did you see that move?" en-us+Andy 60
say radio-passed-blaze "Hey! That was my spotlight!" en-us+Andy 60
say radio-last-blaze "Last lap! Time for the big finale!" en-us+Andy 60
say radio-feud-blaze "Rematch! The cameras want a rematch!" en-us+Andy 60
say tube-ride "Tube ride! Drive on the ceiling!"
say pink-hi "Oh hey, you here too?" en-us+anikaRobot 75
say pink-bye "Toodle-oo!" en-us+anikaRobot 75
say wash-cold "Brrr! Cold!" en-us+UniversalRobot 55
say wash-tickle "Hee hee! That tickles!" en-us+UniversalRobot 60
say wash-turbo "Turbo wax activated." en-us+Mr_Serious 8
say bday-sing "Happy birthday!" en-us+anikaRobot 75
say bday-wish "Make a wish!" en-us+Mr_Serious 8
say bday-trick "Trick candles?!" en-us+UniversalRobot 55
say red-come-on "Come on... come on!" en-us+UniversalRobot 55
say red-seriously "Seriously?!" en-us+UniversalRobot 55
say hic-water "Hic! Water... hic!" en-us+UniversalRobot 55
say hic-boo "BOO!" en-us+Mr_Serious 8
say zen-om "Ommm..." en-us+UniversalRobot 40
say zen-calm "Ommm... calm... ommm..." en-us+UniversalRobot 40
say gas-fill "Fill her up, please!" en-us+UniversalRobot 55
say gas-what "How much?!" en-us+UniversalRobot 55
say test-park "Park between the cones, please." en-us+Mr_Serious 8
say test-failed "Failed!" en-us+Mr_Serious 8
say sneeze-ah "Ah... ah..." en-us+UniversalRobot 55
say sneeze-gone "Phew. Gone." en-us+UniversalRobot 55
say gym-more "One more!" en-us+Mr_Serious 8
say gym-light "Light weight..." en-us+UniversalRobot 40
say chili-spicy "Is it spicy?" en-us+UniversalRobot 55
say chili-mild "Nah, totally mild!" en-us+anikaRobot 75
say chili-water "WATER!" en-us+UniversalRobot 70
say photo-cheese "Say cheese!" en-us+anikaRobot 75
say photo-again "One more! And another!" en-us+anikaRobot 75
say dance-move "Your move!" en-us+anikaRobot 75
say dance-faster "Faster? Faster!" en-us+UniversalRobot 60
say lib-shh "Shhh! Quiet please!" en-us+Mr_Serious 8
say lib-shh2 "Shhhhhh!" en-us+Mr_Serious 8
say lib-sorry "Sorry! Sorry!" en-us+UniversalRobot 55
say bowl-gutter "Gutter ball!" en-us+Mr_Serious 8
say bowl-myself "Fine. I'll do it myself!" en-us+UniversalRobot 55
say ice-yum "Mmm, ice cream!" en-us+UniversalRobot 55
say ice-freeze "Brain... freeze..." en-us+UniversalRobot 30
say dj-mofi "Yo yo yo! D J Mo Fi in the house! Party!" en-us+Mr_Serious 8
fi

# German announcer: the same voices and effects, lines from src/09-audio.js (VOICE_DE).
if [ "$WHAT" != en ]; then
OUT=voice/de
de() { say "$1" "$(node tools/voice-de.js "$1")" "de+${2:-UniversalRobot}" "${3:-18}"; }
for slug in alien-killer fatality ufo-obliterated abduct-this invasion-cancelled close-encounter saucer-smashed green-men-down probe-denied \
  area-51 toasted-saucer mothership ultra-kill galactic-humiliation no-parking return-to-sender first-place mothership-warning mothership-down \
  invasion-incoming next-boss black-hole time-tunnel looping tube-ride corkscrew tube-worm sky-jump bridge giant-mech mech-down zero-g teleport neon-storm pit-lane repair-drone sand-worm ice-kraken lava-golem comet-swarm beast-down feud-won knocked-out time-up new-game-plus wing-draft wing-guard wing-attack wing-takedown wing-save wing-level; do de "$slug"; done
de hyperdrive-initiated anikaRobot 62
de pink-hi anikaRobot 75; de pink-bye anikaRobot 75
de wash-cold UniversalRobot 55; de wash-tickle UniversalRobot 60; de wash-turbo Mr_Serious 8
de bday-sing anikaRobot 75
de bday-wish Mr_Serious 8
de bday-trick UniversalRobot 55
de red-come-on UniversalRobot 55
de red-seriously UniversalRobot 55
de hic-water UniversalRobot 55
de hic-boo Mr_Serious 8
de zen-om UniversalRobot 40
de zen-calm UniversalRobot 40
de gas-fill UniversalRobot 55
de gas-what UniversalRobot 55
de test-park Mr_Serious 8
de test-failed Mr_Serious 8
de dj-mofi Mr_Serious 8
de sneeze-ah UniversalRobot 55; de sneeze-gone UniversalRobot 55
de gym-more Mr_Serious 8; de gym-light UniversalRobot 40
de chili-spicy UniversalRobot 55; de chili-mild anikaRobot 75; de chili-water UniversalRobot 70
de photo-cheese anikaRobot 75; de photo-again anikaRobot 75
de dance-move anikaRobot 75; de dance-faster UniversalRobot 60
de lib-shh Mr_Serious 8; de lib-shh2 Mr_Serious 8; de lib-sorry UniversalRobot 55
de bowl-gutter Mr_Serious 8; de bowl-myself UniversalRobot 55
de ice-yum UniversalRobot 55; de ice-freeze UniversalRobot 30
say_alien congratulations "$(node tools/voice-de.js congratulations)" de+croak
scream scream-robot "$(node tools/voice-de.js scream-robot)" de+UniversalRobot 25 115 "aeval='val(0)*(0.45+0.55*sin(2*PI*70*t))':c=same,aresample=8000,acrusher=bits=5:mode=lin:mix=0.9,aresample=22050,aecho=0.85:0.5:15|30:0.5|0.3"
de taunt-vex female3 70; de down-vex female3 70
de taunt-kronos Mr_Serious 10; de down-kronos Mr_Serious 10
de taunt-null9 UniversalRobot 5; de down-null9 UniversalRobot 5
de taunt-blaze Andy 60; de down-blaze Andy 60
de radio-feud-vex female3 70; de radio-feud-kronos Mr_Serious 10; de radio-feud-null9 UniversalRobot 5; de radio-feud-blaze Andy 60; de radio-start-vex female3 70; de radio-pass-vex female3 70; de radio-passed-vex female3 70; de radio-last-vex female3 70; de radio-start-kronos Mr_Serious 10; de radio-pass-kronos Mr_Serious 10; de radio-passed-kronos Mr_Serious 10; de radio-last-kronos Mr_Serious 10; de radio-start-null9 UniversalRobot 5; de radio-pass-null9 UniversalRobot 5; de radio-passed-null9 UniversalRobot 5; de radio-last-null9 UniversalRobot 5; de radio-start-blaze Andy 60; de radio-pass-blaze Andy 60; de radio-passed-blaze Andy 60; de radio-last-blaze Andy 60
fi
