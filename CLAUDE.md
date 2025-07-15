# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.


# Architecture

The website should use webviews and enchance them with native features. For login page use the `https://konto.sandbox-infakt.pl` url and for application use `https://front.sandbox-infakt.pl/faktury` for default page. The login page sets a cookie that is later used for authentication.


You are an expert iOS developer using Swift and SwiftUI. Follow these guidelines and Apple's documentation 

# Project Structure

```
infakt-webview/
├── CLAUDE.md                              # Project documentation and Claude instructions
├── infakt-webview.xcodeproj/             # Xcode project configuration
├── infakt-webview/                       # Main application source code
│   ├── infakt_webviewApp.swift           # Main app entry point with @main attribute
│   ├── ContentView.swift                 # Root view managing authentication state
│   ├── AuthenticationManager.swift       # Authentication state management using WebKit cookies
│   ├── LoginView.swift                   # Login screen with embedded WebView
│   ├── DashboardView.swift               # Main dashboard with embedded WebView
│   └── Assets.xcassets/                  # Application assets (app icons, colors)
├── infakt-webviewTests/                  # Unit tests using Swift Testing framework
└── infakt-webviewUITests/                # UI tests using XCTest
```

## Architecture Patterns

- **MVVM**: Uses `@StateObject` and `@ObservedObject` for reactive state management
- **WebView Integration**: Custom `UIViewRepresentable` wrappers for WebKit
- **Authentication Flow**: Cookie-based authentication using `WKWebsiteDataStore`
- **Navigation Management**: `WKNavigationDelegate` for handling web navigation events

# Code Structure

- Use Swift's latest features and protocol-oriented programming
- Prefer value types (structs) over classes
- Use MVVM architecture with SwiftUI
- Follow Apple's Human Interface Guidelines

# Naming

- camelCase for vars/funcs, PascalCase for types
- Verbs for methods (fetchData)
- Boolean: use is/has/should prefixes
- Clear, descriptive names following Apple style


# Swift Best Practices

- Strong type system, proper optionals
- async/await for concurrency
- Result type for errors
- @Published, @StateObject for state
- Prefer let over var
- Protocol extensions for shared code


# UI Development

- SwiftUI first, UIKit when needed
- SF Symbols for icons
- Support dark mode, dynamic type
- SafeArea and GeometryReader for layout
- Handle all screen sizes and orientations
- Implement proper keyboard handling


# Performance

- Lazy load views and images
- Optimize network requests
- Background task handling
- Proper state management
- Memory management


# Data & State

- CoreData for complex models
- UserDefaults for preferences
- Combine for reactive code
- Clean data flow architecture
- Proper dependency injection
- Handle state restoration


# Security

- Encrypt sensitive data
- Use Keychain securely
- Certificate pinning
- Biometric auth when needed
- App Transport Security
- Input validation


# Testing & Quality

- XCTest for unit tests of complex logic
- XCUITest for UI tests of complex features

# Development Environment

- Use iPhone 16 simulator
