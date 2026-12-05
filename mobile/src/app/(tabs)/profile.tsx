import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { StatTile } from '@/components/StatTile';
import { Text } from '@/components/Text';
import { isSignalActive } from '@/lib/signals';
import { useApp } from '@/store/AppProvider';
import { colors, gradients, radius, spacing } from '@/theme';

const PRIVACY_FACTS = [
  {
    icon: 'finger-print-outline' as const,
    title: 'Anonymous internal ID',
    body: 'Reports use a rotating member ID. Reviewers never see your name or account.',
  },
  {
    icon: 'lock-closed-outline' as const,
    title: 'Restricted evidence',
    body: 'Submitted evidence is visible only to authorised reviewers and you.',
  },
  {
    icon: 'git-pull-request-outline' as const,
    title: 'Appeals & re-review',
    body: 'Every protection entry can be appealed and moved back to watchlist.',
  },
  {
    icon: 'people-outline' as const,
    title: 'Anti-abuse limits',
    body: 'Report limits and independent confirmation help prevent coordinated misuse.',
  },
];

const PHASES = [
  {
    title: 'Phase 1 — Functional prototype',
    status: 'Done',
    tone: 'done' as const,
    points: [
      'Companion feed with local hide / blur filtering',
      'Quick-flag reporting wired into the incident flow',
      'AI-assisted detection (English, Amharic, transliterated)',
    ],
  },
  {
    title: 'Phase 2 — Community protection',
    status: 'Done',
    tone: 'done' as const,
    points: [
      'Synced Community Shield protection lists',
      'Real-time list reconciliation without reloading views',
      'Community verification and appeal actions',
    ],
  },
  {
    title: 'Phase 3 — Expansion',
    status: 'In progress',
    tone: 'progress' as const,
    points: [
      'Additional platforms and view coverage',
      'Selector health monitoring against layout changes',
      'Mobile workflows and DM reporting',
    ],
  },
];

function PhaseBadge({ tone, status }: { tone: 'done' | 'progress'; status: string }) {
  return (
    <Badge
      label={status}
      icon={tone === 'done' ? 'checkmark-circle' : 'time-outline'}
      fg={tone === 'done' ? colors.green : colors.amber}
      bg={tone === 'done' ? colors.greenSoft : colors.amberSoft}
    />
  );
}

export default function ProfileScreen() {
  const {
    stats,
    identityVerified,
    setIdentityVerified,
    resetDemo,
    protection,
    sync,
  } = useApp();

  const protectedCount = protection.filter(
    (p) => p.status === 'verified' && isSignalActive(p),
  ).length;

  return (
    <Screen scroll>
      <View style={styles.topRow}>
        <View style={styles.heading}>
          <Text variant="h1">Profile & privacy</Text>
          <Text variant="small" color={colors.textMuted}>
            Your anonymity, verification and companion settings.
          </Text>
        </View>
        <Badge
          label="Member 1"
          icon="construct-outline"
          fg={colors.primary}
          bg={colors.primarySoft}
          size="md"
        />
      </View>

      <Card style={styles.identity} tone="elevated">
        <Avatar name="A 2291" color={colors.primary} size={56} />
        <View style={styles.flex}>
          <Text variant="h3">Anonymous member A-2291</Text>
          <Text variant="small" color={colors.textMuted}>
            Companion & Feed Filtering Lead
          </Text>
          <View style={styles.identityBadges}>
            <Badge
              label={identityVerified ? 'Fayda verified' : 'Fayda not linked'}
              icon={identityVerified ? 'checkmark-circle' : 'id-card-outline'}
              fg={identityVerified ? colors.green : colors.textMuted}
              bg={identityVerified ? colors.greenSoft : colors.bgElevated}
            />
            <Badge
              label="Identity hidden"
              icon="eye-off-outline"
              fg={colors.violet}
              bg={colors.violetSoft}
            />
          </View>
        </View>
      </Card>

      <Card style={styles.fayda} tone="soft">
        <View style={styles.faydaHeader}>
          <View style={styles.faydaIcon}>
            <Ionicons name="shield-checkmark-outline" size={17} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <Text variant="small" weight="700">
              Fayda digital ID verification
            </Text>
            <Text variant="tiny" color={colors.textMuted} style={styles.faydaText}>
              Proposed eligibility check via Fayda / eSignet OIDC — subject to official
              authorization. Only a yes/no eligibility result is stored, never your
              identity claims.
            </Text>
          </View>
        </View>
        <Button
          label={identityVerified ? 'Verification confirmed (demo)' : 'Simulate Fayda check'}
          icon={identityVerified ? 'checkmark-circle-outline' : 'id-card-outline'}
          tone={identityVerified ? 'subtle' : 'secondary'}
          onPress={() => setIdentityVerified(!identityVerified)}
          full
        />
      </Card>

      <View style={styles.statsRow}>
        <StatTile
          icon="flag-outline"
          value={stats.personalFlags}
          label="your flags"
          tint={colors.primary}
          tintBg={colors.primarySoft}
        />
        <StatTile
          icon="shield-checkmark-outline"
          value={protectedCount}
          label="protected"
          tint={colors.green}
          tintBg={colors.greenSoft}
        />
        <StatTile
          icon="eye-off-outline"
          value={stats.feedHidden + stats.feedBlurred}
          label="filtered now"
          tint={colors.blue}
          tintBg={colors.blueSoft}
        />
      </View>

      <Card style={styles.section}>
        <SectionHeader
          title="Privacy safeguards"
          subtitle="Built into the prototype, not bolted on."
          icon="lock-closed-outline"
        />
        <View style={styles.facts}>
          {PRIVACY_FACTS.map((fact) => (
            <View key={fact.title} style={styles.fact}>
              <View style={styles.factIcon}>
                <Ionicons name={fact.icon} size={15} color={colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text variant="small" weight="700">
                  {fact.title}
                </Text>
                <Text variant="tiny" color={colors.textMuted} style={styles.factBody}>
                  {fact.body}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.section}>
        <SectionHeader
          title="Companion build"
          subtitle="Member 1 responsibilities across phases."
          icon="rocket-outline"
        />
        <View style={styles.phases}>
          {PHASES.map((phase) => (
            <View key={phase.title} style={styles.phase}>
              <View style={styles.phaseHead}>
                <Text variant="small" weight="700" style={styles.flex}>
                  {phase.title}
                </Text>
                <PhaseBadge tone={phase.tone} status={phase.status} />
              </View>
              {phase.points.map((point) => (
                <View key={point} style={styles.point}>
                  <Ionicons
                    name={phase.tone === 'done' ? 'checkmark-circle' : 'ellipse-outline'}
                    size={13}
                    color={phase.tone === 'done' ? colors.green : colors.textFaint}
                  />
                  <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
                    {point}
                  </Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      </Card>

      <LinearGradient
        colors={gradients.brand}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.about}
      >
        <Ionicons name="shield-half" size={72} color="rgba(255,255,255,0.08)" style={styles.aboutMark} />
        <Text variant="label" color="rgba(255,255,255,0.65)">
          About Kaleziah
        </Text>
        <Text variant="h3" style={styles.aboutTitle}>
          Her Voice. Her Safety. Our Protection.
        </Text>
        <Text variant="small" color="rgba(255,255,255,0.75)" style={styles.aboutBody}>
          Kaleziah turns individual reports into collective protection. One woman reports,
          the community reviews, and everyone can be protected from repeated online abuse.
        </Text>
        <View style={styles.aboutStats}>
          <Text variant="tiny" color="rgba(255,255,255,0.65)" weight="600">
            Cache rev {sync.revision} · {sync.updatesApplied} remote updates applied
          </Text>
        </View>
      </LinearGradient>

      <Card style={styles.section}>
        <SectionHeader
          title="Demo controls"
          subtitle="Reset the seeded data to run the flow again."
          icon="refresh-outline"
        />
        <Button
          label="Reset demo data"
          icon="refresh-outline"
          tone="danger"
          full
          onPress={resetDemo}
        />
        <Text variant="tiny" color={colors.textFaint} style={styles.resetNote}>
          This clears local reports, protection tweaks and verification state, then
          restores the Community Shield seed list.
        </Text>
      </Card>

      <Text variant="tiny" color={colors.textFaint} style={styles.version}>
        Kaleziah Companion · Prototype v1.0 · Phase 1–2 demo build
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  heading: { flex: 1, gap: 4 },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  identityBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: spacing.xs },
  fayda: { gap: spacing.sm, marginTop: spacing.md },
  faydaHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  faydaIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  faydaText: { lineHeight: 15, marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  section: { gap: spacing.sm, marginTop: spacing.md },
  facts: { gap: spacing.md },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  factIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  factBody: { lineHeight: 15, marginTop: 1 },
  phases: { gap: spacing.md },
  phase: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: 6,
  },
  phaseHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  about: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.xs,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  aboutMark: { position: 'absolute', right: -10, top: -14 },
  aboutTitle: { marginTop: 2 },
  aboutBody: { lineHeight: 19 },
  aboutStats: { marginTop: spacing.sm },
  resetNote: { lineHeight: 15 },
  version: { textAlign: 'center', marginTop: spacing.lg },
});
