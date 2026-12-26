#!/usr/bin/env node
// Stamps the version from package.json into the app build: the version label in _site/index.html (the web deploy does
// the same) and the iOS project (MARKETING_VERSION 1.66.0, build number 16600). Android reads package.json itself.
// Runs as part of `npm run app:sync`, after tools/build-site.js and before `cap sync` copies _site into the apps.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const version = require(path.join(root, 'package.json')).version;
const [major, minor, patch] = version.split('.').map(n => Number.parseInt(n, 10));
const build = major * 10000 + minor * 100 + patch;
const html = path.join(root, '_site/index.html');
if (fs.existsSync(html)) fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace('id="app-version">dev<', `id="app-version">${version}<`));
const pbx = path.join(root, 'ios/App/App.xcodeproj/project.pbxproj');
fs.writeFileSync(pbx, fs.readFileSync(pbx, 'utf8')
  .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
  .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${build};`));
console.log(`app version ${version} (build ${build})`);
