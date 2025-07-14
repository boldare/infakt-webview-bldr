import React, { createContext, useContext, useEffect, useState } from "react";
import { Alert } from "react-native";
import AuthService, { AuthState } from "../services/authService";
import BiometricService, {
  StoredCredentials,
} from "../services/biometricService";
import CameraService from "../services/cameraService";
import NotificationService from "../services/notificationService";

interface AuthContextType {
  authState: AuthState;
  login: () => Promise<void>;
  handleLoginSuccess: (tokenResponse: any) => void;
  logout: () => Promise<void>;
  clearWebViewData: () => string; // Zwraca skrypt do czyszczenia WebView
  isLoading: boolean;
  biometricAvailable: boolean;
  enableBiometric: () => Promise<boolean>;
  disableBiometric: () => Promise<void>;
  isBiometricEnabled: () => Promise<boolean>;
  requireBiometricAuth: () => Promise<boolean>;
  notificationAvailable: boolean;
  sendTestNotification: () => Promise<void>;
  // Nowe funkcje dla logowania przez biometrię
  hasStoredBiometricCredentials: () => Promise<boolean>;
  getStoredCredentials: () => Promise<StoredCredentials | null>;
  getBiometricTypeLabel: () => string;
  askToStoreCredentials: (credentials: StoredCredentials) => Promise<void>;
  clearStoredBiometricCredentials: () => Promise<void>;
  storeBiometricCredentials: (
    credentials: StoredCredentials
  ) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [authState, setAuthState] = useState<AuthState>({
    accessToken: null,
    refreshToken: null,
    idToken: null,
    isAuthenticated: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [notificationAvailable, setNotificationAvailable] = useState(false);

  useEffect(() => {
    // Initialize services and load tokens on app start
    const initializeServices = async () => {
      try {
        // Initialize biometric service
        const biometricConfig = await BiometricService.initialize();
        setBiometricAvailable(biometricConfig.enabled);

        // Initialize camera service
        await CameraService.initialize();

        // Initialize notification service
        const notificationConfig = await NotificationService.initialize();
        setNotificationAvailable(notificationConfig.enabled);

        // Load tokens
        const tokens = await AuthService.loadTokens();
        setAuthState(tokens);

        // If user is authenticated and biometric is enabled, require biometric auth
        if (tokens.isAuthenticated) {
          const biometricEnabled = await BiometricService.isBiometricEnabled();
          if (biometricEnabled && biometricConfig.enabled) {
            const biometricResult =
              await BiometricService.requireBiometricOnAppStart();
            if (!biometricResult) {
              // If biometric auth fails, logout the user
              await AuthService.logout();
              setAuthState({
                accessToken: null,
                refreshToken: null,
                idToken: null,
                isAuthenticated: false,
              });
            }
          }
        }
      } catch (error) {
        console.error("Failed to initialize services:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeServices();
  }, []);

  const login = async () => {
    throw new Error(
      "Use AuthWebView component for login instead of calling login() directly."
    );
  };

  const handleLoginSuccess = async (tokenResponse: any) => {
    console.log("🔑 [AuthContext] handleLoginSuccess wywoływane z tokenami:", {
      hasAccessToken: !!tokenResponse.access_token,
      hasRefreshToken: !!tokenResponse.refresh_token,
    });

    const newAuthState = {
      accessToken: tokenResponse.access_token,
      refreshToken: tokenResponse.refresh_token || null,
      idToken: null, // inFakt nie używa ID tokens
      isAuthenticated: true,
    };

    console.log("🔑 [AuthContext] Ustawianie nowego stanu autoryzacji:", {
      isAuthenticated: newAuthState.isAuthenticated,
      hasAccessToken: !!newAuthState.accessToken,
    });

    setAuthState(newAuthState);

    console.log("🔑 [AuthContext] Stan autoryzacji ustawiony pomyślnie");

    // Wyślij powiadomienie powitalne po udanym logowaniu
    if (notificationAvailable) {
      NotificationService.sendWelcomeNotification().catch((error) => {
        console.error("Failed to send welcome notification:", error);
      });
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);
      await AuthService.logout();
      setAuthState({
        accessToken: null,
        refreshToken: null,
        idToken: null,
        isAuthenticated: false,
      });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const enableBiometric = async (): Promise<boolean> => {
    return await BiometricService.enableBiometricAuth();
  };

  const disableBiometric = async (): Promise<void> => {
    await BiometricService.disableBiometricAuth();
  };

  const isBiometricEnabled = async (): Promise<boolean> => {
    return await BiometricService.isBiometricEnabled();
  };

  const requireBiometricAuth = async (): Promise<boolean> => {
    return await BiometricService.requireBiometricOnAppStart();
  };

  const clearWebViewData = () => {
    return AuthService.getWebViewClearScript();
  };

  const sendTestNotification = async (): Promise<void> => {
    if (!notificationAvailable) {
      throw new Error("Notifications not available");
    }
    await NotificationService.sendTestNotification();
  };

  const askToStoreCredentials = async (
    credentials: StoredCredentials
  ): Promise<void> => {
    try {
      console.log("🔑 [AuthContext] ⭐ askToStoreCredentials WYWOŁANE! ⭐");
      console.log("🔑 [AuthContext] Otrzymane dane do zapisania:", {
        hasUsername: !!credentials.username,
        hasPassword: !!credentials.password,
        usernameLength: credentials.username?.length || 0,
        passwordLength: credentials.password?.length || 0,
        username: credentials.username
          ? credentials.username.substring(0, 3) + "***"
          : "brak",
      });

      console.log("🔑 [AuthContext] Sprawdzanie czy są już zapisane dane...");
      const hasStoredCredentials =
        await BiometricService.hasStoredCredentials();

      console.log("🔑 [AuthContext] Wynik sprawdzenia zapisanych danych:", {
        hasStoredCredentials,
        shouldShowDialog: !hasStoredCredentials,
      });

      if (!hasStoredCredentials) {
        console.log(
          "🔑 [AuthContext] 📋 WYŚWIETLANIE DIALOGU ZAPISU DANYCH..."
        );

        Alert.alert(
          "Zapisać dane logowania?",
          `Czy chcesz zapisać dane logowania, aby móc używać ${BiometricService.getBiometricTypeLabel()} do szybkiego uzupełniania formularza w przyszłości?`,
          [
            {
              text: "Nie",
              style: "cancel",
              onPress: () => {
                console.log(
                  "🔑 [AuthContext] ❌ Użytkownik wybrał 'Nie' - nie zapisujemy danych"
                );
              },
            },
            {
              text: "Tak",
              onPress: async () => {
                console.log(
                  "🔑 [AuthContext] ✅ Użytkownik wybrał 'Tak' - rozpoczynamy zapisywanie..."
                );

                try {
                  console.log(
                    "🔑 [AuthContext] 💾 Wywołanie BiometricService.storeCredentialsWithBiometric..."
                  );

                  const success =
                    await BiometricService.storeCredentialsWithBiometric(
                      credentials
                    );

                  console.log("🔑 [AuthContext] Wynik zapisywania:", {
                    success,
                    message: success ? "✅ Sukces" : "❌ Niepowodzenie",
                  });

                  if (success) {
                    console.log("🔑 [AuthContext] 🎉 DANE ZAPISANE POMYŚLNIE!");
                    Alert.alert(
                      "Sukces",
                      "Dane logowania zostały bezpiecznie zapisane.",
                      [
                        {
                          text: "OK",
                          onPress: () =>
                            console.log(
                              "🔑 [AuthContext] Dialog sukcesu zamknięty"
                            ),
                        },
                      ]
                    );
                  } else {
                    console.log("🔑 [AuthContext] ❌ BŁĄD ZAPISYWANIA DANYCH!");
                    Alert.alert(
                      "Błąd",
                      "Nie udało się zapisać danych logowania.",
                      [
                        {
                          text: "OK",
                          onPress: () =>
                            console.log(
                              "🔑 [AuthContext] Dialog błędu zamknięty"
                            ),
                        },
                      ]
                    );
                  }
                } catch (saveError) {
                  console.error(
                    "🔑 [AuthContext] ❌ Wyjątek podczas zapisywania:",
                    saveError
                  );
                  Alert.alert(
                    "Błąd",
                    "Wystąpił błąd podczas zapisywania danych logowania.",
                    [
                      {
                        text: "OK",
                        onPress: () =>
                          console.log(
                            "🔑 [AuthContext] Dialog wyjątku zamknięty"
                          ),
                      },
                    ]
                  );
                }
              },
            },
          ]
        );
      } else {
        console.log(
          "🔑 [AuthContext] ℹ️ Dane już są zapisane - pomijanie dialogu"
        );
      }
    } catch (error) {
      console.error("🔑 [AuthContext] ❌ Błąd w askToStoreCredentials:", error);

      if (error instanceof Error) {
        console.error("🔑 [AuthContext] Szczegóły błędu:", {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
      }
    }
  };

  const hasStoredBiometricCredentials = async (): Promise<boolean> => {
    return await BiometricService.hasStoredCredentials();
  };

  const getStoredCredentials = async (): Promise<StoredCredentials | null> => {
    try {
      console.log("🔐 [AuthContext] ⭐ getStoredCredentials WYWOŁANE! ⭐");
      console.log(
        "🔐 [AuthContext] Rozpoczynanie pobierania zapisanych danych logowania..."
      );

      console.log(
        "🔐 [AuthContext] 🔍 Wywołanie BiometricService.getStoredCredentialsWithBiometric..."
      );
      const storedCredentials =
        await BiometricService.getStoredCredentialsWithBiometric();

      console.log("🔐 [AuthContext] Wynik pobierania z BiometricService:", {
        success: !!storedCredentials,
        message: storedCredentials ? "✅ Znalezione" : "❌ Brak",
      });

      if (!storedCredentials) {
        console.log("🔐 [AuthContext] ❌ Brak zapisanych danych logowania");
        return null;
      }

      console.log("🔐 [AuthContext] 📊 Szczegóły pobranych danych:", {
        hasUsername: !!storedCredentials.username,
        hasPassword: !!storedCredentials.password,
        usernameLength: storedCredentials.username?.length || 0,
        passwordLength: storedCredentials.password?.length || 0,
        username: storedCredentials.username
          ? storedCredentials.username.substring(0, 3) + "***"
          : "brak",
      });

      console.log("🔐 [AuthContext] ✅ Dane logowania pobrane pomyślnie!");
      return storedCredentials;
    } catch (error) {
      console.error(
        "🔐 [AuthContext] ❌ Błąd podczas pobierania danych:",
        error
      );

      if (error instanceof Error) {
        console.error(
          "🔐 [AuthContext] Szczegóły błędu getStoredCredentials:",
          {
            name: error.name,
            message: error.message,
            stack: error.stack,
          }
        );
      }

      return null;
    }
  };

  const getBiometricTypeLabel = (): string => {
    return BiometricService.getBiometricTypeLabel();
  };

  const clearStoredBiometricCredentials = async (): Promise<void> => {
    await BiometricService.clearStoredCredentials();
  };

  const storeBiometricCredentials = async (
    credentials: StoredCredentials
  ): Promise<boolean> => {
    return await BiometricService.storeCredentialsWithBiometric(credentials);
  };

  const value: AuthContextType = {
    authState,
    login,
    handleLoginSuccess,
    logout,
    clearWebViewData,
    isLoading,
    biometricAvailable,
    enableBiometric,
    disableBiometric,
    isBiometricEnabled,
    requireBiometricAuth,
    notificationAvailable,
    sendTestNotification,
    hasStoredBiometricCredentials,
    getStoredCredentials,
    getBiometricTypeLabel,
    askToStoreCredentials,
    clearStoredBiometricCredentials,
    storeBiometricCredentials,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
