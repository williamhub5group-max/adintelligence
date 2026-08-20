import React, { useState } from 'react';
import { 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  Zap, 
  Compass
} from 'lucide-react';
import { HealthScore } from '../types';

interface HealthScoreCardProps {
  healthScore: HealthScore;
}

export default function HealthScoreCard({ healthScore }: HealthScoreCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  const getScoreColor = (score: number) => {
    if (score >= 80) return { text: 'text-blue-400', bg: 'bg-blue-500', border: 'border-blue-500/30' };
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
    <div id="health-score-card" className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-6 shadow-sm">
      
      {/* Top Header & Gauge */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        
        {/* Left Score Gauge */}
        <div className="flex items-center gap-5">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center bg-[#000000] border border-[#141b2d] rounded-2xl">
            <div className="text-center">
              <span className={`text-2xl font-black ${overallColors.text} font-mono tracking-tight block`}>
                {healthScore.overallScore}
              </span>
              <span className="text-[9px] text-zinc-400 font-mono font-bold uppercase tracking-wider">/ 100</span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base font-extrabold text-white uppercase tracking-tight">Saúde Geral da Operação</h3>
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${overallColors.border} ${overallColors.text} bg-[#000000]`}>
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-xl font-medium">
              Índice ponderado calculando atração de criativos (25%), eficiência de custos (20%), tráfego (15%), conversão final (25%) e consistência (15%).
            </p>
          </div>
        </div>

        {/* Priority Action Quick Pill */}
        <div className="bg-[#000000] border border-blue-500/20 rounded-xl p-3.5 max-w-md w-full shrink-0">
          <div className="flex items-center gap-2 text-white text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="w-3.5 h-3.5 text-blue-400" />
            <span>Ação Prioritária Recomendada</span>
          </div>
          <p className="text-xs text-zinc-300 font-medium leading-snug">
            {healthScore.priorityAction}
          </p>
        </div>

      </div>

      {/* Main Insights Box */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <div className="bg-[#05070a] border border-rose-500/20 rounded-xl p-4 flex items-start gap-3">
          <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg shrink-0 mt-0.5 border border-rose-500/20">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-rose-400 uppercase tracking-wider block mb-0.5">
              Principal Gargalo
            </span>
            <p className="text-xs text-zinc-300 leading-relaxed font-medium">
              {healthScore.mainProblem}
            </p>
          </div>
        </div>

        <div className="bg-[#05070a] border border-emerald-500/20 rounded-xl p-4 flex items-start gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg shrink-0 mt-0.5 border border-emerald-500/20">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-wider block mb-0.5">
              Maior Oportunidade
            </span>
            <p className="text-xs text-zinc-300 leading-relaxed font-medium">
              {healthScore.mainOpportunity}
            </p>
          </div>
        </div>

      </div>

      {/* Accordion Toggle for 5 Component Scores */}
      <div className="border-t border-[#181b26] pt-4">
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="flex items-center justify-between w-full text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <span>Ver Detalhamento das 5 Métricas do Score</span>
          {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showDetails && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 mt-4 pt-2">
            
            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1b1e28]">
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

            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1b1e28]">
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

            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1b1e28]">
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

            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1b1e28]">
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

            <div className="bg-[#05070a] p-3 rounded-xl border border-[#1b1e28]">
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

