//
//  DashboardView.swift
//  infakt-webview
//
//  Created by Michał Czmiel on 14/07/2025.
//

import SwiftUI
import WebKit
import UniformTypeIdentifiers

extension Notification.Name {
    static let triggerProfileScreen = Notification.Name("triggerProfileScreen")
}

struct DashboardView: View {
    @ObservedObject var authManager: AuthenticationManager
    @State private var isLoading = true
    @State private var selectedNavigationItem: NavigationItem = .przychody
    @State private var currentURL = URL(string: "https://front.sandbox-infakt.pl/faktury")!
    
    var body: some View {
        NavigationView {
            VStack(spacing: 0) {
                ZStack {
                    DashboardWebView(
                        url: currentURL,
                        isLoading: $isLoading,
                        authManager: authManager
                    )
                }
                
                BottomNavigationView(
                    selectedItem: $selectedNavigationItem,
                    onNavigate: { urlString in
                        navigateToURL(urlString)
                    }
                )
            }
        }
    }
    
    private func navigateToURL(_ urlString: String) {
        if urlString == "PROFIL_TRIGGER" {
            // Trigger profile screen by clicking the account button
            triggerProfileScreen()
        } else if urlString == "LOGOUT_TRIGGER" {
            // Handle logout by calling AuthenticationManager's logout method
            Task {
                await authManager.logout()
            }
        } else if urlString.hasPrefix("http") {
            // External URL
            currentURL = URL(string: urlString)!
        } else {
            // Internal path
            currentURL = URL(string: "https://front.sandbox-infakt.pl\(urlString)")!
        }
    }
    
    private func triggerProfileScreen() {
        // This will be handled by the WebView coordinator
        NotificationCenter.default.post(name: .triggerProfileScreen, object: nil)
    }
}

struct DashboardWebView: UIViewRepresentable {
    let url: URL
    @Binding var isLoading: Bool
    @ObservedObject var authManager: AuthenticationManager
    @State private var isRefreshing = false
    
    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = WKWebsiteDataStore.default()
        
        // Add message handler for calendar events
        configuration.userContentController.add(context.coordinator, name: "nativeCalendar")
        
        // Add message handler for file picker
        configuration.userContentController.add(context.coordinator, name: "nativeFilePicker")
        
        // Add user script to hide navigation and intercept calendar inputs
        let hideNavigationScript = """
            function hideNavigation() {
                // Hide the main navigation header
                const header = document.querySelector('header.app-header');
                if (header) {
                    header.style.display = 'none';
                }
                
                // Hide the navigation elements
                const nav = document.querySelector('nav.app-header__nav');
                if (nav) {
                    nav.style.display = 'none';
                }
                
                // Hide the user navigation section
                const userNav = document.querySelector('.user-nav-section');
                if (userNav) {
                    userNav.style.display = 'none';
                }
                
                // Hide the mobile navigation section
                const mobileNav = document.querySelector('.mobile-nav-section');
                if (mobileNav) {
                    mobileNav.style.display = 'none';
                }
                
                // Hide the trial bar
                const trialBar = document.querySelector('.trial-bar');
                if (trialBar) {
                    trialBar.style.display = 'none';
                }
                
                // Hide the entire data-testid="header"
                const headerTestId = document.querySelector('[data-testid="header"]');
                if (headerTestId) {
                    headerTestId.style.display = 'none';
                }
            }
            
            function interceptCalendarInputs() {
                // Find all date inputs
                const dateInputs = document.querySelectorAll('input[type="date"]');
                
                dateInputs.forEach(input => {
                    if (!input.hasAttribute('data-native-calendar-handled')) {
                        input.setAttribute('data-native-calendar-handled', 'true');
                        
                        // Generate a unique ID if the input doesn't have one
                        let inputId = input.id;
                        if (!inputId) {
                            inputId = 'date-input-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
                            input.id = inputId;
                        }
                        
                        // Store the input ID as a data attribute for easier lookup
                        input.setAttribute('data-native-input-id', inputId);
                        
                        // Store original value
                        const originalValue = input.value;
                        
                        // Add event listener for focus
                        input.addEventListener('focus', function(e) {
                            e.preventDefault();
                            input.blur();
                            
                            // Send message to native side
                            if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.nativeCalendar) {
                                try {
                                    window.webkit.messageHandlers.nativeCalendar.postMessage({
                                        type: 'showCalendar',
                                        inputId: inputId,
                                        currentValue: input.value || '',
                                        name: input.name || ''
                                    });
                                } catch (error) {
                                    console.error('Error sending calendar message:', error);
                                }
                            }
                        });
                        
                        // Add event listener for click
                        input.addEventListener('click', function(e) {
                            e.preventDefault();
                            
                            // Send message to native side
                            if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.nativeCalendar) {
                                try {
                                    window.webkit.messageHandlers.nativeCalendar.postMessage({
                                        type: 'showCalendar',
                                        inputId: inputId,
                                        currentValue: input.value || '',
                                        name: input.name || ''
                                    });
                                } catch (error) {
                                    console.error('Error sending calendar message:', error);
                                }
                            }
                        });
                    }
                });
            }
            
            function interceptFileInputs() {
                // Find all file inputs
                const fileInputs = document.querySelectorAll('input[type="file"]');
                
                fileInputs.forEach(input => {
                    if (!input.hasAttribute('data-native-file-handled')) {
                        input.setAttribute('data-native-file-handled', 'true');
                        
                        // Create a hidden overlay div to capture clicks
                        const overlay = document.createElement('div');
                        overlay.style.position = 'absolute';
                        overlay.style.top = '0';
                        overlay.style.left = '0';
                        overlay.style.width = '100%';
                        overlay.style.height = '100%';
                        overlay.style.backgroundColor = 'transparent';
                        overlay.style.cursor = 'pointer';
                        overlay.style.zIndex = '9999';
                        
                        // Position the parent relatively if not already
                        const parent = input.parentElement;
                        if (parent && window.getComputedStyle(parent).position === 'static') {
                            parent.style.position = 'relative';
                        }
                        
                        // Add click handler to overlay
                        overlay.addEventListener('click', function(e) {
                            e.preventDefault();
                            e.stopPropagation();
                            
                            // Get file input attributes
                            const accept = input.accept || '';
                            const multiple = input.multiple || false;
                            const inputId = input.id || 'file-input-' + Date.now();
                            const inputName = input.name || '';
                            
                            // Send message to native side
                            window.webkit.messageHandlers.nativeFilePicker.postMessage({
                                type: 'showFilePicker',
                                inputId: inputId,
                                accept: accept,
                                multiple: multiple,
                                name: inputName
                            });
                        });
                        
                        // Insert overlay after the input
                        if (parent) {
                            parent.appendChild(overlay);
                        }
                        
                        // Hide the original input
                        input.style.opacity = '0';
                        input.style.pointerEvents = 'none';
                        
                        // Store reference to overlay for cleanup
                        input.setAttribute('data-overlay-id', 'overlay-' + Date.now());
                    }
                });
            }
            
            // Function to click the account button programmatically
            window.clickAccountButton = function() {
                console.log('clickAccountButton called');
                
                // First, let's un-hide the navigation temporarily to find the account button
                const header = document.querySelector('header.app-header');
                const nav = document.querySelector('nav.app-header__nav');
                const userNav = document.querySelector('.user-nav-section');
                const mobileNav = document.querySelector('.mobile-nav-section');
                const trialBar = document.querySelector('.trial-bar');
                const headerTestId = document.querySelector('[data-testid="header"]');
                
                // Store original display styles
                const originalStyles = {};
                if (header) originalStyles.header = header.style.display;
                if (nav) originalStyles.nav = nav.style.display;
                if (userNav) originalStyles.userNav = userNav.style.display;
                if (mobileNav) originalStyles.mobileNav = mobileNav.style.display;
                if (trialBar) originalStyles.trialBar = trialBar.style.display;
                if (headerTestId) originalStyles.headerTestId = headerTestId.style.display;
                
                // Temporarily show navigation
                if (header) header.style.display = '';
                if (nav) nav.style.display = '';
                if (userNav) userNav.style.display = '';
                if (mobileNav) mobileNav.style.display = '';
                if (trialBar) trialBar.style.display = '';
                if (headerTestId) headerTestId.style.display = '';
                
                // Wait a moment for the elements to become visible
                setTimeout(() => {
                    let buttonFound = false;
                    
                    // Strategy 1: Look for button in mobile-nav-section with specific text
                    const mobileNavSection = document.querySelector('.mobile-nav-section');
                    if (mobileNavSection) {
                        const buttons = mobileNavSection.querySelectorAll('button[type="button"]');
                        console.log('Found', buttons.length, 'buttons in mobile-nav-section');
                        
                        for (const button of buttons) {
                            const text = button.textContent || button.innerText || '';
                            console.log('Button text:', text.substring(0, 100));
                            
                            if (text.includes('Twoje konto:') || text.includes('@')) {
                                console.log('Found account button by text content');
                                button.click();
                                buttonFound = true;
                                break;
                            }
                        }
                    }
                    
                    // Strategy 2: Look for button with specific classes and text
                    if (!buttonFound) {
                        const buttons = document.querySelectorAll('button[type="button"]');
                        console.log('Trying all buttons:', buttons.length);
                        
                        for (const button of buttons) {
                            const text = button.textContent || button.innerText || '';
                            
                            // Check for specific classes and text patterns
                            if (button.classList.contains('cursor-pointer') && 
                                button.classList.contains('rounded-2xl') && 
                                text.includes('Twoje konto:')) {
                                console.log('Found account button by class and text');
                                button.click();
                                buttonFound = true;
                                break;
                            }
                        }
                    }
                    
                    // Strategy 3: Look for button with email pattern
                    if (!buttonFound) {
                        const buttons = document.querySelectorAll('button');
                        console.log('Trying all buttons for email pattern');
                        
                        for (const button of buttons) {
                            const text = button.textContent || button.innerText || '';
                            
                            // Check for email pattern
                            if (text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/)) {
                                console.log('Found button with email pattern');
                                button.click();
                                buttonFound = true;
                                break;
                            }
                        }
                    }
                    
                    // Strategy 4: Look for specific button structure
                    if (!buttonFound) {
                        // Try to find button that contains a span with "Twoje konto:" text
                        const spans = document.querySelectorAll('span');
                        for (const span of spans) {
                            if (span.textContent && span.textContent.includes('Twoje konto:')) {
                                // Walk up the DOM to find the button
                                let element = span;
                                while (element && element.tagName !== 'BUTTON') {
                                    element = element.parentElement;
                                }
                                if (element && element.tagName === 'BUTTON') {
                                    console.log('Found button through span traversal');
                                    element.click();
                                    buttonFound = true;
                                    break;
                                }
                            }
                        }
                    }
                    
                    // Restore original display styles after a short delay
                    setTimeout(() => {
                        if (header) header.style.display = originalStyles.header || 'none';
                        if (nav) nav.style.display = originalStyles.nav || 'none';
                        if (userNav) userNav.style.display = originalStyles.userNav || 'none';
                        if (mobileNav) mobileNav.style.display = originalStyles.mobileNav || 'none';
                        if (trialBar) trialBar.style.display = originalStyles.trialBar || 'none';
                        if (headerTestId) headerTestId.style.display = originalStyles.headerTestId || 'none';
                    }, 100);
                    
                    console.log('Button found:', buttonFound);
                    return buttonFound;
                }, 100);
                
                return true;
            };
            
            // Function to update date input value from native
            window.updateDateInput = function(inputId, dateValue) {
                console.log('Updating date input:', inputId, 'with value:', dateValue);
                
                // Try multiple ways to find the input
                let input = document.getElementById(inputId) || 
                           document.querySelector('[data-native-input-id="' + inputId + '"]') ||
                           document.querySelector('[data-input-id="' + inputId + '"]');
                
                if (input) {
                    console.log('Found input element, updating value');
                    input.value = dateValue;
                    
                    // Trigger change event
                    const changeEvent = new Event('change', { bubbles: true });
                    input.dispatchEvent(changeEvent);
                    
                    // Trigger input event
                    const inputEvent = new Event('input', { bubbles: true });
                    input.dispatchEvent(inputEvent);
                    
                    // Also trigger blur and focus to ensure form validation
                    input.blur();
                    input.focus();
                    input.blur();
                    
                    console.log('Date input updated successfully');
                } else {
                    console.error('Could not find input element with ID:', inputId);
                    // Try to find any date input as fallback
                    const dateInputs = document.querySelectorAll('input[type="date"]');
                    console.log('Available date inputs:', dateInputs.length);
                    for (let i = 0; i < dateInputs.length; i++) {
                        console.log('Date input', i, 'ID:', dateInputs[i].id, 'data-native-input-id:', dateInputs[i].getAttribute('data-native-input-id'));
                    }
                }
            };
            
            // Function to update file input with selected files from native
            window.updateFileInput = function(inputId, fileData) {
                const input = document.getElementById(inputId) || 
                             document.querySelector('[name="' + inputId + '"]');
                if (input) {
                    try {
                        // Create a DataTransfer object to hold the files
                        const dataTransfer = new DataTransfer();
                        
                        // Process each file from native
                        fileData.forEach(file => {
                            // Create a File object from the data
                            const blob = new Blob([Uint8Array.from(atob(file.data), c => c.charCodeAt(0))], {
                                type: file.mimeType
                            });
                            const fileObj = new File([blob], file.name, {
                                type: file.mimeType,
                                lastModified: Date.now()
                            });
                            dataTransfer.items.add(fileObj);
                        });
                        
                        // Assign the files to the input
                        input.files = dataTransfer.files;
                        
                        // Trigger change event
                        const event = new Event('change', { bubbles: true });
                        input.dispatchEvent(event);
                        
                        console.log('File input updated with', fileData.length, 'files');
                    } catch (error) {
                        console.error('Error updating file input:', error);
                    }
                }
            };
            
            // Run immediately and after DOM changes
            hideNavigation();
            interceptCalendarInputs();
            interceptFileInputs();
            
            // Use MutationObserver to hide navigation and intercept new inputs
            const observer = new MutationObserver(function(mutations) {
                hideNavigation();
                interceptCalendarInputs();
                interceptFileInputs();
            });
            
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });
            
            // Also run after a short delay to catch late-loaded content
            setTimeout(() => {
                hideNavigation();
                interceptCalendarInputs();
                interceptFileInputs();
            }, 500);
            setTimeout(() => {
                hideNavigation();
                interceptCalendarInputs();
                interceptFileInputs();
            }, 1000);
            setTimeout(() => {
                hideNavigation();
                interceptCalendarInputs();
                interceptFileInputs();
            }, 2000);
        """
        
        let userScript = WKUserScript(source: hideNavigationScript, injectionTime: .atDocumentEnd, forMainFrameOnly: false)
        configuration.userContentController.addUserScript(userScript)
        
        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        
        // Add pull to refresh functionality
        let refreshControl = UIRefreshControl()
        refreshControl.addTarget(context.coordinator, action: #selector(context.coordinator.handleRefresh), for: .valueChanged)
        refreshControl.tintColor = .systemBlue
        refreshControl.attributedTitle = NSAttributedString(string: "Odśwież stronę", attributes: [.foregroundColor: UIColor.systemBlue])
        webView.scrollView.addSubview(refreshControl)
        webView.scrollView.bounces = true
        
        // Store refresh control in coordinator
        context.coordinator.refreshControl = refreshControl
        
        let request = URLRequest(url: url)
        webView.load(request)
        
        return webView
    }
    
    func updateUIView(_ webView: WKWebView, context: Context) {
        // Only load if the current URL is different from the desired URL
        if webView.url != url {
            let request = URLRequest(url: url)
            webView.load(request)
        }
        
        // Re-inject the navigation hiding script after navigation
        let hideNavigationScript = """
            function hideNavigation() {
                const header = document.querySelector('header.app-header');
                if (header) header.style.display = 'none';
                
                const nav = document.querySelector('nav.app-header__nav');
                if (nav) nav.style.display = 'none';
                
                const userNav = document.querySelector('.user-nav-section');
                if (userNav) userNav.style.display = 'none';
                
                const mobileNav = document.querySelector('.mobile-nav-section');
                if (mobileNav) mobileNav.style.display = 'none';
                
                const trialBar = document.querySelector('.trial-bar');
                if (trialBar) trialBar.style.display = 'none';
                
                const headerTestId = document.querySelector('[data-testid="header"]');
                if (headerTestId) headerTestId.style.display = 'none';
            }
            hideNavigation();
        """
        
        webView.evaluateJavaScript(hideNavigationScript) { _, _ in }
    }
    
    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }
    
    class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        let parent: DashboardWebView
        private var currentInputId: String?
        private var currentFileInputId: String?
        private weak var currentWebView: WKWebView?
        private var notificationObserver: NSObjectProtocol?
        var refreshControl: UIRefreshControl?
        private var currentDatePicker: UIDatePicker?
        
        init(_ parent: DashboardWebView) {
            self.parent = parent
            super.init()
            setupNotificationObserver()
        }
        
        deinit {
            if let observer = notificationObserver {
                NotificationCenter.default.removeObserver(observer)
            }
        }
        
        private func setupNotificationObserver() {
            notificationObserver = NotificationCenter.default.addObserver(
                forName: .triggerProfileScreen,
                object: nil,
                queue: .main
            ) { [weak self] _ in
                self?.triggerProfileScreenClick()
            }
        }
        
        private func triggerProfileScreenClick() {
            guard let webView = currentWebView else { 
                print("No web view available for profile screen trigger")
                return 
            }
            
            print("Triggering profile screen click...")
            
            let script = """
                console.log('About to call clickAccountButton');
                const result = window.clickAccountButton();
                console.log('clickAccountButton result:', result);
                result;
            """
            
            webView.evaluateJavaScript(script) { result, error in
                if let error = error {
                    print("Error executing account button click script: \(error)")
                } else {
                    print("Account button script executed, result: \(String(describing: result))")
                }
            }
        }
        
        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            parent.isLoading = true
            // If refresh control is refreshing, we're handling a manual refresh
            if refreshControl?.isRefreshing == true {
                print("Pull to refresh initiated")
            }
        }
        
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.isLoading = false
            currentWebView = webView
            
            // Stop refresh control animation
            refreshControl?.endRefreshing()
            
            // Check for logout by examining the current URL
            if let currentURL = webView.url {
                checkForLogout(url: currentURL)
            }
            
            // Also check for logout by examining DOM elements
            checkForLogoutInDOM(webView: webView)
            
            // Hide navigation after page loads
            let hideNavigationScript = """
                function hideNavigation() {
                    const header = document.querySelector('header.app-header');
                    if (header) header.style.display = 'none';
                    
                    const nav = document.querySelector('nav.app-header__nav');
                    if (nav) nav.style.display = 'none';
                    
                    const userNav = document.querySelector('.user-nav-section');
                    if (userNav) userNav.style.display = 'none';
                    
                    const mobileNav = document.querySelector('.mobile-nav-section');
                    if (mobileNav) mobileNav.style.display = 'none';
                    
                    const trialBar = document.querySelector('.trial-bar');
                    if (trialBar) trialBar.style.display = 'none';
                    
                    const headerTestId = document.querySelector('[data-testid="header"]');
                    if (headerTestId) headerTestId.style.display = 'none';
                }
                hideNavigation();
                setTimeout(hideNavigation, 100);
                setTimeout(hideNavigation, 500);
            """
            
            webView.evaluateJavaScript(hideNavigationScript) { _, _ in }
        }
        
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            parent.isLoading = false
            // Stop refresh control animation on error
            refreshControl?.endRefreshing()
        }
        
        // MARK: - WKScriptMessageHandler
        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let messageBody = message.body as? [String: Any] else {
                return
            }
            
            switch message.name {
            case "nativeCalendar":
                handleCalendarMessage(messageBody)
            case "nativeFilePicker":
                handleFilePickerMessage(messageBody)
            default:
                break
            }
        }
        
        private func handleCalendarMessage(_ messageBody: [String: Any]) {
            print("Received calendar message: \(messageBody)")
            
            guard let type = messageBody["type"] as? String,
                  type == "showCalendar" else {
                print("Error: Invalid calendar message type")
                return
            }
            
            let inputId = messageBody["inputId"] as? String ?? ""
            let currentValue = messageBody["currentValue"] as? String ?? ""
            
            print("Processing calendar request for input: \(inputId), current value: \(currentValue)")
            
            currentInputId = inputId
            showNativeCalendarPicker(currentValue: currentValue)
        }
        
        private func handleFilePickerMessage(_ messageBody: [String: Any]) {
            guard let type = messageBody["type"] as? String,
                  type == "showFilePicker" else {
                return
            }
            
            let inputId = messageBody["inputId"] as? String ?? ""
            let accept = messageBody["accept"] as? String ?? ""
            let multiple = messageBody["multiple"] as? Bool ?? false
            
            currentFileInputId = inputId
            showNativeFilePicker(accept: accept, multiple: multiple)
        }
        
        private func showNativeCalendarPicker(currentValue: String) {
            DispatchQueue.main.async { [weak self] in
                guard let self = self else { return }
                
                // Get the root view controller
                guard let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
                      let window = windowScene.windows.first,
                      let rootViewController = window.rootViewController else {
                    print("Error: Could not find root view controller for calendar picker")
                    return
                }
                
                // Find the top-most view controller
                var topViewController = rootViewController
                while let presentedViewController = topViewController.presentedViewController {
                    topViewController = presentedViewController
                }
                
                // Create a custom view controller for the date picker
                let datePickerViewController = UIViewController()
                datePickerViewController.modalPresentationStyle = .pageSheet
                
                // Create date picker
                let datePicker = UIDatePicker()
                datePicker.datePickerMode = .date
                datePicker.preferredDatePickerStyle = .wheels
                datePicker.translatesAutoresizingMaskIntoConstraints = false
                
                // Set current date if provided
                if !currentValue.isEmpty {
                    let formatter = DateFormatter()
                    formatter.dateFormat = "yyyy-MM-dd"
                    if let date = formatter.date(from: currentValue) {
                        datePicker.date = date
                    }
                }
                
                // Create navigation controller
                let navController = UINavigationController(rootViewController: datePickerViewController)
                
                // Setup navigation items
                datePickerViewController.navigationItem.title = "Wybierz datę"
                datePickerViewController.navigationItem.leftBarButtonItem = UIBarButtonItem(
                    barButtonSystemItem: .cancel,
                    target: self,
                    action: #selector(self.cancelDatePicker)
                )
                datePickerViewController.navigationItem.rightBarButtonItem = UIBarButtonItem(
                    barButtonSystemItem: .done,
                    target: self,
                    action: #selector(self.confirmDatePicker)
                )
                
                // Add date picker to view
                datePickerViewController.view.addSubview(datePicker)
                datePickerViewController.view.backgroundColor = .systemBackground
                
                // Setup constraints
                NSLayoutConstraint.activate([
                    datePicker.centerXAnchor.constraint(equalTo: datePickerViewController.view.centerXAnchor),
                    datePicker.centerYAnchor.constraint(equalTo: datePickerViewController.view.centerYAnchor),
                    datePicker.leadingAnchor.constraint(greaterThanOrEqualTo: datePickerViewController.view.leadingAnchor, constant: 20),
                    datePicker.trailingAnchor.constraint(lessThanOrEqualTo: datePickerViewController.view.trailingAnchor, constant: -20)
                ])
                
                // Store the date picker reference
                self.currentDatePicker = datePicker
                
                // For iPad support
                if let popover = navController.popoverPresentationController {
                    popover.sourceView = topViewController.view
                    popover.sourceRect = CGRect(x: topViewController.view.bounds.midX, y: topViewController.view.bounds.midY, width: 0, height: 0)
                    popover.permittedArrowDirections = []
                }
                
                topViewController.present(navController, animated: true)
            }
        }
        
        @objc private func cancelDatePicker() {
            currentInputId = nil
            currentDatePicker = nil
            
            // Dismiss the picker
            if let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
               let window = windowScene.windows.first,
               let rootViewController = window.rootViewController {
                
                var topViewController = rootViewController
                while let presentedViewController = topViewController.presentedViewController {
                    topViewController = presentedViewController
                }
                
                topViewController.dismiss(animated: true)
            }
        }
        
        @objc private func confirmDatePicker() {
            guard let datePicker = currentDatePicker else { return }
            
            handleDateSelection(datePicker.date)
            
            // Dismiss the picker
            if let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
               let window = windowScene.windows.first,
               let rootViewController = window.rootViewController {
                
                var topViewController = rootViewController
                while let presentedViewController = topViewController.presentedViewController {
                    topViewController = presentedViewController
                }
                
                topViewController.dismiss(animated: true)
            }
        }
        
        private func showNativeFilePicker(accept: String, multiple: Bool) {
            DispatchQueue.main.async { [weak self] in
                guard let self = self else { return }
                
                // Get the root view controller
                guard let windowScene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
                      let window = windowScene.windows.first,
                      let rootViewController = window.rootViewController else {
                    return
                }
                
                // Find the top-most view controller
                var topViewController = rootViewController
                while let presentedViewController = topViewController.presentedViewController {
                    topViewController = presentedViewController
                }
                
                // Parse accept types
                let documentTypes = self.parseAcceptTypes(accept)
                
                // Create document picker
                let documentPicker = UIDocumentPickerViewController(forOpeningContentTypes: documentTypes)
                documentPicker.delegate = self
                documentPicker.allowsMultipleSelection = multiple
                documentPicker.modalPresentationStyle = .formSheet
                
                // Configure appearance
                if let navigationController = documentPicker.navigationController {
                    navigationController.navigationBar.tintColor = .systemBlue
                }
                
                topViewController.present(documentPicker, animated: true)
            }
        }
        
        private func parseAcceptTypes(_ accept: String) -> [UTType] {
            var types: [UTType] = []
            
            if accept.isEmpty {
                // Default to common file types
                types = [.data, .image, .pdf, .text, .audio, .video]
            } else {
                let acceptTypes = accept.split(separator: ",").map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
                
                for acceptType in acceptTypes {
                    if acceptType.starts(with: ".") {
                        // File extension
                        let ext = String(acceptType.dropFirst())
                        if let utType = UTType(filenameExtension: ext) {
                            types.append(utType)
                        }
                    } else if acceptType.contains("/") {
                        // MIME type
                        if let utType = UTType(mimeType: acceptType) {
                            types.append(utType)
                        }
                    } else {
                        // Handle common patterns
                        switch acceptType.lowercased() {
                        case "image/*":
                            types.append(.image)
                        case "video/*":
                            types.append(.video)
                        case "audio/*":
                            types.append(.audio)
                        case "application/pdf":
                            types.append(.pdf)
                        case "text/*":
                            types.append(.text)
                        default:
                            break
                        }
                    }
                }
            }
            
            return types.isEmpty ? [.data] : types
        }
        
        private func handleDateSelection(_ date: Date) {
            guard let inputId = currentInputId,
                  let webView = currentWebView else {
                print("Error: Missing inputId or webView for date selection")
                return
            }
            
            let formatter = DateFormatter()
            formatter.dateFormat = "yyyy-MM-dd"
            let dateString = formatter.string(from: date)
            
            print("Handling date selection: \(dateString) for input: \(inputId)")
            
            // Update the web input with the selected date
            let script = "updateDateInput('\(inputId)', '\(dateString)');"
            webView.evaluateJavaScript(script) { result, error in
                if let error = error {
                    print("Error updating date input: \(error)")
                } else {
                    print("Date input update script executed successfully")
                }
            }
            
            currentInputId = nil
            currentDatePicker = nil
        }
        
        private func handleFileSelection(_ urls: [URL]) {
            guard let inputId = currentFileInputId,
                  let webView = currentWebView else {
                return
            }
            
            var fileDataArray: [[String: Any]] = []
            
            for url in urls {
                do {
                    let fileData = try Data(contentsOf: url)
                    let base64String = fileData.base64EncodedString()
                    
                    // Get file info
                    let fileName = url.lastPathComponent
                    let mimeType = self.getMimeType(for: url)
                    
                    let fileInfo: [String: Any] = [
                        "name": fileName,
                        "data": base64String,
                        "mimeType": mimeType,
                        "size": fileData.count
                    ]
                    
                    fileDataArray.append(fileInfo)
                } catch {
                    print("Error reading file \(url.lastPathComponent): \(error)")
                }
            }
            
            // Convert to JSON string
            do {
                let jsonData = try JSONSerialization.data(withJSONObject: fileDataArray)
                let jsonString = String(data: jsonData, encoding: .utf8) ?? "[]"
                
                // Update the web input with the selected files
                let script = "updateFileInput('\(inputId)', \(jsonString));"
                webView.evaluateJavaScript(script) { _, error in
                    if let error = error {
                        print("Error updating file input: \(error)")
                    } else {
                        print("Successfully updated file input with \(fileDataArray.count) files")
                    }
                }
            } catch {
                print("Error serializing file data: \(error)")
            }
            
            currentFileInputId = nil
        }
        
        private func getMimeType(for url: URL) -> String {
            let pathExtension = url.pathExtension.lowercased()
            
            switch pathExtension {
            case "pdf":
                return "application/pdf"
            case "jpg", "jpeg":
                return "image/jpeg"
            case "png":
                return "image/png"
            case "gif":
                return "image/gif"
            case "txt":
                return "text/plain"
            case "doc":
                return "application/msword"
            case "docx":
                return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            case "xls":
                return "application/vnd.ms-excel"
            case "xlsx":
                return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            case "zip":
                return "application/zip"
            default:
                return "application/octet-stream"
            }
        }
        
        private func checkForLogout(url: URL) {
            let urlString = url.absoluteString.lowercased()
            
            // Check if the URL indicates user has been logged out
            let logoutIndicators = [
                "login",
                "sign-in",
                "signin",
                "auth",
                "authentication",
                "logowanie",
                "konto.sandbox-infakt.pl",
                "konto.infakt.pl"
            ]
            
            let isLoggedOut = logoutIndicators.contains { indicator in
                urlString.contains(indicator)
            }
            
            if isLoggedOut {
                handleLogoutDetected()
            }
        }
        
        private func checkForLogoutInDOM(webView: WKWebView) {
            let loginFormCheckScript = """
                (function() {
                    // Check for login form elements (simplified)
                    const passwordInput = document.querySelector('input[type="password"]');
                    const loginForm = document.querySelector('form[action*="zaloguj"], form[action*="login"]');
                    
                    return passwordInput && loginForm;
                })();
            """
            
            webView.evaluateJavaScript(loginFormCheckScript) { [weak self] result, error in
                if let error = error {
                    print("Error checking for login form: \(error)")
                    return
                }
                
                if let isLoginForm = result as? Bool, isLoginForm {
                    print("Login form detected in DOM")
                    DispatchQueue.main.async {
                        self?.handleLogoutDetected()
                    }
                }
            }
        }
        
        private func handleLogoutDetected() {
            print("Logout detected - forcing logout")
            
            DispatchQueue.main.async { [weak self] in
                guard let self = self else { return }
                
                Task {
                    await self.parent.authManager.logout()
                }
            }
        }
        
        @objc func handleRefresh() {
            currentWebView?.reload()
        }
    }
}

// MARK: - UIDocumentPickerDelegate
extension DashboardWebView.Coordinator: UIDocumentPickerDelegate {
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        print("Document picker selected \(urls.count) files")
        handleFileSelection(urls)
    }
    
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        print("Document picker was cancelled")
        currentFileInputId = nil
    }
}

#Preview {
    DashboardView(authManager: AuthenticationManager())
}
