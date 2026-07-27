import React from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, SafeAreaView, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { theme } from '../constants/theme';
import { login, signup, forgotPassword } from '../services/api';
import { Eye, EyeOff, ShoppingBag, ArrowLeft, CheckCircle } from 'lucide-react-native';

export function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = React.useState('login'); // 'login' | 'signup' | 'forgot' | 'forgot_success'
  const [username, setUsername] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const handleSubmit = async () => {
    if (mode === 'forgot') {
      if (!email.trim()) {
        Alert.alert('Missing Email', 'Please enter your registered email address.');
        return;
      }
      setBusy(true);
      try {
        await forgotPassword(email.trim());
        setMode('forgot_success');
      } catch (err) {
        Alert.alert('SalePop Error', err.message || 'Failed to send reset email.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!username.trim() || !password.trim()) {
      Alert.alert('Missing Info', 'Please enter both username and password.');
      return;
    }

    if (mode === 'signup' && !email.trim()) {
      Alert.alert('Missing Email', 'Please enter your email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const data = await login(username.trim(), password);
        onAuthenticated(data.access_token);
      } else {
        await signup(username.trim(), email.trim(), password);
        const data = await login(username.trim(), password);
        onAuthenticated(data.access_token);
      }
    } catch (err) {
      Alert.alert('SalePop Error', err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Header Branding */}
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <ShoppingBag size={28} color={theme.colors.roseDusty} />
          </View>
          <Text style={styles.brandTitle}>SalePop</Text>
          <Text style={styles.tagline}>
            Your quiet, premium deal concierge — track prices and get pinged the moment your target hits.
          </Text>
        </View>

        {/* Auth Form Box */}
        <View style={styles.card}>
          {mode === 'forgot_success' ? (
            <View style={styles.successState}>
              <CheckCircle size={48} color={theme.colors.successMint} style={{ marginBottom: 12 }} />
              <Text style={styles.successTitle}>Check Your Inbox</Text>
              <Text style={styles.successDesc}>
                If an account exists for {email}, we have sent a password reset link to your email address.
              </Text>
              <Pressable
                style={[styles.button, { marginTop: 20 }]}
                onPress={() => setMode('login')}
              >
                <Text style={styles.buttonText}>Back to Login</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {mode !== 'forgot' && (
                <View style={styles.segmentRow}>
                  <Pressable
                    style={[styles.segment, mode === 'login' && styles.segmentActive]}
                    onPress={() => setMode('login')}
                  >
                    <Text style={[styles.segmentText, mode === 'login' && styles.segmentTextActive]}>
                      Login
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.segment, mode === 'signup' && styles.segmentActive]}
                    onPress={() => setMode('signup')}
                  >
                    <Text style={[styles.segmentText, mode === 'signup' && styles.segmentTextActive]}>
                      Sign Up
                    </Text>
                  </Pressable>
                </View>
              )}

              {mode === 'forgot' && (
                <View style={styles.forgotHeader}>
                  <Pressable onPress={() => setMode('login')} style={styles.backBtn}>
                    <ArrowLeft size={20} color={theme.colors.textPrimary} />
                  </Pressable>
                  <Text style={styles.forgotTitle}>Reset Password</Text>
                </View>
              )}

              {mode !== 'forgot' && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Username</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your username"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                  />
                </View>
              )}

              {(mode === 'signup' || mode === 'forgot') && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Email Address</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="name@example.com"
                    placeholderTextColor={theme.colors.textSecondary}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              )}

              {mode !== 'forgot' && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={[styles.input, { flex: 1, borderWidth: 0 }]}
                      placeholder="••••••••"
                      placeholderTextColor={theme.colors.textSecondary}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                    />
                    <Pressable
                      style={styles.eyeBtn}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={theme.colors.textSecondary} />
                      ) : (
                        <Eye size={18} color={theme.colors.textSecondary} />
                      )}
                    </Pressable>
                  </View>
                </View>
              )}

              <Pressable
                style={[styles.button, busy && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.buttonText}>
                    {mode === 'forgot'
                      ? 'Send Reset Link'
                      : mode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                  </Text>
                )}
              </Pressable>

              {mode === 'login' && (
                <Pressable style={styles.forgotLink} onPress={() => setMode('forgot')}>
                  <Text style={styles.forgotLinkText}>Forgot your password?</Text>
                </Pressable>
              )}
            </>
          )}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.bgBase,
  },
  scrollContent: {
    padding: 24,
    justifyContent: 'center',
    minHeight: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: theme.colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadows.card,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
  },
  card: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadows.card,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderRadius: theme.radius.button,
    padding: 4,
    marginBottom: 20,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: theme.radius.button - 2,
  },
  segmentActive: {
    backgroundColor: theme.colors.bgSurface,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  segmentTextActive: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  forgotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  forgotTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: theme.colors.textPrimary,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: theme.radius.input,
  },
  eyeBtn: {
    paddingHorizontal: 14,
  },
  button: {
    backgroundColor: theme.colors.purpleDeep,
    borderRadius: theme.radius.button,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  forgotLink: {
    alignItems: 'center',
    marginTop: 14,
  },
  forgotLinkText: {
    color: theme.colors.roseDustyDark,
    fontSize: 13,
    fontWeight: '600',
  },
  successState: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 8,
  },
  successDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
