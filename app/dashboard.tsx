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
  const { authState, logout, handleLoginSuccess, clearWebViewData } = useAuth();
  const params = useLocalSearchParams();
  const isLoginMode = params.loginMode === "true";

  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [webViewKey, setWebViewKey] = useState(0);
  const [isLoggingIn, setIsLoggingIn] = useState(isLoginMode);
  const [authUrl, setAuthUrl] = useState<string>("");
  const [codeVerifier, setCodeVerifier] = useState<string>("");

  useEffect(() => {
    if (isLoginMode && !authState.isAuthenticated) {
      initializeAuth();
    }
  }, [isLoginMode, authState.isAuthenticated]);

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

  const handleNavigationStateChange = async (navState: any) => {
    console.log("Navigation state changed:", navState.url);

    if (!isLoggingIn) {
      // Normalny tryb - tylko aktualizuj stan nawigacji
      setCanGoBack(navState.canGoBack);
      setCanGoForward(navState.canGoForward);
      return;
    }

    // Tryb logowania - sprawdź czy to callback OAuth2
    if (navState.url.startsWith("infakt://auth/callback")) {
      console.log("Detected redirect URI, processing...");

      try {
        const tokens = await AuthService.handleAuthCallback(
          navState.url,
          codeVerifier
        );
        console.log("Login successful!");
        handleLoginSuccess(tokens);
        setIsLoggingIn(false);

        // Przekieruj do głównej strony inFakt po udanym logowaniu
        setTimeout(() => {
          setWebViewKey((prev) => prev + 1);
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

    // Sprawdź czy użytkownik dotarł do dashboardu inFakt (alternatywna metoda)
    if (
      navState.url.includes("front.sandbox-infakt.pl") &&
      (navState.url.includes("/faktury") ||
        navState.url.includes("/start") ||
        navState.url === "https://front.sandbox-infakt.pl/")
    ) {
      console.log("Detected successful login to inFakt dashboard");

      // Spróbuj wydobyć sesję z WebView
      setTimeout(() => {
        extractSessionFromWebView();
      }, 1000);
    }

    // Aktualizuj stan nawigacji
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

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log("Received message from WebView:", data);

      if (data.type === "SESSION_EXTRACTED") {
        if (data.isLoggedIn) {
          const sessionToken =
            data.accessToken || data.sessionToken || `session_${Date.now()}`;
          const tokenResponse = {
            access_token: sessionToken,
            token_type: "Bearer",
            expires_in: 3600,
            scope: "read write",
            created_at: Math.floor(Date.now() / 1000),
          };

          console.log("Successfully extracted session, logging in...");
          handleLoginSuccess(tokenResponse);
          setIsLoggingIn(false);
        }
      } else if (data.type === "SESSION_EXTRACTION_ERROR") {
        console.error("Session extraction error:", data.error);
      }
    } catch (error) {
      console.error("Failed to parse WebView message:", error);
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
                setWebViewKey((prev) => prev + 1);
                setCanGoBack(false);
                setCanGoForward(false);
                router.replace("/login" as any);
              } catch (error) {
                console.error("Logout error:", error);
                router.replace("/login" as any);
              }
            }, 1000);
          } catch (error) {
            console.error("Clear WebView error:", error);
            await logout();
            setWebViewKey((prev) => prev + 1);
            router.replace("/login" as any);
          }
        },
      },
    ]);
  };

  const handleGoBack = () => {
    if (isLoggingIn) {
      // W trybie logowania, cofnij do ekranu logowania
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

  // Skrypt do wstrzykiwania (tylko gdy użytkownik jest zalogowany)
  const injectedJavaScript = authState.isAuthenticated
    ? `
    (function() {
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
      
      window.addEventListener('message', function(event) {
        if (event.data.type === 'IMAGE_CAPTURED') {
          console.log('Image captured:', event.data.imageUri);
        }
      });
    })();
    true;
  `
    : "";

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
          <Text style={styles.loginTitle}>Zaloguj się do inFakt</Text>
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
        cacheEnabled={false}
        incognito={isLoggingIn}
        thirdPartyCookiesEnabled={false}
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
