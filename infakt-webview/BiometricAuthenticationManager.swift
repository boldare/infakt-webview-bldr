//
//  BiometricAuthenticationManager.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import Foundation
import LocalAuthentication

/// Types of biometric authentication supported
enum BiometricType {
    case none
    case touchID
    case faceID
    case opticID
    
    var displayName: String {
        switch self {
        case .none:
            return "Brak"
        case .touchID:
            return "Touch ID"
        case .faceID:
            return "Face ID"
        case .opticID:
            return "Optic ID"
        }
    }
    
    var iconName: String {
        switch self {
        case .none:
            return "lock"
        case .touchID:
            return "touchid"
        case .faceID:
            return "faceid"
        case .opticID:
            return "opticid"
        }
    }
}

/// Errors related to biometric authentication
enum BiometricAuthenticationError: Error, LocalizedError {
    case notAvailable
    case notEnrolled
    case lockout
    case authenticationFailed
    case userCancel
    case userFallback
    case systemCancel
    case passcodeNotSet
    case biometryNotAvailable
    case biometryNotEnrolled
    case biometryLockout
    case appCancel
    case invalidContext
    case notInteractive
    case unknownError(String)
    
    var errorDescription: String? {
        switch self {
        case .notAvailable:
            return "Uwierzytelnianie biometryczne nie jest dostępne"
        case .notEnrolled:
            return "Uwierzytelnianie biometryczne nie jest skonfigurowane"
        case .lockout:
            return "Uwierzytelnianie biometryczne jest zablokowane"
        case .authenticationFailed:
            return "Uwierzytelnianie biometryczne nie powiodło się"
        case .userCancel:
            return "Uwierzytelnianie zostało anulowane"
        case .userFallback:
            return "Użytkownik wybrał alternatywną metodę uwierzytelniania"
        case .systemCancel:
            return "Uwierzytelnianie zostało anulowane przez system"
        case .passcodeNotSet:
            return "Kod dostępu nie jest ustawiony"
        case .biometryNotAvailable:
            return "Uwierzytelnianie biometryczne nie jest dostępne"
        case .biometryNotEnrolled:
            return "Uwierzytelnianie biometryczne nie jest skonfigurowane"
        case .biometryLockout:
            return "Uwierzytelnianie biometryczne jest zablokowane"
        case .appCancel:
            return "Uwierzytelnianie zostało anulowane przez aplikację"
        case .invalidContext:
            return "Nieprawidłowy kontekst uwierzytelniania"
        case .notInteractive:
            return "Uwierzytelnianie wymaga interakcji z użytkownikiem"
        case .unknownError(let message):
            return "Nieznany błąd: \(message)"
        }
    }
}

/// Result of biometric authentication
enum BiometricAuthenticationResult {
    case success
    case failure(BiometricAuthenticationError)
}

/// Manager for handling biometric authentication (Face ID, Touch ID, Optic ID)
class BiometricAuthenticationManager: ObservableObject {
    private let context = LAContext()
    
    /// Gets the current biometric type available on the device
    var biometricType: BiometricType {
        guard canEvaluatePolicy() else { return .none }
        
        switch context.biometryType {
        case .none:
            return .none
        case .touchID:
            return .touchID
        case .faceID:
            return .faceID
        case .opticID:
            return .opticID
        @unknown default:
            return .none
        }
    }
    
    /// Checks if biometric authentication is available
    var isBiometricAvailable: Bool {
        return canEvaluatePolicy() && biometricType != .none
    }
    
    /// Checks if device has biometric authentication enabled
    var isBiometricEnabled: Bool {
        var error: NSError?
        let canEvaluate = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
        
        if let error = error {
            print("Biometric availability check error: \(error)")
        }
        
        return canEvaluate
    }
    
    // MARK: - Authentication Methods
    
    /// Authenticates user using biometric authentication
    /// - Parameter reason: The reason for authentication to show to user
    /// - Returns: Authentication result
    func authenticateWithBiometrics(reason: String = "Zaloguj się używając biometrii") async -> BiometricAuthenticationResult {
        guard isBiometricAvailable else {
            return .failure(.notAvailable)
        }
        
        guard isBiometricEnabled else {
            return .failure(.notEnrolled)
        }
        
        do {
            let success = try await context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason)
            
            if success {
                print("Biometric authentication successful")
                return .success
            } else {
                print("Biometric authentication failed")
                return .failure(.authenticationFailed)
            }
        } catch {
            print("Biometric authentication error: \(error)")
            return .failure(mapAuthenticationError(error))
        }
    }
    
    /// Authenticates user using device passcode as fallback
    /// - Parameter reason: The reason for authentication to show to user
    /// - Returns: Authentication result
    func authenticateWithPasscode(reason: String = "Potwierdź swoją tożsamość") async -> BiometricAuthenticationResult {
        do {
            let success = try await context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason)
            
            if success {
                print("Passcode authentication successful")
                return .success
            } else {
                print("Passcode authentication failed")
                return .failure(.authenticationFailed)
            }
        } catch {
            print("Passcode authentication error: \(error)")
            return .failure(mapAuthenticationError(error))
        }
    }
    
    /// Gets localized description for biometric authentication button
    var biometricButtonTitle: String {
        switch biometricType {
        case .faceID:
            return "Zaloguj się za pomocą Face ID"
        case .touchID:
            return "Zaloguj się za pomocą Touch ID"
        case .opticID:
            return "Zaloguj się za pomocą Optic ID"
        case .none:
            return "Uwierzytelnianie biometryczne niedostępne"
        }
    }
    
    /// Gets localized reason for biometric authentication
    var biometricReason: String {
        switch biometricType {
        case .faceID:
            return "Użyj Face ID aby zalogować się do InFakt"
        case .touchID:
            return "Użyj Touch ID aby zalogować się do InFakt"
        case .opticID:
            return "Użyj Optic ID aby zalogować się do InFakt"
        case .none:
            return "Potwierdź swoją tożsamość"
        }
    }
    
    // MARK: - Private Methods
    
    private func canEvaluatePolicy() -> Bool {
        var error: NSError?
        let canEvaluate = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
        
        if let error = error {
            print("Cannot evaluate biometric policy: \(error)")
        }
        
        return canEvaluate
    }
    
    private func mapAuthenticationError(_ error: Error) -> BiometricAuthenticationError {
        guard let laError = error as? LAError else {
            return .unknownError(error.localizedDescription)
        }
        
        switch laError.code {
        case .authenticationFailed:
            return .authenticationFailed
        case .userCancel:
            return .userCancel
        case .userFallback:
            return .userFallback
        case .systemCancel:
            return .systemCancel
        case .passcodeNotSet:
            return .passcodeNotSet
        case .biometryNotAvailable:
            return .biometryNotAvailable
        case .biometryNotEnrolled:
            return .biometryNotEnrolled
        case .biometryLockout:
            return .biometryLockout
        case .appCancel:
            return .appCancel
        case .invalidContext:
            return .invalidContext
        case .notInteractive:
            return .notInteractive
        @unknown default:
            return .unknownError(laError.localizedDescription)
        }
    }
} 