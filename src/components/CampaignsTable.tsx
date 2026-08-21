import React, { useState } from 'react';
import { 
  Search, 
  ArrowUpDown, 
  Info,
  PauseCircle,
  TrendingUp,
  RefreshCw,
  SlidersHorizontal,
  X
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
    if (typeof valA === 'string' && typeof valB === 'string') {
      return sortOrder === 'desc' ? valB.localeCompare(valA) : valA.localeCompare(valB);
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
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded inline-flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Escalar</span>;
      case 'RENEW_CREATIVE':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" /> Renovar</span>;
      case 'REVIEW_LANDING_PAGE':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20 rounded inline-flex items-center gap-1"><Info className="w-3 h-3" /> Página</span>;
      case 'PAUSE':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded inline-flex items-center gap-1"><PauseCircle className="w-3 h-3" /> Pausar</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-zinc-800/80 text-zinc-300 border border-zinc-700/60 rounded">Manter</span>;
    }
  };

  return (
    <div id="campaigns-table-container" className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 space-y-4">
      
      {/* Top Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Análise por Campanha</h3>
          <p className="text-xs text-zinc-400 mt-0.5 font-normal">
            Eficiência e recomendação direta por ativo de mídia ({campaigns.length} campanhas)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar campanha..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#05070c] border border-[#182033] focus:border-blue-500/50 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none w-44 sm:w-56 font-normal"
            />
          </div>

          {/* Action Filter */}
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="bg-[#05070c] border border-[#182033] text-zinc-300 text-xs rounded-lg px-2.5 py-1.5 outline-none cursor-pointer font-normal"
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
      <div className="overflow-x-auto rounded-lg border border-[#151d2f]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#151d2f] text-[11px] font-mono font-medium text-zinc-400 bg-[#05070c]">
              <th className="py-2.5 px-3.5 text-left cursor-pointer hover:text-white" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-1">Campanha <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('spend')}>
                <div className="flex items-center justify-end gap-1">Investimento <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('leads')}>
                <div className="flex items-center justify-end gap-1">Leads <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('cpl')}>
                <div className="flex items-center justify-end gap-1">CPL <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('ctr')}>
                <div className="flex items-center justify-end gap-1">CTR <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-center cursor-pointer hover:text-white" onClick={() => handleSort('score')}>
                <div className="flex items-center justify-center gap-1">Score <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-center">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#151d2f] text-xs">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-zinc-500 font-normal">
                  Nenhuma campanha encontrada com os filtros aplicados.
                </td>
              </tr>
            ) : (
              sorted.map((camp) => (
                <tr 
                  key={camp.id} 
                  onClick={() => setSelectedCampaign(camp)}
                  className="hover:bg-zinc-900/40 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-3.5 font-medium text-zinc-200 max-w-xs truncate text-left">
                    {camp.name}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-semibold text-zinc-100 text-right">
                    R$ {camp.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-medium text-zinc-200 text-right">
                    {camp.leads > 0 ? camp.leads.toLocaleString('pt-BR') : (camp.results > 0 ? camp.results.toLocaleString('pt-BR') : '0')}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-medium text-zinc-200 text-right">
                    {camp.cpl > 0 ? `R$ ${camp.cpl.toFixed(2)}` : 'R$ 0,00'}
                  </td>
                  <td className="py-3 px-3.5 font-mono text-zinc-300 text-right">
                    {camp.ctr.toFixed(2)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                      camp.score >= 80 ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      camp.score >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {camp.score}/100
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    {getActionBadge(camp.recommended_action)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Campaign Detail Modal / Drawer */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#090d16] border border-[#182033] rounded-xl max-w-lg w-full p-5 space-y-4 shadow-xl relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono font-semibold text-zinc-500 uppercase tracking-wider block">Detalhamento de Campanha</span>
                <h4 className="text-sm font-bold text-white mt-0.5">{selectedCampaign.name}</h4>
              </div>
              <button 
                onClick={() => setSelectedCampaign(null)} 
                className="text-zinc-500 hover:text-zinc-200 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metrics Matrix */}
            <div className="grid grid-cols-3 gap-2.5 bg-[#05070c] p-3 rounded-lg border border-[#182033] text-xs font-mono">
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">INVESTIMENTO</span>
                <span className="text-white font-semibold">R$ {selectedCampaign.spend.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">LEADS / RESULTADOS</span>
                <span className="text-white font-semibold">{selectedCampaign.leads}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CPL / CUSTO RESULT.</span>
                <span className="text-white font-semibold">R$ {selectedCampaign.cpl.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CTR</span>
                <span className="text-white font-semibold">{selectedCampaign.ctr.toFixed(2)}%</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CPC</span>
                <span className="text-white font-semibold">R$ {selectedCampaign.cpc.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CPM</span>
                <span className="text-white font-semibold">R$ {selectedCampaign.cpm.toFixed(2)}</span>
              </div>
            </div>

            {/* Diagnostic Reason */}
            <div className="bg-[#05070c] border border-[#182033] rounded-lg p-3 space-y-1">
              <span className="text-[11px] font-semibold text-zinc-300 block">Diagnóstico Determinístico</span>
              <p className="text-xs text-zinc-400 leading-relaxed font-normal">
                {selectedCampaign.reason}
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                {getActionBadge(selectedCampaign.recommended_action)}
              </div>
              <button
                onClick={() => setSelectedCampaign(null)}
                className="px-3.5 py-1.5 bg-[#151d2f] hover:bg-[#1e2942] text-zinc-200 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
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


