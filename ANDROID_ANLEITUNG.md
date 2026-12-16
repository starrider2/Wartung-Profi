# Eigene Android-App (.apk) erstellen — WartungsProfi

Dieses Projekt ist mit **Capacitor** vorbereitet, sodass Sie daraus eine vollwertige, eigenständige Android-App (`.apk`) für Ihr Handy erstellen können. Die App funktioniert komplett ohne Internetverbindung und ohne Browser auf dem Smartphone.

## Weg 1: Automatisch ohne Android Studio (über GitHub Actions)

1. Klicken Sie in Google AI Studio auf **GitHub / Push**, um dieses Projekt in ein eigenes GitHub-Repository zu übertragen.
2. Öffnen Sie Ihr Repository auf **github.com** und gehen Sie oben auf den Reiter **Actions**.
3. Wählen Sie den Workflow **„Build Android APK“** (wird beim Push automatisch gestartet oder kann über *Run workflow* manuell gestartet werden).
4. Nach ca. 2–3 Minuten erscheint ganz unten unter **Artifacts** die Datei **`WartungsProfi-Android-APK`**.
5. Laden Sie das ZIP herunter, entpacken Sie die Datei `app-debug.apk` und kopieren Sie sie auf Ihr Android-Handy.
6. Tippen Sie auf dem Handy auf `app-debug.apk` und bestätigen Sie **„Installieren“** (falls gefragt, Installation aus dieser Quelle einmalig erlauben).

## Weg 2: Lokal mit Android Studio

1. Laden Sie das Projekt herunter und führen Sie im Projektordner aus:
   ```bash
   npm install
   npm run android:sync
   npx cap open android
   ```
2. In Android Studio wählen Sie im Menü **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. Die fertige APK liegt anschließend unter `android/app/build/outputs/apk/debug/app-debug.apk`.
