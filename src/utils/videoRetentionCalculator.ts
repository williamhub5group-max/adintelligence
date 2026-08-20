import { 
  MetaNormalizedRow, 
  CreativeRetentionMetrics, 
  AccountRetentionFunnel, 
  DropOffStepKey, 
  MacroBottleneckStage,
  DataQualityStatus,
  EntityMetrics 
} from '../types';

/**
 * Calculates video retention metrics for a given creative or set of rows
 */
export function calculateCreativeRetentionMetrics(
  creativeRows: MetaNormalizedRow[],
  adName: string,
  entityMetrics?: EntityMetrics
): CreativeRetentionMetrics {
  const spend = creativeRows.reduce((acc, r) => acc + (r.spend || 0), 0);
  const impressions = creativeRows.reduce((acc, r) => acc + (r.impressions || 0), 0);
  const linkClicks = creativeRows.reduce((acc, r) => acc + (r.link_clicks || 0), 0);
  const leads = creativeRows.reduce((acc, r) => acc + (r.leads || 0), 0);
  
  const ctr = impressions > 0 ? Math.round((linkClicks / impressions) * 10000) / 100 : 0;
  const cpc = linkClicks > 0 ? Math.round((spend / linkClicks) * 100) / 100 : 0;
  const cpl = leads > 0 ? Math.round((spend / leads) * 100) / 100 : 0;

  // Video Absolutes Summing across all matching rows for this creative
  const videoPlays = creativeRows.reduce((acc, r) => acc + (r.video_plays || 0), 0);
  const video3sPlays = creativeRows.reduce((acc, r) => acc + (r.video_3s_plays || 0), 0);
  const thruplays = creativeRows.reduce((acc, r) => acc + (r.thruplays || 0), 0);
  const videoP25 = creativeRows.reduce((acc, r) => acc + (r.video_p25 || 0), 0);
  const videoP50 = creativeRows.reduce((acc, r) => acc + (r.video_p50 || 0), 0);
  const videoP75 = creativeRows.reduce((acc, r) => acc + (r.video_p75 || 0), 0);
  const videoP95 = creativeRows.reduce((acc, r) => acc + (r.video_p95 || 0), 0);
  const videoP100 = creativeRows.reduce((acc, r) => acc + (r.video_p100 || 0), 0);

  // Determine Base & Start Policy
  // Rule: IMPRESSIONS ARE NEVER USED AS VIDEO PLAYS.
  let baseCount = 0;
  let baseDenominatorKey = 'none';
  let baseDenominatorLabel = 'Sem Dados de Vídeo';
  let hasStartMetric = false;

  if (videoPlays > 0 && videoPlays >= videoP25) {
    baseCount = videoPlays;
    baseDenominatorKey = 'video_plays';
    baseDenominatorLabel = 'Início do Vídeo (Reproduções)';
    hasStartMetric = true;
  } else if (video3sPlays > 0 && video3sPlays >= videoP25) {
    baseCount = video3sPlays;
    baseDenominatorKey = 'video_3s_plays';
    baseDenominatorLabel = 'Reproduções de 3 Segundos';
    hasStartMetric = true;
  } else if (videoP25 > 0) {
    // If start is unavailable, start curve at 25% as first observable base
    baseCount = videoP25;
    baseDenominatorKey = 'video_p25';
    baseDenominatorLabel = 'Base Observável (25% do Vídeo)';
    hasStartMetric = false;
  }

  const hasVideoData = baseCount > 0 && (videoP25 > 0 || videoP50 > 0 || videoP75 > 0 || videoP95 > 0 || videoP100 > 0 || videoPlays > 0);

  if (!hasVideoData) {
    return {
      id: creativeRows[0]?.id || adName,
      ad_name: adName,
      campaign_name: creativeRows[0]?.campaign_name || 'N/A',
      adset_name: creativeRows[0]?.adset_name || 'N/A',
      spend,
      impressions,
      ctr,
      cpc,
      cpl,
      leads,
      status: entityMetrics?.status || 'INSUFFICIENT_DATA',
      video_plays: 0,
      video_3s_plays: 0,
      thruplays: 0,
      video_p25: 0,
      video_p50: 0,
      video_p75: 0,
      video_p95: 0,
      video_p100: 0,
      baseDenominatorKey: 'none',
      baseDenominatorLabel: 'Sem Dados de Vídeo',
      baseCount: 0,
      hasStartMetric: false,
      retentionStartPct: 0,
      retention25Pct: 0,
      retention50Pct: 0,
      retention75Pct: 0,
      retention95Pct: 0,
      retention100Pct: 0,
      stepDropOffs: {
        step0to25: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step25to50: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step50to75: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step75to95: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step95to100: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
      },
      biggestDropStep: 'NONE',
      biggestDropLabel: 'Sem dados suficientes',
      biggestDropPct: 0,
      biggestDropAbs: 0,
      macroBottleneckStage: 'dados_insuficientes',
      macroBottleneckLabel: 'Dados Insuficientes',
      dataQualityStatus: 'INSUFFICIENT',
      dataQualityMessage: 'O relatório importado não contém métricas de vídeo para este criativo.',
      confidenceLevel: 'INSUFFICIENT',
      confidenceLabel: 'Sem métricas de reprodução',
      behavioralSignal: 'Não Aplicável (Sem Vídeo)',
      creativeElementToInvestigate: 'Métricas de Vídeo Ausentes',
      dropHypothesis: 'O relatório importado não possui métricas de retenção para este criativo.',
      practicalRecommendation: 'Caso este seja um criativo em vídeo, inclua as colunas de retenção (25%, 50%, 75%, 100%) na exportação do Meta Ads.',
      nextTestSuggestion: 'Exportar relatório do Meta Ads com métricas de reprodução ativadas.',
      completionRate: 0,
      hasVideoData: false
    };
  }

  // Retention % relative to Base
  const retentionStartPct = hasStartMetric ? 100 : 0;
  const retention25Pct = hasStartMetric 
    ? Math.min(100, Math.round((videoP25 / baseCount) * 1000) / 10) 
    : 100; // Treated as 100% of observable base if start is missing
  const retention50Pct = Math.min(100, Math.round((videoP50 / baseCount) * 1000) / 10);
  const retention75Pct = Math.min(100, Math.round((videoP75 / baseCount) * 1000) / 10);
  const retention95Pct = Math.min(100, Math.round((videoP95 / baseCount) * 1000) / 10);
  const retention100Pct = Math.min(100, Math.round((videoP100 / baseCount) * 1000) / 10);

  // Check monotonicity / inconsistencies
  let isInconsistent = false;
  let inconsistencyReason = '';

  if (hasStartMetric && videoP25 > baseCount) {
    isInconsistent = true;
    inconsistencyReason = `Volume de 25% (${videoP25}) maior que o início (${baseCount}).`;
  } else if (videoP50 > videoP25 && videoP25 > 0) {
    isInconsistent = true;
    inconsistencyReason = `Volume em 50% (${videoP50}) maior que em 25% (${videoP25}).`;
  } else if (videoP75 > videoP50 && videoP50 > 0) {
    isInconsistent = true;
    inconsistencyReason = `Volume em 75% (${videoP75}) maior que em 50% (${videoP50}).`;
  } else if (videoP95 > videoP75 && videoP75 > 0) {
    isInconsistent = true;
    inconsistencyReason = `Volume em 95% (${videoP95}) maior que em 75% (${videoP75}).`;
  } else if (videoP100 > videoP95 && videoP95 > 0) {
    isInconsistent = true;
    inconsistencyReason = `Volume em 100% (${videoP100}) maior que em 95% (${videoP95}).`;
  }

  // Step-by-Step Drop Calculations
  // Step 0 -> 25%
  const absDrop0_25 = hasStartMetric ? Math.max(0, baseCount - videoP25) : 0;
  const pctDrop0_25 = hasStartMetric && baseCount > 0 
    ? Math.round(((baseCount - videoP25) / baseCount) * 1000) / 10 
    : 0;

  // Step 25% -> 50%
  const absDrop25_50 = Math.max(0, videoP25 - videoP50);
  const pctDrop25_50 = videoP25 > 0 ? Math.round(((videoP25 - videoP50) / videoP25) * 1000) / 10 : 0;

  // Step 50% -> 75%
  const absDrop50_75 = Math.max(0, videoP50 - videoP75);
  const pctDrop50_75 = videoP50 > 0 ? Math.round(((videoP50 - videoP75) / videoP50) * 1000) / 10 : 0;

  // Step 75% -> 95%
  const hasP95 = videoP95 > 0 || videoP100 > 0;
  const targetP95 = videoP95 > 0 ? videoP95 : videoP100; // Fallback to P100 if P95 wasn't exported
  const absDrop75_95 = Math.max(0, videoP75 - targetP95);
  const pctDrop75_95 = videoP75 > 0 ? Math.round(((videoP75 - targetP95) / videoP75) * 1000) / 10 : 0;

  // Step 95% -> 100%
  const absDrop95_100 = videoP95 > 0 ? Math.max(0, videoP95 - videoP100) : 0;
  const pctDrop95_100 = videoP95 > 0 ? Math.round(((videoP95 - videoP100) / videoP95) * 1000) / 10 : 0;

  // Array of valid drop steps for ranking
  const candidateSteps = [
    { key: '0_25' as DropOffStepKey, label: 'Início → 25%', pct: pctDrop0_25, abs: absDrop0_25, available: hasStartMetric },
    { key: '25_50' as DropOffStepKey, label: '25% → 50%', pct: pctDrop25_50, abs: absDrop25_50, available: videoP25 > 0 },
    { key: '50_75' as DropOffStepKey, label: '50% → 75%', pct: pctDrop50_75, abs: absDrop50_75, available: videoP50 > 0 },
    { key: '75_95' as DropOffStepKey, label: '75% → 95%', pct: pctDrop75_95, abs: absDrop75_95, available: videoP75 > 0 && hasP95 },
    { key: '95_100' as DropOffStepKey, label: '95% → 100%', pct: pctDrop95_100, abs: absDrop95_100, available: videoP95 > 0 }
  ];

  const validSteps = candidateSteps.filter(s => s.available);
  validSteps.sort((a, b) => b.pct - a.pct);
  const biggestDrop = validSteps[0] || candidateSteps[1];

  // Data Quality Status & Bottleneck Classification
  let dataQualityStatus: DataQualityStatus = 'VALID';
  let dataQualityMessage = '';

  if (isInconsistent) {
    dataQualityStatus = 'INCONSISTENT';
    dataQualityMessage = `Possível Inconsistência nos Dados: ${inconsistencyReason}`;
  } else if (!hasStartMetric || videoP95 === 0) {
    dataQualityStatus = 'PARTIAL';
    dataQualityMessage = !hasStartMetric 
      ? 'Métrica de início de vídeo ausente. Análise da curva iniciada em 25%.' 
      : 'Métrica de 95% ausente. Transição para o final estimada.';
  } else if (baseCount < 100) {
    dataQualityStatus = 'INSUFFICIENT';
    dataQualityMessage = `Amostra reduzida (${baseCount} reproduções).`;
  }

  let macroBottleneckStage: MacroBottleneckStage = 'gargalo_no_meio';
  let macroBottleneckLabel = 'Gargalo no Meio';

  if (isInconsistent) {
    macroBottleneckStage = 'dados_inconsistentes';
    macroBottleneckLabel = 'Dados Inconsistentes';
  } else if (baseCount < 100) {
    macroBottleneckStage = 'dados_insuficientes';
    macroBottleneckLabel = 'Amostra Insuficiente';
  } else if (biggestDrop.pct < 15 && retention100Pct >= 25) {
    macroBottleneckStage = 'retencao_consistente';
    macroBottleneckLabel = 'Retenção Consistente';
  } else if (biggestDrop.key === '0_25') {
    macroBottleneckStage = 'gargalo_no_comeco';
    macroBottleneckLabel = 'Gargalo no Começo (Hook / Abertura)';
  } else if (biggestDrop.key === '25_50') {
    macroBottleneckStage = 'gargalo_no_comeco';
    macroBottleneckLabel = 'Gargalo no Começo (Desenvolvimento)';
  } else if (biggestDrop.key === '50_75') {
    macroBottleneckStage = 'gargalo_no_meio';
    macroBottleneckLabel = 'Gargalo no Meio (Proposta / Prova)';
  } else if (biggestDrop.key === '75_95') {
    macroBottleneckStage = 'gargalo_no_fim';
    macroBottleneckLabel = 'Gargalo no Fim (Oferta / Transição)';
  } else if (biggestDrop.key === '95_100') {
    macroBottleneckStage = 'gargalo_no_fim';
    macroBottleneckLabel = 'Gargalo no Fim (CTA / Fechamento)';
  }

  // Confidence Rating
  let confidenceLevel: 'INSUFFICIENT' | 'INITIAL' | 'MODERATE' | 'CONSISTENT' = 'INSUFFICIENT';
  let confidenceLabel = '';

  if (baseCount < 100) {
    confidenceLevel = 'INSUFFICIENT';
    confidenceLabel = `Amostra Baixa (${baseCount} reproduções)`;
  } else if (baseCount < 1000) {
    confidenceLevel = 'INITIAL';
    confidenceLabel = `Sinal Inicial (${baseCount.toLocaleString('pt-BR')} reproduções)`;
  } else if (baseCount < 10000) {
    confidenceLevel = 'MODERATE';
    confidenceLabel = `Sinal Moderado (${baseCount.toLocaleString('pt-BR')} reproduções)`;
  } else {
    confidenceLevel = 'CONSISTENT';
    confidenceLabel = `Sinal Consistente (${(baseCount / 1000).toFixed(1)}k reproduções)`;
  }

  // Generate Behavioral Hypothesis & Recommendations
  let behavioralSignal = '';
  let creativeElementToInvestigate = '';
  let dropHypothesis = '';
  let practicalRecommendation = '';
  let nextTestSuggestion = '';

  const completionRate = hasStartMetric 
    ? Math.round((videoP100 / baseCount) * 1000) / 10 
    : (videoP25 > 0 ? Math.round((videoP100 / videoP25) * 1000) / 10 : 0);

  if (isInconsistent) {
    behavioralSignal = 'Inconsistência Numérica no Relatório';
    creativeElementToInvestigate = 'Validação dos Dados Exportados do Meta Ads';
    dropHypothesis = `A sequência de reproduções apresenta anomalia (${inconsistencyReason}). Recomenda-se exportar novamente o relatório sem sobreposição de datas.`;
    practicalRecommendation = 'Verificar a coluna original no arquivo exportado antes de tirar conclusões sobre o roteiro.';
    nextTestSuggestion = 'Re-exportar relatório com a mesma quebra de métricas de vídeo do Meta.';
  } else if (macroBottleneckStage === 'retencao_consistente') {
    behavioralSignal = 'Retenção Estável & Alta Retenção do Público';
    creativeElementToInvestigate = 'Escala & Variações do Conceito Campeão';
    dropHypothesis = 'O criativo apresenta retenção acima da média sem grandes picos de abandono. O roteiro consegue conduzir a audiência do início ao fim.';
    practicalRecommendation = 'Manter o criativo ativo em escala. Produzir variações mudando a pessoa, o cenário ou o formato sem alterar a estrutura do vídeo.';
    nextTestSuggestion = 'Testar 2 variações preservando o áudio e trocando apenas os B-Rolls e visualizações.';
  } else if (biggestDrop.key === '0_25') {
    behavioralSignal = 'Maior Queda no Hook (0% a 25%)';
    creativeElementToInvestigate = 'Hook & Abertura nos 3 Primeiros Segundos';
    dropHypothesis = `Possível gargalo na abertura do vídeo (-${biggestDrop.pct}% de queda relativa). Há indícios de que os primeiros segundos não geram curiosidade imediata ou demoram a apresentar a dor/promessa.`;
    practicalRecommendation = 'Revisar os 3 primeiros segundos. Testar ganchos mais diretos com textos em destaque, corte ágil e entrega imediata do benefício.';
    nextTestSuggestion = 'Testar 3 novos Hooks (1 com pergunta provocativa, 1 com demonstração direta e 1 com prova visual) mantendo o corpo do vídeo.';
  } else if (biggestDrop.key === '25_50') {
    behavioralSignal = 'Maior Queda no Desenvolvimento (25% a 50%)';
    creativeElementToInvestigate = 'Ritmo, Pacing & Transição do Problema';
    dropHypothesis = `O Hook retém o público inicial, porém há uma queda concentrada na introdução do problema (-${biggestDrop.pct}%). Isso pode indicar uma narrativa lenta ou explicação em excesso.`;
    practicalRecommendation = 'Acelerar o ritmo de edição no desenvolvimento. Cortar introduções longas e apresentar a solução do produto/serviço mais cedo.';
    nextTestSuggestion = 'Testar uma versão encurtada do desenvolvimento, eliminando 5 a 8 segundos de contextualização secundária.';
  } else if (biggestDrop.key === '50_75') {
    behavioralSignal = 'Maior Queda no Meio (50% a 75%)';
    creativeElementToInvestigate = 'Proposta de Valor, Prova Social & Animação';
    dropHypothesis = `A audiência acompanha a primeira metade, mas a atenção reduz antes da apresentação da oferta (-${biggestDrop.pct}%). Pode indicar falta de novos estímulos visuais ou argumentação repetitiva.`;
    practicalRecommendation = 'Possível perda de interesse durante a apresentação da proposta. Inserir demonstrações do produto, depoimentos em texto ou novas quebras de padrão no meio do vídeo.';
    nextTestSuggestion = 'Inserir uma tomada de B-Roll demonstrativa ou selo de garantia exatamente no ponto central do vídeo.';
  } else if (biggestDrop.key === '75_95') {
    behavioralSignal = 'Maior Queda na Oferta (75% a 95%)';
    creativeElementToInvestigate = 'Clareza da Oferta & Transição para o CTA';
    dropHypothesis = `Abandono elevado próximo à oferta (-${biggestDrop.pct}%). O usuário acompanha a explicação do produto, mas desengaja ao perceber a transição comercial.`;
    practicalRecommendation = 'Fortalecer a proposta de valor e suavizar a transição para a oferta. Tornar os benefícios mais tangíveis antes do fechamento.';
    nextTestSuggestion = 'Testar um gatilho de urgência ou bônus exclusivo no exato momento da transição para a oferta.';
  } else {
    behavioralSignal = 'Maior Queda no CTA / Encerramento (95% a 100%)';
    creativeElementToInvestigate = 'Chamada para Ação (CTA) & Tela Final';
    dropHypothesis = `Abandono concentrado no fechamento (-${biggestDrop.pct}%). O espectador capta a mensagem e abandona o vídeo sem aguardar a tela final estática.`;
    practicalRecommendation = 'Antecipar o CTA falado e gráfico antes dos segundos finais do vídeo. Reduzir a duração da tela de encerramento estática.';
    nextTestSuggestion = 'Inserir o texto de CTA fixo na tela durante a narração dos últimos argumentos, sem criar uma vinheta final separada.';
  }

  return {
    id: creativeRows[0]?.id || adName,
    ad_name: adName,
    campaign_name: creativeRows[0]?.campaign_name || 'N/A',
    adset_name: creativeRows[0]?.adset_name || 'N/A',
    spend,
    impressions,
    ctr,
    cpc,
    cpl,
    leads,
    status: entityMetrics?.status || 'GOOD',
    video_plays: videoPlays,
    video_3s_plays: video3sPlays,
    thruplays,
    video_p25: videoP25,
    video_p50: videoP50,
    video_p75: videoP75,
    video_p95: videoP95,
    video_p100: videoP100,
    baseDenominatorKey,
    baseDenominatorLabel,
    baseCount,
    hasStartMetric,
    retentionStartPct,
    retention25Pct,
    retention50Pct,
    retention75Pct,
    retention95Pct,
    retention100Pct,
    stepDropOffs: {
      step0to25: { absDrop: absDrop0_25, pctDropFromPrev: pctDrop0_25, retentionPctOfBase: retention25Pct, isAvailable: hasStartMetric },
      step25to50: { absDrop: absDrop25_50, pctDropFromPrev: pctDrop25_50, retentionPctOfBase: retention50Pct, isAvailable: videoP25 > 0 },
      step50to75: { absDrop: absDrop50_75, pctDropFromPrev: pctDrop50_75, retentionPctOfBase: retention75Pct, isAvailable: videoP50 > 0 },
      step75to95: { absDrop: absDrop75_95, pctDropFromPrev: pctDrop75_95, retentionPctOfBase: retention95Pct, isAvailable: videoP75 > 0 && hasP95 },
      step95to100: { absDrop: absDrop95_100, pctDropFromPrev: pctDrop95_100, retentionPctOfBase: retention100Pct, isAvailable: videoP95 > 0 },
    },
    biggestDropStep: biggestDrop.key,
    biggestDropLabel: biggestDrop.label,
    biggestDropPct: biggestDrop.pct,
    biggestDropAbs: biggestDrop.abs,
    macroBottleneckStage,
    macroBottleneckLabel,
    dataQualityStatus,
    dataQualityMessage,
    confidenceLevel,
    confidenceLabel,
    behavioralSignal,
    creativeElementToInvestigate,
    dropHypothesis,
    practicalRecommendation,
    nextTestSuggestion,
    completionRate,
    hasVideoData: true
  };
}

/**
 * Aggregates account-level video retention funnel across all creatives
 */
export function calculateAccountRetentionFunnel(
  creativesRetention: CreativeRetentionMetrics[]
): AccountRetentionFunnel {
  const videoCreatives = creativesRetention.filter(c => c.hasVideoData && c.baseCount > 0);

  if (videoCreatives.length === 0) {
    return {
      hasVideoData: false,
      totalCreativesWithVideo: 0,
      totalBaseCount: 0,
      baseLabel: 'Sem Dados de Vídeo',
      hasStartMetric: false,
      totalStart: 0,
      totalP25: 0,
      totalP50: 0,
      totalP75: 0,
      totalP95: 0,
      totalP100: 0,
      retentionStartPct: 0,
      retention25Pct: 0,
      retention50Pct: 0,
      retention75Pct: 0,
      retention95Pct: 0,
      retention100Pct: 0,
      stepDropOffs: {
        step0to25: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step25to50: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step50to75: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step75to95: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
        step95to100: { absDrop: 0, pctDropFromPrev: 0, retentionPctOfBase: 0, isAvailable: false },
      },
      biggestDropStep: 'NONE',
      biggestDropLabel: 'Nenhum vídeo detectado',
      biggestDropMagnitudePct: 0,
      macroBottleneckStage: 'dados_insuficientes',
      dataQualityStatus: 'INSUFFICIENT',
      overallHypothesis: 'O relatório importado não contém métricas de reprodução de vídeo.',
      overallRecommendation: 'Para visualizar o funil de retenção da conta, inclua as métricas de vídeo (25%, 50%, 75%, 100%) na exportação do Meta Ads.',
      suggestedNextTest: 'Carregar o Relatório de Demonstração para ver uma análise completa de retenção.',
      creativeElementToInvestigate: 'Configuração da Exportação do Meta Ads'
    };
  }

  const hasStartMetric = videoCreatives.some(c => c.hasStartMetric);
  const totalStart = videoCreatives.reduce((acc, c) => acc + (c.hasStartMetric ? c.baseCount : 0), 0);
  const totalBaseCount = videoCreatives.reduce((acc, c) => acc + c.baseCount, 0);
  const totalP25 = videoCreatives.reduce((acc, c) => acc + c.video_p25, 0);
  const totalP50 = videoCreatives.reduce((acc, c) => acc + c.video_p50, 0);
  const totalP75 = videoCreatives.reduce((acc, c) => acc + c.video_p75, 0);
  const totalP95 = videoCreatives.reduce((acc, c) => acc + c.video_p95, 0);
  const totalP100 = videoCreatives.reduce((acc, c) => acc + c.video_p100, 0);

  const retentionStartPct = hasStartMetric ? 100 : 0;
  const retention25Pct = hasStartMetric && totalStart > 0 
    ? Math.min(100, Math.round((totalP25 / totalStart) * 1000) / 10) 
    : 100;
  const retention50Pct = totalBaseCount > 0 ? Math.min(100, Math.round((totalP50 / totalBaseCount) * 1000) / 10) : 0;
  const retention75Pct = totalBaseCount > 0 ? Math.min(100, Math.round((totalP75 / totalBaseCount) * 1000) / 10) : 0;
  const retention95Pct = totalBaseCount > 0 ? Math.min(100, Math.round((totalP95 / totalBaseCount) * 1000) / 10) : 0;
  const retention100Pct = totalBaseCount > 0 ? Math.min(100, Math.round((totalP100 / totalBaseCount) * 1000) / 10) : 0;

  // Step Drop-Offs
  const absDrop0_25 = hasStartMetric ? Math.max(0, totalStart - totalP25) : 0;
  const pctDrop0_25 = hasStartMetric && totalStart > 0 ? Math.round(((totalStart - totalP25) / totalStart) * 1000) / 10 : 0;

  const absDrop25_50 = Math.max(0, totalP25 - totalP50);
  const pctDrop25_50 = totalP25 > 0 ? Math.round(((totalP25 - totalP50) / totalP25) * 1000) / 10 : 0;

  const absDrop50_75 = Math.max(0, totalP50 - totalP75);
  const pctDrop50_75 = totalP50 > 0 ? Math.round(((totalP50 - totalP75) / totalP50) * 1000) / 10 : 0;

  const hasP95 = totalP95 > 0 || totalP100 > 0;
  const targetP95 = totalP95 > 0 ? totalP95 : totalP100;
  const absDrop75_95 = Math.max(0, totalP75 - targetP95);
  const pctDrop75_95 = totalP75 > 0 ? Math.round(((totalP75 - targetP95) / totalP75) * 1000) / 10 : 0;

  const absDrop95_100 = totalP95 > 0 ? Math.max(0, totalP95 - totalP100) : 0;
  const pctDrop95_100 = totalP95 > 0 ? Math.round(((totalP95 - totalP100) / totalP95) * 1000) / 10 : 0;

  const drops = [
    { key: '0_25' as DropOffStepKey, label: 'Início → 25%', pct: pctDrop0_25, available: hasStartMetric },
    { key: '25_50' as DropOffStepKey, label: '25% → 50%', pct: pctDrop25_50, available: totalP25 > 0 },
    { key: '50_75' as DropOffStepKey, label: '50% → 75%', pct: pctDrop50_75, available: totalP50 > 0 },
    { key: '75_95' as DropOffStepKey, label: '75% → 95%', pct: pctDrop75_95, available: totalP75 > 0 && hasP95 },
    { key: '95_100' as DropOffStepKey, label: '95% → 100%', pct: pctDrop95_100, available: totalP95 > 0 },
  ];

  const validDrops = drops.filter(d => d.available);
  validDrops.sort((a, b) => b.pct - a.pct);
  const biggestDrop = validDrops[0] || drops[1];

  let macroBottleneckStage: MacroBottleneckStage = 'gargalo_no_meio';
  if (biggestDrop.key === '0_25' || biggestDrop.key === '25_50') macroBottleneckStage = 'gargalo_no_comeco';
  else if (biggestDrop.key === '50_75') macroBottleneckStage = 'gargalo_no_meio';
  else macroBottleneckStage = 'gargalo_no_fim';

  let overallHypothesis = '';
  let overallRecommendation = '';
  let suggestedNextTest = '';
  let creativeElementToInvestigate = '';

  if (biggestDrop.key === '0_25') {
    creativeElementToInvestigate = 'Hooks & Aberturas nos Primeiros 3 Segundos';
    overallHypothesis = `A maior perda da conta ocorre logo na abertura (Início → 25%), com queda relativa de -${biggestDrop.pct}%. Isso indica que grande parte da audiência abandona os vídeos nos primeiros quadros por falta de tração visual imediata.`;
    overallRecommendation = 'Focar a esteira de criação da conta em testar novos Hooks diretos com gatilhos de curiosidade nos 3 primeiros segundos.';
    suggestedNextTest = 'Produzir 3 variações de Hook para os criativos de maior investimento da conta.';
  } else if (biggestDrop.key === '25_50') {
    creativeElementToInvestigate = 'Ritmo da Introdução e Apresentação do Benefício';
    overallHypothesis = `A principal evasão da conta acontece na transição para o desenvolvimento (25% → 50%), com queda de -${biggestDrop.pct}%. O público inicia o vídeo, mas perde o interesse antes da apresentação da solução.`;
    overallRecommendation = 'Reduzir o tempo de introdução dos vídeos, acelerar o ritmo de cortes e antecipar o benefício principal.';
    suggestedNextTest = 'Gravar cortes sem rodeios, apresentando o produto nos primeiros 5 segundos do vídeo.';
  } else if (biggestDrop.key === '50_75') {
    creativeElementToInvestigate = 'Prova Social & Demonstração Intermediária';
    overallHypothesis = `O ponto crítico de retenção da conta está no meio do vídeo (50% → 75%), com queda de -${biggestDrop.pct}%. Os usuários acompanham a primeira metade, mas desengajam antes da oferta.`;
    overallRecommendation = 'Inserir novos estímulos visuais na metade dos vídeos, como demonstrações práticas do produto, depoimentos ou quebras de padrão.';
    suggestedNextTest = 'Adicionar um trecho de depoimento em texto ou resultado real exatamente na marca de 50% do vídeo.';
  } else if (biggestDrop.key === '75_95') {
    creativeElementToInvestigate = 'Clareza da Oferta e Transição para o Fechamento';
    overallHypothesis = `A maior perda da conta ocorre na apresentação da oferta (75% → 95%), com queda de -${biggestDrop.pct}%. O público assiste à explicação do problema e solução, mas desengaja antes do fechamento.`;
    overallRecommendation = 'Tornar os benefícios da oferta mais tangíveis e suavizar a transição comercial antes da chamada para ação.';
    suggestedNextTest = 'Inserir um incentivo ou bônus no momento exato em que a oferta é apresentada.';
  } else {
    creativeElementToInvestigate = 'Chamada para Ação (CTA) & Fechamento dos Vídeos';
    overallHypothesis = `A maior taxa de perda acumulada da conta está no trecho final (95% → 100%), com queda de -${biggestDrop.pct}%. O público capta a mensagem e abandona o vídeo durante a tela final.`;
    overallRecommendation = 'Encurtar o encerramento, antecipar a chamada para ação e deixar o CTA visível em texto na tela enquanto a oferta é dita.';
    suggestedNextTest = 'Testar encerramentos mais diretos, com CTA fixo na tela sem criar telas estáticas longas.';
  }

  return {
    hasVideoData: true,
    totalCreativesWithVideo: videoCreatives.length,
    totalBaseCount,
    baseLabel: 'Reproduções de Vídeo da Conta',
    hasStartMetric,
    totalStart,
    totalP25,
    totalP50,
    totalP75,
    totalP95,
    totalP100,
    retentionStartPct,
    retention25Pct,
    retention50Pct,
    retention75Pct,
    retention95Pct,
    retention100Pct,
    stepDropOffs: {
      step0to25: { absDrop: absDrop0_25, pctDropFromPrev: pctDrop0_25, retentionPctOfBase: retention25Pct, isAvailable: hasStartMetric },
      step25to50: { absDrop: absDrop25_50, pctDropFromPrev: pctDrop25_50, retentionPctOfBase: retention50Pct, isAvailable: totalP25 > 0 },
      step50to75: { absDrop: absDrop50_75, pctDropFromPrev: pctDrop50_75, retentionPctOfBase: retention75Pct, isAvailable: totalP50 > 0 },
      step75to95: { absDrop: absDrop75_95, pctDropFromPrev: pctDrop75_95, retentionPctOfBase: retention95Pct, isAvailable: totalP75 > 0 && hasP95 },
      step95to100: { absDrop: absDrop95_100, pctDropFromPrev: pctDrop95_100, retentionPctOfBase: retention100Pct, isAvailable: totalP95 > 0 },
    },
    biggestDropStep: biggestDrop.key,
    biggestDropLabel: biggestDrop.label,
    biggestDropMagnitudePct: biggestDrop.pct,
    macroBottleneckStage,
    dataQualityStatus: hasStartMetric ? 'VALID' : 'PARTIAL',
    overallHypothesis,
    overallRecommendation,
    suggestedNextTest,
    creativeElementToInvestigate
  };
}
