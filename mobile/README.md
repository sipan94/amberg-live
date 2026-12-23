# Amberg Live – App (iPhone & Android)

Expo / React Native. Holt alle Daten über die App-API der Website (`/api/v1`, siehe
[../docs/API.md](../docs/API.md)). Texte der App: `src/i18n/de.ts`, Farben: `src/theme.ts`
(Petrolgrün, weiße Blöcke, kräftige Kategorie-Farben – dieselben Werte wie `tailwind.config.js` der Website).

## Auf dem eigenen Handy testen (Expo Go)

Voraussetzung: Handy und Computer im **selben WLAN**.

1. **Expo Go** aus dem App Store / Play Store installieren.
2. Die Website so starten, dass das Handy sie erreicht (`--host 0.0.0.0`):

   ```bash
   .venv\Scripts\flask.exe run --debug --host 0.0.0.0 --port 5000
   ```

   Windows fragt beim ersten Mal nach der Firewall → **Private Netzwerke** erlauben.
3. In einem zweiten Terminal die App starten:

   ```bash
   cd mobile
   npm start
   ```

4. Den QR-Code scannen: iPhone mit der Kamera-App, Android direkt in Expo Go.

Die App findet den Server von selbst (gleiche Adresse wie der Computer, Port 5000).
Für einen anderen Server: `EXPO_PUBLIC_API_URL=https://… npm start`.

## Struktur

```
src/app/              Bildschirme (Expo Router: jede Datei = ein Bildschirm)
  (tabs)/             Start, Termine, Angebote, Orte, Konto
  events/[slug].tsx   Veranstaltung (Merken, Kalender, Teilen, Route, Karte)
  offers/[slug].tsx   Angebot
  places/[slug].tsx   Geschäft / Verein
  favorites.tsx       Merkliste mit Erinnerungen
  login / register / forgot-password   Konto
  settings/           Passwort ändern, Konto löschen
  dashboard/          Mein Bereich: Profil, Veranstaltungen, Angebote (mit Bild-Upload)
  admin/              Verwaltung: Prüfen, Inhalte, Nutzer, Kategorien, Protokoll, Zahlen
src/components/       Karten, Buttons, Filter, Karte (Leaflet in WebView)
src/lib/favorites.tsx Merkliste + Erinnerungen (nur auf dem Handy)
src/lib/forms.ts      Formulare wie im Browser senden (multipart, Bilder)
src/lib/api.ts        Verbindung zur API (Token, Fehler auf Deutsch)
src/lib/query.ts      Zwischenspeicher, Offline-Daten, Aktualisierung
src/lib/toast.ts      kurze Meldungen: toast("Gespeichert")
src/lib/time.ts       Amberger Uhrzeiten, unabhängig von der Zeitzone des Handys
src/lib/auth.tsx      Login-Status, Token im sicheren Speicher des Handys
src/i18n/de.ts        alle Texte der App
src/theme.ts          Farben, Schrift, Abstände
```

## Icons und Store

- Icons und Startbild: `python scripts/make_app_icons.py` (im Hauptordner) erzeugt alle Bilder in `assets/`.
- Cloud-Builds und Veröffentlichung: [../docs/APP-STORES.md](../docs/APP-STORES.md).

## Prüfen

```bash
npm run check     # Typen, ESLint und Logik-Tests (tests/)
npx expo-doctor
```

## Hinweise

- **Offline:** Öffentliche Daten (Termine, Angebote, Orte) bleiben eine Woche auf dem Handy. Konto- und
  Admin-Daten werden nie zwischengespeichert. Neue Abfragen nur dann in `PUBLIC` (`src/lib/query.ts`)
  aufnehmen, wenn sie wirklich öffentlich sind.
- Fotos werden vor dem Hochladen auf höchstens 2000 px verkleinert (`src/lib/forms.ts`).
- Karte wie auf der Website: OpenStreetMap lädt erst nach Zustimmung, Leaflet kommt vom eigenen Server.
- Merkliste und Erinnerungen bleiben auf dem Handy (lokale Mitteilungen, kein Push-Server).
- Überschriften in Bricolage Grotesque (in die App eingebaut), Text in der Schrift des Handys – nichts wird nachgeladen.
- Der Login-Token liegt im Schlüsselbund (iOS) bzw. Keystore (Android), nie im normalen App-Speicher.
- Unter Windows mit Smart App Control kann `npx expo export` am Hermes-Compiler scheitern;
  für Expo Go ist das egal, die Store-Builds laufen später in der Cloud (EAS).
