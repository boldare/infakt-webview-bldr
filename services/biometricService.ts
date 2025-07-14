import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { Alert } from "react-native";

export interface BiometricConfig {
  enabled: boolean;
  supportedType: LocalAuthentication.AuthenticationType[];
}

export interface StoredCredentials {
  username: string;
  password: string;
}

class BiometricService {
  private isAvailable = false;
  private supportedTypes: LocalAuthentication.AuthenticationType[] = [];

  async initialize(): Promise<BiometricConfig> {
    try {
      console.log(
        "🚀 [BiometricService] Inicjalizacja serwisu biometrycznego..."
      );

      // Check if biometric hardware is available
      const isHardwareAvailable = await LocalAuthentication.hasHardwareAsync();
      console.log(
        "🚀 [BiometricService] Sprzęt biometryczny dostępny:",
        isHardwareAvailable
      );

      if (!isHardwareAvailable) {
        console.log("🚀 [BiometricService] ❌ Sprzęt biometryczny niedostępny");
        return { enabled: false, supportedType: [] };
      }

      // Check if biometric records are enrolled
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      console.log(
        "🚀 [BiometricService] Dane biometryczne zarejestrowane:",
        isEnrolled
      );

      if (!isEnrolled) {
        console.log(
          "🚀 [BiometricService] ❌ Brak zarejestrowanych danych biometrycznych"
        );
        return { enabled: false, supportedType: [] };
      }

      // Get supported authentication types
      const supportedTypes =
        await LocalAuthentication.supportedAuthenticationTypesAsync();

      console.log(
        "🚀 [BiometricService] Obsługiwane typy uwierzytelniania:",
        supportedTypes
      );

      this.isAvailable = true;
      this.supportedTypes = supportedTypes;

      console.log(
        "🚀 [BiometricService] ✅ Uwierzytelnianie biometryczne dostępne"
      );
      return { enabled: true, supportedType: supportedTypes };
    } catch (error) {
      console.error("🚀 [BiometricService] ❌ Błąd inicjalizacji:", error);
      return { enabled: false, supportedType: [] };
    }
  }

  async enableBiometricAuth(): Promise<boolean> {
    try {
      if (!this.isAvailable) {
        Alert.alert(
          "Biometria niedostępna",
          "Twoje urządzenie nie obsługuje biometrii lub nie masz skonfigurowanych odcisków palców/Face ID.",
          [{ text: "OK" }]
        );
        return false;
      }

      // Test authentication
      const result = await this.authenticateAsync(
        "Potwierdź tożsamość, aby włączyć biometrię"
      );

      if (result.success) {
        await SecureStore.setItemAsync("biometric_enabled", "true");
        return true;
      }

      return false;
    } catch (error) {
      console.error("Error enabling biometric auth:", error);
      return false;
    }
  }

  async disableBiometricAuth(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync("biometric_enabled");
      // Also clear stored credentials when disabling biometric auth
      await this.clearStoredCredentials();
    } catch (error) {
      console.error("Error disabling biometric auth:", error);
    }
  }

  async isBiometricEnabled(): Promise<boolean> {
    try {
      const enabled = await SecureStore.getItemAsync("biometric_enabled");
      return enabled === "true";
    } catch (error) {
      console.error("Error checking biometric status:", error);
      return false;
    }
  }

  async authenticateAsync(
    promptMessage: string = "Potwierdź tożsamość"
  ): Promise<LocalAuthentication.LocalAuthenticationResult> {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        fallbackLabel: "Użyj kodu PIN",
        disableDeviceFallback: false,
        cancelLabel: "Anuluj",
      });

      return result;
    } catch (error) {
      console.error("Biometric authentication error:", error);
      return { success: false, error: "authentication_failed" };
    }
  }

  async requireBiometricOnAppStart(): Promise<boolean> {
    try {
      const isEnabled = await this.isBiometricEnabled();

      if (!isEnabled || !this.isAvailable) {
        return true; // Allow access if biometric is not enabled or available
      }

      const result = await this.authenticateAsync(
        "Potwierdź tożsamość, aby uruchomić aplikację"
      );

      if (result.success) {
        return true;
      }

      // If authentication failed, show alert and return false
      Alert.alert(
        "Autoryzacja nieudana",
        "Nie udało się potwierdzić tożsamości. Spróbuj ponownie.",
        [{ text: "OK" }]
      );

      return false;
    } catch (error) {
      console.error("Error requiring biometric on app start:", error);
      return true; // Allow access on error
    }
  }

  // New methods for storing/retrieving login credentials
  async storeCredentialsWithBiometric(
    credentials: StoredCredentials
  ): Promise<boolean> {
    try {
      console.log(
        "💾 [BiometricService] Rozpoczynanie zapisywania danych logowania..."
      );

      if (!this.isAvailable) {
        console.log(
          "💾 [BiometricService] ❌ Biometria niedostępna, nie można zapisać danych"
        );
        return false;
      }

      console.log("💾 [BiometricService] Szczegóły danych do zapisania:", {
        hasUsername: !!credentials.username,
        hasPassword: !!credentials.password,
        usernameLength: credentials.username?.length || 0,
      });

      console.log(
        "💾 [BiometricService] Rozpoczynanie uwierzytelniania biometrycznego..."
      );

      // First authenticate to store credentials
      const authResult = await this.authenticateAsync(
        "Potwierdź tożsamość, aby zapisać dane logowania"
      );

      console.log(
        "💾 [BiometricService] Wynik uwierzytelniania:",
        authResult.success ? "✅ Sukces" : "❌ Niepowodzenie"
      );

      if (!authResult.success) {
        console.log("💾 [BiometricService] ❌ Uwierzytelnianie nieudane");
        return false;
      }

      console.log("💾 [BiometricService] Serializacja danych logowania...");

      // Store credentials in secure store
      const credentialsData = JSON.stringify(credentials);

      console.log("💾 [BiometricService] Zapisywanie danych do SecureStore...");

      await SecureStore.setItemAsync("biometric_credentials", credentialsData);

      console.log(
        "💾 [BiometricService] Ustawianie flagi has_biometric_credentials..."
      );

      // Mark that we have stored credentials
      await SecureStore.setItemAsync("has_biometric_credentials", "true");

      console.log(
        "💾 [BiometricService] ✅ Dane logowania zapisane pomyślnie z ochroną biometryczną"
      );
      return true;
    } catch (error) {
      console.error(
        "💾 [BiometricService] ❌ Błąd podczas zapisywania danych:",
        error
      );

      if (error instanceof Error) {
        console.error("💾 [BiometricService] Szczegóły błędu:", {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
      }

      return false;
    }
  }

  async getStoredCredentialsWithBiometric(): Promise<StoredCredentials | null> {
    try {
      console.log(
        "🔑 [BiometricService] Sprawdzanie czy są zapisane dane logowania..."
      );

      const hasCredentials = await SecureStore.getItemAsync(
        "has_biometric_credentials"
      );
      console.log(
        "🔑 [BiometricService] Flaga has_biometric_credentials:",
        hasCredentials
      );

      if (hasCredentials !== "true") {
        console.log(
          "🔑 [BiometricService] Brak zapisanych danych (flaga != 'true')"
        );
        return null;
      }

      console.log(
        "🔑 [BiometricService] Rozpoczynanie uwierzytelniania biometrycznego..."
      );

      // Authenticate to retrieve credentials
      const authResult = await this.authenticateAsync(
        "Potwierdź tożsamość, aby pobrać dane logowania"
      );

      console.log(
        "🔑 [BiometricService] Wynik uwierzytelniania biometrycznego:",
        {
          success: authResult.success,
          error: authResult.success ? null : "Authentication failed",
        }
      );

      if (!authResult.success) {
        console.log(
          "🔑 [BiometricService] Uwierzytelnianie biometryczne nieudane"
        );
        return null;
      }

      console.log("🔑 [BiometricService] Pobieranie danych z SecureStore...");

      const credentialsData = await SecureStore.getItemAsync(
        "biometric_credentials"
      );
      console.log(
        "🔑 [BiometricService] Surowe dane logowania:",
        credentialsData ? "✅ Znalezione" : "❌ Brak"
      );

      if (!credentialsData) {
        console.log(
          "🔑 [BiometricService] Brak danych logowania w SecureStore"
        );
        return null;
      }

      console.log("🔑 [BiometricService] Parsowanie danych logowania...");

      const credentials = JSON.parse(credentialsData) as StoredCredentials;

      console.log("🔑 [BiometricService] Sparsowane dane:", {
        hasUsername: !!credentials.username,
        hasPassword: !!credentials.password,
        usernameLength: credentials.username?.length || 0,
        passwordLength: credentials.password?.length || 0,
      });

      console.log("🔑 [BiometricService] ✅ Dane logowania pobrane pomyślnie");
      return credentials;
    } catch (error) {
      console.error(
        "🔑 [BiometricService] ❌ Błąd podczas pobierania danych:",
        error
      );

      if (error instanceof Error) {
        console.error("🔑 [BiometricService] Szczegóły błędu:", {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
      }

      return null;
    }
  }

  async hasStoredCredentials(): Promise<boolean> {
    try {
      console.log(
        "🔍 [BiometricService] Sprawdzanie czy są zapisane dane logowania..."
      );

      const hasCredentials = await SecureStore.getItemAsync(
        "has_biometric_credentials"
      );

      console.log(
        "🔍 [BiometricService] Wartość flagi has_biometric_credentials:",
        hasCredentials
      );

      const result = hasCredentials === "true";

      console.log(
        "🔍 [BiometricService] Wynik sprawdzenia:",
        result ? "✅ Są dane" : "❌ Brak danych"
      );

      return result;
    } catch (error) {
      console.error("🔍 [BiometricService] ❌ Błąd sprawdzania danych:", error);
      return false;
    }
  }

  async clearStoredCredentials(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync("biometric_credentials");
      await SecureStore.deleteItemAsync("has_biometric_credentials");
      console.log("Stored credentials cleared");
    } catch (error) {
      console.error("Error clearing stored credentials:", error);
    }
  }

  getBiometricTypeLabel(): string {
    if (!this.isAvailable) return "Niedostępne";

    if (
      this.supportedTypes.includes(
        LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
      )
    ) {
      return "Face ID";
    } else if (
      this.supportedTypes.includes(
        LocalAuthentication.AuthenticationType.FINGERPRINT
      )
    ) {
      return "Touch ID";
    } else if (
      this.supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)
    ) {
      return "Iris";
    }

    return "Biometria";
  }

  isAvailableForUse(): boolean {
    return this.isAvailable;
  }
}

export default new BiometricService();
