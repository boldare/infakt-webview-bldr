import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";
import BiometricService from "../services/biometricService";
import CameraService from "../services/cameraService";

interface FloatingActionButtonProps {
  onImageCaptured?: (imageUri: string) => void;
}

export default function FloatingActionButton({
  onImageCaptured,
}: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const {
    biometricAvailable,
    enableBiometric,
    disableBiometric,
    isBiometricEnabled,
    notificationAvailable,
    sendTestNotification,
    authState,
    storeBiometricTokens,
    hasStoredBiometricTokens,
  } = useAuth();
  const [animation] = useState(new Animated.Value(0));

  const toggleMenu = () => {
    const toValue = isOpen ? 0 : 1;
    Animated.spring(animation, {
      toValue,
      useNativeDriver: true,
    }).start();
    setIsOpen(!isOpen);
  };

  const handleCameraPress = async () => {
    try {
      const result = await CameraService.showImagePicker();
      if (result && onImageCaptured) {
        onImageCaptured(result.uri);
      }
    } catch (error) {
      console.error("Camera error:", error);
      Alert.alert("Błąd", "Nie udało się uzyskać dostępu do kamery");
    }
    setIsOpen(false);
  };

  const handleBiometricPress = async () => {
    try {
      const isEnabled = await isBiometricEnabled();

      if (isEnabled) {
        await disableBiometric();
        Alert.alert("Sukces", "Biometria została wyłączona");
      } else {
        const enabled = await enableBiometric();
        if (enabled) {
          Alert.alert("Sukces", "Biometria została włączona");
        }
      }
    } catch (error) {
      console.error("Biometric error:", error);
      Alert.alert("Błąd", "Nie udało się zmienić ustawień biometrii");
    }
    setIsOpen(false);
  };

  const handleSaveTokensPress = async () => {
    try {
      if (!authState.isAuthenticated) {
        Alert.alert("Błąd", "Musisz być zalogowany, aby zapisać tokeny");
        setIsOpen(false);
        return;
      }

      const hasTokens = await hasStoredBiometricTokens();
      if (hasTokens) {
        Alert.alert(
          "Informacja",
          "Dane logowania są już zapisane w biometrii",
          [{ text: "OK" }]
        );
        setIsOpen(false);
        return;
      }

      const tokens = {
        access_token: authState.accessToken,
        refresh_token: authState.refreshToken,
        id_token: authState.idToken,
      };

      const success = await storeBiometricTokens(tokens);
      if (success) {
        Alert.alert(
          "Sukces",
          `Dane logowania zostały zapisane dla ${BiometricService.getBiometricTypeLabel()}. Następnym razem będziesz mógł zalogować się szybciej.`,
          [{ text: "OK" }]
        );
      } else {
        Alert.alert("Błąd", "Nie udało się zapisać danych logowania", [
          { text: "OK" },
        ]);
      }
    } catch (error) {
      console.error("Save tokens error:", error);
      Alert.alert("Błąd", "Wystąpił błąd podczas zapisywania danych");
    }
    setIsOpen(false);
  };

  const handleNotificationPress = async () => {
    try {
      await sendTestNotification();
      Alert.alert("Sukces", "Powiadomienie zostało wysłane!");
    } catch (error) {
      console.error("Notification error:", error);
      Alert.alert("Błąd", "Nie udało się wysłać powiadomienia");
    }
    setIsOpen(false);
  };

  const buttonScale = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const buttonOpacity = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const rotation = animation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "45deg"],
  });

  return (
    <View style={styles.container}>
      {/* Action Buttons */}
      {biometricAvailable && (
        <Animated.View
          style={[
            styles.actionButton,
            {
              transform: [{ scale: buttonScale }],
              opacity: buttonOpacity,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.button, styles.saveTokensButton]}
            onPress={handleSaveTokensPress}
          >
            <Ionicons name="save" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>
            Zapisz do {BiometricService.getBiometricTypeLabel()}
          </Text>
        </Animated.View>
      )}

      {biometricAvailable && (
        <Animated.View
          style={[
            styles.actionButton,
            {
              transform: [{ scale: buttonScale }],
              opacity: buttonOpacity,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.button, styles.biometricButton]}
            onPress={handleBiometricPress}
          >
            <Ionicons name="finger-print" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>Biometria</Text>
        </Animated.View>
      )}

      <Animated.View
        style={[
          styles.actionButton,
          {
            transform: [{ scale: buttonScale }],
            opacity: buttonOpacity,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.button, styles.cameraButton]}
          onPress={handleCameraPress}
        >
          <Ionicons name="camera" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.actionLabel}>Kamera</Text>
      </Animated.View>

      {notificationAvailable && (
        <Animated.View
          style={[
            styles.actionButton,
            {
              transform: [{ scale: buttonScale }],
              opacity: buttonOpacity,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.button, styles.notificationButton]}
            onPress={handleNotificationPress}
          >
            <Ionicons name="notifications" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>Powiadomienie</Text>
        </Animated.View>
      )}

      {/* Main FAB */}
      <TouchableOpacity style={styles.fab} onPress={toggleMenu}>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <Ionicons name="add" size={24} color="#fff" />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 20,
    right: 20,
    alignItems: "center",
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#2196F3",
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  actionButton: {
    alignItems: "center",
    marginBottom: 16,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  cameraButton: {
    backgroundColor: "#4CAF50",
  },
  biometricButton: {
    backgroundColor: "#FF9800",
  },
  saveTokensButton: {
    backgroundColor: "#9C27B0",
  },
  notificationButton: {
    backgroundColor: "#F44336",
  },
  actionLabel: {
    marginTop: 4,
    fontSize: 12,
    color: "#666",
    textAlign: "center",
    maxWidth: 80,
  },
});
