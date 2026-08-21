import {
  MonthlyAnalysisHistoryRecord,
  MonthlyComparisonResult,
  MetricDelta,
  MetricSemantic,
  CampaignComparisonItem,
  CreativeComparisonItem,
  VideoRetentionComparisonSummary,
  VideoRetentionCheckpointComparison,
  PrioritizedActionItem,
  ComparisonExecutiveSummary,
  MetaNormalizedRow
} from '../types';
import { calculateMetricSummary, groupRowsByEntity } from './calculator';

/**
 * Calculates number of calendar days between two ISO date strings (inclusive)
 */
export function calculateDateDays(startStr: string, endStr: string): number {
  if (!startStr || !endStr) return 30;
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 30;
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, diffDays);
}

/**
 * Evaluates semantic status of a metric delta
 */
export function evaluateDeltaStatus(
  delta: number,
  semantic: MetricSemantic,
  hasRef: boolean
): 'improved' | 'declined' | 'stable' | 'inconclusive' | 'no_base' {
  if (!hasRef) return 'no_base';
  if (Math.abs(delta) < 0.0001) return 'stable';

  if (semantic === 'HIGHER_BETTER') {
    return delta > 0 ? 'improved' : 'declined';
  }
  if (semantic === 'LOWER_BETTER') {
    return delta < 0 ? 'improved' : 'declined';
  }
  return 'inconclusive'; // CONTEXTUAL_NEUTRAL
}

/**
 * Compares two scalar metric values and produces a structured MetricDelta
 */
export function buildMetricDelta(
  key: string,
  label: string,
  primaryVal: number | null | undefined,
  referenceVal: number | null | undefined,
  semantic: MetricSemantic,
  isRate: boolean,
  formatType: 'currency' | 'integer' | 'decimal' | 'percentage' | 'multiplier',
  tooltipFormula?: string
): MetricDelta {
  const p = primaryVal !== null && primaryVal !== undefined && !isNaN(primaryVal) ? primaryVal : null;
  const r = referenceVal !== null && referenceVal !== undefined && !isNaN(referenceVal) ? referenceVal : null;

  if (p === null && r === null) {
    return {
      key,
      label,
      primaryValue: null,
      referenceValue: null,
      absoluteDiff: null,
      percentageChange: null,
      percentagePointDiff: null,
      status: 'no_base',
      semantic,
      isRate,
      formatType,
      tooltipFormula,
      limitationNote: 'Métrica ausente em ambos os períodos'
    };
  }

  if (r === null || r === undefined) {
    return {
      key,
      label,
      primaryValue: p,
      referenceValue: null,
      absoluteDiff: null,
      percentageChange: null,
      percentagePointDiff: null,
      status: 'no_base',
      semantic,
      isRate,
      formatType,
      tooltipFormula,
      limitationNote: 'Sem registro no período de referência'
    };
  }

  const pVal = p ?? 0;
  const rVal = r;

  const absoluteDiff = pVal - rVal;
  
  // Relative % change: (primary - ref) / abs(ref) * 100
  let percentageChange: number | null = null;
  if (Math.abs(rVal) > 0.000001) {
    percentageChange = (absoluteDiff / Math.abs(rVal)) * 100;
  }

  // Percentage point difference for rates (CTR, Conv Rate, Retention, etc.)
  const percentagePointDiff = isRate ? absoluteDiff : null;

  const status = evaluateDeltaStatus(isRate ? (percentagePointDiff ?? 0) : absoluteDiff, semantic, true);

  return {
    key,
    label,
    primaryValue: p,
    referenceValue: r,
    absoluteDiff,
    percentageChange,
    percentagePointDiff,
    status,
    semantic,
    isRate,
    formatType,
    tooltipFormula
  };
}

/**
 * Compares campaign performances across primary and reference periods
 */
export function compareCampaigns(
  primaryRows: MetaNormalizedRow[],
  referenceRows: MetaNormalizedRow[],
  primarySpendTotal: number,
  referenceSpendTotal: number,
  primaryLeadsTotal: number,
  referenceLeadsTotal: number
): CampaignComparisonItem[] {
  const primaryGroups = groupRowsByEntity(primaryRows, 'campaign_name');
  const referenceGroups = groupRowsByEntity(referenceRows, 'campaign_name');

  const allCampaignNames = Array.from(new Set([
    ...Array.from(primaryGroups.keys()),
    ...Array.from(referenceGroups.keys())
  ])).filter(name => name && name !== 'N/A');

  const totalLeadDelta = primaryLeadsTotal - referenceLeadsTotal;

  const items: CampaignComparisonItem[] = allCampaignNames.map(name => {
    const pRows = primaryGroups.get(name) || [];
    const rRows = referenceGroups.get(name) || [];

    const pSummary = calculateMetricSummary(pRows);
    const rSummary = calculateMetricSummary(rRows);

    const hasP = pRows.length > 0 && pSummary.spend > 0;
    const hasR = rRows.length > 0 && rSummary.spend > 0;

    let presenceStatus: CampaignComparisonItem['presenceStatus'] = 'insufficient_identity';
    if (hasP && hasR) presenceStatus = 'present_in_both';
    else if (hasP && !hasR) presenceStatus = 'new_in_primary';
    else if (!hasP && hasR) presenceStatus = 'only_in_reference';

    const pSpend = pSummary.spend;
    const rSpend = rSummary.spend;
    const spendDelta = pSpend - rSpend;
    const spendDeltaPct = rSpend > 0 ? ((pSpend - rSpend) / rSpend) * 100 : null;

    const pLeads = pSummary.leads;
    const rLeads = rSummary.leads;
    const leadsDelta = pLeads - rLeads;
    const leadsDeltaPct = rLeads > 0 ? ((pLeads - rLeads) / rLeads) * 100 : null;

    const pCpl = pLeads > 0 ? pSpend / pLeads : null;
    const rCpl = rLeads > 0 ? rSpend / rLeads : null;
    const cplDelta = (pCpl !== null && rCpl !== null) ? (pCpl - rCpl) : null;
    const cplDeltaPct = (pCpl !== null && rCpl !== null && rCpl > 0) ? ((pCpl - rCpl) / rCpl) * 100 : null;

    const pCtr = pSummary.ctr;
    const rCtr = rSummary.ctr;
    const ctrDeltaPP = (hasP && hasR) ? pCtr - rCtr : null;

    const pRoas = pSummary.roas;
    const rRoas = rSummary.roas;
    const roasDelta = (hasP && hasR) ? pRoas - rRoas : null;

    const shareOfPrimarySpend = primarySpendTotal > 0 ? (pSpend / primarySpendTotal) * 100 : 0;
    const shareOfPrimaryLeads = primaryLeadsTotal > 0 ? (pLeads / primaryLeadsTotal) * 100 : 0;

    let shareOfLeadDelta: number | null = null;
    if (Math.abs(totalLeadDelta) > 0 && presenceStatus === 'present_in_both') {
      shareOfLeadDelta = (leadsDelta / totalLeadDelta) * 100;
    }

    // Determine efficiency trend
    let efficiencyTrend: CampaignComparisonItem['efficiencyTrend'] = 'stable';
    if (presenceStatus === 'new_in_primary') {
      efficiencyTrend = 'new';
    } else if (presenceStatus === 'only_in_reference') {
      efficiencyTrend = 'paused';
    } else if (cplDelta !== null) {
      if (cplDelta < -0.5 && (leadsDelta >= 0 || pLeads > 10)) {
        efficiencyTrend = 'improved';
      } else if (cplDelta > 0.5) {
        efficiencyTrend = 'declined';
      }
    }

    // Formulate objective analytical diagnosis
    let diagnosis = '';
    let recommendation = '';

    if (presenceStatus === 'new_in_primary') {
      diagnosis = `Campanha iniciada no período principal com investimento de R$ ${pSpend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} gerando ${pLeads} leads.`;
      recommendation = pCpl && pCpl < 35 ? 'Manter e acompanhar maturação do público.' : 'Monitorar custos de aquisição nos primeiros 14 dias.';
    } else if (presenceStatus === 'only_in_reference') {
      diagnosis = `Campanha veiculada no período de referência (R$ ${rSpend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}) e sem veiculação no período principal.`;
      recommendation = 'Avaliar se o encerramento transferiu o volume para outras frentes.';
    } else {
      const cplText = cplDelta !== null 
        ? (cplDelta <= 0 ? `redução de R$ ${Math.abs(cplDelta).toFixed(2)} no CPL` : `aumento de R$ ${cplDelta.toFixed(2)} no CPL`)
        : 'sem conversões comparáveis';
      diagnosis = `Variação de ${leadsDelta >= 0 ? '+' : ''}${leadsDelta} leads com ${cplText}. Participação de ${shareOfPrimaryLeads.toFixed(1)}% dos leads do mês.`;
      
      if (cplDelta !== null && cplDelta < 0 && leadsDelta > 0) {
        recommendation = 'Candidata para escala gradual (+15% a 20% no orçamento).';
      } else if (cplDelta !== null && cplDelta > 5 && leadsDelta < 0) {
        recommendation = 'Investigar fadiga de criativos ou revisar público-alvo.';
      } else {
        recommendation = 'Manter orçamento e acompanhar taxa de conversão.';
      }
    }

    const confidence: CampaignComparisonItem['confidence'] = (pSpend > 300 && rSpend > 300) 
      ? 'high' 
      : (pSpend > 100 || rSpend > 100) ? 'moderate' : 'low';

    return {
      id: `camp-${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      name,
      presenceStatus,
      primarySpend: pSpend,
      referenceSpend: rSpend,
      spendDelta,
      spendDeltaPct,
      primaryLeads: pLeads,
      referenceLeads: rLeads,
      leadsDelta,
      leadsDeltaPct,
      primaryCpl: pCpl,
      referenceCpl: rCpl,
      cplDelta,
      cplDeltaPct,
      primaryCtr: pCtr,
      referenceCtr: rCtr,
      ctrDeltaPP,
      primaryRoas: pRoas,
      referenceRoas: rRoas,
      roasDelta,
      shareOfPrimarySpend,
      shareOfPrimaryLeads,
      shareOfLeadDelta,
      efficiencyTrend,
      diagnosis,
      recommendation,
      confidence
    };
  });

  // Sort campaigns by primary spend descending
  return items.sort((a, b) => b.primarySpend - a.primarySpend);
}

/**
 * Compares creative performance and detects creative fatigue signals
 */
export function compareCreatives(
  primaryRows: MetaNormalizedRow[],
  referenceRows: MetaNormalizedRow[]
): CreativeComparisonItem[] {
  const primaryGroups = groupRowsByEntity(primaryRows, 'ad_name');
  const referenceGroups = groupRowsByEntity(referenceRows, 'ad_name');

  const allAdNames = Array.from(new Set([
    ...Array.from(primaryGroups.keys()),
    ...Array.from(referenceGroups.keys())
  ])).filter(name => name && name !== 'N/A');

  const items: CreativeComparisonItem[] = allAdNames.map(name => {
    const pRows = primaryGroups.get(name) || [];
    const rRows = referenceGroups.get(name) || [];

    const pSummary = calculateMetricSummary(pRows);
    const rSummary = calculateMetricSummary(rRows);

    const hasP = pRows.length > 0 && pSummary.spend > 0;
    const hasR = rRows.length > 0 && rSummary.spend > 0;

    let presenceStatus: CreativeComparisonItem['presenceStatus'] = 'insufficient_identity';
    if (hasP && hasR) presenceStatus = 'present_in_both';
    else if (hasP && !hasR) presenceStatus = 'new_in_primary';
    else if (!hasP && hasR) presenceStatus = 'only_in_reference';

    const pSpend = pSummary.spend;
    const rSpend = rSummary.spend;
    const spendDelta = pSpend - rSpend;

    const pClicks = pSummary.link_clicks;
    const rClicks = rSummary.link_clicks;

    const pCtr = pSummary.ctr;
    const rCtr = rSummary.ctr;
    const ctrDeltaPP = (hasP && hasR) ? pCtr - rCtr : null;

    const pCpc = pSummary.cpc;
    const rCpc = rSummary.cpc;
    const cpcDelta = (hasP && hasR && pCpc > 0 && rCpc > 0) ? pCpc - rCpc : null;

    const pLeads = pSummary.leads;
    const rLeads = rSummary.leads;
    const leadsDelta = pLeads - rLeads;

    const pCpl = pLeads > 0 ? pSpend / pLeads : null;
    const rCpl = rLeads > 0 ? rSpend / rLeads : null;
    const cplDelta = (pCpl !== null && rCpl !== null) ? pCpl - rCpl : null;

    const pFreq = pSummary.frequency;
    const rFreq = rSummary.frequency;
    const frequencyDelta = (hasP && hasR) ? pFreq - rFreq : null;

    // Video 50% retention if present in rows
    const pVPlays = pRows.reduce((acc, r) => acc + (r.video_plays || 0), 0);
    const rVPlays = rRows.reduce((acc, r) => acc + (r.video_plays || 0), 0);
    const pVP50 = pRows.reduce((acc, r) => acc + (r.video_p50 || 0), 0);
    const rVP50 = rRows.reduce((acc, r) => acc + (r.video_p50 || 0), 0);

    const pRet50 = pVPlays > 0 ? (pVP50 / pVPlays) * 100 : undefined;
    const rRet50 = rVPlays > 0 ? (rVP50 / rVPlays) * 100 : undefined;
    const retention50DeltaPP = (pRet50 !== undefined && rRet50 !== undefined) ? pRet50 - rRet50 : null;

    // Creative Fatigue Hypothesis Detection
    const fatigueSignals: string[] = [];
    if (presenceStatus === 'present_in_both') {
      if (frequencyDelta !== null && frequencyDelta > 0.3) {
        fatigueSignals.push(`Aumento de frequência (+${frequencyDelta.toFixed(2)}x)`);
      }
      if (ctrDeltaPP !== null && ctrDeltaPP < -0.2) {
        fatigueSignals.push(`Queda no CTR (${ctrDeltaPP.toFixed(2)} p.p.)`);
      }
      if (cpcDelta !== null && cpcDelta > 0.4) {
        fatigueSignals.push(`Elevação no CPC (+R$ ${cpcDelta.toFixed(2)})`);
      }
      if (cplDelta !== null && cplDelta > 5) {
        fatigueSignals.push(`Elevação no CPL (+R$ ${cplDelta.toFixed(2)})`);
      }
      if (retention50DeltaPP !== null && retention50DeltaPP < -5) {
        fatigueSignals.push(`Queda de retenção a 50% (${retention50DeltaPP.toFixed(1)} p.p.)`);
      }
    }

    const possibleFatigue = fatigueSignals.length >= 2;

    // Classification
    let classification: CreativeComparisonItem['classification'] = 'stable';
    if (presenceStatus === 'new_in_primary') {
      classification = 'new';
    } else if (presenceStatus === 'only_in_reference') {
      classification = 'paused';
    } else if (possibleFatigue) {
      classification = 'possible_fatigue';
    } else if (cplDelta !== null && cplDelta < -1 && (ctrDeltaPP === null || ctrDeltaPP >= -0.1)) {
      classification = 'improved';
    } else if (cplDelta !== null && cplDelta > 2) {
      classification = 'declined';
    }

    // Recommendation
    let recommendedAction = 'Manter em circulação.';
    if (classification === 'possible_fatigue') {
      recommendedAction = 'Hipótese de fadiga: preparar variação de gancho e novo criativo.';
    } else if (classification === 'improved') {
      recommendedAction = 'Excelente tração: considerar aumento de orçamento no conjunto.';
    } else if (classification === 'new') {
      recommendedAction = 'Criativo novo: monitorar métricas até atingir 1.000 impressões.';
    } else if (classification === 'declined') {
      recommendedAction = 'Perda de eficiência: analisar tempo de tela e taxa de clique.';
    }

    const campaignName = pRows[0]?.campaign_name || rRows[0]?.campaign_name || 'Geral';
    const confidence: CreativeComparisonItem['confidence'] = (pSpend > 150 && rSpend > 150) ? 'high' : (pSpend > 50 || rSpend > 50) ? 'moderate' : 'low';

    return {
      id: `ad-${name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      name,
      campaignName,
      presenceStatus,
      primarySpend: pSpend,
      referenceSpend: rSpend,
      spendDelta,
      primaryClicks: pClicks,
      referenceClicks: rClicks,
      primaryCtr: pCtr,
      referenceCtr: rCtr,
      ctrDeltaPP,
      primaryCpc: pCpc,
      referenceCpc: rCpc,
      cpcDelta,
      primaryLeads: pLeads,
      referenceLeads: rLeads,
      leadsDelta,
      primaryCpl: pCpl,
      referenceCpl: rCpl,
      cplDelta,
      primaryFrequency: pFreq,
      referenceFrequency: rFreq,
      frequencyDelta,
      primaryVideoPlays: pVPlays > 0 ? pVPlays : undefined,
      referenceVideoPlays: rVPlays > 0 ? rVPlays : undefined,
      primaryRetention50: pRet50,
      referenceRetention50: rRet50,
      retention50DeltaPP,
      possibleFatigue,
      fatigueSignals,
      classification,
      confidence,
      recommendedAction
    };
  });

  return items.sort((a, b) => b.primarySpend - a.primarySpend);
}

/**
 * Compares video retention curves across checkpoints
 */
export function compareVideoRetention(
  primaryRows: MetaNormalizedRow[],
  referenceRows: MetaNormalizedRow[]
): VideoRetentionComparisonSummary {
  const pPlays = primaryRows.reduce((acc, r) => acc + (r.video_plays || 0), 0);
  const rPlays = referenceRows.reduce((acc, r) => acc + (r.video_plays || 0), 0);

  const p25 = primaryRows.reduce((acc, r) => acc + (r.video_p25 || 0), 0);
  const r25 = referenceRows.reduce((acc, r) => acc + (r.video_p25 || 0), 0);

  const p50 = primaryRows.reduce((acc, r) => acc + (r.video_p50 || 0), 0);
  const r50 = referenceRows.reduce((acc, r) => acc + (r.video_p50 || 0), 0);

  const p75 = primaryRows.reduce((acc, r) => acc + (r.video_p75 || 0), 0);
  const r75 = referenceRows.reduce((acc, r) => acc + (r.video_p75 || 0), 0);

  const p95 = primaryRows.reduce((acc, r) => acc + (r.video_p95 || 0), 0);
  const r95 = referenceRows.reduce((acc, r) => acc + (r.video_p95 || 0), 0);

  const p100 = primaryRows.reduce((acc, r) => acc + (r.video_p100 || 0), 0);
  const r100 = referenceRows.reduce((acc, r) => acc + (r.video_p100 || 0), 0);

  const hasVideoData = pPlays > 0 || rPlays > 0;

  if (!hasVideoData) {
    return {
      hasVideoData: false,
      checkpoints: [],
      biggestGainInterval: null,
      biggestDropInterval: null,
      completionRateDeltaPP: null,
      primaryCompletionRate: null,
      referenceCompletionRate: null,
      confidence: 'insufficient',
      observation: 'Métricas de reprodução de vídeo não identificadas nos relatórios dos dois períodos.'
    };
  }

  const calcRate = (vol: number, base: number) => base > 0 ? Math.round((vol / base) * 1000) / 10 : null;

  const pRate25 = calcRate(p25, pPlays);
  const rRate25 = calcRate(r25, rPlays);
  const pRate50 = calcRate(p50, pPlays);
  const rRate50 = calcRate(r50, rPlays);
  const pRate75 = calcRate(p75, pPlays);
  const rRate75 = calcRate(r75, rPlays);
  const pRate95 = calcRate(p95, pPlays);
  const rRate95 = calcRate(r95, rPlays);
  const pRate100 = calcRate(p100, pPlays);
  const rRate100 = calcRate(r100, rPlays);

  const checkpoints: VideoRetentionCheckpointComparison[] = [
    {
      checkpoint: 'Início (Plays)',
      checkpointKey: 'video_plays',
      primaryRate: pPlays > 0 ? 100 : null,
      referenceRate: rPlays > 0 ? 100 : null,
      deltaPP: (pPlays > 0 && rPlays > 0) ? 0 : null,
      primaryVolume: pPlays,
      referenceVolume: rPlays
    },
    {
      checkpoint: '25% do Vídeo',
      checkpointKey: 'video_p25',
      primaryRate: pRate25,
      referenceRate: rRate25,
      deltaPP: (pRate25 !== null && rRate25 !== null) ? pRate25 - rRate25 : null,
      primaryVolume: p25,
      referenceVolume: r25
    },
    {
      checkpoint: '50% do Vídeo',
      checkpointKey: 'video_p50',
      primaryRate: pRate50,
      referenceRate: rRate50,
      deltaPP: (pRate50 !== null && rRate50 !== null) ? pRate50 - rRate50 : null,
      primaryVolume: p50,
      referenceVolume: r50
    },
    {
      checkpoint: '75% do Vídeo',
      checkpointKey: 'video_p75',
      primaryRate: pRate75,
      referenceRate: rRate75,
      deltaPP: (pRate75 !== null && rRate75 !== null) ? pRate75 - rRate75 : null,
      primaryVolume: p75,
      referenceVolume: r75
    },
    {
      checkpoint: '95% do Vídeo',
      checkpointKey: 'video_p95',
      primaryRate: pRate95,
      referenceRate: rRate95,
      deltaPP: (pRate95 !== null && rRate95 !== null) ? pRate95 - rRate95 : null,
      primaryVolume: p95,
      referenceVolume: r95
    },
    {
      checkpoint: '100% (Conclusão)',
      checkpointKey: 'video_p100',
      primaryRate: pRate100,
      referenceRate: rRate100,
      deltaPP: (pRate100 !== null && rRate100 !== null) ? pRate100 - rRate100 : null,
      primaryVolume: p100,
      referenceVolume: r100
    }
  ];

  const completionRateDeltaPP = (pRate100 !== null && rRate100 !== null) ? pRate100 - rRate100 : null;

  // Identify interval with highest gain or drop
  let biggestGainInterval: string | null = null;
  let biggestDropInterval: string | null = null;
  let maxGain = 0;
  let maxDrop = 0;

  checkpoints.forEach(cp => {
    if (cp.deltaPP !== null) {
      if (cp.deltaPP > maxGain) {
        maxGain = cp.deltaPP;
        biggestGainInterval = `${cp.checkpoint} (+${cp.deltaPP.toFixed(1)} p.p.)`;
      }
      if (cp.deltaPP < maxDrop) {
        maxDrop = cp.deltaPP;
        biggestDropInterval = `${cp.checkpoint} (${cp.deltaPP.toFixed(1)} p.p.)`;
      }
    }
  });

  const confidence: VideoRetentionComparisonSummary['confidence'] = (pPlays > 500 && rPlays > 500) 
    ? 'high' 
    : (pPlays > 100 || rPlays > 100) ? 'moderate' : 'low';

  let observation = 'Curva de retenção comparada com base nos checkpoints de reprodução.';
  if (pRate50 !== null && rRate50 !== null) {
    const diff50 = pRate50 - rRate50;
    if (diff50 > 2) {
      observation = `A retenção até 50% do vídeo avançou +${diff50.toFixed(1)} p.p. no período principal, sugerindo maior sustentação de atenção.`;
    } else if (diff50 < -2) {
      observation = `A retenção até 50% do vídeo registrou queda de ${diff50.toFixed(1)} p.p., indicando possível perda de interesse após o gancho inicial.`;
    }
  }

  return {
    hasVideoData: true,
    checkpoints,
    biggestGainInterval,
    biggestDropInterval,
    completionRateDeltaPP,
    primaryCompletionRate: pRate100,
    referenceCompletionRate: rRate100,
    confidence,
    observation
  };
}

/**
 * Builds analytical narrative and executive summary
 */
export function buildExecutiveSummary(
  kpiDeltas: Record<string, MetricDelta>,
  campaigns: CampaignComparisonItem[],
  creatives: CreativeComparisonItem[],
  videoRetention: VideoRetentionComparisonSummary,
  isAsymmetric: boolean,
  primaryLabel: string,
  referenceLabel: string
): ComparisonExecutiveSummary {
  const mainImprovements: string[] = [];
  const mainDeclines: string[] = [];
  const stableMetrics: string[] = [];
  const keyDrivers: string[] = [];
  const retentionHighlights: string[] = [];
  const risksAndLimitations: string[] = [];
  const priorities: string[] = [];

  // Evaluate KPI Movements
  const cplDelta = kpiDeltas.cpl;
  const leadsDelta = kpiDeltas.leads;
  const ctrDelta = kpiDeltas.ctr;
  const spendDelta = kpiDeltas.spend;
  const cpcDelta = kpiDeltas.cpc;
  const roasDelta = kpiDeltas.roas;

  if (cplDelta && cplDelta.absoluteDiff !== null) {
    if (cplDelta.absoluteDiff < -0.5) {
      mainImprovements.push(`Custo por Lead (CPL) reduziu R$ ${Math.abs(cplDelta.absoluteDiff).toFixed(2)} (${cplDelta.percentageChange?.toFixed(1)}%).`);
    } else if (cplDelta.absoluteDiff > 0.5) {
      mainDeclines.push(`Custo por Lead (CPL) aumentou R$ ${cplDelta.absoluteDiff.toFixed(2)} (+${cplDelta.percentageChange?.toFixed(1)}%).`);
    } else {
      stableMetrics.push(`CPL permaneceu estável em torno de R$ ${cplDelta.primaryValue?.toFixed(2)}.`);
    }
  }

  if (leadsDelta && leadsDelta.absoluteDiff !== null) {
    if (leadsDelta.absoluteDiff > 0) {
      mainImprovements.push(`Geração de leads aumentou em +${leadsDelta.absoluteDiff} conversões (+${leadsDelta.percentageChange?.toFixed(1)}%).`);
    } else if (leadsDelta.absoluteDiff < 0) {
      mainDeclines.push(`Volume de leads recuou em ${leadsDelta.absoluteDiff} conversões (${leadsDelta.percentageChange?.toFixed(1)}%).`);
    }
  }

  if (ctrDelta && ctrDelta.percentagePointDiff !== null) {
    if (ctrDelta.percentagePointDiff > 0.1) {
      mainImprovements.push(`Taxa de cliques (CTR) avançou +${ctrDelta.percentagePointDiff.toFixed(2)} p.p. (de ${ctrDelta.referenceValue?.toFixed(2)}% para ${ctrDelta.primaryValue?.toFixed(2)}%).`);
    } else if (ctrDelta.percentagePointDiff < -0.1) {
      mainDeclines.push(`Taxa de cliques (CTR) recuou ${ctrDelta.percentagePointDiff.toFixed(2)} p.p. (de ${ctrDelta.referenceValue?.toFixed(2)}% para ${ctrDelta.primaryValue?.toFixed(2)}%).`);
    }
  }

  if (cpcDelta && cpcDelta.absoluteDiff !== null) {
    if (cpcDelta.absoluteDiff < -0.1) {
      mainImprovements.push(`CPC médio apresentou redução de R$ ${Math.abs(cpcDelta.absoluteDiff).toFixed(2)}.`);
    } else if (cpcDelta.absoluteDiff > 0.1) {
      mainDeclines.push(`CPC médio aumentou R$ ${cpcDelta.absoluteDiff.toFixed(2)}.`);
    }
  }

  if (roasDelta && roasDelta.absoluteDiff !== null && roasDelta.primaryValue && roasDelta.primaryValue > 0) {
    if (roasDelta.absoluteDiff > 0.2) {
      mainImprovements.push(`ROAS geral avançou +${roasDelta.absoluteDiff.toFixed(2)}x.`);
    } else if (roasDelta.absoluteDiff < -0.2) {
      mainDeclines.push(`ROAS geral recuou ${roasDelta.absoluteDiff.toFixed(2)}x.`);
    }
  }

  // Key Drivers (Top Campaigns)
  const topImprovingCamp = campaigns.find(c => c.leadsDelta > 0 && c.cplDelta !== null && c.cplDelta <= 0);
  if (topImprovingCamp) {
    keyDrivers.push(`A campanha "${topImprovingCamp.name}" concentrou o maior ganho de eficiência (+${topImprovingCamp.leadsDelta} leads com redução de CPL).`);
  }

  const topDecliningCamp = campaigns.find(c => c.cplDelta !== null && c.cplDelta > 5 && c.spendDelta > 0);
  if (topDecliningCamp) {
    keyDrivers.push(`A campanha "${topDecliningCamp.name}" apresentou maior pressão de custo (+R$ ${topDecliningCamp.cplDelta?.toFixed(2)} no CPL).`);
  }

  const newCamps = campaigns.filter(c => c.presenceStatus === 'new_in_primary');
  if (newCamps.length > 0) {
    keyDrivers.push(`${newCamps.length} nova(s) campanha(s) iniciaram veiculação em ${primaryLabel}, gerando ${newCamps.reduce((a, b) => a + b.primaryLeads, 0)} leads.`);
  }

  // Retention Highlights
  if (videoRetention.hasVideoData) {
    if (videoRetention.biggestGainInterval) {
      retentionHighlights.push(`Maior evolução na retenção: ${videoRetention.biggestGainInterval}.`);
    }
    if (videoRetention.biggestDropInterval) {
      retentionHighlights.push(`Maior ponto de perda na retenção: ${videoRetention.biggestDropInterval}.`);
    }
  }

  // Fatigue and Risks
  const fatiguedCreatives = creatives.filter(c => c.possibleFatigue);
  if (fatiguedCreatives.length > 0) {
    risksAndLimitations.push(`Hipótese de fadiga detectada em ${fatiguedCreatives.length} criativo(s) (${fatiguedCreatives.map(c => c.name).slice(0, 2).join(', ')}), combinando alta frequência e perda de CTR/retenção.`);
  }

  if (isAsymmetric) {
    risksAndLimitations.push('Comparação entre períodos de durações distintas. Recomenda-se analisar taxas e médias diárias de investimento/leads para evitar viés de volume bruto.');
  }

  // Priorities
  if (topImprovingCamp) {
    priorities.push(`Escalar gradualmente o orçamento da campanha "${topImprovingCamp.name}".`);
  }
  if (fatiguedCreatives.length > 0) {
    priorities.push('Produzir novas variações de criativos e testar ganchos alternativos.');
  }
  if (cplDelta && cplDelta.absoluteDiff !== null && cplDelta.absoluteDiff > 0) {
    priorities.push('Revisar taxas de conversão da landing page e refinar segmentações de público.');
  } else {
    priorities.push('Consolidar a estrutura dos criativos vencedores e manter monitoramento contínuo.');
  }

  // Overall Sentiment & Headline
  let overallSentiment: ComparisonExecutiveSummary['overallSentiment'] = 'NEUTRAL';
  let headline = `Comparativo de Performance: ${primaryLabel} vs ${referenceLabel}`;

  if (mainImprovements.length > mainDeclines.length && mainImprovements.length >= 2) {
    overallSentiment = 'POSITIVE';
    headline = `Evolução Positiva de Eficiência em ${primaryLabel}`;
  } else if (mainDeclines.length > mainImprovements.length && mainDeclines.length >= 2) {
    overallSentiment = 'NEGATIVE';
    headline = `Alerta de Pressão de Custos e Perda de Eficiência em ${primaryLabel}`;
  } else if (mainImprovements.length > 0 && mainDeclines.length > 0) {
    overallSentiment = 'MIXED';
    headline = `Resultado Misto com Ganhos Pontuais e Desafios de Escala`;
  }

  const narrative = `No comparativo entre ${primaryLabel} e ${referenceLabel}, foram identificadas ${mainImprovements.length} melhorias relevantes e ${mainDeclines.length} pontos de atenção. Os dados indicam que as variações observadas estão fortemente associadas às mudanças na alocação de orçamento entre campanhas e à resposta do público aos criativos em circulação.`;

  return {
    overallSentiment,
    headline,
    narrative,
    mainImprovements,
    mainDeclines,
    stableMetrics,
    keyDrivers,
    retentionHighlights,
    risksAndLimitations,
    priorities
  };
}

/**
 * Builds prioritized actionable recommendations
 */
export function buildActionPlan(
  campaigns: CampaignComparisonItem[],
  creatives: CreativeComparisonItem[],
  videoRetention: VideoRetentionComparisonSummary,
  kpiDeltas: Record<string, MetricDelta>
): PrioritizedActionItem[] {
  const actions: PrioritizedActionItem[] = [];

  // Action 1: Scale top efficient campaigns
  const scaleCandidate = campaigns.find(c => c.presenceStatus === 'present_in_both' && c.cplDelta !== null && c.cplDelta < -1 && c.leadsDelta > 0);
  if (scaleCandidate) {
    actions.push({
      id: 'act-scale-camp',
      targetType: 'CAMPAIGN',
      targetName: scaleCandidate.name,
      classification: 'SCALE',
      priority: 'HIGH',
      evidence: `CPL reduziu R$ ${Math.abs(scaleCandidate.cplDelta || 0).toFixed(2)} com acréscimo de +${scaleCandidate.leadsDelta} leads.`,
      interpretation: 'A campanha demonstra tração consistente e resposta positiva à alocação de orçamento.',
      recommendedAction: 'Aumentar o orçamento diário em 15% a 20% e monitorar CPL por 5 dias antes de nova escala.',
      confidence: scaleCandidate.confidence,
      limitations: null
    });
  }

  // Action 2: Creative Fatigue / Renewal
  const fatigued = creatives.find(c => c.possibleFatigue);
  if (fatigued) {
    actions.push({
      id: `act-fatigue-${fatigued.id}`,
      targetType: 'CREATIVE',
      targetName: fatigued.name,
      classification: 'CREATE_VARIATION',
      priority: 'HIGH',
      evidence: `Sinais combinados: ${fatigued.fatigueSignals.join(', ')}.`,
      interpretation: 'O criativo está sofrendo saturação no público atual, elevando o custo por clique e diminuindo a retenção.',
      recommendedAction: 'Gravar 2 novas variações de gancho (primeiros 3 segundos) mantendo a mesma oferta central.',
      confidence: fatigued.confidence,
      limitations: 'Baseado na combinação de indicadores de frequência e engajamento.'
    });
  }

  // Action 3: Video Retention bottleneck
  if (videoRetention.hasVideoData && videoRetention.biggestDropInterval) {
    actions.push({
      id: 'act-retention-fix',
      targetType: 'CREATIVE',
      targetName: 'Estrutura de Vídeo Geral',
      classification: 'IMPROVE_RETENTION',
      priority: 'MEDIUM',
      evidence: `Maior ponto de abandono identificado em ${videoRetention.biggestDropInterval}.`,
      interpretation: 'Existe uma quebra relevante de ritmo ou interesse no intervalo indicado.',
      recommendedAction: 'Inserir elementos visuais dinâmicos (B-roll, legendas destacadas ou cortes mais rápidos) antes do gargalo.',
      confidence: videoRetention.confidence,
      limitations: null
    });
  }

  // Action 4: Inefficient campaign investigation
  const inefficientCamp = campaigns.find(c => c.presenceStatus === 'present_in_both' && c.cplDelta !== null && c.cplDelta > 5 && c.primarySpend > 300);
  if (inefficientCamp) {
    actions.push({
      id: `act-inefficient-${inefficientCamp.id}`,
      targetType: 'CAMPAIGN',
      targetName: inefficientCamp.name,
      classification: 'INVESTIGATE',
      priority: 'MEDIUM',
      evidence: `CPL subiu de R$ ${inefficientCamp.referenceCpl?.toFixed(2)} para R$ ${inefficientCamp.primaryCpl?.toFixed(2)} (+R$ ${inefficientCamp.cplDelta?.toFixed(2)}).`,
      interpretation: 'O custo de aquisição está pressionando o orçamento sem gerar retorno proporcional.',
      recommendedAction: 'Revisar segmentação de público, excluir públicos saturados ou pausar criativos de baixo CTR.',
      confidence: inefficientCamp.confidence,
      limitations: null
    });
  }

  // Fallback / Maintain action if few actions were triggered
  if (actions.length === 0) {
    actions.push({
      id: 'act-maintain-general',
      targetType: 'BUDGET',
      targetName: 'Estratégia Geral da Conta',
      classification: 'MAINTAIN',
      priority: 'LOW',
      evidence: 'Métricas gerais dentro dos intervalos de estabilidade operacional.',
      interpretation: 'O desempenho dos períodos permaneceu equilibrado sem desvios críticos.',
      recommendedAction: 'Manter a distribuição de verba atual e realizar testes A/B controlados de novos criativos.',
      confidence: 'high',
      limitations: null
    });
  }

  return actions;
}

/**
 * Main pure deterministic comparison generator
 */
export function generateMonthlyComparison(
  primary: MonthlyAnalysisHistoryRecord,
  reference: MonthlyAnalysisHistoryRecord
): MonthlyComparisonResult {
  const pSummary = primary.summarySnapshot;
  const rSummary = reference.summarySnapshot;

  const pDays = calculateDateDays(primary.period_start, primary.period_end);
  const rDays = calculateDateDays(reference.period_start, reference.period_end);
  const isAsymmetric = primary.coverage_status === 'partial_month' || reference.coverage_status === 'partial_month' || Math.abs(pDays - rDays) > 3;

  // Daily Pacing Metrics
  const primarySpendPerDay = pDays > 0 ? pSummary.spend / pDays : 0;
  const referenceSpendPerDay = rDays > 0 ? rSummary.spend / rDays : 0;
  const spendPerDayDelta = primarySpendPerDay - referenceSpendPerDay;

  const primaryLeadsPerDay = pDays > 0 ? pSummary.leads / pDays : 0;
  const referenceLeadsPerDay = rDays > 0 ? rSummary.leads / rDays : 0;
  const leadsPerDayDelta = primaryLeadsPerDay - referenceLeadsPerDay;

  const primaryClicksPerDay = pDays > 0 ? pSummary.link_clicks / pDays : 0;
  const referenceClicksPerDay = rDays > 0 ? rSummary.link_clicks / rDays : 0;

  // KPI Deltas Grid
  const kpiDeltas: Record<string, MetricDelta> = {
    spend: buildMetricDelta(
      'spend', 
      'Investimento Total', 
      pSummary.spend, 
      rSummary.spend, 
      'CONTEXTUAL_NEUTRAL', 
      false, 
      'currency',
      'Investimento (Mês Principal) - Investimento (Referência)'
    ),
    leads: buildMetricDelta(
      'leads', 
      'Leads Gerados', 
      pSummary.leads, 
      rSummary.leads, 
      'HIGHER_BETTER', 
      false, 
      'integer',
      'Leads (Mês Principal) - Leads (Referência)'
    ),
    cpl: buildMetricDelta(
      'cpl', 
      'Custo por Lead (CPL)', 
      pSummary.leads > 0 ? pSummary.cpl : null, 
      rSummary.leads > 0 ? rSummary.cpl : null, 
      'LOWER_BETTER', 
      false, 
      'currency',
      'CPL (Mês Principal) - CPL (Referência)'
    ),
    ctr: buildMetricDelta(
      'ctr', 
      'Taxa de Cliques (CTR)', 
      pSummary.ctr, 
      rSummary.ctr, 
      'HIGHER_BETTER', 
      true, 
      'percentage',
      'CTR Mês Principal (% links / impr) - CTR Referência (% links / impr)'
    ),
    cpc: buildMetricDelta(
      'cpc', 
      'Custo por Clique (CPC)', 
      pSummary.link_clicks > 0 ? pSummary.cpc : null, 
      rSummary.link_clicks > 0 ? rSummary.cpc : null, 
      'LOWER_BETTER', 
      false, 
      'currency',
      'CPC (Mês Principal) - CPC (Referência)'
    ),
    cpm: buildMetricDelta(
      'cpm', 
      'CPM Médio', 
      pSummary.impressions > 0 ? pSummary.cpm : null, 
      rSummary.impressions > 0 ? rSummary.cpm : null, 
      'LOWER_BETTER', 
      false, 
      'currency',
      '(Investimento / Impressões) * 1.000'
    ),
    link_clicks: buildMetricDelta(
      'link_clicks', 
      'Cliques no Link', 
      pSummary.link_clicks, 
      rSummary.link_clicks, 
      'HIGHER_BETTER', 
      false, 
      'integer',
      'Cliques no Link (Mês Principal) - Cliques no Link (Referência)'
    ),
    impressions: buildMetricDelta(
      'impressions', 
      'Impressões', 
      pSummary.impressions, 
      rSummary.impressions, 
      'CONTEXTUAL_NEUTRAL', 
      false, 
      'integer'
    ),
    reach: buildMetricDelta(
      'reach', 
      'Alcance Único', 
      pSummary.reach, 
      rSummary.reach, 
      'CONTEXTUAL_NEUTRAL', 
      false, 
      'integer'
    ),
    frequency: buildMetricDelta(
      'frequency', 
      'Frequência Média', 
      pSummary.frequency, 
      rSummary.frequency, 
      'LOWER_BETTER', 
      false, 
      'decimal',
      'Impressões / Alcance'
    ),
    roas: buildMetricDelta(
      'roas', 
      'ROAS', 
      pSummary.roas, 
      rSummary.roas, 
      'HIGHER_BETTER', 
      false, 
      'multiplier',
      'Receita / Investimento'
    ),
    healthScore: buildMetricDelta(
      'healthScore',
      'Health Score da Conta',
      primary.healthScoreSnapshot?.overallScore ?? null,
      reference.healthScoreSnapshot?.overallScore ?? null,
      'HIGHER_BETTER',
      false,
      'integer',
      'Pontuação Global de Saúde da Conta (0-100)'
    )
  };

  // Entity Comparisons
  const campaignComparisons = compareCampaigns(
    primary.normalizedRows,
    reference.normalizedRows,
    pSummary.spend,
    rSummary.spend,
    pSummary.leads,
    rSummary.leads
  );

  const creativeComparisons = compareCreatives(
    primary.normalizedRows,
    reference.normalizedRows
  );

  const videoRetention = compareVideoRetention(
    primary.normalizedRows,
    reference.normalizedRows
  );

  const executiveSummary = buildExecutiveSummary(
    kpiDeltas,
    campaignComparisons,
    creativeComparisons,
    videoRetention,
    isAsymmetric,
    primary.month_label,
    reference.month_label
  );

  const actions = buildActionPlan(
    campaignComparisons,
    creativeComparisons,
    videoRetention,
    kpiDeltas
  );

  const confidenceLevel: MonthlyComparisonResult['confidenceLevel'] = 
    (pSummary.spend > 1000 && rSummary.spend > 1000 && pSummary.leads >= 20 && rSummary.leads >= 20)
      ? 'high'
      : (pSummary.spend > 300 && rSummary.spend > 300) ? 'moderate' : 'low';

  const versionCompatibility = {
    compatible: true,
    notes: primary.parser_version === reference.parser_version 
      ? 'Motores de análise 100% idênticos.' 
      : 'Motores de análise de versões diferentes com métricas canônicas equivalentes.'
  };

  return {
    primaryHistoryId: primary.id,
    referenceHistoryId: reference.id,
    primaryMonthLabel: primary.month_label,
    referenceMonthLabel: reference.month_label,
    primaryPeriodStart: primary.period_start,
    primaryPeriodEnd: primary.period_end,
    referencePeriodStart: reference.period_start,
    referencePeriodEnd: reference.period_end,
    primaryCoverageStatus: primary.coverage_status,
    referenceCoverageStatus: reference.coverage_status,
    isAsymmetricPeriod: isAsymmetric,
    primaryDays: pDays,
    referenceDays: rDays,
    dailyPacing: {
      primarySpendPerDay,
      referenceSpendPerDay,
      spendPerDayDelta,
      primaryLeadsPerDay,
      referenceLeadsPerDay,
      leadsPerDayDelta,
      primaryClicksPerDay,
      referenceClicksPerDay
    },
    kpiDeltas,
    campaignComparisons,
    creativeComparisons,
    videoRetention,
    executiveSummary,
    actions,
    confidenceLevel,
    versionCompatibility
  };
}
