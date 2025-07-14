export interface BiometricCredentials {
  username: string;
  password: string;
}

export const createFormFillScript = (
  credentials: BiometricCredentials
): string => {
  // Escapowanie danych - ważne dla bezpieczeństwa
  const escapedUsername = credentials.username
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"');
  const escapedPassword = credentials.password
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"');

  return `
    (function() {
      try {
        console.log('🔐 [WebView] Rozpoczynanie uzupełniania formularza...');
        
        // Poczekaj aż strona się w pełni załaduje
        const waitForElements = () => {
          return new Promise((resolve) => {
            const checkElements = () => {
              // Więcej selektorów dla pola username/email
              const usernameField = document.querySelector('input[name="username"]') || 
                                   document.querySelector('input[name="email"]') || 
                                   document.querySelector('input[type="email"]') ||
                                   document.querySelector('input[placeholder*="email"]') ||
                                   document.querySelector('input[placeholder*="E-mail"]') ||
                                   document.querySelector('input[placeholder*="login"]') ||
                                   document.querySelector('input[placeholder*="nazwa"]') ||
                                   document.querySelector('input[placeholder*="użytkownika"]') ||
                                   document.querySelector('input[id*="email"]') ||
                                   document.querySelector('input[id*="username"]') ||
                                   document.querySelector('input[id*="login"]') ||
                                   document.querySelector('input[class*="email"]') ||
                                   document.querySelector('input[class*="username"]') ||
                                   document.querySelector('input[class*="login"]') ||
                                   document.querySelector('#username') ||
                                   document.querySelector('#email') ||
                                   document.querySelector('#user_email') ||
                                   document.querySelector('#user_login') ||
                                   document.querySelector('[data-testid*="email"]') ||
                                   document.querySelector('[data-testid*="username"]');
              
              // Więcej selektorów dla pola password
              const passwordField = document.querySelector('input[name="password"]') || 
                                   document.querySelector('input[type="password"]') ||
                                   document.querySelector('input[placeholder*="hasło"]') ||
                                   document.querySelector('input[placeholder*="Hasło"]') ||
                                   document.querySelector('input[placeholder*="password"]') ||
                                   document.querySelector('input[id*="password"]') ||
                                   document.querySelector('input[class*="password"]') ||
                                   document.querySelector('#password') ||
                                   document.querySelector('#user_password') ||
                                   document.querySelector('[data-testid*="password"]');
              
              if (usernameField && passwordField) {
                resolve({ usernameField, passwordField });
              } else {
                console.log('🔐 [WebView] Pola jeszcze nie gotowe, czekam...', {
                  username: !!usernameField,
                  password: !!passwordField,
                  allInputs: document.querySelectorAll('input').length
                });
                setTimeout(checkElements, 200);
              }
            };
            checkElements();
          });
        };
        
        waitForElements().then(({ usernameField, passwordField }) => {
          console.log('🔐 [WebView] Znalezione pola:', {
            username: !!usernameField,
            password: !!passwordField,
            usernameType: usernameField?.type,
            usernameName: usernameField?.name,
            usernameId: usernameField?.id,
            usernamePlaceholder: usernameField?.placeholder,
            passwordType: passwordField?.type,
            passwordName: passwordField?.name,
            passwordId: passwordField?.id,
            passwordPlaceholder: passwordField?.placeholder
          });
          
          if (usernameField && passwordField) {
            // Wyczyść pola przed uzupełnieniem
            usernameField.value = '';
            passwordField.value = '';
            
            // Uzupełnij pola
            usernameField.value = '${escapedUsername}';
            passwordField.value = '${escapedPassword}';
            
            // Wywołaj różne eventy aby formularz się zaktualizował
            const events = ['input', 'change', 'keyup', 'blur'];
            events.forEach(eventType => {
              usernameField.dispatchEvent(new Event(eventType, { bubbles: true }));
              passwordField.dispatchEvent(new Event(eventType, { bubbles: true }));
            });
            
            console.log('🔐 [WebView] ✅ Formularz uzupełniony pomyślnie');
            console.log('🔐 [WebView] Wartości pól:', {
              username: usernameField.value ? 'wypełnione' : 'puste',
              password: passwordField.value ? 'wypełnione' : 'puste'
            });
            
            // Automatyczne wysłanie formularza po chwili
            setTimeout(() => {
              // Więcej selektorów dla przycisku submit
              const submitButton = document.querySelector('button[type="submit"]') || 
                                 document.querySelector('input[type="submit"]') ||
                                 document.querySelector('button:contains("Zaloguj")') ||
                                 document.querySelector('button[value*="Zaloguj"]') ||
                                 document.querySelector('input[value*="Zaloguj"]') ||
                                 document.querySelector('.btn-primary') ||
                                 document.querySelector('.login-button') ||
                                 document.querySelector('.submit-button') ||
                                 document.querySelector('[data-testid*="submit"]') ||
                                 document.querySelector('[data-testid*="login"]') ||
                                 document.querySelector('button[class*="submit"]') ||
                                 document.querySelector('button[class*="login"]');
              
              if (submitButton) {
                console.log('🔐 [WebView] Znaleziono przycisk submit:', {
                  type: submitButton.type,
                  value: submitButton.value,
                  textContent: submitButton.textContent,
                  className: submitButton.className
                });
                console.log('🔐 [WebView] Automatyczne wysyłanie formularza...');
                submitButton.click();
              } else {
                console.log('🔐 [WebView] ❌ Nie znaleziono przycisku submit');
                console.log('🔐 [WebView] Dostępne przyciski:', Array.from(document.querySelectorAll('button')).map(btn => ({
                  type: btn.type,
                  value: btn.value,
                  textContent: btn.textContent?.trim(),
                  className: btn.className
                })));
              }
            }, 1000);
          } else {
            console.log('🔐 [WebView] ❌ Nie znaleziono wszystkich pól formularza');
            console.log('🔐 [WebView] Wszystkie inputy na stronie:', Array.from(document.querySelectorAll('input')).map(input => ({
              type: input.type,
              name: input.name,
              id: input.id,
              placeholder: input.placeholder,
              className: input.className
            })));
          }
        });
      } catch (error) {
        console.error('🔐 [WebView] Błąd uzupełniania formularza:', error);
      }
    })();
  `;
};

export const createFormCaptureScript = (): string => {
  return `
    (function() {
      try {
        console.log('🔐 [WebView] Nasłuchiwanie na formularz logowania...');
        
        const waitForForm = () => {
          return new Promise((resolve) => {
            const checkForm = () => {
              // Znajdź formularz logowania
              const loginForm = document.querySelector('form') || 
                               document.querySelector('[action*="login"]') ||
                               document.querySelector('[action*="auth"]') ||
                               document.querySelector('[method="post"]');
              
              if (loginForm) {
                resolve(loginForm);
              } else {
                setTimeout(checkForm, 200);
              }
            };
            checkForm();
          });
        };
        
        waitForForm().then((loginForm) => {
          console.log('🔐 [WebView] Znaleziono formularz logowania');
          
          // Funkcja do przechwytywania danych
          const captureCredentials = () => {
            const usernameField = document.querySelector('input[name="username"]') || 
                                 document.querySelector('input[name="email"]') || 
                                 document.querySelector('input[type="email"]') ||
                                 document.querySelector('input[placeholder*="email"]') ||
                                 document.querySelector('input[placeholder*="E-mail"]') ||
                                 document.querySelector('input[placeholder*="login"]') ||
                                 document.querySelector('input[placeholder*="nazwa"]') ||
                                 document.querySelector('input[placeholder*="użytkownika"]') ||
                                 document.querySelector('input[id*="email"]') ||
                                 document.querySelector('input[id*="username"]') ||
                                 document.querySelector('input[id*="login"]') ||
                                 document.querySelector('#username') ||
                                 document.querySelector('#email');
            
            const passwordField = document.querySelector('input[name="password"]') || 
                                 document.querySelector('input[type="password"]') ||
                                 document.querySelector('#password');
            
            if (usernameField && passwordField && usernameField.value && passwordField.value) {
              console.log('🔐 [WebView] Wysyłanie danych logowania do React Native...', {
                hasUsername: !!usernameField.value,
                hasPassword: !!passwordField.value,
                usernameLength: usernameField.value.length,
                passwordLength: passwordField.value.length
              });
              
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'FORM_CREDENTIALS_CAPTURED',
                username: usernameField.value,
                password: passwordField.value
              }));
              
              return true;
            }
            return false;
          };
          
          // Dodaj event listener na submit
          loginForm.addEventListener('submit', function(e) {
            console.log('🔐 [WebView] Przechwycono wysłanie formularza');
            captureCredentials();
          });
          
          // Nasłuchuj na wszystkie możliwe przyciski submit
          const submitButtons = document.querySelectorAll('button[type="submit"], input[type="submit"], button[value*="Zaloguj"], input[value*="Zaloguj"], .btn-primary, .login-button, .submit-button');
          
          submitButtons.forEach(submitButton => {
            submitButton.addEventListener('click', function() {
              console.log('🔐 [WebView] Kliknięto przycisk submit');
              setTimeout(() => {
                captureCredentials();
              }, 100);
            });
          });
          
          // Dodatkowe nasłuchiwanie na Enter w polach
          const allInputs = document.querySelectorAll('input');
          allInputs.forEach(input => {
            input.addEventListener('keypress', function(e) {
              if (e.key === 'Enter') {
                setTimeout(() => {
                  captureCredentials();
                }, 100);
              }
            });
          });
        });
      } catch (error) {
        console.error('🔐 [WebView] Błąd nasłuchiwania formularza:', error);
      }
    })();
  `;
};

export const createSessionExtractionScript = (): string => {
  return `
    (function() {
      try {
        const accessToken = localStorage.getItem('access_token') || 
                           localStorage.getItem('accessToken') ||
                           localStorage.getItem('token');
        
        const sessionToken = sessionStorage.getItem('access_token') || 
                             sessionStorage.getItem('accessToken') ||
                             sessionStorage.getItem('token');
        
        const cookies = document.cookie;
        const isLoggedIn = !!(accessToken || sessionToken || 
                             cookies.includes('session') || 
                             document.querySelector('[data-user]') ||
                             window.location.pathname.includes('/faktury'));
        
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'SESSION_EXTRACTED',
          accessToken: accessToken,
          sessionToken: sessionToken,
          isLoggedIn: isLoggedIn,
          url: window.location.href
        }));
      } catch (error) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'SESSION_EXTRACTION_ERROR',
          error: error.message
        }));
      }
    })();
  `;
};

export const createInjectedScript = (accessToken?: string): string => {
  return `
    (function() {
      // Jeśli mamy token z React Native, wstrzyknij go do WebView
      ${
        accessToken
          ? `
        if (window.localStorage) {
          window.localStorage.setItem('access_token', '${accessToken}');
          window.localStorage.setItem('token_type', 'Bearer');
        }
        
        if (window.sessionStorage) {
          window.sessionStorage.setItem('access_token', '${accessToken}');
          window.sessionStorage.setItem('token_type', 'Bearer');
        }
        
        const originalFetch = window.fetch;
        window.fetch = function(...args) {
          const [url, options = {}] = args;
          options.headers = {
            ...options.headers,
            'Authorization': 'Bearer ${accessToken}'
          };
          return originalFetch(url, options);
        };
      `
          : ""
      }
      
      // Zawsze dodaj listener dla wiadomości
      window.addEventListener('message', function(event) {
        if (event.data.type === 'IMAGE_CAPTURED') {
          console.log('Image captured:', event.data.imageUri);
        }
      });
      
      // Sprawdź czy jesteśmy już zalogowani w WebView
      const checkLoginStatus = () => {
        const isLoggedIn = !!(
          localStorage.getItem('access_token') ||
          sessionStorage.getItem('access_token') ||
          document.cookie.includes('session') ||
          document.querySelector('[data-user]')
        );
        
        if (isLoggedIn) {
          console.log('User already logged in WebView');
        }
        
        return isLoggedIn;
      };
      
      // Sprawdź po załadowaniu strony
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkLoginStatus);
      } else {
        checkLoginStatus();
      }
    })();
    true;
  `;
};

export const createImageCaptureScript = (imageUri: string): string => {
  return `
    if (window.postMessage) {
      window.postMessage({
        type: 'IMAGE_CAPTURED',
        imageUri: '${imageUri}'
      }, '*');
    }
  `;
};

export const createRedirectScript = (url: string): string => {
  return `window.location.href = '${url}';`;
};
