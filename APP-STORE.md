# Morbid Racers im App Store und bei Google Play

Das Spiel steckt als [Capacitor](https://capacitorjs.com)-App in einer nativen Hülle für iOS und Android. Die App enthält alle Dateien (Spiel, Musik, Stimmen) und läuft komplett offline. Code und Spielstand sind dieselben wie in der Webversion.

## Was im Repo liegt

| Pfad | Inhalt |
| --- | --- |
| `capacitor.config.json` | App-ID `io.github.janfrederic.morbidracers`, Name, Hintergrundfarbe |
| `ios/` | Xcode-Projekt (Swift Package Manager, kein CocoaPods nötig) |
| `android/` | Android-Studio-/Gradle-Projekt |
| `assets/` | Vorlagen für App-Icon und Startbildschirm (aus `icons/icon.svg` gerendert) |
| `src/04-native.js` | Native Haptik, Teilen-Dialog, Android-Zurück-Taste |
| `tools/app-*.js` | Versionsnummer, Icons, iOS-Paket ohne WebM |

## Befehle

| Befehl | Was er tut |
| --- | --- |
| `npm run app:sync` | Baut `_site/`, setzt die Versionsnummer, kopiert alles in beide Apps |
| `npm run app:ios` | Sync, dann Xcode öffnen (nur auf dem Mac) |
| `npm run app:android` | Sync, dann Android Studio öffnen |
| `npm run app:icons` | Icons und Startbildschirme neu erzeugen (nach Änderungen an `icons/icon.svg`) |

Die Versionsnummer kommt aus `package.json`, also aus semantic-release. Aus 1.66.0 wird die Build-Nummer 16600. Nach jedem Release also einmal `npm run app:sync` ausführen.

## Unterschiede zur Webversion

- **Vibration:** läuft über die native Haptik. Damit vibriert das Spiel jetzt auch auf dem iPhone, kurze Stöße als leichte oder feste Taps.
- **Teilen:** Ergebniskarte, Fotos, Zielclip und Strecken-Links öffnen den nativen Teilen-Dialog. Strecken-Links zeigen auf die Webversion.
- **Zurück-Taste (Android):** schließt Dialoge und pausiert das Rennen wie Esc; in der Garage schickt sie die App in den Hintergrund.
- **Bildschirm:** Statusleiste und Navigationsleiste sind ausgeblendet, der Bildschirm bleibt an.
- **Ausgeblendet:** Service Worker, Update-Banner, Installieren-Knopf und Vollbild-Knopf.
- **Audio auf iOS:** iOS spielt immer MP3, die WebM-Dateien fehlen im iOS-Paket (rund 29 MB kleiner).

## Android-Test ohne Store

- **Zu jedem Release** hängt die CI eine Test-APK an: `morbid-racers-<version>.apk` unter [Releases](https://github.com/Jan-Frederic/Zero/releases).
- **Zu jedem PR, der die App betrifft,** baut der Workflow *Native apps* eine APK als Artefakt.
- **Installieren:** Datei aufs Handy laden, öffnen und „Unbekannte Apps installieren“ für Browser oder Dateimanager erlauben.

Diese APKs sind mit einem Debug-Schlüssel signiert und nur zum Testen gedacht, nicht für den Play Store.

## Google Play

1. **Entwicklerkonto** auf <https://play.google.com/console> anlegen (einmalig 25 $).
2. **Upload-Schlüssel** einmalig erzeugen und gut sichern. Ohne ihn kannst du keine Updates mehr hochladen.
   ```sh
   keytool -genkey -v -keystore ~/morbid-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
3. **`android/keystore.properties`** anlegen. Die Datei ist in `.gitignore` und darf nie committet werden.
   ```properties
   storeFile=/Pfad/zu/morbid-upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```
4. **App-Bundle bauen:** `npm run app:sync && cd android && ./gradlew bundleRelease`. Das Ergebnis liegt unter `android/app/build/outputs/bundle/release/app-release.aab`.
5. **In der Play Console:**
   - App anlegen und das AAB hochladen.
   - Store-Eintrag ausfüllen: Texte, Icon 512×512 aus `icons/icon-512.png`, Feature-Grafik 1024×500, Screenshots.
   - Datenschutz-URL eintragen.
   - Fragebogen „Datensicherheit“: Die App sammelt und teilt keine Daten.
   - Inhaltsfreigabe per IARC-Fragebogen: Comic-Gewalt, simuliertes Glücksspiel (Wettbüro), Songtitel.
6. **Neue private Konten** müssen vor der Veröffentlichung 14 Tage lang mit mindestens 12 Testern geschlossen testen.

## Apple App Store

Du brauchst einen Mac mit Xcode und das [Apple Developer Program](https://developer.apple.com/programs/) (99 € pro Jahr).

1. `npm ci && npm run app:ios`. Xcode öffnet sich.
2. **In Xcode:** Target *App* → *Signing & Capabilities* → dein Team auswählen. Xcode registriert die Bundle-ID und erstellt die Zertifikate.
3. **Auf dem eigenen iPhone testen:** Gerät per Kabel anschließen und ▶ drücken.
4. **In [App Store Connect](https://appstoreconnect.apple.com)** eine neue App mit derselben Bundle-ID anlegen.
5. **Hochladen:** In Xcode *Product → Archive* und dann *Distribute App → App Store Connect*. Die Exportfrage zur Verschlüsselung ist bereits beantwortet (`ITSAppUsesNonExemptEncryption = false`).
6. **TestFlight:** Der Build erscheint nach ein paar Minuten und lässt sich auf eigenen Geräten installieren.
7. **Store-Eintrag:**
   - Beschreibung, Schlüsselwörter, Support-URL und Datenschutz-URL.
   - Screenshots für das 6,9-Zoll-iPhone, außerdem 13-Zoll-iPad, da die App auch auf dem iPad läuft.
   - App-Datenschutz: „Keine Daten erfasst“.
   - EU-Händlerstatus angeben. Als Händler werden Adresse, Telefon und E-Mail öffentlich angezeigt.
8. **Altersfreigabe:** Comic-Gewalt (Laser, Explosionen) und simuliertes Glücksspiel (Wettbüro, nur mit Spielwährung) ehrlich angeben. Songtitel wie „Porno Shop Bob“ und „100 Bitch“ sind im Spiel zu sehen. Beides kann die Altersfreigabe erhöhen.
9. **Zur Prüfung einreichen.** Die Prüfung dauert meist ein bis drei Tage.

## Vor dem ersten Upload klären

- **Bundle-ID / Application-ID:** `io.github.janfrederic.morbidracers` ist nach dem ersten Upload nicht mehr änderbar. Für eine andere ID diese Stellen anpassen:
  - `appId` in `capacitor.config.json`
  - `namespace` und `applicationId` in `android/app/build.gradle`, außerdem den Java-Paketordner
  - `PRODUCT_BUNDLE_IDENTIFIER` im Xcode-Projekt
- **Rechte:** Du brauchst die Rechte an Musik (Morbid Fingers), Stimmen und Bildern.
- **Datenschutzerklärung:** Beide Stores verlangen eine URL, auch wenn die App keine Daten sammelt. Nach DSGVO müssen Name und Anschrift des Verantwortlichen darin stehen.
- **Geld verdienen:** Wer später Credits oder Ähnliches verkaufen will, muss den In-App-Kauf von Apple bzw. Google nutzen.
