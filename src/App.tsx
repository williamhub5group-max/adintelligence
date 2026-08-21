import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import KpiCards from './components/KpiCards';
import HealthScoreCard from './components/HealthScoreCard';
import ChartsSection from './components/ChartsSection';
import FunnelAnalysisCard from './components/FunnelAnalysisCard';
import CampaignsTable from './components/CampaignsTable';
import CreativesTable from './components/CreativesTable';
import VideoRetentionSection from './components/VideoRetentionSection';
import AiStrategicReport from './components/AiStrategicReport';
import UploadModal from './components/UploadModal';
import SettingsModal from './components/SettingsModal';
import ImportValidationCard from './components/ImportValidationCard';
import EmptyStateView from './components/EmptyStateView';
import HistoryListView from './components/HistoryListView';
import ImportMonthlyModal from './components/ImportMonthlyModal';
import MonthlyComparisonView from './components/MonthlyComparisonView';

import { DEMO_META_ROWS } from './utils/demoData';
import { calculateMetricSummary, buildFunnelData } from './utils/calculator';
import { calculateHealthScore, buildEntityMetricsList, DEFAULT_BENCHMARKS } from './utils/diagnostics';
import { normalizeMetaData } from './utils/normalizer';
import { formatDateBR } from './utils/periodDetector';
import { 
  fetchMonthlyHistories, 
  fetchMonthlyHistoryById, 
  deleteMonthlyHistory 
} from './utils/historyService';
import { 
  MetaNormalizedRow, 
  ColumnMappingResult, 
  UserBenchmarks, 
  AIAnalysisReport, 
  ImportValidationReport,
  ImportDiagnostic,
  MonthlyHistoricalItemMeta,
  MonthlyAnalysisHistoryRecord
} from './types';
import { 
  FileUp, 
  Layers, 
  Users, 
  Flame, 
  Settings2, 
  CalendarDays, 
  ArrowLeft, 
  Bot, 
  Video, 
  LayoutDashboard,
  Sparkles,
  ShieldCheck,
  ArrowRightLeft
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // State Machine: Active Report context
  const [rows, setRows] = useState<MetaNormalizedRow[]>([]);
  const [validationReport, setValidationReport] = useState<ImportValidationReport | undefined>(undefined);
  const [importDiagnostic, setImportDiagnostic] = useState<ImportDiagnostic | undefined>(undefined);
  const [activeFilename, setActiveFilename] = useState<string>('');
  
  const [benchmarks, setBenchmarks] = useState<UserBenchmarks>(DEFAULT_BENCHMARKS);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [aiReport, setAiReport] = useState<AIAnalysisReport | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [savedReportsCount, setSavedReportsCount] = useState(0);

  // Historical Analysis state
  const [monthlyHistories, setMonthlyHistories] = useState<MonthlyHistoricalItemMeta[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<MonthlyAnalysisHistoryRecord | null>(null);
  const [historySubTab, setHistorySubTab] = useState<string>('dashboard');
  const [isHistoricalImportOpen, setIsHistoricalImportOpen] = useState<boolean>(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [historyAiReport, setHistoryAiReport] = useState<AIAnalysisReport | null>(null);
  const [isLoadingHistoryAi, setIsLoadingHistoryAi] = useState<boolean>(false);

  // Historical Comparison state
  const [isComparingHistory, setIsComparingHistory] = useState<boolean>(false);
  const [comparisonPrimaryId, setComparisonPrimaryId] = useState<string | undefined>(undefined);
  const [comparisonReferenceId, setComparisonReferenceId] = useState<string | undefined>(undefined);

  const hasReport = rows.length > 0 && validationReport !== undefined;

  // Load stored monthly histories on startup
  useEffect(() => {
    loadHistories();
  }, []);

  const loadHistories = async () => {
    setIsLoadingHistory(true);
    try {
      const list = await fetchMonthlyHistories();
      setMonthlyHistories(list);
    } catch (err) {
      console.error('Erro ao carregar históricos:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Compute calculated metrics for Active Report
  const summary = calculateMetricSummary(rows);
  const healthScore = calculateHealthScore(summary, benchmarks);
  const funnelStages = buildFunnelData(summary);

  const campaignMetrics = buildEntityMetricsList(rows, 'campaign_name', benchmarks);
  const adsetMetrics = buildEntityMetricsList(rows, 'adset_name', benchmarks);
  const creativeMetrics = buildEntityMetricsList(rows, 'ad_name', benchmarks);

  const topCreatives = creativeMetrics.filter(c => c.status === 'TOP_PERFORMER' || c.status === 'GOOD');
  const worstCreatives = creativeMetrics.filter(c => c.status === 'PAUSE_CANDIDATE' || c.status === 'UNDERPERFORMING');

  // Compute calculated metrics for Selected Historical Month
  const histRows = selectedHistory?.normalizedRows || [];
  const histSummary = selectedHistory ? (selectedHistory.summarySnapshot || calculateMetricSummary(histRows)) : summary;
  const histBenchmarks = selectedHistory?.benchmarksApplied || benchmarks;
  const histHealthScore = selectedHistory ? (selectedHistory.healthScoreSnapshot || calculateHealthScore(histSummary, histBenchmarks)) : healthScore;
  const histFunnelStages = buildFunnelData(histSummary);

  const histCampaignMetrics = buildEntityMetricsList(histRows, 'campaign_name', histBenchmarks);
  const histAdsetMetrics = buildEntityMetricsList(histRows, 'adset_name', histBenchmarks);
  const histCreativeMetrics = buildEntityMetricsList(histRows, 'ad_name', histBenchmarks);

  const histTopCreatives = histCreativeMetrics.filter(c => c.status === 'TOP_PERFORMER' || c.status === 'GOOD');
  const histWorstCreatives = histCreativeMetrics.filter(c => c.status === 'PAUSE_CANDIDATE' || c.status === 'UNDERPERFORMING');

  // Call Gemini AI Strategic Analysis API
  const generateAiReportWithData = async (
    targetSummary = summary,
    targetHealth = healthScore,
    targetBenchmarks = benchmarks,
    targetTop = topCreatives,
    targetWorst = worstCreatives,
    isHistorical = false
  ) => {
    if (isHistorical) {
      setIsLoadingHistoryAi(true);
    } else {
      setIsLoadingAi(true);
    }

    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: targetSummary,
          healthScore: targetHealth,
          benchmarks: targetBenchmarks,
          topCreatives: targetTop.slice(0, 3).map(c => ({ name: c.name, ctr: c.ctr, cpl: c.cpl, spend: c.spend })),
          worstCreatives: targetWorst.slice(0, 3).map(c => ({ name: c.name, ctr: c.ctr, cpl: c.cpl, spend: c.spend }))
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      if (data.report) {
        if (isHistorical) {
          setHistoryAiReport(data.report);
        } else {
          setAiReport(data.report);
        }
      }
    } catch (err) {
      console.error('Erro ao chamar API de análise IA:', err);
    } finally {
      if (isHistorical) {
        setIsLoadingHistoryAi(false);
      } else {
        setIsLoadingAi(false);
      }
    }
  };

  const handleGenerateAiReport = async () => {
    if (!hasReport || validationReport?.status === 'FAIL') {
      console.warn('Análise IA bloqueada: Sem relatório válido ativo.');
      return;
    }
    await generateAiReportWithData();
  };

  const handleGenerateHistoryAiReport = async () => {
    if (!selectedHistory || histRows.length === 0) return;
    await generateAiReportWithData(
      histSummary,
      histHealthScore,
      histBenchmarks,
      histTopCreatives,
      histWorstCreatives,
      true
    );
  };

  const handleDataLoaded = (
    newRows: MetaNormalizedRow[], 
    mapping: ColumnMappingResult, 
    filename: string
  ) => {
    setRows(newRows);
    setValidationReport(mapping.validationReport);
    setImportDiagnostic(mapping.diagnostic);
    setActiveFilename(filename);
    setSavedReportsCount(prev => prev + 1);
    setAiReport(null); // Clear previous AI report
    setSelectedHistory(null); // Return to active dashboard context
    setActiveTab('dashboard');
    
    // Automatically trigger fresh AI strategic analysis if report is valid
    if (mapping.validationReport?.status !== 'FAIL' && newRows.length > 0) {
      const freshSummary = calculateMetricSummary(newRows);
      const freshHealth = calculateHealthScore(freshSummary, benchmarks);
      const freshCreatives = buildEntityMetricsList(newRows, 'ad_name', benchmarks);
      const freshTop = freshCreatives.filter(c => c.status === 'TOP_PERFORMER' || c.status === 'GOOD');
      const freshWorst = freshCreatives.filter(c => c.status === 'PAUSE_CANDIDATE' || c.status === 'UNDERPERFORMING');

      generateAiReportWithData(freshSummary, freshHealth, benchmarks, freshTop, freshWorst);
    }
  };

  // Historical selection & deletion handlers
  const handleSelectHistoryMonth = async (id: string) => {
    setIsLoadingHistory(true);
    try {
      const record = await fetchMonthlyHistoryById(id);
      if (record) {
        setSelectedHistory(record);
        setHistorySubTab('dashboard');
        setHistoryAiReport(record.aiReportSnapshot || null);
        setActiveTab('history');
      }
    } catch (err) {
      console.error('Erro ao abrir análise histórica:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleDeleteHistoryMonth = async (id: string) => {
    const ok = await deleteMonthlyHistory(id);
    if (ok) {
      if (selectedHistory?.id === id) {
        setSelectedHistory(null);
      }
      await loadHistories();
    }
  };

  const handleMonthSaved = (savedRecord: MonthlyAnalysisHistoryRecord) => {
    loadHistories();
    setSelectedHistory(savedRecord);
    setIsComparingHistory(false);
    setHistorySubTab('dashboard');
    setHistoryAiReport(savedRecord.aiReportSnapshot || null);
    setActiveTab('history');
  };

  const handleExitHistoricalView = () => {
    setSelectedHistory(null);
    setIsComparingHistory(false);
  };

  const handleStartComparison = (primaryId?: string, referenceId?: string) => {
    setComparisonPrimaryId(primaryId);
    setComparisonReferenceId(referenceId);
    setSelectedHistory(null);
    setIsComparingHistory(true);
    setActiveTab('history');
  };

  const handleExitComparison = () => {
    setIsComparingHistory(false);
    setComparisonPrimaryId(undefined);
    setComparisonReferenceId(undefined);
  };

  const handleOpenSingleFromComparison = (id: string) => {
    setIsComparingHistory(false);
    setComparisonPrimaryId(undefined);
    setComparisonReferenceId(undefined);
    handleSelectHistoryMonth(id);
  };

  // Load Demo Data on explicit user request
  const handleLoadDemoData = () => {
    const demoNormalized = normalizeMetaData(
      DEMO_META_ROWS.map(r => ({
        'Nome da campanha': r.campaign_name,
        'Nome do conjunto de anúncios': r.adset_name,
        'Nome do anúncio': r.ad_name,
        'Valor gasto': `R$ ${r.spend.toFixed(2).replace('.', ',')}`,
        'Impressões': r.impressions,
        'Alcance': r.reach,
        'Cliques no link': r.link_clicks,
        'Leads': r.leads,
        'Compras': r.purchases,
        'Valor de conversão das compras': `R$ ${r.revenue.toFixed(2).replace('.', ',')}`
      })),
      { filename: 'demo_relatorio_meta_ads.csv' }
    );

    handleDataLoaded(
      demoNormalized.normalizedRows,
      demoNormalized.mappingResult,
      'demo_relatorio_meta_ads.csv'
    );
  };

  return (
    <div id="app-root" className="min-h-screen bg-black text-white font-sans antialiased selection:bg-blue-600 selection:text-white flex flex-col">
      
      {/* Top Navigation */}
      <Navbar
        onOpenUpload={() => setIsUploadOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        totalSpend={summary.spend}
        reportCount={savedReportsCount}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab !== 'history') {
            setSelectedHistory(null);
          }
          setActiveTab(tab);
        }}
        hasReport={hasReport}
        historicalContext={selectedHistory ? {
          monthLabel: selectedHistory.month_label,
          isPartial: selectedHistory.coverage_status === 'partial_month'
        } : null}
        onExitHistory={handleExitHistoricalView}
      />

      {/* Main Full-Width Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row">
        
        {/* Sidebar */}
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={(tab) => {
            if (tab !== 'history') {
              setSelectedHistory(null);
            }
            setActiveTab(tab);
          }} 
          healthScoreNumber={selectedHistory ? histHealthScore.overallScore : (hasReport ? healthScore.overallScore : 0)} 
          hasReport={hasReport || selectedHistory !== null}
        />

        {/* Content View Area */}
        <main id="main-content-area" className="flex-1 p-4 sm:p-6 space-y-6 overflow-y-auto">
          
          {/* ---------------------------------------------------- */}
          {/* CONTEXT 1: HISTORICAL COMPARISON VIEW                */}
          {/* ---------------------------------------------------- */}
          {activeTab === 'history' && isComparingHistory && (
            <MonthlyComparisonView
              histories={monthlyHistories}
              initialPrimaryId={comparisonPrimaryId}
              initialReferenceId={comparisonReferenceId}
              onBackToHistory={handleExitComparison}
              onOpenSingleHistory={handleOpenSingleFromComparison}
            />
          )}

          {/* ---------------------------------------------------- */}
          {/* CONTEXT 2: HISTORICAL ANALYSIS ACTIVE VIEW            */}
          {/* ---------------------------------------------------- */}
          {activeTab === 'history' && !isComparingHistory && selectedHistory !== null && (
            <div className="space-y-6 animate-fadeIn">
              
              {/* Executive History Top Banner */}
              <div className="bg-[#050811] border border-blue-500/30 rounded-2xl p-5 shadow-lg shadow-blue-500/5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3">
                    <button
                      onClick={handleExitHistoricalView}
                      className="p-2 bg-[#0a0f1d] hover:bg-[#141d33] border border-[#1a2540] rounded-xl text-zinc-300 hover:text-white transition-all cursor-pointer shrink-0 mt-0.5 sm:mt-0"
                      title="Voltar à Lista de Meses"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded border border-blue-500/20">
                          Memória Histórica
                        </span>
                        <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                          {selectedHistory.month_label}
                        </h2>
                        <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                          selectedHistory.coverage_status === 'complete_month'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}>
                          {selectedHistory.coverage_status === 'complete_month'
                            ? 'Mês Completo'
                            : `Período Parcial (${formatDateBR(selectedHistory.period_start)} a ${formatDateBR(selectedHistory.period_end)})`}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        Arquivo: <span className="font-mono text-zinc-300">{selectedHistory.original_file_name}</span> • Importado em {new Date(selectedHistory.imported_at).toLocaleDateString('pt-BR')} • {histRows.length} registros
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {monthlyHistories.length >= 2 && (
                      <button
                        onClick={() => handleStartComparison(selectedHistory.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        <span>Comparar Período</span>
                      </button>
                    )}

                    <button
                      onClick={() => setIsHistoricalImportOpen(true)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white bg-[#0a0f1d] hover:bg-[#141d33] border border-[#1a2540] rounded-xl transition-all cursor-pointer"
                    >
                      Substituir Relatório
                    </button>
                    <button
                      onClick={handleExitHistoricalView}
                      className="px-3.5 py-1.5 text-xs font-semibold text-zinc-400 hover:text-zinc-200 bg-[#0a0f1d] hover:bg-[#141d33] border border-[#1a2540] rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>Ver Todos os Meses</span>
                    </button>
                  </div>
                </div>

                {/* Sub-Navigation Tabs within Historical Month */}
                <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-[#141b2d]">
                  {[
                    { id: 'dashboard', label: 'Visão Geral', icon: LayoutDashboard },
                    { id: 'campaigns', label: 'Campanhas', icon: Layers },
                    { id: 'adsets', label: 'Conjuntos (AdSets)', icon: Users },
                    { id: 'creatives', label: 'Criativos & Anúncios', icon: Flame },
                    { id: 'video-retention', label: 'Retenção de Vídeo', icon: Video },
                    { id: 'ai-analysis', label: 'Análise Estratégica IA', icon: Bot }
                  ].map(tab => {
                    const Icon = tab.icon;
                    const isActive = historySubTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setHistorySubTab(tab.id)}
                        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                            : 'bg-[#03060f] text-zinc-400 hover:text-zinc-200 border border-[#141d33]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Historical Sub-Tab Views */}
              {historySubTab === 'dashboard' && (
                <div className="space-y-6">
                  {selectedHistory.validationReportSnapshot && (
                    <ImportValidationCard 
                      validationReport={selectedHistory.validationReportSnapshot}
                      filename={selectedHistory.original_file_name}
                      rowCount={histRows.length}
                    />
                  )}
                  <KpiCards summary={histSummary} benchmarks={histBenchmarks} />
                  <HealthScoreCard healthScore={histHealthScore} />
                  <ChartsSection campaigns={histCampaignMetrics} creatives={histCreativeMetrics} />
                  <FunnelAnalysisCard funnelStages={histFunnelStages} />
                  <CampaignsTable campaigns={histCampaignMetrics} />
                </div>
              )}

              {historySubTab === 'campaigns' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Layers className="w-5 h-5 text-blue-400" />
                        <span>Gestão de Campanhas • {selectedHistory.month_label}</span>
                      </h2>
                      <p className="text-xs text-zinc-400">Hierarquia de campanhas do período histórico selecionado</p>
                    </div>
                  </div>
                  <CampaignsTable campaigns={histCampaignMetrics} />
                </div>
              )}

              {historySubTab === 'adsets' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-400" />
                        <span>Conjuntos de Anúncios (AdSets) • {selectedHistory.month_label}</span>
                      </h2>
                      <p className="text-xs text-zinc-400">Segmentação e custos por conjunto no mês histórico</p>
                    </div>
                  </div>
                  <CampaignsTable campaigns={histAdsetMetrics} />
                </div>
              )}

              {historySubTab === 'creatives' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Flame className="w-5 h-5 text-blue-400" />
                        <span>Criativos & Anúncios • {selectedHistory.month_label}</span>
                      </h2>
                      <p className="text-xs text-zinc-400">Performance e retenção de criativos no mês consolidado</p>
                    </div>
                  </div>
                  <CreativesTable creatives={histCreativeMetrics} />
                  <VideoRetentionSection 
                    rows={histRows} 
                    creatives={histCreativeMetrics} 
                    onLoadDemoData={() => {}}
                    diagnostic={selectedHistory.importDiagnosticSnapshot}
                    filename={selectedHistory.original_file_name}
                  />
                </div>
              )}

              {historySubTab === 'video-retention' && (
                <div className="space-y-6">
                  <VideoRetentionSection 
                    rows={histRows} 
                    creatives={histCreativeMetrics} 
                    onLoadDemoData={() => {}}
                    diagnostic={selectedHistory.importDiagnosticSnapshot}
                    filename={selectedHistory.original_file_name}
                  />
                </div>
              )}

              {historySubTab === 'ai-analysis' && (
                <AiStrategicReport
                  aiReport={historyAiReport}
                  summary={histSummary}
                  healthScore={histHealthScore}
                  benchmarks={histBenchmarks}
                  topCreatives={histTopCreatives}
                  worstCreatives={histWorstCreatives}
                  onGenerateAiReport={handleGenerateHistoryAiReport}
                  isLoadingAi={isLoadingHistoryAi}
                />
              )}

            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* CONTEXT 3: HISTORICAL LIST VIEW                      */}
          {/* ---------------------------------------------------- */}
          {activeTab === 'history' && !isComparingHistory && selectedHistory === null && (
            <HistoryListView 
              histories={monthlyHistories}
              isLoading={isLoadingHistory}
              onOpenImport={() => setIsHistoricalImportOpen(true)}
              onSelectMonth={handleSelectHistoryMonth}
              onDeleteMonth={handleDeleteHistoryMonth}
              onOpenComparison={handleStartComparison}
            />
          )}

          {/* ---------------------------------------------------- */}
          {/* CONTEXT 3: ACTIVE REPORT / DASHBOARD VIEWS           */}
          {/* ---------------------------------------------------- */}
          {activeTab !== 'history' && (
            <>
              {/* Active Report Header Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#050811] border border-[#141b2d] rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span className="font-semibold text-zinc-200">Relatório Ativo:</span>
                  {hasReport ? (
                    <>
                      <span className="font-mono text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">{activeFilename}</span>
                      <span className="hidden sm:inline">•</span>
                      <span className="hidden sm:inline font-mono">{rows.length} registros processados</span>
                    </>
                  ) : (
                    <span className="text-amber-400 font-medium">Nenhum relatório importado</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsUploadOpen(true)}
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold cursor-pointer px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-lg hover:bg-blue-500/20 transition-all"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{hasReport ? 'Trocar Relatório' : 'Importar Relatório'}</span>
                  </button>
                </div>
              </div>

              {/* NO_REPORT STATE: Show clean welcome screen across dashboard & analytical views */}
              {!hasReport && activeTab !== 'settings' && activeTab !== 'upload' && (
                <EmptyStateView 
                  onOpenUpload={() => setIsUploadOpen(true)} 
                  onLoadDemoData={handleLoadDemoData}
                />
              )}

              {/* READY STATE: DASHBOARD GERAL */}
              {hasReport && activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <ImportValidationCard 
                    validationReport={validationReport}
                    filename={activeFilename}
                    rowCount={rows.length}
                  />
                  <KpiCards summary={summary} benchmarks={benchmarks} />
                  <HealthScoreCard healthScore={healthScore} />
                  <ChartsSection campaigns={campaignMetrics} creatives={creativeMetrics} />
                  <FunnelAnalysisCard funnelStages={funnelStages} />
                  <CampaignsTable campaigns={campaignMetrics} />
                </div>
              )}

              {/* READY STATE: CAMPANHAS */}
              {hasReport && activeTab === 'campaigns' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Layers className="w-5 h-5 text-blue-400" />
                        <span>Gestão & Diagnóstico de Campanhas</span>
                      </h2>
                      <p className="text-xs text-zinc-400">Nível 1 de hierarquia de mídia no Meta Ads</p>
                    </div>
                  </div>
                  <CampaignsTable campaigns={campaignMetrics} />
                </div>
              )}

              {/* READY STATE: CONJUNTOS DE ANÚNCIOS (ADSETS) */}
              {hasReport && activeTab === 'adsets' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-400" />
                        <span>Conjuntos de Anúncios (AdSets)</span>
                      </h2>
                      <p className="text-xs text-zinc-400">Análise de segmentação de público e frequência</p>
                    </div>
                  </div>
                  <CampaignsTable campaigns={adsetMetrics} />
                </div>
              )}

              {/* READY STATE: CRIATIVOS & ANÚNCIOS */}
              {hasReport && activeTab === 'creatives' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Flame className="w-5 h-5 text-blue-400" />
                        <span>Creative Intelligence • Ranking & Retenção de Vídeo</span>
                      </h2>
                      <p className="text-xs text-zinc-400">Classificação de retenção de atenção, CTR, CPC e diagnóstico comportamental de Hooks</p>
                    </div>
                  </div>
                  <CreativesTable creatives={creativeMetrics} />
                  <VideoRetentionSection 
                    rows={rows} 
                    creatives={creativeMetrics} 
                    onLoadDemoData={handleLoadDemoData}
                    diagnostic={importDiagnostic}
                    filename={activeFilename}
                  />
                </div>
              )}

              {/* READY STATE: RETENÇÃO DE VÍDEO DOS CRIATIVOS */}
              {hasReport && activeTab === 'video-retention' && (
                <div className="space-y-6">
                  <VideoRetentionSection 
                    rows={rows} 
                    creatives={creativeMetrics} 
                    onLoadDemoData={handleLoadDemoData}
                    diagnostic={importDiagnostic}
                    filename={activeFilename}
                  />
                </div>
              )}

              {/* READY STATE: ANÁLISE IA GEMINI */}
              {hasReport && activeTab === 'ai-analysis' && (
                <AiStrategicReport
                  aiReport={aiReport}
                  summary={summary}
                  healthScore={healthScore}
                  benchmarks={benchmarks}
                  topCreatives={topCreatives}
                  worstCreatives={worstCreatives}
                  onGenerateAiReport={handleGenerateAiReport}
                  isLoadingAi={isLoadingAi}
                />
              )}

              {/* TAB 6: IMPORTAR */}
              {activeTab === 'upload' && (
                <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-8 max-w-xl mx-auto space-y-4 text-center">
                  <FileUp className="w-12 h-12 text-blue-400 mx-auto" />
                  <h3 className="text-lg font-bold text-white">Importar Novo Arquivo CSV ou XLSX</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Envie a exportação do seu Gerenciador de Anúncios Meta Ads. Nosso normalizador detecta colunas em português e inglês automaticamente.
                  </p>
                  <button
                    onClick={() => setIsUploadOpen(true)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-blue-600/25"
                  >
                    Abrir Central de Upload
                  </button>
                </div>
              )}

              {/* TAB 7: CONFIGURAÇÕES & METAS */}
              {activeTab === 'settings' && (
                <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-8 max-w-xl mx-auto space-y-4 text-center">
                  <Settings2 className="w-12 h-12 text-blue-400 mx-auto" />
                  <h3 className="text-lg font-bold text-white">Configuração de Metas & Benchmarks</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Defina seu CPL desejado, CPA, CTR mínimo e CPC máximo para recalibrar o motor determinístico.
                  </p>
                  <button
                    onClick={() => setIsSettingsOpen(true)}
                    className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-blue-600/25"
                  >
                    Editar Metas & Parâmetros
                  </button>
                </div>
              )}
            </>
          )}

        </main>
      </div>

      {/* Modals */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onDataLoaded={handleDataLoaded}
      />

      <ImportMonthlyModal
        isOpen={isHistoricalImportOpen}
        onClose={() => setIsHistoricalImportOpen(false)}
        benchmarks={benchmarks}
        onMonthSaved={handleMonthSaved}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        benchmarks={benchmarks}
        onSave={(newB) => setBenchmarks(newB)}
      />

    </div>
  );
}

