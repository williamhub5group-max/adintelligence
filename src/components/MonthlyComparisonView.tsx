import React, { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Layers,
  Film,
  Compass,
  Zap,
  Info,
  HelpCircle,
  Clock,
  Video,
  ShieldCheck,
  Flame,
  Search,
  Filter,
  BarChart2
} from 'lucide-react';
import {
  MonthlyHistoricalItemMeta,
  MonthlyAnalysisHistoryRecord,
  MonthlyComparisonResult,
  CampaignComparisonItem,
  CreativeComparisonItem
} from '../types';
import { fetchMonthlyHistoryById } from '../utils/historyService';
import { generateMonthlyComparison } from '../utils/monthlyComparator';
import { formatDateBR, sortHistoriesChronologically } from '../utils/periodDetector';

interface MonthlyComparisonViewProps {
  histories: MonthlyHistoricalItemMeta[];
  initialPrimaryId?: string;
  initialReferenceId?: string;
  onBackToHistory: () => void;
  onOpenSingleHistory: (id: string) => void;
}

export default function MonthlyComparisonView({
  histories,
  initialPrimaryId,
  initialReferenceId,
  onBackToHistory,
  onOpenSingleHistory
}: MonthlyComparisonViewProps) {
  // Sort histories ascending chronologically
  const sortedHistories = useMemo(() => {
    return sortHistoriesChronologically(histories);
  }, [histories]);

  // Determine initial selected IDs
  // By default: Primary = most recent month (last in sorted list), Reference = penultimate month
  const defaultPrimaryId = useMemo(() => {
    if (initialPrimaryId && sortedHistories.some(h => h.id === initialPrimaryId)) {
      return initialPrimaryId;
    }
    return sortedHistories.length >= 1 ? sortedHistories[sortedHistories.length - 1].id : '';
  }, [initialPrimaryId, sortedHistories]);

  const defaultReferenceId = useMemo(() => {
    if (initialReferenceId && sortedHistories.some(h => h.id === initialReferenceId) && initialReferenceId !== defaultPrimaryId) {
      return initialReferenceId;
    }
    // Find preceding month
    const primaryIdx = sortedHistories.findIndex(h => h.id === defaultPrimaryId);
    if (primaryIdx > 0) {
      return sortedHistories[primaryIdx - 1].id;
    }
    // If primary was index 0, pick index 1 if exists
    if (sortedHistories.length >= 2) {
      return sortedHistories.find(h => h.id !== defaultPrimaryId)?.id || '';
    }
    return '';
  }, [initialReferenceId, sortedHistories, defaultPrimaryId]);

  const [primaryId, setPrimaryId] = useState<string>(defaultPrimaryId);
  const [referenceId, setReferenceId] = useState<string>(defaultReferenceId);

  const [primaryRecord, setPrimaryRecord] = useState<MonthlyAnalysisHistoryRecord | null>(null);
  const [referenceRecord, setReferenceRecord] = useState<MonthlyAnalysisHistoryRecord | null>(null);
  const [isLoadingRecords, setIsLoadingRecords] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Active sub-view tab
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'CAMPAIGNS' | 'CREATIVES' | 'RETENTION' | 'ACTIONS'>('OVERVIEW');

  // Table Filters
  const [campaignSearch, setCampaignSearch] = useState<string>('');
  const [campaignFilter, setCampaignFilter] = useState<'ALL' | 'BOTH' | 'NEW' | 'PAUSED'>('ALL');
  const [creativeSearch, setCreativeSearch] = useState<string>('');
  const [creativeFilter, setCreativeFilter] = useState<'ALL' | 'FATIGUE' | 'IMPROVED' | 'DECLINED' | 'NEW'>('ALL');

  // Load records when primaryId or referenceId change
  useEffect(() => {
    if (!primaryId || !referenceId) return;
    if (primaryId === referenceId) return;

    let isMounted = true;
    setIsLoadingRecords(true);
    setLoadError(null);

    Promise.all([
      fetchMonthlyHistoryById(primaryId),
      fetchMonthlyHistoryById(referenceId)
    ])
      .then(([pRec, rRec]) => {
        if (!isMounted) return;
        if (!pRec || !rRec) {
          setLoadError('Não foi possível carregar os dados detalhados de um dos períodos selecionados.');
          setIsLoadingRecords(false);
          return;
        }
        setPrimaryRecord(pRec);
        setReferenceRecord(rRec);
        setIsLoadingRecords(false);
      })
      .catch(err => {
        if (!isMounted) return;
        console.error('Erro ao carregar registros comparativos:', err);
        setLoadError('Ocorreu um erro ao carregar os históricos para comparação.');
        setIsLoadingRecords(false);
      });

    return () => {
      isMounted = false;
    };
  }, [primaryId, referenceId]);

  // Compute comparison results
  const comparisonResult: MonthlyComparisonResult | null = useMemo(() => {
    if (!primaryRecord || !referenceRecord) return null;
    return generateMonthlyComparison(primaryRecord, referenceRecord);
  }, [primaryRecord, referenceRecord]);

  // Swap periods action
  const handleSwapPeriods = () => {
    const temp = primaryId;
    setPrimaryId(referenceId);
    setReferenceId(temp);
  };

  // Filtered Campaigns
  const filteredCampaigns = useMemo(() => {
    if (!comparisonResult) return [];
    return comparisonResult.campaignComparisons.filter(camp => {
      const matchSearch = camp.name.toLowerCase().includes(campaignSearch.toLowerCase());
      if (!matchSearch) return false;
      if (campaignFilter === 'BOTH') return camp.presenceStatus === 'present_in_both';
      if (campaignFilter === 'NEW') return camp.presenceStatus === 'new_in_primary';
      if (campaignFilter === 'PAUSED') return camp.presenceStatus === 'only_in_reference';
      return true;
    });
  }, [comparisonResult, campaignSearch, campaignFilter]);

  // Filtered Creatives
  const filteredCreatives = useMemo(() => {
    if (!comparisonResult) return [];
    return comparisonResult.creativeComparisons.filter(c => {
      const matchSearch = c.name.toLowerCase().includes(creativeSearch.toLowerCase()) || 
                          c.campaignName.toLowerCase().includes(creativeSearch.toLowerCase());
      if (!matchSearch) return false;
      if (creativeFilter === 'FATIGUE') return c.possibleFatigue;
      if (creativeFilter === 'IMPROVED') return c.classification === 'improved';
      if (creativeFilter === 'DECLINED') return c.classification === 'declined';
      if (creativeFilter === 'NEW') return c.presenceStatus === 'new_in_primary';
      return true;
    });
  }, [comparisonResult, creativeSearch, creativeFilter]);

  // Check state: Less than 2 histories
  if (sortedHistories.length < 2) {
    return (
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-12 text-center space-y-5 max-w-2xl mx-auto">
        <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center mx-auto text-amber-400">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white">Comparação Mensal Requer ao Menos 2 Meses</h3>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-md mx-auto">
            {sortedHistories.length === 0
              ? 'Você ainda não possui nenhum mês arquivado no Histórico. Importe relatórios de pelo menos dois meses para habilitar a análise comparativa.'
              : 'Você possui 1 mês arquivado no Histórico. Importe mais um relatório mensal para comparar a evolução entre períodos.'}
          </p>
        </div>
        <button
          onClick={onBackToHistory}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao Histórico</span>
        </button>
      </div>
    );
  }

  // Format Helper for Currency and Numbers
  const formatVal = (val: number | null | undefined, type: string) => {
    if (val === null || val === undefined) return '—';
    if (type === 'currency') return `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    if (type === 'integer') return val.toLocaleString('pt-BR');
    if (type === 'decimal') return val.toFixed(2).replace('.', ',');
    if (type === 'percentage') return `${val.toFixed(2).replace('.', ',')}%`;
    if (type === 'multiplier') return `${val.toFixed(2)}x`;
    return String(val);
  };

  return (
    <div id="monthly-comparison-view" className="space-y-6">
      
      {/* Top Header & Navigation */}
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <button
            onClick={onBackToHistory}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para Lista do Histórico</span>
          </button>
          
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Comparativo Mensal de Performance
              </h2>
              <p className="text-xs text-zinc-400">
                Avalie a evolução de <strong className="text-white">{comparisonResult?.primaryMonthLabel || 'Mês Principal'}</strong> em relação a <strong className="text-zinc-300">{comparisonResult?.referenceMonthLabel || 'Mês de Referência'}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="flex items-center gap-2">
          {primaryId && (
            <button
              onClick={() => onOpenSingleHistory(primaryId)}
              className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-200 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>Ver {comparisonResult?.primaryMonthLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Period Selection Controls Bar */}
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-center">
          
          {/* Primary Month Picker (5 cols) */}
          <div className="lg:col-span-5 bg-zinc-950/80 border border-blue-500/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                Mês Principal (Em Avaliação)
              </span>
              {comparisonResult?.primaryCoverageStatus === 'partial_month' && (
                <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">
                  Parcial ({comparisonResult.primaryDays} dias)
                </span>
              )}
            </div>
            
            <select
              id="select-primary-month"
              value={primaryId}
              onChange={(e) => setPrimaryId(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3.5 py-2 text-sm font-semibold text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {sortedHistories.map(h => (
                <option key={h.id} value={h.id} disabled={h.id === referenceId}>
                  {h.month_label} {h.coverage_status === 'partial_month' ? '(Período Parcial)' : ''} {h.id === referenceId ? '— (Selecionado como Referência)' : ''}
                </option>
              ))}
            </select>

            <div className="text-[11px] text-zinc-400 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              <span>{primaryRecord ? `${formatDateBR(primaryRecord.period_start)} até ${formatDateBR(primaryRecord.period_end)}` : 'Carregando...'}</span>
            </div>
          </div>

          {/* Swap Button (1 col) */}
          <div className="lg:col-span-1 flex justify-center">
            <button
              id="btn-swap-comparison-periods"
              onClick={handleSwapPeriods}
              title="Inverter ordem da comparação"
              className="p-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white rounded-xl transition-all cursor-pointer shadow-sm hover:scale-105"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Reference Month Picker (5 cols) */}
          <div className="lg:col-span-5 bg-zinc-950/80 border border-zinc-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-500" />
                Mês de Referência (Base de Comparação)
              </span>
              {comparisonResult?.referenceCoverageStatus === 'partial_month' && (
                <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">
                  Parcial ({comparisonResult.referenceDays} dias)
                </span>
              )}
            </div>

            <select
              id="select-reference-month"
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3.5 py-2 text-sm font-semibold text-white focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {sortedHistories.map(h => (
                <option key={h.id} value={h.id} disabled={h.id === primaryId}>
                  {h.month_label} {h.coverage_status === 'partial_month' ? '(Período Parcial)' : ''} {h.id === primaryId ? '— (Selecionado como Principal)' : ''}
                </option>
              ))}
            </select>

            <div className="text-[11px] text-zinc-400 flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              <span>{referenceRecord ? `${formatDateBR(referenceRecord.period_start)} até ${formatDateBR(referenceRecord.period_end)}` : 'Carregando...'}</span>
            </div>
          </div>

        </div>

        {/* Asymmetric period callout banner if applicable */}
        {comparisonResult?.isAsymmetricPeriod && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200/90 leading-relaxed">
              <strong>Atenção para assimetria de dias:</strong> O período principal ({comparisonResult.primaryDays} dias) e o de referência ({comparisonResult.referenceDays} dias) possuem durações diferentes. Para volumes absolutos (investimento, leads, cliques), avalie também o ritmo diário para evitar conclusões distorcidas.
            </div>
          </div>
        )}
      </div>

      {/* Loading Indicator */}
      {isLoadingRecords && (
        <div className="py-20 text-center space-y-3 bg-[#050811] border border-[#141b2d] rounded-2xl">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-zinc-400 font-medium">Cruzando datasets e recalculando matriz comparativa...</p>
        </div>
      )}

      {/* Load Error */}
      {loadError && (
        <div className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center space-y-2">
          <AlertTriangle className="w-6 h-6 text-rose-400 mx-auto" />
          <p className="text-sm font-bold text-white">{loadError}</p>
          <p className="text-xs text-zinc-400">Verifique se ambos os meses foram importados corretamente.</p>
        </div>
      )}

      {/* MAIN COMPARATIVE RESULTS CONTENT */}
      {!isLoadingRecords && comparisonResult && (
        <div className="space-y-6">

          {/* Sub-view Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#141b2d] pb-3">
            <button
              id="tab-comp-overview"
              onClick={() => setActiveTab('OVERVIEW')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'OVERVIEW'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Visão Geral & KPIs</span>
            </button>

            <button
              id="tab-comp-campaigns"
              onClick={() => setActiveTab('CAMPAIGNS')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'CAMPAIGNS'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Campanhas ({comparisonResult.campaignComparisons.length})</span>
            </button>

            <button
              id="tab-comp-creatives"
              onClick={() => setActiveTab('CREATIVES')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'CREATIVES'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>Criativos & Fadiga ({comparisonResult.creativeComparisons.length})</span>
            </button>

            <button
              id="tab-comp-retention"
              onClick={() => setActiveTab('RETENTION')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'RETENTION'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Retenção de Vídeo</span>
            </button>

            <button
              id="tab-comp-actions"
              onClick={() => setActiveTab('ACTIONS')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'ACTIONS'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Plano de Ação ({comparisonResult.actions.length})</span>
            </button>
          </div>

          {/* ========================================================= */}
          {/* TAB 1: VISÃO GERAL & RESUMO EXECUTIVO                     */}
          {/* ========================================================= */}
          {activeTab === 'OVERVIEW' && (
            <div className="space-y-6">
              
              {/* Executive Summary Card */}
              <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#141b2d] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-purple-400 font-bold">
                        Síntese Executiva Comparativa
                      </span>
                      <h3 className="text-base font-bold text-white">
                        {comparisonResult.executiveSummary.headline}
                      </h3>
                    </div>
                  </div>

                  {/* Sentiment Badge */}
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                      comparisonResult.executiveSummary.overallSentiment === 'POSITIVE'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : comparisonResult.executiveSummary.overallSentiment === 'NEGATIVE'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        : comparisonResult.executiveSummary.overallSentiment === 'MIXED'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/30'
                    }`}>
                      {comparisonResult.executiveSummary.overallSentiment === 'POSITIVE' && 'Tendência: Evolução Positiva'}
                      {comparisonResult.executiveSummary.overallSentiment === 'NEGATIVE' && 'Tendência: Alerta de Custos'}
                      {comparisonResult.executiveSummary.overallSentiment === 'MIXED' && 'Tendência: Resultado Misto'}
                      {comparisonResult.executiveSummary.overallSentiment === 'NEUTRAL' && 'Tendência: Estável'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed">
                  {comparisonResult.executiveSummary.narrative}
                </p>

                {/* 3 Pillars Grid: Improvements, Declines, Drivers */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  
                  {/* Improvements */}
                  <div className="bg-zinc-950/60 border border-emerald-500/20 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                      <TrendingUp className="w-4 h-4" />
                      <span>Principais Evoluções</span>
                    </div>
                    {comparisonResult.executiveSummary.mainImprovements.length > 0 ? (
                      <ul className="space-y-1.5">
                        {comparisonResult.executiveSummary.mainImprovements.map((item, idx) => (
                          <li key={idx} className="text-xs text-zinc-300 flex items-start gap-1.5">
                            <span className="text-emerald-400 text-xs font-bold">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-zinc-500 italic">Sem melhorias estatisticamente relevantes.</p>
                    )}
                  </div>

                  {/* Declines */}
                  <div className="bg-zinc-950/60 border border-rose-500/20 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
                      <TrendingDown className="w-4 h-4" />
                      <span>Pontos de Atenção / Quedas</span>
                    </div>
                    {comparisonResult.executiveSummary.mainDeclines.length > 0 ? (
                      <ul className="space-y-1.5">
                        {comparisonResult.executiveSummary.mainDeclines.map((item, idx) => (
                          <li key={idx} className="text-xs text-zinc-300 flex items-start gap-1.5">
                            <span className="text-rose-400 text-xs font-bold">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-zinc-500 italic">Sem retrações críticas registradas.</p>
                    )}
                  </div>

                  {/* Drivers */}
                  <div className="bg-zinc-950/60 border border-blue-500/20 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-blue-400 font-bold text-xs">
                      <Zap className="w-4 h-4" />
                      <span>Alavancas & Fatores</span>
                    </div>
                    {comparisonResult.executiveSummary.keyDrivers.length > 0 ? (
                      <ul className="space-y-1.5">
                        {comparisonResult.executiveSummary.keyDrivers.map((item, idx) => (
                          <li key={idx} className="text-xs text-zinc-300 flex items-start gap-1.5">
                            <span className="text-blue-400 text-xs font-bold">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-zinc-500 italic">Distribuição de impacto homogênea.</p>
                    )}
                  </div>

                </div>
              </div>

              {/* KPI Deltas Comparison Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
                    Matriz de Indicadores-Chave (KPIs)
                  </h3>
                  <span className="text-[11px] text-zinc-500">
                    {comparisonResult.primaryMonthLabel} vs {comparisonResult.referenceMonthLabel}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {Object.values(comparisonResult.kpiDeltas).map((delta) => {
                    const isImproved = delta.status === 'improved';
                    const isDeclined = delta.status === 'declined';
                    const isStable = delta.status === 'stable';

                    return (
                      <div
                        key={delta.key}
                        className={`bg-[#050811] border rounded-xl p-4 space-y-3 transition-all ${
                          isImproved
                            ? 'border-emerald-500/30 bg-gradient-to-b from-emerald-950/10 to-transparent'
                            : isDeclined
                            ? 'border-rose-500/30 bg-gradient-to-b from-rose-950/10 to-transparent'
                            : 'border-[#141b2d]'
                        }`}
                      >
                        {/* Metric Label & Badge */}
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-zinc-400">{delta.label}</span>
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                            isImproved
                              ? 'bg-emerald-500/10 text-emerald-400'
                              : isDeclined
                              ? 'bg-rose-500/10 text-rose-400'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}>
                            {isImproved && 'Melhora'}
                            {isDeclined && 'Piora'}
                            {isStable && 'Estável'}
                            {delta.status === 'inconclusive' && 'Contextual'}
                            {delta.status === 'no_base' && 'Sem Base'}
                          </span>
                        </div>

                        {/* Current Value ($M_1$) */}
                        <div className="space-y-1">
                          <div className="text-lg font-extrabold text-white tracking-tight">
                            {formatVal(delta.primaryValue, delta.formatType)}
                          </div>

                          {/* Reference Value ($M_0$) */}
                          <div className="text-[11px] text-zinc-500 flex items-center gap-1">
                            <span>Base ({comparisonResult.referenceMonthLabel}):</span>
                            <span className="font-semibold text-zinc-400">
                              {formatVal(delta.referenceValue, delta.formatType)}
                            </span>
                          </div>
                        </div>

                        {/* Delta Bar */}
                        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-xs">
                          <span className="text-[11px] text-zinc-500">Variação:</span>
                          <div className="flex items-center gap-1.5 font-bold font-mono">
                            {delta.isRate ? (
                              <span className={isImproved ? 'text-emerald-400' : isDeclined ? 'text-rose-400' : 'text-zinc-300'}>
                                {delta.percentagePointDiff !== null 
                                  ? `${delta.percentagePointDiff >= 0 ? '+' : ''}${delta.percentagePointDiff.toFixed(2)} p.p.`
                                  : '—'}
                              </span>
                            ) : (
                              <span className={isImproved ? 'text-emerald-400' : isDeclined ? 'text-rose-400' : 'text-zinc-300'}>
                                {delta.percentageChange !== null 
                                  ? `${delta.percentageChange >= 0 ? '+' : ''}${delta.percentageChange.toFixed(1)}%`
                                  : (delta.absoluteDiff !== null ? `${delta.absoluteDiff >= 0 ? '+' : ''}${delta.absoluteDiff}` : '—')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Daily Pacing Table if asymmetric */}
              {comparisonResult.isAsymmetricPeriod && (
                <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-5 space-y-3">
                  <h4 className="text-xs font-bold text-zinc-300 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-400" />
                    <span>Ritmo Médio Diário Normalizado (Pacing)</span>
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-zinc-950 p-3.5 rounded-xl border border-zinc-800/80 space-y-1">
                      <span className="text-[11px] text-zinc-400">Investimento / Dia</span>
                      <div className="text-sm font-bold text-white">
                        R$ {comparisonResult.dailyPacing.primarySpendPerDay.toFixed(2)} / dia
                      </div>
                      <span className="text-[10px] text-zinc-500">
                        vs R$ {comparisonResult.dailyPacing.referenceSpendPerDay.toFixed(2)} / dia na base
                      </span>
                    </div>

                    <div className="bg-zinc-950 p-3.5 rounded-xl border border-zinc-800/80 space-y-1">
                      <span className="text-[11px] text-zinc-400">Leads / Dia</span>
                      <div className="text-sm font-bold text-white">
                        {comparisonResult.dailyPacing.primaryLeadsPerDay.toFixed(1)} leads / dia
                      </div>
                      <span className="text-[10px] text-zinc-500">
                        vs {comparisonResult.dailyPacing.referenceLeadsPerDay.toFixed(1)} leads / dia na base
                      </span>
                    </div>

                    <div className="bg-zinc-950 p-3.5 rounded-xl border border-zinc-800/80 space-y-1">
                      <span className="text-[11px] text-zinc-400">Cliques no Link / Dia</span>
                      <div className="text-sm font-bold text-white">
                        {comparisonResult.dailyPacing.primaryClicksPerDay.toFixed(0)} cliques / dia
                      </div>
                      <span className="text-[10px] text-zinc-500">
                        vs {comparisonResult.dailyPacing.referenceClicksPerDay.toFixed(0)} cliques / dia na base
                      </span>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: COMPARAÇÃO DE CAMPANHAS                            */}
          {/* ========================================================= */}
          {activeTab === 'CAMPAIGNS' && (
            <div className="space-y-4">
              
              {/* Search & Filter Bar */}
              <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={campaignSearch}
                    onChange={(e) => setCampaignSearch(e.target.value)}
                    placeholder="Filtrar por nome de campanha..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
                  {(['ALL', 'BOTH', 'NEW', 'PAUSED'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setCampaignFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                        campaignFilter === f
                          ? 'bg-blue-600 text-white'
                          : 'bg-zinc-900 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f === 'ALL' && 'Todas'}
                      {f === 'BOTH' && 'Em Ambos os Meses'}
                      {f === 'NEW' && 'Novas em ' + comparisonResult.primaryMonthLabel}
                      {f === 'PAUSED' && 'Apenas na Referência'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campaigns Table */}
              <div className="bg-[#050811] border border-[#141b2d] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#141b2d] bg-zinc-950/60 text-zinc-400 font-mono text-[11px] uppercase tracking-wider">
                        <th className="py-3.5 px-4 font-semibold">Campanha</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Investimento</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Leads</th>
                        <th className="py-3.5 px-4 font-semibold text-right">CPL Médio</th>
                        <th className="py-3.5 px-4 font-semibold text-right">CTR</th>
                        <th className="py-3.5 px-4 font-semibold">Diagnóstico & Sugestão</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141b2d]/60">
                      {filteredCampaigns.map((camp) => {
                        const isNew = camp.presenceStatus === 'new_in_primary';
                        const isPaused = camp.presenceStatus === 'only_in_reference';

                        return (
                          <tr key={camp.id} className="hover:bg-zinc-900/30 transition-colors">
                            
                            {/* Campaign Name & Status */}
                            <td className="py-3.5 px-4">
                              <div className="space-y-1">
                                <div className="font-bold text-white">{camp.name}</div>
                                <div className="flex items-center gap-1.5">
                                  {isNew && (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 font-bold">
                                      Nova
                                    </span>
                                  )}
                                  {isPaused && (
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-bold">
                                      Pausada
                                    </span>
                                  )}
                                  {camp.shareOfPrimarySpend > 0 && (
                                    <span className="text-[10px] font-mono text-zinc-500">
                                      {camp.shareOfPrimarySpend.toFixed(1)}% da verba
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Spend */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="font-mono font-bold text-white">
                                R$ {camp.primarySpend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </div>
                              <div className="text-[10px] font-mono text-zinc-500">
                                {camp.spendDelta >= 0 ? '+' : ''}R$ {camp.spendDelta.toFixed(2)}
                              </div>
                            </td>

                            {/* Leads */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="font-mono font-bold text-white">{camp.primaryLeads}</div>
                              <div className={`text-[10px] font-mono font-bold ${
                                camp.leadsDelta > 0 ? 'text-emerald-400' : camp.leadsDelta < 0 ? 'text-rose-400' : 'text-zinc-500'
                              }`}>
                                {camp.leadsDelta >= 0 ? '+' : ''}{camp.leadsDelta} leads
                              </div>
                            </td>

                            {/* CPL */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="font-mono font-bold text-white">
                                {camp.primaryCpl ? `R$ ${camp.primaryCpl.toFixed(2)}` : '—'}
                              </div>
                              {camp.cplDelta !== null && (
                                <div className={`text-[10px] font-mono font-bold ${
                                  camp.cplDelta < 0 ? 'text-emerald-400' : camp.cplDelta > 0 ? 'text-rose-400' : 'text-zinc-500'
                                }`}>
                                  {camp.cplDelta <= 0 ? '▼ R$ ' : '▲ R$ '}{Math.abs(camp.cplDelta).toFixed(2)}
                                </div>
                              )}
                            </td>

                            {/* CTR */}
                            <td className="py-3.5 px-4 text-right font-mono">
                              <div className="text-white font-bold">{camp.primaryCtr.toFixed(2)}%</div>
                              {camp.ctrDeltaPP !== null && (
                                <div className={`text-[10px] font-bold ${
                                  camp.ctrDeltaPP > 0 ? 'text-emerald-400' : camp.ctrDeltaPP < 0 ? 'text-rose-400' : 'text-zinc-500'
                                }`}>
                                  {camp.ctrDeltaPP >= 0 ? '+' : ''}{camp.ctrDeltaPP.toFixed(2)} p.p.
                                </div>
                              )}
                            </td>

                            {/* Diagnosis & Action */}
                            <td className="py-3.5 px-4 max-w-xs">
                              <div className="space-y-1">
                                <p className="text-[11px] text-zinc-300 leading-snug">{camp.diagnosis}</p>
                                <p className="text-[11px] font-medium text-blue-400">{camp.recommendation}</p>
                              </div>
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: CRIATIVOS & DETECÇÃO DE FADIGA                     */}
          {/* ========================================================= */}
          {activeTab === 'CREATIVES' && (
            <div className="space-y-4">
              
              {/* Creative Filters */}
              <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={creativeSearch}
                    onChange={(e) => setCreativeSearch(e.target.value)}
                    placeholder="Filtrar criativo ou campanha..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
                  {(['ALL', 'FATIGUE', 'IMPROVED', 'DECLINED', 'NEW'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setCreativeFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                        creativeFilter === f
                          ? 'bg-blue-600 text-white'
                          : 'bg-zinc-900 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f === 'ALL' && 'Todos'}
                      {f === 'FATIGUE' && 'Sinal de Fadiga'}
                      {f === 'IMPROVED' && 'Com Melhora'}
                      {f === 'DECLINED' && 'Com Queda'}
                      {f === 'NEW' && 'Novos'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fatigue warning if detected */}
              {comparisonResult.creativeComparisons.some(c => c.possibleFatigue) && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-3">
                  <Flame className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs text-amber-200/90">
                    <h4 className="font-bold text-amber-300">Hipótese de Fadiga Detectada em Criativos</h4>
                    <p className="leading-relaxed">
                      Criativos com aumento relevante de frequência combinados com queda no CTR ou na retenção de vídeo foram sinalizados abaixo. Recomenda-se testar novos ganchos mantendo a oferta principal.
                    </p>
                  </div>
                </div>
              )}

              {/* Creatives Table */}
              <div className="bg-[#050811] border border-[#141b2d] rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#141b2d] bg-zinc-950/60 text-zinc-400 font-mono text-[11px] uppercase tracking-wider">
                        <th className="py-3.5 px-4 font-semibold">Criativo & Campanha</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Investimento</th>
                        <th className="py-3.5 px-4 font-semibold text-right">CTR</th>
                        <th className="py-3.5 px-4 font-semibold text-right">CPL</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Frequência</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Retenção 50%</th>
                        <th className="py-3.5 px-4 font-semibold">Hipótese & Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141b2d]/60">
                      {filteredCreatives.map((c) => {
                        return (
                          <tr key={c.id} className={`hover:bg-zinc-900/30 transition-colors ${
                            c.possibleFatigue ? 'bg-amber-500/5' : ''
                          }`}>
                            
                            {/* Creative Name & Camp */}
                            <td className="py-3.5 px-4">
                              <div className="space-y-1">
                                <div className="font-bold text-white">{c.name}</div>
                                <div className="text-[11px] text-zinc-400">{c.campaignName}</div>
                                {c.possibleFatigue && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded">
                                    <Flame className="w-3 h-3" />
                                    Possível Fadiga
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Spend */}
                            <td className="py-3.5 px-4 text-right font-mono">
                              <div className="font-bold text-white">
                                R$ {c.primarySpend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </div>
                              <div className="text-[10px] text-zinc-500">
                                {c.primaryClicks} cliques
                              </div>
                            </td>

                            {/* CTR */}
                            <td className="py-3.5 px-4 text-right font-mono">
                              <div className="text-white font-bold">
                                {c.primaryCtr !== null ? `${c.primaryCtr.toFixed(2)}%` : '—'}
                              </div>
                              {c.ctrDeltaPP !== null && (
                                <div className={`text-[10px] font-bold ${
                                  c.ctrDeltaPP > 0 ? 'text-emerald-400' : c.ctrDeltaPP < 0 ? 'text-rose-400' : 'text-zinc-500'
                                }`}>
                                  {c.ctrDeltaPP >= 0 ? '+' : ''}{c.ctrDeltaPP.toFixed(2)} p.p.
                                </div>
                              )}
                            </td>

                            {/* CPL */}
                            <td className="py-3.5 px-4 text-right font-mono">
                              <div className="text-white font-bold">
                                {c.primaryCpl ? `R$ ${c.primaryCpl.toFixed(2)}` : '—'}
                              </div>
                              <div className="text-[10px] text-zinc-500">
                                {c.primaryLeads} leads
                              </div>
                            </td>

                            {/* Frequency */}
                            <td className="py-3.5 px-4 text-right font-mono">
                              <div className="text-white font-bold">
                                {c.primaryFrequency ? `${c.primaryFrequency.toFixed(2)}x` : '—'}
                              </div>
                              {c.frequencyDelta !== null && (
                                <div className={`text-[10px] font-bold ${
                                  c.frequencyDelta > 0.3 ? 'text-amber-400' : 'text-zinc-500'
                                }`}>
                                  {c.frequencyDelta >= 0 ? '+' : ''}{c.frequencyDelta.toFixed(2)}
                                </div>
                              )}
                            </td>

                            {/* Retention 50% */}
                            <td className="py-3.5 px-4 text-right font-mono">
                              <div className="text-white font-bold">
                                {c.primaryRetention50 !== undefined ? `${c.primaryRetention50.toFixed(1)}%` : '—'}
                              </div>
                              {c.retention50DeltaPP !== null && c.retention50DeltaPP !== undefined && (
                                <div className={`text-[10px] font-bold ${
                                  c.retention50DeltaPP > 0 ? 'text-emerald-400' : c.retention50DeltaPP < 0 ? 'text-rose-400' : 'text-zinc-500'
                                }`}>
                                  {c.retention50DeltaPP >= 0 ? '+' : ''}{c.retention50DeltaPP.toFixed(1)} p.p.
                                </div>
                              )}
                            </td>

                            {/* Action */}
                            <td className="py-3.5 px-4 max-w-xs">
                              <p className="text-[11px] text-zinc-300 leading-snug">{c.recommendedAction}</p>
                            </td>

                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: RETENÇÃO DE VÍDEO                                  */}
          {/* ========================================================= */}
          {activeTab === 'RETENTION' && (
            <div className="space-y-6">
              
              <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                    <Film className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Curva Comparativa de Retenção de Vídeo
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Comparação percentual nos checkpoints oficiais do Meta Ads (25%, 50%, 75%, 95%, 100%)
                    </p>
                  </div>
                </div>

                {/* Observation Callout */}
                <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 leading-relaxed">
                  {comparisonResult.videoRetention.observation}
                </div>

                {/* Checkpoints Visual Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {comparisonResult.videoRetention.checkpoints.map((cp) => {
                    const isPositive = cp.deltaPP !== null && cp.deltaPP > 0;
                    const isNegative = cp.deltaPP !== null && cp.deltaPP < 0;

                    return (
                      <div key={cp.checkpointKey} className="bg-zinc-950 p-4 rounded-xl border border-zinc-800/80 space-y-2 text-center">
                        <span className="text-[11px] font-bold text-zinc-400">{cp.checkpoint}</span>
                        
                        <div className="text-lg font-mono font-extrabold text-white">
                          {cp.primaryRate !== null ? `${cp.primaryRate.toFixed(1)}%` : '—'}
                        </div>

                        <div className="text-[10px] text-zinc-500">
                          Base: {cp.referenceRate !== null ? `${cp.referenceRate.toFixed(1)}%` : '—'}
                        </div>

                        <div className={`text-[11px] font-mono font-bold pt-1 border-t border-zinc-800 ${
                          isPositive ? 'text-emerald-400' : isNegative ? 'text-rose-400' : 'text-zinc-400'
                        }`}>
                          {cp.deltaPP !== null ? `${cp.deltaPP >= 0 ? '+' : ''}${cp.deltaPP.toFixed(1)} p.p.` : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 5: PLANO DE AÇÃO PRIORIZADO                           */}
          {/* ========================================================= */}
          {activeTab === 'ACTIONS' && (
            <div className="space-y-4">
              
              <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Compass className="w-5 h-5 text-blue-400" />
                  <span>Plano de Ação e Recomendações Estratégicas</span>
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Decisões prioritárias sustentadas matematicamente pelas variações observadas entre {comparisonResult.referenceMonthLabel} e {comparisonResult.primaryMonthLabel}.
                </p>
              </div>

              <div className="space-y-3">
                {comparisonResult.actions.map((act, idx) => {
                  return (
                    <div
                      key={act.id || idx}
                      className="bg-[#050811] border border-[#141b2d] rounded-2xl p-5 space-y-3 hover:border-zinc-700 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/60 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase ${
                            act.classification === 'SCALE'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : act.classification === 'CREATE_VARIATION' || act.classification === 'IMPROVE_RETENTION'
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              : act.classification === 'INVESTIGATE'
                              ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}>
                            {act.classification === 'SCALE' && 'Escalar Orçamento'}
                            {act.classification === 'CREATE_VARIATION' && 'Criar Nova Variação'}
                            {act.classification === 'IMPROVE_RETENTION' && 'Melhorar Retenção'}
                            {act.classification === 'INVESTIGATE' && 'Investigar Gargalo'}
                            {act.classification === 'MAINTAIN' && 'Manter Estrutura'}
                          </span>
                          <h4 className="text-sm font-bold text-white">{act.targetName}</h4>
                        </div>

                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          act.priority === 'HIGH' ? 'bg-rose-500/10 text-rose-400' : 'bg-zinc-800 text-zinc-400'
                        }`}>
                          Prioridade {act.priority === 'HIGH' ? 'Alta' : 'Média'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="space-y-1">
                          <span className="text-[11px] font-semibold text-zinc-400">Evidência Numérica:</span>
                          <p className="text-zinc-300 leading-relaxed">{act.evidence}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[11px] font-semibold text-zinc-400">Interpretação Analítica:</span>
                          <p className="text-zinc-300 leading-relaxed">{act.interpretation}</p>
                        </div>
                      </div>

                      <div className="p-3 bg-blue-500/5 border border-blue-500/15 rounded-xl text-xs flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-blue-300">Ação Recomendada: </strong>
                          <span className="text-zinc-200">{act.recommendedAction}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
