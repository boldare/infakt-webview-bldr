import React from 'react';
import { SafeAreaView } from 'react-native';
import { useLoginScreenState } from '../hooks/useLoginScreenState';
import LoginButtons from '../components/LoginButtons';
import WebViewNav from '../components/WebViewNav';
import InfaktWebView from '../components/InfaktWebView';

const styles = {
  container: { flex: 1 },
};

export default function LoginScreen() {
  const state = useLoginScreenState();

  return (
    <SafeAreaView style={styles.container}>
      {!state.showWebView ? (
        <LoginButtons
          onLoginWithCredentials={state.handleLoginWithCredentials}
          onFaceIdLogin={state.handleFaceIdLogin}
        />
      ) : (
        <>
          <WebViewNav
            isExitUrl={state.isExitUrl}
            canGoBack={state.canGoBack}
            canGoForward={state.canGoForward}
            shouldShowNavAndFab={state.shouldShowNavAndFab}
            onBack={() => {
              if (state.isExitUrl) {
                state.setWebViewLoading(true);
                state.setShowWebView(false);
              } else if (state.webViewRef.current) {
                state.webViewRef.current.goBack();
              }
            }}
            onForward={() =>
              state.webViewRef.current && state.webViewRef.current.goForward()
            }
            onOpenCamera={state.handleOpenCamera}
          />
          <InfaktWebView
            webViewRef={state.webViewRef}
            webViewUrl={state.webViewUrl}
            webViewLoading={state.webViewLoading}
            injectedJavaScript={state.injectCredentialCaptureScript}
            onLoadStart={() => state.setWebViewLoading(true)}
            onLoadEnd={() => {
              if (state.webViewRef.current) {
                state.webViewRef.current.injectJavaScript(
                  state.injectCredentialCaptureScript,
                );
              }
              setTimeout(() => {
                state.setWebViewLoading(false);
              }, 1000);
            }}
            onNavigationStateChange={navState => {
              state.handleWebViewNavigation(navState);
              state.setWebViewUrl(navState.url);
              state.setCanGoBack(navState.canGoBack);
              state.setCanGoForward(navState.canGoForward);
            }}
            onMessage={state.handleWebViewMessage}
          />
        </>
      )}
    </SafeAreaView>
  );
}
