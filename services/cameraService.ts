import { Camera } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Alert } from "react-native";

export interface CameraResult {
  uri: string;
  type: "image" | "video";
  base64?: string;
  width?: number;
  height?: number;
}

class CameraService {
  private cameraPermission: boolean = false;
  private mediaLibraryPermission: boolean = false;

  async initialize(): Promise<void> {
    try {
      // Request camera permission
      const cameraStatus = await Camera.requestCameraPermissionsAsync();
      this.cameraPermission = cameraStatus.status === "granted";

      // Request media library permission
      const mediaLibraryStatus =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      this.mediaLibraryPermission = mediaLibraryStatus.status === "granted";

      console.log("Camera permissions:", {
        camera: this.cameraPermission,
        mediaLibrary: this.mediaLibraryPermission,
      });
    } catch (error) {
      console.error("Error initializing camera service:", error);
    }
  }

  async takePicture(): Promise<CameraResult | null> {
    try {
      if (!this.cameraPermission) {
        Alert.alert(
          "Brak uprawnień",
          "Aplikacja potrzebuje dostępu do kamery, aby robić zdjęcia.",
          [{ text: "OK" }]
        );
        return null;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        return {
          uri: asset.uri,
          type: "image",
          base64: asset.base64 || undefined,
          width: asset.width,
          height: asset.height,
        };
      }

      return null;
    } catch (error) {
      console.error("Error taking picture:", error);
      Alert.alert("Błąd", "Nie udało się wykonać zdjęcia. Spróbuj ponownie.", [
        { text: "OK" },
      ]);
      return null;
    }
  }

  async pickFromLibrary(): Promise<CameraResult | null> {
    try {
      if (!this.mediaLibraryPermission) {
        Alert.alert(
          "Brak uprawnień",
          "Aplikacja potrzebuje dostępu do biblioteki zdjęć.",
          [{ text: "OK" }]
        );
        return null;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        return {
          uri: asset.uri,
          type: "image",
          base64: asset.base64 || undefined,
          width: asset.width,
          height: asset.height,
        };
      }

      return null;
    } catch (error) {
      console.error("Error picking from library:", error);
      Alert.alert("Błąd", "Nie udało się wybrać zdjęcia z biblioteki.", [
        { text: "OK" },
      ]);
      return null;
    }
  }

  async showImagePicker(): Promise<CameraResult | null> {
    return new Promise((resolve) => {
      Alert.alert("Wybierz zdjęcie", "Skąd chcesz wybrać zdjęcie?", [
        { text: "Anuluj", style: "cancel", onPress: () => resolve(null) },
        {
          text: "Aparat",
          onPress: async () => {
            const result = await this.takePicture();
            resolve(result);
          },
        },
        {
          text: "Biblioteka",
          onPress: async () => {
            const result = await this.pickFromLibrary();
            resolve(result);
          },
        },
      ]);
    });
  }

  hasCameraPermission(): boolean {
    return this.cameraPermission;
  }

  hasMediaLibraryPermission(): boolean {
    return this.mediaLibraryPermission;
  }

  async requestPermissions(): Promise<boolean> {
    try {
      const cameraStatus = await Camera.requestCameraPermissionsAsync();
      const mediaLibraryStatus =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      this.cameraPermission = cameraStatus.status === "granted";
      this.mediaLibraryPermission = mediaLibraryStatus.status === "granted";

      return this.cameraPermission && this.mediaLibraryPermission;
    } catch (error) {
      console.error("Error requesting permissions:", error);
      return false;
    }
  }
}

export default new CameraService();
