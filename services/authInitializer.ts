import AuthService from "./authService";
import BiometricService from "./biometricService";
import CameraService from "./cameraService";
import NotificationService from "./notificationService";

export interface ServicesConfig {
  biometric: {
    enabled: boolean;
  };
  notification: {
    enabled: boolean;
  };
  camera: {
    enabled: boolean;
  };
}

export interface InitializationResult {
  servicesConfig: ServicesConfig;
  authState: {
    accessToken: string | null;
    refreshToken: string | null;
    idToken: string | null;
    isAuthenticated: boolean;
  };
  biometricAuthRequired: boolean;
}

export class AuthInitializer {
  private static isInitialized = false;
  private static initializationPromise: Promise<InitializationResult> | null =
    null;

  static async initialize(): Promise<InitializationResult> {
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    if (this.isInitialized) {
      try {
        const authState = await AuthService.loadTokens();

        let biometricAuthRequired = false;
        if (authState.isAuthenticated) {
          try {
            const biometricEnabled =
              await BiometricService.isBiometricEnabled();
            biometricAuthRequired = biometricEnabled;
          } catch (error) {
            // Ignore biometric check errors
          }
        }

        return {
          servicesConfig: {
            biometric: { enabled: BiometricService.isAvailableForUse() },
            notification: {
              enabled: NotificationService.isServiceInitialized(),
            },
            camera: { enabled: true },
          },
          authState,
          biometricAuthRequired,
        };
      } catch (error) {
        console.error("🔧 [AuthInitializer] Błąd pobierania tokenów:", error);
        throw error;
      }
    }

    this.initializationPromise = this.performInitialization();

    try {
      const result = await this.initializationPromise;
      this.isInitialized = true;
      return result;
    } catch (error) {
      this.initializationPromise = null;
      throw error;
    }
  }

  private static async performInitialization(): Promise<InitializationResult> {
    try {
      const [biometricConfig, notificationConfig] = await Promise.all([
        BiometricService.initialize().catch((error) => {
          console.error(
            "🔧 [AuthInitializer] Błąd inicjalizacji biometrii:",
            error
          );
          return { enabled: false, supportedType: [] };
        }),
        NotificationService.initialize().catch((error) => {
          console.error(
            "🔧 [AuthInitializer] Błąd inicjalizacji powiadomień:",
            error
          );
          return { enabled: false };
        }),
      ]);

      let cameraConfig = { enabled: false };
      try {
        await CameraService.initialize();
        cameraConfig = { enabled: true };
      } catch (error) {
        console.error("🔧 [AuthInitializer] Błąd inicjalizacji kamery:", error);
      }

      const authState = await AuthService.loadTokens();

      let biometricAuthRequired = false;
      if (authState.isAuthenticated && biometricConfig.enabled) {
        try {
          const biometricEnabled = await BiometricService.isBiometricEnabled();
          biometricAuthRequired = biometricEnabled;
        } catch (error) {
          console.error(
            "🔧 [AuthInitializer] Błąd sprawdzania biometrii:",
            error
          );
        }
      }

      const servicesConfig: ServicesConfig = {
        biometric: biometricConfig,
        notification: notificationConfig,
        camera: cameraConfig,
      };

      return {
        servicesConfig,
        authState,
        biometricAuthRequired,
      };
    } catch (error) {
      console.error("🔧 [AuthInitializer] Błąd inicjalizacji:", error);
      throw error;
    }
  }

  static reset(): void {
    this.isInitialized = false;
    this.initializationPromise = null;
  }

  static isServiceInitialized(): boolean {
    return this.isInitialized;
  }

  static async performBiometricAuth(): Promise<boolean> {
    try {
      const biometricResult =
        await BiometricService.requireBiometricOnAppStart();
      return biometricResult;
    } catch (error) {
      console.error(
        "🔧 [AuthInitializer] Błąd autoryzacji biometrycznej:",
        error
      );
      return false;
    }
  }

  static async clearAuthOnBiometricFailure(): Promise<void> {
    try {
      await AuthService.logout();
    } catch (error) {
      console.error(
        "🔧 [AuthInitializer] Błąd czyszczenia danych autoryzacji:",
        error
      );
    }
  }
}
