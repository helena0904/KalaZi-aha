import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Text } from '@/components/Text';
import { behaviorStyle, formatTime, platformIcon } from '@/lib/format';
import type { EvaluatedPost } from '@/lib/filterEngine';
import { languageLabel, outcomeLabel, severityLabel } from '@/lib/ai';
import { classificationOutcomeMeta } from '@/lib/status';
import { colors, radius, spacing } from '@/theme';

interface PostCardProps {
  item: EvaluatedPost;
  onQuickFlag: () => void;
  onReport: () => void;
  showPlaceholders?: boolean;
}

export function PostCard({
  item,
  onQuickFlag,
  onReport,
  showPlaceholders = true,
}: PostCardProps) {
  const [revealed, setRevealed] = useState(false);
  const { post, account, decision, protection, analysis, flagged } = item;

  const filtered = decision !== 'allow';
  const safetyHidden = filtered && !revealed;
  const categories =
    analysis.categories.length > 0
      ? analysis.categories
      : (protection?.categories ?? []);
  const primaryCategory = categories[0];
  const categoryStyle = primaryCategory ? behaviorStyle(primaryCategory) : null;
  const isPersonal = protection?.source === 'personal';
  const shieldIsValidated =
    !isPersonal && protection?.validationStatus === 'validated';
  const aiOutcome = classificationOutcomeMeta(analysis.outcome);
  const isWatchlist =
    !!protection && !isPersonal && (protection.status === 'pending' || protection.status === 'watchlist');

  return (
    <Card padded={false} style={styles.card}>
      <View style={styles.header}>
        <Avatar name={account.displayName} color={account.avatarColor} size={40} />
        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text variant="title" numberOfLines={1} style={styles.name}>
              {account.displayName}
            </Text>
            {isWatchlist ? (
              <Badge
                label={protection?.status === 'pending' ? 'Pending' : 'Watchlist'}
                icon="eye-outline"
                fg={colors.amber}
                bg={colors.amberSoft}
              />
            ) : null}
          </View>
          <View style={styles.metaRow}>
            <Text variant="small" color={colors.textMuted} numberOfLines={1}>
              {account.handle}
            </Text>
            <Text variant="tiny" color={colors.textFaint}>
              ·
            </Text>
            <Ionicons
              name={platformIcon(post.platform)}
              size={12}
              color={colors.textMuted}
            />
            <Text variant="tiny" color={colors.textMuted}>
              {post.platform}
            </Text>
            <Text variant="tiny" color={colors.textFaint}>
              ·
            </Text>
            <Text variant="tiny" color={colors.textMuted}>
              {formatTime(post.minutesAgo)}
            </Text>
            {post.isDM ? (
              <Badge label="DM" fg={colors.violet} bg={colors.violetSoft} />
            ) : null}
          </View>
        </View>
      </View>

      {safetyHidden ? (
        <View style={[styles.filtered, !showPlaceholders && styles.filteredCompact]}>
          <View style={styles.filteredTop}>
            <View style={styles.shieldIcon}>
              <Ionicons
                name={decision === 'blur' ? 'eye-off-outline' : 'shield-checkmark'}
                size={18}
                color={colors.primary}
              />
            </View>
            <View style={styles.filteredTexts}>
              <Text variant="small" weight="700" color={colors.primary}>
                {decision === 'blur'
                  ? 'Sensitive post — hidden by your protection settings'
                  : isPersonal
                    ? 'Hidden by your personal flag'
                    : 'Hidden by a validated Community Shield signal'}
              </Text>
              {showPlaceholders ? (
                <Text variant="tiny" color={colors.textMuted} style={styles.filteredSub}>
                  {isPersonal
                    ? 'You flagged this account. This filter is local to your device.'
                    : shieldIsValidated
                      ? 'A community-validated signal is active for this account. It is not a finding of guilt.'
                      : 'This entry is under review and may change.'}
                </Text>
              ) : null}
            </View>
          </View>
          {showPlaceholders && categoryStyle && primaryCategory ? (
            <View style={styles.filteredBadges}>
              <Badge
                label={primaryCategory}
                fg={categoryStyle.fg}
                bg={categoryStyle.bg}
                icon="alert-circle-outline"
              />
              <Text variant="tiny" color={colors.textFaint}>
                {isPersonal ? 'your flag' : 'validated signal category'}
              </Text>
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => setRevealed(true)}
            style={({ pressed }) => [styles.reveal, pressed && { opacity: 0.6 }]}
          >
            <Ionicons name="eye-outline" size={14} color={colors.textMuted} />
            <Text variant="tiny" weight="700" color={colors.textMuted}>
              Show anyway
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.body}>
          {filtered ? (
            <View style={styles.revealedNotice}>
              <Ionicons name="warning-outline" size={13} color={colors.amber} />
              <Text variant="tiny" weight="600" color={colors.amber}>
                Revealed content may be harmful
              </Text>
              <Pressable onPress={() => setRevealed(false)} style={styles.hideAgain}>
                <Text variant="tiny" weight="700" color={colors.textMuted}>
                  Hide again
                </Text>
              </Pressable>
            </View>
          ) : null}
          <Text variant="body" color={colors.text} style={styles.content}>
            {post.content}
          </Text>

          {flagged && analysis.categories.length > 0 ? (
            <>
              <View style={[styles.aiStrip, { backgroundColor: aiOutcome.bg }]}>
                <Ionicons name="sparkles-outline" size={14} color={aiOutcome.fg} />
                <Text
                  variant="tiny"
                  weight="600"
                  color={aiOutcome.fg}
                  style={styles.aiText}
                >
                  AI warning: {outcomeLabel(analysis.outcome)} ·{' '}
                  {severityLabel(analysis.severity)} ·{' '}
                  {languageLabel(analysis.language)}
                </Text>
                <Text variant="tiny" weight="700" color={aiOutcome.fg}>
                  {Math.round(analysis.confidence * 100)}%
                </Text>
              </View>
              <Text variant="tiny" color={colors.textFaint}>
                {analysis.categories.join(', ')} ·{' '}
                {analysis.requiresHumanReview
                  ? analysis.categories.includes('Threats')
                    ? 'AI cannot verify threat credibility; human review required.'
                    : 'Provisional signal only; context needs human review.'
                  : 'AI warning only — not a community-validated signal.'}
              </Text>
            </>
          ) : null}
        </View>
      )}

      <View style={styles.footer}>
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <Ionicons name="heart-outline" size={15} color={colors.textFaint} />
            <Text variant="tiny" color={colors.textFaint}>
              {post.likes}
            </Text>
          </View>
          <View style={styles.metric}>
            <Ionicons name="chatbubble-outline" size={14} color={colors.textFaint} />
            <Text variant="tiny" color={colors.textFaint}>
              {post.replies}
            </Text>
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPersonal ? 'Already flagged' : `Quick flag ${account.handle}`}
            onPress={isPersonal ? undefined : onQuickFlag}
            style={({ pressed }) => [
              styles.flagButton,
              isPersonal && styles.flagButtonDone,
              pressed && !isPersonal && { opacity: 0.7 },
            ]}
          >
            <Ionicons
              name={isPersonal ? 'checkmark-circle' : 'shield-half-outline'}
              size={14}
              color={isPersonal ? colors.green : colors.primary}
            />
            <Text
              variant="tiny"
              weight="700"
              color={isPersonal ? colors.green : colors.primary}
            >
              {isPersonal ? 'Flagged' : 'Quick flag'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open report for ${account.handle}`}
            onPress={onReport}
            style={({ pressed }) => [styles.detailsButton, pressed && { opacity: 0.6 }]}
          >
            <Ionicons name="create-outline" size={14} color={colors.textMuted} />
            <Text variant="tiny" weight="700" color={colors.textMuted}>
              Report
            </Text>
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  identity: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  name: { flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  body: { gap: spacing.xs },
  content: { lineHeight: 21 },
  filtered: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  filteredCompact: { paddingVertical: spacing.xs },
  filteredTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  shieldIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  filteredTexts: { flex: 1, gap: 2 },
  filteredSub: { lineHeight: 15 },
  filteredBadges: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  reveal: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingTop: 2,
  },
  revealedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.amberSoft,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  hideAgain: { marginLeft: 'auto' },
  aiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.xs,
    paddingVertical: 6,
    borderRadius: radius.sm,
    marginTop: 2,
  },
  aiText: { flex: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  metrics: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  metric: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  flagButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  flagButtonDone: { backgroundColor: colors.greenSoft },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
