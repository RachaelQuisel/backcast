import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserStore } from '@/store/user-store';

const SOURCES = [
  {
    title: 'Wroblewski et al. (2011) — Master\'s athletes show no significant muscle/strength decline age 40-81',
    url: 'https://pubmed.ncbi.nlm.nih.gov/22030953/',
  },
  {
    title: 'Fitzgerald et al. (1997) — VO2 max decline: 10%/decade sedentary, 5%/decade active',
    url: 'https://pubmed.ncbi.nlm.nih.gov/9216959/',
  },
  {
    title: 'Fleg et al. (2005) — Accelerated VO2 max decline with aging (Baltimore Longitudinal Study)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/16043637/',
  },
  {
    title: 'Tanaka & Seals (2008) — Endurance exercise performance in master\'s athletes',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2375571/',
  },
  {
    title: 'Kaminsky et al. (2015) — VO2 max reference values by age and sex (FRIEND Registry, 7,783 treadmill tests)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4919021/',
  },
  {
    title: 'Mandsager et al. (2018) — Cardiorespiratory fitness and mortality (122,007 patients)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/30646252/',
  },
  {
    title: 'Peter Attia — Training for the Centenarian Decathlon',
    url: 'https://peterattiamd.com/training-for-the-centenarian-decathlon/',
  },
  {
    title: 'Annie Duke — Backcasting framework (The Peter Attia Drive #60)',
    url: 'https://peterattiamd.com/annieduke/',
  },
];

export default function About() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const deleteAccount = useUserStore((s) => s.deleteAccount);
  const userId = useUserStore((s) => s.userId);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    const result = await deleteAccount();
    setDeleting(false);
    if (result.ok) {
      setConfirming(false);
      router.replace('/');
    } else {
      setDeleteError(result.error);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <Text style={styles.title}>About Backcast</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What this app does</Text>
          <Text style={styles.body}>
            Backcast uses a concept called backcasting — working backwards from the future you
            want — to calculate what your body needs to be capable of right now.
          </Text>
          <Text style={styles.body}>
            Pick the things you want to do at 80 (or 90, or 100), and the app shows you the
            strength and fitness targets you should be hitting today. Then track your progress
            over time.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How the math works</Text>
          <Text style={styles.body}>
            This app uses Peter Attia's Centenarian Decathlon thresholds — the strength and
            fitness levels Attia argues are needed for an independent old age. You pick when
            you want to still be capable of those thresholds (age 70, 80, 90, or 100), and the
            app backcasts along an age-dependent decline curve: strength peaks in your late
            20s to early 30s, then the loss accelerates decade over decade.
          </Text>
          <Text style={styles.body}>
            • <Text style={styles.bodyEmphasis}>30s and 40s: ~7.5% per decade.</Text> Gradual
            loss of fast-twitch muscle fibers and subtle hormonal shifts; usually unnoticed in
            daily life.
          </Text>
          <Text style={styles.body}>
            • <Text style={styles.bodyEmphasis}>50s and 60s: ~13.5% per decade.</Text> Sharper
            declines in anabolic hormones and loss of active motor units.
          </Text>
          <Text style={styles.body}>
            • <Text style={styles.bodyEmphasis}>70 and beyond: ~30% per decade.</Text> Steep
            decline in power, balance, and motor-unit recruitment — everyday movements like
            standing up from a chair start to feel heavier.
          </Text>
          <Text style={styles.body}>
            Those rates are for adults who don't train. Strength falls 2 to 5 times faster
            than muscle mass — fast-twitch fibers atrophy first, the nervous system gets less
            efficient at recruiting whole motor units at once, and fat accumulates inside
            muscle tissue, reducing force per square inch. Muscles that look only slightly
            smaller can be much weaker.
          </Text>
          <Text style={styles.body}>
            The good news: most of this is disuse, not an unchangeable sentence. Adults who
            strength train 2-3 times a week build strength at rates similar to younger adults,
            shifting functional age back 15 to 20 years. Choosing "active" in this app applies
            that shift — your curve is computed as if you were 15 years younger. Change
            activity level any time and the math recalibrates.
          </Text>
          <Text style={styles.body}>
            VO2 max works differently. Aerobic fitness doesn't decline like strength, so the app
            doesn't run it through this curve. The default VO2 max goal is to be in the top 25% for
            your age and sex at your goal age, and today's target is the top 25% for your age and
            sex today. If you set your own goal, today's target keeps the same standing for your
            age that your goal has at your goal age. These come from real treadmill tests of more than 7,000 adults (the FRIEND
            Registry, Kaminsky et al. 2015), so a target is never higher than people actually reach.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Important caveats</Text>
          <Text style={styles.body}>
            The creator of this app is not a medical professional. This app is not medical
            advice. It is a motivational tool designed to help you think ahead about your
            physical future.
          </Text>
          <Text style={styles.body}>
            These targets are guideposts, not pass/fail grades. Your real trajectory will have
            ups, downs, injuries, illness, and life events. The decline is not a smooth curve —
            it's fits and bumps.
          </Text>
          <Text style={styles.body}>
            Don't treat these numbers as ceilings ("I hit my target, I can relax") or floors
            ("I'm behind, why bother"). The value is in having a direction.
          </Text>
          <Text style={styles.body}>
            Do your own research. Talk to your doctor. Use this as one tool among many.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sources & further reading</Text>
          {SOURCES.map((source, i) => (
            <Pressable
              key={i}
              style={styles.sourceRow}
              onPress={() => Linking.openURL(source.url)}
            >
              <Text style={styles.sourceText}>{source.title}</Text>
              <Text style={styles.sourceLink}>↗</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Image credits</Text>
          <Text style={styles.body}>
                        The farmer's walk and front squat animations are original illustrations drawn for this app. The deadlift, overhead press and Turkish get-up come from Pexels stock videos, used under the Pexels License. The tread water video is by @swim_mydream on Instagram, used with permission. Details live in LICENSES-thirdparty.md in the repository.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your data</Text>
          <Text style={styles.body}>
            Backcast stores only what you enter: your age, sex, weight, goals and workout logs,
            tied to a random account ID with no name or email. No ads, no tracking.
          </Text>
          {userId && (
            <Text style={styles.body}>
              Your account ID: <Text style={styles.accountId} selectable>{userId}</Text>
            </Text>
          )}
          <Pressable
            style={styles.sourceRow}
            onPress={() => router.push('/privacy')}
            accessibilityRole="link"
          >
            <Text style={styles.sourceText}>Privacy policy</Text>
            <Text style={styles.sourceLink}>→</Text>
          </Pressable>

          {!confirming ? (
            <Pressable
              style={styles.deleteButton}
              onPress={() => setConfirming(true)}
              accessibilityRole="button"
            >
              <Text style={styles.deleteButtonText}>Delete my data</Text>
            </Pressable>
          ) : (
            <View style={styles.confirmBox} accessibilityLiveRegion="polite">
              <Text style={styles.confirmTitle}>Delete everything?</Text>
              <Text style={styles.body}>
                This permanently deletes your account, your profile, your goals and every workout
                log. It can't be undone. The app will start over from the beginning.
              </Text>
              {deleteError && <Text style={styles.errorText}>{deleteError}</Text>}
              <View style={styles.confirmRow}>
                <Pressable
                  style={[styles.cancelButton, deleting && styles.buttonDisabled]}
                  onPress={() => {
                    setConfirming(false);
                    setDeleteError(null);
                  }}
                  disabled={deleting}
                  accessibilityRole="button"
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.confirmDeleteButton, deleting && styles.buttonDisabled]}
                  onPress={handleDelete}
                  disabled={deleting}
                  accessibilityRole="button"
                >
                  <Text style={styles.confirmDeleteText}>
                    {deleting ? 'Deleting…' : 'Delete everything'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>The backcasting philosophy</Text>
          <Text style={styles.quote}>
            "What do you want your body to function like the day before you take your last
            breath?"
          </Text>
          <Text style={styles.quoteAttr}>— Peter Attia</Text>
          <Text style={styles.body}>
            The backcasting framework comes from decision strategist Annie Duke. Instead of
            forecasting where you're headed, you imagine the future you want and work backwards
            to figure out what has to be true right now.
          </Text>
          <Text style={styles.body}>
            This isn't a prediction about your decline. It's a decision about your present.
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
    marginBottom: 28,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  body: {
    fontSize: 15,
    color: '#999',
    lineHeight: 24,
    marginBottom: 10,
  },
  bodyEmphasis: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  quote: {
    fontSize: 17,
    color: '#CCC',
    fontStyle: 'italic',
    lineHeight: 26,
    marginBottom: 4,
    paddingLeft: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#4A9EFF',
  },
  quoteAttr: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    paddingLeft: 16,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1A1A2A',
    gap: 8,
  },
  sourceText: {
    flex: 1,
    fontSize: 14,
    color: '#4A9EFF',
    lineHeight: 20,
  },
  sourceLink: {
    fontSize: 14,
    color: '#666',
  },
  accountId: {
    color: '#FFFFFF',
    fontFamily: 'monospace',
    fontSize: 13,
  },
  deleteButton: {
    marginTop: 20,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF6B6B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6B6B',
  },
  confirmBox: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF6B6B',
    backgroundColor: '#1F1214',
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#FF8A8A',
    marginBottom: 10,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  cancelButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  confirmDeleteButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#D93B3B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
