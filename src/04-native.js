  // ==== Native app (the Capacitor builds for the App Store and Google Play): the same game inside a native shell.
  // Native plugins step in where the app's web view falls short: vibration (iOS web views have none), the share sheet
  // (Android web views have none, and neither can download a file) and the Android back button. On the web: inert.
  const capacitor = /** @type {any} */ (typeof window !== 'undefined' ? window : {}).Capacitor;
  const nativeApp = !!(capacitor && typeof capacitor.isNativePlatform === 'function' && capacitor.isNativePlatform());
  const nativePlugin = name => (nativeApp && capacitor.Plugins && capacitor.Plugins[name]) || null;
  // Links that leave the app point at the web version: the app itself runs from a local address.
  const WEB_URL = 'https://jan-frederic.github.io/Zero/';
  const canVibrate = () => !!nativePlugin('Haptics') || (typeof navigator !== 'undefined' && !!navigator.vibrate);
  function vibrate(pattern) {
    const haptics = nativePlugin('Haptics');
    if (!haptics) { navigator.vibrate(pattern); return; }
    // The buzzes of a pattern (every other entry) add up to one native buzz: a light or firm tap, or a rumble.
    const ms = Array.isArray(pattern) ? pattern.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) : pattern;
    const done = ms < 60 ? haptics.impact({ style: ms < 30 ? 'LIGHT' : 'MEDIUM' }) : haptics.vibrate({ duration: Math.min(ms, 600) });
    Promise.resolve(done).catch(() => { /* no haptics hardware */ });
  }
  const blobBase64 = blob => new Promise((done, fail) => {
    const reader = new FileReader(); reader.onload = () => done(String(reader.result).split(',')[1]); reader.onerror = fail; reader.readAsDataURL(blob);
  });
  // The native share sheet; a picture or clip is written to the app's cache first. Resolves true once shared.
  async function nativeShare({ title, text, url, blob = null, name = '' }) {
    const share = nativePlugin('Share'), files = nativePlugin('Filesystem');
    if (!share) return false;
    try {
      const uri = blob && files ? (await files.writeFile({ path: name, data: await blobBase64(blob), directory: 'CACHE' })).uri : null;
      await share.share({ title, text, url, dialogTitle: title, ...(uri ? { files: [uri] } : {}) });
      return true;
    } catch { return false; /* share sheet dismissed */ }
  }
  // Android back button: closes a dialog, pauses or leaves a race like Escape; in the garage it sends the app home.
  if (nativeApp) {
    document.body.classList.add('native-app');
    const app = nativePlugin('App');
    if (app) app.addListener('backButton', () => {
      if (mode === 'menu' && !document.body.classList.contains('dialog-open')) app.minimizeApp();
      else document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    });
  }
