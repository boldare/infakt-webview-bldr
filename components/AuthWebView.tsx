import React, { forwardRef, useCallback, useRef } from "react";
import { Alert, StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import {
  BiometricCredentials,
  createFormCaptureScript,
  createFormFillScript,
  createInjectedScript,
  createRedirectScript,
  createSessionExtractionScript,
} from "../utils/webViewScripts";

export interface AuthWebViewProps {
  webViewUrl: string;
  isLoggingIn: boolean;
  isAuthenticated: boolean;
  accessToken?: string;
  isBiometricLogin: boolean;
  biometricCredentials: BiometricCredentials | null;
  onNavigationStateChange: (navState: any) => void;
  onMessage: (event: any) => void;
  onImageCaptured: (imageUri: string) => void;
  onShouldStartLoadWithRequest?: (request: any) => boolean;
}

// Export methods for parent component
export interface AuthWebViewRef {
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  injectJavaScript: (script: string) => void;
  redirectTo: (url: string) => void;
}

export const AuthWebView = forwardRef<AuthWebViewRef, AuthWebViewProps>(
  (
    {
      webViewUrl,
      isLoggingIn,
      isAuthenticated,
      accessToken,
      isBiometricLogin,
      biometricCredentials,
      onNavigationStateChange,
      onMessage,
      onImageCaptured,
      onShouldStartLoadWithRequest,
    },
    ref
  ) => {
    const webViewRef = useRef<WebView>(null);

    const handleNavigationStateChange = useCallback(
      (navState: any) => {
        // Jeśli jesteśmy na stronie logowania i mamy dane biometryczne, uzupełnij formularz
        if (
          isBiometricLogin &&
          biometricCredentials &&
          (navState.url.includes("konto.sandbox-infakt.pl/zaloguj") ||
            navState.url.includes("konto.sandbox-infakt.pl/login"))
        ) {
          setTimeout(() => {
            const fillFormScript = createFormFillScript(biometricCredentials);
            webViewRef.current?.injectJavaScript(fillFormScript);
          }, 2000);
        }

        // Dla normalnego logowania - wyciągnij dane z formularza przed wysłaniem
        if (
          !isBiometricLogin &&
          (navState.url.includes("konto.sandbox-infakt.pl/zaloguj") ||
            navState.url.includes("konto.sandbox-infakt.pl/login"))
        ) {
          setTimeout(() => {
            const captureFormScript = createFormCaptureScript();
            webViewRef.current?.injectJavaScript(captureFormScript);
          }, 2000);
        }

        // Sprawdź czy użytkownik dotarł do dashboardu inFakt
        if (
          navState.url.includes("front.sandbox-infakt.pl") &&
          (navState.url.includes("/faktury") ||
            navState.url.includes("/start") ||
            navState.url === "https://front.sandbox-infakt.pl/")
        ) {
          setTimeout(() => {
            const extractScript = createSessionExtractionScript();
            webViewRef.current?.injectJavaScript(extractScript);
          }, 1000);
        }

        onNavigationStateChange(navState);
      },
      [isBiometricLogin, biometricCredentials, onNavigationStateChange]
    );

    const handleShouldStartLoadWithRequest = useCallback(
      (request: any) => {
        return onShouldStartLoadWithRequest
          ? onShouldStartLoadWithRequest(request)
          : true;
      },
      [onShouldStartLoadWithRequest]
    );

    const handleError = useCallback((syntheticEvent: any) => {
      const { nativeEvent } = syntheticEvent;
      console.error("🌐 [AuthWebView] WebView error:", nativeEvent);
      Alert.alert(
        "Błąd ładowania",
        "Nie udało się załadować strony. Sprawdź połączenie internetowe.",
        [{ text: "OK" }]
      );
    }, []);

    const handleHttpError = useCallback((syntheticEvent: any) => {
      const { nativeEvent } = syntheticEvent;
      if (nativeEvent.statusCode === 401) {
        console.error("🌐 [AuthWebView] HTTP 401 error");
        Alert.alert(
          "Błąd autoryzacji",
          "Sesja wygasła. Musisz się zalogować ponownie.",
          [{ text: "OK" }]
        );
      }
    }, []);

    const injectedJavaScript = createInjectedScript(
      isAuthenticated ? accessToken : undefined
    );

    // Publiczne metody do sterowania WebView
    const goBack = useCallback(() => {
      webViewRef.current?.goBack();
    }, []);

    const goForward = useCallback(() => {
      webViewRef.current?.goForward();
    }, []);

    const reload = useCallback(() => {
      webViewRef.current?.reload();
    }, []);

    const injectJavaScript = useCallback((script: string) => {
      webViewRef.current?.injectJavaScript(script);
    }, []);

    const redirectTo = useCallback((url: string) => {
      const redirectScript = createRedirectScript(url);
      webViewRef.current?.injectJavaScript(redirectScript);
    }, []);

    // Expose public methods through ref
    React.useImperativeHandle(
      ref,
      () => ({
        goBack,
        goForward,
        reload,
        injectJavaScript,
        redirectTo,
      }),
      [goBack, goForward, reload, injectJavaScript, redirectTo]
    );

    return (
      <WebView
        ref={webViewRef}
        source={{ uri: webViewUrl }}
        style={styles.webview}
        injectedJavaScript={injectedJavaScript}
        onNavigationStateChange={handleNavigationStateChange}
        onMessage={onMessage}
        onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
        onError={handleError}
        onHttpError={handleHttpError}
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
    );
  }
);

AuthWebView.displayName = "AuthWebView";

const styles = StyleSheet.create({
  webview: {
    flex: 1,
  },
});
