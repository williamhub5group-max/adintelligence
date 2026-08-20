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

import { DEMO_META_ROWS } from './utils/demoData';
import { calculateMetricSummary, buildFunnelData } from './utils/calculator';
import { calculateHealthScore, buildEntityMetricsList, DEFAULT_BENCHMARKS } from './utils/diagnostics';
import { normalizeMetaData } from './utils/normalizer';
import { 
  MetaNormalizedRow, 
  ColumnMappingResult, 
  UserBenchmarks, 
  AIAnalysisReport, 
  ImportValidationReport,
  ImportDiagnostic
} from './types';
import { FileUp, Layers, Users, Flame, Settings2 } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // State Machine: Start in NO_REPORT state (empty rows, no active report)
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

  const hasReport = rows.length > 0 && validationReport !== undefined;

  // Compute calculated metrics only when rows exist
  const summary = calculateMetricSummary(rows);
  const healthScore = calculateHealthScore(summary, benchmarks);
  const funnelStages = buildFunnelData(summary);

  const campaignMetrics = buildEntityMetricsList(rows, 'campaign_name', benchmarks);
  const adsetMetrics = buildEntityMetricsList(rows, 'adset_name', benchmarks);
  const creativeMetrics = buildEntityMetricsList(rows, 'ad_name', benchmarks);

  const topCreatives = creativeMetrics.filter(c => c.status === 'TOP_PERFORMER' || c.status === 'GOOD');
  const worstCreatives = creativeMetrics.filter(c => c.status === 'PAUSE_CANDIDATE' || c.status === 'UNDERPERFORMING');

  // Call Gemini AI Strategic Analysis API with fresh or state-based data
  const generateAiReportWithData = async (
    targetSummary = summary,
    targetHealth = healthScore,
    targetBenchmarks = benchmarks,
    targetTop = topCreatives,
    targetWorst = worstCreatives
  ) => {
    setIsLoadingAi(true);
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
        setAiReport(data.report);
      }
    } catch (err) {
      console.error('Erro ao chamar API de análise IA:', err);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleGenerateAiReport = async () => {
    if (!hasReport || validationReport?.status === 'FAIL') {
      console.warn('Análise IA bloqueada: Sem relatório válido ativo.');
      return;
    }
    await generateAiReportWithData();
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
        setActiveTab={setActiveTab}
        hasReport={hasReport}
      />

      {/* Main Full-Width Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row">
        
        {/* Sidebar */}
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          healthScoreNumber={hasReport ? healthScore.overallScore : 0} 
          hasReport={hasReport}
        />

        {/* Content View Area */}
        <main id="main-content-area" className="flex-1 p-4 sm:p-6 space-y-6 overflow-y-auto">
          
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

        </main>
      </div>

      {/* Modals */}
      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onDataLoaded={handleDataLoaded}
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

