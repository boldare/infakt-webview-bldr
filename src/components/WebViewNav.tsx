import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import ChevronIcon from './ChevronIcon';
import CameraFabIcon from './CameraFabIcon';

type Props = {
  isExitUrl: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  shouldShowNavAndFab: boolean;
  onBack: () => void;
  onForward: () => void;
  onOpenCamera: () => void;
};

const WebViewNav: React.FC<Props> = ({
  isExitUrl,
  canGoBack,
  canGoForward,
  shouldShowNavAndFab,
  onBack,
  onForward,
  onOpenCamera,
}) => (
  <>
    <View style={styles.webviewNav}>
      <TouchableOpacity
        onPress={onBack}
        disabled={isExitUrl ? false : !canGoBack}
        style={[
          styles.chevronBtn,
          !isExitUrl && !canGoBack && styles.chevronBtnDisabled,
        ]}
      >
        <ChevronIcon
          size={32}
          color={isExitUrl || canGoBack ? '#1E88E5' : '#bcbec0'}
          style={{ transform: [{ rotate: '180deg' }] }}
        />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onForward}
        disabled={!canGoForward}
        style={[
          styles.chevronBtn,
          !canGoForward && styles.chevronBtnDisabled,
        ]}
      >
        <ChevronIcon size={32} color={canGoForward ? '#1E88E5' : '#bcbec0'} />
      </TouchableOpacity>
    </View>
    {shouldShowNavAndFab && (
      <View style={styles.fabContainer} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.fabCamera}
          onPress={onOpenCamera}
          activeOpacity={0.7}
        >
          <CameraFabIcon size={32} color="#fff" />
        </TouchableOpacity>
      </View>
    )}
  </>
);

const styles = StyleSheet.create({
  webviewNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e4e6e8',
    zIndex: 2,
    height: 56,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  chevronBtn: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40,
    minHeight: 40,
  },
  chevronBtnDisabled: {
    opacity: 0.4,
  },
  fabContainer: {
    position: 'absolute',
    right: 20,
    bottom: 160,
    zIndex: 50,
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  fabCamera: {
    minHeight: 52,
    minWidth: 52,
    maxHeight: 52,
    maxWidth: 52,
    padding: 0,
    margin: 0,
    backgroundColor: 'rgb(30, 136, 229)',
    color: '#fff',
    position: 'absolute',
    right: 0,
    bottom: 0,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
    borderRadius: 26,
    elevation: 4,
  },
});

export default WebViewNav; 