import React, { useState } from 'react';
import { 
  Search, 
  ArrowUpDown, 
  Info,
  PauseCircle,
  TrendingUp,
  RefreshCw
} from 'lucide-react';
import { EntityMetrics, ActionRecommendation } from '../types';

interface CampaignsTableProps {
  campaigns: EntityMetrics[];
}

export default function CampaignsTable({ campaigns }: CampaignsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<keyof EntityMetrics>('spend');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCampaign, setSelectedCampaign] = useState<EntityMetrics | null>(null);

  // Filter
  const filtered = campaigns.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = actionFilter === 'ALL' || c.recommended_action === actionFilter;
    return matchesSearch && matchesAction;
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    const valA = a[sortField] ?? 0;
    const valB = b[sortField] ?? 0;
    if (typeof valA === 'number' && typeof valB === 'number') {
      return sortOrder === 'desc' ? valB - valA : valA - valB;
    }
    return 0;
  });

  const handleSort = (field: keyof EntityMetrics) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const getActionBadge = (action: ActionRecommendation) => {
    switch (action) {
      case 'SCALE':
        return <span className="px-2.5 py-1 text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded inline-flex items-center gap-1"><TrendingUp className="w-3 h-3" /> ESCALAR</span>;
      case 'RENEW_CREATIVE':
        return <span className="px-2.5 py-1 text-[11px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" /> RENOVAR CRIATIVO</span>;
      case 'REVIEW_LANDING_PAGE':
        return <span className="px-2.5 py-1 text-[11px] font-mono font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded inline-flex items-center gap-1"><Info className="w-3 h-3" /> REVISAR PÁGINA</span>;
      case 'PAUSE':
        return <span className="px-2.5 py-1 text-[11px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded inline-flex items-center gap-1"><PauseCircle className="w-3 h-3" /> PAUSAR</span>;
      default:
        return <span className="px-2.5 py-1 text-[11px] font-mono font-bold bg-zinc-800 text-zinc-300 border border-zinc-700 rounded">MANTER</span>;
    }
  };

  return (
    <div id="campaigns-table-container" className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-6 shadow-sm">
      
      {/* Top Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold text-white uppercase tracking-tight">Análise por Campanha</h3>
          <p className="text-xs text-zinc-400 mt-0.5 font-medium">
            Classificação determinística e métricas consolidadas por campanha
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Box */}
          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-blue-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar campanha..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none w-48 sm:w-60 font-medium"
            />
          </div>

          {/* Action Filter dropdown */}
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-[#000000] border border-[#141b2d] text-zinc-300 text-xs rounded-xl px-3 py-1.5 outline-none cursor-pointer font-medium"
          >
            <option value="ALL">Todas as Ações</option>
            <option value="SCALE">Escalar</option>
            <option value="RENEW_CREATIVE">Renovar Criativo</option>
            <option value="REVIEW_LANDING_PAGE">Revisar Página</option>
            <option value="PAUSE">Pausar</option>
            <option value="MAINTAIN">Manter</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#141b2d]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#141b2d] text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider bg-[#000000]">
              <th className="py-3 px-4">Nome da Campanha</th>
              <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('spend')}>
                <div className="flex items-center gap-1">Investimento <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('ctr')}>
                <div className="flex items-center gap-1">CTR <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('cpc')}>
                <div className="flex items-center gap-1">CPC <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('leads')}>
                <div className="flex items-center gap-1">Leads <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('cpl')}>
                <div className="flex items-center gap-1">CPL <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('roas')}>
                <div className="flex items-center gap-1">ROAS <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSort('score')}>
                <div className="flex items-center gap-1">Score <ArrowUpDown className="w-3 h-3" /></div>
              </th>
              <th className="py-3 px-4">Recomendação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141b2d] text-xs">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-zinc-500 font-medium">
                  Nenhuma campanha encontrada com os filtros aplicados.
                </td>
              </tr>
            ) : (
              sorted.map((camp) => (
                <tr 
                  key={camp.id} 
                  onClick={() => setSelectedCampaign(camp)}
                  className="hover:bg-zinc-900/60 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-4 font-semibold text-zinc-200 max-w-xs truncate">
                    {camp.name}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-zinc-100">
                    R$ {camp.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-zinc-300">
                    {camp.ctr.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-4 font-mono text-zinc-300">
                    R$ {camp.cpc.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-zinc-200">
                    {camp.leads}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-zinc-200">
                    R$ {camp.cpl.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-zinc-300">
                    {camp.roas > 0 ? `${camp.roas.toFixed(2)}x` : '-'}
                  </td>
                  <td className="py-3.5 px-4 font-mono">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      camp.score >= 80 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      camp.score >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {camp.score}/100
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    {getActionBadge(camp.recommended_action)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Campaign Detail Modal */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 bg-[#05070a]/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0d0e14] border border-[#1b1e28] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider block">Detalhes da Campanha</span>
                <h4 className="text-base font-extrabold text-white mt-0.5">{selectedCampaign.name}</h4>
              </div>
              <button 
                onClick={() => setSelectedCampaign(null)} 
                className="text-zinc-400 hover:text-white p-1 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-[#05070a] p-4 rounded-xl border border-[#1b1e28] text-xs font-mono">
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">INVESTIMENTO</span>
                <span className="text-white font-bold">R$ {selectedCampaign.spend.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CTR</span>
                <span className="text-white font-bold">{selectedCampaign.ctr.toFixed(2)}%</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CPL</span>
                <span className="text-white font-bold">R$ {selectedCampaign.cpl.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CPC</span>
                <span className="text-white font-bold">R$ {selectedCampaign.cpc.toFixed(2)}</span>
              </div>
            </div>

            <div className="bg-[#05070a] border border-[#222634] rounded-xl p-4 space-y-1.5">
              <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider block font-mono">Diagnóstico Determinístico</span>
              <p className="text-xs text-zinc-300 leading-relaxed font-medium">
                {selectedCampaign.reason}
              </p>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setSelectedCampaign(null)}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

