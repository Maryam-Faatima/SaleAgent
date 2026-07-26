import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Linking } from 'react-native';
import { theme } from '../constants/theme';
import { Mail, Globe, Code, LogOut, Shield, Heart } from 'lucide-react-native';

export function ProfileTab({ onSignOut }) {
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
});
