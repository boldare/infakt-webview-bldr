import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { Alert } from "react-native";

export interface BiometricConfig {
  enabled: boolean;
  supportedType: LocalAuthentication.AuthenticationType[];
}

export interface StoredTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
}

class BiometricService {
  private isAvailable = false;
  private supportedTypes: LocalAuthentication.AuthenticationType[] = [];

  async initialize(): Promise<BiometricConfig> {
    try {
      // Check if biometric hardware is available
      const isHardwareAvailable = await LocalAuthentication.hasHardwareAsync();

      if (!isHardwareAvailable) {
        console.log("Biometric hardware not available");
        return { enabled: false, supportedType: [] };
      }

      // Check if biometric records are enrolled
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!isEnrolled) {
        console.log("No biometric records enrolled");
        return { enabled: false, supportedType: [] };
      }

      // Get supported authentication types
      const supportedTypes =
        await LocalAuthentication.supportedAuthenticationTypesAsync();

      this.isAvailable = true;
      this.supportedTypes = supportedTypes;

      console.log("Biometric authentication available:", supportedTypes);
      return { enabled: true, supportedType: supportedTypes };
    } catch (error) {
      console.error("Error initializing biometric service:", error);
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
      // Also clear stored tokens when disabling biometric auth
      await this.clearStoredTokens();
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

  // New methods for Face ID login functionality
  async storeTokensWithBiometric(tokens: StoredTokens): Promise<boolean> {
    try {
      if (!this.isAvailable) {
        console.log("Biometric not available, cannot store tokens");
        return false;
      }

      // First authenticate to store tokens
      const authResult = await this.authenticateAsync(
        "Potwierdź tożsamość, aby zapisać dane logowania"
      );

      if (!authResult.success) {
        return false;
      }

      // Store tokens in secure store
      const tokenData = JSON.stringify(tokens);
      await SecureStore.setItemAsync("biometric_tokens", tokenData);

      // Mark that we have stored tokens
      await SecureStore.setItemAsync("has_biometric_tokens", "true");

      console.log("Tokens stored successfully with biometric protection");
      return true;
    } catch (error) {
      console.error("Error storing tokens with biometric:", error);
      return false;
    }
  }

  async getStoredTokensWithBiometric(): Promise<StoredTokens | null> {
    try {
      const hasTokens = await SecureStore.getItemAsync("has_biometric_tokens");
      if (hasTokens !== "true") {
        return null;
      }

      // Authenticate to retrieve tokens
      const authResult = await this.authenticateAsync(
        "Potwierdź tożsamość, aby zalogować się"
      );

      if (!authResult.success) {
        return null;
      }

      const tokenData = await SecureStore.getItemAsync("biometric_tokens");
      if (!tokenData) {
        return null;
      }

      const tokens = JSON.parse(tokenData) as StoredTokens;
      console.log("Tokens retrieved successfully with biometric auth");
      return tokens;
    } catch (error) {
      console.error("Error retrieving tokens with biometric:", error);
      return null;
    }
  }

  async hasStoredTokens(): Promise<boolean> {
    try {
      const hasTokens = await SecureStore.getItemAsync("has_biometric_tokens");
      return hasTokens === "true";
    } catch (error) {
      console.error("Error checking stored tokens:", error);
      return false;
    }
  }

  async clearStoredTokens(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync("biometric_tokens");
      await SecureStore.deleteItemAsync("has_biometric_tokens");
      console.log("Stored tokens cleared");
    } catch (error) {
      console.error("Error clearing stored tokens:", error);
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
