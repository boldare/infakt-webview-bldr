import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

type Props = {
  onLoginWithCredentials: () => void;
  onFaceIdLogin: () => void;
};

const LoginButtons: React.FC<Props> = ({ onLoginWithCredentials, onFaceIdLogin }) => {
  return (
  <View style={styles.loginContainer}>
    <View style={styles.loginCard}>
      <Text style={styles.loginTitle}>Sign in</Text>
      <TouchableOpacity
        style={styles.loginButton}
        onPress={onLoginWithCredentials}
        activeOpacity={0.8}
      >
        <Text style={styles.loginButtonText}>Login with credentials</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.loginButton, styles.faceIdButton]}
        onPress={onFaceIdLogin}
        activeOpacity={0.8}
      >
        <Text style={styles.loginButtonText}>Login with Face ID</Text>
      </TouchableOpacity>
    </View>
  </View>
)};

const styles = StyleSheet.create({
  loginContainer: {
    flex: 1,
    backgroundColor: '#f5f6fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginCard: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingVertical: 36,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  loginTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 32,
    color: '#1E88E5',
  },
  loginButton: {
    width: '100%',
    backgroundColor: '#1E88E5',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
  },
  faceIdButton: {
    backgroundColor: '#43A047',
    marginBottom: 0,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});

export default LoginButtons; 