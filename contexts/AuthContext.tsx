import React, { createContext, useContext, useEffect, useState } from "react";
import AuthService, { AuthState } from "../services/authService";
import BiometricService from "../services/biometricService";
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

  const handleLoginSuccess = (tokenResponse: any) => {
    setAuthState({
      accessToken: tokenResponse.access_token,
      refreshToken: tokenResponse.refresh_token || null,
      idToken: null, // inFakt nie używa ID tokens
      isAuthenticated: true,
    });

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

  const value: AuthContextType = {
    authState,
    login,
    handleLoginSuccess,
    logout,
    isLoading,
    biometricAvailable,
    enableBiometric,
    disableBiometric,
    isBiometricEnabled,
    requireBiometricAuth,
    clearWebViewData,
    notificationAvailable,
    sendTestNotification,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
