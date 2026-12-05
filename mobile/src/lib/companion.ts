import type {
  Account,
  CompanionDraftPayload,
  FeedPost,
  ProtectionEntry,
} from '@/types';

const CONTENT_SNIPPET_LIMIT = 500;
const CONTEXT_SNIPPET_LIMIT = 240;

export function extractFeedMetadata(
  post: FeedPost,
  account: Account,
  protection?: ProtectionEntry,
): CompanionDraftPayload {
  const timestamp =
    post.timestamp ??
    new Date(Date.now() - post.minutesAgo * 60_000).toISOString();

  return {
    account_ref: account.id,
    platform: post.platform,
    content_snippet: post.content.slice(0, CONTENT_SNIPPET_LIMIT),
    context_snippet: (post.contextSnippet ?? '').slice(0, CONTEXT_SNIPPET_LIMIT),
    timestamp,
    status: protection?.status ?? 'unlisted',
    updated_at: new Date().toISOString(),
  };
}

export function companionHealth(
  shieldEnabled: boolean,
  connected: boolean,
  syncing: boolean,
): { label: string; tone: 'active' | 'paused' | 'cached' | 'syncing' } {
  if (!shieldEnabled) return { label: 'Paused', tone: 'paused' };
  if (syncing) return { label: 'Syncing', tone: 'syncing' };
  if (!connected) return { label: 'Offline · Cached', tone: 'cached' };
  return { label: 'Active · Synced', tone: 'active' };
}
