export type ActionRecommendation = 
  | 'SCALE'
  | 'MAINTAIN'
  | 'TEST'
  | 'RENEW_CREATIVE'
  | 'PAUSE'
  | 'REVIEW_LANDING_PAGE'
  | 'REVIEW_OFFER'
  | 'REVIEW_AUDIENCE'
  | 'MONITOR'
  | 'INSUFFICIENT_DATA';

export type CreativeStatus = 
  | 'TOP_PERFORMER'
  | 'GOOD'
  | 'STABLE'
  | 'ATTENTION'
  | 'UNDERPERFORMING'
  | 'PAUSE_CANDIDATE'
  | 'INSUFFICIENT_DATA';

export type HealthStatus = 'EXCELLENT' | 'GOOD' | 'ATTENTION' | 'POOR' | 'CRITICAL';

export interface MetaRawRow {
  [key: string]: any;
}

export interface MetaNormalizedRow {
  id?: string;
  campaign_name: string;
  adset_name: string;
  ad_name: string;
  spend: number;
  impressions: number;
  reach: number;
  link_clicks: number;
  outbound_clicks?: number;
  ctr: number; // percentage (e.g. 1.85)
  cpc: number;
  cpm: number;
  frequency: number;
  results: number;
  leads: number;
  cpl: number;
  purchases: number;
  cpa: number;
  revenue: number;
  roas: number;
  landing_page_views: number;
  date?: string;
  
  // Video Retention Metrics (Meta Ads Export)
  video_plays?: number;
  video_3s_plays?: number;
  thruplays?: number;
  video_p25?: number;
  video_p50?: number;
  video_p75?: number;
  video_p95?: number;
  video_p100?: number;
  video_avg_watch_time?: number;

  // Raw Data Preservation & Transformation Audit
  raw_data?: Record<string, string>;
  raw_spend_str?: string;
  source_spend?: number;
}

export interface MetricSummary {
  spend: number;
  impressions: number;
  reach: number;
  frequency: number;
  link_clicks: number;
  ctr: number;
  cpc: number;
  cpm: number;
  results: number;
  leads: number;
  cpl: number;
  purchases: number;
  cpa: number;
  revenue: number;
  roas: number;
  landing_page_views: number;
  landing_page_conversion_rate: number;
}

export interface EntityMetrics extends MetricSummary {
  id: string;
  name: string;
  campaign_name?: string;
  adset_name?: string;
  score: number;
  status: CreativeStatus | HealthStatus;
  recommended_action: ActionRecommendation;
  reason: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface FunnelStage {
  stage: string;
  label: string;
  count: number;
  conversionFromPrev: number; // %
  dropoffFromPrev: number; // %
  isBottleneck?: boolean;
}

export interface HealthScore {
  overallScore: number; // 0-100
  status: HealthStatus;
  components: {
    creativeScore: number;
    costScore: number;
    trafficScore: number;
    conversionScore: number;
    consistencyScore: number;
  };
  mainProblem: string;
  mainOpportunity: string;
  priorityAction: string;
}

export interface UserBenchmarks {
  targetCpl: number;
  targetCpa: number;
  targetCtr: number;
  targetCpc: number;
  targetRoas: number;
  targetCpm: number;
  targetConversionRate: number;
}

export interface ValidationFieldReport {
  field_name: string;
  field_label: string;
  source_value: number;
  processed_value: number;
  absolute_difference: number;
  percentage_difference: number;
  status: 'PASS' | 'WARNING' | 'FAIL';
  formatted_source: string;
  formatted_processed: string;
  message?: string;
}

export interface ImportAuditLog {
  filename: string;
  file_size_bytes: number;
  upload_timestamp: string;
  encoding: string;
  delimiter: string;
  row_count_original: number;
  row_count_processed: number;
  row_count_discarded: number;
  column_mapping: Record<string, string>;
  currency: string;
  parsing_rules: string[];
  validation_status: 'PASS' | 'WARNING' | 'FAIL';
  validation_errors: string[];
  source_total_spend: number;
  processed_total_spend: number;
  difference: number;
}

export type MetricRecognitionStatus = 'RECOGNIZED' | 'UNRECOGNIZED' | 'INVALID_VALUE' | 'MISSING';

export interface HeaderMappingRecord {
  originalHeader: string;
  normalizedHeader: string;
  canonicalMetric: string | null;
  matchType: 'EXACT' | 'PATTERN' | 'UNMAPPED' | 'MISSING';
  status: MetricRecognitionStatus;
  sampleValue?: string | number | null;
  warning?: string;
}

export interface ImportDiagnostic {
  totalHeaders: number;
  recognizedHeaders: number;
  unrecognizedHeaders: string[];
  recognizedVideoMetrics: string[];
  missingVideoMetrics: string[];
  invalidNumericValues: number;
  parserWarnings: string[];
  normalizationWarnings: string[];
  headerAuditCatalog: HeaderMappingRecord[];
  videoDetectionSummary: {
    status: 'FULL' | 'PARTIAL' | 'NONE';
    detectedCount: number;
    totalExpected: number;
    message: string;
  };
}

export interface ImportValidationReport {
  status: 'PASS' | 'WARNING' | 'FAIL';
  source_total_spend: number;
  processed_total_spend: number;
  spend_difference: number;
  field_reports: ValidationFieldReport[];
  validation_messages: string[];
  audit_log: ImportAuditLog;
}

export interface ColumnMappingResult {
  detectedColumns: { [original: string]: string };
  missingRequired: string[];
  missingOptional: string[];
  qualityScore: number; // 0-100%
  totalRowsParsed: number;
  sampleRows: MetaNormalizedRow[];
  validationReport?: ImportValidationReport;
  diagnostic?: ImportDiagnostic;
}

export interface StrategicRecommendation {
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  action: ActionRecommendation;
  title: string;
  targetEntity: string;
  reason: string;
  expectedOutcome: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface AIAnalysisReport {
  executiveSummary: string;
  whatIsWorking: string[];
  whatIsNotWorking: string[];
  mainBottleneck: string;
  bestCampaigns: string[];
  worstCampaigns: string[];
  bestCreatives: string[];
  worstCreatives: string[];
  priorityActions: StrategicRecommendation[];
  creativeHookIdeas: string[];
  riskWarnings: string[];
  generatedAt: string;
}

export interface SavedReport {
  id: string;
  filename: string;
  uploadedAt: string;
  periodStart?: string;
  periodEnd?: string;
  totalSpend: number;
  dataQualityScore: number;
  rowCount: number;
  normalizedData: MetaNormalizedRow[];
  healthScore: HealthScore;
  aiReport?: AIAnalysisReport;
  diagnostic?: ImportDiagnostic;
}

// ==========================================
// VIDEO RETENTION TYPES & INTERFACES
// ==========================================

export type DropOffStepKey = '0_25' | '25_50' | '50_75' | '75_95' | '95_100' | 'NONE';

export type MacroBottleneckStage = 
  | 'gargalo_no_comeco' 
  | 'gargalo_no_meio' 
  | 'gargalo_no_fim' 
  | 'retencao_consistente' 
  | 'dados_insuficientes' 
  | 'dados_inconsistentes';

export type DataQualityStatus = 'VALID' | 'PARTIAL' | 'INSUFFICIENT' | 'INCONSISTENT';

export interface RetentionStepDetail {
  absDrop: number;
  pctDropFromPrev: number; // percentage loss relative to previous step, e.g. 42.8%
  retentionPctOfBase: number; // percentage remaining relative to base, e.g. 70%
  isAvailable: boolean;
}

export interface CreativeRetentionMetrics {
  id: string;
  ad_name: string;
  campaign_name: string;
  adset_name: string;
  spend: number;
  impressions: number;
  ctr: number;
  cpc: number;
  cpl: number;
  leads: number;
  status: CreativeStatus | HealthStatus | string;
  
  // Video Metrics Absolutes
  video_plays: number;
  video_3s_plays: number;
  thruplays: number;
  video_p25: number;
  video_p50: number;
  video_p75: number;
  video_p95: number;
  video_p100: number;

  // Base Used
  baseDenominatorKey: string;
  baseDenominatorLabel: string;
  baseCount: number;
  hasStartMetric: boolean;

  // Retention Rates (% of Base)
  retentionStartPct: number;
  retention25Pct: number;
  retention50Pct: number;
  retention75Pct: number;
  retention95Pct: number;
  retention100Pct: number;

  // Step-by-Step Drop-Off Details
  stepDropOffs: {
    step0to25: RetentionStepDetail;
    step25to50: RetentionStepDetail;
    step50to75: RetentionStepDetail;
    step75to95: RetentionStepDetail;
    step95to100: RetentionStepDetail;
  };

  // Major Leak / Drop Point
  biggestDropStep: DropOffStepKey;
  biggestDropLabel: string; // e.g., "25% → 50%" or "75% → 95%"
  biggestDropPct: number; // e.g., 42.8%
  biggestDropAbs: number; // absolute count lost in interval
  
  // Bottleneck Classification & Data Quality
  macroBottleneckStage: MacroBottleneckStage;
  macroBottleneckLabel: string; // e.g. "Gargalo no Começo (Hook / Abertura)"
  dataQualityStatus: DataQualityStatus;
  dataQualityMessage?: string;

  // Volume Confidence Rating
  confidenceLevel: 'INSUFFICIENT' | 'INITIAL' | 'MODERATE' | 'CONSISTENT';
  confidenceLabel: string; // e.g., "Sinal Consistente (12.4k reproduções)"

  // Behavioral Quadrant & Hypotheses
  behavioralSignal: string;
  creativeElementToInvestigate: string;
  dropHypothesis: string;
  practicalRecommendation: string;
  nextTestSuggestion: string;

  completionRate: number;
  hasVideoData: boolean;
}

export interface AccountRetentionFunnel {
  hasVideoData: boolean;
  totalCreativesWithVideo: number;
  totalBaseCount: number;
  baseLabel: string;
  hasStartMetric: boolean;
  totalStart: number;
  totalP25: number;
  totalP50: number;
  totalP75: number;
  totalP95: number;
  totalP100: number;
  retentionStartPct: number;
  retention25Pct: number;
  retention50Pct: number;
  retention75Pct: number;
  retention95Pct: number;
  retention100Pct: number;
  
  stepDropOffs: {
    step0to25: RetentionStepDetail;
    step25to50: RetentionStepDetail;
    step50to75: RetentionStepDetail;
    step75to95: RetentionStepDetail;
    step95to100: RetentionStepDetail;
  };

  biggestDropStep: DropOffStepKey;
  biggestDropLabel: string;
  biggestDropMagnitudePct: number;
  macroBottleneckStage: MacroBottleneckStage;
  dataQualityStatus: DataQualityStatus;
  
  overallHypothesis: string;
  overallRecommendation: string;
  suggestedNextTest: string;
  creativeElementToInvestigate: string;
}

// ----------------------------------------------------
// MONTHLY HISTORICAL ANALYSIS TYPES & DATA MODELS
// ----------------------------------------------------

export type CoverageStatus = 'complete_month' | 'partial_month' | 'manually_confirmed' | 'invalid';
export type ProcessingStatus = 'processing' | 'ready' | 'failed' | 'replaced' | 'archived';
export type HistoryDataQualityStatus = 'valid' | 'partial_metrics' | 'insufficient_data' | 'inconsistent_data';
export type PeriodDetectionSource = 'ROW_DATES' | 'REPORT_COLUMNS' | 'RAW_METADATA' | 'MANUAL_SELECTION';

export interface PeriodDetectionResult {
  month: number; // 1 to 12
  year: number; // e.g. 2026
  monthLabel: string; // e.g. "Julho de 2026"
  startDate: string; // "2026-07-01"
  endDate: string; // "2026-07-31"
  coverageStatus: CoverageStatus;
  source: PeriodDetectionSource;
  isMultipleMonths: boolean;
  detectedMonthsList?: string[];
  daysCount: number;
  daysInMonth: number;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW' | 'MANUAL';
  message?: string;
}

export interface MonthlyHistoricalItemMeta {
  id: string; // e.g. "month_2026_07" or UUID
  workspace_or_owner_id?: string;
  month: number; // 1 to 12
  year: number; // 2026
  month_label: string; // "Julho de 2026"
  period_start: string; // "2026-07-01"
  period_end: string; // "2026-07-31"
  timezone: string; // "America/Sao_Paulo"
  coverage_status: CoverageStatus;
  period_detection_source: PeriodDetectionSource;
  original_file_name: string;
  file_type: 'csv' | 'xlsx' | 'xls';
  file_checksum: string;
  file_size_bytes?: number;
  imported_at: string; // ISO 8601
  imported_by?: string;
  processing_status: ProcessingStatus;
  data_quality_status: HistoryDataQualityStatus;
  
  // High-level cached metrics for instantaneous list rendering
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  roas: number;
  rowCount: number;
  healthScoreNumber: number;
  created_at: string;
  updated_at: string;
}

export interface MonthlyAnalysisHistoryRecord extends MonthlyHistoricalItemMeta {
  normalized_dataset_reference?: string;
  
  // Full Normalized Dataset & Snapshots
  normalizedRows: MetaNormalizedRow[];
  summarySnapshot: MetricSummary;
  healthScoreSnapshot: HealthScore;
  aiReportSnapshot: AIAnalysisReport | null;
  validationReportSnapshot: ImportValidationReport;
  importDiagnosticSnapshot?: ImportDiagnostic;
  benchmarksApplied: UserBenchmarks;
  
  parser_version: string;
  analysis_engine_version: string;
}

// ==========================================
// MONTHLY PERFORMANCE COMPARISON CONTRACT
// ==========================================

export type MetricSemantic = 'HIGHER_BETTER' | 'LOWER_BETTER' | 'CONTEXTUAL_NEUTRAL';

export type ComparisonDeltaStatus = 'improved' | 'declined' | 'stable' | 'inconclusive' | 'no_base';

export interface MetricDelta {
  key: string;
  label: string;
  primaryValue: number | null;
  referenceValue: number | null;
  absoluteDiff: number | null;
  percentageChange: number | null; // relative %
  percentagePointDiff: number | null; // p.p. for rates
  status: ComparisonDeltaStatus;
  semantic: MetricSemantic;
  isRate: boolean;
  formatType: 'currency' | 'integer' | 'decimal' | 'percentage' | 'multiplier';
  tooltipFormula?: string;
  limitationNote?: string;
}

export type EntityPresenceStatus = 
  | 'present_in_both' 
  | 'new_in_primary' 
  | 'only_in_reference' 
  | 'insufficient_identity';

export interface CampaignComparisonItem {
  id: string;
  name: string;
  presenceStatus: EntityPresenceStatus;
  primarySpend: number;
  referenceSpend: number;
  spendDelta: number;
  spendDeltaPct: number | null;
  
  primaryLeads: number;
  referenceLeads: number;
  leadsDelta: number;
  leadsDeltaPct: number | null;
  
  primaryCpl: number | null;
  referenceCpl: number | null;
  cplDelta: number | null;
  cplDeltaPct: number | null;
  
  primaryCtr: number | null;
  referenceCtr: number | null;
  ctrDeltaPP: number | null;

  primaryRoas: number | null;
  referenceRoas: number | null;
  roasDelta: number | null;

  shareOfPrimarySpend: number;
  shareOfPrimaryLeads: number;
  shareOfLeadDelta: number | null; // % of total lead increase/decrease
  
  efficiencyTrend: 'improved' | 'declined' | 'stable' | 'new' | 'paused';
  diagnosis: string;
  recommendation: string;
  confidence: 'high' | 'moderate' | 'low';
}

export interface CreativeComparisonItem {
  id: string;
  name: string;
  campaignName: string;
  presenceStatus: EntityPresenceStatus;
  
  primarySpend: number;
  referenceSpend: number;
  spendDelta: number;
  
  primaryClicks: number;
  referenceClicks: number;
  
  primaryCtr: number | null;
  referenceCtr: number | null;
  ctrDeltaPP: number | null;
  
  primaryCpc: number | null;
  referenceCpc: number | null;
  cpcDelta: number | null;

  primaryLeads: number;
  referenceLeads: number;
  leadsDelta: number;

  primaryCpl: number | null;
  referenceCpl: number | null;
  cplDelta: number | null;

  primaryFrequency: number | null;
  referenceFrequency: number | null;
  frequencyDelta: number | null;

  // Video Metrics if available
  primaryVideoPlays?: number;
  referenceVideoPlays?: number;
  primaryRetention50?: number;
  referenceRetention50?: number;
  retention50DeltaPP?: number | null;

  possibleFatigue: boolean;
  fatigueSignals: string[];
  classification: 'improved' | 'declined' | 'stable' | 'new' | 'paused' | 'possible_fatigue' | 'insufficient_data';
  confidence: 'high' | 'moderate' | 'low';
  recommendedAction: string;
}

export interface VideoRetentionCheckpointComparison {
  checkpoint: string;
  checkpointKey: 'video_plays' | 'video_p25' | 'video_p50' | 'video_p75' | 'video_p95' | 'video_p100';
  primaryRate: number | null;
  referenceRate: number | null;
  deltaPP: number | null;
  primaryVolume: number;
  referenceVolume: number;
}

export interface VideoRetentionComparisonSummary {
  hasVideoData: boolean;
  checkpoints: VideoRetentionCheckpointComparison[];
  biggestGainInterval: string | null;
  biggestDropInterval: string | null;
  completionRateDeltaPP: number | null;
  primaryCompletionRate: number | null;
  referenceCompletionRate: number | null;
  confidence: 'high' | 'moderate' | 'low' | 'insufficient';
  observation: string;
}

export interface PrioritizedActionItem {
  id: string;
  targetType: 'CAMPAIGN' | 'CREATIVE' | 'BUDGET' | 'FUNNEL';
  targetName: string;
  classification: 
    | 'SCALE' 
    | 'MAINTAIN' 
    | 'CREATE_VARIATION' 
    | 'INVESTIGATE' 
    | 'REDUCE' 
    | 'PAUSE' 
    | 'RENEW_CREATIVE' 
    | 'IMPROVE_RETENTION' 
    | 'MONITOR';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  evidence: string;
  interpretation: string;
  recommendedAction: string;
  confidence: 'high' | 'moderate' | 'low' | 'insufficient';
  limitations: string | null;
}

export interface ComparisonExecutiveSummary {
  overallSentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | 'MIXED';
  headline: string;
  narrative: string;
  mainImprovements: string[];
  mainDeclines: string[];
  stableMetrics: string[];
  keyDrivers: string[];
  retentionHighlights: string[];
  risksAndLimitations: string[];
  priorities: string[];
}

export interface MonthlyComparisonResult {
  primaryHistoryId: string;
  referenceHistoryId: string;
  primaryMonthLabel: string;
  referenceMonthLabel: string;
  primaryPeriodStart: string;
  primaryPeriodEnd: string;
  referencePeriodStart: string;
  referencePeriodEnd: string;
  primaryCoverageStatus: CoverageStatus;
  referenceCoverageStatus: CoverageStatus;
  
  isAsymmetricPeriod: boolean;
  primaryDays: number;
  referenceDays: number;
  
  dailyPacing: {
    primarySpendPerDay: number;
    referenceSpendPerDay: number;
    spendPerDayDelta: number;
    primaryLeadsPerDay: number;
    referenceLeadsPerDay: number;
    leadsPerDayDelta: number;
    primaryClicksPerDay: number;
    referenceClicksPerDay: number;
  };
  
  kpiDeltas: Record<string, MetricDelta>;
  campaignComparisons: CampaignComparisonItem[];
  creativeComparisons: CreativeComparisonItem[];
  videoRetention: VideoRetentionComparisonSummary;
  executiveSummary: ComparisonExecutiveSummary;
  actions: PrioritizedActionItem[];
  confidenceLevel: 'high' | 'moderate' | 'low' | 'insufficient';
  versionCompatibility: {
    compatible: boolean;
    notes: string;
  };
}


