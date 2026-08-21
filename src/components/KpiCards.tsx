import React from 'react';
import { 
  DollarSign, 
  MousePointerClick, 
  Target, 
  TrendingUp, 
  Users, 
  Award,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { MetricSummary, UserBenchmarks } from '../types';

interface KpiCardsProps {
  summary: MetricSummary;
  benchmarks: UserBenchmarks;
}

export default function KpiCards({ summary, benchmarks }: KpiCardsProps) {
  const cards = [
    {
      id: 'kpi-spend',
      title: 'Investimento Total',
      value: `R$ ${summary.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `${summary.impressions.toLocaleString('pt-BR')} impressões`,
      icon: DollarSign,
    },
    {
      id: 'kpi-ctr',
      title: 'CTR (Taxa de Clique)',
      value: `${summary.ctr.toFixed(2)}%`,
      subtitle: `Meta: ${benchmarks.targetCtr.toFixed(2)}%`,
      isGood: summary.ctr >= benchmarks.targetCtr,
      icon: MousePointerClick,
    },
    {
      id: 'kpi-cpc',
      title: 'CPC Médio',
      value: `R$ ${summary.cpc.toFixed(2)}`,
      subtitle: `Meta: R$ ${benchmarks.targetCpc.toFixed(2)}`,
      isGood: summary.cpc > 0 && summary.cpc <= benchmarks.targetCpc,
      icon: Target,
    },
    {
      id: 'kpi-cpl',
      title: 'CPL (Custo por Lead)',
      value: summary.cpl > 0 ? `R$ ${summary.cpl.toFixed(2)}` : 'R$ 0,00',
      subtitle: `Meta: R$ ${benchmarks.targetCpl.toFixed(2)}`,
      isGood: summary.cpl > 0 && summary.cpl <= benchmarks.targetCpl,
      icon: Users,
    },
    {
      id: 'kpi-leads',
      title: 'Total de Leads',
      value: summary.leads.toLocaleString('pt-BR'),
      subtitle: `${summary.link_clicks.toLocaleString('pt-BR')} cliques no link`,
      icon: Award,
    },
    {
      id: 'kpi-roas',
      title: 'ROAS de Compras',
      value: summary.roas > 0 ? `${summary.roas.toFixed(2)}x` : '0.00x',
      subtitle: `Receita: R$ ${summary.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      isGood: summary.roas >= benchmarks.targetRoas,
      icon: TrendingUp,
    }
  ];

  return (
    <div id="kpi-cards-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div 
            key={card.id} 
            id={card.id}
            className="bg-[#050811] border border-[#141b2d] hover:border-blue-500/30 rounded-2xl p-4 transition-all shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider truncate">{card.title}</span>
              <div className="p-2 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400">
                <Icon className="w-4 h-4 text-blue-400" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xl font-extrabold text-white tracking-tight font-mono">
                {card.value}
              </div>
              <div className="flex items-center justify-between text-[10px] text-zinc-400 font-medium">
                <span className="truncate">{card.subtitle}</span>
                {card.isGood !== undefined && (
                  card.isGood ? (
                    <span className="inline-flex items-center text-emerald-400 font-bold font-mono">
                      <ArrowUpRight className="w-3 h-3 mr-0.5" /> Ok
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-rose-400 font-bold font-mono">
                      <ArrowDownRight className="w-3 h-3 mr-0.5" /> Atenção
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

