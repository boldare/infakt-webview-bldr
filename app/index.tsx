import SplashScreen from "@/components/SplashScreen";
import { useAuth } from "@/contexts/AuthContext";
import { router } from "expo-router";
import React, { useEffect } from "react";

export default function IndexScreen() {
  const { authState, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (authState.isAuthenticated) {
        router.replace("/dashboard" as any);
      } else {
        router.replace("/login" as any);
      }
    }
  }, [isLoading, authState.isAuthenticated]);

  // Show loading screen while checking authentication
  return <SplashScreen />;
}
