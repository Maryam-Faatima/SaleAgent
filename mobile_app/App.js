import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import {
  fetchCodes,
  fetchNotifications,
  fetchProducts,
  login,
  registerPushToken,
  saveCode,
  signup,
  trackProduct,
  forgotPassword,
} from "./src/services/api";

const TOKEN_KEY = "saleagent.auth.token";
// Elegant Dusty Rose × Mauve × Deep Purple
const APP_BG = "#f7f2f4";
const SURFACE_ALT = "#f1e7ec";
const CARD_BG = "#ffffff";
const ACCENT = "#c98ca3"; // rose-dusty (primary)
const ACCENT_DARK = "#a96782"; // rose-dusty-dark
const MAUVE = "#8e6c88";
const PURPLE_DEEP = "#4b2e52";
const TEXT_DARK = "#2b1f2a";
const TEXT_MUTED = "#6e5a69";
const CARD_BORDER = "#e4d3db";
const SUCCESS = "#7fae93";
const WARNING = "#d9a56a";
const DANGER = "#b85c6b";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return null;
  }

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

function Button({ label, onPress, variant = "primary", disabled = false }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        variant === "secondary" && styles.buttonSecondary,
        pressed && !disabled && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text style={[styles.buttonText, variant === "secondary" && styles.buttonTextSecondary]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Field(props) {
  return <TextInput placeholderTextColor="#b0a0ac" {...props} style={[styles.input, props.style]} />;
}

function Panel({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export default function App() {
  const [token, setToken] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    SecureStore.getItemAsync(TOKEN_KEY)
      .then((storedToken) => setToken(storedToken))
      .catch(() => setToken(null))
      .finally(() => setBooting(false));
  }, []);

  if (booting) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={styles.loadingText}>Loading SaleAgent…</Text>
      </SafeAreaView>
    );
  }

  if (!token) {
    return <AuthScreen onAuthenticated={setToken} />;
  }

  return (
    <Dashboard
      token={token}
      onSignOut={async () => {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        setToken(null);
      }}
    />
  );
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login"); // 'login' | 'signup' | 'forgot'
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (mode === "forgot") {
      if (!email.trim()) {
        Alert.alert("Missing Email", "Please enter your registered email address.");
        return;
      }
      setBusy(true);
      try {
        await forgotPassword(email.trim());
        Alert.alert(
          "Email Sent",
          "If an account with that email exists, a password reset link has been sent."
        );
        setMode("login");
      } catch (error) {
        Alert.alert("SaleAgent", error.message || "Failed to send reset email.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!username.trim() || !password.trim()) {
      Alert.alert("Missing info", "Enter your username and password.");
      return;
    }

    if (mode === "signup" && !email.trim()) {
      Alert.alert("Missing info", "Enter your email address.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "login") {
        const data = await login(username.trim(), password);
        await SecureStore.setItemAsync(TOKEN_KEY, data.access_token);
        onAuthenticated(data.access_token);
      } else {
        await signup(username.trim(), email.trim(), password);
        const data = await login(username.trim(), password);
        await SecureStore.setItemAsync(TOKEN_KEY, data.access_token);
        onAuthenticated(data.access_token);
      }
    } catch (error) {
      Alert.alert("SaleAgent", error.message || "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.authShell} keyboardShouldPersistTaps="handled">
        <View style={styles.heroBlock}>
          <Text style={styles.brandMark}>SaleAgent</Text>
          <Text style={styles.heroTitle}>Did my price drop yet?</Text>
          <Text style={styles.heroCopy}>
            Your quiet, premium deal concierge — track prices and get pinged the moment your
            target hits.
          </Text>
        </View>

        <Panel>
          {mode !== "forgot" ? (
            <View style={styles.segmentRow}>
              <Pressable
                onPress={() => setMode("login")}
                style={[styles.segment, mode === "login" && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, mode === "login" && styles.segmentTextActive]}>
                  Login
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setMode("signup")}
                style={[styles.segment, mode === "signup" && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, mode === "signup" && styles.segmentTextActive]}>
                  Sign up
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.forgotHeader}>Reset Password</Text>
          )}

          {mode !== "forgot" && (
            <Field
              placeholder="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          )}

          {(mode === "signup" || mode === "forgot") && (
            <Field
              placeholder="Email address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          )}

          {mode !== "forgot" && (
            <Field
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          )}

          <Button
            label={
              busy
                ? "Working…"
                : mode === "forgot"
                ? "Send Reset Link"
                : mode === "login"
                ? "Login"
                : "Create Account"
            }
            onPress={submit}
            disabled={busy}
          />

          {mode === "login" && (
            <Pressable onPress={() => setMode("forgot")} style={styles.linkPressable}>
              <Text style={styles.linkText}>Forgot your password?</Text>
            </Pressable>
          )}

          {mode === "forgot" && (
            <Pressable onPress={() => setMode("login")} style={styles.linkPressable}>
              <Text style={styles.linkText}>Back to Login</Text>
            </Pressable>
          )}
        </Panel>
      </ScrollView>
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

function Dashboard({ token, onSignOut }) {
  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [codes, setCodes] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [productForm, setProductForm] = useState({ title: "", url: "", targetPrice: "" });
  const [codeForm, setCodeForm] = useState({ brand: "", code: "", description: "" });
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingCode, setSavingCode] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [productData, codeData, notificationData] = await Promise.all([
        fetchProducts(token),
        fetchCodes(token),
        fetchNotifications(token).catch(() => []),
      ]);
      setProducts(productData);
      setCodes(codeData);
      setNotifications(notificationData);
    } catch (error) {
      Alert.alert("SaleAgent", error.message || "Unable to load your data.");
      if (error.status === 401) {
        await onSignOut();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  useEffect(() => {
    (async () => {
      const expoToken = await registerForPushNotificationsAsync();
      if (!expoToken) return;

      try {
        await registerPushToken(token, { token: expoToken, platform: "android" });
      } catch (error) {
        console.log("Failed to save push token", error.message || error);
      }
    })();
  }, [token]);

  const createProduct = async () => {
    if (!productForm.title.trim() || !productForm.url.trim()) {
      Alert.alert("Missing info", "Add a title and product URL.");
      return;
    }

    setSavingProduct(true);
    try {
      await trackProduct(token, {
        title: productForm.title.trim(),
        url: productForm.url.trim(),
        target_price: productForm.targetPrice ? Number(productForm.targetPrice) : null,
      });
      setProductForm({ title: "", url: "", targetPrice: "" });
      await loadData();
    } catch (error) {
      Alert.alert("SaleAgent", error.message || "Could not save product.");
    } finally {
      setSavingProduct(false);
    }
  };

  const saveDiscountCode = async () => {
    if (!codeForm.brand.trim() || !codeForm.code.trim()) {
      Alert.alert("Missing info", "Add a brand and discount code.");
      return;
    }

    setSavingCode(true);
    try {
      await saveCode(token, {
        brand: codeForm.brand.trim(),
        code: codeForm.code.trim(),
        description: codeForm.description.trim() || null,
      });
      setCodeForm({ brand: "", code: "", description: "" });
      await loadData();
    } catch (error) {
      Alert.alert("SaleAgent", error.message || "Could not save code.");
    } finally {
      setSavingCode(false);
    }
  };

  const stats = useMemo(
    () => ({
      tracked: products.length,
      active: products.filter((item) => item.is_active).length,
      codes: codes.length,
      alerts: notifications.length,
    }),
    [products, codes, notifications]
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={styles.loadingText}>Loading dashboard…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.dashboardShell}>
        <View style={styles.topBanner}>
          <View>
            <Text style={styles.bannerKicker}>Welcome Back</Text>
            <Text style={styles.bannerTitle}>SaleAgent</Text>
          </View>
          <Button label="Sign Out" onPress={onSignOut} variant="secondary" />
        </View>

        <View style={styles.segmentRowCompact}>
          {["overview", "products", "add-product", "codes", "add-code"].map((tabKey) => (
            <Pressable
              key={tabKey}
              onPress={() => setTab(tabKey)}
              style={[styles.segmentCompact, tab === tabKey && styles.segmentActiveCompact]}
            >
              <Text
                style={[
                  styles.segmentText,
                  tab === tabKey && styles.segmentTextActiveDark,
                ]}
              >
                {tabKey === "overview"
                  ? "Overview"
                  : tabKey === "products"
                  ? `Products (${stats.tracked})`
                  : tabKey === "add-product"
                  ? "+ Product"
                  : tabKey === "codes"
                  ? `Codes (${stats.codes})`
                  : "+ Code"}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === "overview" && (
          <>
            <View style={styles.statsRow}>
              <Panel style={styles.statCard}>
                <Text style={styles.statLabel}>Tracked</Text>
                <Text style={styles.statValue}>{stats.tracked}</Text>
              </Panel>
              <Panel style={styles.statCard}>
                <Text style={styles.statLabel}>Active</Text>
                <Text style={styles.statValue}>{stats.active}</Text>
              </Panel>
              <Panel style={styles.statCard}>
                <Text style={styles.statLabel}>Codes</Text>
                <Text style={styles.statValue}>{stats.codes}</Text>
              </Panel>
            </View>

            <Panel style={styles.sectionGap}>
              <Text style={styles.sectionTitle}>Price Alerts ({stats.alerts})</Text>
              {notifications.length === 0 ? (
                <Text style={styles.emptyState}>No alerts triggered yet.</Text>
              ) : (
                notifications.map((item) => (
                  <View key={item.id} style={styles.alertItem}>
                    <Text style={styles.listTitle}>{item.title}</Text>
                    <Text style={styles.bodyCopy}>{item.message}</Text>
                  </View>
                ))
              )}
            </Panel>
          </>
        )}

        {tab === "products" && (
          <Panel style={styles.sectionGap}>
            <Text style={styles.sectionTitle}>Tracked Products</Text>
            {products.length === 0 ? (
              <Text style={styles.emptyState}>No products tracked yet.</Text>
            ) : (
              products.map((item) => (
                <View key={item.id} style={styles.listItem}>
                  <View style={styles.listTextWrap}>
                    <Text style={styles.listTitle}>{item.title}</Text>
                    <Text style={styles.listMeta}>
                      Target: ${item.target_price ?? "None"} | Current: ${item.current_price ?? "—"}
                    </Text>
                    <Pressable onPress={() => Linking.openURL(item.url)}>
                      <Text style={styles.listLink}>Open link →</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.priceBadge}>
                    ${item.current_price ?? item.initial_price ?? "—"}
                  </Text>
                </View>
              ))
            )}
          </Panel>
        )}

        {tab === "add-product" && (
          <Panel style={styles.sectionGap}>
            <Text style={styles.sectionTitle}>Track New Product</Text>
            <Field
              placeholder="Product Title"
              value={productForm.title}
              onChangeText={(title) => setProductForm((p) => ({ ...p, title }))}
            />
            <Field
              placeholder="Product URL"
              value={productForm.url}
              onChangeText={(url) => setProductForm((p) => ({ ...p, url }))}
              autoCapitalize="none"
            />
            <Field
              placeholder="Target Price ($)"
              value={productForm.targetPrice}
              onChangeText={(targetPrice) => setProductForm((p) => ({ ...p, targetPrice }))}
              keyboardType="numeric"
            />
            <Button
              label={savingProduct ? "Saving…" : "Start Tracking"}
              onPress={createProduct}
              disabled={savingProduct}
            />
          </Panel>
        )}

        {tab === "codes" && (
          <Panel style={styles.sectionGap}>
            <Text style={styles.sectionTitle}>Saved Promo Codes</Text>
            {codes.length === 0 ? (
              <Text style={styles.emptyState}>No discount codes saved.</Text>
            ) : (
              codes.map((item) => (
                <View key={item.id} style={styles.listItem}>
                  <View style={styles.listTextWrap}>
                    <Text style={styles.listTitle}>{item.brand}</Text>
                    {item.description ? (
                      <Text style={styles.listMeta}>{item.description}</Text>
                    ) : null}
                  </View>
                  <Text style={styles.codeBadge}>{item.code}</Text>
                </View>
              ))
            )}
          </Panel>
        )}

        {tab === "add-code" && (
          <Panel style={styles.sectionGap}>
            <Text style={styles.sectionTitle}>Save Promo Code</Text>
            <Field
              placeholder="Brand / Store Name"
              value={codeForm.brand}
              onChangeText={(brand) => setCodeForm((c) => ({ ...c, brand }))}
            />
            <Field
              placeholder="Promo Code (e.g. SAVE20)"
              value={codeForm.code}
              onChangeText={(code) => setCodeForm((c) => ({ ...c, code }))}
              autoCapitalize="characters"
            />
            <Field
              placeholder="Description (Optional)"
              value={codeForm.description}
              onChangeText={(description) => setCodeForm((c) => ({ ...c, description }))}
            />
            <Button
              label={savingCode ? "Saving…" : "Save Code"}
              onPress={saveDiscountCode}
              disabled={savingCode}
            />
          </Panel>
        )}
      </ScrollView>
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: APP_BG,
  },
  centerScreen: {
    flex: 1,
    backgroundColor: APP_BG,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: {
    color: TEXT_MUTED,
    fontSize: 15,
    fontWeight: "600",
  },
  authShell: {
    padding: 24,
    gap: 20,
    justifyContent: "center",
    minHeight: "100%",
  },
  dashboardShell: {
    padding: 20,
    gap: 18,
  },
  heroBlock: {
    gap: 8,
    alignItems: "center",
    marginBottom: 8,
  },
  brandMark: {
    color: ACCENT_DARK,
    fontSize: 14,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  heroTitle: {
    color: PURPLE_DEEP,
    fontSize: 26,
    fontWeight: "800",
    textAlign: "center",
  },
  heroCopy: {
    color: TEXT_MUTED,
    fontSize: 14,
    textAlign: "center",
  },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    shadowColor: PURPLE_DEEP,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  forgotHeader: {
    fontSize: 18,
    fontWeight: "800",
    color: TEXT_DARK,
    textAlign: "center",
    marginBottom: 6,
  },
  input: {
    backgroundColor: SURFACE_ALT,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: TEXT_DARK,
  },
  button: {
    backgroundColor: PURPLE_DEEP,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  buttonSecondary: {
    backgroundColor: SURFACE_ALT,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  buttonTextSecondary: {
    color: TEXT_DARK,
    fontSize: 13,
  },
  segmentRow: {
    flexDirection: "row",
    backgroundColor: SURFACE_ALT,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentRowCompact: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
  },
  segmentCompact: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: SURFACE_ALT,
    borderWidth: 1,
    borderColor: CARD_BORDER,
  },
  segmentActive: {
    backgroundColor: CARD_BG,
  },
  segmentActiveCompact: {
    backgroundColor: PURPLE_DEEP,
    borderColor: PURPLE_DEEP,
  },
  segmentText: {
    color: TEXT_MUTED,
    fontWeight: "700",
    fontSize: 13,
  },
  segmentTextActive: {
    color: TEXT_DARK,
  },
  segmentTextActiveDark: {
    color: "#ffffff",
  },
  linkPressable: {
    alignItems: "center",
    marginTop: 8,
  },
  linkText: {
    color: ACCENT_DARK,
    fontWeight: "600",
    fontSize: 14,
  },
  topBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  bannerKicker: {
    color: ACCENT_DARK,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontWeight: "800",
  },
  bannerTitle: {
    color: TEXT_DARK,
    fontSize: 24,
    fontWeight: "800",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    padding: 14,
  },
  statLabel: {
    color: TEXT_MUTED,
    fontSize: 12,
    fontWeight: "700",
  },
  statValue: {
    color: PURPLE_DEEP,
    fontSize: 26,
    fontWeight: "900",
    marginTop: 4,
    fontVariant: ["tabular-nums"],
  },
  sectionGap: {
    gap: 12,
  },
  sectionTitle: {
    color: TEXT_DARK,
    fontSize: 17,
    fontWeight: "800",
  },
  bodyCopy: {
    color: TEXT_DARK,
    lineHeight: 20,
    fontSize: 14,
  },
  emptyState: {
    color: TEXT_MUTED,
    fontSize: 14,
    fontStyle: "italic",
  },
  listItem: {
    borderRadius: 14,
    padding: 14,
    backgroundColor: SURFACE_ALT,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  listTextWrap: {
    flex: 1,
    gap: 4,
  },
  listTitle: {
    color: TEXT_DARK,
    fontSize: 15,
    fontWeight: "700",
  },
  listMeta: {
    color: TEXT_MUTED,
    fontSize: 13,
  },
  listLink: {
    color: ACCENT_DARK,
    fontSize: 12,
    fontWeight: "700",
  },
  priceBadge: {
    color: SUCCESS,
    fontWeight: "800",
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
  codeBadge: {
    color: "#ffffff",
    backgroundColor: PURPLE_DEEP,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    fontWeight: "800",
    fontSize: 13,
    letterSpacing: 0.5,
  },
  alertItem: {
    borderRadius: 14,
    padding: 14,
    backgroundColor: SURFACE_ALT,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    gap: 6,
  },
});
