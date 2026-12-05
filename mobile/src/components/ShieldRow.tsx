import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Text } from '@/components/Text';
import { behaviorStyle, formatDate, platformIcon } from '@/lib/format';
import { protectionStatusMeta, signalValidationMeta } from '@/lib/status';
import type { ProtectionEntry } from '@/types';
import { colors, radius, spacing } from '@/theme';

interface ShieldRowProps {
  entry: ProtectionEntry;
  onRemove: () => void;
  onAppeal: () => void;
}

export function ShieldRow({ entry, onRemove, onAppeal }: ShieldRowProps) {
  const [expanded, setExpanded] = useState(false);
  const status = protectionStatusMeta(entry.status);
  const isCommunity = entry.source === 'community';
  const validation = entry.validationStatus
    ? signalValidationMeta(entry.validationStatus)
    : null;
  const canAppeal =
    isCommunity && entry.validationStatus !== 'withdrawn' && Boolean(entry.signalId);

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}
      >
        <Avatar name={entry.displayName} color={entry.avatarColor} size={38} />
        <View style={styles.identity}>
          <View style={styles.nameRow}>
            <Text variant="title" numberOfLines={1} style={styles.name}>
              {entry.displayName}
            </Text>
            {entry.evasionSuspect ? (
              <Badge
                label="Evasion?"
                icon="git-compare-outline"
                fg={colors.rose}
                bg={colors.roseSoft}
              />
            ) : null}
          </View>
          <View style={styles.metaRow}>
            <Text variant="small" color={colors.textMuted} numberOfLines={1}>
              {entry.handle}
            </Text>
            <Text variant="tiny" color={colors.textFaint}>
              ·
            </Text>
            <Ionicons name={platformIcon(entry.platform)} size={11} color={colors.textMuted} />
            <Text variant="tiny" color={colors.textMuted}>
              {entry.platform}
            </Text>
          </View>
        </View>
        <View style={styles.right}>
          <Badge label={status.label} fg={status.fg} bg={status.bg} icon={status.icon} />
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={15}
            color={colors.textFaint}
          />
        </View>
      </Pressable>

      {expanded ? (
        <View style={styles.detail}>
          <View style={styles.tagRow}>
            {entry.categories.map((category) => {
              const style = behaviorStyle(category);
              return (
                <Badge
                  key={category}
                  label={category}
                  fg={style.fg}
                  bg={style.bg}
                  size="sm"
                />
              );
            })}
            <Badge
              label={isCommunity ? 'Community signal' : 'Your flag'}
              fg={isCommunity ? colors.violet : colors.primary}
              bg={isCommunity ? colors.violetSoft : colors.primarySoft}
              icon={isCommunity ? 'people' : 'person'}
            />
            {validation ? (
              <Badge
                label={validation.label}
                fg={validation.fg}
                bg={validation.bg}
                icon={validation.icon}
                size="sm"
              />
            ) : null}
          </View>

          {isCommunity && entry.signalId ? (
            <View style={styles.signalBox}>
              <Ionicons name="radio-outline" size={14} color={colors.primary} />
              <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
                Shared as an anonymized safety signal. Your identity and the content
                stay on this device.
              </Text>
            </View>
          ) : null}

          {entry.note ? (
            <Text variant="small" color={colors.textMuted} style={styles.note}>
              {entry.note}
            </Text>
          ) : null}

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text variant="tiny" color={colors.textFaint}>
                Reports
              </Text>
              <Text variant="small" weight="700">
                {entry.reportCount}
              </Text>
            </View>
            <View style={styles.stat}>
              <Text variant="tiny" color={colors.textFaint}>
                Confirmed by
              </Text>
              <Text variant="small" weight="700">
                {entry.verifiedBy}
              </Text>
            </View>
            <View style={styles.stat}>
              <Text variant="tiny" color={colors.textFaint}>
                Added
              </Text>
              <Text variant="small" weight="700">
                {formatDate(entry.addedAt)}
              </Text>
            </View>
            {entry.expiresAt ? (
              <View style={styles.stat}>
                <Text variant="tiny" color={colors.textFaint}>
                  Signal expires
                </Text>
                <Text variant="small" weight="700">
                  {formatDate(entry.expiresAt)}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.actions}>
            {canAppeal ? (
              <Pressable
                accessibilityRole="button"
                onPress={onAppeal}
                style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
              >
                <Ionicons name="flag-outline" size={14} color={colors.textMuted} />
                <Text variant="tiny" weight="700" color={colors.textMuted}>
                  Appeal / re-review
                </Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={onRemove}
              style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
            >
              <Ionicons name="trash-outline" size={14} color={colors.rose} />
              <Text variant="tiny" weight="700" color={colors.rose}>
                Remove from my shield
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  identity: { flex: 1, gap: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  right: { alignItems: 'flex-end', gap: 6 },
  detail: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  signalBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  flex: { flex: 1 },
  note: { lineHeight: 18 },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  stat: { gap: 1 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingTop: 2,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
