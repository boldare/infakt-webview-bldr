import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { WebViewNavigation } from 'react-native-webview/lib/WebViewTypes';
import AuthHeader from './AuthHeader';

interface AuthWebViewProps {
  authUrl: string;
  redirectUri: string;
  onAuthSuccess: (code: string, state: string) => void;
  onAuthCancel: () => void;
  onAuthError: (error: string) => void;
}

export default function AuthWebView({
  authUrl,
  redirectUri,
  onAuthSuccess,
  onAuthCancel,
  onAuthError
}: AuthWebViewProps) {
  const webViewRef = useRef<WebView>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const [currentUrl, setCurrentUrl] = useState('');

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
    setCurrentUrl(navState.url);

    // Check if this is our redirect URL
    if (navState.url.startsWith(redirectUri)) {
      try {
        const url = new URL(navState.url);
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state');
        const error = url.searchParams.get('error');

        if (error) {
          onAuthError(`OAuth error: ${error}`);
        } else if (code && state) {
          onAuthSuccess(code, state);
        } else {
          onAuthError('Invalid OAuth response');
        }
      } catch (error) {
        onAuthError('Failed to parse OAuth response');
      }
    }
  };

  const handleGoBack = () => {
    if (canGoBack && webViewRef.current) {
      webViewRef.current.goBack();
    }
  };

  const handleClose = () => {
    Alert.alert(
      'Cancel Authentication',
      'Are you sure you want to cancel the login process?',
      [
        { text: 'Continue', style: 'cancel' },
        { text: 'Cancel', style: 'destructive', onPress: onAuthCancel },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <AuthHeader
        canGoBack={canGoBack}
        onGoBack={handleGoBack}
        onClose={handleClose}
        isHidden={true}
      />

      {/* Loading Indicator */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading authentication...</Text>
        </View>
      )}

      {/* WebView */}
      <WebView
        ref={webViewRef}
        source={{ uri: authUrl }}
        style={styles.webView}
        onNavigationStateChange={handleNavigationStateChange}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
        onError={(error) => onAuthError(`WebView error: ${error.nativeEvent.description}`)}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        allowsBackForwardNavigationGestures={true}
        decelerationRate="normal"
        showsVerticalScrollIndicator={true}
        showsHorizontalScrollIndicator={false}
        // iOS specific optimizations
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        // Remove browser-like elements
        hideKeyboardAccessoryView={true}
        keyboardDisplayRequiresUserAction={false}
        // Hide address bar and browser chrome using JavaScript injection
        injectedJavaScript={`
          (function() {
            // Create and inject CSS to hide address bar elements
            const style = document.createElement('style');
            style.textContent = \`
              /* Hide any potential address bars */
              .url-bar, .address-bar, .navigation-bar { display: none !important; }

              /* Hide browser chrome elements */
              .browser-chrome, .browser-header, .browser-footer { display: none !important; }

              /* Hide any status bars or toolbars */
              .status-bar, .toolbar, .nav-bar { display: none !important; }

              /* Ensure full viewport usage */
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                overflow-x: hidden !important;
                -webkit-user-select: none !important;
                -webkit-touch-callout: none !important;
              }

              /* Hide any potential URL display elements */
              [class*="url"], [class*="address"], [id*="url"], [id*="address"] {
                display: none !important;
              }

              /* Hide any bottom bars or footers that might contain URLs */
              footer, .footer, [class*="footer"], [class*="bottom"], .trial-bar, [data-testid="header"] {
                display: none !important;
              }
            \`;
            document.head.appendChild(style);

            // Also try to hide any dynamically created address bars
            const hideElements = () => {
              const selectors = [
                '.url-bar', '.address-bar', '.navigation-bar',
                '.browser-chrome', '.browser-header', '.browser-footer',
                '.status-bar', '.toolbar', '.nav-bar',
                '[class*="url"]', '[class*="address"]', '[id*="url"]', '[id*="address"]', '.trial-bar', [data-testid="header"]
              ];

              selectors.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                elements.forEach(el => el.style.display = 'none');
              });
            };

            // Run immediately and after DOM changes
            hideElements();
            setTimeout(hideElements, 100);
            setTimeout(hideElements, 500);
            setTimeout(hideElements, 1000);
          })();
          true; // Required to prevent WebView from showing errors
        `}
        // Additional WebView configuration to minimize browser elements
        userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"
        mixedContentMode="compatibility"
        thirdPartyCookiesEnabled={true}
        allowFileAccess={false}
        allowUniversalAccessFromFileURLs={false}
        allowFileAccessFromFileURLs={false}
        // Minimize browser chrome
        pullToRefreshEnabled={false}
        bounces={false}
        scrollEnabled={true}
        // iOS specific props to hide browser elements
        automaticallyAdjustContentInsets={false}
        contentInset={{top: 0, left: 0, bottom: 0, right: 0}}
        contentInsetAdjustmentBehavior="never"
      />

      {/* Remove URL Indicator completely */}
      {false && __DEV__ && (
        <View style={styles.debugContainer}>
          <Text style={styles.debugText} numberOfLines={1}>
            {currentUrl}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666666',
  },
  webView: {
    flex: 1,
  },
  debugContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F2F2F7',
    borderTopWidth: 1,
    borderTopColor: '#E1E4E8',
  },
  debugText: {
    fontSize: 12,
    color: '#666666',
    fontFamily: 'Monaco',
  },
});
