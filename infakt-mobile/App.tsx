import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';

import AuthService from './services/AuthService';
import WebViewService from './services/WebViewService';
import AuthWebView from './components/AuthWebView';
import PhotoButton from './components/PhotoButton';

// Configuration
const AUTH_CONFIG = {
  authorizationEndpoint: 'https://konto.sandbox-infakt.pl/oauth/authorize',
  tokenEndpoint: 'https://konto.sandbox-infakt.pl/oauth/token',
  clientId: 'your-client-id', // This would be provided by inFakt
  redirectUri: Linking.createURL('auth'),
  scopes: ['read', 'write'],
};

const WEBVIEW_CONFIG = {
  frontendUrl: 'https://front.sandbox-infakt.pl/',
  javaScriptEnabled: true,
  domStorageEnabled: true,
};

// Initialize services
const authService = new AuthService(AUTH_CONFIG);
const webViewService = new WebViewService(WEBVIEW_CONFIG);

interface AppState {
  isLoading: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  isAuthenticating: boolean;
  authUrl: string | null;
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const [appState, setAppState] = useState<AppState>({
    isLoading: true,
    isAuthenticated: false,
    accessToken: null,
    isAuthenticating: false,
    authUrl: null,
  });

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      const token = await authService.checkExistingAuth();
      if (token) {
              setAppState({
        isLoading: false,
        isAuthenticated: true,
        accessToken: token,
        isAuthenticating: false,
        authUrl: null,
      });
      } else {
        setAppState({
          isLoading: false,
          isAuthenticated: false,
          accessToken: null,
          isAuthenticating: false,
          authUrl: null,
        });
      }
    } catch (error) {
      console.error('Error initializing app:', error);
      setAppState({
        isLoading: false,
        isAuthenticated: false,
        accessToken: null,
        isAuthenticating: false,
        authUrl: null,
      });
    }
  };

  const handleLogin = async () => {
    try {
      const authData = await authService.prepareAuthURL();
      setAppState(prevState => ({
        ...prevState,
        isAuthenticating: true,
        authUrl: authData.authUrl,
      }));
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Login Failed', 'Please try again');
    }
  };

  const handleAuthSuccess = async (code: string, state: string) => {
    try {
      const result = await authService.handleAuthCallback(code, state);
      if (result.success && result.tokens) {
        setAppState({
          isLoading: false,
          isAuthenticated: true,
          accessToken: result.tokens.accessToken,
          isAuthenticating: false,
          authUrl: null,
        });
      } else {
        Alert.alert('Login Failed', result.error || 'Unknown error');
        setAppState(prevState => ({
          ...prevState,
          isAuthenticating: false,
          authUrl: null,
        }));
      }
    } catch (error) {
      console.error('Auth callback error:', error);
      Alert.alert('Login Failed', 'Please try again');
      setAppState(prevState => ({
        ...prevState,
        isAuthenticating: false,
        authUrl: null,
      }));
    }
  };

  const handleAuthCancel = () => {
    setAppState(prevState => ({
      ...prevState,
      isAuthenticating: false,
      authUrl: null,
    }));
  };

  const handleAuthError = (error: string) => {
    console.error('Auth error:', error);
    Alert.alert('Authentication Error', error);
    setAppState(prevState => ({
      ...prevState,
      isAuthenticating: false,
      authUrl: null,
    }));
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      setAppState({
        isLoading: false,
        isAuthenticated: false,
        accessToken: null,
        isAuthenticating: false,
        authUrl: null,
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleWebViewNavigation = (navState: any) => {
    console.log('Navigation to:', navState.url);

    if (!webViewService.shouldNavigationProceed(navState.url)) {
      console.warn('Navigation blocked to:', navState.url);
      return false;
    }

    // Trigger trial-bar hiding on URL change
    if (webViewRef.current) {
      setTimeout(() => {
        webViewRef.current?.injectJavaScript(webViewService.createTrialBarHideScript());
      }, 500); // Small delay to ensure page has started loading
    }

    return true;
  };

  const handleWebViewMessage = (event: any) => {
    const message = webViewService.parseWebViewMessage(event.nativeEvent.data);
    if (message) {
      webViewService.handleWebViewMessage(message);
    }
  };

  const handlePhotoTaken = (uri: string) => {
    console.log('Photo taken:', uri);
    // Here you can handle the photo - upload to server, store locally, etc.
    // For now, just log it
  };

  if (appState.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={styles.loadingText}>Loading...</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  if (!appState.isAuthenticated) {
    if (appState.isAuthenticating && appState.authUrl) {
      return (
        <AuthWebView
          authUrl={appState.authUrl}
          redirectUri={AUTH_CONFIG.redirectUri}
          onAuthSuccess={handleAuthSuccess}
          onAuthCancel={handleAuthCancel}
          onAuthError={handleAuthError}
        />
      );
    }

    return (
      <View style={styles.authContainer}>
        <Text style={styles.title}>inFakt Mobile</Text>
        <Text style={styles.subtitle}>Please log in to continue</Text>
        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
          <Text style={styles.loginButtonText}>Login with inFakt</Text>
        </TouchableOpacity>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>inFakt</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <WebView
        ref={webViewRef}
        source={{ uri: webViewService.getFrontendUrl() }}
        style={styles.webView}
        onNavigationStateChange={handleWebViewNavigation}
        onMessage={handleWebViewMessage}
        injectedJavaScript={webViewService.createInjectedJavaScript(appState.accessToken!)}
        javaScriptEnabled={WEBVIEW_CONFIG.javaScriptEnabled}
        domStorageEnabled={WEBVIEW_CONFIG.domStorageEnabled}
        startInLoadingState={true}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0066cc" />
          </View>
        )}
      />

      {/* Photo Button Overlay */}
      <PhotoButton onPhotoTaken={handlePhotoTaken} />

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  authContainer: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: '#0066cc',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#0066cc',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 32,
    textAlign: 'center',
  },
  loginButton: {
    backgroundColor: '#0066cc',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  webView: {
    flex: 1,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
});
