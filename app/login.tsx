import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";

export default function LoginScreen() {
  const {
    biometricAvailable,
    hasStoredBiometricCredentials,
    getBiometricTypeLabel,
    clearStoredBiometricCredentials,
  } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
  const [hasStoredCredentials, setHasStoredCredentials] = useState(false);

  useEffect(() => {
    // Sprawdź czy są zapisane dane logowania przy montowaniu komponentu
    const checkStoredCredentials = async () => {
      console.log(
        "🔍 [LoginScreen] Sprawdzanie czy są zapisane dane logowania..."
      );
      console.log("🔍 [LoginScreen] Biometria dostępna:", biometricAvailable);

      if (biometricAvailable) {
        console.log(
          "🔍 [LoginScreen] Wywoływanie hasStoredBiometricCredentials..."
        );
        const hasCredentials = await hasStoredBiometricCredentials();

        console.log(
          "🔍 [LoginScreen] Wynik sprawdzenia danych:",
          hasCredentials ? "✅ Są dane" : "❌ Brak danych"
        );

        setHasStoredCredentials(hasCredentials);

        console.log(
          "🔍 [LoginScreen] Przycisk Face ID będzie",
          hasCredentials ? "wyświetlony" : "ukryty"
        );
      } else {
        console.log(
          "🔍 [LoginScreen] Biometria niedostępna - przycisk Face ID ukryty"
        );
        setHasStoredCredentials(false);
      }
    };

    checkStoredCredentials();
  }, [biometricAvailable, hasStoredBiometricCredentials]);

  const handleLogin = () => {
    setIsLoading(true);
    // Przekieruj bezpośrednio do dashboardu w trybie logowania
    router.replace("/dashboard?loginMode=true" as any);
  };

  const handleBiometricLogin = async () => {
    console.log("🎯 [LoginScreen] Kliknięto przycisk Face ID");

    setIsBiometricLoading(true);
    try {
      console.log(
        "🎯 [LoginScreen] Rozpoczynanie procesu logowania biometrycznego..."
      );

      // Przekieruj do dashboard z flagą biometricLogin
      router.replace("/dashboard?loginMode=true&biometricLogin=true" as any);
    } catch (error) {
      console.error("🎯 [LoginScreen] ❌ Błąd w handleBiometricLogin:", error);

      if (error instanceof Error) {
        console.error("🎯 [LoginScreen] Szczegóły błędu:", {
          name: error.name,
          message: error.message,
          stack: error.stack,
        });
      }

      Alert.alert(
        "Błąd techniczny",
        "Wystąpił nieoczekiwany błąd podczas logowania biometrycznego. Spróbuj ponownie lub użyj standardowego logowania.",
        [{ text: "OK" }]
      );
    } finally {
      console.log(
        "🎯 [LoginScreen] Kończenie procesu logowania biometrycznego"
      );
      setIsBiometricLoading(false);
    }
  };

  const clearBiometricData = async () => {
    try {
      console.log("🗑️ [LoginScreen] Czyszczenie danych biometrycznych...");

      await clearStoredBiometricCredentials();

      // Odśwież sprawdzenie zapisanych danych
      const hasCredentials = await hasStoredBiometricCredentials();
      setHasStoredCredentials(hasCredentials);

      console.log("🗑️ [LoginScreen] ✅ Dane biometryczne wyczyszczone");

      Alert.alert(
        "Dane wyczyszczone",
        "Zapisane dane biometryczne zostały usunięte. Możesz teraz zalogować się standardowo.",
        [{ text: "OK" }]
      );
    } catch (error) {
      console.error("🗑️ [LoginScreen] ❌ Błąd czyszczenia danych:", error);
      Alert.alert("Błąd", "Nie udało się wyczyścić danych biometrycznych.", [
        { text: "OK" },
      ]);
    }
  };

  const handleDebugInfo = () => {
    Alert.alert(
      "Debug Info",
      `Redirect URI: infakt://auth/callback\nClient ID: VhmkABRfb4eZvd13YoZP2J3d7iiJUC0K8eaB_jwcFkU\nAuth URL: https://konto.sandbox-infakt.pl/auth/authorize`,
      [{ text: "OK" }]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2196F3" />

      <View style={styles.topSection}>
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Ionicons name="document-text" size={40} color="#2196F3" />
          </View>
          <Text style={styles.logo}>inFakt</Text>
          <Text style={styles.subtitle}>Aplikacja mobilna</Text>
        </View>
      </View>

      <View style={styles.bottomSection}>
        <View style={styles.contentContainer}>
          <Text style={styles.title}>Zaloguj się</Text>
          <Text style={styles.description}>
            Kliknij poniżej, aby zalogować się do swojego konta inFakt
          </Text>

          {/* Przycisk Face ID - wyświetla się tylko gdy są zapisane dane */}
          {biometricAvailable && hasStoredCredentials && (
            <TouchableOpacity
              style={[
                styles.biometricButton,
                isBiometricLoading && styles.biometricButtonDisabled,
              ]}
              onPress={handleBiometricLogin}
              disabled={isBiometricLoading}
            >
              {isBiometricLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="finger-print" size={20} color="#fff" />
                  <Text style={styles.biometricButtonText}>
                    Użyj {getBiometricTypeLabel()}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.loginButton,
              isLoading && styles.loginButtonDisabled,
            ]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="log-in" size={20} color="#fff" />
                <Text style={styles.loginButtonText}>Zaloguj przez inFakt</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.debugButton}
            onPress={handleDebugInfo}
          >
            <Ionicons name="information-circle" size={16} color="#666" />
            <Text style={styles.debugButtonText}>Debug Info</Text>
          </TouchableOpacity>

          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <Ionicons name="shield-checkmark" size={16} color="#4CAF50" />
              <Text style={styles.featureText}>
                Bezpieczne logowanie OAuth2
              </Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="finger-print" size={16} color="#FF9800" />
              <Text style={styles.featureText}>Obsługa biometrii</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="camera" size={16} color="#2196F3" />
              <Text style={styles.featureText}>Dostęp do kamery</Text>
            </View>
          </View>

          <Text style={styles.sandboxNote}>Środowisko: Sandbox</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#2196F3",
  },
  topSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  logoContainer: {
    alignItems: "center",
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  logo: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#fff",
    opacity: 0.9,
  },
  bottomSection: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingTop: 30,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  contentContainer: {
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 22,
  },
  biometricButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FF9800",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 8,
    marginBottom: 15,
    minWidth: 200,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  biometricButtonDisabled: {
    backgroundColor: "#ccc",
  },
  biometricButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  loginButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2196F3",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 8,
    marginBottom: 30,
    minWidth: 200,
  },
  loginButtonDisabled: {
    backgroundColor: "#ccc",
  },
  loginButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  debugButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f0f0",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    marginBottom: 20,
  },
  debugButtonText: {
    color: "#666",
    fontSize: 14,
    marginLeft: 4,
  },
  featuresList: {
    alignItems: "flex-start",
    marginBottom: 30,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  featureText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  sandboxNote: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
    fontStyle: "italic",
  },
});
