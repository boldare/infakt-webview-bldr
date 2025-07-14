import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export interface LoginBarProps {
  isBiometricLogin: boolean;
  onBackPress: () => void;
}

export const LoginBar: React.FC<LoginBarProps> = ({
  isBiometricLogin,
  onBackPress,
}) => {
  return (
    <View style={styles.loginBar}>
      <TouchableOpacity style={styles.backButton} onPress={onBackPress}>
        <Ionicons name="arrow-back" size={24} color="#666" />
      </TouchableOpacity>
      <Text style={styles.loginTitle}>
        {isBiometricLogin
          ? "Logowanie biometryczne..."
          : "Zaloguj się do inFakt"}
      </Text>
      <View style={styles.placeholder} />
    </View>
  );
};

const styles = StyleSheet.create({
  loginBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  loginTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  placeholder: {
    width: 40,
  },
});
