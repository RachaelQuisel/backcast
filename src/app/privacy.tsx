import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MIN_USER_AGE, PRIVACY_CONTACT_EMAIL, PRIVACY_EFFECTIVE_DATE } from '@/constants/legal';

export default function Privacy() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const email = () => Linking.openURL(`mailto:${PRIVACY_CONTACT_EMAIL}`);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
      >
        <Pressable onPress={goBack} style={styles.backButton} accessibilityRole="button">
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <Text style={styles.title} accessibilityRole="header">Privacy policy</Text>
        <Text style={styles.meta}>Effective {PRIVACY_EFFECTIVE_DATE}</Text>

        <View style={styles.section}>
          <Text style={styles.body}>
            Backcast is run by Rachael Quisel, an individual developer. This page explains what
            the app stores about you, why, and how to delete it. The short version: the app
            stores only what you type into it, uses it only to show you your targets and
            progress, and never sells it or uses it for ads.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">What the app stores</Text>
          <Text style={styles.body}>
            When you first open Backcast, it creates an account with a random ID. There's no
            name, email address or phone number attached to it. After that, it stores what you
            enter:
          </Text>
          <Text style={styles.body}>• Your age, biological sex and weight</Text>
          <Text style={styles.body}>• The age you're planning for and your activity level</Text>
          <Text style={styles.body}>• The goals you pick and any targets you set yourself</Text>
          <Text style={styles.body}>• Your workout logs: the exercise, the number and the date</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">What the app doesn't collect</Text>
          <Text style={styles.body}>
            No name, email, contacts, photos, location or Apple Health data. No ads, no
            advertising IDs, no analytics or tracking tools. Your data is not sold, rented or
            shared for advertising.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Why it's used</Text>
          <Text style={styles.body}>
            Only to calculate your targets, show your roadmap and track your progress. Your age,
            sex and weight are part of the math, and your logs are how the app shows whether
            you're on track.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Where it's kept</Text>
          <Text style={styles.body}>
            Your data is stored in a database hosted by Supabase, which runs the app's backend.
            Database rules let each account read and change only its own data. A key that keeps
            you signed in is saved on your device (in secure storage on iPhone, or in your
            browser's storage on the web).
          </Text>
          <Text style={styles.body}>
            The web version of Backcast is hosted by Vercel. Like any web host, Vercel handles
            basic request details such as your IP address in order to deliver the page.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">How long it's kept</Text>
          <Text style={styles.body}>
            Until you delete it. Deleting the app or clearing your browser does not delete your
            data from the server. Use Delete my data, below, for that.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Deleting your data</Text>
          <Text style={styles.body}>
            In the app, go to About and tap Delete my data. That permanently deletes your
            account, your profile and every workout log. It can't be undone.
          </Text>
          <Text style={styles.body}>
            If you can't use the app, email{' '}
            <Text style={styles.link} onPress={email}>{PRIVACY_CONTACT_EMAIL}</Text> and include
            your account ID, which is shown on the About page. Because accounts have no name or
            email attached, the account ID is the only way to find yours.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Age</Text>
          <Text style={styles.body}>
            Backcast is built for adults {MIN_USER_AGE} and over and isn't directed to children.
            If you think a child has entered data, email{' '}
            <Text style={styles.link} onPress={email}>{PRIVACY_CONTACT_EMAIL}</Text> and it will
            be deleted.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Not medical advice</Text>
          <Text style={styles.body}>
            Backcast is a planning and motivation tool, not a medical device. Check with your
            doctor before starting a new exercise program.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">Changes and contact</Text>
          <Text style={styles.body}>
            If this policy changes, the new version will be posted here with a new effective
            date. Questions go to{' '}
            <Text style={styles.link} onPress={email}>{PRIVACY_CONTACT_EMAIL}</Text>.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0F',
  },
  content: {
    paddingHorizontal: 24,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  backButton: {
    paddingVertical: 20,
  },
  backText: {
    fontSize: 16,
    color: '#4A9EFF',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  meta: {
    fontSize: 14,
    color: '#888',
    marginBottom: 28,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  body: {
    fontSize: 15,
    color: '#B0B4BA',
    lineHeight: 24,
    marginBottom: 10,
  },
  link: {
    color: '#4A9EFF',
    textDecorationLine: 'underline',
  },
});
