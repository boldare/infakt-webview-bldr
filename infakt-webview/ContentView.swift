//
//  ContentView.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import SwiftUI

struct ContentView: View {
    @StateObject private var authManager = AuthenticationManager()
    
    var body: some View {
        Group {
            if authManager.isAuthenticated {
                DashboardView(authManager: authManager)
            } else {
                LoginView(authManager: authManager)
            }
        }
        .onAppear {
            Task {
                await authManager.checkAuthenticationStatus()
            }
        }
        .onChange(of: authManager.isAuthenticated) { isAuthenticated in
            print("Authentication state changed: \(isAuthenticated ? "authenticated" : "not authenticated")")
        }
    }
}

#Preview {
    ContentView()
}
