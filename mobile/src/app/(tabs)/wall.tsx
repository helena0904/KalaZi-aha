import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { StatTile } from '@/components/StatTile';
import { Text } from '@/components/Text';
import { outcomeLabel } from '@/lib/ai';
import { isSignalActive } from '@/lib/signals';
import { classificationOutcomeMeta } from '@/lib/status';
import { useApp } from '@/store/AppProvider';
import { colors, radius, spacing } from '@/theme';
import type { ClassificationOutcome } from '@/types';

const REIDENTIFICATION_THRESHOLD = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const OUTCOMES: ClassificationOutcome[] = [
  'potentially_harmful',
  'needs_review',
  'not_identified',
];

function publishCount(value: number) {
  if (value === 0) return { display: '0', suppressed: false, value };
  if (value < REIDENTIFICATION_THRESHOLD) {
    return { display: 'Suppressed', suppressed: true, value };
  }
  return { display: String(value), suppressed: false, value };
}

export default function WallScreen() {
  const { incidents, protection } = useApp();

  const total = incidents.length;
  const activeSignals = protection.filter(
    (p) => p.source === 'community' && isSignalActive(p),
  ).length;
  const inactiveSignals = protection.filter(
    (p) => p.source === 'community' && !isSignalActive(p),
  ).length;

  const outcomeRows = useMemo(
    () =>
      OUTCOMES.map((outcome) => ({
        outcome,
        ...publishCount(
          incidents.filter(
            (incident) =>
              (incident.classificationOutcome ?? 'not_identified') === outcome,
          ).length,
        ),
      })),
    [incidents],
  );

  const categoryRows = useMemo(() => {
    const counts = new Map<string, number>();
    for (const incident of incidents) {
      counts.set(incident.behavior, (counts.get(incident.behavior) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .filter(([, count]) => count >= REIDENTIFICATION_THRESHOLD);
  }, [incidents]);

  const weeklyRows = useMemo(() => {
    const anchor = incidents.reduce(
      (latest, incident) =>
        Math.max(latest, new Date(incident.reportedAt).getTime()),
      0,
    );
    return [0, 1, 2, 3].map((weeksAgo) => {
      const end = anchor - weeksAgo * 7 * DAY_MS;
      const start = end - 7 * DAY_MS;
      const count = incidents.filter((incident) => {
        const time = new Date(incident.reportedAt).getTime();
        return time > start && time <= end;
      }).length;
      return {
        weeksAgo,
        ...publishCount(count),
      };
    });
  }, [incidents]);

  return (
    <Screen scroll>
      <View style={styles.topRow}>
        <View style={styles.heading}>
          <Text variant="h1">Accountability Wall</Text>
          <Text variant="small" color={colors.textMuted}>
            Aggregate, non-identifying statistics and trends.
          </Text>
        </View>
        <Badge
          label="Aggregate only"
          icon="analytics-outline"
          fg={colors.violet}
          bg={colors.violetSoft}
          size="md"
        />
      </View>

      <Card style={styles.notice} tone="soft">
        <Ionicons name="eye-off-outline" size={18} color={colors.violet} />
        <Text variant="tiny" color={colors.textMuted} style={styles.noticeText}>
          This wall publishes review outcomes in aggregate only. It never shows handles,
          names, post text, screenshots, evidence, reporter identities, or lists of
          accused people. Counts below {REIDENTIFICATION_THRESHOLD} are suppressed to
          prevent re-identification.
        </Text>
      </Card>

      <View style={styles.statsRow}>
        <StatTile
          icon="documents-outline"
          value={publishCount(total).display}
          label="reports in window"
          tint={colors.blue}
          tintBg={colors.blueSoft}
        />
        <StatTile
          icon="shield-checkmark-outline"
          value={publishCount(activeSignals).display}
          label="active shared signals"
          tint={colors.green}
          tintBg={colors.greenSoft}
        />
        <StatTile
          icon="time-outline"
          value={publishCount(inactiveSignals).display}
          label="withdrawn / expired"
          tint={colors.amber}
          tintBg={colors.amberSoft}
        />
      </View>

      <Card style={styles.section}>
        <SectionHeader
          title="Outcome distribution"
          subtitle="Unverified reports are not treated as fact."
          icon="pie-chart-outline"
        />
        <View style={styles.bars}>
          {outcomeRows.map((row) => {
            const meta = classificationOutcomeMeta(row.outcome);
            return (
              <View key={row.outcome} style={styles.barRow}>
                <View style={styles.barTop}>
                  <View style={styles.barLabel}>
                    <Ionicons name={meta.icon} size={14} color={meta.fg} />
                    <Text variant="small" weight="600" color={colors.text}>
                      {outcomeLabel(row.outcome)}
                    </Text>
                  </View>
                  <Text variant="tiny" weight="700" color={meta.fg}>
                    {row.suppressed ? 'Suppressed' : row.display}
                  </Text>
                </View>
                {row.suppressed ? (
                  <View style={styles.suppressedBar}>
                    <Ionicons name="lock-closed-outline" size={12} color={colors.textFaint} />
                    <Text variant="tiny" color={colors.textFaint}>
                      Too few reports to publish safely
                    </Text>
                  </View>
                ) : (
                  <ProgressBar
                    value={total > 0 ? row.value / total : 0}
                    color={meta.fg}
                    height={5}
                  />
                )}
              </View>
            );
          })}
        </View>
        <Text variant="tiny" color={colors.textFaint} style={styles.note}>
          AI-assisted classifications are provisional. A report may change category after
          human review, dispute, or appeal.
        </Text>
      </Card>

      <Card style={styles.section}>
        <SectionHeader
          title="Behavior categories"
          subtitle={`Only categories with at least ${REIDENTIFICATION_THRESHOLD} reports are published.`}
          icon="bar-chart-outline"
        />
        {categoryRows.length > 0 ? (
          <View style={styles.bars}>
            {categoryRows.map(([category, count]) => (
              <View key={category} style={styles.barRow}>
                <View style={styles.barTop}>
                  <Text variant="small" weight="600" color={colors.text}>
                    {category}
                  </Text>
                  <Text variant="tiny" weight="700" color={colors.textMuted}>
                    {count}
                  </Text>
                </View>
                <ProgressBar
                  value={total > 0 ? count / total : 0}
                  color={colors.violet}
                  height={5}
                />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.suppressionBox}>
            <Ionicons name="lock-closed-outline" size={16} color={colors.textFaint} />
            <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
              Category-level breakdown is suppressed because no category has at least{' '}
              {REIDENTIFICATION_THRESHOLD} reports in this window. This protects small
              groups from being re-identified.
            </Text>
          </View>
        )}
      </Card>

      <Card style={styles.section}>
        <SectionHeader
          title="Reporting activity"
          subtitle="Weekly aggregates. Small buckets stay hidden."
          icon="trending-up-outline"
        />
        <View style={styles.weeks}>
          {weeklyRows.map((row) => (
            <View key={row.weeksAgo} style={styles.weekRow}>
              <Text variant="tiny" color={colors.textMuted} style={styles.weekLabel}>
                {row.weeksAgo === 0
                  ? 'This week'
                  : `${row.weeksAgo} week${row.weeksAgo === 1 ? '' : 's'} ago`}
              </Text>
              <View style={styles.weekBar}>
                {row.suppressed ? (
                  <Text variant="tiny" color={colors.textFaint}>
                    Suppressed
                  </Text>
                ) : (
                  <ProgressBar
                    value={Math.min(1, row.value / REIDENTIFICATION_THRESHOLD)}
                    color={colors.primary}
                    height={6}
                  />
                )}
              </View>
              <Text variant="tiny" weight="700" color={colors.textMuted}>
                {row.suppressed ? '—' : row.display}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.section}>
        <SectionHeader
          title="What this wall never shows"
          subtitle="Data minimisation is enforced by design."
          icon="lock-closed-outline"
        />
        <View style={styles.neverList}>
          {[
            'Account handles, display names, or profile links',
            'Post text, screenshots, or evidence files',
            'Reporter identity or private contact details',
            'A public list of accused or reported people',
            'Individual dispute, appeal, or moderation notes',
            'Any bucket smaller than five reports',
          ].map((item) => (
            <View key={item} style={styles.neverRow}>
              <Ionicons name="close-circle-outline" size={14} color={colors.rose} />
              <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
                {item}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.footerNote} tone="soft">
        <Text variant="label" color={colors.textFaint}>
          Publication safeguards
        </Text>
        <View style={styles.safeguard}>
          <Ionicons name="people-outline" size={14} color={colors.textMuted} />
          <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
            Independent confirmation and an appeal window reduce malicious reporting.
          </Text>
        </View>
        <View style={styles.safeguard}>
          <Ionicons name="git-compare-outline" size={14} color={colors.textMuted} />
          <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
            No individual is published until a signal is verified by human review.
          </Text>
        </View>
        <View style={styles.safeguard}>
          <Ionicons name="analytics-outline" size={14} color={colors.textMuted} />
          <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
            Re-identification checks suppress small counts before publication.
          </Text>
        </View>
      </Card>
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
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  noticeText: { flex: 1, lineHeight: 16 },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  section: { gap: spacing.sm, marginTop: spacing.lg },
  bars: { gap: spacing.sm },
  barRow: { gap: 5 },
  barTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  barLabel: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  suppressedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.sm,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  note: { lineHeight: 15 },
  suppressionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  weeks: { gap: spacing.sm },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  weekLabel: { width: 78 },
  weekBar: { flex: 1 },
  neverList: { gap: 5 },
  neverRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  footerNote: { gap: spacing.xs, marginTop: spacing.lg },
  safeguard: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
});
