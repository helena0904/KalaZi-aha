import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { ProgressBar } from '@/components/ProgressBar';
import { Text } from '@/components/Text';
import { behaviorStyle, formatDate, platformIcon, shortId } from '@/lib/format';
import { reviewStatusMeta } from '@/lib/status';
import type { Incident } from '@/types';
import { colors, radius, spacing } from '@/theme';

interface IncidentCardProps {
  incident: Incident;
  onPress: () => void;
  compact?: boolean;
}

export function IncidentCard({ incident, onPress, compact = false }: IncidentCardProps) {
  const status = reviewStatusMeta(incident.status);
  const behavior = behaviorStyle(incident.behavior);
  const progress = Math.min(1, incident.confirmations / incident.threshold);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Incident ${shortId(incident.id)} for ${incident.handle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.pressable, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.header}>
        <Avatar name={incident.displayName} color={incident.avatarColor} size={38} />
        <View style={styles.identity}>
          <Text variant="title" numberOfLines={1}>
            {incident.displayName}
          </Text>
          <View style={styles.metaRow}>
            <Text variant="small" color={colors.textMuted}>
              {incident.handle}
            </Text>
            <Text variant="tiny" color={colors.textFaint}>
              ·
            </Text>
            <Ionicons name={platformIcon(incident.platform)} size={11} color={colors.textMuted} />
            <Text variant="tiny" color={colors.textMuted}>
              {incident.platform}
            </Text>
          </View>
        </View>
        <Badge label={status.label} fg={status.fg} bg={status.bg} icon={status.icon} />
      </View>

      <Text
        variant="small"
        color={colors.textMuted}
        numberOfLines={compact ? 1 : 2}
        style={styles.content}
      >
        {incident.content}
      </Text>

      <View style={styles.tags}>
        <Badge label={incident.behavior} fg={behavior.fg} bg={behavior.bg} />
        <Text variant="tiny" color={colors.textFaint}>
          {formatDate(incident.reportedAt)}
        </Text>
        <Text variant="tiny" color={colors.textFaint}>
          ·
        </Text>
        <Text variant="tiny" color={colors.textFaint}>
          #{shortId(incident.id)}
        </Text>
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressBar}>
          <ProgressBar
            value={progress}
            color={incident.status === 'verified' ? colors.green : colors.primary}
            height={5}
          />
        </View>
        <Text variant="tiny" color={colors.textMuted} weight="600">
          {Math.min(incident.confirmations, 99)}/{incident.threshold} confirms
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  identity: { flex: 1, gap: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  content: { lineHeight: 18 },
  tags: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  progressBar: { flex: 1 },
});
