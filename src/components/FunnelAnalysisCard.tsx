import React from 'react';
import { 
  Filter, 
  ArrowDown, 
  AlertCircle, 
  Layers,
  MousePointerClick,
  FileText,
  Users,
  ShoppingBag
} from 'lucide-react';
import { FunnelStage } from '../types';

interface FunnelAnalysisCardProps {
  funnelStages: FunnelStage[];
}

export default function FunnelAnalysisCard({ funnelStages }: FunnelAnalysisCardProps) {
  const stageIcons = [Layers, MousePointerClick, FileText, Users, ShoppingBag];

  return (
    <div id="funnel-analysis-card" className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-6 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#141b2d] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-400" />
            <h3 className="text-base font-extrabold text-white uppercase tracking-tight">Análise de Funil</h3>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5 font-medium">
            Identificação de gargalo por etapa da jornada (Mídia -&gt; Clique -&gt; Página -&gt; Lead -&gt; Venda)
          </p>
        </div>

        <span className="px-2.5 py-1 text-xs font-mono font-bold bg-[#000000] text-blue-400 border border-blue-500/20 rounded-lg">
          Detecção Automática de Perda
        </span>
      </div>

      {/* Funnel Visual Stack */}
      <div className="space-y-3 max-w-4xl mx-auto">
        {funnelStages.map((stage, idx) => {
          const Icon = stageIcons[idx] || Layers;
          const widthPct = Math.max(25, 100 - (idx * 16));

          return (
            <div key={stage.stage} className="space-y-2">
              
              {/* Funnel Stage Bar */}
              <div 
                className={`mx-auto rounded-xl p-3.5 border transition-all flex flex-col sm:flex-row items-center justify-between gap-4 ${
                  stage.isBottleneck 
                    ? 'bg-rose-950/30 border-rose-500/40 shadow-sm' 
                    : 'bg-[#000000] border-[#141b2d] hover:border-blue-500/30'
                }`}
                style={{ width: `${widthPct}%` }}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg shrink-0 ${
                    stage.isBottleneck 
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' 
                      : 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                  }`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-white">{stage.label}</span>
                      {stage.isBottleneck && (
                        <span className="px-2 py-0.5 text-[9px] font-mono font-bold bg-rose-500 text-white rounded uppercase tracking-wider flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Gargalo Detectado
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-zinc-400 font-mono">
                      {stage.count.toLocaleString('pt-BR')} eventos
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono">
                  <span className="text-xs font-bold text-zinc-200 block">
                    {stage.conversionFromPrev}% do nível anterior
                  </span>
                  {idx > 0 && (
                    <span className="text-[10px] text-rose-400 block font-semibold">
                      -{stage.dropoffFromPrev}% de queda
                    </span>
                  )}
                </div>
              </div>

              {/* Arrow Connection */}
              {idx < funnelStages.length - 1 && (
                <div className="flex justify-center text-blue-500/40">
                  <ArrowDown className="w-4 h-4" />
                </div>
              )}

            </div>
          );
        })}
      </div>

      {/* Explanatory Rule Footer */}
      <div className="bg-[#000000] border border-[#141b2d] rounded-xl p-3.5 text-xs text-zinc-400 leading-relaxed font-medium">
        <strong className="text-white font-bold uppercase tracking-wide">Regra de Diagnóstico do Funil:</strong> Se a perda de conversão entre o clique e a visita da página for superior a 40%, o problema é a velocidade de carregamento ou redirecionamento. Se a queda entre visita da página e lead for superior a 80%, o gargalo é a copy/oferta da landing page e não a peça publicitária.
      </div>

    </div>
  );
}

