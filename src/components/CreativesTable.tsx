import React, { useState } from 'react';
import { 
  Flame, 
  Search, 
  PauseCircle,
  ArrowUpDown,
  X
} from 'lucide-react';
import { EntityMetrics } from '../types';

interface CreativesTableProps {
  creatives: EntityMetrics[];
}

export default function CreativesTable({ creatives }: CreativesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<keyof EntityMetrics>('spend');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCreative, setSelectedCreative] = useState<EntityMetrics | null>(null);

  const filtered = creatives.filter(cr => {
    const matchesSearch = cr.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || cr.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'TOP_PERFORMER':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded inline-flex items-center gap-1"><Flame className="w-3 h-3" /> Top Performer</span>;
      case 'GOOD':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded">Bom</span>;
      case 'ATTENTION':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded">Atenção</span>;
      case 'UNDERPERFORMING':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded">Baixa Perf.</span>;
      case 'PAUSE_CANDIDATE':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded inline-flex items-center gap-1"><PauseCircle className="w-3 h-3" /> Pausar</span>;
      case 'INSUFFICIENT_DATA':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-zinc-800 text-zinc-400 border border-zinc-700/50 rounded">Pouco Dado</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700/50 rounded">Estável</span>;
    }
  };

  return (
    <div id="creatives-table-container" className="bg-[#090d16] border border-[#151d2f] rounded-xl p-5 space-y-4">
      
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">Ranking de Criativos</h3>
          <p className="text-xs text-zinc-400 mt-0.5 font-normal">
            Atratividade de anúncio, CTR, custo e diagnóstico comportamental ({creatives.length} criativos)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative shrink-0">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar criativo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#05070c] border border-[#182033] focus:border-blue-500/50 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none w-44 sm:w-56 font-normal"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#05070c] border border-[#182033] text-zinc-300 text-xs rounded-lg px-2.5 py-1.5 outline-none cursor-pointer font-normal"
          >
            <option value="ALL">Todos os Status</option>
            <option value="TOP_PERFORMER">Top Performer</option>
            <option value="GOOD">Bom</option>
            <option value="ATTENTION">Atenção</option>
            <option value="PAUSE_CANDIDATE">Candidato a Pausa</option>
            <option value="INSUFFICIENT_DATA">Dados Insuficientes</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-[#151d2f]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#151d2f] text-[11px] font-mono font-medium text-zinc-400 bg-[#05070c]">
              <th className="py-2.5 px-3.5 text-left cursor-pointer hover:text-white" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-1">Criativo / Anúncio <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-center">Status</th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('spend')}>
                <div className="flex items-center justify-end gap-1">Investimento <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('ctr')}>
                <div className="flex items-center justify-end gap-1">CTR <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('cpc')}>
                <div className="flex items-center justify-end gap-1">CPC <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('leads')}>
                <div className="flex items-center justify-end gap-1">Leads <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('cpl')}>
                <div className="flex items-center justify-end gap-1">CPL <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
              <th className="py-2.5 px-3.5 text-center cursor-pointer hover:text-white" onClick={() => handleSort('score')}>
                <div className="flex items-center justify-center gap-1">Score <ArrowUpDown className="w-3 h-3 text-zinc-600" /></div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#151d2f] text-xs">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-zinc-500 font-normal">
                  Nenhum criativo encontrado com os filtros aplicados.
                </td>
              </tr>
            ) : (
              sorted.map((cr) => (
                <tr 
                  key={cr.id} 
                  onClick={() => setSelectedCreative(cr)}
                  className="hover:bg-zinc-900/40 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-3.5 font-medium text-zinc-200 max-w-xs truncate text-left">
                    {cr.name}
                  </td>
                  <td className="py-3 px-3.5 text-center">
                    {getStatusBadge(cr.status)}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-semibold text-zinc-100 text-right">
                    R$ {cr.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className={`py-3 px-3.5 font-mono text-right ${cr.ctr >= 1.8 ? 'text-emerald-400 font-semibold' : 'text-zinc-300'}`}>
                    {cr.ctr.toFixed(2)}%
                  </td>
                  <td className="py-3 px-3.5 font-mono text-zinc-300 text-right">
                    R$ {cr.cpc.toFixed(2)}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-medium text-zinc-200 text-right">
                    {cr.leads > 0 ? cr.leads.toLocaleString('pt-BR') : (cr.results > 0 ? cr.results.toLocaleString('pt-BR') : '0')}
                  </td>
                  <td className="py-3 px-3.5 font-mono font-medium text-zinc-200 text-right">
                    {cr.cpl > 0 ? `R$ ${cr.cpl.toFixed(2)}` : 'R$ 0,00'}
                  </td>
                  <td className="py-3 px-3.5 font-mono text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                      cr.score >= 80 ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                      cr.score >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {cr.score}/100
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Creative Detail Modal */}
      {selectedCreative && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#090d16] border border-[#182033] rounded-xl max-w-lg w-full p-5 space-y-4 shadow-xl relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono font-semibold text-zinc-500 uppercase tracking-wider block">Detalhamento de Criativo</span>
                <h4 className="text-sm font-bold text-white mt-0.5">{selectedCreative.name}</h4>
              </div>
              <button 
                onClick={() => setSelectedCreative(null)} 
                className="text-zinc-500 hover:text-zinc-200 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metrics Matrix */}
            <div className="grid grid-cols-3 gap-2.5 bg-[#05070c] p-3 rounded-lg border border-[#182033] text-xs font-mono">
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">INVESTIMENTO</span>
                <span className="text-white font-semibold">R$ {selectedCreative.spend.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">LEADS</span>
                <span className="text-white font-semibold">{selectedCreative.leads}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CPL</span>
                <span className="text-white font-semibold">R$ {selectedCreative.cpl.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CTR</span>
                <span className="text-white font-semibold">{selectedCreative.ctr.toFixed(2)}%</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">CPC</span>
                <span className="text-white font-semibold">R$ {selectedCreative.cpc.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase">SCORE</span>
                <span className="text-white font-semibold">{selectedCreative.score}/100</span>
              </div>
            </div>

            {/* Diagnostic Reason */}
            <div className="bg-[#05070c] border border-[#182033] rounded-lg p-3 space-y-1">
              <span className="text-[11px] font-semibold text-zinc-300 block">Diagnóstico de Criativo</span>
              <p className="text-xs text-zinc-400 leading-relaxed font-normal">
                {selectedCreative.reason}
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                {getStatusBadge(selectedCreative.status)}
              </div>
              <button
                onClick={() => setSelectedCreative(null)}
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


