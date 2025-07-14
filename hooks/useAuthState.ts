import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { useAuth } from "../contexts/AuthContext";

export interface AuthStateHook {
  isLoggingIn: boolean;
  webViewKey: number;
  canGoBack: boolean;
  canGoForward: boolean;
  setIsLoggingIn: (logging: boolean) => void;
  setWebViewKey: (key: number) => void;
  setCanGoBack: (canGoBack: boolean) => void;
  setCanGoForward: (canGoForward: boolean) => void;
  refreshWebView: () => void;
  handleLogout: () => void;
  handleCancelLogin: () => void;
  clearWebViewData: () => string;
}

export interface UseAuthStateOptions {
  isLoginMode?: boolean;
  isBiometricLogin?: boolean;
  onLogoutComplete?: () => void;
}

export const useAuthState = (
  options: UseAuthStateOptions = {}
): AuthStateHook => {
  const {
    isLoginMode = false,
    isBiometricLogin = false,
    onLogoutComplete,
  } = options;
  const { authState, logout, clearWebViewData } = useAuth();

  const [isLoggingIn, setIsLoggingIn] = useState(
    isLoginMode && !authState.isAuthenticated
  );
  const [webViewKey, setWebViewKey] = useState(0);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);

  // Handle biometric login - automatically switch to normal mode
  useEffect(() => {
    if (isBiometricLogin && authState.isAuthenticated) {
      setIsLoggingIn(false);
      router.replace("/dashboard");
    }
  }, [isBiometricLogin, authState.isAuthenticated]);

  // Disable login mode if user is already authenticated
  useEffect(() => {
    if (isLoginMode && !isBiometricLogin && authState.isAuthenticated) {
      setIsLoggingIn(false);
      router.replace("/dashboard");
    }
  }, [isLoginMode, isBiometricLogin, authState.isAuthenticated]);

  const refreshWebView = useCallback(() => {
    setWebViewKey((prev) => prev + 1);
  }, []);

  const handleLogout = useCallback(async () => {
    Alert.alert("Wylogowanie", "Czy na pewno chcesz się wylogować?", [
      { text: "Anuluj", style: "cancel" },
      {
        text: "Wyloguj",
        style: "destructive",
        onPress: async () => {
          try {
            console.log("🔓 [useAuthState] Starting logout process...");

            // Reset local state
            setCanGoBack(false);
            setCanGoForward(false);
            setIsLoggingIn(false);

            // Logout from context (this already handles data cleanup)
            await logout();

            if (onLogoutComplete) {
              onLogoutComplete();
            } else {
              router.replace("/login" as any);
            }

            console.log("🔓 [useAuthState] Logout completed");
          } catch (error) {
            console.error("🔓 [useAuthState] Logout error:", error);
            // Despite error, redirect to login
            router.replace("/login" as any);
          }
        },
      },
    ]);
  }, [logout, onLogoutComplete]);

  const handleCancelLogin = useCallback(() => {
    try {
      console.log("🔓 [useAuthState] Canceling login process...");

      // Reset local state
      setCanGoBack(false);
      setCanGoForward(false);
      setIsLoggingIn(false);

      // Redirect to login page without alert
      if (onLogoutComplete) {
        onLogoutComplete();
      } else {
        router.replace("/login" as any);
      }

      console.log("🔓 [useAuthState] Login cancellation completed");
    } catch (error) {
      console.error("🔓 [useAuthState] Login cancellation error:", error);
      // Despite error, redirect to login
      router.replace("/login" as any);
    }
  }, [onLogoutComplete]);

  return {
    isLoggingIn,
    webViewKey,
    canGoBack,
    canGoForward,
    setIsLoggingIn,
    setWebViewKey,
    setCanGoBack,
    setCanGoForward,
    refreshWebView,
    handleLogout,
    handleCancelLogin,
    clearWebViewData,
  };
};
