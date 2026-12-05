import type { Platform } from '@/types';
import { colors } from '@/theme';

export type CoverageStatus = 'active' | 'beta' | 'planned';

export interface PlatformProfile {
  platform: Platform;
  status: CoverageStatus;
  scope: string;
  health: number;
  selectors: string[];
  lastCheck: string;
  note: string;
}

export const PLATFORM_PROFILES: PlatformProfile[] = [
  {
    platform: 'Facebook',
    status: 'active',
    scope: 'Feed, comments & DM screenshots',
    health: 99,
    selectors: [
      'article[role="article"]',
      'div[data-ad-preview="message"]',
      'div[role="article"] [dir="auto"]',
    ],
    lastCheck: 'just now',
    note: 'Primary prototype target. Selector watcher auto-recovers after layout shifts.',
  },
  {
    platform: 'Instagram',
    status: 'beta',
    scope: 'Feed captions & comment threads',
    health: 94,
    selectors: ['article', 'span[dir="auto"]'],
    lastCheck: '6 min ago',
    note: 'Beta coverage. Reels comments are not yet supported.',
  },
  {
    platform: 'TikTok',
    status: 'planned',
    scope: 'Comments (planned)',
    health: 0,
    selectors: [],
    lastCheck: '—',
    note: 'Awaiting a stable comment container selector.',
  },
  {
    platform: 'X (Twitter)',
    status: 'planned',
    scope: 'Replies & quotes (planned)',
    health: 0,
    selectors: [],
    lastCheck: '—',
    note: 'Planned for the Phase 3 expansion.',
  },
  {
    platform: 'Telegram',
    status: 'planned',
    scope: 'Channel comments (planned)',
    health: 0,
    selectors: [],
    lastCheck: '—',
    note: 'Mobile workflow research in progress.',
  },
];

export function coverageMeta(status: CoverageStatus): {
  label: string;
  fg: string;
  bg: string;
} {
  switch (status) {
    case 'active':
      return { label: 'Active', fg: colors.green, bg: colors.greenSoft };
    case 'beta':
      return { label: 'Beta', fg: colors.blue, bg: colors.blueSoft };
    default:
      return { label: 'Planned', fg: colors.textMuted, bg: 'rgba(155,170,191,0.14)' };
  }
}
