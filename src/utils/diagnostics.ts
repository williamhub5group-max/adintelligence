import { 
  MetricSummary, 
  EntityMetrics, 
  HealthScore, 
  HealthStatus, 
  ActionRecommendation, 
  CreativeStatus, 
  UserBenchmarks, 
  MetaNormalizedRow 
} from '../types';
import { calculateMetricSummary, groupRowsByEntity } from './calculator';

export const DEFAULT_BENCHMARKS: UserBenchmarks = {
  targetCpl: 20.00,        // R$ 20,00
  targetCpa: 120.00,       // R$ 120,00
  targetCtr: 1.50,         // 1,5%
  targetCpc: 2.50,         // R$ 2,50
  targetRoas: 2.0,         // 2.0x
  targetCpm: 35.00,        // R$ 35,00
  targetConversionRate: 20.0 // 20%
};

/**
 * Calculates Account Health Score (0-100) and detailed component breakdown
 */
export function calculateHealthScore(
  summary: MetricSummary, 
  benchmarks: UserBenchmarks = DEFAULT_BENCHMARKS
): HealthScore {
  const { ctr, cpc, cpl, roas, impressions, link_clicks, leads } = summary;

  // 1. Creative Score (25%) - CTR weight
  let creativeScore = 60;
  if (ctr >= benchmarks.targetCtr * 1.3) creativeScore = 95;
  else if (ctr >= benchmarks.targetCtr) creativeScore = 80;
  else if (ctr >= benchmarks.targetCtr * 0.7) creativeScore = 65;
  else creativeScore = 40;

  // 2. Cost Score (20%) - CPC weight
  let costScore = 60;
  if (cpc > 0) {
    if (cpc <= benchmarks.targetCpc * 0.8) costScore = 95;
    else if (cpc <= benchmarks.targetCpc) costScore = 80;
    else if (cpc <= benchmarks.targetCpc * 1.3) costScore = 60;
    else costScore = 35;
  }

  // 3. Traffic Score (15%) - Impression & Click Volume
  let trafficScore = 70;
  if (impressions > 10000 && link_clicks > 150) trafficScore = 90;
  else if (impressions > 3000 && link_clicks > 30) trafficScore = 75;
  else if (impressions < 1000) trafficScore = 45;

  // 4. Conversion Score (25%) - CPL or ROAS
  let conversionScore = 65;
  if (leads > 0 && cpl > 0) {
    if (cpl <= benchmarks.targetCpl * 0.8) conversionScore = 95;
    else if (cpl <= benchmarks.targetCpl) conversionScore = 80;
    else if (cpl <= benchmarks.targetCpl * 1.3) conversionScore = 55;
    else conversionScore = 30;
  } else if (roas > 0) {
    if (roas >= benchmarks.targetRoas * 1.3) conversionScore = 95;
    else if (roas >= benchmarks.targetRoas) conversionScore = 80;
    else conversionScore = 50;
  }

  // 5. Consistency Score (15%)
  const consistencyScore = 75;

  // Weighted Total
  const overallScore = Math.round(
    (creativeScore * 0.25) +
    (costScore * 0.20) +
    (trafficScore * 0.15) +
    (conversionScore * 0.25) +
    (consistencyScore * 0.15)
  );

  let status: HealthStatus = 'GOOD';
  if (overallScore >= 88) status = 'EXCELLENT';
  else if (overallScore >= 74) status = 'GOOD';
  else if (overallScore >= 58) status = 'ATTENTION';
  else if (overallScore >= 40) status = 'POOR';
  else status = 'CRITICAL';

  let mainProblem = 'Performance dentro da média esperada.';
  let mainOpportunity = 'Testar novas variações de criativo para impulsionar o CTR.';
  let priorityAction = 'Manter orçamento estabilizado e monitorar CPL.';

  if (creativeScore < 50) {
    mainProblem = 'Baixo CTR médio na conta indica dificuldade dos criativos em captar atenção.';
    mainOpportunity = 'Renovar os anúncios com novos ganchos (hooks) visuais e promessas diretas.';
    priorityAction = 'Pausar anúncios com CTR muito abaixo da média e subir novos testes de criativo.';
  } else if (conversionScore < 50) {
    mainProblem = 'O CPL / CPA está acima da meta desejada, corroendo a margem de lucro.';
    mainOpportunity = 'Revisar a oferta e a taxa de conversão da landing page após o clique.';
    priorityAction = 'Otimizar a página de vendas/captura para melhorar a conversão antes de escalar.';
  } else if (costScore < 50) {
    mainProblem = 'CPM ou CPC elevado está encarecendo a distribuição dos anúncios.';
    mainOpportunity = 'Testar públicos mais amplos e formatos de vídeo de maior engajamento.';
    priorityAction = 'Revisar a segmentação do público para reduzir o CPM.';
  } else if (overallScore >= 80) {
    mainProblem = 'Nenhum gargalo crítico identificado no momento.';
    mainOpportunity = 'Ativo altamente saudável com grande potencial de escala de orçamento.';
    priorityAction = 'Aumentar gradualmente o orçamento nas campanhas e criativos top performers (15-20%).';
  }

  return {
    overallScore,
    status,
    components: {
      creativeScore,
      costScore,
      trafficScore,
      conversionScore,
      consistencyScore
    },
    mainProblem,
    mainOpportunity,
    priorityAction
  };
}

/**
 * Deterministic Decision Engine for an Entity (Campaign, AdSet, Creative/Ad)
 */
export function evaluateEntityRule(
  metrics: MetricSummary, 
  accountAvg: MetricSummary, 
  benchmarks: UserBenchmarks = DEFAULT_BENCHMARKS
): {
  recommendedAction: ActionRecommendation;
  status: CreativeStatus;
  score: number;
  reason: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
} {
  const { spend, impressions, link_clicks, ctr, cpc, leads, cpl, roas, frequency } = metrics;

  // Low volume threshold check
  if (impressions < 800 || (link_clicks < 8 && spend < benchmarks.targetCpl * 0.8)) {
    return {
      recommendedAction: 'INSUFFICIENT_DATA',
      status: 'INSUFFICIENT_DATA',
      score: 50,
      reason: 'Volume baixo de impressões ou cliques para emitir diagnóstico conclusivo.',
      confidence: 'LOW'
    };
  }

  const isCtrGood = ctr >= (benchmarks.targetCtr || accountAvg.ctr || 1.2);
  const isCpcGood = cpc > 0 && cpc <= (benchmarks.targetCpc || accountAvg.cpc || 3.0);
  const isCplGood = cpl > 0 && cpl <= (benchmarks.targetCpl || accountAvg.cpl || 25.0);
  const isRoasGood = roas >= (benchmarks.targetRoas || 2.0);

  // 1. Candidate to Scale (CTR good, CPC good, CPL/ROAS good)
  if (isCtrGood && (isCplGood || isRoasGood) && isCpcGood) {
    return {
      recommendedAction: 'SCALE',
      status: 'TOP_PERFORMER',
      score: 92,
      reason: 'Alta taxa de atração (CTR) com custo por conversão (CPL/CPA) dentro da meta esperada. Ativo ideal para escala.',
      confidence: 'HIGH'
    };
  }

  // 2. High CPL despite Good CTR & CPC (Landing Page bottleneck)
  if (isCtrGood && isCpcGood && (!isCplGood && cpl > benchmarks.targetCpl * 1.2)) {
    return {
      recommendedAction: 'REVIEW_LANDING_PAGE',
      status: 'ATTENTION',
      score: 62,
      reason: 'O anúncio gera bom interesse e cliques baratos, mas a conversão cai na landing page/etapa seguinte.',
      confidence: 'HIGH'
    };
  }

  // 3. Creative Fatigue (Frequency high, CTR low or falling)
  if (frequency >= 2.8 && !isCtrGood) {
    return {
      recommendedAction: 'RENEW_CREATIVE',
      status: 'UNDERPERFORMING',
      score: 45,
      reason: 'Frequência elevada com CTR em queda indica provável desgaste/fadiga do público com esta peça.',
      confidence: 'HIGH'
    };
  }

  // 4. Poor Creative (Low CTR & High CPC)
  if (!isCtrGood && (!isCpcGood || cpc > accountAvg.cpc * 1.3)) {
    return {
      recommendedAction: 'RENEW_CREATIVE',
      status: 'PAUSE_CANDIDATE',
      score: 38,
      reason: 'Baixa taxa de cliques (CTR) acompanhada de CPC elevado. Dificuldade do criativo em despertar retenção.',
      confidence: 'HIGH'
    };
  }

  // 5. Stable performer
  if (isCplGood || isRoasGood) {
    return {
      recommendedAction: 'MAINTAIN',
      status: 'STABLE',
      score: 78,
      reason: 'Resultado consistente com custo dentro do limite configurado. Recomenda-se manter execução.',
      confidence: 'MEDIUM'
    };
  }

  // Default fallback
  return {
    recommendedAction: 'MONITOR',
    status: 'ATTENTION',
    score: 58,
    reason: 'Métricas intermediárias. Recomenda-se acompanhar mais 48h antes de alterações orçamentárias.',
    confidence: 'MEDIUM'
  };
}

/**
 * Calculates aggregated EntityMetrics for Campaigns, AdSets, or Creatives
 */
export function buildEntityMetricsList(
  rows: MetaNormalizedRow[], 
  entityKey: 'campaign_name' | 'adset_name' | 'ad_name',
  benchmarks: UserBenchmarks = DEFAULT_BENCHMARKS
): EntityMetrics[] {
  const grouped = groupRowsByEntity(rows, entityKey);
  const accountSummary = calculateMetricSummary(rows);
  const result: EntityMetrics[] = [];

  for (const [entityName, entityRows] of grouped.entries()) {
    const summary = calculateMetricSummary(entityRows);
    const rule = evaluateEntityRule(summary, accountSummary, benchmarks);

    result.push({
      ...summary,
      id: `entity-${entityName.replace(/\s+/g, '-').toLowerCase()}`,
      name: entityName,
      campaign_name: entityRows[0]?.campaign_name,
      adset_name: entityRows[0]?.adset_name,
      score: rule.score,
      status: rule.status,
      recommended_action: rule.recommendedAction,
      reason: rule.reason,
      confidence: rule.confidence
    });
  }

  // Sort by Spend descending
  return result.sort((a, b) => b.spend - a.spend);
}
