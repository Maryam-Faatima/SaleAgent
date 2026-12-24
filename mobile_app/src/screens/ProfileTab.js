import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Linking, Switch, TextInput, Alert } from 'react-native';
import { theme } from '../constants/theme';
import { Mail, Globe, Code, LogOut, Moon, MessageSquareHeart, Send } from 'lucide-react-native';
import { submitFeedback } from '../services/api';

export function ProfileTab({ token, darkMode = false, onToggleDarkMode, onSignOut }) {
  const [fbCategory, setFbCategory] = React.useState('general');
  const [fbMessage, setFbMessage] = React.useState('');
  const [sendingFb, setSendingFb] = React.useState(false);

  const handleSendFeedback = async () => {
    const trimmed = fbMessage.trim();
    if (!trimmed || sendingFb) {
      Alert.alert('Missing Feedback', 'Please enter a message before sending.');
      return;
    }
    setSendingFb(true);
    try {
      await submitFeedback(token, { category: fbCategory, rating: 5, message: trimmed });
      setFbMessage('');
      Alert.alert('Thank You!', 'Your feedback has been sent to the developer.');
    } catch (err) {
      Alert.alert('SalePop Error', err.message || 'Failed to send feedback.');
    } finally {
      setSendingFb(false);
    }
  };
  const socialLinks = [
    {
      label: 'Email',
      value: 'maryam.faatim4@gmail.com',
      icon: Mail,
      action: () => Linking.openURL('mailto:maryam.faatim4@gmail.com'),
    },
    {
      label: 'LinkedIn',
      value: 'linkedin.com/in/maryam-fatima-6637312b0',
      icon: Globe,
      action: () => Linking.openURL('https://www.linkedin.com/in/maryam-fatima-6637312b0/'),
    },
    {
      label: 'GitHub',
      value: 'github.com/Maryam-Faatima',
      icon: Code,
      action: () => Linking.openURL('https://github.com/Maryam-Faatima'),
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Profile & About</Text>
      <Text style={styles.subtitle}>Manage account and developer information</Text>

      {/* About App Card */}
      <View style={styles.card}>
        <View style={styles.brandRow}>
          <Text style={styles.brandName}>SalePop</Text>
          <Text style={styles.versionBadge}>v1.0.0</Text>
        </View>
        <Text style={styles.tagline}>
          "Building the tools I wish existed — one full-stack idea at a time."
        </Text>
        <View style={styles.authorBadge}>
          <Text style={styles.authorText}>
            Created by <Text style={styles.authorName}>Maryam Fatima</Text>
          </Text>
        </View>
      </View>

      {/* Appearance Section */}
      <Text style={styles.sectionHeader}>Appearance</Text>
      <View style={styles.card}>
        <View style={styles.toggleRow}>
          <View style={styles.toggleLeft}>
            <View style={styles.linkIconWrap}>
              <Moon size={18} color={theme.colors.purpleDeep} />
            </View>
            <View>
              <Text style={styles.toggleTitle}>Dark Mode</Text>
              <Text style={styles.toggleSub}>Switch between light and obsidian theme</Text>
            </View>
          </View>
          <Switch
            value={darkMode}
            onValueChange={onToggleDarkMode}
            trackColor={{ false: theme.colors.borderSubtle, true: theme.colors.roseDusty }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Send Feedback Section */}
      <Text style={styles.sectionHeader}>Send Feedback</Text>
      <View style={styles.card}>
        <View style={styles.fbHeader}>
          <MessageSquareHeart size={18} color={theme.colors.roseDusty} />
          <Text style={styles.fbTitle}>Share an idea or report a store issue</Text>
        </View>
        <View style={styles.fbCats}>
          {['feature', 'bug', 'scraper', 'general'].map((cat) => (
            <Pressable
              key={cat}
              style={[styles.fbCatChip, fbCategory === cat && styles.fbCatChipActive]}
              onPress={() => setFbCategory(cat)}
            >
              <Text style={[styles.fbCatText, fbCategory === cat && styles.fbCatTextActive]}>
                {cat}
              </Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          style={styles.fbInput}
          placeholder="Write your feedback..."
          placeholderTextColor={theme.colors.textSecondary}
          value={fbMessage}
          onChangeText={setFbMessage}
          multiline
          numberOfLines={3}
          maxLength={2000}
        />
        <Pressable style={styles.fbSendBtn} onPress={handleSendFeedback} disabled={sendingFb}>
          <Send size={15} color="#FFFFFF" />
          <Text style={styles.fbSendText}>{sendingFb ? 'Sending…' : 'Send Feedback'}</Text>
        </Pressable>
      </View>

      {/* Developer / Connect Section */}
      <Text style={styles.sectionHeader}>Connect & Contact</Text>
      <View style={styles.card}>
        {socialLinks.map((item, idx) => {
          const Icon = item.icon;
          return (
            <Pressable key={idx} style={styles.linkRow} onPress={item.action}>
              <View style={styles.linkIconWrap}>
                <Icon size={18} color={theme.colors.purpleDeep} />
              </View>
              <View style={styles.linkBody}>
                <Text style={styles.linkLabel}>{item.label}</Text>
                <Text style={styles.linkValue}>{item.value}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Account Security / Logout Section */}
      <Text style={styles.sectionHeader}>Account Security</Text>
      <View style={styles.card}>
        <Pressable style={styles.signOutBtn} onPress={onSignOut}>
          <LogOut size={18} color={theme.colors.dangerMuted} />
          <Text style={styles.signOutText}>Sign Out of SalePop</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bgBase,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
  },
  subtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 20,
    marginBottom: 10,
  },
  card: {
    backgroundColor: theme.colors.bgSurface,
    borderRadius: theme.radius.card,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadows.card,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  brandName: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
  },
  versionBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.roseDusty,
    backgroundColor: theme.colors.bgSurfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagline: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: 12,
  },
  authorBadge: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.bgSurfaceAlt,
  },
  authorText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  authorName: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.bgSurfaceAlt,
  },
  linkIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.bgSurfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkBody: {
    flex: 1,
  },
  linkLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  linkValue: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.purpleDeep,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.dangerMuted,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  toggleSub: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  fbHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  fbTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  fbCats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  fbCatChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
  },
  fbCatChipActive: {
    backgroundColor: theme.colors.purpleDeep,
    borderColor: theme.colors.purpleDeep,
  },
  fbCatText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textTransform: 'capitalize',
  },
  fbCatTextActive: {
    color: '#FFFFFF',
  },
  fbInput: {
    backgroundColor: theme.colors.bgSurfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: theme.colors.textPrimary,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  fbSendBtn: {
    backgroundColor: theme.colors.purpleDeep,
    borderRadius: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  fbSendText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
