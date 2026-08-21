import React, { useState } from 'react';
import { 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  Zap, 
  Sparkles
} from 'lucide-react';
import { HealthScore } from '../types';

interface HealthScoreCardProps {
  healthScore: HealthScore;
}

export default function HealthScoreCard({ healthScore }: HealthScoreCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-blue-400', bg: 'bg-blue-500', border: 'border-blue-500/20' };
    if (score >= 60) return { text: 'text-amber-400', bg: 'bg-amber-400', border: 'border-amber-500/20' };
    return { text: 'text-rose-400', bg: 'bg-rose-400', border: 'border-rose-500/20' };
  };

  const statusLabel = {
    EXCELLENT: 'Excelente Performance',
    GOOD: 'Operação Saudável',
    ATTENTION: 'Atenção Requerida',
    POOR: 'Desempenho Fraco',
    CRITICAL: 'Estado Crítico'
  }[healthScore.status];

  const overallColors = getScoreColor(healthScore.overallScore);

  return (
    <div id="health-score-card" className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 space-y-4">
      
      {/* Executive Decision Header Strip */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        
        {/* Overall Score Badge */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="w-14 h-14 shrink-0 flex flex-col items-center justify-center bg-[#05070c] border border-[#182033] rounded-xl">
            <span className={`text-xl font-bold ${overallColors.text} font-mono tracking-tight`}>
              {healthScore.overallScore}
            </span>
            <span className="text-[9px] text-zinc-500 font-mono font-medium">/ 100</span>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h3 className="text-sm font-bold text-white">Saúde Geral da Operação</h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${overallColors.border} ${overallColors.text} bg-[#05070c]`}>
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-normal max-w-md">
              Índice ponderado calculando atração de criativos, eficiência de custos e conversão.
            </p>
          </div>
        </div>

        {/* Priority Action Callout */}
        <div className="bg-[#05070c] border border-blue-500/20 rounded-xl p-3 max-w-md w-full shrink-0">
          <div className="flex items-center gap-1.5 text-blue-400 text-xs font-semibold mb-1">
            <Zap className="w-3.5 h-3.5" />
            <span>Ação Prioritária</span>
          </div>
          <p className="text-xs text-zinc-200 font-normal leading-relaxed">
            {healthScore.priorityAction}
          </p>
        </div>

      </div>

      {/* Primary Diagnostic Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        
        {/* Bottleneck */}
        <div className="bg-[#05070c] border border-[#182033] rounded-xl p-3.5 flex items-start gap-3">
          <div className="p-1.5 bg-rose-500/10 text-rose-400 rounded-lg shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-semibold text-rose-400 uppercase tracking-wider block mb-0.5">
              Principal Gargalo Detectado
            </span>
            <p className="text-xs text-zinc-300 font-normal leading-relaxed">
              {healthScore.mainProblem}
            </p>
          </div>
        </div>

        {/* Opportunity */}
        <div className="bg-[#05070c] border border-[#182033] rounded-xl p-3.5 flex items-start gap-3">
          <div className="p-1.5 bg-emerald-500/10 text-emerald-400 rounded-lg shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-semibold text-emerald-400 uppercase tracking-wider block mb-0.5">
              Maior Oportunidade
            </span>
            <p className="text-xs text-zinc-300 font-normal leading-relaxed">
              {healthScore.mainOpportunity}
            </p>
          </div>
        </div>

      </div>

      {/* Progressive Disclosure for Pillar Sub-Scores */}
      <div className="border-t border-[#151d2f] pt-3">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="flex items-center justify-between w-full text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
        >
          <span>Detalhamento dos 5 Pilares do Score</span>
          {showDetails ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
        </button>

        {showDetails && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 mt-3 pt-1">
            
            <div className="bg-[#05070c] p-2.5 rounded-lg border border-[#182033]">
              <div className="flex justify-between text-xs font-medium text-zinc-400 mb-1 font-mono">
                <span>Criativos (25%)</span>
                <span className={getScoreColor(healthScore.components.creativeScore).text}>
                  {healthScore.components.creativeScore}/100
                </span>
              </div>
              <div className="w-full bg-zinc-800/80 h-1.5 rounded-full overflow-hidden">
                <div className={`h-1.5 rounded-full ${getScoreColor(healthScore.components.creativeScore).bg}`} style={{ width: `${healthScore.components.creativeScore}%` }} />
              </div>
            </div>

            <div className="bg-[#05070c] p-2.5 rounded-lg border border-[#182033]">
              <div className="flex justify-between text-xs font-medium text-zinc-400 mb-1 font-mono">
                <span>Custos (20%)</span>
                <span className={getScoreColor(healthScore.components.costScore).text}>
                  {healthScore.components.costScore}/100
                </span>
              </div>
              <div className="w-full bg-zinc-800/80 h-1.5 rounded-full overflow-hidden">
                <div className={`h-1.5 rounded-full ${getScoreColor(healthScore.components.costScore).bg}`} style={{ width: `${healthScore.components.costScore}%` }} />
              </div>
            </div>

            <div className="bg-[#05070c] p-2.5 rounded-lg border border-[#182033]">
              <div className="flex justify-between text-xs font-medium text-zinc-400 mb-1 font-mono">
                <span>Tráfego (15%)</span>
                <span className={getScoreColor(healthScore.components.trafficScore).text}>
                  {healthScore.components.trafficScore}/100
                </span>
              </div>
              <div className="w-full bg-zinc-800/80 h-1.5 rounded-full overflow-hidden">
                <div className={`h-1.5 rounded-full ${getScoreColor(healthScore.components.trafficScore).bg}`} style={{ width: `${healthScore.components.trafficScore}%` }} />
              </div>
            </div>

            <div className="bg-[#05070c] p-2.5 rounded-lg border border-[#182033]">
              <div className="flex justify-between text-xs font-medium text-zinc-400 mb-1 font-mono">
                <span>Conversão (25%)</span>
                <span className={getScoreColor(healthScore.components.conversionScore).text}>
                  {healthScore.components.conversionScore}/100
                </span>
              </div>
              <div className="w-full bg-zinc-800/80 h-1.5 rounded-full overflow-hidden">
                <div className={`h-1.5 rounded-full ${getScoreColor(healthScore.components.conversionScore).bg}`} style={{ width: `${healthScore.components.conversionScore}%` }} />
              </div>
            </div>

            <div className="bg-[#05070c] p-2.5 rounded-lg border border-[#182033]">
              <div className="flex justify-between text-xs font-medium text-zinc-400 mb-1 font-mono">
                <span>Consistência (15%)</span>
                <span className={getScoreColor(healthScore.components.consistencyScore).text}>
                  {healthScore.components.consistencyScore}/100
                </span>
              </div>
              <div className="w-full bg-zinc-800/80 h-1.5 rounded-full overflow-hidden">
                <div className={`h-1.5 rounded-full ${getScoreColor(healthScore.components.consistencyScore).bg}`} style={{ width: `${healthScore.components.consistencyScore}%` }} />
              </div>
            </div>

          </div>
        )}
      </div>

    </div>
  );
}


