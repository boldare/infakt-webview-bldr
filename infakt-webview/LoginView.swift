//
//  LoginView.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import SwiftUI
import WebKit

struct LoginView: View {
    @ObservedObject var authManager: AuthenticationManager
    @State private var showingWebLogin = false
    @State private var isLoading = false
    @State private var showingError = false
    
    var body: some View {
        NavigationView {
            VStack(spacing: 40) {
                Spacer()
                
                // InFakt Title
                Text("InFakt")
                    .font(.largeTitle)
                    .fontWeight(.bold)
                    .foregroundColor(.primary)
                
                Spacer()
                
                // Error Message
                if let error = authManager.lastError {
                    VStack(spacing: 8) {
                        Image(systemName: "exclamationmark.triangle")
                            .foregroundColor(.red)
                            .font(.title2)
                        
                        Text("Problem z logowaniem")
                            .font(.headline)
                            .foregroundColor(.red)
                        
                        Text(error.localizedDescription)
                            .font(.caption)
                            .foregroundColor(.secondary)
                            .multilineTextAlignment(.center)
                    }
                    .padding()
                    .background(Color.red.opacity(0.1))
                    .cornerRadius(10)
                    .padding(.horizontal, 40)
                }
                
                // Login Button
                Button(action: {
                    authManager.clearError()
                    showingWebLogin = true
                }) {
                    HStack {
                        if isLoading {
                            ProgressView()
                                .scaleEffect(0.8)
                                .foregroundColor(.white)
                        }
                        
                        Text("Zaloguj się hasłem")
                            .font(.headline)
                            .foregroundColor(.white)
                    }
                    .frame(maxWidth: .infinity)
                    .frame(height: 50)
                    .background(Color.blue)
                    .cornerRadius(10)
                }
                .disabled(isLoading)
                .padding(.horizontal, 40)
                
                // Face ID Button
                if authManager.isFaceIDAvailable && authManager.hasSavedCredentials {
                    Button(action: {
                        authManager.clearError()
                        authenticateWithFaceID()
                    }) {
                        HStack {
                            if isLoading {
                                ProgressView()
                                    .scaleEffect(0.8)
                                    .foregroundColor(.white)
                            } else {
                                Image(systemName: authManager.biometricType.iconName)
                                    .font(.title2)
                                    .foregroundColor(.white)
                            }
                            
                            Text(authManager.biometricButtonTitle)
                                .font(.headline)
                                .foregroundColor(.white)
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: 50)
                        .background(Color.green)
                        .cornerRadius(10)
                    }
                    .disabled(isLoading)
                    .padding(.horizontal, 40)
                }
                
                Spacer()
            }
            .navigationBarHidden(true)
        }
        .fullScreenCover(isPresented: $showingWebLogin) {
            NavigationView {
                ZStack {
                    LoginWebView(
                        authManager: authManager,
                        isLoading: $isLoading,
                        onAuthSuccess: {
                            showingWebLogin = false
                            // Clear credentials after successful login
                            faceIDCredentials = nil
                        },
                        onAuthFailure: { error in
                            showingWebLogin = false
                            showingError = true
                            // Clear credentials after failed login
                            faceIDCredentials = nil
                        },
                        autoFillCredentials: faceIDCredentials
                    )
                    
                    if isLoading {
                        ProgressView()
                            .scaleEffect(1.5)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .background(Color.black.opacity(0.3))
                    }
                }
                .navigationBarTitleDisplayMode(.inline)
                .navigationTitle("Logowanie")
                .toolbar {
                    ToolbarItem(placement: .navigationBarLeading) {
                        Button("Anuluj") {
                            showingWebLogin = false
                        }
                    }
                }
            }
        }
    }
    
    // MARK: - Face ID Authentication
    
    @State private var faceIDCredentials: LoginCredentials?
    
    private func authenticateWithFaceID() {
        Task {
            isLoading = true
            
            // Perform Face ID authentication
            let authSuccess = await authManager.authenticateWithFaceID()
            
            guard authSuccess else {
                isLoading = false
                return
            }
            
            // Retrieve stored credentials
            guard let credentials = await authManager.getStoredCredentials() else {
                isLoading = false
                return
            }
            
            // Set credentials for auto-fill
            faceIDCredentials = credentials
            
            // Open web view with auto-fill enabled
            showingWebLogin = true
            
            // Auto-fill will be handled by the enhanced LoginWebView
        }
    }
}

struct LoginWebView: UIViewRepresentable {
    @ObservedObject var authManager: AuthenticationManager
    @Binding var isLoading: Bool
    let onAuthSuccess: () -> Void
    let onAuthFailure: (Error) -> Void
    let autoFillCredentials: LoginCredentials?
    
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = WKWebsiteDataStore.default()
        
        // JavaScript to disable autocapitalization and handle auto-fill
        let enhancedLoginScript = """
        (function() {
            function disableAutocapitalization() {
                // Set autocapitalization to none for all input elements
                var inputs = document.querySelectorAll('input, textarea');
                inputs.forEach(function(input) {
                    input.setAttribute('autocapitalize', 'none');
                    input.setAttribute('autocorrect', 'off');
                });
            }
            
            // Auto-fill login form function
            window.autoFillLoginForm = function(username, password) {
                console.log('Auto-filling login form with username:', username.substring(0, 3) + '...');
                
                // Find username field
                const usernameInput = document.getElementById('user_login') || 
                                     document.querySelector('input[name="user[login]"]') ||
                                     document.querySelector('input[type="text"]');
                
                // Find password field
                const passwordInput = document.getElementById('user_password') || 
                                     document.querySelector('input[name="user[password]"]') ||
                                     document.querySelector('input[type="password"]');
                
                if (usernameInput && passwordInput) {
                    // Fill the inputs
                    usernameInput.value = username;
                    passwordInput.value = password;
                    
                    // Trigger change events to ensure form validation
                    usernameInput.dispatchEvent(new Event('input', { bubbles: true }));
                    usernameInput.dispatchEvent(new Event('change', { bubbles: true }));
                    passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
                    passwordInput.dispatchEvent(new Event('change', { bubbles: true }));
                    
                    console.log('Form auto-filled successfully');
                    
                    // Auto-submit the form after a short delay
                    setTimeout(() => {
                        const form = document.getElementById('new_user') || 
                                    document.querySelector('form[action="/zaloguj"]') ||
                                    document.querySelector('form');
                        
                        if (form) {
                            console.log('Auto-submitting form');
                            form.submit();
                        } else {
                            console.error('Form not found for auto-submission');
                        }
                    }, 500);
                    
                    return true;
                } else {
                    console.error('Login form fields not found');
                    return false;
                }
            };
            
            // Run immediately if DOM is ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', disableAutocapitalization);
            } else {
                disableAutocapitalization();
            }
            
            // Also run when new content is added dynamically
            var observer = new MutationObserver(function(mutations) {
                mutations.forEach(function(mutation) {
                    if (mutation.type === 'childList') {
                        disableAutocapitalization();
                    }
                });
            });
            
            observer.observe(document.body, { childList: true, subtree: true });
        })();
        """
        
        let userScript = WKUserScript(source: enhancedLoginScript, injectionTime: .atDocumentEnd, forMainFrameOnly: false)
        configuration.userContentController.addUserScript(userScript)
        
        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        
        let loginURL = URL(string: "https://konto.sandbox-infakt.pl/zaloguj")!
        let request = URLRequest(url: loginURL)
        webView.load(request)
        
        return webView
    }
    
    func updateUIView(_ webView: WKWebView, context: Context) {
        // No need to reload - the coordinator handles navigation
    }
    
    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }
    
    class Coordinator: NSObject, WKNavigationDelegate {
        let parent: LoginWebView
        
        init(_ parent: LoginWebView) {
            self.parent = parent
        }
        
        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            print("Login navigation started: \(webView.url?.absoluteString ?? "unknown")")
            parent.isLoading = true
        }
        
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.isLoading = false
            
            guard let currentURL = webView.url else {
                print("No current URL available")
                return
            }
            
            print("Login navigation finished: \(currentURL.absoluteString)")
            
            // Auto-fill credentials if provided (Face ID authentication)
            if let credentials = parent.autoFillCredentials,
               currentURL.absoluteString.contains("konto.sandbox-infakt.pl") {
                
                // Wait a bit for the page to fully load
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
                    let autoFillScript = "autoFillLoginForm('\(credentials.username)', '\(credentials.password)');"
                    
                    webView.evaluateJavaScript(autoFillScript) { result, error in
                        if let error = error {
                            print("Auto-fill error: \(error)")
                        } else if let success = result as? Bool, success {
                            print("Auto-fill successful")
                        } else {
                            print("Auto-fill failed or returned false")
                        }
                    }
                }
            }
            
            // Check if we've navigated to the main app (indicating successful login)
            let urlString = currentURL.absoluteString.lowercased()
            
            if urlString.contains("front.sandbox-infakt.pl") || urlString.contains("front.infakt.pl") {
                print("Detected navigation to main app - checking authentication")
                
                Task {
                    let isAuthenticated = await parent.authManager.checkAuthenticationForURL(currentURL)
                    
                    if isAuthenticated {
                        await MainActor.run {
                            parent.authManager.isAuthenticated = true
                            parent.onAuthSuccess()
                        }
                        
                        // If this was a password login (not Face ID), save credentials
                        if parent.autoFillCredentials == nil {
                            await saveCredentialsFromForm(webView: webView)
                        }
                    } else {
                        await MainActor.run {
                            let error = AuthenticationError.unknownError("Failed to authenticate after login")
                            parent.authManager.lastError = error
                            parent.onAuthFailure(error)
                        }
                    }
                }
            }
        }
        
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            print("Login navigation failed: \(error.localizedDescription)")
            parent.isLoading = false
            
            let authError = AuthenticationError.networkError(error.localizedDescription)
            parent.authManager.lastError = authError
            parent.onAuthFailure(authError)
        }
        
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            print("Login provisional navigation failed: \(error.localizedDescription)")
            parent.isLoading = false
            
            let authError = AuthenticationError.networkError(error.localizedDescription)
            parent.authManager.lastError = authError
            parent.onAuthFailure(authError)
        }
        
        // MARK: - Credential Saving
        
        private func saveCredentialsFromForm(webView: WKWebView) async {
            let extractCredentialsScript = """
                (function() {
                    const usernameInput = document.getElementById('user_login') || 
                                         document.querySelector('input[name="user[login]"]');
                    const passwordInput = document.getElementById('user_password') || 
                                         document.querySelector('input[name="user[password]"]');
                    
                    if (usernameInput && passwordInput && usernameInput.value && passwordInput.value) {
                        return {
                            username: usernameInput.value,
                            password: passwordInput.value
                        };
                    }
                    return null;
                })();
            """
            
            webView.evaluateJavaScript(extractCredentialsScript) { [weak self] result, error in
                guard let self = self else { return }
                
                if let error = error {
                    print("Error extracting credentials: \(error)")
                    return
                }
                
                guard let credentialsDict = result as? [String: String],
                      let username = credentialsDict["username"],
                      let password = credentialsDict["password"],
                      !username.isEmpty && !password.isEmpty else {
                    print("No valid credentials found in form")
                    return
                }
                
                // Save credentials to keychain
                Task {
                    await self.parent.authManager.saveCredentials(username: username, password: password)
                }
            }
        }
    }
}

#Preview {
    LoginView(authManager: AuthenticationManager())
}
