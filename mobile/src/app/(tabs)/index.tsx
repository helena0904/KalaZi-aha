import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { PostCard } from '@/components/PostCard';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { Text } from '@/components/Text';
import { Toggle } from '@/components/Toggle';
import { companionHealth } from '@/lib/companion';
import { relativeFromIso } from '@/lib/format';
import { isSignalActive } from '@/lib/signals';
import { useApp } from '@/store/AppProvider';
import { colors, gradients, radius, spacing } from '@/theme';
import type { Platform } from '@/types';

const PLATFORM_OPTIONS: (Platform | 'All')[] = [
  'All',
  'Facebook',
  'Instagram',
  'TikTok',
];

function MiniStat({ value, label }: { value: string | number; label: string }) {
  return (
    <View style={styles.miniStat}>
      <Text variant="h3" color={colors.text}>
        {value}
      </Text>
      <Text variant="tiny" color={colors.textMuted} weight="600">
        {label}
      </Text>
    </View>
  );
}

export default function FeedScreen() {
  const {
    feed,
    stats,
    settings,
    sync,
    updateSettings,
    quickFlag,
    syncNow,
    simulateIncoming,
    protection,
  } = useApp();

  const filteredCount = stats.feedHidden + stats.feedBlurred;
  const health = companionHealth(
    settings.shieldEnabled,
    sync.connected,
    sync.syncing,
  );
  const healthColors = {
    active: { fg: colors.green, bg: colors.greenSoft },
    paused: { fg: colors.textMuted, bg: colors.bgElevated },
    cached: { fg: colors.amber, bg: colors.amberSoft },
    syncing: { fg: colors.blue, bg: colors.blueSoft },
  }[health.tone];
  const protectedCount = protection.filter(
    (p) => p.status === 'verified' && isSignalActive(p),
  ).length;

  return (
    <Screen padded={false}>
      <FlatList
        data={feed.items}
        keyExtractor={(item) => item.post.id}
        renderItem={({ item }) => (
          <PostCard
            item={item}
            showPlaceholders={settings.showPlaceholders}
            onQuickFlag={() => quickFlag(item.post.id)}
            onReport={() => {
              const draft = item.metadata;
              router.push({
                pathname: '/report',
                params: {
                  ...draft,
                  handle: item.account.handle,
                  displayName: item.account.displayName,
                  content: item.post.content,
                  postId: item.post.id,
                  accountId: item.account.id,
                  token: draft.updated_at,
                },
              });
            }}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <LinearGradient
                colors={gradients.brandBright}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logo}
              >
                <Ionicons name="shield-checkmark" size={21} color="#04121A" />
              </LinearGradient>
              <View style={styles.brandText}>
                <Text variant="h3">Kaleziah</Text>
                <Text variant="tiny" color={colors.textMuted} weight="600">
                  Her Voice · Her Safety · Our Protection
                </Text>
              </View>
              <Badge
                label="A-2291"
                icon="person-circle-outline"
                fg={colors.textMuted}
                bg={colors.bgElevated}
              />
            </View>

            <LinearGradient
              colors={gradients.hero}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.hero}
            >
              <Ionicons
                name="shield-half"
                size={130}
                color="rgba(255,255,255,0.05)"
                style={styles.heroWatermark}
              />
              <View style={styles.heroTop}>
                <View
                  style={[
                    styles.activePill,
                    { backgroundColor: healthColors.bg },
                  ]}
                >
                  <View
                    style={[styles.liveDot, { backgroundColor: healthColors.fg }]}
                  />
                  <Text variant="tiny" weight="700" color={healthColors.fg}>
                    {health.label.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.liveSync}>
                  <Ionicons
                    name={
                      sync.syncing
                        ? 'sync'
                        : sync.connected
                          ? 'cloud-done-outline'
                          : 'cloud-offline-outline'
                    }
                    size={13}
                    color={colors.textMuted}
                  />
                  <Text variant="tiny" color={colors.textMuted} weight="600">
                    {sync.syncing
                      ? 'Syncing…'
                      : sync.connected
                        ? `Synced ${relativeFromIso(sync.cacheUpdatedAt)}`
                        : 'Using cached list'}
                  </Text>
                </View>
              </View>

              <Text variant="h1" style={styles.heroTitle}>
                {settings.shieldEnabled ? 'Your feed is shielded.' : 'Your shield is off.'}
              </Text>
              <Text variant="small" color={colors.textMuted} style={styles.heroSub}>
                {settings.shieldEnabled
                  ? 'Posts from verified harmful accounts are filtered on this device before you see them.'
                  : 'All posts are visible. Turn the shield on to filter protected accounts again.'}
              </Text>

              <View style={styles.heroStats}>
                <MiniStat value={filteredCount} label="filtered now" />
                <View style={styles.heroDivider} />
                <MiniStat value={protectedCount} label="protected accounts" />
                <View style={styles.heroDivider} />
                <MiniStat value={stats.feedFlagged} label="AI flags" />
              </View>
            </LinearGradient>

            <Card style={styles.controls} tone="elevated">
              <View style={styles.controlRow}>
                <View style={styles.controlIcon}>
                  <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
                </View>
                <View style={styles.controlText}>
                  <Text variant="title">Community Shield</Text>
                  <Text variant="tiny" color={colors.textMuted}>
                    {settings.shieldEnabled
                      ? `Filtering ${protectedCount} verified account${protectedCount === 1 ? '' : 's'}`
                      : 'Off — nothing is being filtered'}
                  </Text>
                </View>
                <Toggle
                  value={settings.shieldEnabled}
                  onChange={(value) => updateSettings({ shieldEnabled: value })}
                  accessibilityLabel="Toggle Community Shield"
                />
              </View>

              <View style={styles.controlDivider} />

              <View style={styles.modeRow}>
                <Text variant="small" color={colors.textMuted} weight="600">
                  Filter style
                </Text>
                <View style={styles.modeControl}>
                  <Segmented
                    options={[
                      { label: 'Hide', value: 'hide', icon: 'eye-off-outline' },
                      { label: 'Blur', value: 'blur', icon: 'water-outline' },
                    ]}
                    value={settings.filterMode}
                    onChange={(value) =>
                      updateSettings({ filterMode: value === 'blur' ? 'blur' : 'hide' })
                    }
                  />
                </View>
              </View>
            </Card>

            <View style={styles.demoRow}>
              <Button
                label="Simulate incoming"
                icon="download-outline"
                tone="secondary"
                size="sm"
                onPress={simulateIncoming}
              />
              <Button
                label={sync.syncing ? 'Syncing…' : 'Retry sync'}
                icon="sync-outline"
                tone="ghost"
                size="sm"
                loading={sync.syncing}
                onPress={syncNow}
              />
            </View>

            <View style={styles.summaryRow}>
              <Badge
                label={`${feed.items.length} shown`}
                icon="list-outline"
                fg={colors.textMuted}
                bg={colors.bgElevated}
              />
              <Badge
                label={`${stats.feedHidden} hidden`}
                icon="shield-checkmark-outline"
                fg={colors.green}
                bg={colors.greenSoft}
              />
              {stats.feedBlurred > 0 ? (
                <Badge
                  label={`${stats.feedBlurred} blurred`}
                  icon="eye-off-outline"
                  fg={colors.blue}
                  bg={colors.blueSoft}
                />
              ) : null}
              <Badge
                label={`${stats.feedFlagged} AI`}
                icon="sparkles-outline"
                fg={colors.amber}
                bg={colors.amberSoft}
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.platforms}
            >
              {PLATFORM_OPTIONS.map((platform) => (
                <Chip
                  key={platform}
                  label={platform}
                  size="sm"
                  selected={settings.platform === platform}
                  onPress={() => updateSettings({ platform })}
                  icon={platform === 'All' ? 'apps-outline' : 'globe-outline'}
                />
              ))}
            </ScrollView>

            <View style={styles.infoRow}>
              <Ionicons name="information-circle-outline" size={13} color={colors.textFaint} />
              <Text variant="tiny" color={colors.textFaint} style={styles.infoText}>
                Demo companion view. In production the Kaleziah extension applies the same
                rules to the live platform feed.
              </Text>
            </View>

            <View style={styles.feedLabelRow}>
              <Text variant="label" color={colors.textFaint}>
                Companion feed
              </Text>
              <Text variant="tiny" color={colors.textFaint}>
                {sync.revision > 0 ? `list rev ${sync.revision}` : ''}
              </Text>
            </View>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <Card style={styles.howCard}>
              <Text variant="label" color={colors.primary}>
                How filtering works
              </Text>
              <View style={styles.steps}>
                {[
                  { icon: 'scan-outline' as const, title: 'Detect', body: 'The companion scans supported views as they load.' },
                  { icon: 'git-compare-outline' as const, title: 'Match', body: 'Accounts are matched against your synced protection list.' },
                  { icon: 'eye-off-outline' as const, title: 'Hide', body: 'Matches are hidden or blurred locally — instantly.' },
                ].map((step) => (
                  <View key={step.title} style={styles.step}>
                    <View style={styles.stepIcon}>
                      <Ionicons name={step.icon} size={16} color={colors.primary} />
                    </View>
                    <View style={styles.stepTexts}>
                      <Text variant="small" weight="700">
                        {step.title}
                      </Text>
                      <Text variant="tiny" color={colors.textMuted} style={styles.stepBody}>
                        {step.body}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/shield')}
                style={({ pressed }) => [styles.shieldLink, pressed && { opacity: 0.6 }]}
              >
                <Ionicons name="shield-checkmark-outline" size={14} color={colors.primary} />
                <Text variant="tiny" weight="700" color={colors.primary}>
                  Open my protection list
                </Text>
                <Ionicons name="chevron-forward" size={13} color={colors.primary} />
              </Pressable>
            </Card>
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: 120,
  },
  separator: { height: spacing.sm + 2 },
  header: { gap: spacing.md, paddingBottom: spacing.sm },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: { flex: 1 },
  hero: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.xs,
    overflow: 'hidden',
  },
  heroWatermark: { position: 'absolute', right: -24, top: -12 },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(52, 211, 153, 0.14)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.green },
  liveSync: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroTitle: { fontSize: 26, lineHeight: 32 },
  heroSub: { lineHeight: 19, maxWidth: '92%' },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    backgroundColor: 'rgba(5, 9, 15, 0.35)',
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  miniStat: { flex: 1, gap: 0 },
  heroDivider: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.08)' },
  controls: { gap: spacing.sm },
  controlRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  controlIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  controlText: { flex: 1, gap: 1 },
  controlDivider: { height: 1, backgroundColor: colors.border },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  modeControl: { width: 168 },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  platforms: { gap: 6, paddingRight: spacing.lg },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  infoText: { flex: 1, lineHeight: 15 },
  feedLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  footer: { marginTop: spacing.md },
  howCard: { gap: spacing.sm },
  steps: { gap: spacing.sm },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  stepIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  stepTexts: { flex: 1 },
  stepBody: { lineHeight: 16 },
  shieldLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
