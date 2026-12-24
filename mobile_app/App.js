import React, { useEffect, useRef, useState } from "react";
import { SafeAreaView, StyleSheet, View, Text, ActivityIndicator, Alert, Platform, AppState } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import {
  fetchProducts,
  refreshPrices,
  fetchGroups,
  createGroup,
  deleteGroup,
  assignProductGroup,
  fetchCodes,
  fetchNotifications,
  deleteProduct,
  deleteCode,
  markNotificationsRead,
  deleteNotification,
  clearReadNotifications,
  registerPushToken,
} from "./src/services/api";
import { theme, applyThemeMode } from "./src/constants/theme";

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
const THEME_KEY = "salepop.theme.dark";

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
    "954ea80b-c521-4fab-8310-68e2ba9f483e";

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({ projectId });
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
  const [darkMode, setDarkMode] = useState(false);

  // Main Dashboard State
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loadingData, setLoadingData] = useState(true);
  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [codes, setCodes] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Bottom Sheets
  const [addProductVisible, setAddProductVisible] = useState(false);
  const [addCodeVisible, setAddCodeVisible] = useState(false);
  const activeTabRef = useRef(activeTab);
  const tokenRef = useRef(token);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const clearOsNotifications = async () => {
    try {
      await Notifications.dismissAllNotificationsAsync();
      await Notifications.setBadgeCountAsync(0);
    } catch (err) {
      console.log("Failed to clear notification bar:", err?.message || err);
    }
  };

  // Check auth & onboarding state on boot
  useEffect(() => {
    async function boot() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const onboardingDone = await SecureStore.getItemAsync(ONBOARDING_KEY);
        const storedTheme = await SecureStore.getItemAsync(THEME_KEY);
        if (storedTheme === "true") {
          applyThemeMode(true);
          setDarkMode(true);
        }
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
      const [prods, grps, cds, notifs] = await Promise.all([
        fetchProducts(token).catch(() => []),
        fetchGroups(token).catch(() => []),
        fetchCodes(token).catch(() => []),
        fetchNotifications(token).catch(() => []),
      ]);
      setProducts(prods || []);
      setGroups(grps || []);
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

  // Register push tokens & clear tapped/seen notifications from the notification bar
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

  useEffect(() => {
    const responseSub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      try {
        const id = response?.notification?.request?.identifier;
        if (id) {
          await Notifications.dismissNotificationAsync(id);
        }
      } catch (err) {
        console.log("Failed to dismiss tapped notification:", err?.message || err);
      }
      setActiveTab("notifications");
      if (tokenRef.current) {
        fetchNotifications(tokenRef.current)
          .then((notifs) => setNotifications(notifs || []))
          .catch(() => {});
      }
    });

    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active" && activeTabRef.current === "notifications") {
        clearOsNotifications();
      }
    });

    return () => {
      responseSub.remove();
      appStateSub.remove();
    };
  }, []);

  // When the user opens the Notifications tab, clear seen alerts from the OS notification bar
  // and mark unread notifications as read on the backend.
  const hasUnreadNotifications = notifications.some((n) => !n.is_read);
  useEffect(() => {
    if (!token || activeTab !== "notifications") return;
    clearOsNotifications();
    if (hasUnreadNotifications) {
      markNotificationsRead(token)
        .then(() => {
          setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        })
        .catch((err) => {
          console.log("Failed to mark notifications read:", err?.message || err);
        });
    }
  }, [activeTab, token, hasUnreadNotifications]);

  const handleFinishOnboarding = async () => {
    await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
    setHasCompletedOnboarding(true);
  };

  const handleSignOut = async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setToken(null);
  };

  const handleToggleDarkMode = async () => {
    const next = !darkMode;
    applyThemeMode(next);
    setDarkMode(next);
    await SecureStore.setItemAsync(THEME_KEY, next ? "true" : "false");
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await deleteProduct(token, productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (err) {
      Alert.alert("SalePop Error", "Failed to delete product. Please try again.");
    }
  };

  const handleRefreshPrices = async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const res = await refreshPrices(token);
      if (Array.isArray(res?.products)) {
        setProducts(res.products);
      }
      const notifs = await fetchNotifications(token).catch(() => null);
      if (notifs) setNotifications(notifs);
    } catch (err) {
      await loadAppData();
    } finally {
      setLoadingData(false);
    }
  };

  const handleCreateGroup = async (name) => {
    try {
      const created = await createGroup(token, name);
      setGroups((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      return created;
    } catch (err) {
      Alert.alert("SalePop Error", err.message || "Failed to create group.");
      return null;
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      await deleteGroup(token, groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      setProducts((prev) =>
        prev.map((p) => {
          const remainingIds = (p.group_ids || (p.group_id ? [p.group_id] : [])).filter((id) => id !== groupId);
          const remainingNames = groups
            .filter((g) => remainingIds.includes(g.id))
            .map((g) => g.name);
          return {
            ...p,
            group_ids: remainingIds,
            group_names: remainingNames,
            group_id: remainingIds[0] ?? null,
            group_name: remainingNames[0] ?? null,
          };
        })
      );
    } catch (err) {
      Alert.alert("SalePop Error", "Failed to delete group.");
    }
  };

  const handleAssignProductGroup = async (productId, groupId, action = "add") => {
    try {
      const updated = await assignProductGroup(token, productId, groupId, action);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } catch (err) {
      Alert.alert("SalePop Error", "Failed to update product group.");
    }
  };

  const handleDeleteCode = async (codeId) => {
    try {
      await deleteCode(token, codeId);
      setCodes((prev) => prev.filter((c) => c.id !== codeId));
    } catch (err) {
      Alert.alert("SalePop Error", "Failed to delete discount code.");
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      await deleteNotification(token, notificationId);
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
    } catch (err) {
      Alert.alert("SalePop Error", "Failed to remove notification.");
    }
  };

  const handleClearSeenNotifications = async () => {
    try {
      await clearReadNotifications(token);
      setNotifications((prev) => prev.filter((n) => !n.is_read));
      await clearOsNotifications();
    } catch (err) {
      Alert.alert("SalePop Error", "Failed to clear seen notifications.");
    }
  };

  if (booting) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <ActivityIndicator size="large" color={theme.colors.roseDusty} />
        <Text style={styles.loadingText}>Loading SalePop…</Text>
        <StatusBar style={darkMode ? "light" : "dark"} />
      </SafeAreaView>
    );
  }

  // 1. First launch onboarding
  if (!hasCompletedOnboarding && !token) {
    return (
      <>
        <OnboardingScreen onFinish={handleFinishOnboarding} />
        <StatusBar style={darkMode ? "light" : "dark"} />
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
        <StatusBar style={darkMode ? "light" : "dark"} />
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
            groups={groups}
            loading={loadingData}
            onRefresh={handleRefreshPrices}
            onDeleteProduct={handleDeleteProduct}
            onCreateGroup={handleCreateGroup}
            onDeleteGroup={handleDeleteGroup}
            onAssignProductGroup={handleAssignProductGroup}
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
            onDeleteNotification={handleDeleteNotification}
            onClearSeen={handleClearSeenNotifications}
          />
        )}
        {activeTab === "profile" && (
          <ProfileTab
            token={token}
            darkMode={darkMode}
            onToggleDarkMode={handleToggleDarkMode}
            onSignOut={handleSignOut}
          />
        )}
      </View>

      {/* Bottom Tab Bar */}
      <BottomTabBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadCount={notifications.filter((n) => !n.is_read).length}
      />

      {/* Bottom Sheets */}
      <AddProductBottomSheet
        visible={addProductVisible}
        onClose={() => setAddProductVisible(false)}
        token={token}
        groups={groups}
        onSuccess={loadAppData}
      />

      <AddCodeBottomSheet
        visible={addCodeVisible}
        onClose={() => setAddCodeVisible(false)}
        token={token}
        onSuccess={loadAppData}
      />

      <StatusBar style={darkMode ? "light" : "dark"} />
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
