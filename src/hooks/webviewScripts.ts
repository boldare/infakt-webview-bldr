// Utility file for WebView-injected scripts

export const injectCredentialCaptureScript = `
  (function() {
    // Inject form submit listener for credentials
    var form = document.getElementById('new_user');
    if (form && !form.__credentialsListenerAdded) {
      form.addEventListener('submit', function(e) {
        var login = document.getElementById('user_login')?.value || '';
        var password = document.getElementById('user_password')?.value || '';
        window.ReactNativeWebView.postMessage(
          JSON.stringify({ type: 'credentials', login, password })
        );
      });
      form.__credentialsListenerAdded = true;
    }
  })();
  true;
`; 