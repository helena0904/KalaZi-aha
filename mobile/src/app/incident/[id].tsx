import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { behaviorStyle, formatDateTime, platformIcon, shortId } from '@/lib/format';
import { languageLabel, outcomeLabel } from '@/lib/ai';
import { protectionKey } from '@/lib/filterEngine';
import {
  classificationOutcomeMeta,
  protectionStatusMeta,
  reviewStatusMeta,
  severityMeta,
  signalValidationMeta,
} from '@/lib/status';
import { useApp } from '@/store/AppProvider';
import { colors, radius, spacing } from '@/theme';

function MetaRow({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={14} color={colors.textFaint} />
      <Text variant="tiny" color={colors.textFaint} style={styles.metaLabel}>
        {label}
      </Text>
      <Text variant="tiny" weight="600" color={colors.text} style={styles.flex}>
        {value}
      </Text>
    </View>
  );
}

export default function IncidentDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const {
    incidents,
    protection,
    confirmIncident,
    disputeIncident,
    addToShield,
  } = useApp();

  const incident = incidents.find((item) => item.id === id);
  const entry = incident
    ? protection.find(
        (p) => protectionKey(p.platform, p.handle) === protectionKey(incident.platform, incident.handle),
      )
    : undefined;

  if (!incident) {
    return (
      <Screen scroll>
        <Pressable onPress={() => router.back()} style={styles.backRow}>
          <Ionicons name="chevron-back" size={20} color={colors.text} />
          <Text variant="small" weight="600">
            Back
          </Text>
        </Pressable>
        <EmptyState
          icon="document-text-outline"
          title="Incident not found"
          message="This incident card may have been removed. Return to the wall to browse reviewed incidents."
        />
        <Button label="Open wall" tone="secondary" full onPress={() => router.replace('/wall')} />
      </Screen>
    );
  }

  const status = reviewStatusMeta(incident.status);
  const behavior = behaviorStyle(incident.behavior);
  const progress = Math.min(1, incident.confirmations / incident.threshold);
  const verified = incident.status === 'verified';
  const entryStatus = entry ? protectionStatusMeta(entry.status) : null;
  const outcomeMeta = classificationOutcomeMeta(
    incident.classificationOutcome ?? 'not_identified',
  );
  const severity = severityMeta(incident.severity ?? 'none');
  const validation = entry?.validationStatus
    ? signalValidationMeta(entry.validationStatus)
    : null;

  return (
    <Screen scroll>
      <View style={styles.headerRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backRow, pressed && { opacity: 0.6 }]}
        >
          <Ionicons name="chevron-back" size={20} color={colors.text} />
          <Text variant="small" weight="600">
            Back
          </Text>
        </Pressable>
        <Text variant="tiny" color={colors.textFaint}>
          Incident #{shortId(incident.id)}
        </Text>
      </View>

      <View style={styles.titleRow}>
        <View style={styles.flex}>
          <Text variant="h1">Incident card</Text>
          <Text variant="small" color={colors.textMuted}>
            Anonymous report · {formatDateTime(incident.reportedAt)}
          </Text>
        </View>
        <Badge label={status.label} fg={status.fg} bg={status.bg} icon={status.icon} size="md" />
      </View>

      {incident.requiresHumanReview ? (
        <View style={styles.reviewNotice}>
          <Ionicons name="people-outline" size={16} color={colors.amber} />
          <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
            AI cannot make the final call here. This case requires human review of
            context, credibility, and urgency.
          </Text>
        </View>
      ) : null}

      <Card style={styles.accountCard} tone="elevated">
        <Avatar name={incident.displayName} color={incident.avatarColor} size={46} />
        <View style={styles.flex}>
          <Text variant="title">{incident.displayName}</Text>
          <View style={styles.accountMeta}>
            <Text variant="small" color={colors.textMuted}>
              {incident.handle}
            </Text>
            <Text variant="tiny" color={colors.textFaint}>
              ·
            </Text>
            <Ionicons
              name={platformIcon(incident.platform)}
              size={12}
              color={colors.textMuted}
            />
            <Text variant="tiny" color={colors.textMuted}>
              {incident.platform}
            </Text>
          </View>
        </View>
        {entry?.evasionSuspect ? (
          <Badge
            label="Evasion?"
            icon="git-compare-outline"
            fg={colors.rose}
            bg={colors.roseSoft}
          />
        ) : null}
      </Card>

      <Card style={styles.contentCard}>
        <View style={styles.contentHead}>
          <Ionicons name="chatbox-ellipses-outline" size={15} color={colors.rose} />
          <Text variant="label" color={colors.rose}>
            Reported content
          </Text>
        </View>
        <View style={styles.quote}>
          <Text variant="body" style={styles.quoteText}>
            {incident.content}
          </Text>
        </View>
        <View style={styles.tags}>
          <Badge label={incident.behavior} fg={behavior.fg} bg={behavior.bg} />
          {incident.aiCategories
            .filter((category) => category !== incident.behavior)
            .map((category) => {
              const style = behaviorStyle(category);
              return (
                <Badge
                  key={category}
                  label={category}
                  fg={style.fg}
                  bg={style.bg}
                />
              );
            })}
          <Badge
            label={outcomeLabel(incident.classificationOutcome ?? 'not_identified')}
            fg={outcomeMeta.fg}
            bg={outcomeMeta.bg}
            icon={outcomeMeta.icon}
          />
          <Badge
            label={severity.label}
            fg={severity.fg}
            bg={severity.bg}
            icon={severity.icon}
          />
          <Badge
            label={languageLabel(incident.detectedLanguage ?? 'unknown')}
            fg={colors.blue}
            bg={colors.blueSoft}
            icon="language-outline"
          />
          {incident.aiScore > 0 ? (
            <Badge
              label={`AI ${Math.round(incident.aiScore * 100)}%`}
              icon="sparkles-outline"
              fg={colors.amber}
              bg={colors.amberSoft}
            />
          ) : null}
        </View>
        <Text variant="tiny" color={colors.textFaint} style={styles.classificationNote}>
          Classification is advisory, not a finding of guilt. Threats and context-dependent
          cases require human review before any shared signal is published.
        </Text>
      </Card>

      <Card style={styles.section}>
        <Text variant="label" color={colors.textMuted}>
          Review details
        </Text>
        <View style={styles.metaGrid}>
          <MetaRow icon="calendar-outline" label="Reported" value={formatDateTime(incident.reportedAt)} />
          <MetaRow icon="globe-outline" label="Platform" value={incident.platform} />
          <MetaRow icon="alert-circle-outline" label="Type" value={incident.behavior} />
          <MetaRow
            icon={outcomeMeta.icon}
            label="Outcome"
            value={outcomeLabel(incident.classificationOutcome ?? 'not_identified')}
          />
          <MetaRow
            icon={severity.icon}
            label="Severity"
            value={severity.label}
          />
          <MetaRow
            icon="language-outline"
            label="Language"
            value={languageLabel(incident.detectedLanguage ?? 'unknown')}
          />
          <MetaRow icon="shield-outline" label="Review" value={status.label} />
          <MetaRow icon="finger-print-outline" label="Case" value={`#${shortId(incident.id)}`} />
          <MetaRow
            icon="eye-off-outline"
            label="Reporter"
            value="Anonymous (protected)"
          />
        </View>
      </Card>

      <Card style={styles.section}>
        <View style={styles.evidenceHead}>
          <Ionicons name="lock-closed-outline" size={15} color={colors.primary} />
          <Text variant="label" color={colors.primary}>
            Private evidence
          </Text>
          <Badge label="Reviewers only" fg={colors.violet} bg={colors.violetSoft} />
        </View>
        {incident.evidenceNote ? (
          <Text variant="small" color={colors.textMuted} style={styles.evidenceText}>
            {incident.evidenceNote}
          </Text>
        ) : (
          <Text variant="small" color={colors.textFaint}>
            No evidence note was attached.
          </Text>
        )}
        <View style={styles.attachment}>
          <Ionicons name="image-outline" size={16} color={colors.textMuted} />
          <View style={styles.flex}>
            <Text variant="tiny" weight="600" color={colors.textMuted}>
              screenshot_evidence.png
            </Text>
            <Text variant="tiny" color={colors.textFaint}>
              Encrypted · restricted access
            </Text>
          </View>
          <Ionicons name="lock-closed" size={13} color={colors.textFaint} />
        </View>
      </Card>

      <Card style={styles.section}>
        <View style={styles.reviewHead}>
          <Text variant="label" color={colors.textMuted}>
            Community review
          </Text>
          <Badge
            label={verified ? 'Threshold met' : `${incident.confirmations}/${incident.threshold} confirms`}
            fg={verified ? colors.green : colors.blue}
            bg={verified ? colors.greenSoft : colors.blueSoft}
            icon={verified ? 'checkmark-circle' : 'people-outline'}
          />
        </View>
        <ProgressBar
          value={progress}
          color={verified ? colors.green : colors.primary}
          height={7}
        />
        <View style={styles.reviewCounts}>
          <View style={styles.reviewCount}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.green} />
            <Text variant="small" weight="700">
              {incident.confirmations} confirm
            </Text>
          </View>
          <View style={styles.reviewCount}>
            <Ionicons name="close-circle-outline" size={16} color={colors.rose} />
            <Text variant="small" weight="700">
              {incident.disputes} dispute
            </Text>
          </View>
        </View>

        {verified ? (
          <View style={styles.verifiedBox}>
            <Ionicons name="shield-checkmark" size={20} color={colors.green} />
            <View style={styles.flex}>
              <Text variant="small" weight="700" color={colors.green}>
                This account is in the Community Shield
              </Text>
              <Text variant="tiny" color={colors.textMuted}>
                Content from this account is filtered from participating feeds.
                {entryStatus ? ` Current state: ${entryStatus.label}.` : ''}
                {validation ? ` Signal: ${validation.label}.` : ''}
              </Text>
              {entry?.signalId ? (
                <Text variant="tiny" color={colors.textFaint}>
                  Shared with other participants as an anonymized match reference only —
                  no handle, content, or reporter identity leaves this device.
                </Text>
              ) : null}
            </View>
          </View>
        ) : (
          <>
            <Text variant="tiny" color={colors.textMuted} style={styles.reviewHint}>
              Demo: act as an independent community reviewer. Three confirmations add the
              account to the Community Shield.
            </Text>
            <View style={styles.reviewActions}>
              <Button
                label="Confirm report"
                icon="checkmark"
                tone="primary"
                style={styles.flex}
                onPress={() => confirmIncident(incident.id)}
              />
              <Button
                label="Dispute"
                icon="close"
                tone="secondary"
                style={styles.flex}
                onPress={() => disputeIncident(incident.id)}
              />
            </View>
            <Button
              label="Add to shield directly (demo)"
              icon="shield-checkmark-outline"
              tone="ghost"
              full
              onPress={() => addToShield(incident.id)}
            />
          </>
        )}
      </Card>

      <View style={styles.footerActions}>
        <Button
          label="Open protection list"
          icon="shield-checkmark-outline"
          tone="secondary"
          full
          onPress={() => router.push('/shield')}
        />
        <Button
          label="Open accountability wall"
          icon="people-outline"
          tone="ghost"
          full
          onPress={() => router.push('/wall')}
        />
      </View>

      <Text variant="tiny" color={colors.textFaint} style={styles.footerNote}>
        Reporter identity and private evidence are protected. Appeals can update this
        account’s review status at any time.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  reviewNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.amberSoft,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  accountMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  contentCard: { gap: spacing.sm, marginTop: spacing.md },
  contentHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: colors.rose,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  quoteText: { lineHeight: 22 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  classificationNote: { lineHeight: 15 },
  section: { gap: spacing.sm, marginTop: spacing.md },
  metaGrid: { gap: spacing.xs + 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaLabel: { width: 64 },
  evidenceHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  evidenceText: { lineHeight: 19 },
  attachment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  reviewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  reviewCounts: { flexDirection: 'row', gap: spacing.lg },
  reviewCount: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  reviewHint: { lineHeight: 16 },
  verifiedBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.greenSoft,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  reviewActions: { flexDirection: 'row', gap: spacing.sm },
  footerActions: { gap: spacing.sm, marginTop: spacing.lg },
  footerNote: { textAlign: 'center', lineHeight: 16, marginTop: spacing.md },
});
