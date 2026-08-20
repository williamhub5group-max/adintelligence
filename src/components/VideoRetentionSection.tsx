import React, { useState, useMemo } from 'react';
import { 
  Play, 
  Video, 
  TrendingDown, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  Search, 
  BarChart3, 
  Info, 
  Zap, 
  Flame, 
  Layers, 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp,
  RefreshCw,
  FileSpreadsheet,
  ArrowRight,
  Target,
  Lightbulb,
  Check,
  AlertCircle,
  BarChart2,
  Sliders,
  Eye,
  HelpCircle
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  CartesianGrid, 
  ReferenceArea, 
  Dot 
} from 'recharts';
import { 
  MetaNormalizedRow, 
  CreativeRetentionMetrics, 
  EntityMetrics,
  ImportDiagnostic,
  MacroBottleneckStage,
  DataQualityStatus
} from '../types';
import { 
  calculateCreativeRetentionMetrics, 
  calculateAccountRetentionFunnel 
} from '../utils/videoRetentionCalculator';
import ImportAuditModal from './ImportAuditModal';

interface VideoRetentionSectionProps {
  rows: MetaNormalizedRow[];
  creatives: EntityMetrics[];
  onLoadDemoData?: () => void;
  diagnostic?: ImportDiagnostic;
  filename?: string;
}

export default function VideoRetentionSection({ 
  rows, 
  creatives, 
  onLoadDemoData, 
  diagnostic, 
  filename 
}: VideoRetentionSectionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [bottleneckFilter, setBottleneckFilter] = useState<string>('ALL');
  const [qualityFilter, setQualityFilter] = useState<string>('ALL');
  const [selectedCreativeId, setSelectedCreativeId] = useState<string | null>(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [yAxisMode, setYAxisMode] = useState<'PERCENT' | 'ABSOLUTE'>('PERCENT');
  const [viewMode, setViewMode] = useState<'INDIVIDUAL' | 'COMPARATIVE' | 'TABLE'>('INDIVIDUAL');
  
  // Side-by-side comparison state
  const [compareCreativeIds, setCompareCreativeIds] = useState<string[]>([]);

  const videoMetricsAuditList = useMemo(() => {
    const checkMetricPresence = (key: string) => {
      if (rows && rows.some(r => Number((r as any)[key] || 0) > 0)) return true;
      if (diagnostic?.headerAuditCatalog) {
        return diagnostic.headerAuditCatalog.some(item => item.canonicalMetric === key && item.status === 'RECOGNIZED');
      }
      return false;
    };

    return [
      { key: 'video_plays', display: 'Início (Plays)', present: checkMetricPresence('video_plays') },
      { key: 'video_p25', display: '25%', present: checkMetricPresence('video_p25') },
      { key: 'video_p50', display: '50%', present: checkMetricPresence('video_p50') },
      { key: 'video_p75', display: '75%', present: checkMetricPresence('video_p75') },
      { key: 'video_p95', display: '95%', present: checkMetricPresence('video_p95') },
      { key: 'video_p100', display: '100% (Conclusão)', present: checkMetricPresence('video_p100') },
    ];
  }, [rows, diagnostic]);

  // Group rows by creative / ad_name
  const creativeMetricsList = useMemo(() => {
    const map = new Map<string, MetaNormalizedRow[]>();
    for (const r of rows) {
      const name = r.ad_name || 'Anúncio Sem Nome';
      if (!map.has(name)) {
        map.set(name, []);
      }
      map.get(name)!.push(r);
    }

    const list: CreativeRetentionMetrics[] = [];
    map.forEach((creativeRows, adName) => {
      const entity = creatives.find(c => c.name.toLowerCase() === adName.toLowerCase());
      const m = calculateCreativeRetentionMetrics(creativeRows, adName, entity);
      list.push(m);
    });

    // Sort by spend descending
    list.sort((a, b) => b.spend - a.spend);
    return list;
  }, [rows, creatives]);

  const videoCreatives = useMemo(() => {
    return creativeMetricsList.filter(c => c.hasVideoData);
  }, [creativeMetricsList]);

  // Account level aggregated funnel
  const accountFunnel = useMemo(() => {
    return calculateAccountRetentionFunnel(creativeMetricsList);
  }, [creativeMetricsList]);

  // Set default selected creative when list changes
  React.useEffect(() => {
    if (videoCreatives.length > 0 && !selectedCreativeId) {
      setSelectedCreativeId(videoCreatives[0].id);
      if (videoCreatives.length >= 2) {
        setCompareCreativeIds([videoCreatives[0].id, videoCreatives[1].id]);
      } else {
        setCompareCreativeIds([videoCreatives[0].id]);
      }
    }
  }, [videoCreatives, selectedCreativeId]);

  // Filtered creatives list
  const filteredCreatives = useMemo(() => {
    return videoCreatives.filter(c => {
      const matchesSearch = c.ad_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.campaign_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            c.id.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesBottleneck = bottleneckFilter === 'ALL' || c.macroBottleneckStage === bottleneckFilter;
      const matchesQuality = qualityFilter === 'ALL' || c.dataQualityStatus === qualityFilter;

      return matchesSearch && matchesBottleneck && matchesQuality;
    });
  }, [videoCreatives, searchTerm, bottleneckFilter, qualityFilter]);

  // Currently active single creative
  const activeCreative = useMemo(() => {
    return videoCreatives.find(c => c.id === selectedCreativeId) || videoCreatives[0] || null;
  }, [videoCreatives, selectedCreativeId]);

  // Recharts Data formatting for Active Creative
  const singleChartData = useMemo(() => {
    if (!activeCreative) return [];

    const c = activeCreative;
    const hasStart = c.hasStartMetric;

    const items = [];

    if (hasStart) {
      items.push({
        checkpoint: 'Início',
        position: 0,
        pct: 100,
        abs: c.baseCount,
        label: 'Início do Vídeo',
        concept: 'Primeiros Quadros',
        prevDropPct: 0,
        prevDropAbs: 0,
        isHighlightDrop: false
      });
    }

    items.push({
      checkpoint: '25%',
      position: 25,
      pct: c.retention25Pct,
      abs: c.video_p25,
      label: '25% do Vídeo',
      concept: 'Abertura & Hook',
      prevDropPct: c.stepDropOffs.step0to25.pctDropFromPrev,
      prevDropAbs: c.stepDropOffs.step0to25.absDrop,
      isHighlightDrop: c.biggestDropStep === '0_25'
    });

    items.push({
      checkpoint: '50%',
      position: 50,
      pct: c.retention50Pct,
      abs: c.video_p50,
      label: '50% do Vídeo',
      concept: 'Desenvolvimento Inicial',
      prevDropPct: c.stepDropOffs.step25to50.pctDropFromPrev,
      prevDropAbs: c.stepDropOffs.step25to50.absDrop,
      isHighlightDrop: c.biggestDropStep === '25_50'
    });

    items.push({
      checkpoint: '75%',
      position: 75,
      pct: c.retention75Pct,
      abs: c.video_p75,
      label: '75% do Vídeo',
      concept: 'Proposta & Prova',
      prevDropPct: c.stepDropOffs.step50to75.pctDropFromPrev,
      prevDropAbs: c.stepDropOffs.step50to75.absDrop,
      isHighlightDrop: c.biggestDropStep === '50_75'
    });

    items.push({
      checkpoint: '95%',
      position: 95,
      pct: c.retention95Pct,
      abs: c.video_p95 > 0 ? c.video_p95 : c.video_p100,
      label: '95% do Vídeo',
      concept: 'Oferta & Fechamento',
      prevDropPct: c.stepDropOffs.step75to95.pctDropFromPrev,
      prevDropAbs: c.stepDropOffs.step75to95.absDrop,
      isHighlightDrop: c.biggestDropStep === '75_95'
    });

    items.push({
      checkpoint: '100%',
      position: 100,
      pct: c.retention100Pct,
      abs: c.video_p100,
      label: '100% (Conclusão)',
      concept: 'CTA Final',
      prevDropPct: c.stepDropOffs.step95to100.pctDropFromPrev,
      prevDropAbs: c.stepDropOffs.step95to100.absDrop,
      isHighlightDrop: c.biggestDropStep === '95_100'
    });

    return items;
  }, [activeCreative]);

  // Comparative Chart Data
  const comparativeChartData = useMemo(() => {
    if (compareCreativeIds.length === 0) return [];
    
    const selectedList = videoCreatives.filter(c => compareCreativeIds.includes(c.id));
    if (selectedList.length === 0) return [];

    const checkpoints = [
      { key: 'start', label: 'Início', pos: 0 },
      { key: '25', label: '25%', pos: 25 },
      { key: '50', label: '50%', pos: 50 },
      { key: '75', label: '75%', pos: 75 },
      { key: '95', label: '95%', pos: 95 },
      { key: '100', label: '100%', pos: 100 },
    ];

    return checkpoints.map(cp => {
      const rowData: any = { checkpoint: cp.label, pos: cp.pos };
      selectedList.forEach((c, idx) => {
        const fieldName = `creative_${idx}`;
        if (cp.key === 'start') {
          rowData[fieldName] = yAxisMode === 'PERCENT' ? (c.hasStartMetric ? 100 : null) : (c.hasStartMetric ? c.baseCount : null);
        } else if (cp.key === '25') {
          rowData[fieldName] = yAxisMode === 'PERCENT' ? c.retention25Pct : c.video_p25;
        } else if (cp.key === '50') {
          rowData[fieldName] = yAxisMode === 'PERCENT' ? c.retention50Pct : c.video_p50;
        } else if (cp.key === '75') {
          rowData[fieldName] = yAxisMode === 'PERCENT' ? c.retention75Pct : c.video_p75;
        } else if (cp.key === '95') {
          rowData[fieldName] = yAxisMode === 'PERCENT' ? c.retention95Pct : c.video_p95;
        } else if (cp.key === '100') {
          rowData[fieldName] = yAxisMode === 'PERCENT' ? c.retention100Pct : c.video_p100;
        }
        rowData[`${fieldName}_name`] = c.ad_name;
      });
      return rowData;
    });
  }, [compareCreativeIds, videoCreatives, yAxisMode]);

  // Comparative KPIs
  const comparativeKpis = useMemo(() => {
    if (videoCreatives.length === 0) return null;

    const sortedBy25 = [...videoCreatives].sort((a, b) => b.retention25Pct - a.retention25Pct);
    const sortedBy50 = [...videoCreatives].sort((a, b) => b.retention50Pct - a.retention50Pct);
    const sortedBy100 = [...videoCreatives].sort((a, b) => b.retention100Pct - a.retention100Pct);
    const sortedByDrop = [...videoCreatives].sort((a, b) => b.biggestDropPct - a.biggestDropPct);

    return {
      bestHook: sortedBy25[0],
      bestMiddle: sortedBy50[0],
      bestCompletion: sortedBy100[0],
      sharpestDrop: sortedByDrop[0]
    };
  }, [videoCreatives]);

  // Helper for bottleneck badges
  const renderBottleneckBadge = (stage: MacroBottleneckStage, label?: string) => {
    switch (stage) {
      case 'gargalo_no_comeco':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-950/80 text-rose-300 border border-rose-800/50">
            <Flame className="w-3.5 h-3.5 mr-1 text-rose-400" />
            {label || 'Gargalo no Começo (Hook)'}
          </span>
        );
      case 'gargalo_no_meio':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-950/80 text-amber-300 border border-amber-800/50">
            <TrendingDown className="w-3.5 h-3.5 mr-1 text-amber-400" />
            {label || 'Gargalo no Meio (Proposta)'}
          </span>
        );
      case 'gargalo_no_fim':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-950/80 text-blue-300 border border-blue-800/50">
            <Target className="w-3.5 h-3.5 mr-1 text-blue-400" />
            {label || 'Gargalo no Fim (CTA)'}
          </span>
        );
      case 'retencao_consistente':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800/50">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-400" />
            {label || 'Retenção Consistente'}
          </span>
        );
      case 'dados_inconsistentes':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-950/80 text-purple-300 border border-purple-800/50">
            <AlertTriangle className="w-3.5 h-3.5 mr-1 text-purple-400" />
            {label || 'Dados Inconsistentes'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-900 text-slate-400 border border-slate-800">
            <Info className="w-3.5 h-3.5 mr-1 text-slate-400" />
            {label || 'Amostra Insuficiente'}
          </span>
        );
    }
  };

  if (videoCreatives.length === 0) {
    return (
      <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-8 text-center my-6">
        <div className="w-16 h-16 rounded-full bg-blue-950/50 border border-blue-800/40 flex items-center justify-center mx-auto mb-4">
          <Video className="w-8 h-8 text-blue-400" />
        </div>
        <h3 className="text-xl font-bold text-slate-100 mb-2">Sem Métricas de Vídeo Registradas</h3>
        <p className="text-slate-400 text-sm max-w-xl mx-auto mb-6 leading-relaxed">
          O relatório importado não contém colunas de reprodução de vídeo (como <code className="text-blue-300 bg-slate-900 px-1.5 py-0.5 rounded">25%</code>, <code className="text-blue-300 bg-slate-900 px-1.5 py-0.5 rounded">50%</code>, <code className="text-blue-300 bg-slate-900 px-1.5 py-0.5 rounded">75%</code> e <code className="text-blue-300 bg-slate-900 px-1.5 py-0.5 rounded">100%</code>).
        </p>
        
        {onLoadDemoData && (
          <button
            onClick={onLoadDemoData}
            className="inline-flex items-center px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-all shadow-lg shadow-blue-900/20"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Carregar Relatório de Demonstração com Vídeos
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 my-6">
      {/* SECTION HEADER */}
      <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/60">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-2 rounded-lg bg-blue-950/80 border border-blue-800/50 text-blue-400">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-100">Análise de Retenção & Gargalos de Vídeo</h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-950/80 text-blue-300 border border-blue-800/50">
                HubFive Engine
              </span>
            </div>
            <p className="text-slate-400 text-sm">
              Mapeamento da curva de retenção por criativo para identificar exatamente onde o público abandona o vídeo e gerar hipóteses de roteiro acionáveis.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAuditModalOpen(true)}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-800 flex items-center transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2 text-blue-400" />
              Auditoria de Colunas
            </button>
          </div>
        </div>

        {/* ACCOUNT LEVEL FUNNEL SUMMARY */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center">
              <Layers className="w-4 h-4 mr-1.5 text-blue-400" />
              Funil Agregado da Conta ({accountFunnel.totalCreativesWithVideo} Criativos)
            </h3>
            {accountFunnel.hasStartMetric ? (
              <span className="text-xs text-emerald-400 font-medium flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Base Inicial Completa (Início Registrado)
              </span>
            ) : (
              <span className="text-xs text-amber-400 font-medium flex items-center">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                Início não informado (Curva iniciada em 25%)
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* START / INÍCIO */}
            <div className={`p-3.5 rounded-lg border ${accountFunnel.hasStartMetric ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-900/30 border-slate-800/40 opacity-60'}`}>
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">Início (0%)</div>
              <div className="text-lg font-bold text-slate-100">
                {accountFunnel.hasStartMetric ? accountFunnel.totalStart.toLocaleString('pt-BR') : 'Ausente'}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {accountFunnel.hasStartMetric ? '100% do público' : 'N/A no relatório'}
              </div>
            </div>

            {/* 25% */}
            <div className={`p-3.5 rounded-lg border ${accountFunnel.biggestDropStep === '0_25' ? 'bg-rose-950/30 border-rose-800/60' : 'bg-slate-900/80 border-slate-800'}`}>
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">25% (Abertura)</div>
              <div className="text-lg font-bold text-slate-100">
                {accountFunnel.totalP25.toLocaleString('pt-BR')}
              </div>
              <div className="text-xs font-semibold text-blue-400 mt-1">
                {accountFunnel.retention25Pct}% retido
              </div>
              {accountFunnel.hasStartMetric && (
                <div className="text-[10px] text-rose-400 mt-0.5">
                  -{accountFunnel.stepDropOffs.step0to25.pctDropFromPrev}% queda
                </div>
              )}
            </div>

            {/* 50% */}
            <div className={`p-3.5 rounded-lg border ${accountFunnel.biggestDropStep === '25_50' ? 'bg-rose-950/30 border-rose-800/60' : 'bg-slate-900/80 border-slate-800'}`}>
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">50% (Meio)</div>
              <div className="text-lg font-bold text-slate-100">
                {accountFunnel.totalP50.toLocaleString('pt-BR')}
              </div>
              <div className="text-xs font-semibold text-blue-400 mt-1">
                {accountFunnel.retention50Pct}% retido
              </div>
              <div className="text-[10px] text-rose-400 mt-0.5">
                -{accountFunnel.stepDropOffs.step25to50.pctDropFromPrev}% queda
              </div>
            </div>

            {/* 75% */}
            <div className={`p-3.5 rounded-lg border ${accountFunnel.biggestDropStep === '50_75' ? 'bg-rose-950/30 border-rose-800/60' : 'bg-slate-900/80 border-slate-800'}`}>
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">75% (Proposta)</div>
              <div className="text-lg font-bold text-slate-100">
                {accountFunnel.totalP75.toLocaleString('pt-BR')}
              </div>
              <div className="text-xs font-semibold text-blue-400 mt-1">
                {accountFunnel.retention75Pct}% retido
              </div>
              <div className="text-[10px] text-rose-400 mt-0.5">
                -{accountFunnel.stepDropOffs.step50to75.pctDropFromPrev}% queda
              </div>
            </div>

            {/* 95% */}
            <div className={`p-3.5 rounded-lg border ${accountFunnel.biggestDropStep === '75_95' ? 'bg-rose-950/30 border-rose-800/60' : 'bg-slate-900/80 border-slate-800'}`}>
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">95% (Oferta)</div>
              <div className="text-lg font-bold text-slate-100">
                {accountFunnel.totalP95 > 0 ? accountFunnel.totalP95.toLocaleString('pt-BR') : accountFunnel.totalP100.toLocaleString('pt-BR')}
              </div>
              <div className="text-xs font-semibold text-blue-400 mt-1">
                {accountFunnel.retention95Pct}% retido
              </div>
              <div className="text-[10px] text-rose-400 mt-0.5">
                -{accountFunnel.stepDropOffs.step75to95.pctDropFromPrev}% queda
              </div>
            </div>

            {/* 100% */}
            <div className={`p-3.5 rounded-lg border ${accountFunnel.biggestDropStep === '95_100' ? 'bg-rose-950/30 border-rose-800/60' : 'bg-slate-900/80 border-slate-800'}`}>
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">100% (Conclusão)</div>
              <div className="text-lg font-bold text-emerald-400">
                {accountFunnel.totalP100.toLocaleString('pt-BR')}
              </div>
              <div className="text-xs font-semibold text-emerald-400 mt-1">
                {accountFunnel.retention100Pct}% taxa total
              </div>
              <div className="text-[10px] text-rose-400 mt-0.5">
                -{accountFunnel.stepDropOffs.step95to100.pctDropFromPrev}% queda
              </div>
            </div>
          </div>

          {/* Overall Account Bottleneck Message */}
          <div className="mt-4 p-4 rounded-lg bg-blue-950/30 border border-blue-800/40 flex items-start gap-3">
            <Zap className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-slate-100 font-semibold mr-1">Diagnóstico Geral da Conta:</strong>
              {accountFunnel.overallHypothesis}
            </div>
          </div>
        </div>
      </div>

      {/* CONTROLS BAR: VIEW MODES & FILTERS */}
      <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* View Mode Toggle */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-lg border border-slate-800">
          <button
            onClick={() => setViewMode('INDIVIDUAL')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center ${
              viewMode === 'INDIVIDUAL' 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Eye className="w-3.5 h-3.5 mr-1.5" />
            Análise Individual
          </button>
          <button
            onClick={() => setViewMode('COMPARATIVE')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center ${
              viewMode === 'COMPARATIVE' 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 mr-1.5" />
            Comparador
          </button>
          <button
            onClick={() => setViewMode('TABLE')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center ${
              viewMode === 'TABLE' 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5 mr-1.5" />
            Tabela do Relatório
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Box */}
          <div className="relative min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar criativo..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Bottleneck Filter */}
          <select
            value={bottleneckFilter}
            onChange={e => setBottleneckFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">Todos os Gargalos</option>
            <option value="gargalo_no_comeco">Gargalo no Começo (Hook)</option>
            <option value="gargalo_no_meio">Gargalo no Meio (Proposta)</option>
            <option value="gargalo_no_fim">Gargalo no Fim (CTA)</option>
            <option value="retencao_consistente">Retenção Consistente</option>
            <option value="dados_inconsistentes">Dados Inconsistentes</option>
          </select>

          {/* Y Axis Toggle */}
          <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
            <button
              onClick={() => setYAxisMode('PERCENT')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                yAxisMode === 'PERCENT' ? 'bg-slate-800 text-blue-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              % Retenção
            </button>
            <button
              onClick={() => setYAxisMode('ABSOLUTE')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                yAxisMode === 'ABSOLUTE' ? 'bg-slate-800 text-blue-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Absoluto (Reproduções)
            </button>
          </div>
        </div>
      </div>

      {/* VIEW MODE 1: INDIVIDUAL CREATIVE DEEP DIVE */}
      {viewMode === 'INDIVIDUAL' && activeCreative && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: CREATIVE SELECTOR LIST */}
          <div className="lg:col-span-4 bg-[#050811] rounded-xl border border-slate-800/80 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Criativos Mapeados ({filteredCreatives.length})
              </span>
              <span className="text-[11px] text-slate-400">Ordenado por Investimento</span>
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {filteredCreatives.map(c => {
                const isSelected = c.id === activeCreative.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCreativeId(c.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-all ${
                      isSelected 
                        ? 'bg-blue-950/40 border-blue-600/80 shadow-md' 
                        : 'bg-slate-900/50 border-slate-800/60 hover:bg-slate-900 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="font-semibold text-xs text-slate-200 line-clamp-1 truncate" title={c.ad_name}>
                        {c.ad_name}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                      <span>R$ {c.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                      <span>CTR: {c.ctr}%</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/40">
                      {renderBottleneckBadge(c.macroBottleneckStage, c.macroBottleneckLabel)}
                      <span className="text-[10px] text-slate-400 font-mono">
                        Maior Queda: <strong className="text-rose-400">-{c.biggestDropPct}%</strong>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN: CHART & DETAILED DIAGNOSIS */}
          <div className="lg:col-span-8 space-y-6">
            {/* ACTIVE CREATIVE TITLE HEADER */}
            <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                <div>
                  <div className="text-xs text-slate-400 font-mono mb-1">{activeCreative.campaign_name}</div>
                  <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                    {activeCreative.ad_name}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  {renderBottleneckBadge(activeCreative.macroBottleneckStage, activeCreative.macroBottleneckLabel)}
                  <span className="text-xs text-slate-400 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-md">
                    {activeCreative.confidenceLabel}
                  </span>
                </div>
              </div>

              {/* Warnings for partial or inconsistent data */}
              {activeCreative.dataQualityStatus === 'PARTIAL' && (
                <div className="mb-4 p-3 rounded-lg bg-amber-950/40 border border-amber-800/50 text-amber-300 text-xs flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2 text-amber-400 shrink-0" />
                  {activeCreative.dataQualityMessage || 'A métrica de início de vídeo não está disponível. A análise da curva inicia em 25%.'}
                </div>
              )}

              {activeCreative.dataQualityStatus === 'INCONSISTENT' && (
                <div className="mb-4 p-3 rounded-lg bg-purple-950/40 border border-purple-800/50 text-purple-300 text-xs flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-2 text-purple-400 shrink-0" />
                  {activeCreative.dataQualityMessage}
                </div>
              )}

              {/* RECHARTS AREA / LINE CURVE */}
              <div className="mt-2">
                <div className="flex items-center justify-between mb-2 text-xs text-slate-400">
                  <span>Curva de Permanência ({yAxisMode === 'PERCENT' ? '% do Início' : 'Volume de Reproduções'})</span>
                  <span className="text-slate-400 font-mono text-[11px]">
                    Destaque: <span className="text-rose-400 font-bold">Maior Ponto de Queda ({activeCreative.biggestDropLabel})</span>
                  </span>
                </div>

                <div className="h-72 w-full bg-slate-900/60 rounded-xl p-3 border border-slate-800/60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={singleChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorBlue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                      <XAxis 
                        dataKey="checkpoint" 
                        stroke="#64748b" 
                        tick={{ fontSize: 11, fill: '#94a3b8' }} 
                      />
                      <YAxis 
                        stroke="#64748b" 
                        tick={{ fontSize: 11, fill: '#94a3b8' }} 
                        domain={yAxisMode === 'PERCENT' ? [0, 100] : [0, 'auto']}
                        unit={yAxisMode === 'PERCENT' ? '%' : ''}
                      />

                      <RechartsTooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-[#0b0f19] border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-1">
                                <div className="font-bold text-slate-100 flex items-center justify-between gap-4">
                                  <span>{data.label}</span>
                                  <span className="text-blue-400">{data.pct}%</span>
                                </div>
                                <div className="text-slate-400 text-[11px]">{data.concept}</div>
                                <div className="text-slate-300 font-mono text-[11px]">
                                  Volume: {data.abs?.toLocaleString('pt-BR')} reproduções
                                </div>
                                {data.prevDropPct > 0 && (
                                  <div className="text-rose-400 font-semibold text-[11px] border-t border-slate-800 pt-1 mt-1">
                                    Queda da etapa anterior: -{data.prevDropPct}% ({data.prevDropAbs?.toLocaleString('pt-BR')} pessoas)
                                  </div>
                                )}
                              </div>
                            );
                          }
                          return null;
                        }}
                      />

                      <Area 
                        type="monotone" 
                        dataKey={yAxisMode === 'PERCENT' ? 'pct' : 'abs'} 
                        stroke="#3b82f6" 
                        strokeWidth={2.5}
                        fillOpacity={1} 
                        fill="url(#colorBlue)" 
                        dot={(props: any) => {
                          const { cx, cy, payload } = props;
                          const isBottleneck = payload.isHighlightDrop;
                          return (
                            <circle
                              key={`dot-${payload.checkpoint}`}
                              cx={cx}
                              cy={cy}
                              r={isBottleneck ? 6 : 4}
                              fill={isBottleneck ? '#f43f5e' : '#3b82f6'}
                              stroke="#050811"
                              strokeWidth={2}
                            />
                          );
                        }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* CHECKPOINT METRICS STRIP */}
              <div className="grid grid-cols-5 gap-2 mt-4 text-center">
                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">25%</div>
                  <div className="text-sm font-bold text-slate-200">{activeCreative.retention25Pct}%</div>
                  <div className="text-[10px] text-slate-400 font-mono">{activeCreative.video_p25.toLocaleString('pt-BR')}</div>
                </div>

                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">50%</div>
                  <div className="text-sm font-bold text-slate-200">{activeCreative.retention50Pct}%</div>
                  <div className="text-[10px] text-slate-400 font-mono">{activeCreative.video_p50.toLocaleString('pt-BR')}</div>
                </div>

                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">75%</div>
                  <div className="text-sm font-bold text-slate-200">{activeCreative.retention75Pct}%</div>
                  <div className="text-[10px] text-slate-400 font-mono">{activeCreative.video_p75.toLocaleString('pt-BR')}</div>
                </div>

                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">95%</div>
                  <div className="text-sm font-bold text-slate-200">{activeCreative.retention95Pct}%</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {(activeCreative.video_p95 || activeCreative.video_p100).toLocaleString('pt-BR')}
                  </div>
                </div>

                <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400 uppercase">100%</div>
                  <div className="text-sm font-bold text-emerald-400">{activeCreative.retention100Pct}%</div>
                  <div className="text-[10px] text-slate-400 font-mono">{activeCreative.video_p100.toLocaleString('pt-BR')}</div>
                </div>
              </div>
            </div>

            {/* DIAGNOSTIC & HYPOTHESIS CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* SIGNAL & HYPOTHESIS */}
              <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-5 space-y-3">
                <div className="flex items-center gap-2 text-rose-400 text-xs font-bold uppercase tracking-wider">
                  <Flame className="w-4 h-4" />
                  Sinal & Hipótese de Abandono
                </div>

                <div className="text-sm font-bold text-slate-100">
                  {activeCreative.behavioralSignal}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  {activeCreative.dropHypothesis}
                </p>

                <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                  <span>Elemento a Investigar:</span>
                  <strong className="text-blue-300">{activeCreative.creativeElementToInvestigate}</strong>
                </div>
              </div>

              {/* ACTIONABLE RECOMMENDATION */}
              <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  <Lightbulb className="w-4 h-4" />
                  Recomendação Prática de Roteiro
                </div>

                <p className="text-xs text-slate-200 leading-relaxed bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                  {activeCreative.practicalRecommendation}
                </p>

                <div className="p-2.5 rounded-lg bg-blue-950/30 border border-blue-800/40 text-xs text-blue-200 flex items-start gap-2">
                  <ArrowRight className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-blue-100 mb-0.5">Sugestão do Próximo Teste:</strong>
                    {activeCreative.nextTestSuggestion}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 2: COMPARATIVE MODE */}
      {viewMode === 'COMPARATIVE' && (
        <div className="space-y-6">
          {/* SELECT CREATIVES TO COMPARE */}
          <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-5">
            <h3 className="text-sm font-bold text-slate-200 mb-3 flex items-center">
              <Sliders className="w-4 h-4 mr-2 text-blue-400" />
              Selecione até 3 Criativos para Comparação
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[0, 1, 2].map(idx => (
                <div key={idx} className="space-y-1">
                  <label className="text-[11px] font-medium text-slate-400">Criativo {idx + 1}</label>
                  <select
                    value={compareCreativeIds[idx] || ''}
                    onChange={e => {
                      const newIds = [...compareCreativeIds];
                      newIds[idx] = e.target.value;
                      setCompareCreativeIds(newIds.filter(Boolean));
                    }}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Nenhum Selecionado</option>
                    {videoCreatives.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.ad_name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* OVERLAY RECHARTS LINE CHART */}
          <div className="bg-[#050811] rounded-xl border border-slate-800/80 p-5">
            <h4 className="text-sm font-bold text-slate-200 mb-4">
              Comparação das Curvas de Permanência
            </h4>

            <div className="h-80 w-full bg-slate-900/60 rounded-xl p-3 border border-slate-800/60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={comparativeChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />
                  <XAxis dataKey="checkpoint" stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis 
                    stroke="#64748b" 
                    tick={{ fontSize: 11, fill: '#94a3b8' }} 
                    domain={yAxisMode === 'PERCENT' ? [0, 100] : [0, 'auto']}
                    unit={yAxisMode === 'PERCENT' ? '%' : ''}
                  />

                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-[#0b0f19] border border-slate-700 p-3 rounded-lg shadow-xl text-xs space-y-2">
                            <div className="font-bold text-slate-200 border-b border-slate-800 pb-1">
                              Ponto do Vídeo: {payload[0]?.payload?.checkpoint}
                            </div>
                            {payload.map((entry: any, index: number) => {
                              const name = entry.payload[`creative_${index}_name`];
                              return (
                                <div key={index} className="flex items-center justify-between gap-4">
                                  <span style={{ color: entry.color }} className="font-medium line-clamp-1 max-w-[180px]">
                                    {name || entry.name}:
                                  </span>
                                  <span className="font-bold text-slate-100">
                                    {entry.value}{yAxisMode === 'PERCENT' ? '%' : ' plays'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  {compareCreativeIds.map((id, idx) => {
                    const colors = ['#3b82f6', '#f8fafc', '#a855f7'];
                    return (
                      <Line
                        key={id}
                        type="monotone"
                        dataKey={`creative_${idx}`}
                        name={`Criativo ${idx + 1}`}
                        stroke={colors[idx % colors.length]}
                        strokeWidth={3}
                        dot={{ r: 4 }}
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* COMPARATIVE MATRIX HIGHLIGHTS */}
          {comparativeKpis && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#050811] border border-slate-800/80 space-y-1">
                <div className="text-[11px] font-bold text-blue-400 uppercase tracking-wider">Melhor Hook (25%)</div>
                <div className="text-sm font-bold text-slate-100 line-clamp-1">{comparativeKpis.bestHook.ad_name}</div>
                <div className="text-xs text-slate-400">{comparativeKpis.bestHook.retention25Pct}% mantido na abertura</div>
              </div>

              <div className="p-4 rounded-xl bg-[#050811] border border-slate-800/80 space-y-1">
                <div className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">Melhor Sustentação (50%)</div>
                <div className="text-sm font-bold text-slate-100 line-clamp-1">{comparativeKpis.bestMiddle.ad_name}</div>
                <div className="text-xs text-slate-400">{comparativeKpis.bestMiddle.retention50Pct}% mantido no meio</div>
              </div>

              <div className="p-4 rounded-xl bg-[#050811] border border-slate-800/80 space-y-1">
                <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Maior Conclusão (100%)</div>
                <div className="text-sm font-bold text-slate-100 line-clamp-1">{comparativeKpis.bestCompletion.ad_name}</div>
                <div className="text-xs text-slate-400">{comparativeKpis.bestCompletion.retention100Pct}% concluído</div>
              </div>

              <div className="p-4 rounded-xl bg-[#050811] border border-slate-800/80 space-y-1">
                <div className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">Maior Ponto de Queda</div>
                <div className="text-sm font-bold text-slate-100 line-clamp-1">{comparativeKpis.sharpestDrop.ad_name}</div>
                <div className="text-xs text-rose-400">-{comparativeKpis.sharpestDrop.biggestDropPct}% em {comparativeKpis.sharpestDrop.biggestDropLabel}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE 3: FULL REPORT TABLE */}
      {viewMode === 'TABLE' && (
        <div className="bg-[#050811] rounded-xl border border-slate-800/80 overflow-hidden">
          <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 flex items-center">
              <BarChart2 className="w-4 h-4 mr-2 text-blue-400" />
              Tabela de Retenção de Vídeo por Criativo ({filteredCreatives.length})
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/80 text-slate-400 uppercase font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Criativo</th>
                  <th className="py-3 px-3 text-right">Início</th>
                  <th className="py-3 px-3 text-right">25%</th>
                  <th className="py-3 px-3 text-right">50%</th>
                  <th className="py-3 px-3 text-right">75%</th>
                  <th className="py-3 px-3 text-right">95%</th>
                  <th className="py-3 px-3 text-right">100%</th>
                  <th className="py-3 px-3 text-right">Maior Queda</th>
                  <th className="py-3 px-3">Gargalo Principal</th>
                  <th className="py-3 px-3 text-center">Ação</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/60">
                {filteredCreatives.map(c => (
                  <tr key={c.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-200">
                      <div className="line-clamp-1" title={c.ad_name}>{c.ad_name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{c.campaign_name}</div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono">
                      {c.hasStartMetric ? c.baseCount.toLocaleString('pt-BR') : '-'}
                    </td>

                    <td className="py-3 px-3 text-right font-mono">
                      <span className="text-slate-200 font-semibold">{c.retention25Pct}%</span>
                      <div className="text-[10px] text-slate-500">{c.video_p25.toLocaleString('pt-BR')}</div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono">
                      <span className="text-slate-200 font-semibold">{c.retention50Pct}%</span>
                      <div className="text-[10px] text-slate-500">{c.video_p50.toLocaleString('pt-BR')}</div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono">
                      <span className="text-slate-200 font-semibold">{c.retention75Pct}%</span>
                      <div className="text-[10px] text-slate-500">{c.video_p75.toLocaleString('pt-BR')}</div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono">
                      <span className="text-slate-200 font-semibold">{c.retention95Pct}%</span>
                      <div className="text-[10px] text-slate-500">
                        {(c.video_p95 || c.video_p100).toLocaleString('pt-BR')}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono">
                      <span className="text-emerald-400 font-bold">{c.retention100Pct}%</span>
                      <div className="text-[10px] text-slate-500">{c.video_p100.toLocaleString('pt-BR')}</div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-rose-400 font-semibold">
                      -{c.biggestDropPct}%
                      <div className="text-[10px] text-slate-500">{c.biggestDropLabel}</div>
                    </td>

                    <td className="py-3 px-3">
                      {renderBottleneckBadge(c.macroBottleneckStage, c.macroBottleneckLabel)}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <button
                        onClick={() => {
                          setSelectedCreativeId(c.id);
                          setViewMode('INDIVIDUAL');
                        }}
                        className="px-2.5 py-1 rounded bg-slate-900 hover:bg-blue-600 text-slate-300 hover:text-white border border-slate-800 text-[11px] transition-colors"
                      >
                        Ver Curva
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDIT MODAL */}
      <ImportAuditModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
        diagnostic={diagnostic}
        filename={filename}
      />
    </div>
  );
}
