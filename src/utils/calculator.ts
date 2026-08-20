import { MetaNormalizedRow, MetricSummary, EntityMetrics, FunnelStage } from '../types';

/**
 * Calculates aggregated metrics from a list of normalized rows safely
 */
export function calculateMetricSummary(rows: MetaNormalizedRow[]): MetricSummary {
  if (!rows || rows.length === 0) {
    return {
      spend: 0,
      impressions: 0,
      reach: 0,
      frequency: 1,
      link_clicks: 0,
      ctr: 0,
      cpc: 0,
      cpm: 0,
      results: 0,
      leads: 0,
      cpl: 0,
      purchases: 0,
      cpa: 0,
      revenue: 0,
      roas: 0,
      landing_page_views: 0,
      landing_page_conversion_rate: 0
    };
  }

  // Integer cents arithmetic to avoid float addition drift
  const spendCents = rows.reduce((acc, r) => acc + Math.round((r.spend || 0) * 100), 0);
  const revenueCents = rows.reduce((acc, r) => acc + Math.round((r.revenue || 0) * 100), 0);
  
  const spend = spendCents / 100;
  const revenue = revenueCents / 100;

  const impressions = rows.reduce((acc, r) => acc + (r.impressions || 0), 0);
  const reach = rows.reduce((acc, r) => acc + (r.reach || 0), 0);
  const linkClicks = rows.reduce((acc, r) => acc + (r.link_clicks || 0), 0);
  const results = rows.reduce((acc, r) => acc + (r.results || 0), 0);
  const leads = rows.reduce((acc, r) => acc + (r.leads || 0), 0);
  const purchases = rows.reduce((acc, r) => acc + (r.purchases || 0), 0);
  const landingPageViews = rows.reduce((acc, r) => acc + (r.landing_page_views || 0), 0);

  // Recalculate derived metrics strictly from aggregated totals
  const ctr = impressions > 0 ? Math.round((linkClicks / impressions) * 10000) / 100 : 0;
  const cpc = linkClicks > 0 ? Math.round((spend / linkClicks) * 100) / 100 : 0;
  const cpm = impressions > 0 ? Math.round((spend / impressions) * 100000) / 100 : 0;
  const frequency = reach > 0 ? Math.round((impressions / reach) * 100) / 100 : 1;
  
  const cpl = leads > 0 ? Math.round((spend / leads) * 100) / 100 : 0;
  const cpa = purchases > 0 ? Math.round((spend / purchases) * 100) / 100 : 0;
  const roas = spend > 0 && revenue > 0 ? Math.round((revenue / spend) * 100) / 100 : 0;
  const lpConvRate = landingPageViews > 0 && leads > 0 
    ? Math.round((leads / landingPageViews) * 10000) / 100 
    : 0;

  return {
    spend,
    impressions,
    reach: reach || impressions,
    frequency,
    link_clicks: linkClicks,
    ctr,
    cpc,
    cpm,
    results,
    leads,
    cpl,
    purchases,
    cpa,
    revenue,
    roas,
    landing_page_views: landingPageViews,
    landing_page_conversion_rate: lpConvRate
  };
}

/**
 * Groups rows by key (e.g., campaign_name, adset_name, or ad_name)
 */
export function groupRowsByEntity(
  rows: MetaNormalizedRow[], 
  entityKey: 'campaign_name' | 'adset_name' | 'ad_name'
): Map<string, MetaNormalizedRow[]> {
  const map = new Map<string, MetaNormalizedRow[]>();
  
  for (const row of rows) {
    const key = row[entityKey] || 'N/A';
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key)!.push(row);
  }

  return map;
}

/**
 * Builds funnel stages
 */
export function buildFunnelData(summary: MetricSummary): FunnelStage[] {
  const { impressions, link_clicks, landing_page_views, leads, purchases } = summary;

  const stage1: FunnelStage = {
    stage: 'impressions',
    label: 'Impressões',
    count: impressions,
    conversionFromPrev: 100,
    dropoffFromPrev: 0
  };

  const stage2Conv = impressions > 0 ? Number(((link_clicks / impressions) * 100).toFixed(2)) : 0;
  const stage2: FunnelStage = {
    stage: 'link_clicks',
    label: 'Cliques no Link (Anúncio)',
    count: link_clicks,
    conversionFromPrev: stage2Conv,
    dropoffFromPrev: Number((100 - stage2Conv).toFixed(2)),
    isBottleneck: stage2Conv < 1.0 && impressions > 1000
  };

  const lpViews = landing_page_views || link_clicks;
  const stage3Conv = link_clicks > 0 ? Number(((lpViews / link_clicks) * 100).toFixed(2)) : 0;
  const stage3: FunnelStage = {
    stage: 'landing_page_views',
    label: 'Visitas à Página de Destino',
    count: lpViews,
    conversionFromPrev: stage3Conv,
    dropoffFromPrev: Number((100 - stage3Conv).toFixed(2)),
    isBottleneck: stage3Conv < 60 && link_clicks > 50
  };

  const stage4Conv = lpViews > 0 ? Number(((leads / lpViews) * 100).toFixed(2)) : 0;
  const stage4: FunnelStage = {
    stage: 'leads',
    label: 'Leads / Cadastros',
    count: leads,
    conversionFromPrev: stage4Conv,
    dropoffFromPrev: Number((100 - stage4Conv).toFixed(2)),
    isBottleneck: stage4Conv < 15 && lpViews > 50
  };

  const stage5Conv = leads > 0 ? Number(((purchases / leads) * 100).toFixed(2)) : (purchases > 0 ? 100 : 0);
  const stage5: FunnelStage = {
    stage: 'purchases',
    label: 'Vendas / Compras',
    count: purchases,
    conversionFromPrev: stage5Conv,
    dropoffFromPrev: Number((100 - stage5Conv).toFixed(2)),
    isBottleneck: stage5Conv < 5 && leads > 20
  };

  return [stage1, stage2, stage3, stage4, stage5];
}
