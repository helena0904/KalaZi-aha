import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { IncidentCard } from '@/components/IncidentCard';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Text } from '@/components/Text';
import { analyzeText, languageLabel, outcomeLabel } from '@/lib/ai';
import { behaviorStyle } from '@/lib/format';
import { classificationOutcomeMeta, severityMeta } from '@/lib/status';
import { useApp } from '@/store/AppProvider';
import { colors, radius, spacing } from '@/theme';
import type { BehaviorType, CompanionDraftPayload, Platform } from '@/types';

const PLATFORMS: Platform[] = [
  'Facebook',
  'Instagram',
  'TikTok',
  'X (Twitter)',
  'Telegram',
];

const BEHAVIORS: BehaviorType[] = [
  'Misogyny',
  'Gender-Based Harassment',
  'Threats',
  'Victim-Blaming',
  'Sexual Harassment',
  'Harmful Gender Stereotypes',
];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function isProtectionStatus(
  value: string | undefined,
): value is CompanionDraftPayload['status'] {
  return (
    value === 'pending' ||
    value === 'watchlist' ||
    value === 'verified' ||
    value === 'unlisted'
  );
}

interface FieldProps extends TextInputProps {
  label: string;
  hint?: string;
}

function Field({ label, hint, style, ...rest }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text variant="label" color={colors.textMuted}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={colors.textFaint}
        style={[styles.input, rest.multiline && styles.inputMultiline, style]}
        {...rest}
      />
      {hint ? (
        <Text variant="tiny" color={colors.textFaint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

interface ReportInitial {
  handle?: string;
  displayName?: string;
  platform?: string;
  content?: string;
  postId?: string;
  sourceMetadata?: CompanionDraftPayload;
}

export default function ReportScreen() {
  const params = useLocalSearchParams<{
    handle?: string;
    displayName?: string;
    platform?: string;
    content?: string;
    content_snippet?: string;
    context_snippet?: string;
    timestamp?: string;
    status?: string;
    updated_at?: string;
    account_ref?: string;
    postId?: string;
    accountId?: string;
    token?: string;
  }>();

  const incomingHandle = first(params.handle);
  const incomingContent = first(params.content);
  const incomingContentSnippet = first(params.content_snippet);
  const incomingContext = first(params.context_snippet);
  const incomingTimestamp = first(params.timestamp);
  const incomingStatus = first(params.status);
  const incomingPlatform = first(params.platform);
  const incomingDraftPlatform = PLATFORMS.find(
    (platform) => platform === incomingPlatform,
  );
  const incomingProtectionStatus = isProtectionStatus(incomingStatus)
    ? incomingStatus
    : undefined;
  const incomingUpdatedAt = first(params.updated_at);
  const incomingAccountRef = first(params.account_ref);
  const incomingPostId = first(params.postId);
  const incomingDisplay = first(params.displayName);
  const incomingToken = first(params.token);
  const prefillKey = [
    incomingToken,
    incomingPostId,
    incomingHandle,
    incomingContent,
    incomingContentSnippet,
    incomingTimestamp,
    incomingUpdatedAt,
  ]
    .filter(Boolean)
    .join('|');

  return (
    <ReportForm
      key={prefillKey || 'blank'}
      initial={{
        handle: incomingHandle,
        displayName: incomingDisplay,
        platform: incomingPlatform,
        content: incomingContent ?? incomingContentSnippet,
        postId: incomingPostId,
        sourceMetadata:
          incomingAccountRef &&
          incomingDraftPlatform &&
          incomingTimestamp &&
          incomingUpdatedAt &&
          incomingProtectionStatus
            ? {
                account_ref: incomingAccountRef,
                platform: incomingDraftPlatform,
                content_snippet: incomingContentSnippet ?? '',
                context_snippet: incomingContext ?? '',
                timestamp: incomingTimestamp,
                status: incomingProtectionStatus,
                updated_at: incomingUpdatedAt,
              }
            : undefined,
      }}
    />
  );
}

function ReportForm({ initial }: { initial: ReportInitial }) {
  const { submitReport, incidents } = useApp();

  const [platform, setPlatform] = useState<Platform>(() => {
    return PLATFORMS.find((item) => item === initial.platform) ?? 'Facebook';
  });
  const [handle, setHandle] = useState(initial.handle ?? '');
  const [displayName, setDisplayName] = useState(initial.displayName ?? '');
  const [content, setContent] = useState(initial.content ?? '');
  const [behavior, setBehavior] = useState<BehaviorType>('Gender-Based Harassment');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [postId, setPostId] = useState<string | undefined>(initial.postId);
  const [error, setError] = useState<string | null>(null);
  const prefilled = Boolean(initial.handle || initial.content || initial.postId);

  const analysis = useMemo(() => analyzeText(content), [content]);
  const suggestion = analysis.categories[0];

  const resetForm = () => {
    setHandle('');
    setDisplayName('');
    setContent('');
    setBehavior('Gender-Based Harassment');
    setEvidenceNote('');
    setPostId(undefined);
    setError(null);
  };

  const onSubmit = () => {
    const cleanHandle = handle.trim();
    if (!cleanHandle) {
      setError('Add the account handle you are reporting.');
      return;
    }
    if (content.trim().length < 4) {
      setError('Paste the reported message so reviewers can assess context.');
      return;
    }
    const id = submitReport({
      accountId: initial.sourceMetadata?.account_ref,
      handle: cleanHandle,
      displayName: displayName.trim() || undefined,
      platform,
      content: content.trim(),
      behavior,
      evidenceNote: evidenceNote.trim() || undefined,
      sourceMetadata: initial.sourceMetadata,
      postId,
    });
    resetForm();
    router.setParams({
      handle: '',
      content: '',
      postId: '',
      displayName: '',
      platform: '',
      accountId: '',
      token: '',
    });
    router.push(`/incident/${id}`);
  };

  const recent = incidents.slice(0, 3);

  return (
    <Screen scroll>
      <View style={styles.topRow}>
        <View style={styles.heading}>
          <Text variant="h1">Report an incident</Text>
          <Text variant="small" color={colors.textMuted}>
            Your identity stays hidden. Reviewers only see the incident.
          </Text>
        </View>
        <Badge
          label="Anonymous"
          icon="eye-off-outline"
          fg={colors.primary}
          bg={colors.primarySoft}
          size="md"
        />
      </View>

      {prefilled ? (
        <Card style={styles.prefillNote} tone="soft">
          <Ionicons name="link-outline" size={15} color={colors.primary} />
          <View style={styles.flex}>
            <Text variant="small" color={colors.textMuted}>
              Pre-filled from your feed. Review the text, then create the incident card.
            </Text>
            {initial.sourceMetadata ? (
              <Text variant="tiny" color={colors.textFaint}>
                Original item: {new Date(initial.sourceMetadata.timestamp).toLocaleString()}
                {' · protection status: '}
                {initial.sourceMetadata.status}
              </Text>
            ) : null}
            {initial.sourceMetadata?.context_snippet ? (
              <Text variant="tiny" color={colors.textFaint}>
                Context: {initial.sourceMetadata.context_snippet}
              </Text>
            ) : null}
          </View>
        </Card>
      ) : null}

      <Card style={styles.section}>
        <SectionHeader
          title="Where did it happen?"
          subtitle="Pick the platform for this report."
          icon="globe-outline"
        />
        <View style={styles.chips}>
          {PLATFORMS.map((item) => (
            <Chip
              key={item}
              label={item}
              size="sm"
              selected={platform === item}
              onPress={() => setPlatform(item)}
            />
          ))}
        </View>

        <Field
          label="Account handle"
          placeholder="@username"
          value={handle}
          onChangeText={(value) => {
            setHandle(value);
            setError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Field
          label="Display name (optional)"
          placeholder="How the account appears"
          value={displayName}
          onChangeText={setDisplayName}
        />
      </Card>

      <Card style={styles.section}>
        <SectionHeader
          title="What was said?"
          subtitle="Paste the comment or DM. Context helps reviewers."
          icon="chatbox-ellipses-outline"
        />
        <Field
          label="Reported content"
          placeholder="Paste the message or describe the interaction…"
          value={content}
          onChangeText={(value) => {
            setContent(value);
            setError(null);
          }}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />

        {analysis.outcome !== 'not_identified' ? (
          <View
            style={[
              styles.aiCard,
              { backgroundColor: classificationOutcomeMeta(analysis.outcome).bg },
            ]}
          >
            <View style={styles.aiHeader}>
              <Ionicons
                name="sparkles-outline"
                size={15}
                color={classificationOutcomeMeta(analysis.outcome).fg}
              />
              <Text
                variant="small"
                weight="700"
                color={classificationOutcomeMeta(analysis.outcome).fg}
              >
                AI pre-check: {outcomeLabel(analysis.outcome)}
              </Text>
              <Text
                variant="tiny"
                weight="700"
                color={classificationOutcomeMeta(analysis.outcome).fg}
                style={styles.flex}
              >
                {Math.round(analysis.confidence * 100)}%
              </Text>
            </View>
            <Text variant="tiny" color={colors.textMuted}>
              Detected: {analysis.categories.join(', ') || 'general abuse'} ·{' '}
              {languageLabel(analysis.language)}
            </Text>
            <View style={styles.aiBadges}>
              <Badge
                label={severityMeta(analysis.severity).label}
                fg={severityMeta(analysis.severity).fg}
                bg={severityMeta(analysis.severity).bg}
                size="sm"
              />
              <Badge
                label={
                  analysis.requiresHumanReview
                    ? 'Human review required'
                    : 'Provisional classification'
                }
                fg={colors.textMuted}
                bg="rgba(155,170,191,0.14)"
                size="sm"
              />
            </View>
            {analysis.requiresHumanReview ? (
              <Text variant="tiny" color={colors.textMuted}>
                {analysis.categories.includes('Threats')
                  ? 'AI cannot determine whether a threat is credible. A human reviewer must assess context and urgency.'
                  : 'The signal is uncertain or incomplete. Treat it as a caution, not a finding of guilt.'}
              </Text>
            ) : null}
            {suggestion && suggestion !== behavior ? (
              <Button
                label={`Use “${suggestion}” as the type`}
                size="sm"
                tone="subtle"
                icon="checkmark"
                onPress={() => setBehavior(suggestion)}
              />
            ) : null}
          </View>
        ) : content.trim().length > 3 ? (
          <View style={styles.aiNeutral}>
            <Ionicons name="sparkles-outline" size={14} color={colors.textFaint} />
            <Text variant="tiny" color={colors.textMuted} style={styles.flex}>
              Not identified as harmful — the AI found insufficient evidence. This is not
              a guarantee of safety, and you can still report.
            </Text>
          </View>
        ) : null}

        <View style={styles.field}>
          <Text variant="label" color={colors.textMuted}>
            Type of behavior
          </Text>
          <View style={styles.chips}>
            {BEHAVIORS.map((item) => {
              const style = behaviorStyle(item);
              return (
                <Chip
                  key={item}
                  label={item}
                  size="sm"
                  selected={behavior === item}
                  fg={style.fg}
                  bg={style.bg}
                  onPress={() => setBehavior(item)}
                />
              );
            })}
          </View>
        </View>

        <Field
          label="Evidence note (optional)"
          placeholder="Screenshots saved, date/time, repeated contact…"
          value={evidenceNote}
          onChangeText={setEvidenceNote}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          hint="Evidence stays private and is only visible to reviewers."
        />
      </Card>

      <Card style={styles.privacy} tone="soft">
        <Ionicons name="lock-closed-outline" size={16} color={colors.primary} />
        <View style={styles.flex}>
          <Text variant="small" weight="700">
            Privacy by design
          </Text>
          <Text variant="tiny" color={colors.textMuted} style={styles.privacyText}>
            Your anonymous member ID and this report are separated. Reviewers see the
            content, platform and behavior — never who submitted it. Three independent
            confirmations are required before an account enters the Community Shield.
          </Text>
        </View>
      </Card>

      {error ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={15} color={colors.rose} />
          <Text variant="small" color={colors.rose}>
            {error}
          </Text>
        </View>
      ) : null}

      <Button
        label="Create incident card"
        icon="add-circle-outline"
        size="lg"
        full
        onPress={onSubmit}
      />

      <View style={styles.recent}>
        <SectionHeader
          title="Recent incident cards"
          subtitle="Community review queue in your area"
          icon="albums-outline"
          actionLabel="See wall"
          onAction={() => router.push('/wall')}
        />
        <View style={styles.recentList}>
          {recent.map((incident) => (
            <IncidentCard
              key={incident.id}
              incident={incident}
              compact
              onPress={() => router.push(`/incident/${incident.id}`)}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginTop: spacing.xs },
  heading: { flex: 1, gap: 4 },
  prefillNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  section: { gap: spacing.md, marginTop: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  field: { gap: 6 },
  input: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 14,
  },
  inputMultiline: { minHeight: 96, paddingTop: spacing.sm + 2 },
  aiCard: { borderRadius: radius.md, padding: spacing.sm, gap: spacing.xs },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aiBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  aiNeutral: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginTop: spacing.md },
  privacyText: { lineHeight: 16, marginTop: 2 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  recent: { gap: spacing.sm, marginTop: spacing.xl },
  recentList: { gap: spacing.sm },
});
