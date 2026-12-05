export type Platform =
  | 'Facebook'
  | 'Instagram'
  | 'TikTok'
  | 'X (Twitter)'
  | 'Telegram';

export type BehaviorType =
  | 'Misogyny'
  | 'Gender-Based Harassment'
  | 'Threats'
  | 'Victim-Blaming'
  | 'Sexual Harassment'
  | 'Harmful Gender Stereotypes';

export type ClassificationOutcome =
  | 'potentially_harmful'
  | 'needs_review'
  | 'not_identified';

export type SeverityLevel = 'none' | 'low' | 'medium' | 'high';

export type DetectedLanguage = 'amharic' | 'english' | 'mixed' | 'unknown';

export type ReviewStatus =
  | 'pending'
  | 'reviewing'
  | 'verified'
  | 'disputed'
  | 'rejected';

export type ProtectionStatus = 'pending' | 'watchlist' | 'verified';

export type ProtectionSource = 'community' | 'personal';

export type SignalValidationStatus = 'validated' | 'needs_review' | 'withdrawn';

export interface Account {
  id: string;
  handle: string;
  displayName: string;
  platform: Platform;
  avatarColor: string;
  evasionSuspect?: boolean;
}

export interface FeedPost {
  id: string;
  accountId: string;
  platform: Platform;
  content: string;
  timestamp?: string;
  contextSnippet?: string;
  minutesAgo: number;
  likes: number;
  replies: number;
  isDM?: boolean;
}

export interface CompanionDraftPayload {
  account_ref: string;
  platform: Platform;
  content_snippet: string;
  context_snippet: string;
  timestamp: string;
  status: ProtectionStatus | 'unlisted';
  updated_at: string;
}

export interface ProtectionEntry {
  id: string;
  accountId: string;
  handle: string;
  displayName: string;
  platform: Platform;
  avatarColor: string;
  status: ProtectionStatus;
  source: ProtectionSource;
  categories: BehaviorType[];
  reportCount: number;
  verifiedBy: number;
  addedAt: string;
  note?: string;
  evasionSuspect?: boolean;
  signalId?: string;
  contentMatchRef?: string;
  validationStatus?: SignalValidationStatus;
  expiresAt?: string;
  withdrawnAt?: string;
}

export interface Incident {
  id: string;
  accountId: string;
  handle: string;
  displayName: string;
  platform: Platform;
  avatarColor: string;
  content: string;
  reportedAt: string;
  behavior: BehaviorType;
  status: ReviewStatus;
  confirmations: number;
  disputes: number;
  threshold: number;
  evidenceNote?: string;
  sourceMetadata?: CompanionDraftPayload;
  aiCategories: BehaviorType[];
  aiScore: number;
  classificationOutcome?: ClassificationOutcome;
  severity?: SeverityLevel;
  detectedLanguage?: DetectedLanguage;
  requiresHumanReview?: boolean;
  postId?: string;
  addedToShield: boolean;
}

export interface Settings {
  shieldEnabled: boolean;
  filterMode: 'hide' | 'blur';
  showPlaceholders: boolean;
  autoSync: boolean;
  liveUpdates: boolean;
  aiDetection: boolean;
  notifyOnNewShield: boolean;
  platform: Platform | 'All';
}

export interface SyncEvent {
  id: string;
  at: string;
  kind: 'sync' | 'verified' | 'added' | 'removed' | 'withdrawn' | 'expired';
  message: string;
}

export interface SyncState {
  connected: boolean;
  syncing: boolean;
  revision: number;
  cacheUpdatedAt: string;
  updatesApplied: number;
  events: SyncEvent[];
}

export interface SharedSafetySignal {
  signalId: string;
  contentMatchRef: string;
  category: BehaviorType | 'Other';
  validationStatus: SignalValidationStatus;
  createdAt: string;
  expiresAt?: string;
}

export interface ReportInput {
  accountId?: string;
  handle: string;
  displayName?: string;
  platform: Platform;
  content: string;
  behavior: BehaviorType;
  evidenceNote?: string;
  sourceMetadata?: CompanionDraftPayload;
  postId?: string;
  quick?: boolean;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warn';
}
