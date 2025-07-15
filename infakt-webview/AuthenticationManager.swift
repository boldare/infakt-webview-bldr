//
//  AuthenticationManager.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import Foundation
import WebKit

enum AuthenticationError: Error, LocalizedError {
    case networkError(String)
    case cookieError(String)
    case unknownError(String)
    case biometricError(String)
    case credentialError(String)
    
    var errorDescription: String? {
        switch self {
        case .networkError(let message):
            return "Network error: \(message)"
        case .cookieError(let message):
            return "Cookie error: \(message)"
        case .unknownError(let message):
            return "Unknown error: \(message)"
        case .biometricError(let message):
            return "Biometric error: \(message)"
        case .credentialError(let message):
            return "Credential error: \(message)"
        }
    }
}

@MainActor
class AuthenticationManager: ObservableObject {
    @Published var isAuthenticated = false
    @Published var isCheckingAuth = false
    @Published var lastError: AuthenticationError?
    @Published var hasSavedCredentials = false
    
    private let cookieStore = WKWebsiteDataStore.default().httpCookieStore
    private let keychainService = KeychainService()
    private let biometricManager = BiometricAuthenticationManager()
    
    init() {
        print("AuthenticationManager initialized")
        checkForSavedCredentials()
    }
    
    func checkAuthenticationStatus() async {
        guard !isCheckingAuth else { return }
        
        isCheckingAuth = true
        lastError = nil
        
        defer { isCheckingAuth = false }
        
        print("Checking authentication status...")
        
        do {
            let cookies = await getCookies()
            let authState = await determineAuthState(cookies: cookies)
            
            isAuthenticated = authState
            
            print("Authentication status: \(authState ? "authenticated" : "not authenticated")")
            print("Found \(cookies.count) total cookies")
            
        } catch {
            print("Error checking authentication: \(error)")
            lastError = .unknownError(error.localizedDescription)
            isAuthenticated = false
        }
    }
    
    func checkAuthenticationForURL(_ url: URL) async -> Bool {
        do {
            let urlString = url.absoluteString.lowercased()
            
            // If we're on the login page, user is not authenticated
            if urlString.contains("konto.sandbox-infakt.pl") || urlString.contains("konto.infakt.pl") {
                print("On login page - not authenticated")
                return false
            }
            
            // If we're on the main app domain, check for authentication
            if urlString.contains("front.sandbox-infakt.pl") || urlString.contains("front.infakt.pl") {
                let cookies = await getCookies()
                let authState = await determineAuthState(cookies: cookies)
                print("On main app domain - authentication state: \(authState)")
                return authState
            }
            
            // For other URLs, maintain current state
            return isAuthenticated
            
        } catch {
            print("Error checking authentication for URL: \(error)")
            lastError = .unknownError(error.localizedDescription)
            return false
        }
    }
    
    private func determineAuthState(cookies: [HTTPCookie]) async -> Bool {
        // Look for authentication cookies from infakt domains
        let authCookies = cookies.filter { cookie in
            let domain = cookie.domain.lowercased()
            return (domain.contains("infakt.pl") || domain.contains("sandbox-infakt.pl")) &&
                   !cookie.value.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        }
        
        // Print cookie information for debugging
        print("Authentication cookies found: \(authCookies.count)")
        for cookie in authCookies {
            print("Cookie: \(cookie.name) = \(cookie.value.prefix(10))... (domain: \(cookie.domain))")
        }
        
        return !authCookies.isEmpty
    }
    
    func logout() async {
        print("Logging out...")
        
        lastError = nil
        isAuthenticated = false
        
        do {
            await clearAllCookies()
            print("Logout completed successfully")
        } catch {
            print("Error during logout: \(error)")
            lastError = .cookieError(error.localizedDescription)
        }
    }
    
    func clearError() {
        lastError = nil
    }
    
    private func clearAllCookies() async {
        let cookies = await getCookies()
        
        for cookie in cookies {
            await deleteCookie(cookie)
        }
        
        print("Cleared \(cookies.count) cookies")
    }
    
    private func deleteCookie(_ cookie: HTTPCookie) async {
        await withCheckedContinuation { continuation in
            cookieStore.delete(cookie) {
                continuation.resume()
            }
        }
    }
    
    private func getCookies() async -> [HTTPCookie] {
        return await withCheckedContinuation { continuation in
            cookieStore.getAllCookies { cookies in
                continuation.resume(returning: cookies)
            }
        }
    }
    
    // MARK: - Face ID Authentication
    
    /// Checks if Face ID is available on the device
    var isFaceIDAvailable: Bool {
        return biometricManager.isBiometricAvailable
    }
    
    /// Gets the biometric type (Face ID, Touch ID, etc.)
    var biometricType: BiometricType {
        return biometricManager.biometricType
    }
    
    /// Gets the localized button title for biometric authentication
    var biometricButtonTitle: String {
        return biometricManager.biometricButtonTitle
    }
    
    /// Authenticates using Face ID and retrieves stored credentials
    func authenticateWithFaceID() async -> Bool {
        guard isFaceIDAvailable else {
            lastError = .biometricError("Face ID is not available")
            return false
        }
        
        // Perform biometric authentication
        let authResult = await biometricManager.authenticateWithBiometrics(reason: biometricManager.biometricReason)
        
        switch authResult {
        case .success:
            return true
        case .failure(let error):
            lastError = .biometricError(error.localizedDescription)
            return false
        }
    }
    
    /// Retrieves stored credentials from keychain
    func getStoredCredentials() async -> LoginCredentials? {
        do {
            let credentials = try keychainService.retrieveCredentials()
            return credentials
        } catch {
            if let credError = error as? CredentialError {
                lastError = .credentialError(credError.localizedDescription)
            } else {
                lastError = .credentialError(error.localizedDescription)
            }
            return nil
        }
    }
    
    /// Saves credentials to keychain after successful password login
    func saveCredentials(username: String, password: String) async {
        do {
            let credentials = LoginCredentials(username: username, password: password)
            try keychainService.storeCredentials(credentials)
            hasSavedCredentials = true
            print("Credentials saved successfully")
        } catch {
            if let credError = error as? CredentialError {
                lastError = .credentialError(credError.localizedDescription)
            } else {
                lastError = .credentialError(error.localizedDescription)
            }
        }
    }
    
    /// Deletes stored credentials from keychain
    func deleteStoredCredentials() async {
        do {
            try keychainService.deleteCredentials()
            hasSavedCredentials = false
            print("Stored credentials deleted")
        } catch {
            if let credError = error as? CredentialError {
                lastError = .credentialError(credError.localizedDescription)
            } else {
                lastError = .credentialError(error.localizedDescription)
            }
        }
    }
    
    /// Checks if credentials are stored in keychain
    private func checkForSavedCredentials() {
        hasSavedCredentials = keychainService.hasStoredCredentials()
        print("Has saved credentials: \(hasSavedCredentials)")
    }
}