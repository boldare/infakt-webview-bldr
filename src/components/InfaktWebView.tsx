import React from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

type Props = {
  webViewRef: any;
  webViewUrl: string;
  webViewLoading: boolean;
  injectedJavaScript: string;
  onLoadStart: () => void;
  onLoadEnd: () => void;
  onNavigationStateChange: (navState: any) => void;
  onMessage: (event: any) => void;
};

const InfaktWebView: React.FC<Props> = ({
  webViewRef,
  webViewUrl,
  webViewLoading,
  injectedJavaScript,
  onLoadStart,
  onLoadEnd,
  onNavigationStateChange,
  onMessage,
}) => (
  <>
    <WebView
      ref={webViewRef}
      source={{ uri: webViewUrl }}
      startInLoadingState
      renderLoading={() => <ActivityIndicator style={styles.loader} />}
      injectedJavaScript={injectedJavaScript}
      onLoadStart={onLoadStart}
      onLoadEnd={onLoadEnd}
      onNavigationStateChange={onNavigationStateChange}
      onMessage={onMessage}
    />
    {webViewLoading && (
      <View style={styles.fullScreenLoader} pointerEvents="auto">
        <ActivityIndicator size="large" color="#1E88E5" />
      </View>
    )}
  </>
);

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  fullScreenLoader: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
});

export default InfaktWebView; 