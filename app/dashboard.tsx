import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import FloatingActionButton from "../components/FloatingActionButton";
import { useAuth } from "../contexts/AuthContext";
import AuthService from "../services/authService";

export default function DashboardScreen() {
  const {
    authState,
    logout,
    handleLoginSuccess,
    clearWebViewData,
    getStoredCredentials,
    askToStoreCredentials,
    biometricAvailable,
  } = useAuth();
  const params = useLocalSearchParams();
  const isLoginMode = params.loginMode === "true";
  const isBiometricLogin = params.biometricLogin === "true";

  console.log("🏠 [Dashboard] Parametry URL:", {
    allParams: params,
    loginMode: params.loginMode,
    biometricLogin: params.biometricLogin,
    isLoginMode,
    isBiometricLogin,
  });

  console.log("🏠 [Dashboard] Inicjalizacja dashboardu:", {
    isLoginMode,
    isBiometricLogin,
    isAuthenticated: authState.isAuthenticated,
    hasAccessToken: !!authState.accessToken,
  });

  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [webViewKey, setWebViewKey] = useState(0);
  const [isLoggingIn, setIsLoggingIn] = useState(
    isLoginMode && !authState.isAuthenticated
  );
  const [authUrl, setAuthUrl] = useState<string>("");
  const [codeVerifier, setCodeVerifier] = useState<string>("");
  const [biometricCredentials, setBiometricCredentials] = useState<{
    username: string;
    password: string;
  } | null>(null);
  const [formCredentials, setFormCredentials] = useState<{
    username: string;
    password: string;
  } | null>(null);

  console.log("🏠 [Dashboard] Stan komponentu:", {
    isLoggingIn,
    webViewKey,
    authUrl: authUrl ? "ustawiony" : "brak",
    isLoginMode,
    isBiometricLogin,
    hasBiometricCredentials: !!biometricCredentials,
    hasFormCredentials: !!formCredentials,
  });

  useEffect(() => {
    // Inicjalizuj auth dla normalnego logowania
    if (isLoginMode && !isBiometricLogin && !authState.isAuthenticated) {
      console.log("🏠 [Dashboard] Tryb logowania - inicjalizacja auth...");
      initializeAuth();
    }

    // Pobierz dane biometryczne jeśli jest biometricLogin
    if (isBiometricLogin && !authState.isAuthenticated) {
      console.log("🏠 [Dashboard] Tryb biometryczny - pobieranie danych...");
      initializeBiometricAuth();
    }
  }, [isLoginMode, isBiometricLogin, authState.isAuthenticated]);

  // Obsługa logowania biometrycznego - automatycznie przejdź do normalnego trybu
  useEffect(() => {
    if (isBiometricLogin && authState.isAuthenticated) {
      console.log(
        "🎯 [Dashboard] Logowanie biometryczne zakończone - przejście do normalnego trybu..."
      );
      setIsLoggingIn(false);
      router.replace("/dashboard");
    }
  }, [isBiometricLogin, authState.isAuthenticated]);

  // Wyłącz tryb logowania jeśli użytkownik jest już zalogowany
  useEffect(() => {
    if (isLoginMode && !isBiometricLogin && authState.isAuthenticated) {
      console.log(
        "🎯 [Dashboard] Zwykłe logowanie zakończone - wyłączanie trybu logowania..."
      );
      setIsLoggingIn(false);
      router.replace("/dashboard");
    }
  }, [isLoginMode, isBiometricLogin, authState.isAuthenticated]);

  const initializeAuth = async () => {
    try {
      console.log("Initializing auth in dashboard...");
      const authData = await AuthService.getAuthorizationUrl();
      setAuthUrl(authData.url);
      setCodeVerifier(authData.codeVerifier);
      console.log("Auth initialized successfully");
    } catch (error) {
      console.error("Failed to initialize auth:", error);
      Alert.alert(
        "Błąd inicjalizacji",
        "Nie udało się przygotować logowania. Spróbuj ponownie.",
        [{ text: "OK", onPress: () => router.replace("/login" as any) }]
      );
    }
  };

  const initializeBiometricAuth = async () => {
    try {
      console.log("🔐 [Dashboard] Inicjalizacja logowania biometrycznego...");

      // Pobierz dane logowania z biometrii
      const credentials = await getStoredCredentials();

      if (credentials) {
        console.log("🔐 [Dashboard] Dane biometryczne pobrane:", {
          hasUsername: !!credentials.username,
          hasPassword: !!credentials.password,
        });

        setBiometricCredentials(credentials);

        // Przygotuj również standardowy URL autoryzacji
        const authData = await AuthService.getAuthorizationUrl();
        setAuthUrl(authData.url);
        setCodeVerifier(authData.codeVerifier);

        console.log(
          "🔐 [Dashboard] Gotowe do automatycznego uzupełniania formularza"
        );
      } else {
        console.log(
          "🔐 [Dashboard] Brak danych biometrycznych, przekierowanie do logowania"
        );
        Alert.alert(
          "Brak danych",
          "Nie udało się pobrać zapisanych danych logowania. Użyj standardowego logowania.",
          [{ text: "OK", onPress: () => router.replace("/login") }]
        );
      }
    } catch (error) {
      console.error("🔐 [Dashboard] Błąd inicjalizacji biometrii:", error);
      Alert.alert(
        "Błąd biometrii",
        "Wystąpił problem z danymi biometrycznymi. Użyj standardowego logowania.",
        [{ text: "OK", onPress: () => router.replace("/login") }]
      );
    }
  };

  const handleNavigationStateChange = async (navState: any) => {
    console.log("Navigation state changed:", navState.url);

    if (!isLoggingIn) {
      setCanGoBack(navState.canGoBack);
      setCanGoForward(navState.canGoForward);
      return;
    }

    // Jeśli jesteśmy na stronie logowania i mamy dane biometryczne, uzupełnij formularz
    if (
      isBiometricLogin &&
      biometricCredentials &&
      (navState.url.includes("konto.sandbox-infakt.pl/zaloguj") ||
        navState.url.includes("konto.sandbox-infakt.pl/login"))
    ) {
      console.log("🔐 [Dashboard] Uzupełnianie formularza logowania...");

      setTimeout(() => {
        // Escapowanie danych - ważne dla bezpieczeństwa
        const escapedUsername = biometricCredentials.username
          .replace(/'/g, "\\'")
          .replace(/"/g, '\\"');
        const escapedPassword = biometricCredentials.password
          .replace(/'/g, "\\'")
          .replace(/"/g, '\\"');

        const fillFormScript = `
          (function() {
            try {
              console.log('🔐 [WebView] Rozpoczynanie uzupełniania formularza...');
              
              // Poczekaj aż strona się w pełni załaduje
              const waitForElements = () => {
                return new Promise((resolve) => {
                  const checkElements = () => {
                    // Więcej selektorów dla pola username/email
                    const usernameField = document.querySelector('input[name="username"]') || 
                                         document.querySelector('input[name="email"]') || 
                                         document.querySelector('input[type="email"]') ||
                                         document.querySelector('input[placeholder*="email"]') ||
                                         document.querySelector('input[placeholder*="E-mail"]') ||
                                         document.querySelector('input[placeholder*="login"]') ||
                                         document.querySelector('input[placeholder*="nazwa"]') ||
                                         document.querySelector('input[placeholder*="użytkownika"]') ||
                                         document.querySelector('input[id*="email"]') ||
                                         document.querySelector('input[id*="username"]') ||
                                         document.querySelector('input[id*="login"]') ||
                                         document.querySelector('input[class*="email"]') ||
                                         document.querySelector('input[class*="username"]') ||
                                         document.querySelector('input[class*="login"]') ||
                                         document.querySelector('#username') ||
                                         document.querySelector('#email') ||
                                         document.querySelector('#user_email') ||
                                         document.querySelector('#user_login') ||
                                         document.querySelector('[data-testid*="email"]') ||
                                         document.querySelector('[data-testid*="username"]');
                    
                    // Więcej selektorów dla pola password
                    const passwordField = document.querySelector('input[name="password"]') || 
                                         document.querySelector('input[type="password"]') ||
                                         document.querySelector('input[placeholder*="hasło"]') ||
                                         document.querySelector('input[placeholder*="Hasło"]') ||
                                         document.querySelector('input[placeholder*="password"]') ||
                                         document.querySelector('input[id*="password"]') ||
                                         document.querySelector('input[class*="password"]') ||
                                         document.querySelector('#password') ||
                                         document.querySelector('#user_password') ||
                                         document.querySelector('[data-testid*="password"]');
                    
                    if (usernameField && passwordField) {
                      resolve({ usernameField, passwordField });
                    } else {
                      console.log('🔐 [WebView] Pola jeszcze nie gotowe, czekam...', {
                        username: !!usernameField,
                        password: !!passwordField,
                        allInputs: document.querySelectorAll('input').length
                      });
                      setTimeout(checkElements, 200);
                    }
                  };
                  checkElements();
                });
              };
              
              waitForElements().then(({ usernameField, passwordField }) => {
                console.log('🔐 [WebView] Znalezione pola:', {
                  username: !!usernameField,
                  password: !!passwordField,
                  usernameType: usernameField?.type,
                  usernameName: usernameField?.name,
                  usernameId: usernameField?.id,
                  usernamePlaceholder: usernameField?.placeholder,
                  passwordType: passwordField?.type,
                  passwordName: passwordField?.name,
                  passwordId: passwordField?.id,
                  passwordPlaceholder: passwordField?.placeholder
                });
                
                if (usernameField && passwordField) {
                  // Wyczyść pola przed uzupełnieniem
                  usernameField.value = '';
                  passwordField.value = '';
                  
                  // Uzupełnij pola
                  usernameField.value = '${escapedUsername}';
                  passwordField.value = '${escapedPassword}';
                  
                  // Wywołaj różne eventy aby formularz się zaktualizował
                  const events = ['input', 'change', 'keyup', 'blur'];
                  events.forEach(eventType => {
                    usernameField.dispatchEvent(new Event(eventType, { bubbles: true }));
                    passwordField.dispatchEvent(new Event(eventType, { bubbles: true }));
                  });
                  
                  console.log('🔐 [WebView] ✅ Formularz uzupełniony pomyślnie');
                  console.log('🔐 [WebView] Wartości pól:', {
                    username: usernameField.value ? 'wypełnione' : 'puste',
                    password: passwordField.value ? 'wypełnione' : 'puste'
                  });
                  
                  // Automatyczne wysłanie formularza po chwili
                  setTimeout(() => {
                    // Więcej selektorów dla przycisku submit
                    const submitButton = document.querySelector('button[type="submit"]') || 
                                       document.querySelector('input[type="submit"]') ||
                                       document.querySelector('button:contains("Zaloguj")') ||
                                       document.querySelector('button[value*="Zaloguj"]') ||
                                       document.querySelector('input[value*="Zaloguj"]') ||
                                       document.querySelector('.btn-primary') ||
                                       document.querySelector('.login-button') ||
                                       document.querySelector('.submit-button') ||
                                       document.querySelector('[data-testid*="submit"]') ||
                                       document.querySelector('[data-testid*="login"]') ||
                                       document.querySelector('button[class*="submit"]') ||
                                       document.querySelector('button[class*="login"]');
                    
                    if (submitButton) {
                      console.log('🔐 [WebView] Znaleziono przycisk submit:', {
                        type: submitButton.type,
                        value: submitButton.value,
                        textContent: submitButton.textContent,
                        className: submitButton.className
                      });
                      console.log('🔐 [WebView] Automatyczne wysyłanie formularza...');
                      submitButton.click();
                    } else {
                      console.log('🔐 [WebView] ❌ Nie znaleziono przycisku submit');
                      console.log('🔐 [WebView] Dostępne przyciski:', Array.from(document.querySelectorAll('button')).map(btn => ({
                        type: btn.type,
                        value: btn.value,
                        textContent: btn.textContent?.trim(),
                        className: btn.className
                      })));
                    }
                  }, 1000);
                } else {
                  console.log('🔐 [WebView] ❌ Nie znaleziono wszystkich pól formularza');
                  console.log('🔐 [WebView] Wszystkie inputy na stronie:', Array.from(document.querySelectorAll('input')).map(input => ({
                    type: input.type,
                    name: input.name,
                    id: input.id,
                    placeholder: input.placeholder,
                    className: input.className
                  })));
                }
              });
            } catch (error) {
              console.error('🔐 [WebView] Błąd uzupełniania formularza:', error);
            }
          })();
        `;

        webViewRef.current?.injectJavaScript(fillFormScript);
      }, 2000); // Zwiększony timeout
    }

    // Dla normalnego logowania - wyciągnij dane z formularza przed wysłaniem
    if (
      !isBiometricLogin &&
      (navState.url.includes("konto.sandbox-infakt.pl/zaloguj") ||
        navState.url.includes("konto.sandbox-infakt.pl/login"))
    ) {
      console.log(
        "🔐 [Dashboard] Strona logowania - nasłuchiwanie na wypełnienie formularza..."
      );

      setTimeout(() => {
        const captureFormScript = `
          (function() {
            try {
              console.log('🔐 [WebView] Nasłuchiwanie na formularz logowania...');
              
              const waitForForm = () => {
                return new Promise((resolve) => {
                  const checkForm = () => {
                    // Znajdź formularz logowania
                    const loginForm = document.querySelector('form') || 
                                     document.querySelector('[action*="login"]') ||
                                     document.querySelector('[action*="auth"]') ||
                                     document.querySelector('[method="post"]');
                    
                    if (loginForm) {
                      resolve(loginForm);
                    } else {
                      setTimeout(checkForm, 200);
                    }
                  };
                  checkForm();
                });
              };
              
              waitForForm().then((loginForm) => {
                console.log('🔐 [WebView] Znaleziono formularz logowania');
                
                // Funkcja do przechwytywania danych
                const captureCredentials = () => {
                  const usernameField = document.querySelector('input[name="username"]') || 
                                       document.querySelector('input[name="email"]') || 
                                       document.querySelector('input[type="email"]') ||
                                       document.querySelector('input[placeholder*="email"]') ||
                                       document.querySelector('input[placeholder*="E-mail"]') ||
                                       document.querySelector('input[placeholder*="login"]') ||
                                       document.querySelector('input[placeholder*="nazwa"]') ||
                                       document.querySelector('input[placeholder*="użytkownika"]') ||
                                       document.querySelector('input[id*="email"]') ||
                                       document.querySelector('input[id*="username"]') ||
                                       document.querySelector('input[id*="login"]') ||
                                       document.querySelector('#username') ||
                                       document.querySelector('#email');
                  
                  const passwordField = document.querySelector('input[name="password"]') || 
                                       document.querySelector('input[type="password"]') ||
                                       document.querySelector('#password');
                  
                  if (usernameField && passwordField && usernameField.value && passwordField.value) {
                    console.log('🔐 [WebView] Wysyłanie danych logowania do React Native...', {
                      hasUsername: !!usernameField.value,
                      hasPassword: !!passwordField.value,
                      usernameLength: usernameField.value.length,
                      passwordLength: passwordField.value.length
                    });
                    
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'FORM_CREDENTIALS_CAPTURED',
                      username: usernameField.value,
                      password: passwordField.value
                    }));
                    
                    return true;
                  }
                  return false;
                };
                
                // Dodaj event listener na submit
                loginForm.addEventListener('submit', function(e) {
                  console.log('🔐 [WebView] Przechwycono wysłanie formularza');
                  captureCredentials();
                });
                
                // Nasłuchuj na wszystkie możliwe przyciski submit
                const submitButtons = document.querySelectorAll('button[type="submit"], input[type="submit"], button[value*="Zaloguj"], input[value*="Zaloguj"], .btn-primary, .login-button, .submit-button');
                
                submitButtons.forEach(submitButton => {
                  submitButton.addEventListener('click', function() {
                    console.log('🔐 [WebView] Kliknięto przycisk submit');
                    setTimeout(() => {
                      captureCredentials();
                    }, 100);
                  });
                });
                
                // Dodatkowe nasłuchiwanie na Enter w polach
                const allInputs = document.querySelectorAll('input');
                allInputs.forEach(input => {
                  input.addEventListener('keypress', function(e) {
                    if (e.key === 'Enter') {
                      setTimeout(() => {
                        captureCredentials();
                      }, 100);
                    }
                  });
                });
              });
            } catch (error) {
              console.error('🔐 [WebView] Błąd nasłuchiwania formularza:', error);
            }
          })();
        `;

        webViewRef.current?.injectJavaScript(captureFormScript);
      }, 2000); // Zwiększony timeout
    }

    // Sprawdź callback OAuth2
    if (navState.url.startsWith("infakt://auth/callback")) {
      console.log("Detected redirect URI, processing...");

      try {
        const tokens = await AuthService.handleAuthCallback(
          navState.url,
          codeVerifier
        );
        console.log("Login successful!");

        // Zapisz dane logowania po udanym logowaniu
        if (biometricAvailable) {
          const credentialsToSave = isBiometricLogin
            ? biometricCredentials
            : formCredentials;

          if (credentialsToSave) {
            console.log(
              "🔐 [Dashboard] Zapisywanie danych logowania po udanym logowaniu..."
            );
            await askToStoreCredentials(credentialsToSave);
          }
        }

        handleLoginSuccess(tokens);
        setIsLoggingIn(false);

        setTimeout(() => {
          webViewRef.current?.injectJavaScript(`
            window.location.href = 'https://front.sandbox-infakt.pl';
          `);
        }, 500);
      } catch (error) {
        console.error("Auth callback failed:", error);
        Alert.alert(
          "Błąd logowania",
          "Nie udało się zalogować. Spróbuj ponownie.",
          [{ text: "OK", onPress: () => router.replace("/login" as any) }]
        );
      }
      return;
    }

    // Sprawdź czy użytkownik dotarł do dashboardu inFakt
    if (
      navState.url.includes("front.sandbox-infakt.pl") &&
      (navState.url.includes("/faktury") ||
        navState.url.includes("/start") ||
        navState.url === "https://front.sandbox-infakt.pl/")
    ) {
      console.log("Detected successful login to inFakt dashboard");
      setTimeout(() => {
        extractSessionFromWebView();
      }, 1000);
    }

    setCanGoBack(navState.canGoBack);
    setCanGoForward(navState.canGoForward);
  };

  const extractSessionFromWebView = async () => {
    console.log("Extracting session from WebView...");

    const extractScript = `
      (function() {
        try {
          const accessToken = localStorage.getItem('access_token') || 
                             localStorage.getItem('accessToken') ||
                             localStorage.getItem('token');
          
          const sessionToken = sessionStorage.getItem('access_token') || 
                               sessionStorage.getItem('accessToken') ||
                               sessionStorage.getItem('token');
          
          const cookies = document.cookie;
          const isLoggedIn = !!(accessToken || sessionToken || 
                               cookies.includes('session') || 
                               document.querySelector('[data-user]') ||
                               window.location.pathname.includes('/faktury'));
          
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'SESSION_EXTRACTED',
            accessToken: accessToken,
            sessionToken: sessionToken,
            isLoggedIn: isLoggedIn,
            url: window.location.href
          }));
        } catch (error) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'SESSION_EXTRACTION_ERROR',
            error: error.message
          }));
        }
      })();
    `;

    webViewRef.current?.injectJavaScript(extractScript);
  };

  const handleMessage = async (event: any) => {
    try {
      console.log(
        "🔔 [Dashboard] Otrzymano wiadomość z WebView:",
        event.nativeEvent.data
      );

      const data = JSON.parse(event.nativeEvent.data);
      console.log("🔔 [Dashboard] Sparsowane dane:", data);

      if (data.type === "FORM_CREDENTIALS_CAPTURED") {
        console.log(
          "🔐 [Dashboard] ⭐ PRZECHWYCONO DANE LOGOWANIA Z FORMULARZA! ⭐"
        );
        console.log(
          "🔐 [Dashboard] Przechwycono dane logowania z formularza:",
          {
            hasUsername: !!data.username,
            hasPassword: !!data.password,
            usernameLength: data.username?.length || 0,
            passwordLength: data.password?.length || 0,
            username: data.username
              ? data.username.substring(0, 3) + "***"
              : "brak",
          }
        );

        const newCredentials = {
          username: data.username,
          password: data.password,
        };

        setFormCredentials(newCredentials);

        console.log("🔐 [Dashboard] ✅ Dane zapisane do formCredentials state");
        console.log("🔐 [Dashboard] Stan formCredentials po aktualizacji:", {
          hasFormCredentials: !!newCredentials,
          usernameLength: newCredentials.username?.length || 0,
          passwordLength: newCredentials.password?.length || 0,
        });
      } else if (data.type === "SESSION_EXTRACTED") {
        console.log("🔔 [Dashboard] Wydobywanie sesji z WebView...");

        if (data.isLoggedIn) {
          console.log(
            "🔔 [Dashboard] ⭐ SESJA WYDOBYTA - UŻYTKOWNIK ZALOGOWANY! ⭐"
          );

          const sessionToken =
            data.accessToken || data.sessionToken || `session_${Date.now()}`;
          const tokenResponse = {
            access_token: sessionToken,
            token_type: "Bearer",
            expires_in: 3600,
            scope: "read write",
            created_at: Math.floor(Date.now() / 1000),
          };

          console.log(
            "🔔 [Dashboard] Successfully extracted session, logging in..."
          );

          // Zapisz dane logowania po wydobyciu sesji
          if (biometricAvailable) {
            console.log(
              "🔐 [Dashboard] 🔑 BIOMETRIA DOSTĘPNA - SPRAWDZANIE DANYCH DO ZAPISANIA..."
            );

            const credentialsToSave = isBiometricLogin
              ? biometricCredentials
              : formCredentials;

            console.log("🔐 [Dashboard] Dane do zapisania:", {
              isBiometricLogin,
              hasBiometricCredentials: !!biometricCredentials,
              hasFormCredentials: !!formCredentials,
              credentialsToSave: credentialsToSave ? "dostępne" : "brak",
              selectedSource: isBiometricLogin ? "biometric" : "form",
            });

            if (credentialsToSave) {
              console.log(
                "🔐 [Dashboard] 💾 ZAPISYWANIE DANYCH LOGOWANIA PO WYDOBYCIU SESJI..."
              );
              console.log("🔐 [Dashboard] Szczegóły zapisywanych danych:", {
                hasUsername: !!credentialsToSave.username,
                hasPassword: !!credentialsToSave.password,
                usernameLength: credentialsToSave.username?.length || 0,
                passwordLength: credentialsToSave.password?.length || 0,
              });

              try {
                await askToStoreCredentials(credentialsToSave);
                console.log(
                  "🔐 [Dashboard] ✅ askToStoreCredentials zakończone pomyślnie"
                );
              } catch (error) {
                console.error(
                  "🔐 [Dashboard] ❌ Błąd w askToStoreCredentials:",
                  error
                );
              }
            } else {
              console.log("🔐 [Dashboard] ⚠️ BRAK DANYCH DO ZAPISANIA!");
              console.log("🔐 [Dashboard] Debug info:", {
                isBiometricLogin,
                biometricCredentials: biometricCredentials
                  ? {
                      hasUsername: !!biometricCredentials.username,
                      hasPassword: !!biometricCredentials.password,
                    }
                  : null,
                formCredentials: formCredentials
                  ? {
                      hasUsername: !!formCredentials.username,
                      hasPassword: !!formCredentials.password,
                    }
                  : null,
              });
            }
          } else {
            console.log(
              "🔐 [Dashboard] ⚠️ Biometria niedostępna - pomijanie zapisywania danych"
            );
          }

          handleLoginSuccess(tokenResponse);
          setIsLoggingIn(false);
        } else {
          console.log(
            "🔔 [Dashboard] ⚠️ Wydobyta sesja wskazuje, że użytkownik nie jest zalogowany"
          );
        }
      } else if (data.type === "SESSION_EXTRACTION_ERROR") {
        console.error("🔔 [Dashboard] ❌ Błąd wydobywania sesji:", data.error);
      } else {
        console.log("🔔 [Dashboard] ℹ️ Nieznany typ wiadomości:", data.type);
      }
    } catch (error) {
      console.error(
        "🔔 [Dashboard] ❌ Błąd parsowania wiadomości z WebView:",
        error
      );
      console.error("🔔 [Dashboard] Surowe dane:", event.nativeEvent.data);
    }
  };

  const clearWebView = () => {
    const clearScript = clearWebViewData();
    webViewRef.current?.injectJavaScript(clearScript);
  };

  const handleLogout = async () => {
    Alert.alert("Wylogowanie", "Czy na pewno chcesz się wylogować?", [
      { text: "Anuluj", style: "cancel" },
      {
        text: "Wyloguj",
        style: "destructive",
        onPress: async () => {
          try {
            clearWebView();
            setTimeout(async () => {
              try {
                await logout();
                setCanGoBack(false);
                setCanGoForward(false);
                webViewRef.current?.injectJavaScript(`
                  window.location.href = 'https://front.sandbox-infakt.pl';
                `);
                router.replace("/login" as any);
              } catch (error) {
                console.error("Logout error:", error);
                router.replace("/login" as any);
              }
            }, 1000);
          } catch (error) {
            console.error("Clear WebView error:", error);
            await logout();
            router.replace("/login" as any);
          }
        },
      },
    ]);
  };

  const handleGoBack = () => {
    if (isLoggingIn) {
      router.replace("/login" as any);
    } else {
      webViewRef.current?.goBack();
    }
  };

  const handleGoForward = () => {
    webViewRef.current?.goForward();
  };

  const handleRefresh = () => {
    webViewRef.current?.reload();
  };

  const handleImageCaptured = (imageUri: string) => {
    const script = `
      if (window.postMessage) {
        window.postMessage({
          type: 'IMAGE_CAPTURED',
          imageUri: '${imageUri}'
        }, '*');
      }
    `;
    webViewRef.current?.injectJavaScript(script);
  };

  // Określ URL do załadowania
  const webViewUrl =
    isLoggingIn && authUrl ? authUrl : "https://front.sandbox-infakt.pl";

  console.log("🌐 [Dashboard] WebView URL:", {
    webViewUrl,
    isLoggingIn,
    authUrl: authUrl ? authUrl.substring(0, 50) + "..." : "brak",
  });

  // Skrypt do wstrzykiwania - zawsze dodaj obsługę wiadomości
  const injectedJavaScript = `
    (function() {
      // Jeśli mamy token z React Native, wstrzyknij go do WebView
      ${
        authState.isAuthenticated
          ? `
        if (window.localStorage) {
          window.localStorage.setItem('access_token', '${authState.accessToken}');
          window.localStorage.setItem('token_type', 'Bearer');
        }
        
        if (window.sessionStorage) {
          window.sessionStorage.setItem('access_token', '${authState.accessToken}');
          window.sessionStorage.setItem('token_type', 'Bearer');
        }
        
        const originalFetch = window.fetch;
        window.fetch = function(...args) {
          const [url, options = {}] = args;
          options.headers = {
            ...options.headers,
            'Authorization': 'Bearer ${authState.accessToken}'
          };
          return originalFetch(url, options);
        };
      `
          : ""
      }
      
      // Zawsze dodaj listener dla wiadomości
      window.addEventListener('message', function(event) {
        if (event.data.type === 'IMAGE_CAPTURED') {
          console.log('Image captured:', event.data.imageUri);
        }
      });
      
      // Sprawdź czy jesteśmy już zalogowani w WebView
      const checkLoginStatus = () => {
        const isLoggedIn = !!(
          localStorage.getItem('access_token') ||
          sessionStorage.getItem('access_token') ||
          document.cookie.includes('session') ||
          document.querySelector('[data-user]')
        );
        
        if (isLoggedIn) {
          console.log('User already logged in WebView');
        }
        
        return isLoggedIn;
      };
      
      // Sprawdź po załadowaniu strony
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkLoginStatus);
      } else {
        checkLoginStatus();
      }
    })();
    true;
  `;

  return (
    <SafeAreaView style={styles.container}>
      {/* Navigation bar - ukryj w trybie logowania */}
      {!isLoggingIn && authState.isAuthenticated && (
        <View style={styles.navbar}>
          <View style={styles.navButtons}>
            <TouchableOpacity
              style={[styles.navButton, !canGoBack && styles.navButtonDisabled]}
              onPress={handleGoBack}
              disabled={!canGoBack}
            >
              <Ionicons name="arrow-back" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.navButton,
                !canGoForward && styles.navButtonDisabled,
              ]}
              onPress={handleGoForward}
              disabled={!canGoForward}
            >
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.navButton} onPress={handleRefresh}>
              <Ionicons name="refresh" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out" size={16} color="#fff" />
            <Text style={styles.logoutButtonText}>Wyloguj</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Pasek logowania */}
      {isLoggingIn && (
        <View style={styles.loginBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.replace("/login" as any)}
          >
            <Ionicons name="arrow-back" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.loginTitle}>
            {isBiometricLogin
              ? "Logowanie biometryczne..."
              : "Zaloguj się do inFakt"}
          </Text>
          <View style={styles.placeholder} />
        </View>
      )}

      {/* WebView */}
      <WebView
        key={webViewKey}
        ref={webViewRef}
        source={{ uri: webViewUrl }}
        style={styles.webview}
        injectedJavaScript={injectedJavaScript}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={handleMessage}
        onShouldStartLoadWithRequest={(request) => {
          console.log(
            "🌐 [Dashboard] WebView próbuje załadować URL:",
            request.url
          );
          return true;
        }}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error("WebView error: ", nativeEvent);
          Alert.alert(
            "Błąd ładowania",
            "Nie udało się załadować strony. Sprawdź połączenie internetowe.",
            [{ text: "OK" }]
          );
        }}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.error("HTTP error: ", nativeEvent);
          if (nativeEvent.statusCode === 401) {
            Alert.alert(
              "Błąd autoryzacji",
              "Sesja wygasła. Musisz się zalogować ponownie.",
              [{ text: "OK", onPress: handleLogout }]
            );
          }
        }}
        startInLoadingState
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        mixedContentMode="compatibility"
        userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1 InFaktApp/1.0"
        cacheEnabled={true}
        incognito={false}
        thirdPartyCookiesEnabled={true}
      />

      {/* Floating Action Button - tylko gdy zalogowany */}
      {!isLoggingIn && authState.isAuthenticated && (
        <FloatingActionButton onImageCaptured={handleImageCaptured} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  navbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  navButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  navButton: {
    padding: 8,
    marginRight: 8,
    backgroundColor: "#2196F3",
    borderRadius: 4,
    minWidth: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  navButtonDisabled: {
    backgroundColor: "#ccc",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#ff5722",
    borderRadius: 4,
  },
  logoutButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 4,
  },
  webview: {
    flex: 1,
  },
  loginBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  loginTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  placeholder: {
    width: 40,
  },
});
