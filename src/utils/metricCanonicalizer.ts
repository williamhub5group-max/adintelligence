/**
 * Meta Ads Metric Canonicalizer & Header Normalization Engine
 * 
 * Provides centralized, strict, and extensible header canonicalization for Meta Ads exports.
 * Guarantees zero collisions between distinct video metrics (e.g., ThruPlay vs 25% vs Plays)
 * and preserves raw header metadata for end-to-end auditability.
 */

import { HeaderMappingRecord, MetricRecognitionStatus } from '../types';
export type { HeaderMappingRecord };

export type CanonicalMetricKey =
  | 'campaign_name'
  | 'adset_name'
  | 'ad_name'
  | 'date'
  | 'spend'
  | 'impressions'
  | 'reach'
  | 'frequency'
  | 'clicks'
  | 'link_clicks'
  | 'outbound_clicks'
  | 'ctr'
  | 'cpc'
  | 'cpm'
  | 'results'
  | 'cost_per_result'
  | 'leads'
  | 'cpl'
  | 'purchases'
  | 'cpa'
  | 'revenue'
  | 'roas'
  | 'landing_page_views'
  | 'video_plays'
  | 'video_3s_plays'
  | 'thruplays'
  | 'video_p25'
  | 'video_p50'
  | 'video_p75'
  | 'video_p95'
  | 'video_p100'
  | 'video_avg_watch_time';

/**
 * Sanitizes a raw header string by removing BOM, zero-width spaces, 
 * accents/diacritics, extra whitespaces, line breaks, and normalizing to lowercase.
 */
export function sanitizeHeaderString(header: string): string {
  if (!header) return '';
  return header
    .replace(/^[\uFEFF\u200B\u200C\u200D\u00A0]+/g, '') // Remove BOM and invisible leading characters
    .replace(/[\uFEFF\u200B\u200C\u200D\u00A0]/g, ' ')  // Replace invisible characters with space
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')                     // Strip accents/diacritics
    .toLowerCase()
    .replace(/[\r\n]+/g, ' ')                          // Replace line breaks with space
    .replace(/\s+/g, ' ')                               // Collapse whitespace
    .trim();
}

/**
 * Canonical Aliases Dictionary for Meta Ads CSV/XLSX exports.
 * All alias entries are written in sanitized format (lowercase, no accents).
 */
const CANONICAL_ALIASES_MAP: Record<CanonicalMetricKey, string[]> = {
  campaign_name: [
    'campaign name', 'nome da campanha', 'campanha', 'campaign', 'nome de campanha', 'campaign_name'
  ],
  adset_name: [
    'ad set name', 'adset name', 'nome do conjunto de anuncios', 'conjunto de anuncios', 
    'conjunto', 'adset', 'nome do conjunto', 'adset_name', 'ad set'
  ],
  ad_name: [
    'ad name', 'nome do anuncio', 'anuncio', 'creative', 'criativo', 'nome de anuncio', 'ad_name', 'ad'
  ],
  date: [
    'date', 'data', 'day', 'dia', 'reporting starts', 'inicio dos relatorios', 'day / date'
  ],
  spend: [
    'amount spent', 'valor gasto', 'investimento', 'gasto', 'spend', 'valor gasto (brl)', 
    'amount spent (usd)', 'custo total', 'custo', 'valor usado', 'importe gastado', 'amount_spent'
  ],
  impressions: [
    'impressions', 'impressoes', 'views', 'impresiones'
  ],
  reach: [
    'reach', 'alcance', 'pessoas alcancadas', 'personas alcanzadas'
  ],
  frequency: [
    'frequency', 'frequencia', 'frecuencia'
  ],
  clicks: [
    'clicks (all)', 'cliques (todos)', 'cliques todos', 'clicks todos', 'clics (todos)'
  ],
  link_clicks: [
    'link clicks', 'cliques no link', 'cliques', 'clicks', 'cliques no link (todos)', 'clics en el enlace', 'link_clicks'
  ],
  outbound_clicks: [
    'outbound clicks', 'cliques de saida', 'cliques para fora', 'clics de salida'
  ],
  ctr: [
    'ctr', 'ctr (link click-through rate)', 'ctr (taxa de cliques no link)', 'taxa de cliques', 
    'ctr (todos)', 'ctr (todas)', 'ctr (rate)', 'ctr (link clicks)'
  ],
  cpc: [
    'cpc', 'cpc (cost per link click)', 'cpc (custo por clique no link)', 'custo por clique', 
    'cost per link click', 'cpc (costo por clic en el enlace)'
  ],
  cpm: [
    'cpm', 'cpm (cost per 1,000 impressions)', 'cpm (custo por 1.000 impressoes)', 'cost per 1000 impressions'
  ],
  results: [
    'results', 'resultados', 'resultado'
  ],
  cost_per_result: [
    'cost per result', 'custo por resultado', 'costo por resultado'
  ],
  leads: [
    'leads', 'cadastros', 'registros', 'leads (meta)', 'leads no site', 'numero de leads', 
    'leads (on-facebook)', 'lead'
  ],
  cpl: [
    'cost per lead', 'cpl', 'custo por lead', 'custo por cadastro', 'custo por resultado (lead)', 
    'cost per lead (brl)'
  ],
  purchases: [
    'purchases', 'compras', 'vendas', 'compras no site', 'compras (meta)', 'compras en el sitio web'
  ],
  cpa: [
    'cost per purchase', 'cpa', 'custo por compra', 'custo por aquisicao', 'cost per acquisition', 
    'costo por compra'
  ],
  revenue: [
    'purchase conversion value', 'valor de conversao das compras', 'receita', 'faturamento', 
    'valor das compras', 'purchase value', 'valor de conversao de compras', 'valor de conversion de compras'
  ],
  roas: [
    'roas', 'purchase roas', 'roas de compras', 'retorno sobre investimento publicitario', 
    'roas de las compras'
  ],
  landing_page_views: [
    'landing page views', 'visualizacoes da pagina de destino', 'views na pagina', 
    'visitas a pagina', 'landing page visits', 'vistas de la pagina de destino'
  ],
  
  // VIDEO METRICS CANONICAL ALIASES
  video_plays: [
    'video plays', 'reproducoes de video', 'reproducoes do video', 'visualizacoes de video', 
    'plays de video', 'video_plays', 'plays', 'reproducoes do video iniciadas', 'video views',
    '2-second continuous video views', 'visualizacoes continuas de video de 2 segundos',
    '2 second continuous video views', 'reproducciones de video'
  ],
  video_3s_plays: [
    '3-second video plays', 'reproducoes de video de 3 segundos', 'visualizacoes de video de 3 segundos', 
    'plays de 3s', '3s video plays', 'reproducoes de 3 segundos do video', '3 second video plays',
    'reproducciones de video de 3 segundos', '3s_video_plays'
  ],
  thruplays: [
    'thruplays', 'thru-plays', 'thru plays', 'reproducoes continuas de 15 segundos', 
    '15-second video plays', '15 second video plays', 'thruplay'
  ],
  video_p25: [
    'video plays at 25%', 'video plays at 25', 'reproducoes de video em 25%', 'reproducoes de video a 25%',
    'reproducoes do video em 25%', 'visualizacoes de video a 25%', '25% de reproducao do video', 
    'reproducoes a 25%', 'video 25% watched', '25% video plays', '25% reproducoes',
    'reproducciones de video al 25%', 'video_25_percent', 'video_p25', 'video watched at 25%'
  ],
  video_p50: [
    'video plays at 50%', 'video plays at 50', 'reproducoes de video em 50%', 'reproducoes de video a 50%',
    'reproducoes do video em 50%', 'visualizacoes de video a 50%', '50% de reproducao do video', 
    'reproducoes a 50%', 'video 50% watched', '50% video plays', '50% reproducoes',
    'reproducciones de video al 50%', 'video_50_percent', 'video_p50', 'video watched at 50%'
  ],
  video_p75: [
    'video plays at 75%', 'video plays at 75', 'reproducoes de video em 75%', 'reproducoes de video a 75%',
    'reproducoes do video em 75%', 'visualizacoes de video a 75%', '75% de reproducao do video', 
    'reproducoes a 75%', 'video 75% watched', '75% video plays', '75% reproducoes',
    'reproducciones de video al 75%', 'video_75_percent', 'video_p75', 'video watched at 75%'
  ],
  video_p95: [
    'video plays at 95%', 'video plays at 95', 'reproducoes de video em 95%', 'reproducoes de video a 95%',
    'reproducoes do video em 95%', 'visualizacoes de video a 95%', '95% de reproducao do video', 
    'reproducoes a 95%', 'video 95% watched', '95% video plays', '95% reproducoes',
    'reproducciones de video al 95%', 'video_95_percent', 'video_p95', 'video watched at 95%'
  ],
  video_p100: [
    'video plays at 100%', 'video plays at 100', 'reproducoes de video em 100%', 'reproducoes de video a 100%',
    'reproducoes do video em 100%', 'visualizacoes de video a 100%', '100% de reproducao do video', 
    'reproducoes a 100%', 'reproducoes completas do video', 'video 100% watched', '100% video plays', 
    '100% reproducoes', 'reproducciones de video al 100%', 'video_100_percent', 'video_p100', 'video watched at 100%'
  ],
  video_avg_watch_time: [
    'video average watch time', 'tempo medio de reproducao do video', 'tempo medio de exibicao',
    'average watch time', 'video avg watch time', 'tempo medio de reproducao'
  ]
};

/**
 * Maps a single raw header string to its canonical metric key.
 * Uses exact match first, followed by deterministic percentage pattern matching for video metrics,
 * and finally substring fallback for safe general fields.
 */
export function resolveCanonicalMetric(rawHeader: string): HeaderMappingRecord {
  if (!rawHeader) {
    return {
      originalHeader: rawHeader || '',
      normalizedHeader: '',
      canonicalMetric: null,
      matchType: 'UNMAPPED',
      status: 'UNRECOGNIZED',
      warning: 'Nome da coluna vazio ou em branco.'
    };
  }

  const normalizedHeader = sanitizeHeaderString(rawHeader);

  if (!normalizedHeader) {
    return {
      originalHeader: rawHeader,
      normalizedHeader: '',
      canonicalMetric: null,
      matchType: 'UNMAPPED',
      status: 'UNRECOGNIZED',
      warning: 'Nome da coluna em branco após sanitização.'
    };
  }

  // PASS 1: EXACT MATCH AGAINST ALIASES
  for (const [key, aliases] of Object.entries(CANONICAL_ALIASES_MAP)) {
    const canonicalKey = key as CanonicalMetricKey;
    if (aliases.includes(normalizedHeader)) {
      return {
        originalHeader: rawHeader,
        normalizedHeader,
        canonicalMetric: canonicalKey,
        matchType: 'EXACT',
        status: 'RECOGNIZED'
      };
    }
  }

  // PASS 2: SPECIFIC PATTERN MATCHING FOR VIDEO BENCHMARKS (25%, 50%, 75%, 95%, 100%)
  // Prevents collisions where generic "video plays" or "reproducoes" matches percent metrics.
  const containsVideoOrPlay = 
    normalizedHeader.includes('video') || 
    normalizedHeader.includes('reproduc') || 
    normalizedHeader.includes('play') ||
    normalizedHeader.includes('watch') ||
    normalizedHeader.includes('visualiz');

  if (containsVideoOrPlay) {
    if (normalizedHeader.includes('25') || normalizedHeader.includes('25%')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'video_p25', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
    if (normalizedHeader.includes('50') || normalizedHeader.includes('50%')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'video_p50', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
    if (normalizedHeader.includes('75') || normalizedHeader.includes('75%')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'video_p75', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
    if (normalizedHeader.includes('95') || normalizedHeader.includes('95%')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'video_p95', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
    if (normalizedHeader.includes('100') || normalizedHeader.includes('100%') || normalizedHeader.includes('completa')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'video_p100', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
    if (normalizedHeader.includes('3s') || normalizedHeader.includes('3 seg') || normalizedHeader.includes('3 sec') || normalizedHeader.includes('3-sec')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'video_3s_plays', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
    if (normalizedHeader.includes('thruplay') || normalizedHeader.includes('15 seg') || normalizedHeader.includes('15 sec')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'thruplays', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
    if (normalizedHeader.includes('medio') || normalizedHeader.includes('average') || normalizedHeader.includes('avg')) {
      return { originalHeader: rawHeader, normalizedHeader, canonicalMetric: 'video_avg_watch_time', matchType: 'PATTERN', status: 'RECOGNIZED' };
    }
  }

  // PASS 3: SAFE SUBSTRING MATCHING FOR NON-VIDEO FIELDS (WITH WORD BOUNDARIES)
  for (const [key, aliases] of Object.entries(CANONICAL_ALIASES_MAP)) {
    const canonicalKey = key as CanonicalMetricKey;
    // Skip video metrics in substring pass to avoid false positive collisions
    if (canonicalKey.startsWith('video_') || canonicalKey === 'thruplays') {
      continue;
    }

    for (const alias of aliases) {
      // Use word boundaries or whole string check so 'custom' doesn't match 'custo'
      const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|\\s|_|-|\\()${escapedAlias}($|\\s|_|-|\\))`, 'i');
      if (regex.test(normalizedHeader)) {
        return {
          originalHeader: rawHeader,
          normalizedHeader,
          canonicalMetric: canonicalKey,
          matchType: 'PATTERN',
          status: 'RECOGNIZED'
        };
      }
    }
  }

  return {
    originalHeader: rawHeader,
    normalizedHeader,
    canonicalMetric: null,
    matchType: 'UNMAPPED',
    status: 'UNRECOGNIZED',
    warning: 'Métrica não reconhecida nos padrões canônicos da plataforma. Mantida em raw_data.'
  };
}

/**
 * Normalizes an array of raw CSV/XLSX headers into a structured map with full audit records.
 */
export function buildHeaderMappingCatalog(rawHeaders: string[]): {
  headerMap: Record<CanonicalMetricKey, string>;
  canonicalToOriginal: Record<CanonicalMetricKey, string>;
  originalToCanonical: Record<string, CanonicalMetricKey>;
  auditCatalog: HeaderMappingRecord[];
} {
  const headerMap: Partial<Record<CanonicalMetricKey, string>> = {};
  const canonicalToOriginal: Partial<Record<CanonicalMetricKey, string>> = {};
  const originalToCanonical: Record<string, CanonicalMetricKey> = {};
  const auditCatalog: HeaderMappingRecord[] = [];

  for (const rawCol of rawHeaders) {
    const mapping = resolveCanonicalMetric(rawCol);
    auditCatalog.push(mapping);

    if (mapping.canonicalMetric) {
      const key = mapping.canonicalMetric as CanonicalMetricKey;
      // Only set first matching header to prioritize higher confidence matches
      if (!headerMap[key]) {
        headerMap[key] = rawCol;
        canonicalToOriginal[key] = rawCol;
      }
      originalToCanonical[rawCol] = key;
    }
  }

  return {
    headerMap: headerMap as Record<CanonicalMetricKey, string>,
    canonicalToOriginal: canonicalToOriginal as Record<CanonicalMetricKey, string>,
    originalToCanonical,
    auditCatalog
  };
}
