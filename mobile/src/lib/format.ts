import Ionicons from '@expo/vector-icons/Ionicons';

import type { BehaviorType, Platform } from '@/types';
import { behaviorColor } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function platformIcon(platform: Platform): IconName {
  switch (platform) {
    case 'Facebook':
      return 'logo-facebook';
    case 'Instagram':
      return 'logo-instagram';
    case 'TikTok':
      return 'logo-tiktok';
    case 'X (Twitter)':
      return 'logo-twitter';
    case 'Telegram':
      return 'paper-plane';
    default:
      return 'globe-outline';
  }
}

export function formatTime(minutesAgo: number): string {
  if (minutesAgo < 1) return 'now';
  if (minutesAgo < 60) return `${Math.round(minutesAgo)}m`;
  if (minutesAgo < 1440) return `${Math.round(minutesAgo / 60)}h`;
  return `${Math.round(minutesAgo / 1440)}d`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function relativeFromIso(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(0, Math.round(diff / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export function behaviorStyle(behavior: BehaviorType | string): { fg: string; bg: string } {
  return behaviorColor[behavior] ?? { fg: '#9BAABF', bg: 'rgba(155,170,191,0.14)' };
}

export function shortId(id: string): string {
  return id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
}
