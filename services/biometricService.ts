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
      const isHardwareAvailable = await LocalAuthentication.hasHardwareAsync();

      if (!isHardwareAvailable) {
        return { enabled: false, supportedType: [] };
      }

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!isEnrolled) {
        return { enabled: false, supportedType: [] };
      }

      const supportedTypes =
        await LocalAuthentication.supportedAuthenticationTypesAsync();

      this.isAvailable = true;
      this.supportedTypes = supportedTypes;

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
        return true;
      }

      const result = await this.authenticateAsync(
        "Potwierdź tożsamość, aby uruchomić aplikację"
      );

      if (result.success) {
        return true;
      }

      Alert.alert(
        "Autoryzacja nieudana",
        "Nie udało się potwierdzić tożsamości. Spróbuj ponownie.",
        [{ text: "OK" }]
      );

      return false;
    } catch (error) {
      console.error("Error requiring biometric on app start:", error);
      return true;
    }
  }

  async storeCredentialsWithBiometric(
    credentials: StoredCredentials
  ): Promise<boolean> {
    try {
      if (!this.isAvailable) {
        return false;
      }

      const authResult = await this.authenticateAsync(
        "Potwierdź tożsamość, aby zapisać dane logowania"
      );

      if (!authResult.success) {
        return false;
      }

      const credentialsData = JSON.stringify(credentials);
      await SecureStore.setItemAsync("biometric_credentials", credentialsData);
      await SecureStore.setItemAsync("has_biometric_credentials", "true");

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
      const hasCredentials = await SecureStore.getItemAsync(
        "has_biometric_credentials"
      );

      if (hasCredentials !== "true") {
        return null;
      }

      const authResult = await this.authenticateAsync(
        "Potwierdź tożsamość, aby pobrać dane logowania"
      );

      if (!authResult.success) {
        return null;
      }

      const credentialsData = await SecureStore.getItemAsync(
        "biometric_credentials"
      );

      if (!credentialsData) {
        return null;
      }

      const credentials = JSON.parse(credentialsData) as StoredCredentials;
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
      const hasCredentials = await SecureStore.getItemAsync(
        "has_biometric_credentials"
      );

      return hasCredentials === "true";
    } catch (error) {
      console.error("🔍 [BiometricService] ❌ Błąd sprawdzania danych:", error);
      return false;
    }
  }

  async clearStoredCredentials(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync("biometric_credentials");
      await SecureStore.deleteItemAsync("has_biometric_credentials");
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
