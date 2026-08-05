import React, { useEffect, useState } from "react";
import { SafeAreaView, StyleSheet, View, Text, ActivityIndicator, Alert, Platform } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import {
  fetchProducts,
  fetchCodes,
  fetchNotifications,
  deleteCode,
  registerPushToken,
} from "./src/services/api";
import { theme } from "./src/constants/theme";

// Screens & Navigation Components
import { OnboardingScreen } from "./src/screens/OnboardingScreen";
import { AuthScreen } from "./src/screens/AuthScreen";
import { DashboardTab } from "./src/screens/DashboardTab";
import { ProductsTab } from "./src/screens/ProductsTab";
import { CodesTab } from "./src/screens/CodesTab";
import { NotificationsTab } from "./src/screens/NotificationsTab";
import { ProfileTab } from "./src/screens/ProfileTab";
import { BottomTabBar } from "./src/components/BottomTabBar";
import { AddProductBottomSheet } from "./src/components/AddProductBottomSheet";
import { AddCodeBottomSheet } from "./src/components/AddCodeBottomSheet";

const TOKEN_KEY = "saleagent.auth.token";
const ONBOARDING_KEY = "salepop.onboarding.done";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) return null;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#8E54E9",
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") return null;

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ||
    Constants?.easConfig?.projectId ||
    null;

  try {
    const tokenResponse = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();
    return tokenResponse.data;
  } catch (error) {
    console.log("Push token registration skipped:", error?.message || error);
    return null;
  }
}

export default function App() {
  const [token, setToken] = useState(null);
  const [booting, setBooting] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  // Main Dashboard State
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loadingData, setLoadingData] = useState(true);
  const [products, setProducts] = useState([]);
  const [codes, setCodes] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Bottom Sheets
  const [addProductVisible, setAddProductVisible] = useState(false);
  const [addCodeVisible, setAddCodeVisible] = useState(false);

  // Check auth & onboarding state on boot
  useEffect(() => {
    async function boot() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const onboardingDone = await SecureStore.getItemAsync(ONBOARDING_KEY);
        if (storedToken) setToken(storedToken);
        if (onboardingDone) setHasCompletedOnboarding(true);
      } catch (e) {
        console.log("Boot error:", e);
      } finally {
        setBooting(false);
      }
    }
    boot();
  }, []);

  // Fetch data whenever token is available
  const loadAppData = async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const [prods, cds, notifs] = await Promise.all([
        fetchProducts(token).catch(() => []),
        fetchCodes(token).catch(() => []),
        fetchNotifications(token).catch(() => []),
      ]);
      setProducts(prods || []);
      setCodes(cds || []);
      setNotifications(notifs || []);
    } catch (err) {
      console.log("Error fetching app data:", err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    loadAppData();
  }, [token]);

  // Register push tokens
  useEffect(() => {
    if (!token) return;
    (async () => {
      const expoToken = await registerForPushNotificationsAsync();
      if (expoToken) {
        try {
          await registerPushToken(token, { token: expoToken, platform: "mobile" });
        } catch (err) {
          console.log("Push registration error:", err);
        }
      }
    })();
  }, [token]);

  const handleFinishOnboarding = async () => {
    await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
    setHasCompletedOnboarding(true);
  };

  const handleSignOut = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setToken(null);
  };

  const handleDeleteCode = async (codeId) => {
    try {
      await deleteCode(token, codeId);
      setCodes((prev) => prev.filter((c) => c.id !== codeId));
    } catch (err) {
      Alert.alert("SalePop Error", "Failed to delete discount code.");
    }
  };

  if (booting) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <ActivityIndicator size="large" color={theme.colors.roseDusty} />
        <Text style={styles.loadingText}>Loading SalePop…</Text>
        <StatusBar style="dark" />
      </SafeAreaView>
    );
  }

  // 1. First launch onboarding
  if (!hasCompletedOnboarding && !token) {
    return (
      <>
        <OnboardingScreen onFinish={handleFinishOnboarding} />
        <StatusBar style="dark" />
      </>
    );
  }

  // 2. Auth Stack
  const handleAuthenticated = async (newToken) => {
    await SecureStore.setItemAsync(TOKEN_KEY, newToken);
    setToken(newToken);
  };

  if (!token) {
    return (
      <>
        <AuthScreen onAuthenticated={handleAuthenticated} />
        <StatusBar style="dark" />
      </>
    );
  }

  // 3. Authenticated App Layout (Tabs + Modals)
  return (
    <SafeAreaView style={styles.appContainer}>
      <View style={styles.mainContent}>
        {activeTab === "dashboard" && (
          <DashboardTab
            products={products}
            codes={codes}
            notifications={notifications}
            loading={loadingData}
            onRefresh={loadAppData}
            onNavigateTab={setActiveTab}
            onOpenAddProduct={() => setAddProductVisible(true)}
          />
        )}
        {activeTab === "products" && (
          <ProductsTab
            products={products}
            loading={loadingData}
            onRefresh={loadAppData}
            onDeleteProduct={(id) => setProducts((prev) => prev.filter((p) => p.id !== id))}
            onOpenAddProduct={() => setAddProductVisible(true)}
          />
        )}
        {activeTab === "codes" && (
          <CodesTab
            codes={codes}
            loading={loadingData}
            token={token}
            onRefresh={loadAppData}
            onOpenAddCode={() => setAddCodeVisible(true)}
            onDeleteCode={handleDeleteCode}
          />
        )}
        {activeTab === "notifications" && (
          <NotificationsTab
            notifications={notifications}
            loading={loadingData}
            onRefresh={loadAppData}
          />
        )}
        {activeTab === "profile" && (
          <ProfileTab onSignOut={handleSignOut} />
        )}
      </View>

      {/* Bottom Tab Bar */}
      <BottomTabBar activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Bottom Sheets */}
      <AddProductBottomSheet
        visible={addProductVisible}
        onClose={() => setAddProductVisible(false)}
        token={token}
        onSuccess={loadAppData}
      />

      <AddCodeBottomSheet
        visible={addCodeVisible}
        onClose={() => setAddCodeVisible(false)}
        token={token}
        onSuccess={loadAppData}
      />

      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: theme.colors.bgBase,
  },
  mainContent: {
    flex: 1,
  },
  centerScreen: {
    flex: 1,
    backgroundColor: theme.colors.bgBase,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: theme.colors.textSecondary,
    fontSize: 15,
    fontWeight: "600",
  },
});
