import { useState,  useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import { WebViewNavigation } from 'react-native-webview';
import { launchCamera, CameraOptions } from 'react-native-image-picker';
import { useKeychainCredentials } from './useKeychainCredentials';
import { injectCredentialCaptureScript } from '../hooks/webviewScripts';
import { useNotifications } from '../hooks/useNotifications';

const uri = process.env.INF_KONTO_URL ?? '';
const frontUrl = process.env.INF_FRONT_URL ?? '';

export function useLoginScreenState() {
  const { sendNotification } = useNotifications();
  const [showWebView, setShowWebView] = useState(false);
  const webViewRef = useRef<any>(null);
  const [webViewUrl, setWebViewUrl] = useState(uri);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [webViewLoading, setWebViewLoading] = useState(true);
  const { promptToSaveCredentials, getCredentials } = useKeychainCredentials();

  const handleLoginWithCredentials = useCallback(async () => {
    setShowWebView(true);
  }, []);

  const handleFaceIdLogin = useCallback(async () => {
    try {
      const creds = await getCredentials();
      if (creds) {
        setShowWebView(true);
        setTimeout(() => {
          
          injectCredentials(creds.username, creds.password);
        }, 1000);
      } else {
        Alert.alert('No credentials found. Please save them first.');
      }
    } catch (e) {
      Alert.alert('Authentication failed.');
    }
  }, [getCredentials]);

  const injectCredentials = (username: string, pwd: string) => {
    const js = `
      (function() {
        var loginInput = document.getElementById('user_login');
        var passwordInput = document.getElementById('user_password');
        if (loginInput && passwordInput) {
          loginInput.value = '${username}';
          passwordInput.value = '${pwd}';
          var form = loginInput.closest('form');
          if (form) { form.submit(); }
        }
      })();
    `;
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(js);
    }
  };

  const handleOpenCamera = useCallback(async () => {
    const options: CameraOptions = {
      mediaType: 'photo',
      saveToPhotos: true,
    };
    sendNotification('Camera Launched', 'The camera has been opened.');
    launchCamera(options, response => {
      
      if (response.didCancel) return;
      if (response.errorCode) {
        Alert.alert('Camera error', response.errorCode || 'Unknown error');
        return;
      }
    });
  }, [sendNotification]);

  const shouldShowNavAndFab = webViewUrl.startsWith(frontUrl);
  const isExitUrl = webViewUrl.startsWith(uri);

  const handleWebViewNavigation = useCallback((navState: WebViewNavigation) => {
    setWebViewUrl(navState.url);
    setCanGoBack(navState.canGoBack);
    setCanGoForward(navState.canGoForward);
  }, []);

  const handleWebViewMessage = useCallback(
    async (event: any) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (data.type === 'credentials') {
          await promptToSaveCredentials(data.login, data.password);
        }
      } catch (e) {
        // Optionally handle error
      }
    },
    [promptToSaveCredentials],
  );

  return {
    showWebView,
    setShowWebView,
    webViewRef,
    webViewUrl,
    setWebViewUrl,
    canGoBack,
    setCanGoBack,
    canGoForward,
    setCanGoForward,
    webViewLoading,
    setWebViewLoading,
    shouldShowNavAndFab,
    isExitUrl,
    handleLoginWithCredentials,
    handleFaceIdLogin,
    handleOpenCamera,
    handleWebViewNavigation,
    handleWebViewMessage,
    injectCredentialCaptureScript,
  };
}
