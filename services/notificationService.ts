import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Konfiguracja obsługi notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface NotificationConfig {
  enabled: boolean;
  token?: string;
}

class NotificationService {
  private isInitialized = false;
  private notificationToken: string | null = null;

  async initialize(): Promise<NotificationConfig> {
    try {
      console.log("Initializing notification service...");

      // Poproś o uprawnienia
      const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== "granted") {
        console.log("Notification permissions not granted");
        return { enabled: false };
      }

      // Pobierz token (jeśli potrzebny do zewnętrznych powiadomień)
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "default",
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#FF231F7C",
        });
      }

      // Pobierz Expo push token (opcjonalnie)
      try {
        const tokenData = await Notifications.getExpoPushTokenAsync();
        this.notificationToken = tokenData.data;
        console.log("Expo push token:", this.notificationToken);
      } catch (error) {
        console.log("Could not get Expo push token:", error);
      }

      this.isInitialized = true;
      console.log("Notification service initialized successfully");

      return {
        enabled: true,
        token: this.notificationToken || undefined,
      };
    } catch (error) {
      console.error("Failed to initialize notification service:", error);
      return { enabled: false };
    }
  }

  async sendLocalNotification(
    title: string,
    body: string,
    data?: any
  ): Promise<void> {
    try {
      if (!this.isInitialized) {
        console.log("Notification service not initialized");
        return;
      }

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data || {},
          sound: "default",
        },
        trigger: null, // Wyślij natychmiast
      });

      console.log("Local notification sent successfully");
    } catch (error) {
      console.error("Failed to send local notification:", error);
      throw error;
    }
  }

  async sendWelcomeNotification(): Promise<void> {
    await this.sendLocalNotification(
      "Witamy w inFakt! 🎉",
      "Zostałeś pomyślnie zalogowany do aplikacji inFakt",
      { type: "welcome", timestamp: Date.now() }
    );
  }

  async sendTestNotification(): Promise<void> {
    await this.sendLocalNotification(
      "Test Notification 🔔",
      "To jest przykładowa notyfikacja z aplikacji inFakt",
      { type: "test", timestamp: Date.now() }
    );
  }

  async sendInvoiceNotification(invoiceNumber: string): Promise<void> {
    await this.sendLocalNotification(
      "Nowa faktura 📄",
      `Faktura ${invoiceNumber} została utworzona`,
      { type: "invoice", invoiceNumber, timestamp: Date.now() }
    );
  }

  async sendReminderNotification(message: string): Promise<void> {
    await this.sendLocalNotification("Przypomnienie ⏰", message, {
      type: "reminder",
      timestamp: Date.now(),
    });
  }

  getNotificationToken(): string | null {
    return this.notificationToken;
  }

  isServiceInitialized(): boolean {
    return this.isInitialized;
  }

  // Listener dla otrzymanych powiadomień
  addNotificationReceivedListener(
    listener: (notification: Notifications.Notification) => void
  ) {
    return Notifications.addNotificationReceivedListener(listener);
  }

  // Listener dla kliknięć w powiadomienia
  addNotificationResponseReceivedListener(
    listener: (response: Notifications.NotificationResponse) => void
  ) {
    return Notifications.addNotificationResponseReceivedListener(listener);
  }

  // Sprawdź uprawnienia do powiadomień
  async checkPermissions(): Promise<boolean> {
    const { status } = await Notifications.getPermissionsAsync();
    return status === "granted";
  }

  // Poproś o uprawnienia
  async requestPermissions(): Promise<boolean> {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  }
}

export default new NotificationService();
