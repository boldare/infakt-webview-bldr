import { router } from "expo-router";
import { useState } from "react";
import { Alert } from "react-native";
import AuthService from "../services/authService";

export interface OAuthState {
  authUrl: string;
  codeVerifier: string;
  isInitialized: boolean;
  error: string | null;
}

export interface UseOAuthOptions {
  onSuccess?: (tokens: any) => void;
  onError?: (error: string) => void;
  enabled?: boolean;
}

export const useOAuth = (options: UseOAuthOptions = {}) => {
  const { onSuccess, onError, enabled = true } = options;

  const [state, setState] = useState<OAuthState>({
    authUrl: "",
    codeVerifier: "",
    isInitialized: false,
    error: null,
  });

  const initializeAuth = async () => {
    if (!enabled) return;

    try {
      console.log("🔐 [useOAuth] Initializing OAuth...");

      setState((prev) => ({ ...prev, error: null }));

      const authData = await AuthService.getAuthorizationUrl();

      setState((prev) => ({
        ...prev,
        authUrl: authData.url,
        codeVerifier: authData.codeVerifier,
        isInitialized: true,
      }));

      console.log("🔐 [useOAuth] OAuth initialized successfully");
    } catch (error) {
      console.error("🔐 [useOAuth] OAuth initialization error:", error);

      const errorMessage =
        "Nie udało się przygotować logowania. Spróbuj ponownie.";

      setState((prev) => ({
        ...prev,
        error: errorMessage,
        isInitialized: false,
      }));

      if (onError) {
        onError(errorMessage);
      } else {
        Alert.alert("Błąd inicjalizacji", errorMessage, [
          { text: "OK", onPress: () => router.replace("/login" as any) },
        ]);
      }
    }
  };

  const handleAuthCallback = async (url: string): Promise<boolean> => {
    if (!state.codeVerifier) {
      console.error("🔐 [useOAuth] Missing code verifier");
      return false;
    }

    try {
      console.log("🔐 [useOAuth] Processing OAuth callback...");

      const tokens = await AuthService.handleAuthCallback(
        url,
        state.codeVerifier
      );

      console.log("🔐 [useOAuth] OAuth login successful!");

      if (onSuccess) {
        onSuccess(tokens);
      }

      return true;
    } catch (error) {
      console.error("🔐 [useOAuth] OAuth callback error:", error);

      const errorMessage = "Nie udało się zalogować. Spróbuj ponownie.";

      setState((prev) => ({ ...prev, error: errorMessage }));

      if (onError) {
        onError(errorMessage);
      } else {
        Alert.alert("Błąd logowania", errorMessage, [
          { text: "OK", onPress: () => router.replace("/login" as any) },
        ]);
      }

      return false;
    }
  };

  const resetAuth = () => {
    setState({
      authUrl: "",
      codeVerifier: "",
      isInitialized: false,
      error: null,
    });
  };

  const isCallbackUrl = (url: string): boolean => {
    return url.startsWith("infakt://auth/callback");
  };

  return {
    ...state,
    initializeAuth,
    handleAuthCallback,
    resetAuth,
    isCallbackUrl,
  };
};
