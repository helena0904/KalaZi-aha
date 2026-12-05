import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Segmented } from '@/components/Segmented';
import { ShieldRow } from '@/components/ShieldRow';
import { Text } from '@/components/Text';
import { Toggle } from '@/components/Toggle';
import { coverageMeta, PLATFORM_PROFILES } from '@/data/platforms';
import { companionHealth } from '@/lib/companion';
import { platformIcon, relativeFromIso } from '@/lib/format';
import { isSignalActive } from '@/lib/signals';
import { useApp } from '@/store/AppProvider';
import { colors, gradients, radius, spacing } from '@/theme';
import type { ProtectionEntry } from '@/types';

type ListFilter = 'all' | 'verified' | 'pending' | 'personal';

const FILTERS: { label: string; value: ListFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Verified', value: 'verified' },
  { label: 'Pending', value: 'pending' },
  { label: 'Mine', value: 'personal' },
];

const EVENT_ICON: Record<string, { icon: React.ComponentProps<typeof Ionicons>['name']; color: string }> = {
  sync: { icon: 'sync-outline', color: colors.textMuted },
  verified: { icon: 'shield-checkmark-outline', color: colors.green },
  added: { icon: 'add-circle-outline', color: colors.blue },
  removed: { icon: 'remove-circle-outline', color: colors.rose },
  expired: { icon: 'time-outline', color: colors.amber },
  withdrawn: { icon: 'close-circle-outline', color: colors.textMuted },
};

function SettingRow({
  icon,
  title,
  subtitle,
  right,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  right: React.ReactNode;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={16} color={colors.primary} />
      </View>
      <View style={styles.settingText}>
        <Text variant="small" weight="700">
          {title}
        </Text>
        <Text variant="tiny" color={colors.textMuted} style={styles.settingSub}>
          {subtitle}
        </Text>
      </View>
      {right}
    </View>
  );
}

export default function ShieldScreen() {
  const {
    protection,
    settings,
    sync,
    updateSettings,
    syncNow,
    removeProtection,
    appealProtection,
  } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ListFilter>('all');
  const health = companionHealth(
    settings.shieldEnabled,
    sync.connected,
    sync.syncing,
  );
  const healthColor =
    health.tone === 'active'
      ? colors.green
      : health.tone === 'syncing'
        ? colors.blue
        : health.tone === 'cached'
          ? colors.amber
          : colors.textMuted;
  const healthBackground =
    health.tone === 'active'
      ? colors.greenSoft
      : health.tone === 'syncing'
        ? colors.blueSoft
        : health.tone === 'cached'
          ? colors.amberSoft
          : colors.bgElevated;

  const verified = protection.filter(
    (p) =>
      isSignalActive(p) &&
      p.status === 'verified' &&
      p.source === 'community',
  ).length;
  const personal = protection.filter((p) => p.source === 'personal').length;
  const pending = protection.filter(
    (p) =>
      p.source === 'community' &&
      !(isSignalActive(p) && p.status === 'verified'),
  ).length;

  const items = useMemo(() => {
    const order: Record<string, number> = { verified: 0, watchlist: 1, pending: 2 };
    return protection
      .filter((entry) => {
        if (filter === 'verified') {
          return (
            isSignalActive(entry) &&
            entry.status === 'verified' &&
            entry.source === 'community'
          );
        }
        if (filter === 'pending') {
          return (
            entry.source === 'community' &&
            !(isSignalActive(entry) && entry.status === 'verified')
          );
        }
        if (filter === 'personal') return entry.source === 'personal';
        return true;
      })
      .filter((entry) => {
        if (!query.trim()) return true;
        const q = query.trim().toLowerCase();
        return (
          entry.handle.toLowerCase().includes(q) ||
          entry.displayName.toLowerCase().includes(q) ||
          entry.categories.some((c) => c.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => order[a.status] - order[b.status]);
  }, [protection, filter, query]);

  return (
    <Screen scroll>
      <View style={styles.topRow}>
        <View style={styles.heading}>
          <Text variant="h1">Community Shield</Text>
          <Text variant="small" color={colors.textMuted}>
            Accounts that are filtered across your supported views.
          </Text>
        </View>
        <Badge
          label={health.label}
          icon={
            health.tone === 'active'
              ? 'shield-checkmark'
              : health.tone === 'cached'
                ? 'cloud-offline-outline'
                : 'shield-outline'
          }
          fg={healthColor}
          bg={healthBackground}
          size="md"
        />
      </View>

      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Ionicons
          name="shield-checkmark"
          size={110}
          color="rgba(255,255,255,0.05)"
          style={styles.watermark}
        />
        <View style={styles.heroHeader}>
          <View style={styles.heroShield}>
            <Ionicons name="shield-checkmark" size={22} color="#04121A" />
          </View>
          <View style={styles.flex}>
            <Text variant="title">Protection list</Text>
            <Text variant="tiny" color={colors.textMuted}>
              {settings.filterMode === 'hide' ? 'Hidden' : 'Blurred'} in your feed ·{' '}
              {settings.aiDetection ? 'AI on' : 'AI off'}
            </Text>
          </View>
        </View>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <Text variant="h2">{verified}</Text>
            <Text variant="tiny" color={colors.textMuted} weight="600">
              verified
            </Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <Text variant="h2">{personal}</Text>
            <Text variant="tiny" color={colors.textMuted} weight="600">
              your flags
            </Text>
          </View>
          <View style={styles.heroStatDivider} />
          <View style={styles.heroStat}>
            <Text variant="h2">{pending}</Text>
            <Text variant="tiny" color={colors.textMuted} weight="600">
              review / inactive
            </Text>
          </View>
        </View>
      </LinearGradient>

      <Card style={styles.section}>
        <SectionHeader
          title="Protection list sync"
          subtitle="Remote sync is not configured; filtering continues from the local cache."
          icon="cloud-outline"
          actionLabel="Retry connection"
          onAction={syncNow}
        />
        <View style={styles.syncRow}>
          <View style={[styles.syncDot, { backgroundColor: healthColor }]} />
          <Text variant="small" color={healthColor} weight="700">
            {health.label}
          </Text>
          <Text variant="tiny" color={colors.textFaint}>
            · cache rev {sync.revision} · updated {relativeFromIso(sync.cacheUpdatedAt)}
          </Text>
        </View>
        <View style={styles.syncMetrics}>
          <View style={styles.syncMetric}>
            <Text variant="h3">{sync.updatesApplied}</Text>
            <Text variant="tiny" color={colors.textMuted} weight="600">
              updates applied
            </Text>
          </View>
          <View style={styles.syncMetric}>
            <Text variant="h3">{protection.length}</Text>
            <Text variant="tiny" color={colors.textMuted} weight="600">
              list entries
            </Text>
          </View>
          <View style={styles.syncMetric}>
            <Text variant="h3">Unavailable</Text>
            <Text variant="tiny" color={colors.textMuted} weight="600">
              remote sync
            </Text>
          </View>
        </View>
        <View style={styles.events}>
          {sync.events.slice(0, 3).map((event) => {
            const meta = EVENT_ICON[event.kind] ?? EVENT_ICON.sync;
            return (
              <View key={event.id} style={styles.eventRow}>
                <Ionicons name={meta.icon} size={13} color={meta.color} />
                <Text variant="tiny" color={colors.textMuted} style={styles.flex} numberOfLines={1}>
                  {event.message}
                </Text>
                <Text variant="tiny" color={colors.textFaint}>
                  {relativeFromIso(event.at)}
                </Text>
              </View>
            );
          })}
        </View>
        <Text variant="tiny" color={colors.textFaint}>
          Community status remains authoritative on the backend. No status is inferred
          locally while remote sync is unavailable; expired or withdrawn entries stop
          filtering based on their cached state.
        </Text>
        <Button
          label="Retry remote sync"
          icon="cloud-download-outline"
          tone="secondary"
          full
          onPress={syncNow}
        />
      </Card>

      <Card style={styles.section}>
        <SectionHeader
          title="Filtering preferences"
          subtitle="Tune how the companion handles protected content."
          icon="options-outline"
        />

        <SettingRow
          icon="shield-checkmark-outline"
          title="Community Shield"
          subtitle="Filter verified accounts across supported views"
          right={
            <Toggle
              value={settings.shieldEnabled}
              onChange={(value) => updateSettings({ shieldEnabled: value })}
              accessibilityLabel="Toggle Community Shield"
            />
          }
        />

        <View style={styles.settingDivider} />

        <View style={styles.modeBlock}>
          <Text variant="small" weight="700">
            Default filter style
          </Text>
          <Segmented
            scroll
            options={[
              { label: 'Hide completely', value: 'hide', icon: 'eye-off-outline' },
              { label: 'Blur / reveal', value: 'blur', icon: 'water-outline' },
            ]}
            value={settings.filterMode}
            onChange={(value) =>
              updateSettings({ filterMode: value === 'blur' ? 'blur' : 'hide' })
            }
          />
        </View>

        <View style={styles.settingDivider} />

        <SettingRow
          icon="eye-outline"
          title="Show filter placeholders"
          subtitle="Explain why a post was hidden in the feed"
          right={
            <Toggle
              value={settings.showPlaceholders}
              onChange={(value) => updateSettings({ showPlaceholders: value })}
              accessibilityLabel="Toggle filter placeholders"
            />
          }
        />

        <SettingRow
          icon="sparkles-outline"
          title="On-device AI detection"
          subtitle="Highlight possible abuse even when not yet reported"
          right={
            <Toggle
              value={settings.aiDetection}
              onChange={(value) => updateSettings({ aiDetection: value })}
              accessibilityLabel="Toggle AI detection"
            />
          }
        />

        <SettingRow
          icon="notifications-outline"
          title="Notify on new protection"
          subtitle="Alert me when the community shields an account"
          right={
            <Toggle
              value={settings.notifyOnNewShield}
              onChange={(value) => updateSettings({ notifyOnNewShield: value })}
              accessibilityLabel="Toggle protection notifications"
            />
          }
        />

        <SettingRow
          icon="sync-outline"
          title="Auto-sync protection list"
          subtitle="Unavailable until the backend sync adapter is configured"
          right={
            <Toggle
              value={false}
              disabled
              onChange={(value) => updateSettings({ autoSync: value })}
              accessibilityLabel="Toggle auto sync"
            />
          }
        />
      </Card>

      <Card style={styles.section}>
        <SectionHeader
          title="Platform coverage"
          subtitle="Selector health is monitored for layout changes."
          icon="layers-outline"
        />
        <View style={styles.platforms}>
          {PLATFORM_PROFILES.map((profile) => {
            const meta = coverageMeta(profile.status);
            return (
              <View key={profile.platform} style={styles.platform}>
                <View style={styles.platformTop}>
                  <View style={styles.platformIcon}>
                    <Ionicons
                      name={platformIcon(profile.platform)}
                      size={15}
                      color={profile.status === 'planned' ? colors.textFaint : colors.text}
                    />
                  </View>
                  <View style={styles.flex}>
                    <View style={styles.platformNameRow}>
                      <Text variant="small" weight="700">
                        {profile.platform}
                      </Text>
                      <Badge label={meta.label} fg={meta.fg} bg={meta.bg} size="sm" />
                    </View>
                    <Text variant="tiny" color={colors.textMuted}>
                      {profile.scope}
                    </Text>
                  </View>
                  {profile.status !== 'planned' ? (
                    <Text variant="tiny" weight="700" color={meta.fg}>
                      {profile.health}%
                    </Text>
                  ) : null}
                </View>
                {profile.status !== 'planned' ? (
                  <>
                    <ProgressBar
                      value={profile.health / 100}
                      color={meta.fg}
                      height={4}
                    />
                    <Text variant="tiny" color={colors.textFaint} style={styles.platformNote}>
                      {profile.note}
                    </Text>
                  </>
                ) : (
                  <Text variant="tiny" color={colors.textFaint} style={styles.platformNote}>
                    {profile.note}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      </Card>

      <View style={styles.listSection}>
        <SectionHeader
          title="Protection list"
          subtitle={`${items.length} entr${items.length === 1 ? 'y' : 'ies'}`}
          icon="list-outline"
        />

        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={16} color={colors.textFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search handle, name or behavior"
            placeholderTextColor={colors.textFaint}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <Segmented
          scroll
          options={FILTERS.map((f) => ({ label: f.label, value: f.value }))}
          value={filter}
          onChange={(value) => setFilter(value as ListFilter)}
        />

        <View style={styles.rows}>
          {items.length === 0 ? (
            <EmptyState
              icon="shield-outline"
              title="No entries here"
              message="Try another filter, or flag an abusive account from your feed to start your own protection list."
            />
          ) : (
            items.map((entry: ProtectionEntry) => (
              <ShieldRow
                key={entry.id}
                entry={entry}
                onRemove={() => removeProtection(entry.id)}
                onAppeal={() => appealProtection(entry.id)}
              />
            ))
          )}
        </View>
      </View>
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
  hero: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.md,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  watermark: { position: 'absolute', right: -18, bottom: -28 },
  heroHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  heroShield: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(5, 9, 15, 0.35)',
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
  },
  heroStat: { flex: 1, alignItems: 'center', gap: 1 },
  heroStatDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.08)' },
  section: { gap: spacing.sm, marginTop: spacing.md },
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  syncDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.green },
  syncMetrics: {
    flexDirection: 'row',
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  syncMetric: { flex: 1, gap: 1 },
  events: { gap: 6 },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  settingIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  settingText: { flex: 1, gap: 1 },
  settingSub: { lineHeight: 15 },
  settingDivider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
  modeBlock: { gap: spacing.xs },
  platforms: { gap: spacing.md },
  platform: { gap: 6 },
  platformTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  platformIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  platformNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  platformNote: { lineHeight: 15 },
  listSection: { gap: spacing.sm, marginTop: spacing.lg },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 0 },
  rows: { gap: spacing.sm },
});
