#!/usr/bin/env node
// After `cap sync`: the iOS app plays MP3 only (WebKit, see AUDIO_EXT in src/09-audio.js), so the WebM copies of the
// songs and voice lines are left out of its bundle. Android keeps both (WebM first, MP3 as the fallback).
const fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '../ios/App/App/public');
let freed = 0;
const walk = dir => { for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
  const p = path.join(dir, f.name);
  if (f.isDirectory()) walk(p); else if (f.name.endsWith('.webm')) { freed += fs.statSync(p).size; fs.rmSync(p); }
} };
if (fs.existsSync(pub)) walk(pub);
console.log(`iOS bundle: ${Math.round(freed / 1048576)} MB of WebM audio left out`);
