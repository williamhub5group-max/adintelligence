import React from 'react';
import { 
  Bot, 
  Sparkles, 
  RefreshCw, 
  CheckCircle2, 
  AlertTriangle, 
  Zap, 
  ShieldAlert, 
  Lightbulb 
} from 'lucide-react';
import { AIAnalysisReport, MetricSummary, HealthScore, UserBenchmarks, EntityMetrics } from '../types';

interface AiStrategicReportProps {
  aiReport: AIAnalysisReport | null;
  summary: MetricSummary;
  healthScore: HealthScore;
  benchmarks: UserBenchmarks;
  topCreatives: EntityMetrics[];
  worstCreatives: EntityMetrics[];
  onGenerateAiReport: () => Promise<void>;
  isLoadingAi: boolean;
}

export default function AiStrategicReport({
  aiReport,
  summary,
  healthScore,
  benchmarks,
  topCreatives,
  worstCreatives,
  onGenerateAiReport,
  isLoadingAi
}: AiStrategicReportProps) {

  return (
    <div id="ai-strategic-report" className="space-y-4">
      
      {/* Top Banner Header */}
      <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#05070c] border border-[#182033] rounded-lg text-blue-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-tight">Análise Estratégica IA • Consultoria Executiva</h2>
                <span className="px-2 py-0.5 text-[9px] font-mono font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded">
                  gemini-2.5-flash
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Diagnóstico gerencial correlacionando funil, criativos, retenção e benchmarks de mercado.
              </p>
            </div>
          </div>

          <button
            id="btn-reanalyze-ai"
            onClick={onGenerateAiReport}
            disabled={isLoadingAi}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAi ? 'animate-spin' : ''}`} />
            <span>{isLoadingAi ? 'Analisando...' : 'Gerar Parecer com IA'}</span>
          </button>
        </div>
      </div>

      {isLoadingAi ? (
        <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-10 text-center space-y-3">
          <div className="inline-flex p-3 bg-[#05070c] text-blue-400 rounded-xl border border-[#182033] animate-pulse">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white">Processando dados com inteligência artificial...</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Correlacionando retenção de criativos, curva de CPL, gargalos de funil e metas configuradas.
          </p>
        </div>
      ) : !aiReport ? (
        <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-8 text-center space-y-3">
          <Bot className="w-6 h-6 text-zinc-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">Nenhum relatório de IA gerado no momento</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Clique no botão acima para acionar o parecer estratégico do Gemini AI.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          
          {/* Executive Summary Box */}
          <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-white font-semibold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>Resumo Executivo da Operação</span>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
              {aiReport.executiveSummary}
            </p>
          </div>

          {/* Main Bottleneck Alert */}
          <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3">
            <div className="p-1.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg shrink-0 mt-0.5">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] font-mono font-semibold text-rose-400 uppercase tracking-wider block">Gargalo Principal Identificado</span>
              <p className="text-xs text-zinc-200 font-medium leading-relaxed">
                {aiReport.mainBottleneck}
              </p>
            </div>
          </div>

          {/* Working vs Not Working Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Working */}
            <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>O que está funcionando (Manter / Escalar)</span>
              </div>
              <ul className="space-y-2 text-xs text-zinc-300">
                {aiReport.whatIsWorking.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-[#05070c] p-2.5 rounded-lg border border-[#151d2f]">
                    <span className="text-emerald-400 font-bold font-mono">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Not Working */}
            <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>O que exige atenção (Corrigir / Testar)</span>
              </div>
              <ul className="space-y-2 text-xs text-zinc-300">
                {aiReport.whatIsNotWorking.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-[#05070c] p-2.5 rounded-lg border border-[#151d2f]">
                    <span className="text-amber-400 font-bold font-mono">!</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* Priority Actions Plan */}
          <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-white font-semibold text-xs uppercase tracking-wider">
              <Zap className="w-4 h-4 text-blue-400" />
              <span>Plano de Ações Prioritárias</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {aiReport.priorityActions.map((act, idx) => (
                <div key={idx} className="bg-[#05070c] p-3.5 rounded-lg border border-[#151d2f] space-y-2">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Prioridade {act.priority}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      Confiança: {act.confidence}
                    </span>
                  </div>

                  <h4 className="text-xs font-semibold text-white">{act.title}</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">{act.reason}</p>

                  <div className="pt-2 border-t border-[#151d2f] text-[11px] text-blue-400 font-mono">
                    ➔ {act.expectedOutcome}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Creative Hooks & Risk Warnings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Hook Ideas */}
            <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider">
                <Lightbulb className="w-4 h-4" />
                <span>Sugestões de Novos Ganchos (Hooks)</span>
              </div>
              <div className="space-y-1.5 text-xs text-zinc-300">
                {aiReport.creativeHookIdeas.map((hook, idx) => (
                  <div key={idx} className="bg-[#05070c] p-2.5 rounded-lg border border-[#151d2f] text-[11px] text-zinc-300">
                    {hook}
                  </div>
                ))}
              </div>
            </div>

            {/* Risk Warnings */}
            <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-400 font-semibold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>Alertas de Risco & Recomendações de Mídia</span>
              </div>
              <div className="space-y-1.5 text-xs text-zinc-300">
                {aiReport.riskWarnings.map((warn, idx) => (
                  <div key={idx} className="bg-[#05070c] p-2.5 rounded-lg border border-[#151d2f] text-[11px] text-zinc-300">
                    {warn}
                  </div>
                ))}
              </div>
            </div>

          </div>

          <div className="text-center text-[10px] text-zinc-600 font-mono">
            Relatório gerado em {new Date(aiReport.generatedAt).toLocaleString('pt-BR')} via Gemini AI.
          </div>

        </div>
      )}

    </div>
  );
}

