import { Ionicons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import {
  Alert,
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";
import CameraService from "../services/cameraService";

export interface FloatingActionButtonProps {
  onImageCaptured: (imageUri: string) => void;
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
  } = useAuth();
  const [animation] = useState(new Animated.Value(0));

  // Debouncing refs
  const biometricProcessing = useRef(false);
  const notificationProcessing = useRef(false);
  const cameraProcessing = useRef(false);

  const toggleMenu = () => {
    const toValue = isOpen ? 0 : 1;
    Animated.spring(animation, {
      toValue,
      useNativeDriver: true,
    }).start();
    setIsOpen(!isOpen);
  };

  const handleCameraPress = async () => {
    if (cameraProcessing.current) return;

    try {
      cameraProcessing.current = true;
      const result = await CameraService.takePicture();
      if (result && onImageCaptured) {
        onImageCaptured(result.uri);
      }
      setIsOpen(false);
    } catch (error) {
      console.error("Camera error:", error);
      setIsOpen(false);
    } finally {
      cameraProcessing.current = false;
    }
  };

  const handleBiometricPress = async () => {
    if (biometricProcessing.current) return;

    try {
      biometricProcessing.current = true;
      const isEnabled = await isBiometricEnabled();
      if (isEnabled) {
        await disableBiometric();
        Alert.alert("Biometria wyłączona", "Biometria została wyłączona.", [
          { text: "OK" },
        ]);
      } else {
        const success = await enableBiometric();
        if (success) {
          Alert.alert("Biometria włączona", "Biometria została włączona.", [
            { text: "OK" },
          ]);
        }
      }
      setIsOpen(false);
    } catch (error) {
      console.error("Biometric error:", error);
      setIsOpen(false);
    } finally {
      biometricProcessing.current = false;
    }
  };

  const handleNotificationPress = async () => {
    if (notificationProcessing.current) return;

    try {
      notificationProcessing.current = true;
      await sendTestNotification();
      Alert.alert(
        "Powiadomienie wysłane",
        "Testowe powiadomienie zostało wysłane",
        [{ text: "OK" }]
      );
      setIsOpen(false);
    } catch (error) {
      console.error("Notification error:", error);
      Alert.alert("Błąd", "Nie udało się wysłać powiadomienia", [
        { text: "OK" },
      ]);
      setIsOpen(false);
    } finally {
      notificationProcessing.current = false;
    }
  };

  const menuItems = [
    {
      icon: "camera" as const,
      label: "Zrób zdjęcie",
      onPress: handleCameraPress,
      color: "#4CAF50",
    },
    ...(biometricAvailable
      ? [
          {
            icon: "finger-print" as const,
            label: "Biometria",
            onPress: handleBiometricPress,
            color: "#FF9800",
          },
        ]
      : []),
    ...(notificationAvailable
      ? [
          {
            icon: "notifications" as const,
            label: "Test powiadomień",
            onPress: handleNotificationPress,
            color: "#9C27B0",
          },
        ]
      : []),
  ];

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
      {menuItems.map((item) => (
        <Animated.View
          key={item.label}
          style={[
            styles.actionButton,
            {
              transform: [{ scale: buttonScale }],
              opacity: buttonOpacity,
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.button, { backgroundColor: item.color }]}
            onPress={item.onPress}
          >
            <Ionicons name={item.icon} size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.actionLabel}>{item.label}</Text>
        </Animated.View>
      ))}

      {/* Main FAB */}
      <TouchableOpacity style={styles.fab} onPress={toggleMenu}>
        <Animated.View style={{ transform: [{ rotate: rotation }] }}>
          <Ionicons name="settings" size={24} color="#fff" />
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 170,
    right: 5,
    alignItems: "center",
  },
  fab: {
    width: 50,
    height: 50,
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
