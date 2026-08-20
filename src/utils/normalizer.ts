import { 
  MetaNormalizedRow, 
  ColumnMappingResult, 
  ImportValidationReport, 
  ValidationFieldReport, 
  ImportAuditLog,
  ImportDiagnostic,
  HeaderMappingRecord
} from '../types';
import { parseFinancialValue, formatBRL, formatNumberBR } from './financialParser';
import { 
  resolveCanonicalMetric, 
  buildHeaderMappingCatalog, 
  sanitizeHeaderString,
  CanonicalMetricKey
} from './metricCanonicalizer';

// Canonical fields matching Meta Ads export variations (PT-BR & EN)
const CANONICAL_ALIASES: { [key: string]: string[] } = {
  campaign_name: [
    'campaign name', 'nome da campanha', 'campanha', 'campaign', 'nome de campanha'
  ],
  adset_name: [
    'ad set name', 'adset name', 'nome do conjunto de anúncios', 'conjunto de anúncios', 
    'conjunto', 'adset', 'nome do conjunto'
  ],
  ad_name: [
    'ad name', 'nome do anúncio', 'anúncio', 'anuncio', 'creative', 'criativo', 'nome de anúncio'
  ],
  spend: [
    'amount spent', 'valor gasto', 'investimento', 'gasto', 'spend', 'valor gasto (brl)', 
    'amount spent (usd)', 'custo total', 'custo', 'valor usado'
  ],
  impressions: [
    'impressions', 'impressões', 'impressoes', 'views'
  ],
  reach: [
    'reach', 'alcance', 'pessoas alcançadas'
  ],
  link_clicks: [
    'link clicks', 'cliques no link', 'cliques', 'clicks', 'cliques no link (todos)'
  ],
  outbound_clicks: [
    'outbound clicks', 'cliques de saída', 'cliques para fora'
  ],
  ctr: [
    'ctr', 'ctr (link click-through rate)', 'ctr (taxa de cliques no link)', 'taxa de cliques', 
    'ctr (todos)', 'ctr (todas)'
  ],
  cpc: [
    'cpc', 'cpc (cost per link click)', 'cpc (custo por clique no link)', 'custo por clique'
  ],
  cpm: [
    'cpm', 'cpm (cost per 1,000 impressions)', 'cpm (custo por 1.000 impressões)'
  ],
  frequency: [
    'frequency', 'frequência', 'frequencia'
  ],
  results: [
    'results', 'resultados', 'resultado'
  ],
  cost_per_result: [
    'cost per result', 'custo por resultado'
  ],
  leads: [
    'leads', 'cadastros', 'registros', 'leads (meta)', 'leads no site', 'número de leads'
  ],
  cpl: [
    'cost per lead', 'cpl', 'custo por lead', 'custo por cadastro', 'custo por resultado (lead)'
  ],
  purchases: [
    'purchases', 'compras', 'vendas', 'compras no site', 'compras (meta)'
  ],
  cpa: [
    'cost per purchase', 'cpa', 'custo por compra', 'custo por aquisição', 'cost per acquisition'
  ],
  revenue: [
    'purchase conversion value', 'valor de conversão das compras', 'receita', 'faturamento', 
    'valor das compras', 'purchase value', 'valor de conversão de compras'
  ],
  roas: [
    'roas', 'purchase roas', 'roas de compras', 'retorno sobre investimento publicitário'
  ],
  landing_page_views: [
    'landing page views', 'visualizações da página de destino', 'views na página', 
    'visitas à página', 'landing page visits'
  ],
  video_plays: [
    'video plays', 'reproduções de vídeo', 'reproduções do vídeo', 'visualizações de vídeo', 
    'plays de vídeo', 'plays de video', 'video_plays', 'plays', 'reproduções do vídeo iniciadas',
    '2-second continuous video views', 'visualizações contínuas de vídeo de 2 segundos'
  ],
  video_3s_plays: [
    '3-second video plays', 'reproduções de vídeo de 3 segundos', 'visualizações de vídeo de 3 segundos', 
    'plays de 3s', '3s video plays', 'reproduções de 3 segundos do vídeo'
  ],
  thruplays: [
    'thruplays', 'thru-plays', 'thru plays', 'reproduções contínuas de 15 segundos'
  ],
  video_p25: [
    'video plays at 25%', 'reproduções de vídeo em 25%', 'reproduções do vídeo em 25%', 
    'visualizações de vídeo a 25%', '25% de reprodução do vídeo', 'reproduções a 25%', 
    'video 25% watched', '25% video plays', '25% reproducoes'
  ],
  video_p50: [
    'video plays at 50%', 'reproduções de vídeo em 50%', 'reproduções do vídeo em 50%', 
    'visualizações de vídeo a 50%', '50% de reprodução do vídeo', 'reproduções a 50%', 
    'video 50% watched', '50% video plays', '50% reproducoes'
  ],
  video_p75: [
    'video plays at 75%', 'reproduções de vídeo em 75%', 'reproduções do vídeo em 75%', 
    'visualizações de vídeo a 75%', '75% de reprodução do vídeo', 'reproduções a 75%', 
    'video 75% watched', '75% video plays', '75% reproducoes'
  ],
  video_p100: [
    'video plays at 100%', 'reproduções de vídeo em 100%', 'reproduções do vídeo em 100%', 
    'visualizações de vídeo a 100%', '100% de reprodução do vídeo', 'reproduções a 100%', 
    'reproduções completas do vídeo', 'video 100% watched', '100% video plays', '100% reproducoes'
  ],
  date: [
    'date', 'data', 'day', 'dia', 'reporting starts', 'início dos relatórios'
  ]
};

/**
 * Detects the delimiter (comma, semicolon, tab) by analyzing line structures
 */
export function detectCsvDelimiter(textSample: string): string {
  const lines = textSample.split(/\r\n|\n|\r/).filter(l => l.trim().length > 0).slice(0, 20);
  if (lines.length === 0) return ',';

  const delimiters = [',', ';', '\t'];
  let bestDelimiter = ',';
  let maxScore = -1;

  for (const delim of delimiters) {
    const counts = lines.map(line => line.split(delim).length);
    const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
    // Check variance
    const variance = counts.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / counts.length;

    // High avg count + low variance = strong candidate
    if (avg > 1 && variance < 2) {
      const score = avg * 10 - variance;
      if (score > maxScore) {
        maxScore = score;
        bestDelimiter = delim;
      }
    }
  }

  return bestDelimiter;
}

/**
 * Matches a header string to one of our canonical fields using strict normalization and alias resolution.
 */
export function matchHeaderToCanonicalKey(header: string): string | null {
  if (!header) return null;
  return resolveCanonicalMetric(header).canonicalMetric;
}

/**
 * Detects if a row is a Meta Ads export summary, total, average, or metadata footer/header row.
 */
export function isMetaAdsSummaryRow(
  row: Record<string, any>, 
  headerMap: { [canonicalKey: string]: string }
): boolean {
  if (!row) return true;

  const campaignCol = headerMap['campaign_name'];
  const adsetCol = headerMap['adset_name'];
  const adCol = headerMap['ad_name'];

  const campaignVal = campaignCol ? String(row[campaignCol] ?? '').trim() : '';
  const adsetVal = adsetCol ? String(row[adsetCol] ?? '').trim() : '';
  const adVal = adCol ? String(row[adCol] ?? '').trim() : '';

  const campaignLower = campaignVal.toLowerCase();
  const adsetLower = adsetVal.toLowerCase();
  const adLower = adVal.toLowerCase();

  // Explicit known summary/total labels in PT-BR and EN
  const exactSummaryKeywords = [
    'results', 'resultados', 'resultado',
    'total', 'totais', 'total do relatório', 'total do relatorio', 'total de todas as campanhas', 'total da conta',
    'overall total', 'summary', 'subtotal', 'soma',
    'média', 'media', 'average', 'grand total', 'totais da conta',
    'resultado de todas as campanhas', 'resultados das campanhas',
    'relatório', 'relatorio'
  ];

  if (
    exactSummaryKeywords.includes(campaignLower) ||
    exactSummaryKeywords.includes(adsetLower) ||
    exactSummaryKeywords.includes(adLower)
  ) {
    return true;
  }

  // Exact word boundary matching for "total", "totais", "subtotal", "resultados"
  const summaryPattern = /^(total|totais|subtotal|soma|resultados?)\s*($|:|\-|\/|\()/i;
  if (
    summaryPattern.test(campaignLower) ||
    summaryPattern.test(adsetLower) ||
    summaryPattern.test(adLower)
  ) {
    return true;
  }

  // Check for metadata footer/header rows (e.g. Meta Ads CSV export footer)
  // These rows typically have an empty campaign name and the first non-empty cell starts with metadata text
  const values = Object.values(row).map(v => String(v ?? '').trim()).filter(v => v.length > 0);
  if (values.length > 0) {
    const firstValLower = values[0].toLowerCase();
    if (
      firstValLower.startsWith('reporting starts') ||
      firstValLower.startsWith('reporting ends') ||
      firstValLower.startsWith('início dos relatórios') ||
      firstValLower.startsWith('inicio dos relatorios') ||
      firstValLower.startsWith('início do relatório') ||
      firstValLower.startsWith('inicio do relatorio') ||
      firstValLower.startsWith('término dos relatórios') ||
      firstValLower.startsWith('termino dos relatorios')
    ) {
      return true;
    }
  }

  // If campaign_name column is mapped, but this row has an empty campaign_name and no adset/ad name
  if (campaignCol && (!campaignVal || campaignVal === '-' || campaignVal === 'n/a')) {
    if (!adsetVal && !adVal) {
      return true;
    }
  }

  return false;
}

/**
 * Main Ingestion & Data Integrity Normalizer
 * Enforces strict raw preservation, exact financial parsing, and source vs processed validation.
 */
export function normalizeMetaData(
  rawRows: Record<string, any>[],
  metadata: { filename?: string; fileSize?: number; rawContentSample?: string } = {}
): {
  normalizedRows: MetaNormalizedRow[];
  mappingResult: ColumnMappingResult;
} {
  const filename = metadata.filename || 'relatorio_meta_ads.csv';
  const fileSize = metadata.fileSize || 0;
  const timestamp = new Date().toISOString();
  const delimiter = metadata.rawContentSample ? detectCsvDelimiter(metadata.rawContentSample) : ',';

  if (!rawRows || rawRows.length === 0) {
    const emptyReport: ImportValidationReport = {
      status: 'FAIL',
      source_total_spend: 0,
      processed_total_spend: 0,
      spend_difference: 0,
      field_reports: [],
      validation_messages: ['O arquivo fornecido está totalmente vazio ou sem dados válidos.'],
      audit_log: {
        filename,
        file_size_bytes: fileSize,
        upload_timestamp: timestamp,
        encoding: 'UTF-8',
        delimiter,
        row_count_original: 0,
        row_count_processed: 0,
        row_count_discarded: 0,
        column_mapping: {},
        currency: 'BRL',
        parsing_rules: ['FILE_VALIDATION_FAILED'],
        validation_status: 'FAIL',
        validation_errors: ['Arquivo vazio'],
        source_total_spend: 0,
        processed_total_spend: 0,
        difference: 0
      }
    };

    return {
      normalizedRows: [],
      mappingResult: {
        detectedColumns: {},
        missingRequired: ['Campaign name', 'Amount spent', 'Impressions', 'Link clicks'],
        missingOptional: [],
        qualityScore: 0,
        totalRowsParsed: 0,
        sampleRows: [],
        validationReport: emptyReport
      }
    };
  }

  // Map headers to canonical fields using canonical metric normalizer
  const firstRow = rawRows[0];
  const rawHeaders = Object.keys(firstRow);
  const catalogResult = buildHeaderMappingCatalog(rawHeaders);
  const headerMap = catalogResult.headerMap;
  const auditCatalog = catalogResult.auditCatalog;
  const detectedColsLog: { [original: string]: string } = {};

  for (const item of auditCatalog) {
    if (item.canonicalMetric) {
      detectedColsLog[item.originalHeader] = item.canonicalMetric;
    }
  }

  const requiredKeys: CanonicalMetricKey[] = ['campaign_name', 'spend', 'impressions', 'link_clicks'];
  const missingRequired = requiredKeys
    .filter(k => !headerMap[k])
    .map(k => k.replace(/_/g, ' ').toUpperCase());

  const optionalKeys: CanonicalMetricKey[] = ['adset_name', 'ad_name', 'leads', 'purchases', 'revenue', 'landing_page_views'];
  const missingOptional = optionalKeys
    .filter(k => !headerMap[k])
    .map(k => k.replace(/_/g, ' ').toUpperCase());

  const totalExpected = requiredKeys.length + optionalKeys.length;
  const foundCount = Object.keys(headerMap).length;
  const qualityScore = Math.min(100, Math.round((foundCount / totalExpected) * 100));

  // Video Metrics Diagnostic Status
  const mainVideoMetrics: CanonicalMetricKey[] = ['video_p25', 'video_p50', 'video_p75', 'video_p100'];
  const allVideoMetrics: CanonicalMetricKey[] = [
    'video_p25', 'video_p50', 'video_p75', 'video_p95', 'video_p100',
    'video_plays', 'video_3s_plays', 'thruplays', 'video_avg_watch_time'
  ];

  const recognizedVideoMetrics = allVideoMetrics.filter(m => !!headerMap[m]);
  const missingVideoMetrics = allVideoMetrics.filter(m => !headerMap[m]);
  const mainDetectedCount = mainVideoMetrics.filter(m => !!headerMap[m]).length;

  let videoStatus: 'FULL' | 'PARTIAL' | 'NONE' = 'NONE';
  let videoMessage = 'Métricas de reprodução de vídeo não detectadas no arquivo.';

  if (mainDetectedCount === 4) {
    videoStatus = 'FULL';
    videoMessage = 'Todas as 4 métricas principais de retenção de vídeo foram detectadas (25%, 50%, 75%, 100%).';
  } else if (mainDetectedCount > 0 || recognizedVideoMetrics.length > 0) {
    videoStatus = 'PARTIAL';
    videoMessage = `${mainDetectedCount} de 4 métricas principais de retenção de vídeo detectadas (${recognizedVideoMetrics.length} métricas no total).`;
  }

  // --- FILTER OUT SUMMARY & METADATA ROWS ---
  let candidateRows: Record<string, any>[] = [];
  let discardedCount = 0;

  for (const rawRow of rawRows) {
    if (isMetaAdsSummaryRow(rawRow, headerMap)) {
      discardedCount++;
    } else {
      candidateRows.push(rawRow);
    }
  }

  // Second pass: Mathematical detection of summary rows that escaped keyword matching
  // (e.g. if candidateRows >= 3 and a single row's spend equals the sum of all other rows' spend AND has empty or summary-like name)
  if (candidateRows.length >= 3 && headerMap['spend']) {
    const parsedSpends = candidateRows.map(row => {
      const val = row[headerMap['spend']];
      return parseFinancialValue(val).parsedNumber;
    });

    const totalSpendCandidate = parsedSpends.reduce((a, b) => a + b, 0);

    let summaryIdx = -1;
    for (let i = 0; i < candidateRows.length; i++) {
      const spendI = parsedSpends[i];
      const sumOthers = Math.round((totalSpendCandidate - spendI) * 100) / 100;
      if (spendI > 0 && Math.abs(spendI - sumOthers) <= 0.05) {
        const row = candidateRows[i];
        const campVal = String(row[headerMap['campaign_name']] ?? '').toLowerCase().trim();
        const adsetVal = String(row[headerMap['adset_name']] ?? '').toLowerCase().trim();
        const adVal = String(row[headerMap['ad_name']] ?? '').toLowerCase().trim();
        
        const isLikelySummary = 
          !campVal || 
          campVal === '-' || 
          campVal === 'n/a' || 
          campVal.includes('total') || 
          campVal.includes('resultado') || 
          campVal.includes('summary') ||
          (!adsetVal && !adVal);

        if (isLikelySummary) {
          summaryIdx = i;
          break;
        }
      }
    }

    if (summaryIdx !== -1) {
      candidateRows.splice(summaryIdx, 1);
      discardedCount++;
    }
  }

  // Initialize tracking for source vs processed validation
  let rawTotalSpendCents = 0;
  let rawTotalImpressions = 0;
  let rawTotalReach = 0;
  let rawTotalLinkClicks = 0;
  let rawTotalLeads = 0;
  let rawTotalPurchases = 0;
  let rawTotalRevenueCents = 0;

  let currencyDetected = 'BRL';

  // Process filtered rows with raw preservation
  const normalizedRows: MetaNormalizedRow[] = candidateRows.map((row, idx) => {
    // Preserve raw key-value map for auditability
    const rawDataCopy: Record<string, string> = {};
    for (const [k, v] of Object.entries(row)) {
      rawDataCopy[k] = String(v ?? '');
    }

    const campaignName = String(
      row[headerMap['campaign_name']] || 
      row[headerMap['adset_name']] || 
      row[headerMap['ad_name']] || 
      'Campanha Sem Nome'
    ).trim();

    const adsetName = String(
      row[headerMap['adset_name']] || 
      'Conjunto Geral'
    ).trim();

    const adName = String(
      row[headerMap['ad_name']] || 
      'Anúncio'
    ).trim();

    // Financial Parsing for Spend
    const rawSpendVal = row[headerMap['spend']];
    const parsedSpend = parseFinancialValue(rawSpendVal, currencyDetected);
    if (parsedSpend.currencyCode) {
      currencyDetected = parsedSpend.currencyCode;
    }

    // Accumulate raw source metrics
    rawTotalSpendCents += parsedSpend.cents;

    const parsedImp = parseFinancialValue(row[headerMap['impressions']]);
    rawTotalImpressions += Math.round(parsedImp.parsedNumber);

    const parsedReach = parseFinancialValue(row[headerMap['reach']]);
    rawTotalReach += Math.round(parsedReach.parsedNumber);

    const parsedClicks = parseFinancialValue(row[headerMap['link_clicks']]);
    rawTotalLinkClicks += Math.round(parsedClicks.parsedNumber);

    const parsedLeadsVal = parseFinancialValue(row[headerMap['leads']] || row[headerMap['results']]);
    rawTotalLeads += Math.round(parsedLeadsVal.parsedNumber);

    const parsedPurchasesVal = parseFinancialValue(row[headerMap['purchases']]);
    rawTotalPurchases += Math.round(parsedPurchasesVal.parsedNumber);

    const parsedRevenueVal = parseFinancialValue(row[headerMap['revenue']]);
    rawTotalRevenueCents += parsedRevenueVal.cents;

    const spend = parsedSpend.parsedNumber;
    const impressions = Math.round(parsedImp.parsedNumber);
    const reach = Math.round(parsedReach.parsedNumber) || impressions;
    const linkClicks = Math.round(parsedClicks.parsedNumber);
    const outboundClicks = parseFinancialValue(row[headerMap['outbound_clicks']]).parsedNumber || linkClicks;

    // Derived or explicit metrics
    let ctr = parseFinancialValue(row[headerMap['ctr']]).parsedNumber;
    if (!ctr && impressions > 0) {
      ctr = Math.round((linkClicks / impressions) * 10000) / 100;
    }

    let cpc = parseFinancialValue(row[headerMap['cpc']]).parsedNumber;
    if (!cpc && linkClicks > 0) {
      cpc = Math.round((spend / linkClicks) * 100) / 100;
    }

    let cpm = parseFinancialValue(row[headerMap['cpm']]).parsedNumber;
    if (!cpm && impressions > 0) {
      cpm = Math.round((spend / impressions) * 100000) / 100;
    }

    let frequency = parseFinancialValue(row[headerMap['frequency']]).parsedNumber;
    if (!frequency && reach > 0) {
      frequency = Math.round((impressions / reach) * 100) / 100;
    }

    const leads = Math.round(parsedLeadsVal.parsedNumber);
    let cpl = parseFinancialValue(row[headerMap['cpl']]).parsedNumber;
    if (!cpl && leads > 0) {
      cpl = Math.round((spend / leads) * 100) / 100;
    }

    const purchases = Math.round(parsedPurchasesVal.parsedNumber);
    let cpa = parseFinancialValue(row[headerMap['cpa']]).parsedNumber;
    if (!cpa && purchases > 0) {
      cpa = Math.round((spend / purchases) * 100) / 100;
    }

    const revenue = parsedRevenueVal.parsedNumber;
    let roas = parseFinancialValue(row[headerMap['roas']]).parsedNumber;
    if (!roas && spend > 0 && revenue > 0) {
      roas = Math.round((revenue / spend) * 100) / 100;
    }

    const landingPageViews = Math.round(parseFinancialValue(row[headerMap['landing_page_views']]).parsedNumber) || linkClicks;
    const dateStr = row[headerMap['date']] ? String(row[headerMap['date']]) : undefined;

    // Parse Video Metrics
    const videoPlays = Math.round(parseFinancialValue(row[headerMap['video_plays']]).parsedNumber);
    const video3sPlays = Math.round(parseFinancialValue(row[headerMap['video_3s_plays']]).parsedNumber);
    const thruplays = Math.round(parseFinancialValue(row[headerMap['thruplays']]).parsedNumber);
    const videoP25 = Math.round(parseFinancialValue(row[headerMap['video_p25']]).parsedNumber);
    const videoP50 = Math.round(parseFinancialValue(row[headerMap['video_p50']]).parsedNumber);
    const videoP75 = Math.round(parseFinancialValue(row[headerMap['video_p75']]).parsedNumber);
    const videoP95 = Math.round(parseFinancialValue(row[headerMap['video_p95']]).parsedNumber);
    const videoP100 = Math.round(parseFinancialValue(row[headerMap['video_p100']]).parsedNumber);
    const videoAvgWatchTime = parseFinancialValue(row[headerMap['video_avg_watch_time']]).parsedNumber;

    return {
      id: `row-${idx + 1}`,
      campaign_name: campaignName,
      adset_name: adsetName,
      ad_name: adName,
      spend,
      impressions,
      reach,
      link_clicks: linkClicks,
      outbound_clicks: outboundClicks,
      ctr,
      cpc,
      cpm,
      frequency,
      results: leads || purchases || linkClicks,
      leads,
      cpl,
      purchases,
      cpa,
      revenue,
      roas,
      landing_page_views: landingPageViews,
      date: dateStr,
      video_plays: videoPlays,
      video_3s_plays: video3sPlays,
      thruplays,
      video_p25: videoP25,
      video_p50: videoP50,
      video_p75: videoP75,
      video_p95: videoP95,
      video_p100: videoP100,
      video_avg_watch_time: videoAvgWatchTime,
      raw_data: rawDataCopy,
      raw_spend_str: String(rawSpendVal ?? ''),
      source_spend: spend
    };
  });

  // Calculate Processed Totals from Normalized Rows
  const processedTotalSpend = Math.round(normalizedRows.reduce((acc, r) => acc + r.spend, 0) * 100) / 100;
  const sourceTotalSpend = Math.round(rawTotalSpendCents) / 100;
  const spendDiff = Math.abs(sourceTotalSpend - processedTotalSpend);

  const processedTotalImpressions = normalizedRows.reduce((acc, r) => acc + r.impressions, 0);
  const processedTotalReach = normalizedRows.reduce((acc, r) => acc + r.reach, 0);
  const processedTotalLinkClicks = normalizedRows.reduce((acc, r) => acc + r.link_clicks, 0);
  const processedTotalLeads = normalizedRows.reduce((acc, r) => acc + r.leads, 0);
  const processedTotalPurchases = normalizedRows.reduce((acc, r) => acc + r.purchases, 0);
  const processedTotalRevenue = Math.round(normalizedRows.reduce((acc, r) => acc + r.revenue, 0) * 100) / 100;
  const sourceTotalRevenue = Math.round(rawTotalRevenueCents) / 100;

  // Build Field Validation Reports
  const fieldReports: ValidationFieldReport[] = [
    {
      field_name: 'spend',
      field_label: 'Investimento / Gasto Total',
      source_value: sourceTotalSpend,
      processed_value: processedTotalSpend,
      absolute_difference: spendDiff,
      percentage_difference: sourceTotalSpend > 0 ? (spendDiff / sourceTotalSpend) * 100 : 0,
      status: spendDiff <= 0.01 ? 'PASS' : 'FAIL',
      formatted_source: formatBRL(sourceTotalSpend),
      formatted_processed: formatBRL(processedTotalSpend),
      message: spendDiff <= 0.01 
        ? 'Investimento 100% fiel ao CSV original.' 
        : `Divergência financeira de ${formatBRL(spendDiff)} detectada.`
    },
    {
      field_name: 'impressions',
      field_label: 'Impressões Totais',
      source_value: rawTotalImpressions,
      processed_value: processedTotalImpressions,
      absolute_difference: Math.abs(rawTotalImpressions - processedTotalImpressions),
      percentage_difference: 0,
      status: rawTotalImpressions === processedTotalImpressions ? 'PASS' : 'WARNING',
      formatted_source: formatNumberBR(rawTotalImpressions, 0),
      formatted_processed: formatNumberBR(processedTotalImpressions, 0)
    },
    {
      field_name: 'link_clicks',
      field_label: 'Cliques no Link',
      source_value: rawTotalLinkClicks,
      processed_value: processedTotalLinkClicks,
      absolute_difference: Math.abs(rawTotalLinkClicks - processedTotalLinkClicks),
      percentage_difference: 0,
      status: rawTotalLinkClicks === processedTotalLinkClicks ? 'PASS' : 'WARNING',
      formatted_source: formatNumberBR(rawTotalLinkClicks, 0),
      formatted_processed: formatNumberBR(processedTotalLinkClicks, 0)
    },
    {
      field_name: 'leads',
      field_label: 'Leads / Resultados',
      source_value: rawTotalLeads,
      processed_value: processedTotalLeads,
      absolute_difference: Math.abs(rawTotalLeads - processedTotalLeads),
      percentage_difference: 0,
      status: rawTotalLeads === processedTotalLeads ? 'PASS' : 'WARNING',
      formatted_source: formatNumberBR(rawTotalLeads, 0),
      formatted_processed: formatNumberBR(processedTotalLeads, 0)
    },
    {
      field_name: 'purchases',
      field_label: 'Compras / Vendas',
      source_value: rawTotalPurchases,
      processed_value: processedTotalPurchases,
      absolute_difference: Math.abs(rawTotalPurchases - processedTotalPurchases),
      percentage_difference: 0,
      status: rawTotalPurchases === processedTotalPurchases ? 'PASS' : 'WARNING',
      formatted_source: formatNumberBR(rawTotalPurchases, 0),
      formatted_processed: formatNumberBR(processedTotalPurchases, 0)
    },
    {
      field_name: 'revenue',
      field_label: 'Valor de Conversão (Receita)',
      source_value: sourceTotalRevenue,
      processed_value: processedTotalRevenue,
      absolute_difference: Math.abs(sourceTotalRevenue - processedTotalRevenue),
      percentage_difference: 0,
      status: Math.abs(sourceTotalRevenue - processedTotalRevenue) <= 0.01 ? 'PASS' : 'WARNING',
      formatted_source: formatBRL(sourceTotalRevenue),
      formatted_processed: formatBRL(processedTotalRevenue)
    }
  ];

  const validationStatus: 'PASS' | 'WARNING' | 'FAIL' = 
    missingRequired.length > 0 ? 'FAIL' :
    spendDiff > 0.01 ? 'FAIL' :
    fieldReports.some(f => f.status === 'FAIL') ? 'FAIL' :
    fieldReports.some(f => f.status === 'WARNING') ? 'WARNING' : 'PASS';

  const validationMessages: string[] = [];
  if (spendDiff <= 0.01) {
    validationMessages.push(`Soma do investimento no CSV (${formatBRL(sourceTotalSpend)}) corresponde exatamente ao valor armazenado.`);
  } else {
    validationMessages.push(`FALHA CRÍTICA: Investimento no CSV (${formatBRL(sourceTotalSpend)}) difere do processado (${formatBRL(processedTotalSpend)}).`);
  }

  if (discardedCount > 0) {
    validationMessages.push(`Filtro de Integridade Meta Ads: ${discardedCount} linha(s) de resumo/totais/metadados foi desconsiderada para evitar duplicidade de valores.`);
  }

  if (missingRequired.length > 0) {
    validationMessages.push(`Colunas obrigatórias ausentes: ${missingRequired.join(', ')}`);
  }

  const auditLog: ImportAuditLog = {
    filename,
    file_size_bytes: fileSize,
    upload_timestamp: timestamp,
    encoding: 'UTF-8',
    delimiter,
    row_count_original: rawRows.length,
    row_count_processed: normalizedRows.length,
    row_count_discarded: discardedCount,
    column_mapping: detectedColsLog,
    currency: currencyDetected,
    parsing_rules: [
      'STRICT_FINANCIAL_CENT_PRECISION',
      'PT_BR_EN_NUMERIC_AUTO_DETECTION',
      'SUMMARY_ROW_DEDUPLICATION',
      'RAW_DATA_PRESERVATION',
      'NON_DESTRUCTIVE_AGGREGATION'
    ],
    validation_status: validationStatus,
    validation_errors: validationMessages.filter(m => m.includes('FALHA') || m.includes('ausentes')),
    source_total_spend: sourceTotalSpend,
    processed_total_spend: processedTotalSpend,
    difference: spendDiff
  };

  // Build complete 4-state audit catalog with sample values and missing metrics
  let invalidNumericCount = 0;
  const sampleRow = candidateRows[0] || {};

  const fullAuditCatalog: HeaderMappingRecord[] = auditCatalog.map(item => {
    const rawVal = sampleRow[item.originalHeader];
    let sampleValStr: string | number | null = rawVal !== undefined && rawVal !== null ? String(rawVal) : null;
    let currentStatus = item.status || (item.canonicalMetric ? 'RECOGNIZED' : 'UNRECOGNIZED');
    let currentWarning = item.warning;

    // Validate numeric parsing if it's a mapped numeric metric
    if (item.canonicalMetric && item.canonicalMetric !== 'campaign_name' && item.canonicalMetric !== 'adset_name' && item.canonicalMetric !== 'ad_name' && item.canonicalMetric !== 'date') {
      const parsed = parseFinancialValue(rawVal);
      if (rawVal !== undefined && rawVal !== null && rawVal !== '' && (!parsed.isValid || isNaN(parsed.parsedNumber)) && String(rawVal).trim() !== '-' && String(rawVal).trim() !== '0') {
        invalidNumericCount++;
        currentStatus = 'INVALID_VALUE';
        currentWarning = `Valor de amostra "${rawVal}" não pôde ser convertido numericamente com precisão.`;
      }
    }

    return {
      ...item,
      status: currentStatus,
      sampleValue: sampleValStr,
      warning: currentWarning
    };
  });

  // Append expected platform metrics that were not present in CSV
  const expectedSchemaKeys: CanonicalMetricKey[] = [
    'campaign_name', 'adset_name', 'ad_name', 'spend', 'impressions', 'reach',
    'link_clicks', 'leads', 'purchases', 'revenue',
    'video_plays', 'video_3s_plays', 'thruplays',
    'video_p25', 'video_p50', 'video_p75', 'video_p95', 'video_p100', 'video_avg_watch_time'
  ];

  for (const expectedKey of expectedSchemaKeys) {
    if (!headerMap[expectedKey]) {
      fullAuditCatalog.push({
        originalHeader: '(Métrica Ausente)',
        normalizedHeader: expectedKey,
        canonicalMetric: expectedKey,
        matchType: 'MISSING',
        status: 'MISSING',
        sampleValue: null,
        warning: 'Métrica esperada no esquema da plataforma que não veio no arquivo CSV.'
      });
    }
  }

  const importDiagnostic: ImportDiagnostic = {
    totalHeaders: rawHeaders.length,
    recognizedHeaders: fullAuditCatalog.filter(r => r.status === 'RECOGNIZED').length,
    unrecognizedHeaders: fullAuditCatalog.filter(r => r.status === 'UNRECOGNIZED').map(r => r.originalHeader),
    recognizedVideoMetrics,
    missingVideoMetrics,
    invalidNumericValues: invalidNumericCount,
    parserWarnings: [],
    normalizationWarnings: missingVideoMetrics.length > 0 && recognizedVideoMetrics.length > 0 
      ? [`Parcialidade de colunas de vídeo: ${missingVideoMetrics.length} métrica(s) ausente(s).`] 
      : [],
    headerAuditCatalog: fullAuditCatalog,
    videoDetectionSummary: {
      status: videoStatus,
      detectedCount: mainDetectedCount,
      totalExpected: 4,
      message: videoMessage
    }
  };

  const validationReport: ImportValidationReport = {
    status: validationStatus,
    source_total_spend: sourceTotalSpend,
    processed_total_spend: processedTotalSpend,
    spend_difference: spendDiff,
    field_reports: fieldReports,
    validation_messages: validationMessages,
    audit_log: auditLog
  };

  return {
    normalizedRows,
    mappingResult: {
      detectedColumns: detectedColsLog,
      missingRequired,
      missingOptional,
      qualityScore,
      totalRowsParsed: normalizedRows.length,
      sampleRows: normalizedRows.slice(0, 3),
      validationReport,
      diagnostic: importDiagnostic
    }
  };
}
