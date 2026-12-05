import Ionicons from '@expo/vector-icons/Ionicons';

import { colors } from '@/theme';
import type {
  ClassificationOutcome,
  ProtectionStatus,
  ReviewStatus,
  SeverityLevel,
  SignalValidationStatus,
} from '@/types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export interface StatusMeta {
  label: string;
  fg: string;
  bg: string;
  icon: IconName;
}

export function reviewStatusMeta(status: ReviewStatus): StatusMeta {
  switch (status) {
    case 'verified':
      return { label: 'Verified', fg: colors.green, bg: colors.greenSoft, icon: 'shield-checkmark' };
    case 'reviewing':
      return { label: 'In review', fg: colors.blue, bg: colors.blueSoft, icon: 'search' };
    case 'disputed':
      return { label: 'Disputed', fg: colors.rose, bg: colors.roseSoft, icon: 'alert-circle' };
    case 'rejected':
      return { label: 'Rejected', fg: colors.textMuted, bg: 'rgba(155,170,191,0.14)', icon: 'close-circle' };
    default:
      return { label: 'Pending', fg: colors.amber, bg: colors.amberSoft, icon: 'time-outline' };
  }
}

export function protectionStatusMeta(status: ProtectionStatus): StatusMeta {
  switch (status) {
    case 'verified':
      return { label: 'Protected', fg: colors.green, bg: colors.greenSoft, icon: 'shield-checkmark' };
    case 'watchlist':
      return { label: 'Watchlist', fg: colors.amber, bg: colors.amberSoft, icon: 'eye-outline' };
    default:
      return { label: 'Pending', fg: colors.blue, bg: colors.blueSoft, icon: 'time-outline' };
  }
}

export function classificationOutcomeMeta(outcome: ClassificationOutcome): StatusMeta {
  switch (outcome) {
    case 'potentially_harmful':
      return {
        label: 'Potentially harmful',
        fg: colors.rose,
        bg: colors.roseSoft,
        icon: 'warning-outline',
      };
    case 'needs_review':
      return {
        label: 'Needs review',
        fg: colors.amber,
        bg: colors.amberSoft,
        icon: 'help-circle-outline',
      };
    default:
      return {
        label: 'Not identified as harmful',
        fg: colors.green,
        bg: colors.greenSoft,
        icon: 'checkmark-circle-outline',
      };
  }
}

export function severityMeta(severity: SeverityLevel): StatusMeta {
  switch (severity) {
    case 'high':
      return { label: 'High urgency', fg: colors.rose, bg: colors.roseSoft, icon: 'flame-outline' };
    case 'medium':
      return { label: 'Medium urgency', fg: colors.amber, bg: colors.amberSoft, icon: 'alert-outline' };
    case 'low':
      return { label: 'Low urgency', fg: colors.blue, bg: colors.blueSoft, icon: 'information-circle-outline' };
    default:
      return { label: 'No severity', fg: colors.textMuted, bg: 'rgba(155,170,191,0.14)', icon: 'remove-outline' };
  }
}

export function signalValidationMeta(status: SignalValidationStatus): StatusMeta {
  switch (status) {
    case 'validated':
      return { label: 'Validated', fg: colors.green, bg: colors.greenSoft, icon: 'shield-checkmark' };
    case 'withdrawn':
      return { label: 'Withdrawn', fg: colors.textMuted, bg: 'rgba(155,170,191,0.14)', icon: 'close-circle-outline' };
    default:
      return { label: 'Needs review', fg: colors.amber, bg: colors.amberSoft, icon: 'help-circle-outline' };
  }
}
