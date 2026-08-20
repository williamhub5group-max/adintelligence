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
    <div id="ai-strategic-report" className="space-y-6">
      
      {/* Top Banner Header */}
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 relative overflow-hidden shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-[#000000] border border-blue-500/20 rounded-2xl text-blue-400">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white uppercase tracking-tight">Análise Estratégica AI • Gemini Consultant</h2>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded">
                  gemini-2.5-flash
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5 font-medium">
                Interpretador estratégico traduzindo dados do motor determinístico em plano de ação prático.
              </p>
            </div>
          </div>

          <button
            id="btn-reanalyze-ai"
            onClick={onGenerateAiReport}
            disabled={isLoadingAi}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 shrink-0 shadow-lg shadow-blue-600/20"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAi ? 'animate-spin' : ''}`} />
            <span>{isLoadingAi ? 'Analisando Conta...' : 'Gerar Análise com IA'}</span>
          </button>
        </div>
      </div>

      {isLoadingAi ? (
        <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-12 text-center space-y-4">
          <div className="inline-flex p-4 bg-[#000000] text-blue-400 rounded-full border border-blue-500/20 animate-pulse">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-extrabold text-white uppercase tracking-tight">Gemini está processando os dados da conta...</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto font-medium">
            Processando métricas de retenção de criativos, curva de CPL, saúde do funil e cruzando com as metas configuradas.
          </p>
        </div>
      ) : !aiReport ? (
        <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-8 text-center space-y-4">
          <Bot className="w-8 h-8 text-blue-400 mx-auto" />
          <h3 className="text-sm font-extrabold text-white uppercase tracking-tight">Nenhum relatório IA gerado ainda</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto font-medium">
            Clique no botão acima para acionar o parecer estratégico do Gemini AI.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Executive Summary Box */}
          <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 text-white font-extrabold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>Resumo Executivo da Operação</span>
            </div>
            <p className="text-xs text-zinc-200 leading-relaxed whitespace-pre-line font-medium">
              {aiReport.executiveSummary}
            </p>
          </div>

          {/* Main Bottleneck Alert */}
          <div className="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-5 flex items-start gap-4">
            <div className="p-2.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-xl shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-mono font-bold text-rose-400 uppercase tracking-wider block">Gargalo Principal Identificado</span>
              <p className="text-xs text-zinc-100 font-bold leading-relaxed">
                {aiReport.mainBottleneck}
              </p>
            </div>
          </div>

          {/* Working vs Not Working Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Working */}
            <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 text-blue-400 font-extrabold text-xs uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>O que ESTÁ FUNCIONANDO (Escalar)</span>
              </div>
              <ul className="space-y-2.5 text-xs text-zinc-300">
                {aiReport.whatIsWorking.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-[#000000] p-3 rounded-xl border border-[#141b2d] font-medium">
                    <span className="text-blue-400 font-bold font-mono">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Not Working */}
            <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4" />
                <span>O que NÃO ESTÁ FUNCIONANDO (Ajustar)</span>
              </div>
              <ul className="space-y-2.5 text-xs text-zinc-300">
                {aiReport.whatIsNotWorking.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-[#000000] p-3 rounded-xl border border-[#141b2d] font-medium">
                    <span className="text-amber-400 font-bold font-mono">!</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* Priority Actions Plan */}
          <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 text-white font-extrabold text-xs uppercase tracking-wider">
              <Zap className="w-4 h-4 text-blue-400" />
              <span>Plano de Ações Prioritárias Recomendadas</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {aiReport.priorityActions.map((act, idx) => (
                <div key={idx} className="bg-[#000000] p-4 rounded-xl border border-[#141b2d] space-y-2">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      Prioridade {act.priority}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      Confiança: {act.confidence}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-white">{act.title}</h4>
                  <p className="text-[11px] text-zinc-400 leading-relaxed font-medium">{act.reason}</p>

                  <div className="pt-2 border-t border-[#141b2d] text-[11px] text-blue-400 font-mono font-bold">
                    ➔ {act.expectedOutcome}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Creative Hooks & Risk Warnings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Hook Ideas */}
            <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs uppercase tracking-wider">
                <Lightbulb className="w-4 h-4" />
                <span>Ideias de Novos Ganchos para Anúncios</span>
              </div>
              <div className="space-y-2 text-xs text-zinc-300">
                {aiReport.creativeHookIdeas.map((hook, idx) => (
                  <div key={idx} className="bg-[#000000] p-3 rounded-xl border border-[#141b2d] font-medium">
                    💡 {hook}
                  </div>
                ))}
              </div>
            </div>

            {/* Risk Warnings */}
            <div className="bg-[#0d0e14] border border-[#1b1e28] rounded-2xl p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-rose-400 font-extrabold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>Alertas de Risco para Gestão de Mídia</span>
              </div>
              <div className="space-y-2 text-xs text-zinc-300">
                {aiReport.riskWarnings.map((warn, idx) => (
                  <div key={idx} className="bg-[#000000] p-3 rounded-xl border border-[#141b2d] font-medium">
                    🛡️ {warn}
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

