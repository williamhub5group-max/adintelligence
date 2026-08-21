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
    <div id="funnel-analysis-card" className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 space-y-4">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#151d2f] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-bold text-white">Análise de Funil de Conversão</h3>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Diagnóstico de retenção e fricção por etapa da jornada
          </p>
        </div>

        <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-[#05070c] text-blue-400 border border-[#182033] rounded">
          Detecção de Fricção
        </span>
      </div>

      {/* Funnel Visual Stack */}
      <div className="space-y-2 max-w-3xl mx-auto py-2">
        {funnelStages.map((stage, idx) => {
          const Icon = stageIcons[idx] || Layers;
          const widthPct = Math.max(30, 100 - (idx * 14));

          return (
            <div key={stage.stage} className="space-y-1.5">
              
              {/* Funnel Stage Bar */}
              <div 
                className={`mx-auto rounded-lg p-3 border transition-all flex flex-col sm:flex-row items-center justify-between gap-3 ${
                  stage.isBottleneck 
                    ? 'bg-rose-950/20 border-rose-500/30' 
                    : 'bg-[#05070c] border-[#182033] hover:border-blue-500/30'
                }`}
                style={{ width: `${widthPct}%` }}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`p-1.5 rounded shrink-0 ${
                    stage.isBottleneck 
                      ? 'bg-rose-500/20 text-rose-400' 
                      : 'bg-blue-500/10 text-blue-400'
                  }`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-white">{stage.label}</span>
                      {stage.isBottleneck && (
                        <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded uppercase flex items-center gap-1">
                          <AlertCircle className="w-2.5 h-2.5" /> Gargalo
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      {stage.count.toLocaleString('pt-BR')} eventos
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 font-mono">
                  <span className="text-xs font-semibold text-zinc-200 block">
                    {stage.conversionFromPrev}% do anterior
                  </span>
                  {idx > 0 && (
                    <span className="text-[10px] text-rose-400 block font-medium">
                      -{stage.dropoffFromPrev}% queda
                    </span>
                  )}
                </div>
              </div>

              {/* Arrow Connection */}
              {idx < funnelStages.length - 1 && (
                <div className="flex justify-center text-zinc-600">
                  <ArrowDown className="w-3.5 h-3.5" />
                </div>
              )}

            </div>
          );
        })}
      </div>

      {/* Explanatory Rule Footer */}
      <div className="bg-[#05070c] border border-[#182033] rounded-lg p-3 text-xs text-zinc-400 leading-relaxed">
        <strong className="text-zinc-200 font-semibold">Diagnóstico do Funil: </strong> Se a perda entre o clique e a visita da página for &gt; 40%, verifique velocidade de carregamento/redirecionamento da URL. Se a perda entre visita e lead for &gt; 80%, o gargalo é a oferta ou copy da landing page.
      </div>

    </div>
  );
}


