import React, { useState } from 'react';
import { 
  Flame, 
  Search, 
  PauseCircle
} from 'lucide-react';
import { EntityMetrics } from '../types';

interface CreativesTableProps {
  creatives: EntityMetrics[];
}

export default function CreativesTable({ creatives }: CreativesTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filtered = creatives.filter(cr => {
    const matchesSearch = cr.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || cr.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'TOP_PERFORMER':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-blue-600 text-white rounded flex items-center gap-1 w-fit"><Flame className="w-3 h-3" /> TOP PERFORMER</span>;
      case 'GOOD':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded w-fit">BOM</span>;
      case 'ATTENTION':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded w-fit">ATENÇÃO</span>;
      case 'UNDERPERFORMING':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded w-fit">ABAIXO DA MÉDIA</span>;
      case 'PAUSE_CANDIDATE':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-rose-500 text-white rounded flex items-center gap-1 w-fit"><PauseCircle className="w-3 h-3" /> PAUSAR</span>;
      case 'INSUFFICIENT_DATA':
        return <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#0e1322] text-zinc-400 border border-[#1a233b] rounded w-fit">DADOS INSUFICIENTES</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#0e1322] text-zinc-300 border border-[#1a233b] rounded w-fit">ESTÁVEL</span>;
    }
  };

  return (
    <div id="creatives-table-container" className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 space-y-6 shadow-sm">
      
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-blue-400" />
            <h3 className="text-base font-extrabold text-white uppercase tracking-tight">Ranking de Criativos</h3>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5 font-medium">
            Análise de atratividade de anúncio, retenção de clique e eficiência por peça publicitária
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-blue-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar criativo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-[#000000] border border-[#141b2d] focus:border-blue-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 outline-none w-48 sm:w-60 font-medium"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#000000] border border-[#141b2d] text-zinc-300 text-xs rounded-xl px-3 py-1.5 outline-none cursor-pointer font-medium"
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
      <div className="overflow-x-auto rounded-xl border border-[#141b2d]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#141b2d] text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider bg-[#000000]">
              <th className="py-3 px-4">Anúncio / Criativo</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Investimento</th>
              <th className="py-3 px-4">CTR (Atração)</th>
              <th className="py-3 px-4">CPC</th>
              <th className="py-3 px-4">Leads</th>
              <th className="py-3 px-4">CPL</th>
              <th className="py-3 px-4">Score Peça</th>
              <th className="py-3 px-4">Diagnóstico Lógico</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141b2d] text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-zinc-500 font-medium">
                  Nenhum criativo encontrado com os filtros aplicados.
                </td>
              </tr>
            ) : (
              filtered.map((cr) => (
                <tr key={cr.id} className="hover:bg-zinc-900/60 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-zinc-200 max-w-xs truncate">
                    {cr.name}
                  </td>
                  <td className="py-3.5 px-4">
                    {getStatusBadge(cr.status)}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-zinc-100">
                    R$ {cr.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                  <td className={`py-3.5 px-4 font-mono font-bold ${cr.ctr >= 1.8 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {cr.ctr.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-4 font-mono text-zinc-300">
                    R$ {cr.cpc.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 font-mono font-bold text-zinc-100">
                    {cr.leads}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-zinc-100 font-bold">
                    R$ {cr.cpl.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 font-mono">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      cr.score >= 80 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      cr.score >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}>
                      {cr.score}/100
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-zinc-400 text-[11px] max-w-xs truncate font-medium" title={cr.reason}>
                    {cr.reason}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}

