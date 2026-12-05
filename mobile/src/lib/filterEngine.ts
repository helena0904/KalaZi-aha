import type {
  Account,
  BehaviorType,
  CompanionDraftPayload,
  FeedPost,
  ProtectionEntry,
  Settings,
} from '@/types';
import { analyzeText, type Analysis } from './ai';
import { extractFeedMetadata } from './companion';
import { isSignalActive } from './signals';

export type FilterDecision = 'allow' | 'hide' | 'blur';

export interface EvaluatedPost {
  post: FeedPost;
  account: Account;
  metadata: CompanionDraftPayload;
  decision: FilterDecision;
  protection?: ProtectionEntry;
  analysis: Analysis;
  flagged: boolean;
}

export interface FeedResult {
  items: EvaluatedPost[];
  hidden: number;
  blurred: number;
  flagged: number;
  shieldedAccounts: number;
}

const EMPTY_ANALYSIS: Analysis = {
  score: 0,
  confidence: 0,
  categories: [],
  severity: 'none',
  outcome: 'not_identified',
  language: 'unknown',
  requiresHumanReview: false,
  matches: [],
};

export function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@+/, '').toLowerCase();
}

export function protectionKey(platform: string, handle: string): string {
  return `${platform.toLowerCase()}::${normalizeHandle(handle)}`;
}

function rank(entry: ProtectionEntry): number {
  const status = entry.status === 'verified' ? 3 : entry.status === 'watchlist' ? 2 : 1;
  const source = entry.source === 'community' ? 1 : 0;
  return status * 2 + source;
}

/**
 * Builds a lookup index once per protection-list revision.
 * Keeps feed evaluation at O(posts) instead of O(posts * protection).
 */
export function buildProtectionIndex(
  protection: ProtectionEntry[],
): Map<string, ProtectionEntry> {
  const index = new Map<string, ProtectionEntry>();
  for (const entry of protection) {
    if (!isSignalActive(entry)) continue;
    const key = protectionKey(entry.platform, entry.handle);
    const current = index.get(key);
    if (!current || rank(entry) >= rank(current)) {
      index.set(key, entry);
    }
  }
  return index;
}

export function isBlockingEntry(entry: ProtectionEntry | undefined): boolean {
  if (!entry) return false;
  if (!isSignalActive(entry)) return false;
  return entry.status === 'verified' || entry.source === 'personal';
}

export function analyzePost(text: string, settings: Settings): Analysis {
  if (!settings.aiDetection) return EMPTY_ANALYSIS;
  return analyzeText(text);
}

export function evaluateFeed(
  posts: FeedPost[],
  accounts: Account[],
  index: Map<string, ProtectionEntry>,
  settings: Settings,
): FeedResult {
  const accountMap = new Map(accounts.map((a) => [a.id, a]));
  const items: EvaluatedPost[] = [];
  let hidden = 0;
  let blurred = 0;
  let flagged = 0;
  const shielded = new Set<string>();

  for (const post of posts) {
    if (settings.platform !== 'All' && post.platform !== settings.platform) {
      continue;
    }

    const account = accountMap.get(post.accountId);
    if (!account) continue;

    const protection = index.get(protectionKey(post.platform, account.handle));
    const analysis = analyzePost(post.content, settings);

    let decision: FilterDecision = 'allow';
    if (settings.shieldEnabled && isBlockingEntry(protection)) {
      decision = settings.filterMode === 'blur' ? 'blur' : 'hide';
      shielded.add(`${post.platform}::${account.id}`);
      if (decision === 'hide') hidden += 1;
      else blurred += 1;
    }

    const isFlagged =
      decision === 'allow' &&
      (analysis.outcome === 'potentially_harmful' || analysis.outcome === 'needs_review');
    if (isFlagged) flagged += 1;

    items.push({
      post,
      account,
      metadata: extractFeedMetadata(post, account, protection),
      decision,
      protection,
      analysis,
      flagged: isFlagged,
    });
  }

  return {
    items,
    hidden,
    blurred,
    flagged,
    shieldedAccounts: shielded.size,
  };
}

export function recommendedBehavior(categories: BehaviorType[]): BehaviorType {
  return categories[0] ?? 'Gender-Based Harassment';
}
