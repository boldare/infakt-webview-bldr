import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

interface AuthHeaderProps {
  canGoBack: boolean;
  onGoBack: () => void;
  onClose: () => void;
  isHidden: boolean;
}

export default function AuthHeader({
  canGoBack,
  onGoBack,
  onClose,
  isHidden,
}: AuthHeaderProps) {
  return (
    <View style={[styles.header, isHidden && styles.hidden]}>
      <TouchableOpacity
        style={styles.headerButton}
        onPress={onGoBack}
        disabled={!canGoBack}
      >
        <Text style={[styles.headerButtonText, !canGoBack && styles.disabled]}>
          ← Back
        </Text>
      </TouchableOpacity>

      <View style={styles.headerTitle}>
        <Text style={styles.headerTitleText}>inFakt Login</Text>
        <Text style={styles.headerSubtitle}>Secure Authentication</Text>
      </View>

      <TouchableOpacity
        style={styles.headerButton}
        onPress={onClose}
      >
        <Text style={styles.headerButtonText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E1E4E8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  hidden: {
    display: 'none',
  },
  headerButton: {
    minWidth: 60,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  headerButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  disabled: {
    color: '#C7C7CC',
  },
  headerTitle: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitleText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#000000',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 1,
  },
});
