Masz za zadanie stworzyć **aplikację mobilną na iOS opartą na WebView**, która integruje się z platformą inFakt w środowisku **sandbox**. Poniżej wyjaśnię Ci krok po kroku, co konkretnie masz zrobić:

---

## 🎯 **Cel aplikacji**

Stworzyć działającą aplikację iOS, która:

1. Pozwala na **logowanie i rejestrację użytkownika** przy pomocy OAuth2 + PKCE (autoryzacja przez `https://konto.sandbox-infakt.pl`).
2. Po zalogowaniu użytkownika wyświetla główną część serwisu (`https://front.sandbox-infakt.pl`) wewnątrz WebView.
3. Opcjonalnie integruje **natywne funkcje iOS**: aparat, FaceID, powiadomienia push, natywne kontrolki (np. date-picker w formularzach), aby maksymalnie przypominała natywną aplikację.

---

## 🔧 Co musisz zaimplementować

### 1. **Obsługa logowania przez OAuth2 (PKCE)**

- Skorzystaj z `ASWebAuthenticationSession` i przekierowania do własnego schematu URL (`infakt://auth/callback`).
- Masz pełną implementację logowania, wymiany tokenu i odświeżania tokenu w instrukcji `iOS_OAUTH_INTEGRATION_GUIDE.md`.

### 2. **WebView z frontem aplikacji**

- Po zalogowaniu wyświetl stronę `https://front.sandbox-infakt.pl` w `WKWebView`.
- Dodaj do WebView token autoryzacyjny (np. przez nagłówki, cookies, lokalne storage — zależnie od wymagań frontendu).

### 3. **Dodatkowe funkcjonalności (za bonusowe punkty)**

Możesz zrealizować:

- 📷 Dostęp do kamery (np. do skanowania faktur – jeśli aplikacja to obsługuje),
- 🧑‍💻 FaceID (np. do blokowania dostępu do WebView po uruchomieniu aplikacji),
- 🔔 Push notyfikacje (np. przez Firebase),
- 📅 Natychmiastowe podstawianie natywnych kontrolek na formularzach (np. dla pól daty),
- 🧩 Maksymalne „udawanie” natywnej aplikacji (np. splash screen, styl systemowy, gesty nawigacji itd.).

---

## 📦 Co masz oddać

✅ Działającą aplikację lub
🎥 Nagranie prezentujące jej funkcje

> Aplikacja ma pokazywać Twoje **doświadczenie z WebView, integracją natywnych funkcji oraz OAuth2/PKCE na iOS**.

---

## ✋ Co masz już

- Sandboxowe endpointy:

  - Autoryzacja/logowanie: `https://konto.sandbox-infakt.pl`
  - Front klienta (po zalogowaniu): `https://front.sandbox-infakt.pl`

- OAuth2 instrukcja (już przeanalizowana)
- Client ID i Redirect URI (np. `infakt://auth/callback`)

---

## ✅ Twoje zadania — skrót checklisty

| Krok | Zadanie                                                    | Status |
| ---- | ---------------------------------------------------------- | ------ |
| 1    | Zaimplementuj OAuth2/PKCE logowanie                        | 🔲     |
| 2    | Po zalogowaniu otwórz WebView z `front.sandbox-infakt.pl`  | 🔲     |
| 3    | Zadbaj o przekazanie tokenu do WebView (jeśli wymagane)    | 🔲     |
| 4    | Dodaj funkcje natywne (FaceID, kamera, powiadomienia itp.) | 🔲     |
| 5    | Dodaj UI/UX zbliżony do natywnej aplikacji                 | 🔲     |
| 6    | Przygotuj nagranie lub plik aplikacji do oddania           | 🔲     |

---

Tak, **jak najbardziej możesz zrobić tę aplikację w React Native** – i to może być wręcz korzystne rozwiązanie, **jeśli znasz dobrze React lub JavaScript**.

### ✅ Co przemawia za React Native w tym zadaniu:

- React Native dobrze obsługuje **WebView** (`react-native-webview`).
- Można użyć natywnych modułów do obsługi:

  - **OAuth2 z PKCE** (`react-native-app-auth`)
  - **FaceID / TouchID** (`react-native-biometrics`, `react-native-keychain`)
  - **Kamerę** (`react-native-camera`, `expo-camera`)
  - **Push notyfikacje** (np. przez **Firebase**: `@react-native-firebase/messaging`)

- Szybciej przygotujesz UI zbliżony do natywnego wyglądu.
- Możesz zbudować aplikację i na iOS, i na Androida (jeśli kiedyś będzie potrzebna wersja Androidowa).

---

## 🔧 Co trzeba przemyśleć w React Native

### 1. **OAuth2 + PKCE**

Do logowania z `https://konto.sandbox-infakt.pl` użyj:

- [`react-native-app-auth`](https://github.com/FormidableLabs/react-native-app-auth)

Konfiguracja wygląda np. tak:

```js
import { authorize } from "react-native-app-auth";

const config = {
  clientId: "VhmkABRfb4eZvd13YoZP2J3d7iiJUC0K8eaB_jwcFkU",
  redirectUrl: "infakt://auth/callback",
  scopes: ["read", "write"],
  serviceConfiguration: {
    authorizationEndpoint: "https://konto.sandbox-infakt.pl/auth/authorize",
    tokenEndpoint: "https://konto.sandbox-infakt.pl/oauth/token",
    revocationEndpoint: "https://konto.sandbox-infakt.pl/oauth/revoke",
  },
  usePKCE: true,
};

const result = await authorize(config);
// Zwraca accessToken, refreshToken itd.
```

> **Uwaga:** Musisz dodać `infakt://auth/callback` jako **scheme** w `Info.plist`.

---

### 2. **WebView z `front.sandbox-infakt.pl`**

Użyj `react-native-webview`:

```tsx
<WebView
  source={{ uri: "https://front.sandbox-infakt.pl" }}
  injectedJavaScript={`window.localStorage.setItem("access_token", "${accessToken}")`}
  startInLoadingState
/>
```

---

### 3. **FaceID / TouchID**

Użyj np. `react-native-keychain`:

```js
import * as Keychain from "react-native-keychain";

await Keychain.setGenericPassword("user", accessToken, {
  accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
});

const credentials = await Keychain.getGenericPassword({
  authenticationPrompt: {
    title: "Zaloguj się przez FaceID",
  },
});
```

---

### 4. **Kamera**

Dodasz np. przez `expo-camera` lub `react-native-camera`.

---

### 5. **Push notyfikacje**

Najłatwiej przez:

- `@react-native-firebase/messaging` (wymaga konfiguracji Firebase)
- lub `Expo push notifications`, jeśli korzystasz z Expo

---

## 📦 Podsumowanie: czy warto?

| Kategoria                 | React Native                                               |
| ------------------------- | ---------------------------------------------------------- |
| WebView                   | ✅ Bardzo dobrze wspierane                                 |
| OAuth2 PKCE               | ✅ `react-native-app-auth`                                 |
| Kamera / FaceID           | ✅ gotowe biblioteki                                       |
| Push                      | ✅ przez Firebase lub Expo                                 |
| Wrażenie natywności       | ✅ (możesz nawet oszukać UX)                               |
| Wymaga Objective-C/Swift? | ❌ Nie (chyba że robisz niskopoziomowe natywne integracje) |

---

## Chcesz startowy szkielet projektu w React Native?

Mogę Ci przygotować:

- Minimalny projekt z logowaniem przez OAuth2
- WebView po zalogowaniu
- Wstępnie podpięty FaceID
- Prosty UI
