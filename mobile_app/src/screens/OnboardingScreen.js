import React from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView, ScrollView } from 'react-native';
import { theme } from '../constants/theme';
import { ShoppingBag, Bell, Tag, ArrowRight } from 'lucide-react-native';

const SLIDES = [
  {
    icon: ShoppingBag,
    title: 'Track Any Price',
    description: 'Paste a link to any store item. SalePop monitors prices silently and detects instant price drops.',
  },
  {
    icon: Bell,
    title: 'Instant Alerts',
    description: 'Receive real-time push notifications and email alerts the moment an item hits your target price.',
  },
  {
    icon: Tag,
    title: 'Promo Code Vault',
    description: 'Store all your discount codes in one place and tap to copy them during checkout.',
  },
];

export function OnboardingScreen({ onFinish }) {
  const [index, setIndex] = React.useState(0);

  const next = () => {
    if (index < SLIDES.length - 1) {
      setIndex(index + 1);
    } else {
      onFinish();
    }
  };

  const CurrentIcon = SLIDES[index].icon;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brand}>SalePop</Text>
        <Pressable onPress={onFinish} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.slideContent}>
        <View style={styles.iconCircle}>
          <CurrentIcon size={48} color={theme.colors.roseDusty} />
        </View>

        <Text style={styles.title}>{SLIDES[index].title}</Text>
        <Text style={styles.description}>{SLIDES[index].description}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                i === index && styles.dotActive,
              ]}
            />
          ))}
        </View>

        <Pressable style={styles.nextBtn} onPress={next}>
          <Text style={styles.nextText}>
            {index === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
          <ArrowRight size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bgBase,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  brand: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.purpleDeep,
  },
  skipBtn: {
    padding: 8,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  slideContent: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 32,
    backgroundColor: theme.colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: theme.colors.borderSubtle,
    ...theme.shadows.card,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.borderSubtle,
  },
  dotActive: {
    width: 24,
    backgroundColor: theme.colors.purpleDeep,
  },
  nextBtn: {
    backgroundColor: theme.colors.purpleDeep,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: theme.radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nextText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
