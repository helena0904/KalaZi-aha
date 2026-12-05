
import React, { useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Linking,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

// ======================================================
// KALEZIAH — HER VOICE
// Her Voice. Her Safety. Our Protection.
// Frontend demonstration
// ======================================================

const PURPLE = '#7041A6';
const LIGHT = '#F2EBFA';
const DARK = '#241B2F';
const GREY = '#77717E';
const GREEN = '#21865B';
const RED = '#C34444';
const ORANGE = '#C17A22';

const TYPES = ['Comment', 'DM', 'Profile', 'Other'];

const PLATFORMS = [
  'Instagram', 'TikTok', 'Facebook', 'X',
  'YouTube', 'Telegram', 'Other',
];

const CATEGORIES = [
  'Harassment',
  'Misogyny',
  'Threats',
  'Hate speech',
  'Impersonation',
  'Sexual harassment',
  'Victim-blaming',
  'Other',
];

const LANGUAGES = [
  'English', 'Amharic', 'Oromo',
  'Tigrinya', 'Other', 'Unknown',
];

const TRANSITIONS = {
  Submitted: ['Pending Review', 'Withdrawn'],
  'Pending Review': ['Under Review', 'Withdrawn'],
  'Under Review': [
    'Validated', 'Rejected', 'Needs Context',
    'Escalated', 'Withdrawn',
  ],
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
  `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

const timestamp = () => new Date().toISOString();

const demoIncident = () => ({
  id: 'DEMO-INC-001',
  type: 'Comment',
  platform: 'Instagram',
  username: 'demo_account_private',
  profileUrl: '',
  content: 'Fictional harmful comment used for demonstration.',
  category: 'Harassment',
  language: 'English',
  submittedAt: timestamp(),
  reporterId: 'DEMO-MEMBER',
  evidence: [],
  originalUrl: '',
  context: 'Fictional demonstration record.',
  relevantDate: '',
  explanation: 'Demo record only.',
  aiAssessment: {
    label: 'Not connected',
    category: 'Not assessed',
    severity: 'Not assessed',
  },
  status: 'Pending Review',
  assignedModerator: null,
  decision: null,
  audit: [
    {
      status: 'Submitted',
      at: timestamp(),
      actor: 'Demo system',
      reason: 'Fictional demonstration record created.',
    },
    {
      status: 'Pending Review',
      at: timestamp(),
      actor: 'Demo system',
      reason: 'Awaiting review.',
    },
  ],
  demo: true,
});

export default function App() {
  // ----------------------------------------------------
  // APP AND ACCOUNT STATE
  // ----------------------------------------------------

  const [screen, setScreen] = useState('welcome');
  const [activeTab, setActiveTab] = useState('Home');

  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [demoModerator, setDemoModerator] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // ----------------------------------------------------
  // INCIDENT STATE
  // ----------------------------------------------------

  const [incidents, setIncidents] = useState([demoIncident()]);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const [submissionType, setSubmissionType] = useState('Comment');
  const [platform, setPlatform] = useState('Instagram');
  const [username, setUsername] = useState('');
  const [profileUrl, setProfileUrl] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Harassment');
  const [language, setLanguage] = useState('English');
  const [originalUrl, setOriginalUrl] = useState('');
  const [context, setContext] = useState('');
  const [relevantDate, setRelevantDate] = useState('');
  const [explanation, setExplanation] = useState('');
  const [evidence, setEvidence] = useState([]);
  const [consent, setConsent] = useState(false);

  // ----------------------------------------------------
  // MODERATION STATE
  // ----------------------------------------------------

  const [decisionReason, setDecisionReason] = useState('');
  const [decisionCategory, setDecisionCategory] = useState('Harassment');
  const [moderatorNotes, setModeratorNotes] = useState('');

  // ----------------------------------------------------
  // APPEAL STATE
  // ----------------------------------------------------

  const [appeals, setAppeals] = useState([]);
  const [appealIncidentId, setAppealIncidentId] = useState('');
  const [appealReason, setAppealReason] = useState('');
  const [appealEvidence, setAppealEvidence] = useState([]);

  // Demonstration-only anonymized Wall examples
  const wallExamples = [
    {
      id: 'WALL-01',
      category: 'Harassment',
      platform: 'Instagram',
      description: 'Fictional example of an anonymized safety trend.',
    },
    {
      id: 'WALL-02',
      category: 'Impersonation',
      platform: 'TikTok',
      description: 'Fictional example of an anonymized safety trend.',
    },
  ];

  const isModerator = Boolean(currentUser && demoModerator);

  const selectedIncident = incidents.find(
    (item) => item.id === selectedIncidentId
  );

  // ----------------------------------------------------
  // NAVIGATION
  // ----------------------------------------------------

  const notify = (title, message) =>
    Alert.alert(title, message);

  const navigate = (next) => {
    setScreen(next);
    setActiveTab(next.charAt(0).toUpperCase() + next.slice(1));
  };

  const goTab = (tab) => {
    const protectedTabs = [
      'Report', 'Incidents', 'Appeals', 'Review', 'Account',
    ];

    if (!currentUser && protectedTabs.includes(tab)) {
      Alert.alert(
        'Account required',
        'Create an account or log in to use this feature.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Log in', onPress: () => setScreen('login') },
          { text: 'Sign up', onPress: () => setScreen('signup') },
        ]
      );
      return;
    }

    if (tab === 'Review' && !isModerator) {
      return notify(
        'Access restricted',
        'Enable the demonstration moderator workspace from your account screen.'
      );
    }

    navigate(tab.toLowerCase());
  };

  // ----------------------------------------------------
  // ACCOUNT FUNCTIONS
  // ----------------------------------------------------

  const continueAsGuest = () => {
    setCurrentUser(null);
    setIsGuest(true);
    setDemoModerator(false);
    navigate('home');
  };

  const handleSignup = () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      return notify('Missing information', 'Complete all fields.');
    }

    if (password.length < 6) {
      return notify('Password too short', 'Use at least 6 characters.');
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (users.some((user) => user.email === normalizedEmail)) {
      return notify('Account exists', 'This email is already registered.');
    }

    const user = {
      id: makeId('MEMBER'),
      name: name.trim(),
      email: normalizedEmail,
    };

    setUsers((previous) => [
      ...previous,
      { ...user, password },
    ]);

    setCurrentUser(user);
    setIsGuest(false);
    setDemoModerator(false);

    setName('');
    setEmail('');
    setPassword('');

    navigate('home');
    notify('Welcome to Kaleziah', 'Your prototype account has been created.');
  };

  const handleLogin = () => {
    const found = users.find(
      (user) =>
        user.email === loginEmail.trim().toLowerCase() &&
        user.password === loginPassword
    );

    if (!found) {
      return notify(
        'Login unsuccessful',
        'Account not found. Prototype accounts exist only during this app session.'
      );
    }

    setCurrentUser({
      id: found.id,
      name: found.name,
      email: found.email,
    });

    setIsGuest(false);
    setDemoModerator(false);
    setLoginEmail('');
    setLoginPassword('');

    navigate('home');
  };

  const logout = () => {
    setCurrentUser(null);
    setIsGuest(false);
    setDemoModerator(false);
    setScreen('welcome');
    setActiveTab('Home');
  };

  // ----------------------------------------------------
  // EVIDENCE UPLOAD INTERFACE
  // ----------------------------------------------------

  const pickEvidence = async (forAppeal = false) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.length) {
        if (forAppeal) {
          setAppealEvidence((previous) => [
            ...previous,
            ...result.assets,
          ]);
        } else {
          setEvidence((previous) => [
            ...previous,
            ...result.assets,
          ]);
        }
      }
    } catch {
      notify('Evidence error', 'Could not select the file.');
    }
  };

  // ----------------------------------------------------
  // INCIDENT SUBMISSION
  // ----------------------------------------------------

  const resetIncidentForm = () => {
    setSubmissionType('Comment');
    setPlatform('Instagram');
    setUsername('');
    setProfileUrl('');
    setContent('');
    setCategory('Harassment');
    setLanguage('English');
    setOriginalUrl('');
    setContext('');
    setRelevantDate('');
    setExplanation('');
    setEvidence([]);
    setConsent(false);
  };

  const submitIncident = () => {
    if (!currentUser) {
      return notify('Account required', 'Please log in first.');
    }

    if (!username.trim() || !content.trim()) {
      return notify(
        'Required information',
        'Enter the account username and submitted content or reference.'
      );
    }

    if (!consent) {
      return notify(
        'Consent required',
        'Please read and accept the submission consent.'
      );
    }

    const submittedAt = timestamp();
    const id = makeId('INC');

    const incident = {
      id,
      type: submissionType,
      platform,
      username: username.trim().replace(/^@/, ''),
      profileUrl: profileUrl.trim(),
      content: content.trim(),
      category,
      language,
      submittedAt,
      reporterId: currentUser.id,
      reporterName: currentUser.name,
      evidence: evidence.map((file) => ({
        name: file.name,
        uri: file.uri,
        mimeType: file.mimeType || '',
      })),
      originalUrl: originalUrl.trim(),
      context: context.trim(),
      relevantDate: relevantDate.trim(),
      explanation: explanation.trim(),
      consent: {
        accepted: true,
        acceptedAt: submittedAt,
      },
      aiAssessment: {
        label: 'Not connected',
        category: 'Not assessed',
        severity: 'Not assessed',
      },
      status: 'Pending Review',
      assignedModerator: null,
      decision: null,
      audit: [
        {
          status: 'Submitted',
          at: submittedAt,
          actor: currentUser.id,
          reason: 'Incident voluntarily submitted by member.',
        },
        {
          status: 'Pending Review',
          at: submittedAt,
          actor: 'Prototype system',
          reason:
            'Required fields checked. Duplicate detection and AI classification are not connected.',
        },
      ],
      demo: false,
    };

    setIncidents((previous) => [incident, ...previous]);

    resetIncidentForm();
    setSelectedIncidentId(id);
    navigate('incidents');

    notify(
      'Incident received',
      `Your Incident Card ${id} has been created and placed in the review queue. Submission does not guarantee validation.`
    );
  };

  // ----------------------------------------------------
  // STATUS TRANSITIONS AND AUDIT HISTORY
  // ----------------------------------------------------

  const changeStatus = (
    incidentId,
    nextStatus,
    reason,
    extra = {}
  ) => {
    const incident = incidents.find(
      (item) => item.id === incidentId
    );

    if (!incident) {
      return notify('Incident not found', 'This incident is unavailable.');
    }

    const allowed = TRANSITIONS[incident.status] || [];

    if (!allowed.includes(nextStatus)) {
      return notify(
        'Invalid status transition',
        `${incident.status} cannot move directly to ${nextStatus}.`
      );
    }

    // Reporters may appeal their own eligible decisions.
    const isOwnAppeal =
      nextStatus === 'Appealed' &&
      incident.reporterId === currentUser?.id;

    if (
      !isModerator &&
      nextStatus !== 'Withdrawn' &&
      !isOwnAppeal
    ) {
      return notify(
        'Permission required',
        'You do not have permission to make this change.'
      );
    }

    const changedAt = timestamp();

    setIncidents((previous) =>
      previous.map((item) => {
        if (item.id !== incidentId) return item;

        return {
          ...item,
          ...extra,
          status: nextStatus,
          audit: [
            ...(item.audit || []),
            {
              status: nextStatus,
              at: changedAt,
              actor: currentUser?.id || 'Prototype system',
              reason: reason || 'Status updated.',
            },
          ],
        };
      })
    );

    return true;
  };

  // ----------------------------------------------------
  // MODERATOR ASSIGNMENT
  // ----------------------------------------------------

  const assignToModerator = (incident) => {
    if (!isModerator) {
      return notify('Access restricted', 'Moderator access is required.');
    }

    if (incident.reporterId === currentUser.id) {
      return notify(
        'Conflict of interest',
        'A reporter cannot review their own report.'
      );
    }

    if (
      incident.assignedModerator &&
      incident.assignedModerator !== currentUser.id
    ) {
      return notify(
        'Already assigned',
        'This incident is assigned to another moderator.'
      );
    }

    if (
      !['Pending Review', 'Needs Context'].includes(incident.status)
    ) {
      return notify(
        'Assignment unavailable',
        'This incident is not ready for assignment.'
      );
    }

    const changedAt = timestamp();

    setIncidents((previous) =>
      previous.map((item) =>
        item.id === incident.id
          ? {
              ...item,
              assignedModerator: currentUser.id,
              status: 'Under Review',
              audit: [
                ...item.audit,
                {
                  status: 'Under Review',
                  at: changedAt,
                  actor: currentUser.id,
                  reason: 'Assigned to moderator and review started.',
                },
              ],
            }
          : item
      )
    );

    notify('Assigned', 'Incident assigned to your demo moderator account.');
  };

  // ----------------------------------------------------
  // MODERATOR DECISIONS
  // ----------------------------------------------------

  const decideIncident = (incident, outcome) => {
    if (!decisionReason.trim()) {
      return notify(
        'Decision reason required',
        'Enter a reason for this decision.'
      );
    }

    if (incident.assignedModerator !== currentUser?.id) {
      return notify(
        'Not assigned',
        'Assign this incident to yourself before deciding.'
      );
    }

    if (incident.reporterId === currentUser?.id) {
      return notify(
        'Conflict of interest',
        'You cannot review your own submission.'
      );
    }

    if (!(TRANSITIONS[incident.status] || []).includes(outcome)) {
      return notify(
        'Invalid decision',
        'This outcome is not allowed from the current status.'
      );
    }

    const decidedAt = timestamp();

    const result = changeStatus(
      incident.id,
      outcome,
      decisionReason.trim(),
      {
        decision: {
          outcome,
          reason: decisionReason.trim(),
          moderatorId: currentUser.id,
          decidedAt,
          policyCategory: decisionCategory,
          notes: moderatorNotes.trim(),
        },
      }
    );

    if (result) {
      setDecisionReason('');
      setModeratorNotes('');
      notify('Decision recorded', `Incident status: ${outcome}.`);
    }
  };

  // ----------------------------------------------------
  // APPEALS
  // ----------------------------------------------------

  const submitAppeal = () => {
    if (!currentUser) {
      return notify('Account required', 'Log in to submit an appeal.');
    }

    const incident = incidents.find(
      (item) => item.id === appealIncidentId
    );

    if (!incident || !appealReason.trim()) {
      return notify(
        'Missing information',
        'Select an incident and explain your appeal.'
      );
    }

    if (incident.reporterId !== currentUser.id) {
      return notify(
        'Not eligible',
        'Only the original reporter can submit an appeal through this prototype.'
      );
    }

    if (!['Validated', 'Rejected'].includes(incident.status)) {
      return notify(
        'Appeal unavailable',
        'This incident is not currently eligible for an appeal.'
      );
    }

    const appealId = makeId('APP');
    const submittedAt = timestamp();

    const appeal = {
      id: appealId,
      incidentId: incident.id,
      reporterId: currentUser.id,
      reason: appealReason.trim(),
      evidence: appealEvidence.map((file) => ({
        name: file.name,
        uri: file.uri,
      })),
      status: 'Submitted',
      submittedAt,
      outcome: null,
      audit: [
        {
          status: 'Submitted',
          at: submittedAt,
          actor: currentUser.id,
          reason: 'Appeal submitted.',
        },
      ],
    };

    const result = changeStatus(
      incident.id,
      'Appealed',
      'Reporter submitted an appeal.'
    );

    if (!result) return;

    setAppeals((previous) => [appeal, ...previous]);

    setAppealReason('');
    setAppealIncidentId('');
    setAppealEvidence([]);

    navigate('appeals');
    notify('Appeal submitted', 'Your appeal has been recorded.');
  };

  const decideAppeal = (appeal, outcome) => {
    if (!isModerator) {
      return notify('Access restricted', 'Moderator access is required.');
    }

    const incident = incidents.find(
      (item) => item.id === appeal.incidentId
    );

    if (!incident) {
      return notify('Incident unavailable', 'Linked incident not found.');
    }

    if (incident.decision?.moderatorId === currentUser.id) {
      return notify(
        'Independent review required',
        'Where practical, the appeal should be reviewed by a different moderator.'
      );
    }

    const decidedAt = timestamp();

    let nextIncidentStatus = 'Reconsideration';

    if (outcome === 'Validation withdrawn') {
      nextIncidentStatus = 'Rejected';
    } else if (outcome === 'Additional context requested') {
      nextIncidentStatus = 'Needs Context';
    }

    if (
      !(TRANSITIONS[incident.status] || []).includes(nextIncidentStatus)
    ) {
      return notify(
        'Transition unavailable',
        'This appeal outcome cannot be applied from the current incident status.'
      );
    }

    const result = changeStatus(
      incident.id,
      nextIncidentStatus,
      `Appeal outcome: ${outcome}`
    );

    if (!result) return;

    setAppeals((previous) =>
      previous.map((item) =>
        item.id === appeal.id
          ? {
              ...item,
              status: 'Decided',
              outcome,
              decidedAt,
              reviewerId: currentUser.id,
              audit: [
                ...item.audit,
                {
                  status: 'Decided',
                  at: decidedAt,
                  actor: currentUser.id,
                  reason: outcome,
                },
              ],
            }
          : item
      )
    );

    notify('Appeal decision recorded', outcome);
  };

  // ----------------------------------------------------
  // COMMUNITY SAFETY SIGNALS
  // ----------------------------------------------------

  const getActiveSignals = () => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;

    return incidents
      .filter((item) => {
        if (item.status !== 'Validated' || !item.decision) {
          return false;
        }

        if (!item.category || !item.platform) return false;

        const submitted = new Date(item.submittedAt).getTime();

        return (
          Number.isFinite(submitted) &&
          submitted >= cutoff
        );
      })
      .map((item) => ({
        id: `SIGNAL-${item.id}`,
        category: item.category,
        platform: item.platform,
        validationStatus: 'Validated',
        createdAt: item.decision.decidedAt,
        reviewDate: new Date(
          new Date(item.decision.decidedAt).getTime() +
          30 * 24 * 60 * 60 * 1000
        ).toLocaleDateString(),
      }));
  };

  // ----------------------------------------------------
  // LINK OPENING
  // ----------------------------------------------------

  const openOriginalLink = async (url) => {
    if (!url || !/^https?:\/\//i.test(url)) {
      return notify('Link unavailable', 'No valid URL was provided.');
    }

    try {
      await Linking.openURL(url);
    } catch {
      notify('Could not open link', 'Please check the URL.');
    }
  };

  // ====================================================
  // REUSABLE COMPONENTS
  // ====================================================

  const Button = ({
    title,
    onPress,
    secondary = false,
    danger = false,
    disabled = false,
  }) => (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        danger && styles.dangerButton,
        disabled && styles.disabledButton,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.secondaryButtonText,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );

  const Field = ({
    label,
    value,
    onChangeText,
    placeholder,
    multiline = false,
    secureTextEntry = false,
    keyboardType = 'default',
  }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.multiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A59EAA"
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={
          keyboardType === 'email-address' ? 'none' : 'sentences'
        }
      />
    </View>
  );

  const Select = ({ label, options, value, onChange }) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => (
          <TouchableOpacity
            key={option}
            onPress={() => onChange(option)}
            style={[
              styles.chip,
              value === option && styles.selectedChip,
            ]}
          >
            <Text
              style={[
                styles.chipText,
                value === option && styles.selectedChipText,
              ]}
            >
              {option}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const Card = ({ children }) => (
    <View style={styles.card}>{children}</View>
  );

  const Header = ({ title, subtitle }) => (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>{title}</Text>
      {!!subtitle && (
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      )}
    </View>
  );

  const Status = ({ value }) => {
    const color =
      value === 'Validated' ? GREEN :
      ['Rejected', 'Withdrawn'].includes(value) ? RED :
      value === 'Escalated' ? PURPLE : ORANGE;

    return (
      <View style={[styles.status, { backgroundColor: `${color}18` }]}>
        <Text style={[styles.statusText, { color }]}>{value}</Text>
      </View>
    );
  };

  const ConsentPanel = () => (
    <Card>
      <Text style={styles.cardTitle}>Submission consent</Text>
      <Text style={styles.bodyText}>
        Before submitting, please understand:
      </Text>
      <Text style={styles.bodyText}>
        • Submitted content will be processed for review.
      </Text>
      <Text style={styles.bodyText}>
        • Authorized moderators may access relevant evidence.
      </Text>
      <Text style={styles.bodyText}>
        • Private evidence will not automatically appear on the Community Wall.
      </Text>
      <Text style={styles.bodyText}>
        • Validated incidents may contribute to limited privacy-preserving
        community safety signals under policy.
      </Text>
      <Text style={styles.bodyText}>
        • Submission does not guarantee validation.
      </Text>

      <TouchableOpacity
        style={styles.consentRow}
        onPress={() => setConsent((previous) => !previous)}
      >
        <Text style={styles.consentBox}>{consent ? '☑' : '☐'}</Text>
        <Text style={styles.bodyText}>
          I have read and agree to the submission consent above.
        </Text>
      </TouchableOpacity>
    </Card>
  );

  // ====================================================
  // WELCOME AND AUTHENTICATION SCREENS
  // ====================================================

  const WelcomeScreen = () => (
    <View style={styles.center}>
      <View style={styles.logo}>
        <Text style={styles.logoText}>K</Text>
      </View>

      <Text style={styles.appName}>Kaleziah</Text>
      <Text style={styles.tagline}>
        Her Voice. Her Safety. Our Protection.
      </Text>

      <Text style={styles.welcomeText}>
        A community-powered online protection platform helping women report
        harmful content and support one another.
      </Text>

      <Button
        title="Create account"
        onPress={() => setScreen('signup')}
      />
      <Button
        title="Log in"
        secondary
        onPress={() => setScreen('login')}
      />
      <Button
        title="Explore as guest"
        secondary
        onPress={continueAsGuest}
      />
    </View>
  );

  const SignupScreen = () => (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header
        title="Create account"
        subtitle="Join the Kaleziah community."
      />

      <Field
        label="Full name"
        value={name}
        onChangeText={setName}
        placeholder="Your name"
      />

      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="Your email"
        keyboardType="email-address"
      />

      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 6 characters"
        secureTextEntry
      />

      <Card>
        <Text style={styles.cardTitle}>Privacy and Fayda</Text>
        <Text style={styles.bodyText}>
          Fayda is not connected in this prototype. Do not enter FAN or FIN.
          Any future verification must use an approved official authentication
          process and return only the minimum required information.
        </Text>
      </Card>

      <Button title="Create account" onPress={handleSignup} />
      <Button
        title="Back"
        secondary
        onPress={() => setScreen('welcome')}
      />
    </ScrollView>
  );

  const LoginScreen = () => (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header
        title="Log in"
        subtitle="Welcome back to Kaleziah."
      />

      <Field
        label="Email"
        value={loginEmail}
        onChangeText={setLoginEmail}
        placeholder="Your email"
        keyboardType="email-address"
      />

      <Field
        label="Password"
        value={loginPassword}
        onChangeText={setLoginPassword}
        placeholder="Your password"
        secureTextEntry
      />

      <Button title="Log in" onPress={handleLogin} />
      <Button
        title="Back"
        secondary
        onPress={() => setScreen('welcome')}
      />
    </ScrollView>
  );

  // ====================================================
  // HOME SCREEN
  // ====================================================

  const HomeScreen = () => (
    <ScrollView contentContainerStyle={styles.screen}>
      <View style={styles.rowBetween}>
        <View>
          <Text style={styles.greeting}>
            Hello, {currentUser?.name || 'Guest'} 💜
          </Text>
          <Text style={styles.muted}>Your safety matters.</Text>
        </View>

        {currentUser && (
          <TouchableOpacity onPress={() => navigate('account')}>
            <Text style={styles.profileLink}>Account</Text>
          </TouchableOpacity>
        )}
      </View>

      <Card>
        <Text style={styles.heroTitle}>Her Voice. Her Safety.</Text>
        <Text style={styles.bodyText}>
          One woman reports. The community reviews. Everyone can be protected.
        </Text>
        <Button
          title="Submit an incident"
          onPress={() => goTab('Report')}
        />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Community Safety Signals</Text>
        <Text style={styles.bodyText}>
          View limited, privacy-preserving signals from validated incidents.
          These do not publicly identify or accuse individuals.
        </Text>
        <Button
          title="View safety signals"
          secondary
          onPress={() => goTab('Shield')}
        />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Community Accountability Wall</Text>
        <Text style={styles.bodyText}>
          Learn about anonymized community trends and safety information.
        </Text>
        <Button
          title="View the Wall"
          secondary
          onPress={() => goTab('Wall')}
        />
      </Card>

      {currentUser && (
        <Card>
          <Text style={styles.cardTitle}>Your reports</Text>
          <Text style={styles.bodyText}>
            {incidents.filter(
              (item) => item.reporterId === currentUser.id
            ).length} incident(s) submitted.
          </Text>
          <Button
            title="View my incidents"
            secondary
            onPress={() => goTab('Incidents')}
          />
        </Card>
      )}

      <Card>
        <Text style={styles.cardTitle}>How Kaleziah works</Text>
        <Text style={styles.bodyText}>
          1. A member voluntarily submits an incident.{"\n"}
          2. The system creates a unique Incident Card.{"\n"}
          3. An authorized reviewer examines the evidence.{"\n"}
          4. A decision is recorded with a reason.{"\n"}
          5. Eligible validated incidents may create limited safety signals.
        </Text>
      </Card>
    </ScrollView>
  );

  // ====================================================
  // INCIDENT SUBMISSION SCREEN
  // ====================================================

  const ReportScreen = () => (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header
        title="Submit an incident"
        subtitle="Share what happened so it can be reviewed."
      />

      <Select
        label="Submission type"
        options={TYPES}
        value={submissionType}
        onChange={setSubmissionType}
      />

      <Select
        label="Platform"
        options={PLATFORMS}
        value={platform}
        onChange={setPlatform}
      />

      <Field
        label="Account username"
        value={username}
        onChangeText={setUsername}
        placeholder="@username"
      />

      <Field
        label="Account profile URL (optional)"
        value={profileUrl}
        onChangeText={setProfileUrl}
        placeholder="https://..."
      />

      <Field
        label="Submitted content or relevant reference"
        value={content}
        onChangeText={setContent}
        placeholder="Paste the relevant comment, message, profile details or reference."
        multiline
      />

      <Select
        label="Category"
        options={CATEGORIES}
        value={category}
        onChange={setCategory}
      />

      <Select
        label="Language"
        options={LANGUAGES}
        value={language}
        onChange={setLanguage}
      />

      <Field
        label="Original content URL (optional)"
        value={originalUrl}
        onChangeText={setOriginalUrl}
        placeholder="Link to original content"
      />

      <Field
        label="Additional context (optional)"
        value={context}
        onChangeText={setContext}
        placeholder="Explain what happened."
        multiline
      />

      <Field
        label="Relevant date or time (optional)"
        value={relevantDate}
        onChangeText={setRelevantDate}
        placeholder="When did this happen?"
      />

      <Field
        label="Your explanation (optional)"
        value={explanation}
        onChangeText={setExplanation}
        placeholder="Anything else the reviewer should understand?"
        multiline
      />

      <Card>
        <Text style={styles.cardTitle}>Supporting evidence</Text>
        <Text style={styles.bodyText}>
          Select screenshots or PDF documents. Files remain local in this
          prototype and are not uploaded to a server.
        </Text>

        <Button
          title="Choose evidence files"
          secondary
          onPress={() => pickEvidence(false)}
        />

        {evidence.map((file, index) => (
          <Text key={`${file.name}-${index}`} style={styles.successText}>
            ✓ {file.name}
          </Text>
        ))}
      </Card>

      <Card>
        <Text style={styles.cardTitle}>AI assessment</Text>
        <Text style={styles.bodyText}>
          AI classification is not connected. No AI result is generated in
          this prototype. A future assessment must be labelled preliminary
          and must not replace human review.
        </Text>
        <Status value="Not connected" />
      </Card>

      <ConsentPanel />

      <Button title="Submit incident" onPress={submitIncident} />
    </ScrollView>
  );

  // ====================================================
  // INCIDENT CARD COMPONENT
  // ====================================================

  const IncidentCard = ({ item }) => (
    <Card>
      <View style={styles.rowBetween}>
        <Text style={styles.cardTitle}>{item.id}</Text>
        <Status value={item.status} />
      </View>

      <Text style={styles.bodyText}>
        {item.type} · {item.platform} · {item.category}
      </Text>

      <Text style={styles.bodyText}>
        Submitted: {new Date(item.submittedAt).toLocaleString()}
      </Text>

      <Text style={styles.bodyText}>Language: {item.language}</Text>
      <Text style={styles.bodyText} numberOfLines={3}>
        {item.content}
      </Text>

      <Button
        title="Open Incident Card"
        secondary
        onPress={() => {
          setSelectedIncidentId(item.id);
          navigate('incidentdetail');
        }}
      />
    </Card>
  );

  // ====================================================
  // MY INCIDENTS SCREEN
  // ====================================================

  const IncidentsScreen = () => {
    const mine = incidents.filter(
      (item) => item.reporterId === currentUser?.id
    );

    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Header
          title="My incidents"
          subtitle="Your private submission history."
        />

        {mine.length === 0 ? (
          <Card>
            <Text style={styles.bodyText}>
              You have not submitted any incidents yet.
            </Text>
            <Button
              title="Submit an incident"
              onPress={() => goTab('Report')}
            />
          </Card>
        ) : (
          mine.map((item) => (
            <IncidentCard key={item.id} item={item} />
          ))
        )}
      </ScrollView>
    );
  };

  // ====================================================
  // INCIDENT DETAIL AND AUDIT HISTORY
  // ====================================================

  const IncidentDetailScreen = () => {
    const item = selectedIncident;

    if (!item) {
      return (
        <View style={styles.screen}>
          <Text style={styles.bodyText}>Incident not found.</Text>
          <Button
            title="Back"
            secondary
            onPress={() => navigate('incidents')}
          />
        </View>
      );
    }

    const isOwner = item.reporterId === currentUser?.id;

    const canWithdraw =
      isOwner &&
      ['Submitted', 'Pending Review', 'Needs Context'].includes(item.status);

    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Header title="Incident Card" subtitle={item.id} />

        <Card>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Current status</Text>
            <Status value={item.status} />
          </View>

          <Text style={styles.bodyText}>Type: {item.type}</Text>
          <Text style={styles.bodyText}>Platform: {item.platform}</Text>
          <Text style={styles.bodyText}>Username: @{item.username}</Text>
          <Text style={styles.bodyText}>
            Profile URL: {item.profileUrl || 'Not provided'}
          </Text>
          <Text style={styles.bodyText}>Category: {item.category}</Text>
          <Text style={styles.bodyText}>Language: {item.language}</Text>
          <Text style={styles.bodyText}>
            Submitted: {new Date(item.submittedAt).toLocaleString()}
          </Text>
          <Text style={styles.bodyText}>
            Reporter reference: {item.reporterId}
          </Text>
          <Text style={styles.bodyText}>Content: {item.content}</Text>
          <Text style={styles.bodyText}>
            Original URL: {item.originalUrl || 'Not provided'}
          </Text>
          <Text style={styles.bodyText}>
            Context: {item.context || 'Not provided'}
          </Text>
          <Text style={styles.bodyText}>
            Relevant date: {item.relevantDate || 'Not provided'}
          </Text>
          <Text style={styles.bodyText}>
            Explanation: {item.explanation || 'Not provided'}
          </Text>
          <Text style={styles.bodyText}>
            Evidence: {item.evidence?.map((file) => file.name).join(', ') || 'None'}
          </Text>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>AI assessment</Text>
          <Status value={item.aiAssessment?.label || 'Not connected'} />
          <Text style={styles.bodyText}>
            Category: {item.aiAssessment?.category || 'Not assessed'}
          </Text>
          <Text style={styles.bodyText}>
            Severity: {item.aiAssessment?.severity || 'Not assessed'}
          </Text>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Decision record</Text>

          {item.decision ? (
            <>
              <Text style={styles.bodyText}>
                Outcome: {item.decision.outcome}
              </Text>
              <Text style={styles.bodyText}>
                Reason: {item.decision.reason}
              </Text>
              <Text style={styles.bodyText}>
                Moderator ID: {item.decision.moderatorId}
              </Text>
              <Text style={styles.bodyText}>
                Decision time: {new Date(item.decision.decidedAt).toLocaleString()}
              </Text>
              <Text style={styles.bodyText}>
                Policy category: {item.decision.policyCategory}
              </Text>
              <Text style={styles.bodyText}>
                Notes: {item.decision.notes || 'None'}
              </Text>
            </>
          ) : (
            <Text style={styles.bodyText}>
              No decision has been recorded yet.
            </Text>
          )}
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Audit history</Text>

          {(item.audit || []).map((entry, index) => (
            <View key={`${entry.at}-${index}`} style={styles.auditEntry}>
              <Status value={entry.status} />
              <Text style={styles.bodyText}>
                {new Date(entry.at).toLocaleString()}
              </Text>
              <Text style={styles.bodyText}>Actor: {entry.actor}</Text>
              <Text style={styles.bodyText}>Reason: {entry.reason}</Text>
            </View>
          ))}
        </Card>

        {canWithdraw && (
          <Button
            title="Withdraw my incident"
            danger
            onPress={() =>
              changeStatus(
                item.id,
                'Withdrawn',
                'Reporter requested withdrawal.'
              )
            }
          />
        )}

        {isOwner && ['Validated', 'Rejected'].includes(item.status) && (
          <Button
            title="Appeal this decision"
            onPress={() => {
              setAppealIncidentId(item.id);
              navigate('appeals');
            }}
          />
        )}

        {item.profileUrl && isModerator && (
          <Button
            title="Open original profile for review"
            secondary
            onPress={() => openOriginalLink(item.profileUrl)}
          />
        )}

        <Button
          title="Back to incidents"
          secondary
          onPress={() => navigate(isModerator ? 'review' : 'incidents')}
        />
      </ScrollView>
    );
  };

  // ====================================================
  // MODERATOR DASHBOARD
  // ====================================================

  const ReviewScreen = () => {
    const queue = incidents.filter((item) =>
      [
        'Pending Review',
        'Under Review',
        'Needs Context',
        'Escalated',
        'Reconsideration',
      ].includes(item.status)
    );

    const pendingAppeals = appeals.filter(
      (item) => item.status === 'Submitted'
    );

    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Header
          title="Moderator dashboard"
          subtitle="Demonstration review workspace."
        />

        <Card>
          <Text style={styles.cardTitle}>Important</Text>
          <Text style={styles.bodyText}>
            This is a frontend demonstration. It does not enforce real
            moderator permissions. A production backend must authenticate
            moderators, assign incidents securely and prevent self-review.
          </Text>
          <Text style={styles.bodyText}>
            Never validate an incident based only on an allegation or AI score.
            Examine evidence, context and applicable policy.
          </Text>
        </Card>

        <Text style={styles.sectionTitle}>
          Review queue ({queue.length})
        </Text>

        {queue.length === 0 ? (
          <Card>
            <Text style={styles.bodyText}>
              No incidents are currently waiting for review.
            </Text>
          </Card>
        ) : (
          queue.map((item) => (
            <Card key={item.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{item.id}</Text>
                <Status value={item.status} />
              </View>

              <Text style={styles.bodyText}>
                {item.type} · {item.platform} · {item.category}
              </Text>

              <Text style={styles.bodyText}>
                Username: @{item.username}
              </Text>

              <Text style={styles.bodyText}>
                Reporter reference: {item.reporterId}
              </Text>

              <Text style={styles.bodyText}>Content: {item.content}</Text>

              <Text style={styles.bodyText}>
                Evidence: {item.evidence?.map((file) => file.name).join(', ') || 'None'}
              </Text>

              <Text style={styles.bodyText}>
                AI assessment: {item.aiAssessment?.label || 'Not connected'}
              </Text>

              <Button
                title="Open full incident"
                secondary
                onPress={() => {
                  setSelectedIncidentId(item.id);
                  navigate('incidentdetail');
                }}
              />

              {item.reporterId === currentUser?.id ? (
                <Text style={styles.warningText}>
                  Conflict: you cannot review your own submission.
                </Text>
              ) : (
                <>
                  {['Pending Review', 'Needs Context'].includes(item.status) ? (
                    <Button
                      title="Assign to me and start review"
                      onPress={() => assignToModerator(item)}
                    />
                  ) : (
                    <Text style={styles.helperText}>
                      Assigned moderator: {item.assignedModerator || 'Not assigned'}
                    </Text>
                  )}

                  {item.assignedModerator === currentUser?.id &&
                    item.status === 'Under Review' && (
                      <>
                        <Field
                          label="Decision reason (required)"
                          value={decisionReason}
                          onChangeText={setDecisionReason}
                          placeholder="Explain the evidence and policy basis."
                          multiline
                        />

                        <Select
                          label="Policy category"
                          options={CATEGORIES}
                          value={decisionCategory}
                          onChange={setDecisionCategory}
                        />

                        <Field
                          label="Moderator-only notes"
                          value={moderatorNotes}
                          onChangeText={setModeratorNotes}
                          placeholder="Internal notes, not for community publication."
                          multiline
                        />

                        <Button
                          title="Validate incident"
                          onPress={() => decideIncident(item, 'Validated')}
                        />

                        <Button
                          title="Reject incident"
                          danger
                          onPress={() => decideIncident(item, 'Rejected')}
                        />

                        <Button
                          title="Request additional context"
                          secondary
                          onPress={() => decideIncident(item, 'Needs Context')}
                        />

                        <Button
                          title="Escalate to senior review"
                          secondary
                          onPress={() => decideIncident(item, 'Escalated')}
                        />
                      </>
                    )}

                  {item.status === 'Escalated' && (
                    <Text style={styles.helperText}>
                      Escalated for senior moderator handling. Senior reviewer
                      assignment is not implemented in this prototype.
                    </Text>
                  )}
                </>
              )}
            </Card>
          ))
        )}

        <Text style={styles.sectionTitle}>
          Appeal review queue ({pendingAppeals.length})
        </Text>

        {pendingAppeals.length === 0 ? (
          <Card>
            <Text style={styles.bodyText}>
              No appeals are waiting for review.
            </Text>
          </Card>
        ) : (
          pendingAppeals.map((appeal) => (
            <Card key={appeal.id}>
              <Text style={styles.cardTitle}>{appeal.id}</Text>
              <Text style={styles.bodyText}>
                Incident: {appeal.incidentId}
              </Text>
              <Text style={styles.bodyText}>
                Reason: {appeal.reason}
              </Text>
              <Text style={styles.bodyText}>
                Evidence: {appeal.evidence?.map((file) => file.name).join(', ') || 'None'}
              </Text>

              <Button
                title="Uphold original decision"
                secondary
                onPress={() =>
                  decideAppeal(appeal, 'Original decision upheld')
                }
              />

              <Button
                title="Modify decision"
                onPress={() =>
                  decideAppeal(appeal, 'Decision modified')
                }
              />

              <Button
                title="Withdraw validation"
                danger
                onPress={() =>
                  decideAppeal(appeal, 'Validation withdrawn')
                }
              />

              <Button
                title="Request additional context"
                secondary
                onPress={() =>
                  decideAppeal(appeal, 'Additional context requested')
                }
              />
            </Card>
          ))
        )}
      </ScrollView>
    );
  };

  // ====================================================
  // COMMUNITY SAFETY SIGNALS
  // ====================================================

  const ShieldScreen = () => {
    const signals = getActiveSignals();

    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Header
          title="Community Safety Signals"
          subtitle="Limited, privacy-preserving information from validated incidents."
        />

        <Card>
          <Text style={styles.cardTitle}>How signals work</Text>
          <Text style={styles.bodyText}>
            Only validated incidents that meet signal eligibility requirements
            may contribute to a community signal. Validation does not
            automatically publish evidence or identify an individual as guilty.
          </Text>
          <Text style={styles.bodyText}>
            Signals contain limited content-level and category-level
            information. They do not publish usernames, profile links,
            private messages, screenshots, reporter identities or moderator notes.
          </Text>
        </Card>

        <Text style={styles.sectionTitle}>
          Active signals ({signals.length})
        </Text>

        {signals.length === 0 ? (
          <Card>
            <Text style={styles.bodyText}>
              No active community signals are available yet.
            </Text>
            <Text style={styles.helperText}>
              Signals appear only after a validated incident meets the
              eligibility checks in this prototype.
            </Text>
          </Card>
        ) : (
          signals.map((signal) => (
            <Card key={signal.id}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Safety signal</Text>
                <Status value="Validated" />
              </View>

              <Text style={styles.bodyText}>
                Signal reference: {signal.id}
              </Text>
              <Text style={styles.bodyText}>
                Category: {signal.category}
              </Text>
              <Text style={styles.bodyText}>
                Platform: {signal.platform}
              </Text>
              <Text style={styles.bodyText}>
                Created: {new Date(signal.createdAt).toLocaleString()}
              </Text>
              <Text style={styles.bodyText}>
                Review / expiry date: {signal.reviewDate}
              </Text>
              <Text style={styles.helperText}>
                No account identity or private evidence is shared in this signal.
              </Text>
            </Card>
          ))
        )}

        <Card>
          <Text style={styles.cardTitle}>Signal withdrawal</Text>
          <Text style={styles.bodyText}>
            If validation is reversed, the related signal must be withdrawn
            or updated. This prototype derives signals from current incident
            status, so a signal disappears when the incident is no longer
            Validated.
          </Text>
        </Card>
      </ScrollView>
    );
  };

  // ====================================================
  // COMMUNITY ACCOUNTABILITY WALL
  // ====================================================

  const WallScreen = () => {
    const reviewed = incidents.filter((item) =>
      [
        'Validated',
        'Rejected',
        'Appealed',
        'Reconsideration',
        'Expired',
      ].includes(item.status)
    );

    const validated = incidents.filter(
      (item) => item.status === 'Validated'
    );

    const categoryCounts = CATEGORIES.map((cat) => ({
      category: cat,
      count: reviewed.filter((item) => item.category === cat).length,
    })).filter((item) => item.count > 0);

    const platformCounts = PLATFORMS.map((name) => ({
      platform: name,
      count: reviewed.filter((item) => item.platform === name).length,
    })).filter((item) => item.count > 0);

    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Header
          title="Community Accountability Wall"
          subtitle="Transparency through aggregate safety information."
        />

        <Card>
          <Text style={styles.cardTitle}>Community overview</Text>
          <Text style={styles.statNumber}>{reviewed.length}</Text>
          <Text style={styles.bodyText}>
            Incidents with a review outcome
          </Text>
          <Text style={styles.statNumber}>{validated.length}</Text>
          <Text style={styles.bodyText}>
            Currently validated incidents
          </Text>
          <Text style={styles.helperText}>
            These figures are based on prototype records, including demo
            records. They are not real community statistics.
          </Text>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Reviewed content categories</Text>

          {categoryCounts.length === 0 ? (
            <Text style={styles.bodyText}>
              No aggregate category data yet.
            </Text>
          ) : (
            categoryCounts.map((item) => (
              <Text key={item.category} style={styles.bodyText}>
                {item.category}: {item.count}
              </Text>
            ))
          )}
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Platform trends</Text>

          {platformCounts.length === 0 ? (
            <Text style={styles.bodyText}>
              No aggregate platform data yet.
            </Text>
          ) : (
            platformCounts.map((item) => (
              <Text key={item.platform} style={styles.bodyText}>
                {item.platform}: {item.count}
              </Text>
            ))
          )}
        </Card>

        {wallExamples.map((item) => (
          <Card key={item.id}>
            <Text style={styles.cardTitle}>Demonstration trend</Text>
            <Text style={styles.bodyText}>
              Category: {item.category}
            </Text>
            <Text style={styles.bodyText}>
              Platform: {item.platform}
            </Text>
            <Text style={styles.bodyText}>
              {item.description}
            </Text>
          </Card>
        ))}

        <Card>
          <Text style={styles.cardTitle}>Publication and privacy rules</Text>
          <Text style={styles.bodyText}>
            This Wall does not publish alleged offenders, names, photographs,
            phone numbers, private messages, screenshots, reporter identities,
            unverified reports or moderator-only notes.
          </Text>
          <Text style={styles.bodyText}>
            A production version must approve and anonymize statistics,
            suppress small groups that could identify people, and provide
            context before publication.
          </Text>
        </Card>
      </ScrollView>
    );
  };

  // ====================================================
  // APPEALS SCREEN
  // ====================================================

  const AppealsScreen = () => {
    const eligible = incidents.filter(
      (item) =>
        item.reporterId === currentUser?.id &&
        ['Validated', 'Rejected'].includes(item.status)
    );

    const myAppeals = appeals.filter(
      (item) => item.reporterId === currentUser?.id
    );

    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Header
          title="Appeals and reconsideration"
          subtitle="Challenge a decision if you believe it was incorrect."
        />

        <Card>
          <Text style={styles.cardTitle}>Who can appeal?</Text>
          <Text style={styles.bodyText}>
            This prototype allows the original reporter to appeal a decision
            on their submission. A production system should also provide an
            appropriate correction or reconsideration mechanism for people
            affected by a safety signal, where feasible and safe.
          </Text>
          <Text style={styles.bodyText}>
            The system must not automatically contact the subject of a report
            or expose the reporter.
          </Text>
        </Card>

        <Text style={styles.label}>Select an eligible incident</Text>

        <View style={styles.chips}>
          {eligible.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => setAppealIncidentId(item.id)}
              style={[
                styles.chip,
                appealIncidentId === item.id && styles.selectedChip,
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  appealIncidentId === item.id && styles.selectedChipText,
                ]}
              >
                {item.id}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {eligible.length === 0 && (
          <Text style={styles.helperText}>
            You currently have no incidents eligible for appeal.
          </Text>
        )}

        <Field
          label="Appeal reason"
          value={appealReason}
          onChangeText={setAppealReason}
          placeholder="Explain what was overlooked or misunderstood."
          multiline
        />

        <Card>
          <Text style={styles.cardTitle}>
            Additional appeal evidence (optional)
          </Text>

          <Button
            title="Choose appeal evidence"
            secondary
            onPress={() => pickEvidence(true)}
          />

          {appealEvidence.map((file, index) => (
            <Text key={`${file.name}-${index}`} style={styles.successText}>
              ✓ {file.name}
            </Text>
          ))}
        </Card>

        <Button
          title="Submit appeal"
          onPress={submitAppeal}
          disabled={!eligible.length}
        />

        <Text style={styles.sectionTitle}>Your appeals</Text>

        {myAppeals.length === 0 ? (
          <Card>
            <Text style={styles.bodyText}>
              You have not submitted an appeal.
            </Text>
          </Card>
        ) : (
          myAppeals.map((item) => (
            <Card key={item.id}>
              <Text style={styles.cardTitle}>{item.id}</Text>
              <Text style={styles.bodyText}>
                Incident: {item.incidentId}
              </Text>
              <Text style={styles.bodyText}>
                Reason: {item.reason}
              </Text>
              <Text style={styles.bodyText}>
                Status: {item.status}
              </Text>
              {item.outcome && (
                <Text style={styles.bodyText}>
                  Outcome: {item.outcome}
                </Text>
              )}
            </Card>
          ))
        )}
      </ScrollView>
    );
  };

  // ====================================================
  // ACCOUNT SCREEN
  // ====================================================

  const AccountScreen = () => (
    <ScrollView contentContainerStyle={styles.screen}>
      <Header
        title="My account"
        subtitle="Your Kaleziah profile and settings."
      />

      <Card>
        <Text style={styles.cardTitle}>{currentUser?.name}</Text>
        <Text style={styles.bodyText}>{currentUser?.email}</Text>
        <Text style={styles.helperText}>
          Internal member reference: {currentUser?.id}
        </Text>
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Fayda verification</Text>
        <Text style={styles.bodyText}>
          Fayda is not connected. Do not enter FAN or FIN. A future approved
          integration must use an official authentication flow and return
          only the minimum required information.
        </Text>
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Demo moderator workspace</Text>
        <Text style={styles.bodyText}>
          Enable this only to demonstrate the review dashboard. This switch
          does not provide real security or moderator authorization.
        </Text>

        <Button
          title={
            demoModerator
              ? 'Disable demo moderator'
              : 'Enable demo moderator'
          }
          secondary
          onPress={() => {
            setDemoModerator((previous) => !previous);
            notify(
              'Demo mode',
              'This is a local demonstration role only. Real moderator permissions must be controlled by the backend.'
            );
          }}
        />

        <Status value={demoModerator ? 'Demo moderator active' : 'Member'} />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Prototype limitations</Text>
        <Text style={styles.bodyText}>
          Accounts, reports, appeals, evidence references and decisions are
          stored in local app state. They reset when the app session restarts.
          Evidence is selected locally, not uploaded. There is no live AI,
          database, real moderator authentication, cross-user synchronization
          or social media integration.
        </Text>
      </Card>

      <Button title="Log out" danger onPress={logout} />
    </ScrollView>
  );

  // ====================================================
  // SCREEN ROUTING
  // ====================================================

  if (screen === 'welcome') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <WelcomeScreen />
      </SafeAreaView>
    );
  }

  if (screen === 'signup') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <SignupScreen />
      </SafeAreaView>
    );
  }

  if (screen === 'login') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <LoginScreen />
      </SafeAreaView>
    );
  }

  if (!currentUser && !isGuest) {
    return (
      <SafeAreaView style={styles.container}>
        <WelcomeScreen />
      </SafeAreaView>
    );
  }

  const screens = {
    home: HomeScreen,
    report: ReportScreen,
    incidents: IncidentsScreen,
    incidentdetail: IncidentDetailScreen,
    review: ReviewScreen,
    shield: ShieldScreen,
    wall: WallScreen,
    appeals: AppealsScreen,
    account: AccountScreen,
  };

  const CurrentScreen = screens[screen] || HomeScreen;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />

      <View style={styles.topBar}>
        <Text style={styles.topLogo}>Kaleziah 💜</Text>

        <TouchableOpacity
          onPress={() => {
            if (currentUser) {
              navigate('account');
            } else {
              notify(
                'Guest mode',
                'Create an account to access personal features.'
              );
            }
          }}
        >
          <Text style={styles.topAction}>
            {currentUser ? 'Account' : 'Guest'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <CurrentScreen />
      </View>

      <View style={styles.bottomNav}>
        {['Home', 'Report', 'Incidents', 'Shield', 'Wall'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={styles.navItem}
            onPress={() => goTab(tab)}
          >
            <Text
              style={[
                styles.navText,
                activeTab === tab && styles.activeNavText,
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {currentUser && (
        <View style={styles.extraNav}>
          <TouchableOpacity onPress={() => goTab('Appeals')}>
            <Text style={styles.extraNavText}>Appeals</Text>
          </TouchableOpacity>

          {isModerator && (
            <TouchableOpacity onPress={() => goTab('Review')}>
              <Text style={styles.extraNavText}>Moderator review</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={logout}>
            <Text style={styles.extraNavText}>Log out</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  screen: {
    padding: 18,
    paddingBottom: 35,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  logo: {
    width: 82,
    height: 82,
    borderRadius: 45,
    backgroundColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoText: {
    fontSize: 42,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: PURPLE,
  },
  tagline: {
    fontSize: 13,
    color: GREY,
    textAlign: 'center',
    marginTop: 8,
  },
  welcomeText: {
    fontSize: 15,
    lineHeight: 23,
    color: DARK,
    textAlign: 'center',
    marginVertical: 25,
  },
  header: {
    marginBottom: 22,
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: 'bold',
    color: DARK,
  },
  headerSubtitle: {
    fontSize: 14,
    color: GREY,
    lineHeight: 21,
    marginTop: 6,
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: DARK,
  },
  muted: {
    color: GREY,
    marginTop: 5,
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: PURPLE,
    marginBottom: 9,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: DARK,
    marginTop: 15,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE4EF',
    borderRadius: 14,
    padding: 15,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: DARK,
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#514B58',
    marginBottom: 6,
  },
  helperText: {
    color: GREY,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 7,
  },
  warningText: {
    color: RED,
    fontSize: 12,
    marginTop: 8,
  },
  successText: {
    color: GREEN,
    fontSize: 12,
    marginTop: 8,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDD4E6',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: DARK,
    backgroundColor: '#FFFFFF',
  },
  multiline: {
    height: 105,
    textAlignVertical: 'top',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#DCD3E5',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 11,
    marginBottom: 5,
  },
  selectedChip: {
    backgroundColor: LIGHT,
    borderColor: PURPLE,
  },
  chipText: {
    color: GREY,
    fontSize: 12,
  },
  selectedChipText: {
    color: PURPLE,
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: PURPLE,
    borderRadius: 10,
    padding: 13,
    alignItems: 'center',
    marginTop: 9,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  secondaryButton: {
    backgroundColor: LIGHT,
    borderWidth: 1,
    borderColor: '#E3D5F0',
  },
  secondaryButtonText: {
    color: PURPLE,
  },
  dangerButton: {
    backgroundColor: RED,
  },
  disabledButton: {
    opacity: 0.45,
  },
  status: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 20,
    marginBottom: 7,
  },
  statusText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
    gap: 9,
  },
  consentBox: {
    fontSize: 21,
    color: PURPLE,
  },
  auditEntry: {
    borderLeftWidth: 2,
    borderLeftColor: '#D9C8E8',
    paddingLeft: 12,
    marginBottom: 14,
  },
  statNumber: {
    color: PURPLE,
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 6,
  },
  topBar: {
    paddingHorizontal: 17,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEAF1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topLogo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: PURPLE,
  },
  topAction: {
    color: PURPLE,
    fontWeight: 'bold',
    fontSize: 13,
  },
  profileLink: {
    color: PURPLE,
    fontWeight: 'bold',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#EAE4EF',
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  navItem: {
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  navText: {
    color: GREY,
    fontSize: 10,
  },
  activeNavText: {
    color: PURPLE,
    fontWeight: 'bold',
  },
  extraNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 9,
    backgroundColor: LIGHT,
  },
  extraNavText: {
    color: PURPLE,
    fontSize: 11,
    fontWeight: '600',
  },
});
