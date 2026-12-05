import type {
  BehaviorType,
  Incident,
  ProtectionEntry,
  SharedSafetySignal,
} from '@/types';

const RETENTION_DAYS = 30;

function hash(input: string): string {
  let value = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    value ^= input.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0).toString(36);
}

export function contentMatchRef(
  platform: string,
  category: BehaviorType | 'Other',
  content: string,
): string {
  return `cm_${hash(`${platform}|${category}|${content.trim().toLowerCase()}`)}`;
}

export function signalExpiryFrom(iso: string, days = RETENTION_DAYS): string {
  return new Date(new Date(iso).getTime() + days * 86_400_000).toISOString();
}

export function isSignalExpired(entry: ProtectionEntry): boolean {
  if (!entry.expiresAt) return false;
  return new Date(entry.expiresAt).getTime() <= Date.now();
}

export function isSignalWithdrawn(entry: ProtectionEntry): boolean {
  return entry.validationStatus === 'withdrawn' || Boolean(entry.withdrawnAt);
}

export function isSignalActive(entry: ProtectionEntry | undefined): boolean {
  if (!entry) return false;
  return !isSignalExpired(entry) && !isSignalWithdrawn(entry);
}

export function toSharedSignal(entry: ProtectionEntry): SharedSafetySignal {
  return {
    signalId: entry.signalId ?? `sig_${entry.id}`,
    contentMatchRef: entry.contentMatchRef ?? contentMatchRef(entry.platform, entry.categories[0] ?? 'Other', entry.handle),
    category: entry.categories[0] ?? 'Other',
    validationStatus: entry.validationStatus ?? 'needs_review',
    createdAt: entry.addedAt,
    expiresAt: entry.expiresAt,
  };
}

export function signalEligibility(incident: Incident): {
  eligible: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  if (incident.status !== 'verified') reasons.push('incident is not validated');
  if (!incident.content || incident.content.trim().length < 4) {
    reasons.push('insufficient content to generate a matching reference');
  }
  if (!incident.handle) reasons.push('no account handle for a minimal signal');
  if (!incident.behavior && incident.aiCategories.length === 0) {
    reasons.push('no harmful-content category');
  }
  return { eligible: reasons.length === 0, reasons };
}
