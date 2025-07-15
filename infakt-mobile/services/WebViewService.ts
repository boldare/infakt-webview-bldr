interface WebViewMessage {
  type: string;
  data?: any;
}

interface WebViewConfig {
  frontendUrl: string;
  javaScriptEnabled: boolean;
  domStorageEnabled: boolean;
}

class WebViewService {
  private config: WebViewConfig;

  constructor(config: WebViewConfig) {
    this.config = config;
  }

  createInjectedJavaScript(accessToken: string): string {
    return `
      // Inject JavaScript to handle native communication
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'ready',
        token: '${accessToken}'
      }));

      // Add token to localStorage for web app authentication
      localStorage.setItem('infakt_access_token', '${accessToken}');

      // Set up communication bridge
      window.sendToNative = function(message) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      };

      // Enhanced CSS injection to hide trial-bar with multiple approaches
      (function() {
        // Create comprehensive CSS to hide trial-bar and related elements
        const hideTrialBarCSS = \`
          .trial-bar { display: none !important; }
          [class*="trial-bar"] { display: none !important; }
          [class*="trial"] { display: none !important; }
          [data-testid="trial-bar"] { display: none !important; }
          [data-testid*="trial"] { display: none !important; }
          #trial-bar { display: none !important; }
          .banner { display: none !important; }
          .notification-bar { display: none !important; }
          .promo-bar { display: none !important; }
          .upgrade-bar { display: none !important; }
          .subscription-bar { display: none !important; }
        \`;

        // Function to inject CSS
        function injectCSS() {
          // Remove existing style if present to avoid duplicates
          const existingStyle = document.getElementById('infakt-mobile-hide-trial-bar');
          if (existingStyle) {
            existingStyle.remove();
          }

        const style = document.createElement('style');
          style.id = 'infakt-mobile-hide-trial-bar';
          style.textContent = hideTrialBarCSS;

          // Try to append to head, fallback to body
          const target = document.head || document.getElementsByTagName('head')[0] || document.body;
          if (target) {
            target.appendChild(style);
            console.log('Trial-bar CSS injected successfully');
          }
        }

        // Function to directly hide elements by selector
        function hideElementsBySelector() {
          const selectors = [
            '.trial-bar',
            '[class*="trial-bar"]',
            '[class*="trial"]',
            '[data-testid="trial-bar"]',
            '[data-testid*="trial"]',
            '#trial-bar',
            '.banner',
            '.notification-bar',
            '.promo-bar',
            '.upgrade-bar',
            '.subscription-bar'
          ];

          let hiddenCount = 0;
          selectors.forEach(selector => {
            try {
              const elements = document.querySelectorAll(selector);
              elements.forEach(element => {
                if (element.style.display !== 'none') {
                  element.style.display = 'none';
                  element.style.visibility = 'hidden';
                  element.style.opacity = '0';
                  element.style.height = '0';
                  element.style.overflow = 'hidden';
                  hiddenCount++;
                }
              });
            } catch (e) {
              console.warn('Error hiding elements with selector:', selector, e);
            }
          });

          if (hiddenCount > 0) {
            console.log('Hidden', hiddenCount, 'trial-bar elements');
          }
        }

        // Main function to run all hiding logic
        function runHideLogic() {
          injectCSS();
          hideElementsBySelector();
        }

        // Make runHideLogic available globally for URL change detection
        window.runTrialBarHideLogic = runHideLogic;

        // Set up mutation observer to catch dynamically added elements
        function setupMutationObserver() {
          if (typeof MutationObserver !== 'undefined') {
            const observer = new MutationObserver((mutations) => {
              let shouldCheck = false;
              mutations.forEach((mutation) => {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                  shouldCheck = true;
                }
              });

              if (shouldCheck) {
                hideElementsBySelector();
              }
            });

            observer.observe(document.body || document.documentElement, {
              childList: true,
              subtree: true
            });

            console.log('Mutation observer set up for trial-bar hiding');
          }
        }

        // Set up URL change detection for SPA navigation
        function setupURLChangeDetection() {
          let currentUrl = window.location.href;

          // Override pushState and replaceState to detect programmatic navigation
          const originalPushState = history.pushState;
          const originalReplaceState = history.replaceState;

          history.pushState = function(...args) {
            originalPushState.apply(history, args);
            setTimeout(() => {
              if (window.location.href !== currentUrl) {
                currentUrl = window.location.href;
                console.log('URL changed (pushState):', currentUrl);
                runHideLogic();
              }
            }, 100);
          };

          history.replaceState = function(...args) {
            originalReplaceState.apply(history, args);
            setTimeout(() => {
              if (window.location.href !== currentUrl) {
                currentUrl = window.location.href;
                console.log('URL changed (replaceState):', currentUrl);
                runHideLogic();
              }
            }, 100);
          };

          // Listen for popstate events (back/forward buttons)
          window.addEventListener('popstate', () => {
            setTimeout(() => {
              if (window.location.href !== currentUrl) {
                currentUrl = window.location.href;
                console.log('URL changed (popstate):', currentUrl);
                runHideLogic();
              }
            }, 100);
          });

          // Also check for hash changes
          window.addEventListener('hashchange', () => {
            setTimeout(() => {
              if (window.location.href !== currentUrl) {
                currentUrl = window.location.href;
                console.log('URL changed (hashchange):', currentUrl);
                runHideLogic();
              }
            }, 100);
          });

          // Periodic check as fallback for any missed URL changes
          setInterval(() => {
            if (window.location.href !== currentUrl) {
              currentUrl = window.location.href;
              console.log('URL changed (periodic check):', currentUrl);
              runHideLogic();
            }
          }, 2000);

          console.log('URL change detection set up');
        }

        // Run immediately if DOM is ready
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', () => {
            runHideLogic();
            setupMutationObserver();
            setupURLChangeDetection();
          });
        } else {
          runHideLogic();
          setupMutationObserver();
          setupURLChangeDetection();
        }

        // Also run after a short delay to catch late-loading elements
        setTimeout(runHideLogic, 100);
        setTimeout(runHideLogic, 500);
        setTimeout(runHideLogic, 1000);
        setTimeout(runHideLogic, 2000);

        // Also run on window load
        window.addEventListener('load', () => {
          runHideLogic();
          setupURLChangeDetection();
        });
      })();
    `;
  }

  // New method to trigger trial-bar hiding from native side
  createTrialBarHideScript(): string {
    return `
      if (typeof window.runTrialBarHideLogic === 'function') {
        window.runTrialBarHideLogic();
        console.log('Trial-bar hiding triggered from native');
      } else {
        console.warn('runTrialBarHideLogic not available');
      }
    `;
  }

  parseWebViewMessage(data: string): WebViewMessage | null {
    try {
      return JSON.parse(data);
    } catch (error) {
      console.error('Error parsing WebView message:', error);
      return null;
    }
  }

  handleWebViewMessage(message: WebViewMessage): void {
    switch (message.type) {
      case 'ready':
        console.log('WebView is ready');
        break;
      case 'navigation':
        console.log('WebView navigation:', message.data);
        break;
      case 'error':
        console.error('WebView error:', message.data);
        break;
      default:
        console.log('Unknown WebView message:', message);
    }
  }

  shouldNavigationProceed(url: string): boolean {
    // Allow navigation to inFakt domains
    const allowedDomains = ['sandbox-infakt.pl', 'infakt.pl'];
    return allowedDomains.some(domain => url.includes(domain));
  }

  getFrontendUrl(): string {
    return this.config.frontendUrl;
  }
}

export default WebViewService;
