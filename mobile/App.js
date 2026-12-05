
import React, { useMemo, useState } from 'react';
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

const PURPLE = '#7041A6';
const DARK = '#241833';
const MUTED = '#766D80';
const BG = '#F7F4FA';
const BORDER = '#E8E0EF';
const WHITE = '#FFFFFF';

const PLATFORMS = [
  'Instagram',
  'Facebook',
  'TikTok',
  'X',
  'Snapchat',
  'Telegram',
  'WhatsApp',
  'YouTube',
  'Other',
];

const PASSWORD_RULES = [
  {
    label: 'At least 8 characters',
    test: (value) => value.length >= 8,
  },
  {
    label: 'One uppercase letter (A–Z)',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    label: 'One lowercase letter (a–z)',
    test: (value) => /[a-z]/.test(value),
  },
  {
    label: 'One number (0–9)',
    test: (value) => /[0-9]/.test(value),
  },
  {
    label: 'One special character (!@#$...)',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

const isStrongPassword = (password) =>
  PASSWORD_RULES.every((rule) => rule.test(password));

const isValidGmail = (email) => {
  const value = email.trim();

  // Gmail-style address: 6–30 characters before @gmail.com.
  // Dots cannot be consecutive or at the beginning/end.
  const pattern =
    /^[a-zA-Z0-9](?:[a-zA-Z0-9.]{4,28}[a-zA-Z0-9])@gmail\.com$/;

  return pattern.test(value) && !value.split('@')[0].includes('..');
};

const TABS = [
  { key: 'home', label: 'Home', icon: '⌂' },
  { key: 'report', label: 'Report', icon: '＋' },
  { key: 'incidents', label: 'Incidents', icon: '▤' },
  { key: 'shield', label: 'Shield', icon: '◇' },
  { key: 'wall', label: 'Wall', icon: '◎' },
];

const ALLOWED_TRANSITIONS = {
  Submitted: ['Pending Review'],
  'Pending Review': ['Under Review', 'Withdrawn'],
  'Under Review': ['Validated', 'Rejected', 'Needs Context', 'Escalated'],
  'Needs Context': ['Under Review', 'Withdrawn'],
  Escalated: ['Validated', 'Rejected', 'Needs Context'],
  Validated: ['Appealed', 'Reconsideration', 'Expired'],
  Rejected: ['Appealed', 'Reconsideration'],
  Appealed: ['Reconsideration'],
  Reconsideration: ['Validated', 'Rejected', 'Needs Context'],
  Expired: ['Reconsideration'],
  Withdrawn: [],
};

const makeId = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

const nowLabel = () => new Date().toLocaleString();

function AppButton({
  title,
  onPress,
  secondary = false,
  disabled = false,
  small = false,
  style,
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.buttonSecondary,
        disabled && styles.buttonDisabled,
        small && styles.buttonSmall,
        style,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.buttonTextSecondary,
          disabled && styles.buttonTextDisabled,
          small && styles.buttonTextSmall,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

function Chip({ label, selected, onPress, compact = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.chip,
        selected && styles.chipSelected,
        compact && styles.chipCompact,
      ]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  autoCapitalize = 'sentences',
  helperText,
  helperTone = 'default',
  secureTextEntry = false,
  rightAccessory = null,
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <View style={styles.inputShell}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder || ''}
          placeholderTextColor="#A49AAA"
          multiline={multiline}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={!secureTextEntry}
          secureTextEntry={secureTextEntry}
          style={[
            styles.input,
            multiline && styles.inputMultiline,
            rightAccessory && styles.inputWithAccessory,
          ]}
        />

        {rightAccessory && (
          <View style={styles.inputAccessory}>{rightAccessory}</View>
        )}
      </View>

      {!!helperText && (
        <Text
          style={[
            styles.fieldHelper,
            helperTone === 'success' && styles.fieldHelperSuccess,
            helperTone === 'error' && styles.fieldHelperError,
          ]}
        >
          {helperText}
        </Text>
      )}
    </View>
  );
}

function SectionTitle({ title, subtitle }) {
  return (
    <View style={styles.sectionTitleWrap}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!subtitle && (
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      )}
    </View>
  );
}

function StatusPill({ status }) {
  const tone =
    status === 'Validated'
      ? 'green'
      : status === 'Rejected' ||
          status === 'Withdrawn' ||
          status === 'Expired'
        ? 'grey'
        : status === 'Escalated'
          ? 'orange'
          : 'purple';

  return (
    <View style={[styles.statusPill, styles[`status_${tone}`]]}>
      <Text style={[styles.statusText, styles[`statusText_${tone}`]]}>
        {status}
      </Text>
    </View>
  );
}

function IncidentCard({ incident, onPress, compact = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={styles.incidentCard}
    >
      <View style={styles.rowBetween}>
        <Text style={styles.cardEyebrow}>{incident.id}</Text>
        <StatusPill status={incident.status} />
      </View>

      <Text style={styles.incidentHeading}>
        {incident.category || 'Incident report'} · {incident.submissionType}
      </Text>

      <Text
        numberOfLines={compact ? 2 : 3}
        style={styles.incidentExcerpt}
      >
        {incident.content}
      </Text>

      <View style={styles.rowBetween}>
        <Text style={styles.cardMeta}>
          {incident.platform || 'Platform not specified'}
        </Text>
        <Text style={styles.cardMeta}>{incident.submittedAt}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('home');

  const [authScreen, setAuthScreen] = useState(null);
  const [pendingTab, setPendingTab] = useState(null);
  const [loginPrompt, setLoginPrompt] = useState(false);
  const [notice, setNotice] = useState(null);

  const [isDemoModerator, setIsDemoModerator] = useState(false);

  const [incidents, setIncidents] = useState([]);
  const [appeals, setAppeals] = useState([]);

  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [appealReason, setAppealReason] = useState('');
  const [decisionReason, setDecisionReason] = useState('');

  const [decisionTarget, setDecisionTarget] = useState('Validated');
  const [appealOutcome, setAppealOutcome] = useState('upheld');
  const [modifiedAppealStatus, setModifiedAppealStatus] =
    useState('Validated');

  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [platformPickerVisible, setPlatformPickerVisible] = useState(false);

  const [report, setReport] = useState({
    submissionType: 'Comment',
    content: '',
    platform: '',
    otherPlatform: '',
    category: 'Harassment',
    language: 'English',
    username: '',
    originalUrl: '',
    context: '',
    relevantDate: '',
    explanation: '',
  });

  const [evidence, setEvidence] = useState([]);
  const [consent, setConsent] = useState(false);

  const selectedIncident = useMemo(
    () => incidents.find((item) => item.id === selectedIncidentId) || null,
    [incidents, selectedIncidentId]
  );

  const myIncidents = useMemo(
    () =>
      user
        ? incidents.filter((item) => item.reporterId === user.id)
        : [],
    [incidents, user]
  );

  const showNotice = (title, message, actionLabel, action) => {
    setNotice({ title, message, actionLabel, action });
  };

  const handleTabPress = (tab) => {
    if ((tab === 'report' || tab === 'incidents') && !user) {
      setPendingTab(tab);
      setLoginPrompt(true);
      return;
    }

    setSelectedIncidentId(null);
    setActiveTab(tab);
  };

  const openLogin = () => {
    setLoginPrompt(false);
    setShowPassword(false);
    setAuthScreen('login');
  };

  const openRegister = () => {
    setLoginPrompt(false);
    setShowPassword(false);
    setAuthScreen('register');
  };

  // Both login and registration require a valid Gmail address
  // and a password that meets the displayed strength rules.
  const completeAuth = () => {
    if (authScreen === 'register' && !authName.trim()) {
      showNotice(
        'Name required',
        'Please enter your name before creating an account.'
      );
      return;
    }

    if (!isValidGmail(authEmail)) {
      showNotice(
        'Invalid Gmail address',
        'Please enter a valid Gmail address ending in @gmail.com. Example: name@gmail.com.'
      );
      return;
    }

    if (!isStrongPassword(authPassword)) {
      showNotice(
        'Password is not strong enough',
        'Your password must have at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character.'
      );
      return;
    }

    const normalizedEmail = authEmail.trim().toLowerCase();
    const displayName =
      authName.trim() || normalizedEmail.split('@')[0] || 'Member';

    setUser({
      id: makeId('MEMBER'),
      name: displayName,
      email: normalizedEmail,
    });

    setIsDemoModerator(false);
    setAuthScreen(null);

    setActiveTab(pendingTab || 'home');
    setPendingTab(null);

    setAuthName('');
    setAuthEmail('');
    setAuthPassword('');
    setShowPassword(false);

    showNotice(
      'Welcome to Kaleziah',
      'You are signed in to this local prototype. Account details are not stored on a server.'
    );
  };

  const signOut = () => {
    setUser(null);
    setIsDemoModerator(false);
    setActiveTab('home');
    setSelectedIncidentId(null);
    setAuthScreen(null);

    showNotice(
      'Signed out',
      'You are now browsing as a guest.'
    );
  };

  const updateReport = (field, value) =>
    setReport((current) => ({
      ...current,
      [field]: value,
    }));

  const pickEvidence = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: true,
      });

      if (result.canceled) return;

      const picked =
        result.assets || (result.type === 'success' ? [result] : []);

      if (!picked.length) return;

      setEvidence((current) => [
        ...current,
        ...picked.map((file) => ({
          name: file.name || 'Selected evidence',
          uri: file.uri,
          mimeType: file.mimeType || null,
          size: file.size || null,
        })),
      ]);
    } catch (error) {
      showNotice(
        'Could not select file',
        'Please try choosing the evidence file again.'
      );
    }
  };

  const submitIncident = () => {
    if (!user) {
      setPendingTab('report');
      setLoginPrompt(true);
      return;
    }

    const selectedPlatform =
      report.platform === 'Other'
        ? report.otherPlatform.trim()
        : report.platform.trim();

    if (!report.submissionType) {
      showNotice(
        'Submission type required',
        'Please choose whether the incident concerns a comment, DM, profile, or other content.'
      );
      return;
    }

    if (!report.platform.trim()) {
      showNotice(
        'Platform required',
        'Please select the social media platform where the content appeared.'
      );
      return;
    }

    if (report.platform === 'Other' && !report.otherPlatform.trim()) {
      showNotice(
        'Platform name required',
        'You selected Other. Please enter the name of the platform.'
      );
      return;
    }

    if (!report.username.trim()) {
      showNotice(
        'Reported username required',
        'Please provide the username or handle of the account associated with the reported content.'
      );
      return;
    }

    if (!report.content.trim()) {
      showNotice(
        'Submitted content required',
        'Please describe or paste the harmful content you are reporting.'
      );
      return;
    }

    if (!report.explanation.trim()) {
      showNotice(
        'Reason for reporting required',
        'Please explain why you are reporting this content and what makes it harmful.'
      );
      return;
    }

    if (!consent) {
      showNotice(
        'Consent required',
        'Please read and accept the submission consent before continuing.'
      );
      return;
    }

    const incidentId = makeId('INC');
    const submittedAt = nowLabel();

    const incident = {
      id: incidentId,
      submissionType: report.submissionType,
      content: report.content.trim(),
      platform: selectedPlatform,
      platformSelection: report.platform,
      category: report.category,
      language: report.language,
      username: report.username.trim(),
      originalUrl: report.originalUrl.trim(),
      context: report.context.trim(),
      relevantDate: report.relevantDate.trim(),
      explanation: report.explanation.trim(),
      evidence: [...evidence],
      submittedAt,
      reporterId: user.id,
      reporterName: user.name,
      aiAssessment: 'Not connected — no AI assessment was performed',
      status: 'Pending Review',
      assignedModerator: null,
      decisionReason: '',
      originalDecision: null,
      audit: [
        {
          status: 'Submitted',
          at: submittedAt,
          by: user.id,
          note: 'Incident submitted by the reporter',
        },
        {
          status: 'Pending Review',
          at: submittedAt,
          by: 'SYSTEM',
          note: 'Added to the review queue',
        },
      ],
    };

    setIncidents((current) => [incident, ...current]);

    setReport({
      submissionType: 'Comment',
      content: '',
      platform: '',
      otherPlatform: '',
      category: 'Harassment',
      language: 'English',
      username: '',
      originalUrl: '',
      context: '',
      relevantDate: '',
      explanation: '',
    });

    setEvidence([]);
    setConsent(false);
    setActiveTab('incidents');

    showNotice(
      'Incident submitted',
      `Your Incident Card ${incidentId} has been created and is pending review.`
    );
  };

  const updateIncidentThroughTransitions = (
    incidentId,
    nextStatuses,
    reason = '',
    actor = user?.id || 'SYSTEM'
  ) => {
    const currentIncident = incidents.find(
      (item) => item.id === incidentId
    );

    if (!currentIncident) return false;

    let testStatus = currentIncident.status;

    for (const nextStatus of nextStatuses) {
      const allowed = ALLOWED_TRANSITIONS[testStatus] || [];

      if (!allowed.includes(nextStatus)) return false;

      testStatus = nextStatus;
    }

    setIncidents((current) =>
      current.map((incident) => {
        if (incident.id !== incidentId) return incident;

        let updated = {
          ...incident,
          audit: [...(incident.audit || [])],
        };

        for (const nextStatus of nextStatuses) {
          const event = {
            status: nextStatus,
            at: nowLabel(),
            by: actor,
            note: reason || `Status changed to ${nextStatus}`,
          };

          updated = {
            ...updated,
            status: nextStatus,
            decisionReason: reason || updated.decisionReason,
            originalDecision:
              updated.originalDecision ||
              (nextStatus === 'Validated' || nextStatus === 'Rejected'
                ? nextStatus
                : null),
            audit: [...updated.audit, event],
          };
        }

        return updated;
      })
    );

    return true;
  };

  const updateIncidentStatus = (
    incidentId,
    nextStatus,
    reason = '',
    actor = user?.id || 'SYSTEM'
  ) =>
    updateIncidentThroughTransitions(
      incidentId,
      [nextStatus],
      reason,
      actor
    );

  const withdrawIncident = (incident) => {
    if (!user || incident.reporterId !== user.id) return;

    const changed = updateIncidentStatus(
      incident.id,
      'Withdrawn',
      'Withdrawn by the reporter'
    );

    if (changed) {
      setSelectedIncidentId(null);
      setActiveTab('incidents');

      showNotice(
        'Report withdrawn',
        'Your report has been withdrawn from the review queue.'
      );
    }
  };

  const submitAppeal = (incident) => {
    if (!user || incident.reporterId !== user.id) return;

    if (!appealReason.trim()) {
      showNotice(
        'Add an appeal reason',
        'Please explain what context, evidence, or detail should be reconsidered.'
      );
      return;
    }

    const appealId = makeId('APL');

    const changed = updateIncidentStatus(
      incident.id,
      'Appealed',
      'Reporter submitted an appeal'
    );

    if (!changed) {
      showNotice(
        'Appeal unavailable',
        'This incident is not currently eligible for an appeal.'
      );
      return;
    }

    setAppeals((current) => [
      {
        id: appealId,
        incidentId: incident.id,
        reporterId: user.id,
        reason: appealReason.trim(),
        submittedAt: nowLabel(),
        status: 'Pending Review',
        originalDecision: incident.status,
        outcome: '',
        reviewerId: null,
      },
      ...current,
    ]);

    setAppealReason('');

    showNotice(
      'Appeal submitted',
      `Your appeal ${appealId} has been added to the reconsideration queue.`
    );
  };

  const assignForReview = (incident) => {
    if (!isDemoModerator || !user) return;

    if (incident.reporterId === user.id) {
      showNotice(
        'Conflict of interest',
        'A moderator cannot review their own report.'
      );
      return;
    }

    if (
      incident.status === 'Pending Review' ||
      incident.status === 'Needs Context'
    ) {
      const changed = updateIncidentStatus(
        incident.id,
        'Under Review',
        'Assigned to a moderator for review'
      );

      if (!changed) return;
    } else if (incident.status === 'Appealed') {
      const changed = updateIncidentStatus(
        incident.id,
        'Reconsideration',
        'Appeal assigned for independent reconsideration'
      );

      if (!changed) return;
    }

    setIncidents((current) =>
      current.map((item) =>
        item.id === incident.id
          ? { ...item, assignedModerator: user.id }
          : item
      )
    );

    showNotice(
      'Review assigned',
      'The incident is assigned to the current demo moderator.'
    );
  };

  const makeModerationDecision = (incident, nextStatus) => {
    if (!isDemoModerator || !user) return;

    if (incident.reporterId === user.id) {
      showNotice(
        'Conflict of interest',
        'A moderator cannot decide their own report.'
      );
      return;
    }

    if (!decisionReason.trim()) {
      showNotice(
        'Reason required',
        'Please enter a reason for the moderation decision.'
      );
      return;
    }

    const changed = updateIncidentStatus(
      incident.id,
      nextStatus,
      decisionReason.trim(),
      user.id
    );

    if (!changed) {
      showNotice(
        'Decision not allowed',
        `The status ${incident.status} cannot move directly to ${nextStatus}.`
      );
      return;
    }

    setDecisionReason('');
    setSelectedIncidentId(null);
    setActiveTab('account');

    showNotice(
      'Decision recorded',
      `The incident is now marked ${nextStatus}.`
    );
  };

  const decideAppeal = (appeal) => {
    if (!isDemoModerator || !user) return;

    const incident = incidents.find(
      (item) => item.id === appeal.incidentId
    );

    if (!incident) return;

    if (incident.reporterId === user.id) {
      showNotice(
        'Conflict of interest',
        'A moderator cannot decide an appeal on their own report.'
      );
      return;
    }

    if (!decisionReason.trim()) {
      showNotice(
        'Reason required',
        'Please enter a reason for the appeal outcome.'
      );
      return;
    }

    const transitions = [];

    if (incident.status === 'Appealed') {
      transitions.push('Reconsideration');
    }

    let finalStatus = 'Rejected';
    let outcomeLabel = 'Validation withdrawn';

    if (appealOutcome === 'upheld') {
      finalStatus =
        appeal.originalDecision === 'Validated'
          ? 'Validated'
          : 'Rejected';

      outcomeLabel = 'Original decision upheld';
    } else if (appealOutcome === 'modified') {
      finalStatus = modifiedAppealStatus;
      outcomeLabel = 'Decision modified';
    } else if (appealOutcome === 'context') {
      finalStatus = 'Needs Context';
      outcomeLabel = 'Additional context requested';
    } else if (appealOutcome === 'expired') {
      finalStatus = 'Expired';
      outcomeLabel = 'Signal expired';

      transitions.push('Validated', 'Expired');
    }

    if (appealOutcome !== 'expired') {
      transitions.push(finalStatus);
    }

    const moved = updateIncidentThroughTransitions(
      incident.id,
      transitions,
      decisionReason.trim(),
      user.id
    );

    if (!moved) {
      showNotice(
        'Appeal could not be resolved',
        'The incident status has changed or this outcome is not allowed by the review workflow.'
      );
      return;
    }

    setAppeals((current) =>
      current.map((item) =>
        item.id === appeal.id
          ? {
              ...item,
              status: 'Resolved',
              outcome: outcomeLabel,
              reviewerId: user.id,
              resolvedAt: nowLabel(),
              reviewReason: decisionReason.trim(),
            }
          : item
      )
    );

    setDecisionReason('');

    showNotice(
      'Appeal reviewed',
      `${outcomeLabel}. The incident and its audit history have been updated.`
    );
  };

  const openIncident = (incident) => {
    setSelectedIncidentId(incident.id);
    setActiveTab('incidentDetail');
  };

  const resetToHome = () => {
    setSelectedIncidentId(null);
    setActiveTab('home');
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity onPress={resetToHome} activeOpacity={0.8}>
        <Text style={styles.brand}>
          Kaleziah <Text style={styles.brandAccent}>— Her Voice</Text>
        </Text>
        <Text style={styles.tagline}>
          Her Voice. Her Safety. Our Protection.
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => setActiveTab('account')}
        style={styles.profileButton}
      >
        <Text style={styles.profileButtonText}>
          {user ? user.name.slice(0, 1).toUpperCase() : 'G'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderBottomNav = () => (
    <View style={styles.bottomNav}>
      {TABS.map((tab) => (
        <TouchableOpacity
          key={tab.key}
          onPress={() => handleTabPress(tab.key)}
          style={styles.navItem}
          activeOpacity={0.75}
        >
          <Text
            style={[
              styles.navIcon,
              activeTab === tab.key && styles.navIconActive,
            ]}
          >
            {tab.icon}
          </Text>

          <Text
            style={[
              styles.navLabel,
              activeTab === tab.key && styles.navLabelActive,
            ]}
          >
            {tab.label}
          </Text>

          {activeTab === tab.key && <View style={styles.navIndicator} />}
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderHome = () => (
    <>
      <View style={styles.hero}>
        <Text style={styles.heroEyebrow}>
          COMMUNITY-POWERED ONLINE PROTECTION
        </Text>

        <Text style={styles.heroTitle}>
          Your voice can help protect another woman.
        </Text>

        <Text style={styles.heroBody}>
          Report harmful online content, follow your submissions, and learn
          how the community works together to improve safety.
        </Text>

        <AppButton
          title="Explore how it works"
          onPress={() => setActiveTab('shield')}
          style={{ alignSelf: 'flex-start', marginTop: 14 }}
        />
      </View>

      {!user && (
        <View style={styles.guestNotice}>
          <Text style={styles.guestNoticeTitle}>
            You are browsing as a guest
          </Text>

          <Text style={styles.guestNoticeBody}>
            You can explore the public areas. Sign in to submit reports or view
            your Incident Cards.
          </Text>

          <AppButton
            title="Log in or create an account"
            onPress={openLogin}
            secondary
            small
            style={{ alignSelf: 'flex-start', marginTop: 10 }}
          />
        </View>
      )}

      <SectionTitle
        title="How Kaleziah works"
        subtitle="A safer process built around reporting, review, and privacy."
      />

      <View style={styles.featureGrid}>
        <View style={styles.featureCard}>
          <Text style={styles.featureNumber}>01</Text>
          <Text style={styles.featureTitle}>Report</Text>
          <Text style={styles.featureBody}>
            Submit harmful comments, DMs, profiles, or other online incidents.
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureNumber}>02</Text>
          <Text style={styles.featureTitle}>Review</Text>
          <Text style={styles.featureBody}>
            Authorized moderators examine evidence and context before deciding.
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureNumber}>03</Text>
          <Text style={styles.featureTitle}>Protect</Text>
          <Text style={styles.featureBody}>
            Only limited, privacy-preserving safety information may be shared.
          </Text>
        </View>
      </View>

      <SectionTitle title="Quick access" />

      <View style={styles.quickActions}>
        <AppButton
          title="Submit an incident"
          onPress={() => handleTabPress('report')}
        />

        <AppButton
          title="View my incidents"
          onPress={() => handleTabPress('incidents')}
          secondary
        />
      </View>

      {isDemoModerator && (
        <View style={styles.demoBanner}>
          <Text style={styles.demoBannerText}>
            Demo moderator mode is enabled on this device.
          </Text>

          <AppButton
            title="Open review dashboard"
            onPress={() => setActiveTab('moderator')}
            small
            style={{ marginTop: 8 }}
          />
        </View>
      )}
    </>
  );

  const renderReport = () => (
    <>
      <SectionTitle
        title="Submit an incident"
        subtitle="Create a private Incident Card for moderator review."
      />

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>Your report is private</Text>
        <Text style={styles.infoBody}>
          The information you submit is for the review process. Evidence is
          not automatically published on the Community Accountability Wall.
        </Text>
      </View>

      <Text style={styles.fieldLabel}>Submission type *</Text>

      <View style={styles.chipRow}>
        {['Comment', 'DM', 'Profile', 'Other'].map((item) => (
          <Chip
            key={item}
            label={item}
            selected={report.submissionType === item}
            onPress={() => updateReport('submissionType', item)}
          />
        ))}
      </View>

      <Text style={styles.fieldLabel}>Social media platform *</Text>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setPlatformPickerVisible(true)}
        style={styles.dropdownButton}
      >
        <Text
          style={[
            styles.dropdownValue,
            !report.platform && styles.dropdownPlaceholder,
          ]}
        >
          {report.platform || 'Select a social media platform'}
        </Text>
        <Text style={styles.dropdownChevron}>⌄</Text>
      </TouchableOpacity>

      {report.platform === 'Other' && (
        <Field
          label="Enter platform name *"
          value={report.otherPlatform}
          onChangeText={(value) => updateReport('otherPlatform', value)}
          placeholder="Enter the platform name"
        />
      )}

      <Text style={styles.fieldLabel}>Harm category *</Text>

      <View style={styles.chipRow}>
        {[
          'Harassment',
          'Threats',
          'Impersonation',
          'Hate or abuse',
          'Stalking',
          'Other',
        ].map((item) => (
          <Chip
            key={item}
            label={item}
            selected={report.category === item}
            onPress={() => updateReport('category', item)}
            compact
          />
        ))}
      </View>

      <Text style={styles.fieldLabel}>Language</Text>

      <View style={styles.chipRow}>
        {['English', 'Amharic', 'Oromo', 'Tigrinya', 'Other'].map((item) => (
          <Chip
            key={item}
            label={item}
            selected={report.language === item}
            onPress={() => updateReport('language', item)}
            compact
          />
        ))}
      </View>

      <Field
        label="Submitted content or reference *"
        value={report.content}
        onChangeText={(value) => updateReport('content', value)}
        multiline
        placeholder="Describe or paste the harmful content. Avoid adding unrelated personal information."
      />

      <Field
        label="Reported account username / handle *"
        value={report.username}
        onChangeText={(value) => updateReport('username', value)}
        placeholder="Enter the username or handle of the account"
        helperText="Required for authorized moderators to identify the account connected to the reported content. This information is private and is not shown on the public Wall."
      />

      <Field
        label="Reason for reporting *"
        value={report.explanation}
        onChangeText={(value) => updateReport('explanation', value)}
        multiline
        placeholder="Explain why you are reporting this content and what makes it harmful."
        helperText="Please explain what happened and why this content should be reviewed."
      />

      <Field
        label="Original content URL (optional)"
        value={report.originalUrl}
        onChangeText={(value) => updateReport('originalUrl', value)}
        placeholder="https://..."
        autoCapitalize="none"
      />

      <Field
        label="Relevant date or time (optional)"
        value={report.relevantDate}
        onChangeText={(value) => updateReport('relevantDate', value)}
        placeholder="When did it happen?"
      />

      <Field
        label="Additional context (optional)"
        value={report.context}
        onChangeText={(value) => updateReport('context', value)}
        multiline
        placeholder="What happened before or after this content?"
      />

      <View style={styles.evidenceBox}>
        <Text style={styles.fieldLabel}>Supporting evidence (optional)</Text>

        <Text style={styles.helperText}>
          Choose screenshots or documents from your device. In this prototype,
          files are selected locally and are not uploaded to a server.
        </Text>

        <AppButton
          title="＋ Choose evidence files"
          onPress={pickEvidence}
          secondary
          small
          style={{ alignSelf: 'flex-start', marginTop: 10 }}
        />

        {evidence.map((file, index) => (
          <View key={`${file.name}-${index}`} style={styles.fileRow}>
            <Text style={styles.fileName} numberOfLines={1}>
              {file.name}
            </Text>

            <TouchableOpacity
              onPress={() =>
                setEvidence((current) =>
                  current.filter((_, i) => i !== index)
                )
              }
            >
              <Text style={styles.removeText}>Remove</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <TouchableOpacity
        onPress={() => setConsent((value) => !value)}
        style={styles.consentRow}
        activeOpacity={0.8}
      >
        <View style={[styles.checkbox, consent && styles.checkboxChecked]}>
          {consent && <Text style={styles.checkmark}>✓</Text>}
        </View>

        <Text style={styles.consentText}>
          I understand that my content will be processed for review,
          authorized moderators may access relevant evidence, private
          evidence will not automatically appear publicly, and submission
          does not guarantee validation.
        </Text>
      </TouchableOpacity>

      <AppButton
        title="Submit incident"
        onPress={submitIncident}
        style={{ marginTop: 12 }}
      />
    </>
  );

  const renderIncidents = () => (
    <>
      <SectionTitle
        title="My Incident Cards"
        subtitle="Track the reports you have submitted and their review status."
      />

      {myIncidents.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>▤</Text>
          <Text style={styles.emptyTitle}>No incidents yet</Text>
          <Text style={styles.emptyBody}>
            When you submit a report, its private Incident Card and current
            status will appear here.
          </Text>

          <AppButton
            title="Submit an incident"
            onPress={() => setActiveTab('report')}
            style={{ marginTop: 14 }}
          />
        </View>
      ) : (
        myIncidents.map((incident) => (
          <IncidentCard
            key={incident.id}
            incident={incident}
            onPress={() => openIncident(incident)}
          />
        ))
      )}
    </>
  );

  const renderIncidentDetail = () => {
    if (!selectedIncident) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Incident not found</Text>
          <AppButton
            title="Back to incidents"
            onPress={() => setActiveTab('incidents')}
          />
        </View>
      );
    }

    const canAppeal =
      selectedIncident.reporterId === user?.id &&
      ['Validated', 'Rejected'].includes(selectedIncident.status);

    const canWithdraw =
      selectedIncident.reporterId === user?.id &&
      ['Pending Review', 'Needs Context'].includes(selectedIncident.status);

    return (
      <>
        <AppButton
          title="← Back to my incidents"
          onPress={() => setActiveTab('incidents')}
          secondary
          small
          style={{ alignSelf: 'flex-start', marginBottom: 14 }}
        />

        <View style={styles.rowBetween}>
          <Text style={styles.cardEyebrow}>{selectedIncident.id}</Text>
          <StatusPill status={selectedIncident.status} />
        </View>

        <Text style={styles.detailTitle}>
          {selectedIncident.category} · {selectedIncident.submissionType}
        </Text>

        <Text style={styles.detailMeta}>
          Submitted {selectedIncident.submittedAt}
        </Text>

        <View style={styles.detailPanel}>
          <Text style={styles.fieldLabel}>Submitted content or reference</Text>
          <Text style={styles.detailText}>{selectedIncident.content}</Text>

          <Text style={styles.fieldLabel}>Platform</Text>
          <Text style={styles.detailText}>{selectedIncident.platform}</Text>

          <Text style={styles.fieldLabel}>Reported account username / handle</Text>
          <Text style={styles.detailText}>{selectedIncident.username}</Text>

          <Text style={styles.fieldLabel}>Reason for reporting</Text>
          <Text style={styles.detailText}>{selectedIncident.explanation}</Text>

          <Text style={styles.fieldLabel}>Language</Text>
          <Text style={styles.detailText}>{selectedIncident.language}</Text>

          {!!selectedIncident.originalUrl && (
            <>
              <Text style={styles.fieldLabel}>Original URL</Text>
              <Text style={styles.detailText}>
                {selectedIncident.originalUrl}
              </Text>
            </>
          )}

          {!!selectedIncident.relevantDate && (
            <>
              <Text style={styles.fieldLabel}>Relevant date or time</Text>
              <Text style={styles.detailText}>
                {selectedIncident.relevantDate}
              </Text>
            </>
          )}

          {!!selectedIncident.context && (
            <>
              <Text style={styles.fieldLabel}>Additional context</Text>
              <Text style={styles.detailText}>{selectedIncident.context}</Text>
            </>
          )}

          <Text style={styles.fieldLabel}>AI assessment</Text>
          <Text style={styles.detailText}>
            {selectedIncident.aiAssessment}
          </Text>

          {selectedIncident.evidence?.length > 0 && (
            <>
              <Text style={styles.fieldLabel}>Selected evidence</Text>
              {selectedIncident.evidence.map((file, i) => (
                <Text key={`${file.name}-${i}`} style={styles.detailText}>
                  • {file.name}
                </Text>
              ))}
            </>
          )}

          {!!selectedIncident.decisionReason && (
            <>
              <Text style={styles.fieldLabel}>
                Moderator decision reason
              </Text>
              <Text style={styles.detailText}>
                {selectedIncident.decisionReason}
              </Text>
            </>
          )}
        </View>

        <SectionTitle
          title="Status history"
          subtitle="Every status change is recorded in this audit history."
        />

        {(selectedIncident.audit || []).map((item, index) => (
          <View key={`${item.status}-${index}`} style={styles.auditRow}>
            <View style={styles.auditDot} />
            <View style={{ flex: 1 }}>
              <Text style={styles.auditTitle}>{item.status}</Text>
              <Text style={styles.auditMeta}>
                {item.at} · {item.by}
              </Text>
              <Text style={styles.auditNote}>{item.note}</Text>
            </View>
          </View>
        ))}

        {canAppeal && (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Appeal this decision</Text>

            <Text style={styles.helperText}>
              Explain what context was overlooked, what evidence was
              misunderstood, or what should be reconsidered.
            </Text>

            <Field
              label="Appeal reason"
              value={appealReason}
              onChangeText={setAppealReason}
              multiline
              placeholder="Explain why this decision should be reviewed again..."
            />

            <AppButton
              title="Submit appeal"
              onPress={() => submitAppeal(selectedIncident)}
            />
          </View>
        )}

        {canWithdraw && (
          <AppButton
            title="Withdraw this report"
            onPress={() => withdrawIncident(selectedIncident)}
            secondary
            style={{ marginTop: 12 }}
          />
        )}
      </>
    );
  };

  const renderShield = () => {
    const validated = incidents.filter(
      (item) => item.status === 'Validated'
    );

    const categoryCounts = validated.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {});

    return (
      <>
        <SectionTitle
          title="Community Shield"
          subtitle="A privacy-first approach to collective online safety."
        />

        <View style={styles.heroSmall}>
          <Text style={styles.heroSmallTitle}>Collective Threat Memory</Text>
          <Text style={styles.heroSmallBody}>
            A future shared safety layer can use limited content-level
            matching references to help participating members recognize
            harmful content without publishing private evidence or personal
            identities.
          </Text>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>No public offender list</Text>
          <Text style={styles.infoBody}>
            Kaleziah does not publicly list accused people, display their
            photos, or expose private messages. Protection signals are about
            harmful content patterns, not public accusations.
          </Text>
        </View>

        <SectionTitle title="Signal eligibility" />

        {[
          'Incident has been validated by an authorized moderator',
          'Enough information exists to identify the relevant content',
          'A minimal content-level matching reference can be created',
          'There is a legitimate protection purpose',
          'No private or identifying information is shared',
          'The signal remains relevant and within its retention period',
        ].map((item, i) => (
          <View key={item} style={styles.checkRow}>
            <Text style={styles.checkNumber}>{i + 1}</Text>
            <Text style={styles.checkRowText}>{item}</Text>
          </View>
        ))}

        <SectionTitle
          title="Prototype status"
          subtitle="This screen explains the intended workflow; it is not a live social-platform integration."
        />

        <View style={styles.statGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{validated.length}</Text>
            <Text style={styles.statLabel}>
              Locally validated incidents
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>
              Live synchronized signals
            </Text>
          </View>
        </View>

        {Object.entries(categoryCounts).length > 0 && (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>
              Validated categories (local demo data)
            </Text>

            {Object.entries(categoryCounts).map(([category, count]) => (
              <View key={category} style={styles.rowBetween}>
                <Text style={styles.detailText}>{category}</Text>
                <Text style={styles.statLabel}>{count}</Text>
              </View>
            ))}
          </View>
        )}
      </>
    );
  };

  const renderWall = () => {
    const reviewed = incidents.filter(
      (item) =>
        !['Pending Review', 'Submitted', 'Under Review'].includes(
          item.status
        )
    );

    const validated = incidents.filter(
      (item) => item.status === 'Validated'
    );

    const categories = incidents.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {});

    return (
      <>
        <SectionTitle
          title="Community Accountability Wall"
          subtitle="Transparency through aggregate safety information, not public accusations."
        />

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>
            Protect privacy. Share awareness.
          </Text>
          <Text style={styles.infoBody}>
            This wall is designed for carefully reviewed community statistics,
            safety education, and moderation updates. It never displays
            alleged offenders, reporter identities, private messages, or raw
            evidence.
          </Text>
        </View>

        <View style={styles.statGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{incidents.length}</Text>
            <Text style={styles.statLabel}>
              Reports submitted (this device)
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{reviewed.length}</Text>
            <Text style={styles.statLabel}>
              Reports with a review outcome
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{validated.length}</Text>
            <Text style={styles.statLabel}>Validated incidents</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{appeals.length}</Text>
            <Text style={styles.statLabel}>Appeals created</Text>
          </View>
        </View>

        <SectionTitle
          title="Reported harm categories"
          subtitle="Aggregated local prototype counts; not population-level statistics."
        />

        {Object.keys(categories).length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>
              No community statistics yet
            </Text>
            <Text style={styles.emptyBody}>
              As reports are added in this prototype, category totals will
              appear here without naming people.
            </Text>
          </View>
        ) : (
          Object.entries(categories).map(([category, count]) => (
            <View key={category} style={styles.categoryBar}>
              <Text style={styles.detailText}>{category}</Text>
              <Text style={styles.categoryCount}>{count}</Text>
            </View>
          ))
        )}

        <SectionTitle title="Community safety principles" />

        <View style={styles.bulletList}>
          <Text style={styles.bullet}>
            • No public lists of alleged offenders or accused individuals.
          </Text>
          <Text style={styles.bullet}>
            • No names, photos, addresses, phone numbers, or private account details.
          </Text>
          <Text style={styles.bullet}>
            • No private messages or unredacted evidence screenshots.
          </Text>
          <Text style={styles.bullet}>
            • Small-group statistics must be checked for re-identification risk before publication.
          </Text>
        </View>

        <Text style={styles.disclaimer}>
          Prototype notice: all figures shown here are generated from local app
          state on this device and are not published or shared with other users.
        </Text>
      </>
    );
  };

  const renderAccount = () => (
    <>
      <SectionTitle
        title="Account"
        subtitle="Manage your prototype session and access."
      />

      <View style={styles.profilePanel}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarLargeText}>
            {user ? user.name.slice(0, 1).toUpperCase() : 'G'}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>
            {user?.name || 'Guest visitor'}
          </Text>
          <Text style={styles.profileEmail}>
            {user?.email || 'Browsing without an account'}
          </Text>
          <StatusPill status={user ? 'Signed in' : 'Guest'} />
        </View>
      </View>

      {!user ? (
        <>
          <Text style={styles.helperText}>
            Sign in to submit incidents, view your Incident Cards, and use
            member-only features.
          </Text>

          <AppButton title="Log in" onPress={openLogin} />

          <AppButton
            title="Create an account"
            onPress={openRegister}
            secondary
            style={{ marginTop: 10 }}
          />
        </>
      ) : (
        <AppButton title="Sign out" onPress={signOut} secondary />
      )}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>Moderator demo access</Text>

        <Text style={styles.helperText}>
          This switch is only for demonstrating the frontend review dashboard.
          It is not real role-based security and must be replaced by backend permissions.
        </Text>

        <TouchableOpacity
          onPress={() => {
            if (!user) {
              setPendingTab('account');
              setLoginPrompt(true);
              return;
            }

            setIsDemoModerator((value) => !value);
          }}
          style={styles.toggleRow}
        >
          <Text style={styles.detailText}>
            Enable demo moderator mode
          </Text>

          <View
            style={[
              styles.toggle,
              isDemoModerator && styles.toggleOn,
            ]}
          >
            <View
              style={[
                styles.toggleKnob,
                isDemoModerator && styles.toggleKnobOn,
              ]}
            />
          </View>
        </TouchableOpacity>

        {isDemoModerator && (
          <AppButton
            title="Open moderator review dashboard"
            onPress={() => setActiveTab('moderator')}
            style={{ marginTop: 12 }}
          />
        )}
      </View>

      <View style={styles.noteBox}>
        <Text style={styles.noteTitle}>Prototype limitations</Text>
        <Text style={styles.noteText}>
          Accounts, reports, appeals, and evidence selections are stored only
          in temporary app state. Refreshing or restarting may erase them.
          No real backend, file upload, AI assessment, Fayda verification,
          or social-media blocking is connected.
        </Text>
      </View>
    </>
  );

  const renderModerator = () => {
    if (!isDemoModerator || !user) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Moderator access is off</Text>
          <AppButton
            title="Back to account"
            onPress={() => setActiveTab('account')}
          />
        </View>
      );
    }

    const queue = incidents.filter((item) =>
      [
        'Pending Review',
        'Under Review',
        'Needs Context',
        'Escalated',
      ].includes(item.status)
    );

    const pendingAppeals = appeals.filter(
      (item) => item.status === 'Pending Review'
    );

    return (
      <>
        <SectionTitle
          title="Moderator review dashboard"
          subtitle="Demo-only review queue. Reviewers must not handle their own reports."
        />

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>Review responsibly</Text>
          <Text style={styles.infoBody}>
            Examine evidence and context, record a clear reason, and escalate
            when senior review is needed. AI assessment is not connected in
            this prototype.
          </Text>
        </View>

        <Text style={styles.fieldLabel}>
          Incident queue · {queue.length}
        </Text>

        {queue.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>
              The review queue is empty
            </Text>
            <Text style={styles.emptyBody}>
              Submitted incidents will appear here.
            </Text>
          </View>
        ) : (
          queue.map((incident) => (
            <View key={incident.id} style={styles.moderatorCard}>
              <IncidentCard
                incident={incident}
                compact
                onPress={() => openIncident(incident)}
              />

              {incident.reporterId === user.id ? (
                <Text style={styles.warningText}>
                  Conflict of interest: you submitted this report and cannot review it.
                </Text>
              ) : (
                <>
                  {['Pending Review', 'Needs Context', 'Appealed'].includes(
                    incident.status
                  ) && (
                    <AppButton
                      title={
                        incident.status === 'Appealed'
                          ? 'Start reconsideration'
                          : 'Assign to me'
                      }
                      onPress={() => assignForReview(incident)}
                      small
                    />
                  )}

                  {[
                    'Under Review',
                    'Escalated',
                    'Reconsideration',
                  ].includes(incident.status) && (
                    <>
                      <Field
                        label="Decision reason"
                        value={decisionReason}
                        onChangeText={setDecisionReason}
                        multiline
                        placeholder="Explain the evidence and policy basis..."
                      />

                      <View style={styles.chipRow}>
                        {(
                          incident.status === 'Under Review'
                            ? [
                                'Validated',
                                'Rejected',
                                'Needs Context',
                                'Escalated',
                              ]
                            : [
                                'Validated',
                                'Rejected',
                                'Needs Context',
                              ]
                        ).map((status) => (
                          <Chip
                            key={status}
                            label={status}
                            selected={decisionTarget === status}
                            onPress={() => setDecisionTarget(status)}
                            compact
                          />
                        ))}
                      </View>

                      <AppButton
                        title={`Record decision: ${decisionTarget}`}
                        onPress={() =>
                          makeModerationDecision(incident, decisionTarget)
                        }
                        small
                      />
                    </>
                  )}
                </>
              )}
            </View>
          ))
        )}

        <SectionTitle
          title="Appeals queue"
          subtitle={`${pendingAppeals.length} appeal(s) awaiting review`}
        />

        {pendingAppeals.length === 0 ? (
          <Text style={styles.helperText}>No pending appeals.</Text>
        ) : (
          pendingAppeals.map((appeal) => {
            const incident = incidents.find(
              (item) => item.id === appeal.incidentId
            );

            return (
              <View key={appeal.id} style={styles.panel}>
                <Text style={styles.cardEyebrow}>
                  {appeal.id} · {appeal.incidentId}
                </Text>

                <Text style={styles.detailText}>{appeal.reason}</Text>

                {incident?.reporterId === user.id ? (
                  <Text style={styles.warningText}>
                    You cannot review your own report's appeal.
                  </Text>
                ) : (
                  <>
                    <Text style={styles.fieldLabel}>Appeal outcome</Text>

                    <View style={styles.chipRow}>
                      {[
                        { key: 'upheld', label: 'Uphold original' },
                        { key: 'modified', label: 'Modify decision' },
                        { key: 'withdraw', label: 'Withdraw validation' },
                        { key: 'context', label: 'Request context' },
                        { key: 'expired', label: 'Expire signal' },
                      ].map((item) => (
                        <Chip
                          key={item.key}
                          label={item.label}
                          selected={appealOutcome === item.key}
                          onPress={() => setAppealOutcome(item.key)}
                          compact
                        />
                      ))}
                    </View>

                    {appealOutcome === 'modified' && (
                      <View style={styles.chipRow}>
                        {[
                          'Validated',
                          'Rejected',
                          'Needs Context',
                        ].map((status) => (
                          <Chip
                            key={status}
                            label={status}
                            selected={modifiedAppealStatus === status}
                            onPress={() =>
                              setModifiedAppealStatus(status)
                            }
                            compact
                          />
                        ))}
                      </View>
                    )}

                    <Field
                      label="Review reason"
                      value={decisionReason}
                      onChangeText={setDecisionReason}
                      multiline
                      placeholder="Explain the appeal outcome..."
                    />

                    <AppButton
                      title="Resolve appeal"
                      onPress={() => decideAppeal(appeal)}
                      small
                    />
                  </>
                )}
              </View>
            );
          })
        )}
      </>
    );
  };

  const renderCurrentScreen = () => {
    switch (activeTab) {
      case 'home':
        return renderHome();
      case 'report':
        return renderReport();
      case 'incidents':
        return renderIncidents();
      case 'incidentDetail':
        return renderIncidentDetail();
      case 'shield':
        return renderShield();
      case 'wall':
        return renderWall();
      case 'account':
        return renderAccount();
      case 'moderator':
        return renderModerator();
      default:
        return renderHome();
    }
  };

  if (authScreen) {
    const emailIsValid = isValidGmail(authEmail);
    const gmailHelper =
      authEmail.trim().length === 0
        ? 'Use a Gmail address in this format: name@gmail.com.'
        : emailIsValid
          ? '✓ Your Gmail address format looks correct.'
          : 'Enter a valid Gmail address ending in @gmail.com. Example: name@gmail.com.';

    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />

        <ScrollView
          contentContainerStyle={styles.authContainer}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity onPress={() => setAuthScreen(null)}>
            <Text style={styles.backLink}>← Back to app</Text>
          </TouchableOpacity>

          <Text style={styles.authBrand}>
            Kaleziah <Text style={styles.brandAccent}>— Her Voice</Text>
          </Text>

          <Text style={styles.authTitle}>
            {authScreen === 'register'
              ? 'Create your account'
              : 'Welcome back'}
          </Text>

          <Text style={styles.authSubtitle}>
            {authScreen === 'register'
              ? 'Join a community working toward safer online spaces.'
              : 'Log in to continue to your member features.'}
          </Text>

          {authScreen === 'register' && (
            <Field
              label="Your name *"
              value={authName}
              onChangeText={setAuthName}
              placeholder="Enter your name"
            />
          )}

          <Field
            label="Gmail address *"
            value={authEmail}
            onChangeText={setAuthEmail}
            placeholder="yourname@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            helperText={gmailHelper}
            helperTone={
              authEmail.trim().length === 0
                ? 'default'
                : emailIsValid
                  ? 'success'
                  : 'error'
            }
          />

          <Field
            label="Password *"
            value={authPassword}
            onChangeText={setAuthPassword}
            placeholder="Create a strong password"
            autoCapitalize="none"
            secureTextEntry={!showPassword}
            rightAccessory={
              <TouchableOpacity
                onPress={() => setShowPassword((current) => !current)}
                style={styles.passwordToggle}
              >
                <Text style={styles.passwordToggleText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            }
          />

          <View style={styles.passwordRulesBox}>
            <Text style={styles.passwordRulesTitle}>
              Password requirements
            </Text>

            {PASSWORD_RULES.map((rule) => {
              const passed = rule.test(authPassword);

              return (
                <View key={rule.label} style={styles.passwordRuleRow}>
                  <Text
                    style={[
                      styles.passwordRuleIcon,
                      passed && styles.passwordRuleIconPassed,
                    ]}
                  >
                    {passed ? '✓' : '○'}
                  </Text>

                  <Text
                    style={[
                      styles.passwordRuleText,
                      passed && styles.passwordRuleTextPassed,
                    ]}
                  >
                    {rule.label}
                  </Text>
                </View>
              );
            })}
          </View>

          <AppButton
            title={authScreen === 'register' ? 'Create account' : 'Log in'}
            onPress={completeAuth}
            style={{ marginTop: 14 }}
          />

          <TouchableOpacity
            onPress={() => {
              setAuthScreen(
                authScreen === 'register' ? 'login' : 'register'
              );
              setShowPassword(false);
            }}
            style={{ marginTop: 18 }}
          >
            <Text style={styles.authSwitch}>
              {authScreen === 'register'
                ? 'Already have an account? Log in'
                : "Don't have an account? Create one"}
            </Text>
          </TouchableOpacity>

          <Text style={styles.disclaimer}>
            Demo authentication only. No real account is created and no
            credentials are sent to a server.
          </Text>
        </ScrollView>

        <Modal
          visible={!!notice}
          transparent
          animationType="fade"
          onRequestClose={() => setNotice(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>{notice?.title}</Text>
              <Text style={styles.modalBody}>{notice?.message}</Text>

              <AppButton
                title="OK"
                onPress={() => {
                  const action = notice?.action;
                  setNotice(null);
                  if (action) action();
                }}
              />
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {renderHeader()}

      <ScrollView
        contentContainerStyle={styles.pageContent}
        keyboardShouldPersistTaps="handled"
      >
        {renderCurrentScreen()}
      </ScrollView>

      {renderBottomNav()}

      {/* Social media platform dropdown */}
      <Modal
        visible={platformPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPlatformPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.platformModalCard}>
            <Text style={styles.modalTitle}>Choose a platform</Text>
            <Text style={styles.modalBody}>
              Select where the reported content appeared.
            </Text>

            <ScrollView
              style={styles.platformOptions}
              keyboardShouldPersistTaps="handled"
            >
              {PLATFORMS.map((platform) => (
                <TouchableOpacity
                  key={platform}
                  activeOpacity={0.8}
                  style={[
                    styles.platformOption,
                    report.platform === platform &&
                      styles.platformOptionSelected,
                  ]}
                  onPress={() => {
                    updateReport('platform', platform);

                    if (platform !== 'Other') {
                      updateReport('otherPlatform', '');
                    }

                    setPlatformPickerVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.platformOptionText,
                      report.platform === platform &&
                        styles.platformOptionTextSelected,
                    ]}
                  >
                    {platform}
                  </Text>

                  {report.platform === platform && (
                    <Text style={styles.platformOptionCheck}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <AppButton
              title="Cancel"
              secondary
              onPress={() => setPlatformPickerVisible(false)}
              style={{ marginTop: 12 }}
            />
          </View>
        </View>
      </Modal>

      {/* Guest access prompt */}
      <Modal
        visible={loginPrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setLoginPrompt(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Text style={styles.modalIconText}>🔒</Text>
            </View>

            <Text style={styles.modalTitle}>
              {pendingTab === 'report'
                ? 'Log in to submit an incident'
                : 'Log in to view your incidents'}
            </Text>

            <Text style={styles.modalBody}>
              {pendingTab === 'report'
                ? 'Incident submissions are linked to a member account so you can follow review updates and appeals.'
                : 'Your Incident Cards are private and only available after you sign in.'}
            </Text>

            <AppButton title="Log in" onPress={openLogin} />

            <AppButton
              title="Create an account"
              onPress={openRegister}
              secondary
              style={{ marginTop: 9 }}
            />

            <TouchableOpacity
              onPress={() => {
                setLoginPrompt(false);
                setPendingTab(null);
              }}
              style={styles.modalCancel}
            >
              <Text style={styles.modalCancelText}>
                Continue as guest
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!notice}
        transparent
        animationType="fade"
        onRequestClose={() => setNotice(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{notice?.title}</Text>
            <Text style={styles.modalBody}>{notice?.message}</Text>

            <AppButton
              title="OK"
              onPress={() => {
                const action = notice?.action;
                setNotice(null);
                if (action) action();
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BG,
  },
  header: {
    minHeight: 68,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: WHITE,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    color: DARK,
    fontSize: 19,
    fontWeight: '800',
  },
  brandAccent: {
    color: PURPLE,
  },
  tagline: {
    color: MUTED,
    fontSize: 10,
    marginTop: 2,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFE7F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButtonText: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 16,
  },
  pageContent: {
    padding: 18,
    paddingBottom: 32,
    maxWidth: 820,
    width: '100%',
    alignSelf: 'center',
  },
  hero: {
    backgroundColor: '#2D1D3E',
    borderRadius: 22,
    padding: 22,
    marginBottom: 20,
  },
  heroEyebrow: {
    color: '#D9C8EA',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: WHITE,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    marginTop: 12,
  },
  heroBody: {
    color: '#E5DDED',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },
  heroSmall: {
    padding: 18,
    backgroundColor: '#2D1D3E',
    borderRadius: 18,
    marginBottom: 16,
  },
  heroSmallTitle: {
    color: WHITE,
    fontSize: 19,
    fontWeight: '800',
  },
  heroSmallBody: {
    color: '#E5DDED',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  guestNotice: {
    padding: 16,
    backgroundColor: '#F0EAF6',
    borderRadius: 16,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E2D4EF',
  },
  guestNoticeTitle: {
    color: DARK,
    fontSize: 15,
    fontWeight: '800',
  },
  guestNoticeBody: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  sectionTitleWrap: {
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    color: DARK,
    fontSize: 20,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  featureGrid: {
    gap: 10,
    marginBottom: 20,
  },
  featureCard: {
    backgroundColor: WHITE,
    borderRadius: 15,
    padding: 16,
    borderWidth: 1,
    borderColor: BORDER,
  },
  featureNumber: {
    color: PURPLE,
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 1,
  },
  featureTitle: {
    color: DARK,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  featureBody: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  quickActions: {
    gap: 9,
    marginBottom: 18,
  },
  button: {
    backgroundColor: PURPLE,
    paddingVertical: 13,
    paddingHorizontal: 17,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSecondary: {
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: PURPLE,
  },
  buttonDisabled: {
    backgroundColor: '#D8D0DF',
    borderColor: '#D8D0DF',
  },
  buttonSmall: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 10,
  },
  buttonText: {
    color: WHITE,
    fontWeight: '800',
    fontSize: 14,
  },
  buttonTextSecondary: {
    color: PURPLE,
  },
  buttonTextDisabled: {
    color: '#81788A',
  },
  buttonTextSmall: {
    fontSize: 12,
  },
  demoBanner: {
    backgroundColor: '#FFF5E8',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  demoBannerText: {
    color: '#85521F',
    fontSize: 13,
    fontWeight: '700',
  },
  infoBox: {
    backgroundColor: '#F0EAF6',
    borderRadius: 14,
    padding: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E4D9EF',
  },
  infoTitle: {
    color: DARK,
    fontSize: 14,
    fontWeight: '800',
  },
  infoBody: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  fieldWrap: {
    marginTop: 13,
    marginBottom: 3,
  },
  fieldLabel: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 13,
    marginBottom: 7,
  },
  inputShell: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: DARK,
    fontSize: 14,
    minHeight: 45,
  },
  inputWithAccessory: {
    paddingRight: 76,
  },
  inputMultiline: {
    minHeight: 94,
    textAlignVertical: 'top',
  },
  inputAccessory: {
    position: 'absolute',
    right: 10,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  passwordToggle: {
    paddingHorizontal: 7,
    paddingVertical: 8,
  },
  passwordToggleText: {
    color: PURPLE,
    fontSize: 12,
    fontWeight: '800',
  },
  fieldHelper: {
    color: MUTED,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  fieldHelperSuccess: {
    color: '#267447',
  },
  fieldHelperError: {
    color: '#B13C58',
  },
  passwordRulesBox: {
    backgroundColor: '#F0EAF6',
    borderWidth: 1,
    borderColor: '#E4D9EF',
    borderRadius: 12,
    padding: 13,
    marginTop: 13,
  },
  passwordRulesTitle: {
    color: DARK,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
  },
  passwordRuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  passwordRuleIcon: {
    color: '#A49AAA',
    fontSize: 13,
    fontWeight: '900',
    width: 22,
  },
  passwordRuleIconPassed: {
    color: '#267447',
  },
  passwordRuleText: {
    color: MUTED,
    fontSize: 11,
  },
  passwordRuleTextPassed: {
    color: '#267447',
    fontWeight: '700',
  },
  dropdownButton: {
    minHeight: 47,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: WHITE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownValue: {
    color: DARK,
    fontSize: 14,
  },
  dropdownPlaceholder: {
    color: '#A49AAA',
  },
  dropdownChevron: {
    color: PURPLE,
    fontSize: 20,
    fontWeight: '800',
  },
  platformModalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    backgroundColor: WHITE,
    borderRadius: 20,
    padding: 20,
  },
  platformOptions: {
    maxHeight: 380,
  },
  platformOption: {
    minHeight: 46,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 10,
    marginBottom: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  platformOptionSelected: {
    backgroundColor: '#F0EAF6',
    borderColor: PURPLE,
  },
  platformOptionText: {
    color: DARK,
    fontSize: 13,
    fontWeight: '600',
  },
  platformOptionTextSelected: {
    color: PURPLE,
    fontWeight: '800',
  },
  platformOptionCheck: {
    color: PURPLE,
    fontWeight: '900',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 3,
    marginBottom: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
  },
  chipSelected: {
    backgroundColor: '#EFE7F7',
    borderColor: PURPLE,
  },
  chipCompact: {
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipText: {
    color: MUTED,
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextSelected: {
    color: PURPLE,
  },
  evidenceBox: {
    padding: 14,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    backgroundColor: WHITE,
    marginTop: 16,
  },
  helperText: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
    marginBottom: 4,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    marginTop: 8,
  },
  fileName: {
    color: DARK,
    fontSize: 12,
    flex: 1,
    marginRight: 10,
  },
  removeText: {
    color: '#B13C58',
    fontSize: 11,
    fontWeight: '800',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 16,
    gap: 10,
  },
  checkbox: {
    width: 21,
    height: 21,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#B8A9C5',
    backgroundColor: WHITE,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: PURPLE,
    borderColor: PURPLE,
  },
  checkmark: {
    color: WHITE,
    fontWeight: '900',
    fontSize: 13,
  },
  consentText: {
    color: MUTED,
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
  },
  incidentCard: {
    backgroundColor: WHITE,
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 11,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  cardEyebrow: {
    color: PURPLE,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
    flexShrink: 1,
  },
  incidentHeading: {
    color: DARK,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 11,
  },
  incidentExcerpt: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 12,
  },
  cardMeta: {
    color: '#958B9C',
    fontSize: 10,
    flexShrink: 1,
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
  },
  status_green: {
    backgroundColor: '#E6F5EC',
  },
  status_grey: {
    backgroundColor: '#EEEAF0',
  },
  status_orange: {
    backgroundColor: '#FFF0DC',
  },
  status_purple: {
    backgroundColor: '#F0EAF6',
  },
  statusText: {
    fontSize: 9,
    fontWeight: '900',
  },
  statusText_green: {
    color: '#267447',
  },
  statusText_grey: {
    color: '#766D80',
  },
  statusText_orange: {
    color: '#9A5D14',
  },
  statusText_purple: {
    color: PURPLE,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: WHITE,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 24,
    marginTop: 8,
  },
  emptyIcon: {
    color: PURPLE,
    fontSize: 30,
    marginBottom: 8,
  },
  emptyTitle: {
    color: DARK,
    fontWeight: '800',
    fontSize: 16,
    textAlign: 'center',
  },
  emptyBody: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 7,
  },
  detailTitle: {
    color: DARK,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 12,
  },
  detailMeta: {
    color: MUTED,
    fontSize: 11,
    marginTop: 5,
    marginBottom: 14,
  },
  detailPanel: {
    backgroundColor: WHITE,
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 18,
  },
  detailText: {
    color: DARK,
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 8,
  },
  auditRow: {
    flexDirection: 'row',
    gap: 11,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  auditDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: PURPLE,
    marginTop: 4,
  },
  auditTitle: {
    color: DARK,
    fontWeight: '800',
    fontSize: 13,
  },
  auditMeta: {
    color: MUTED,
    fontSize: 10,
    marginTop: 2,
  },
  auditNote: {
    color: MUTED,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
  },
  panel: {
    backgroundColor: WHITE,
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: BORDER,
    marginTop: 15,
    marginBottom: 10,
  },
  panelTitle: {
    color: DARK,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 5,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 16,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: WHITE,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 14,
  },
  statNumber: {
    color: PURPLE,
    fontSize: 25,
    fontWeight: '900',
  },
  statLabel: {
    color: MUTED,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  checkNumber: {
    color: PURPLE,
    fontWeight: '900',
    fontSize: 12,
    width: 22,
  },
  checkRowText: {
    color: DARK,
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  categoryBar: {
    backgroundColor: WHITE,
    padding: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  categoryCount: {
    color: PURPLE,
    fontWeight: '900',
  },
  bulletList: {
    backgroundColor: WHITE,
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: BORDER,
    gap: 9,
  },
  bullet: {
    color: MUTED,
    fontSize: 12,
    lineHeight: 18,
  },
  disclaimer: {
    color: '#9A91A0',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
    marginBottom: 8,
  },
  profilePanel: {
    backgroundColor: WHITE,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 17,
  },
  avatarLarge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EFE7F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLargeText: {
    color: PURPLE,
    fontWeight: '900',
    fontSize: 22,
  },
  profileName: {
    color: DARK,
    fontSize: 16,
    fontWeight: '800',
  },
  profileEmail: {
    color: MUTED,
    fontSize: 11,
    marginTop: 3,
    marginBottom: 7,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  toggle: {
    width: 43,
    height: 25,
    borderRadius: 13,
    backgroundColor: '#D8D1DE',
    padding: 3,
    justifyContent: 'center',
  },
  toggleOn: {
    backgroundColor: PURPLE,
  },
  toggleKnob: {
    width: 19,
    height: 19,
    borderRadius: 10,
    backgroundColor: WHITE,
  },
  toggleKnobOn: {
    alignSelf: 'flex-end',
  },
  noteBox: {
    backgroundColor: '#FFF5E8',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
  },
  noteTitle: {
    color: '#85521F',
    fontSize: 13,
    fontWeight: '900',
  },
  noteText: {
    color: '#876C4B',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  moderatorCard: {
    backgroundColor: '#F1ECF5',
    borderRadius: 15,
    padding: 9,
    marginTop: 10,
    marginBottom: 7,
  },
  warningText: {
    color: '#A14A27',
    fontSize: 11,
    lineHeight: 16,
    marginHorizontal: 6,
    marginVertical: 8,
  },
  bottomNav: {
    minHeight: 65,
    backgroundColor: WHITE,
    borderTopWidth: 1,
    borderTopColor: BORDER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 4,
    paddingTop: 5,
    paddingBottom: 4,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 51,
  },
  navIcon: {
    fontSize: 19,
    color: '#9A91A0',
    fontWeight: '700',
  },
  navIconActive: {
    color: PURPLE,
  },
  navLabel: {
    color: '#9A91A0',
    fontSize: 9,
    marginTop: 2,
    fontWeight: '700',
  },
  navLabelActive: {
    color: PURPLE,
  },
  navIndicator: {
    width: 15,
    height: 3,
    backgroundColor: PURPLE,
    borderRadius: 3,
    marginTop: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(24, 15, 33, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: WHITE,
    borderRadius: 20,
    padding: 22,
  },
  modalIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F0EAF6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  modalIconText: {
    fontSize: 18,
  },
  modalTitle: {
    color: DARK,
    fontSize: 18,
    fontWeight: '900',
  },
  modalBody: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
    marginBottom: 17,
  },
  modalCancel: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  modalCancelText: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '700',
  },
  authContainer: {
    padding: 22,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
    justifyContent: 'center',
  },
  backLink: {
    color: PURPLE,
    fontWeight: '800',
    marginBottom: 28,
  },
  authBrand: {
    color: DARK,
    fontSize: 23,
    fontWeight: '900',
  },
  authTitle: {
    color: DARK,
    fontSize: 26,
    fontWeight: '900',
    marginTop: 28,
  },
  authSubtitle: {
    color: MUTED,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 16,
  },
  authSwitch: {
    color: PURPLE,
    fontWeight: '800',
    fontSize: 12,
    textAlign: 'center',
  },
});
