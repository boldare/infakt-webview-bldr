# Dokument PRD (Product Requirements Document)

## Projekt: Aplikacja mobilna inFakt (iOS) w React Native
Wersja: 1.0
Data: 14 lipca 2025

## 1. Cel produktu

Zbudować demonstracyjną aplikację inFakt na iOS wykorzystującą React Native + react-native-webview, która:
	1.	Łączy się z istniejącymi web-aplikacjami inFakt:
	- https://konto.sandbox-infakt.pl/ – rejestracja i logowanie (OAuth2 + PKCE).
	- https://front.sandbox-infakt.pl/ – zasadnicza część aplikacji dla klientów.
	2.	Daje wrażenie w pełni natywnej aplikacji, integrując wybrane możliwości systemu iOS.
	3.	Może zostać zaprezentowana w formie działającej aplikacji albo nagrania demonstracyjnego.

## 2. Kontekst i uzasadnienie

Obecna aplikacja inFakt na iOS również opiera się o WebView; wyzwaniem hackathonu jest wykazanie się biegłości w React Native i bridge’owaniu natywnych API z treścią webową, tak aby:
	- skrócić czas developmentu (jedna baza kodu),
	- dodać funkcje, których brak w czystym WebView,
	- zachować (lub poprawić) UX i wydajność.

## 3. Zakres funkcjonalny

Poziom	Funkcjonalność	Krótki opis	Status
MVP	Autoryzacja OAuth2/PKCE	Użytkownik loguje się/rejestruje przez https://konto.sandbox-infakt.pl/	Must-have
	WebView → https://front.sandbox-infakt.pl/	Po zalogowaniu strona klienta w WebView	Must-have
	Nawigacja natywna	Nagłówek, menu, loader, obsługa gestu powrotu	Must-have
Plus	Dostęp do kamery	Upload/skan dokumentów (via react-native-vision-camera lub expo-camera)	Nice-to-have
	Face ID / Touch ID	Szybkie logowanie biometryczne (expo-local-authentication)	Nice-to-have
	Push notyfikacje	APNS + Firebase / Expo Push (powiadomienia o fakturach)	Nice-to-have
	Natywne kontrolki	Date-picker, select itp. wywoływane z formularzy w WebView przez postMessage	Nice-to-have
	„Native look & feel”	Animacje, sheet’y, haptic feedback	Nice-to-have


## 4. Persony i scenariusze

Persona	Motywacja	Scenariusz „happy path”
Księgowy Karol	Szybko sprawdzać faktury klientów	Otwiera aplikację → Face ID → WebView ładuje dashboard → push gdy klient wystawił fakturę
Przedsiębiorca Paula	Wystawiać faktury „w biegu”	Loguje się po raz pierwszy → rejestracja przez OAuth → robi zdjęcie rachunku → wysyła przez WebView


## 5. Wymagania funkcjonalne

ID	Wymaganie	Kryterium akceptacji
F-01	Aplikacja startuje w < 2 s	Cold start measured on iPhone 13
F-02	Proces OAuth kończy się sukcesem	Token dostępny w storage, WebView otrzymuje cookie
F-03	Logout czyści wszystkie dane	Tokeny, cookies, AsyncStorage wyczyszczone
F-04	Kamera działa	Użytkownik może zrobić zdjęcie i widzi je w formularzu
F-05	Face ID działa	95 % prób logowania biometrycznego kończy się sukcesem
F-06	Push notyfikacja otwiera właściwy ekran	Deep link prowadzi do konkretnej faktury


## 6. Wymagania niefunkcjonalne

Kategoria	Wymaganie
Wydajność	FPS ≥ 55 podczas scrollowania WebView
Bezpieczeństwo	Komunikacja HTTPS, token w Keychain
Dostępność	Komponenty reagują na Dynamic Type, VoiceOver opisane
Obsługa błędów	Brak połączenia → ekran offline z przyciskiem „Spróbuj ponownie”


## 7. Architektura i tech-stack

Warstwa	Technologia
UI	React Native 0.74 (Expo SDK 51 lub bare)
WebView	react-native-webview, delegaty onNavigationStateChange, injectJavaScript
Natywne API	Camera: react-native-vision-camera · Face ID: react-native-keychain lub expo-local-authentication · Push: Expo Notifications / Firebase
Stan	zustand lub react-query (token refresh)
Logowanie błędów	Sentry React Native
CI/CD	EAS Build + TestFlight

Diagram sekwencji (uproszczony):
	1.	App → https://konto.sandbox-infakt.pl/ (SafariView / in-app browser)
	2.	https://konto.sandbox-infakt.pl/ → redirect z code_challenge
	3.	App wymienia code na access_token via PKCE
	4.	WebView wczytuje https://front.sandbox-infakt.pl/ z autoryzującym cookie

## 8. Integracje
- OAuth2/PKCE: endpointy zostaną dostarczone (T+1 dzień).
- APNS: certyfikat lub p8 key do pushy (jeśli czas pozwoli).
- Deep-linking: infakt:// + https://front.sandbox-infakt.pl/….

## 9. Metryki sukcesu

Metryka	Cel
Crash-free sessions	≥ 99 %
Czas logowania (średni)	< 5 s
Łączna liczba ukończonych logowań w demo	10+
Engagement	≥ 3 interakcje/uczestnik prezentacji


## 10. Harmonogram (hackathon 48 h)

T	Zadanie
H 0-4 ᵉʰ	Setup repo, skeleton Expo, WebView stub
H 4-12 ᵉʰ	Implement OAuth flow, token storage
H 12-24 ᵉʰ	Nawigacja natywna, loader, error handling
H 24-32 ᵉʰ	Kamera + upload & Face ID (opcjonalnie)
H 32-40 ᵉʰ	Push notifications (opcjonalnie)
H 40-44 ᵉʰ	UX polish, natywne kontrolki, haptics
H 44-48 ᵉʰ	Testy, nagranie demo, final build


## 11. Ryzyka i mitigacje

Ryzyko	Prawd.	Skutek	Plan
Brak czasu na push/e-mail certyfikaty	Śr.	Utrata punktów bonusowych	Zostawiamy stub i filmik z symulatorem
Ograniczenia WebView (np. file input)	Wys.	Zablokuje upload	Bridge z Native FS picker
Zmiany w API OAuth w trakcie hackathonu	Niska	Blokada logowania	Przygotować mock-serwer




## 12. Kryterium „Definition of Done”
	1.	Build uruchamia się na iPhone (min. iOS 15).
	2.	Użytkownik rejestruje/loguje się i widzi swoją stronę inFakt.
	3.	Co najmniej jedna dodatkowa funkcja natywna działa end-to-end.
	4.	Repo zawiera instrukcję README do lokalnego uruchomienia.
	5.	Dostarczono .ipa lub nagranie MP4 ≤ 2 min.



Autor: Olivier Halupczok
Zespół: Boldare
