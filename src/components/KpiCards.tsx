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
  // Dynamically assemble only valid primary KPIs (between 4 and 6 cards)
  const candidateCards: Array<{
    id: string;
    title: string;
    value: string;
    subtitle: string;
    isGood?: boolean;
    icon: any;
    show: boolean;
  }> = [
    {
      id: 'kpi-spend',
      title: 'Investimento Total',
      value: `R$ ${summary.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      subtitle: `${summary.impressions.toLocaleString('pt-BR')} impressões`,
      icon: DollarSign,
      show: true,
    },
    {
      id: 'kpi-leads',
      title: 'Total de Resultados / Leads',
      value: summary.leads > 0 ? summary.leads.toLocaleString('pt-BR') : (summary.results > 0 ? summary.results.toLocaleString('pt-BR') : '0'),
      subtitle: `${summary.link_clicks.toLocaleString('pt-BR')} cliques no link`,
      icon: Award,
      show: summary.leads > 0 || summary.results > 0 || summary.link_clicks > 0,
    },
    {
      id: 'kpi-cpl',
      title: 'Custo por Resultado (CPL)',
      value: summary.cpl > 0 ? `R$ ${summary.cpl.toFixed(2)}` : (summary.spend > 0 && summary.results > 0 ? `R$ ${(summary.spend / summary.results).toFixed(2)}` : 'R$ 0,00'),
      subtitle: `Meta: R$ ${benchmarks.targetCpl.toFixed(2)}`,
      isGood: summary.cpl > 0 ? summary.cpl <= benchmarks.targetCpl : undefined,
      icon: Users,
      show: summary.cpl > 0 || summary.leads > 0 || summary.results > 0,
    },
    {
      id: 'kpi-ctr',
      title: 'Taxa de Cliques (CTR)',
      value: `${summary.ctr.toFixed(2)}%`,
      subtitle: `Meta: ${benchmarks.targetCtr.toFixed(2)}%`,
      isGood: summary.ctr >= benchmarks.targetCtr,
      icon: MousePointerClick,
      show: true,
    },
    {
      id: 'kpi-cpc',
      title: 'CPC Médio',
      value: `R$ ${summary.cpc.toFixed(2)}`,
      subtitle: `Meta: R$ ${benchmarks.targetCpc.toFixed(2)}`,
      isGood: summary.cpc > 0 ? summary.cpc <= benchmarks.targetCpc : undefined,
      icon: Target,
      show: true,
    },
    {
      id: 'kpi-roas',
      title: 'ROAS Real de Compras',
      value: `${summary.roas.toFixed(2)}x`,
      subtitle: `Receita: R$ ${summary.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      isGood: summary.roas >= benchmarks.targetRoas,
      icon: TrendingUp,
      // Strict rule: Only show ROAS if valid revenue is present in report
      show: summary.revenue > 0 && summary.roas > 0,
    }
  ];

  // Filter to visible valid cards (max 6)
  const visibleCards = candidateCards.filter(c => c.show).slice(0, 6);

  // Dynamic grid column class depending on count
  const getGridClass = (count: number) => {
    if (count <= 4) return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3';
    if (count === 5) return 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3';
    return 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3';
  };

  return (
    <div id="kpi-cards-grid" className={getGridClass(visibleCards.length)}>
      {visibleCards.map((card) => {
        const Icon = card.icon;

        return (
          <div 
            key={card.id} 
            id={card.id}
            className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 transition-colors hover:border-[#23304d] flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-medium text-zinc-400 truncate">{card.title}</span>
              <Icon className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            </div>

            <div className="space-y-1">
              <div className="text-xl font-bold text-white tracking-tight font-mono">
                {card.value}
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400 font-medium pt-0.5">
                <span className="truncate">{card.subtitle}</span>
                {card.isGood !== undefined && (
                  card.isGood ? (
                    <span className="inline-flex items-center text-emerald-400 font-semibold font-mono text-[10px] shrink-0">
                      <ArrowUpRight className="w-3 h-3 mr-0.5" /> Na meta
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-amber-400 font-semibold font-mono text-[10px] shrink-0">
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


