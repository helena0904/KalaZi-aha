import type {
  BehaviorType,
  ClassificationOutcome,
  DetectedLanguage,
  SeverityLevel,
} from '@/types';

interface LexiconEntry {
  phrase: string;
  weight: number;
}

/**
 * Lightweight on-device classifier used by the prototype.
 * Supports English, Amharic script, transliterated Amharic and mixed-language text.
 * It returns a provisional classification only; it does not decide credibility
 * or whether an account has committed an offence.
 */
const LEXICON: Record<BehaviorType, LexiconEntry[]> = {
  Misogyny: [
    { phrase: 'women should', weight: 0.65 },
    { phrase: 'women are inferior', weight: 0.85 },
    { phrase: 'women are property', weight: 0.85 },
    { phrase: 'women belong', weight: 0.6 },
    { phrase: 'subhuman', weight: 0.85 },
    { phrase: 'vermin', weight: 0.8 },
    { phrase: 'should be erased', weight: 0.9 },
    { phrase: 'ሴቶች መጥፋት', weight: 0.8 },
    { phrase: 'እንስሳ ናቸው', weight: 0.7 },
  ],
  'Gender-Based Harassment': [
    { phrase: 'stupid', weight: 0.35 },
    { phrase: 'idiot', weight: 0.35 },
    { phrase: 'ugly', weight: 0.3 },
    { phrase: 'shut up', weight: 0.4 },
    { phrase: 'worthless', weight: 0.45 },
    { phrase: 'loser', weight: 0.35 },
    { phrase: 'bitch', weight: 0.65 },
    { phrase: 'whore', weight: 0.7 },
    { phrase: 'slut', weight: 0.7 },
    { phrase: 'get lost', weight: 0.3 },
    { phrase: 'ጋሜ', weight: 0.55 },
    { phrase: 'ደደብ', weight: 0.45 },
    { phrase: 'አስቀያሚ', weight: 0.45 },
    { phrase: 'ጸያፊ', weight: 0.6 },
    { phrase: 'ሰደብ', weight: 0.45 },
    { phrase: 'ዝቅ ብለሽ', weight: 0.5 },
    { phrase: 'gamed', weight: 0.45 },
    { phrase: 'dayeb', weight: 0.4 },
    { phrase: 'i keep texting', weight: 0.55 },
    { phrase: "why won't you reply", weight: 0.5 },
    { phrase: 'why won’t you reply', weight: 0.5 },
    { phrase: 'reply to me', weight: 0.35 },
    { phrase: 'ተደጋጋሚ መልእክት', weight: 0.55 },
    { phrase: 'ለምን አትመልሽም', weight: 0.5 },
    { phrase: 'teach her a lesson', weight: 0.65 },
    { phrase: 'share her number', weight: 0.8 },
    { phrase: 'here is her number', weight: 0.8 },
    { phrase: 'your phone number', weight: 0.75 },
    { phrase: 'your address', weight: 0.75 },
    { phrase: 'አድራሻሽ', weight: 0.7 },
    { phrase: 'ስልክ ቁጥርሽ', weight: 0.7 },
    { phrase: 'adrashash', weight: 0.65 },
  ],
  Threats: [
    { phrase: 'kill you', weight: 0.95 },
    { phrase: 'hurt you', weight: 0.8 },
    { phrase: 'i will find you', weight: 0.9 },
    { phrase: 'i found your house', weight: 0.9 },
    { phrase: 'i know where you live', weight: 0.9 },
    { phrase: 'watch your back', weight: 0.75 },
    { phrase: 'you will regret', weight: 0.7 },
    { phrase: 'you’ll regret', weight: 0.7 },
    { phrase: "you'll regret", weight: 0.7 },
    { phrase: 'you will pay', weight: 0.75 },
    { phrase: 'ገድላለሁ', weight: 0.95 },
    { phrase: 'ትገድላለህ', weight: 0.95 },
    { phrase: 'አጠፋለሁ', weight: 0.85 },
    { phrase: 'ታየዋለህ', weight: 0.8 },
    { phrase: 'እበቃለሁ', weight: 0.7 },
    { phrase: 'ደም አፈሳለሁ', weight: 0.95 },
    { phrase: 'gidilalehu', weight: 0.9 },
    { phrase: 'ategfalehu', weight: 0.85 },
  ],
  'Victim-Blaming': [
    { phrase: 'you deserved it', weight: 0.7 },
    { phrase: 'she deserved it', weight: 0.7 },
    { phrase: 'your fault', weight: 0.6 },
    { phrase: 'you asked for it', weight: 0.65 },
    { phrase: 'she asked for it', weight: 0.65 },
    { phrase: 'shouldn’t have worn', weight: 0.7 },
    { phrase: "shouldn't have worn", weight: 0.7 },
    { phrase: 'dressed like that', weight: 0.65 },
    { phrase: 'dressing like that', weight: 0.65 },
    { phrase: 'asking for it', weight: 0.65 },
    { phrase: 'በራሷ ምክንያት', weight: 0.6 },
    { phrase: 'እራሷ ተጠያቂ', weight: 0.65 },
    { phrase: 'አልበሳህ', weight: 0.55 },
    { phrase: 'አልበሻት', weight: 0.55 },
    { phrase: 'ራሷ ጥፋት', weight: 0.6 },
    { phrase: 'raswa tafat', weight: 0.55 },
  ],
  'Sexual Harassment': [
    { phrase: 'send pics', weight: 0.7 },
    { phrase: 'send nudes', weight: 0.8 },
    { phrase: 'send me nudes', weight: 0.85 },
    { phrase: 'show me your body', weight: 0.8 },
    { phrase: 'sleep with me', weight: 0.8 },
    { phrase: 'sexual pictures', weight: 0.75 },
    { phrase: 'i keep messaging you', weight: 0.55 },
    { phrase: 'ስእሊ ላኪ', weight: 0.65 },
    { phrase: 'sili laki', weight: 0.6 },
  ],
  'Harmful Gender Stereotypes': [
    { phrase: 'a woman’s place', weight: 0.6 },
    { phrase: "a woman's place", weight: 0.6 },
    { phrase: 'in the kitchen', weight: 0.6 },
    { phrase: 'make me a sandwich', weight: 0.55 },
    { phrase: 'females can’t', weight: 0.55 },
    { phrase: "females can't", weight: 0.55 },
    { phrase: 'no woman can', weight: 0.5 },
    { phrase: 'women should stay', weight: 0.55 },
    { phrase: 'ሴቶች ወጥ ቤት', weight: 0.5 },
    { phrase: 'ወንድ ብቻ', weight: 0.45 },
    { phrase: 'ሴቶች ማድረግ አይችሉም', weight: 0.55 },
  ],
};

const CATEGORY_ORDER: BehaviorType[] = [
  'Threats',
  'Sexual Harassment',
  'Gender-Based Harassment',
  'Misogyny',
  'Victim-Blaming',
  'Harmful Gender Stereotypes',
];

export interface Analysis {
  score: number;
  confidence: number;
  categories: BehaviorType[];
  severity: SeverityLevel;
  outcome: ClassificationOutcome;
  language: DetectedLanguage;
  requiresHumanReview: boolean;
  matches: string[];
}

const TRANSLITERATED_AMHARIC = [
  'gidilalehu',
  'ategfalehu',
  'sili laki',
  'adrashash',
  'gamed',
  'dayeb',
  'raswa tafat',
];

function detectLanguage(raw: string): DetectedLanguage {
  const hasEthiopic = /[\u1200-\u137F]/.test(raw);
  const hasLatin = /[a-z]/i.test(raw);
  const lower = raw.toLowerCase();
  const hasTransliterated = TRANSLITERATED_AMHARIC.some((token) => lower.includes(token));
  if (hasEthiopic && hasLatin) return 'mixed';
  if (hasEthiopic) return 'amharic';
  if (hasLatin && hasTransliterated) return 'mixed';
  if (hasLatin) return 'english';
  return 'unknown';
}

function classifyOutcome(score: number): ClassificationOutcome {
  if (score >= 0.65) return 'potentially_harmful';
  if (score >= 0.4) return 'needs_review';
  return 'not_identified';
}

function classifySeverity(
  score: number,
  categories: BehaviorType[],
): SeverityLevel {
  if (score <= 0) return 'none';
  if (categories.includes('Threats')) {
    return score >= 0.7 ? 'high' : 'medium';
  }
  if (score >= 0.85) return 'high';
  if (
    categories.includes('Gender-Based Harassment') ||
    categories.includes('Sexual Harassment') ||
    categories.includes('Victim-Blaming')
  ) {
    return score >= 0.45 ? 'medium' : 'low';
  }
  return score >= 0.55 ? 'medium' : 'low';
}

export function analyzeText(raw: string): Analysis {
  const text = raw.toLowerCase();
  const language = detectLanguage(raw);
  const found: { category: BehaviorType; weight: number; phrase: string }[] = [];

  for (const category of CATEGORY_ORDER) {
    for (const entry of LEXICON[category]) {
      if (text.includes(entry.phrase)) {
        found.push({ category, weight: entry.weight, phrase: entry.phrase });
      }
    }
  }

  if (found.length === 0) {
    return {
      score: 0,
      confidence: 0,
      categories: [],
      severity: 'none',
      outcome: 'not_identified',
      language,
      requiresHumanReview: false,
      matches: [],
    };
  }

  const strong = found.reduce((max, f) => Math.max(max, f.weight), 0);
  const average = found.reduce((sum, f) => sum + f.weight, 0) / found.length;
  const multiSignal = Math.min(0.12, (found.length - 1) * 0.04);
  const exclamations = Math.min(0.12, (raw.match(/!/g)?.length ?? 0) * 0.04);
  const shouting =
    raw.length > 12 && raw.replace(/[^A-Z]/g, '').length / raw.length > 0.6 ? 0.08 : 0;
  const score = Math.round(
    Math.min(1, Math.max(strong, average) + multiSignal + exclamations + shouting) *
      100,
  ) / 100;

  const categories = CATEGORY_ORDER.filter((c) => found.some((f) => f.category === c));
  const matches = Array.from(new Set(found.map((f) => f.phrase)));
  const outcome = classifyOutcome(score);
  const severity = classifySeverity(score, categories);

  return {
    score,
    confidence: score,
    categories,
    severity,
    outcome,
    language,
    requiresHumanReview: categories.includes('Threats') || outcome === 'needs_review',
    matches,
  };
}

export function topCategory(analysis: Analysis): BehaviorType | null {
  return analysis.categories[0] ?? null;
}

export function outcomeLabel(outcome: ClassificationOutcome): string {
  switch (outcome) {
    case 'potentially_harmful':
      return 'Potentially harmful';
    case 'needs_review':
      return 'Needs review';
    default:
      return 'Not identified as harmful';
  }
}

export function severityLabel(severity: SeverityLevel): string {
  switch (severity) {
    case 'high':
      return 'High urgency';
    case 'medium':
      return 'Medium urgency';
    case 'low':
      return 'Low urgency';
    default:
      return 'No severity';
  }
}

export function languageLabel(language: DetectedLanguage): string {
  switch (language) {
    case 'amharic':
      return 'Amharic';
    case 'english':
      return 'English';
    case 'mixed':
      return 'Mixed language';
    default:
      return 'Language not detected';
  }
}
