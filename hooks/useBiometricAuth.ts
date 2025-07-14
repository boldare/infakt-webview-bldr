import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { StoredCredentials } from "../services/biometricService";
import { BiometricCredentials } from "../utils/webViewScripts";

export interface BiometricAuthState {
  isLoading: boolean;
  error: string | null;
}

export interface UseBiometricAuthOptions {
  onSuccess?: (credentials: BiometricCredentials) => void;
  onError?: (error: string) => void;
  onStorageSuccess?: () => void;
}

export const useBiometricAuth = (options: UseBiometricAuthOptions = {}) => {
  const { onSuccess, onError, onStorageSuccess } = options;

  const {
    biometricAvailable,
    getStoredCredentials,
    askToStoreCredentials,
    clearStoredBiometricCredentials,
    storeBiometricCredentials,
    getBiometricTypeLabel,
    hasStoredBiometricCredentials,
  } = useAuth();

  const [state, setState] = useState<BiometricAuthState>({
    isLoading: false,
    error: null,
  });

  const loadStoredCredentials =
    useCallback(async (): Promise<BiometricCredentials | null> => {
      if (!biometricAvailable) {
        const errorMessage = "Biometria nie jest dostępna na tym urządzeniu";
        setState((prev) => ({ ...prev, error: errorMessage }));
        if (onError) onError(errorMessage);
        return null;
      }

      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));

        console.log(
          "🔐 [useBiometricAuth] Loading stored biometric credentials..."
        );

        const credentials = await getStoredCredentials();

        if (credentials) {
          console.log(
            "🔐 [useBiometricAuth] Biometric credentials loaded successfully:",
            {
              hasUsername: !!credentials.username,
              hasPassword: !!credentials.password,
              usernameLength: credentials.username?.length || 0,
              passwordLength: credentials.password?.length || 0,
            }
          );

          if (onSuccess) {
            onSuccess(credentials);
          }

          return credentials;
        } else {
          console.log(
            "🔐 [useBiometricAuth] No stored biometric credentials found"
          );
          return null;
        }
      } catch (error) {
        const errorMessage = "Nie udało się pobrać danych biometrycznych";
        console.error(
          "🔐 [useBiometricAuth] Error loading credentials:",
          error
        );

        setState((prev) => ({ ...prev, error: errorMessage }));

        if (onError) {
          onError(errorMessage);
        } else {
          Alert.alert(
            "Błąd biometrii",
            "Wystąpił problem z danymi biometrycznymi. Użyj standardowego logowania.",
            [{ text: "OK", onPress: () => router.replace("/login") }]
          );
        }

        return null;
      } finally {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    }, [biometricAvailable, getStoredCredentials, onSuccess, onError]);

  const storeCredentials = useCallback(
    async (credentials: BiometricCredentials): Promise<boolean> => {
      if (!biometricAvailable) {
        const errorMessage = "Biometria nie jest dostępna na tym urządzeniu";
        setState((prev) => ({ ...prev, error: errorMessage }));
        if (onError) onError(errorMessage);
        return false;
      }

      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null }));

        console.log("🔐 [useBiometricAuth] Storing biometric credentials...");

        const storedCredentials: StoredCredentials = {
          username: credentials.username,
          password: credentials.password,
        };

        const success = await storeBiometricCredentials(storedCredentials);

        if (success) {
          console.log(
            "🔐 [useBiometricAuth] Biometric credentials stored successfully"
          );
          if (onStorageSuccess) onStorageSuccess();
        } else {
          console.log(
            "🔐 [useBiometricAuth] Failed to store biometric credentials"
          );
        }

        return success;
      } catch (error) {
        const errorMessage = "Nie udało się zapisać danych biometrycznych";
        console.error(
          "🔐 [useBiometricAuth] Error storing credentials:",
          error
        );

        setState((prev) => ({ ...prev, error: errorMessage }));

        if (onError) {
          onError(errorMessage);
        }

        return false;
      } finally {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [biometricAvailable, storeBiometricCredentials, onError, onStorageSuccess]
  );

  const promptToStoreCredentials = useCallback(
    async (credentials: BiometricCredentials): Promise<void> => {
      if (!biometricAvailable) {
        console.log(
          "🔐 [useBiometricAuth] Biometrics unavailable - skipping credential storage"
        );
        return;
      }

      try {
        console.log(
          "🔐 [useBiometricAuth] Displaying biometric storage dialog..."
        );

        const storedCredentials: StoredCredentials = {
          username: credentials.username,
          password: credentials.password,
        };

        await askToStoreCredentials(storedCredentials);

        console.log("🔐 [useBiometricAuth] Storage dialog completed");
      } catch (error) {
        console.error(
          "🔐 [useBiometricAuth] Error displaying storage dialog:",
          error
        );

        if (onError) {
          onError("Nie udało się wyświetlić dialogu zapisu danych");
        }
      }
    },
    [biometricAvailable, askToStoreCredentials, onError]
  );

  const clearCredentials = useCallback(async (): Promise<void> => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      console.log("🔐 [useBiometricAuth] Clearing biometric credentials...");

      await clearStoredBiometricCredentials();

      console.log(
        "🔐 [useBiometricAuth] Biometric credentials cleared successfully"
      );
    } catch (error) {
      const errorMessage = "Nie udało się wyczyścić danych biometrycznych";
      console.error("🔐 [useBiometricAuth] Error clearing credentials:", error);

      setState((prev) => ({ ...prev, error: errorMessage }));

      if (onError) {
        onError(errorMessage);
      }
    } finally {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [clearStoredBiometricCredentials, onError]);

  const checkStoredCredentials = useCallback(async (): Promise<boolean> => {
    try {
      return await hasStoredBiometricCredentials();
    } catch (error) {
      console.error(
        "🔐 [useBiometricAuth] Error checking biometric credentials:",
        error
      );
      return false;
    }
  }, [hasStoredBiometricCredentials]);

  return {
    ...state,
    biometricAvailable,
    getBiometricTypeLabel,
    loadStoredCredentials,
    storeCredentials,
    promptToStoreCredentials,
    clearCredentials,
    checkStoredCredentials,
  };
};
