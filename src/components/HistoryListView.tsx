import React, { useState } from 'react';
import { 
  Calendar, 
  CalendarDays,
  FileUp, 
  Trash2, 
  ArrowRight, 
  RefreshCw, 
  ShieldAlert, 
  AlertTriangle,
  FolderOpen,
  Clock,
  Sparkles,
  ArrowRightLeft
} from 'lucide-react';
import { MonthlyHistoricalItemMeta } from '../types';
import { formatDateBR, sortHistoriesChronologically } from '../utils/periodDetector';

interface HistoryListViewProps {
  histories: MonthlyHistoricalItemMeta[];
  isLoading: boolean;
  onOpenImport: () => void;
  onSelectMonth: (id: string) => void;
  onDeleteMonth: (id: string) => void;
  onOpenComparison?: (primaryId?: string) => void;
}

export default function HistoryListView({
  histories,
  isLoading,
  onOpenImport,
  onSelectMonth,
  onDeleteMonth,
  onOpenComparison
}: HistoryListViewProps) {
  const [deleteCandidate, setDeleteCandidate] = useState<MonthlyHistoricalItemMeta | null>(null);

  // Group histories by Year ascending
  const groupedByYear: Record<number, MonthlyHistoricalItemMeta[]> = {};
  histories.forEach(h => {
    const y = typeof h.year === 'number' && !isNaN(h.year) ? h.year : 0;
    if (!groupedByYear[y]) {
      groupedByYear[y] = [];
    }
    groupedByYear[y].push(h);
  });

  // Sort years ascending: e.g. 2025 before 2026 (0 / invalid at the end)
  const sortedYears = Object.keys(groupedByYear)
    .map(Number)
    .sort((a, b) => {
      if (a === 0) return 1;
      if (b === 0) return -1;
      return a - b;
    });

  return (
    <div id="history-list-view" className="space-y-6">
      
      {/* Top Header Bar */}
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Histórico de Análises Mensais
              </h2>
              <p className="text-xs text-zinc-400">
                Memória consolidada de performance mês a mês a partir de relatórios reais do Meta Ads
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {histories.length >= 2 && onOpenComparison && (
            <button
              id="btn-compare-months-header"
              onClick={() => onOpenComparison()}
              className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 border border-blue-500/30 hover:border-blue-500/60 text-blue-400 hover:text-blue-300 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Comparar Meses</span>
            </button>
          )}

          <button
            id="btn-add-monthly-report"
            onClick={onOpenImport}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-600/25"
          >
            <FileUp className="w-4 h-4" />
            <span>Importar Relatório Mensal</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="py-16 text-center space-y-3 bg-[#050811] border border-[#141b2d] rounded-2xl">
          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto" />
          <p className="text-xs text-zinc-400">Carregando histórico de análises...</p>
        </div>
      )}

      {/* EMPTY STATE */}
      {!isLoading && histories.length === 0 && (
        <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-12 text-center space-y-5 max-w-2xl mx-auto">
          <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mx-auto text-blue-400">
            <FolderOpen className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-white">Nenhum mês histórico armazenado ainda</h3>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-md mx-auto">
              Importe o relatório exportado do Meta Ads correspondente a um mês fechado (ex: Julho de 2026) para salvar sua análise de forma permanente e acessível.
            </p>
          </div>

          <button
            onClick={onOpenImport}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-lg shadow-blue-600/25 inline-flex items-center gap-2"
          >
            <FileUp className="w-4 h-4" />
            <span>Adicionar Primeiro Mês</span>
          </button>
        </div>
      )}

      {/* GROUPED LIST OF MONTHS */}
      {!isLoading && histories.length > 0 && (
        <div className="space-y-8">
          {sortedYears.map((year) => (
            <div key={year} className="space-y-4">
              
              {/* Year Marker */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1 rounded-lg border border-blue-500/20">
                  {year}
                </span>
                <div className="flex-1 h-px bg-[#141b2d]" />
                <span className="text-[11px] font-mono text-zinc-500">
                  {groupedByYear[year].length} {groupedByYear[year].length === 1 ? 'mês arquivado' : 'meses arquivados'}
                </span>
              </div>

              {/* Month Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortHistoriesChronologically(groupedByYear[year]).map((item) => {
                  const isPartial = item.coverage_status === 'partial_month';

                  return (
                    <div
                      key={item.id}
                      id={`history-item-${item.id}`}
                      className="bg-[#050811] hover:bg-[#070b17] border border-[#141b2d] hover:border-blue-500/30 rounded-2xl p-5 transition-all flex flex-col justify-between space-y-4 group"
                    >
                      
                      {/* Top Header of Card */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-base font-extrabold text-white group-hover:text-blue-400 transition-colors">
                            {item.month_label}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                              !isPartial 
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            }`}>
                              {!isPartial ? 'Mês Completo' : `Parcial (${formatDateBR(item.period_start)} a ${formatDateBR(item.period_end)})`}
                            </span>
                          </div>
                        </div>

                        {/* Health Score Pill */}
                        <div className="text-right">
                          <span className="text-[10px] text-zinc-500 block uppercase font-mono">Saúde</span>
                          <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold border ${
                            item.healthScoreNumber >= 80 ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
                            item.healthScoreNumber >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}>
                            {item.healthScoreNumber}/100
                          </span>
                        </div>
                      </div>

                      {/* Financial & Volume Metrics Matrix */}
                      <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#141b2d]/60 bg-[#03060f]/60 rounded-xl px-3 text-center">
                        <div>
                          <span className="text-[10px] text-zinc-500 block uppercase font-mono">Investimento</span>
                          <span className="text-xs font-bold text-white font-mono">
                            R$ {item.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 block uppercase font-mono">Conversões</span>
                          <span className="text-xs font-bold text-zinc-200 font-mono">
                            {item.conversions}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 block uppercase font-mono">ROAS</span>
                          <span className="text-xs font-bold text-blue-400 font-mono">
                            {item.roas > 0 ? `${item.roas.toFixed(2)}x` : '--'}
                          </span>
                        </div>
                      </div>

                      {/* File Info and Action Row */}
                      <div className="flex items-center justify-between text-xs pt-1">
                        <div className="text-[11px] text-zinc-500 space-y-0.5 truncate max-w-[60%]">
                          <div className="truncate font-mono text-zinc-400" title={item.original_file_name}>
                            {item.original_file_name}
                          </div>
                          <div>
                            Importado em {new Date(item.imported_at).toLocaleDateString('pt-BR')}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {histories.length >= 2 && onOpenComparison && (
                            <button
                              onClick={() => onOpenComparison(item.id)}
                              className="p-2 text-zinc-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all cursor-pointer"
                              title="Comparar com outro período"
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => setDeleteCandidate(item)}
                            className="p-2 text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
                            title="Excluir Histórico"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => onSelectMonth(item.id)}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-600/20"
                          >
                            <span>Abrir Análise</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>

            </div>
          ))}
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#050811] border border-rose-500/30 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Excluir Análise Histórica
                </h3>
                <p className="text-[11px] text-zinc-400">Ação irreversível de exclusão</p>
              </div>
            </div>

            <div className="bg-[#03060f] border border-[#141d33] rounded-xl p-4 space-y-2 text-xs text-zinc-300">
              <p>
                Você tem certeza que deseja excluir permanentemente a análise de <strong className="text-white">{deleteCandidate.month_label}</strong>?
              </p>
              <div className="pt-2 border-t border-[#141b2d] space-y-1 text-[11px] text-zinc-400 font-mono">
                <div>• Período: {formatDateBR(deleteCandidate.period_start)} a {formatDateBR(deleteCandidate.period_end)}</div>
                <div>• Arquivo: {deleteCandidate.original_file_name}</div>
                <div>• Investimento: R$ {deleteCandidate.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteCandidate(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white rounded-xl hover:bg-[#0c1222] transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  onDeleteMonth(deleteCandidate.id);
                  setDeleteCandidate(null);
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-rose-600/25"
              >
                Sim, Excluir Análise
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
