export type CapabilityKey =
  | 'reasoning' | 'coding' | 'creativeWriting' | 'math'
  | 'multilingual' | 'vision' | 'speed' | 'instruction';

export type Capabilities = Record<CapabilityKey, number>;

export type LifecycleStatus = 'legacy' | 'deprecated' | 'retired';

export interface Lifecycle {
  status: LifecycleStatus;
  /** YYYY-MM-DD: scheduled (deprecated) or actual (retired). Omitted for legacy. */
  retiresOn?: string;
  /** `id` of another model in llmModels. */
  replacement?: string;
  source: string;
}

export interface LlmModel {
  id: string;
  name: string;
  provider: string;
  providerColor: string;
  icon: string;
  releaseDate: string;
  description: string;
  bestUseCase: string;
  docsUrl: string;
  contextWindow: number;
  maxOutput: number;
  parameters: string;
  openSource: boolean;
  multimodal: boolean;
  pricingTier: string;
  inputCost: number;
  outputCost: number;
  category: string;
  capabilities: Capabilities;
  strengths: string[];
  limitations: string[];
  isNew?: boolean;
  lifecycle?: Lifecycle;
}

export type FlagCode = 'H' | 'S' | 'C' | 'P' | 'R' | 'X';
export type GradeLetter = 'A' | 'B' | 'C' | 'D';

export interface Rate {
  modelId: string;
  label: string;
  sourceUrl: string;
  calculatorEnabledByDefault: boolean;
  input?: number | null;
  output?: number | null;
  cachedInput?: number | null;
  effectiveFrom?: string;
  effectiveTo?: string;
  scope?: string;
  inputTokensMinInclusive?: number;
  inputTokensMinExclusive?: number;
  inputTokensMaxInclusive?: number;
  inputTokensMaxExclusive?: number;
}

export interface FrontierProvider {
  id: string;
  title: string;
  intro: string;
  simple: string;
  technical: string;
  familySource: string[];
  models: { name: string; modelId: string; cardCopy: string; contextTokens?: number | null; sourceUrl: string; verifiedOn: string }[];
  ways: string[][];
  picker: string[][];
  pickerNote: string;
  rates: Rate[];
  costCopy: string;
  benchmarkCopy: string;
  pattern: string;
  access: string;
  accessSource: string[];
  missions: string[][];
  quiz: { question: string; options: string[]; correctIndex: number; explanation: string }[];
  whatsNew: string;
  newsSource: string[];
}

export interface FrontierShared {
  costPresets: { name: string; inputTokens: number; outputTokens: number; requestsPerDay: number }[];
  costFormula: string;
  pricingDisclaimer: string;
  unknownPriceLabel: string;
  benchmarkIntro: string;
  benchmarkEmptyState: string;
  benchmarkFields: string[];
}

export interface FrontierPack {
  checkedOn: string;
  sources: Record<string, string>;
  shared: FrontierShared;
  providers: FrontierProvider[];
}

// The daily job rewrites these two JSON files. Declaring their shapes keeps an empty
// list from being inferred as never[] and failing the build.
export interface NewsData {
  updatedAt: string | null;
  from: string | null;
  to: string | null;
  outlets: { domain: string; name: string; count: number; error: string | null }[];
  /** Written by Tavily from the past week's coverage. Absent until the first run that returns one. */
  summary?: { text: string; generatedAt: string; sources: { title: string; url: string; outlet: string }[] } | null;
  articles: {
    outlet: string;
    domain: string;
    title: string;
    url: string;
    publishedAt: string;
    description?: string | null;
    author?: string | null;
  }[];
}

export interface CmEvent {
  title: string;
  start: string;
  allDay: boolean;
  city: string | null;
  address: string | null;
  url: string;
}

export interface EventsData {
  updatedAt: string | null;
  daysAhead: number;
  calendars: Record<string, { events: CmEvent[]; error: string | null } | undefined>;
}

export interface WhatsNewEntry {
  date: string;
  area: string;
  text: string;
}
