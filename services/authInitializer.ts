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

  /**
   * Inicjalizuje wszystkie usługi i zwraca konfigurację
   */
  static async initialize(): Promise<InitializationResult> {
    // Jeśli już trwa inicjalizacja, zwróć to samo promise
    if (this.initializationPromise) {
      console.log(
        "🔧 [AuthInitializer] Inicjalizacja już trwa - oczekiwanie..."
      );
      return this.initializationPromise;
    }

    // Jeśli już zainicjalizowane, pobierz tylko tokeny
    if (this.isInitialized) {
      console.log(
        "🔧 [AuthInitializer] Usługi już zainicjalizowane - pobieranie tokenów..."
      );
      try {
        const authState = await AuthService.loadTokens();

        // Sprawdź czy wymagana jest autoryzacja biometryczna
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
            camera: { enabled: true }, // Assume camera is available
          },
          authState,
          biometricAuthRequired,
        };
      } catch (error) {
        console.error("🔧 [AuthInitializer] Błąd pobierania tokenów:", error);
        throw error;
      }
    }

    console.log("🔧 [AuthInitializer] Rozpoczynanie inicjalizacji usług...");

    // Rozpocznij inicjalizację
    this.initializationPromise = this.performInitialization();

    try {
      const result = await this.initializationPromise;
      this.isInitialized = true;
      return result;
    } catch (error) {
      // Reset promise w przypadku błędu
      this.initializationPromise = null;
      throw error;
    }
  }

  private static async performInitialization(): Promise<InitializationResult> {
    try {
      // Inicjalizacja usług równolegle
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

      // Kamera nie zwraca config, więc inicjalizujemy osobno
      let cameraConfig = { enabled: false };
      try {
        await CameraService.initialize();
        cameraConfig = { enabled: true };
      } catch (error) {
        console.error("🔧 [AuthInitializer] Błąd inicjalizacji kamery:", error);
      }

      console.log("🔧 [AuthInitializer] Usługi zainicjalizowane:", {
        biometric: biometricConfig.enabled,
        notification: notificationConfig.enabled,
        camera: cameraConfig.enabled,
      });

      // Załaduj tokeny
      const authState = await AuthService.loadTokens();

      // Sprawdź czy wymagana jest autoryzacja biometryczna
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

      console.log("🔧 [AuthInitializer] Inicjalizacja zakończona pomyślnie");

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

  /**
   * Resetuje stan inicjalizacji (używane przy restartcie aplikacji)
   */
  static reset(): void {
    console.log("🔧 [AuthInitializer] Resetowanie stanu inicjalizacji...");
    this.isInitialized = false;
    this.initializationPromise = null;
  }

  /**
   * Sprawdza czy inicjalizacja już się odbyła
   */
  static isServiceInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Wykonuje autoryzację biometryczną przy starcie aplikacji
   */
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

  /**
   * Czyści dane autoryzacji w przypadku niepowodzenia biometrii
   */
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
