
# TravelOnTheGravel — aplikacja mobilna

Aplikacja mobilna służąca do tworzenia i prowadzenia
dziennika podróży. Umożliwia przeglądanie własnych wyjazdów,
zarządzanie podróżami oraz prezentowanie odwiedzonych miejsc
i statystyk.

## Technologie

**Aplikacja mobilna:**
- React Native
- Expo
- Expo Router
- TypeScript

**Backend:**
- Java / Spring Boot
- REST API
- PostgreSQL
- Docker

## Mapy

Aplikacja używa `react-native-maps` dobranego przez `npx expo install`.
Biblioteka działa w Expo Go na Androidzie i iOS, więc mapę można testować
bez tworzenia development builda. Domyślnie korzysta z Google Maps na
Androidzie i Apple Maps na iOS. W buildach produkcyjnych używających
Google Maps wymagane są klucze API skonfigurowane zgodnie z dokumentacją
[Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/).

Mobilna zakładka mapy pokazuje trasy ze wszystkich podróży zalogowanego
użytkownika oraz wyróżnia odwiedzone państwa. Granice państw pochodzą z
danych Natural Earth w skali 1:50m, dołączonych lokalnie w
`assets/data/countries-50m.json` (dane w domenie publicznej).

Widok mapy w wersji webowej pozostaje placeholderem, ponieważ
`react-native-maps` nie obsługuje weba.

## Wymagania

Do uruchomienia projektu potrzebne są:

- Node.js i npm
- Docker Desktop
- Android Studio z emulatorem Androida
- Android SDK

## Uruchomienie projektu

### 1. Uruchomienie backendu

Przejdź do głównego katalogu repozytorium i uruchom:

```powershell
docker compose up -d
```

Sprawdź, czy API działa:

```powershell
curl.exe http://localhost:8080/actuator/health
```

Poprawna odpowiedź powinna zawierać:

```json
{
  "status": "UP"
}
```

### 2. Instalacja zależności aplikacji

Przejdź do katalogu `mobile`:

```powershell
cd mobile
npm ci
```

### 3. Konfiguracja połączenia z API

Jeżeli plik `.env.local` jeszcze nie istnieje, utwórz go
na podstawie pliku przykładowego:

```powershell
Copy-Item .env.example .env.local
```

W pliku `.env.local` ustaw:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:8080
```

Ta konfiguracja jest przeznaczona do lokalnych testów
na emulatorze Androida z użyciem przekierowania ADB.

### 4. Uruchomienie emulatora

Uruchom emulator Androida w Android Studio.

W PowerShell ustaw ścieżkę do Android SDK:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "$env:ANDROID_HOME\emulator;$env:ANDROID_HOME\platform-tools;$env:Path"
```

Sprawdź połączenie z emulatorem:

```powershell
adb devices
```

Następnie przekieruj port backendu:

```powershell
adb reverse tcp:8080 tcp:8080
```

Przekierowanie należy ponowić po ponownym uruchomieniu
emulatora.

### 5. Uruchomienie aplikacji mobilnej

W katalogu `mobile` wykonaj:

```powershell
npx expo start --android
```

Aplikacja zostanie uruchomiona w emulatorze Androida.

### 6. Sprawdzenie poprawności kodu

Sprawdź typy TypeScript:

```powershell
npx tsc --noEmit
```

Jeżeli polecenie nie wyświetli błędów, kontrola typów
zakończyła się pomyślnie.
