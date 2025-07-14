import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, SafeAreaView, StyleSheet } from "react-native";
import { AuthWebView, AuthWebViewRef } from "../components/AuthWebView";
import FloatingActionButton from "../components/FloatingActionButton";
import { LoginBar } from "../components/LoginBar";
import { NavigationBar } from "../components/NavigationBar";
import { useAuth } from "../contexts/AuthContext";
import { useAuthState } from "../hooks/useAuthState";
import { useBiometricAuth } from "../hooks/useBiometricAuth";
import { useFormCapture } from "../hooks/useFormCapture";
import { useOAuth } from "../hooks/useOAuth";
import { useWebViewMessages } from "../hooks/useWebViewMessages";
import {
  createImageCaptureScript,
  createRedirectScript,
} from "../utils/webViewScripts";

export default function DashboardScreen() {
  const { authState, handleLoginSuccess } = useAuth();
  const params = useLocalSearchParams();
  const isLoginMode = params.loginMode === "true";
  const isBiometricLogin = params.biometricLogin === "true";

  const webViewRef = useRef<AuthWebViewRef>(null);
  const [credentialsSaved, setCredentialsSaved] = useState(false);

  // Use hooks for state management
  const authStateHook = useAuthState({
    isLoginMode,
    isBiometricLogin,
  });

  const formCapture = useFormCapture();
  const biometricAuth = useBiometricAuth();

  const oauth = useOAuth({
    onSuccess: handleLoginSuccess,
  });

  const webViewMessages = useWebViewMessages({
    onFormCredentialsCaptured: (credentials) => {
      formCapture.setFormCredentials(credentials);
    },
    onSessionExtracted: async (sessionData) => {
      // Create token from session and login
      const tokenResponse =
        webViewMessages.createSessionTokenResponse(sessionData);
      handleLoginSuccess(tokenResponse);
      authStateHook.setIsLoggingIn(false);

      // Save login credentials if available - AFTER handleLoginSuccess sets isAuthenticated = true
      if (!credentialsSaved) {
        const credentialsForSaving =
          formCapture.getCredentialsForSaving(isBiometricLogin);

        if (credentialsForSaving) {
          await biometricAuth.promptToStoreCredentials(credentialsForSaving);
          setCredentialsSaved(true); // Oznacz że dane zostały zapisane
        }
      }
    },
    onSessionExtractionError: (error) => {
      console.error("🔔 [Dashboard] Session extraction error:", error);
    },
  });

  useEffect(() => {
    if (isLoginMode && !isBiometricLogin && !authState.isAuthenticated) {
      setCredentialsSaved(false);
      oauth.initializeAuth();
    }
  }, [isLoginMode, isBiometricLogin, authState.isAuthenticated]);

  useEffect(() => {
    if (isBiometricLogin && !authState.isAuthenticated) {
      initializeBiometricAuth();
    }
  }, [isBiometricLogin, authState.isAuthenticated]);

  const initializeBiometricAuth = async () => {
    try {
      // Pobierz dane logowania z biometrii
      const credentials = await biometricAuth.loadStoredCredentials();

      if (credentials) {
        formCapture.setBiometricCredentials(credentials);
        await oauth.initializeAuth();
      } else {
        Alert.alert(
          "Brak danych",
          "Nie udało się pobrać zapisanych danych logowania. Użyj standardowego logowania.",
          [{ text: "OK", onPress: () => authStateHook.handleLogout() }]
        );
      }
    } catch (error) {
      console.error("🔐 [Dashboard] Błąd inicjalizacji biometrii:", error);
      Alert.alert(
        "Błąd biometrii",
        "Wystąpił problem z danymi biometrycznymi. Użyj standardowego logowania.",
        [{ text: "OK", onPress: () => authStateHook.handleLogout() }]
      );
    }
  };

  const handleNavigationStateChange = async (navState: any) => {
    if (!authStateHook.isLoggingIn) {
      authStateHook.setCanGoBack(navState.canGoBack);
      authStateHook.setCanGoForward(navState.canGoForward);
      return;
    }

    if (oauth.isCallbackUrl(navState.url)) {
      const success = await oauth.handleAuthCallback(navState.url);

      if (success) {
        authStateHook.setIsLoggingIn(false);

        const credentialsForSaving =
          formCapture.getCredentialsForSaving(isBiometricLogin);

        if (credentialsForSaving) {
          await biometricAuth.promptToStoreCredentials(credentialsForSaving);
        }

        setTimeout(() => {
          const redirectScript = createRedirectScript(
            "https://front.sandbox-infakt.pl"
          );
          webViewRef.current?.injectJavaScript(redirectScript);
        }, 500);
      }

      return;
    }

    authStateHook.setCanGoBack(navState.canGoBack);
    authStateHook.setCanGoForward(navState.canGoForward);
  };

  const handleGoBack = () => {
    if (authStateHook.isLoggingIn) {
      authStateHook.handleCancelLogin();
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
    const script = createImageCaptureScript(imageUri);
    webViewRef.current?.injectJavaScript(script);
  };

  const handleLogout = async () => {
    try {
      const clearScript = authStateHook.clearWebViewData();
      webViewRef.current?.injectJavaScript(clearScript);

      setTimeout(() => {
        authStateHook.handleLogout();

        const redirectScript = createRedirectScript(
          "https://front.sandbox-infakt.pl"
        );
        webViewRef.current?.injectJavaScript(redirectScript);
      }, 1000);
    } catch (error) {
      console.error("🔓 [Dashboard] Clear WebView error:", error);
      authStateHook.handleLogout();
    }
  };

  const webViewUrl =
    authStateHook.isLoggingIn && oauth.authUrl
      ? oauth.authUrl
      : "https://front.sandbox-infakt.pl";

  return (
    <SafeAreaView style={styles.container}>
      {!authStateHook.isLoggingIn && authState.isAuthenticated && (
        <NavigationBar
          canGoBack={authStateHook.canGoBack}
          canGoForward={authStateHook.canGoForward}
          onGoBack={handleGoBack}
          onGoForward={handleGoForward}
          onRefresh={handleRefresh}
          onLogout={handleLogout}
        />
      )}

      {authStateHook.isLoggingIn && (
        <LoginBar
          isBiometricLogin={isBiometricLogin}
          onBackPress={() => authStateHook.handleCancelLogin()}
        />
      )}

      {/* WebView */}
      <AuthWebView
        ref={webViewRef}
        webViewUrl={webViewUrl}
        isLoggingIn={authStateHook.isLoggingIn}
        isAuthenticated={authState.isAuthenticated}
        accessToken={authState.accessToken || undefined}
        isBiometricLogin={isBiometricLogin}
        biometricCredentials={formCapture.biometricCredentials}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={webViewMessages.handleMessage}
        onImageCaptured={handleImageCaptured}
        onShouldStartLoadWithRequest={() => true}
      />

      {/* Floating Action Button - only when logged in */}
      {!authStateHook.isLoggingIn && authState.isAuthenticated && (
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
});
