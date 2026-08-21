import React from 'react';
import { 
  Upload, 
  SlidersHorizontal,
  CalendarDays
} from 'lucide-react';
import HubFiveLogo from './HubFiveLogo';

interface NavbarProps {
  onOpenUpload: () => void;
  onOpenSettings: () => void;
  totalSpend: number;
  reportCount: number;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  hasReport?: boolean;
  historicalContext?: {
    monthLabel: string;
    isPartial: boolean;
  } | null;
  onExitHistory?: () => void;
}

export default function Navbar({ 
  onOpenUpload, 
  onOpenSettings, 
  totalSpend, 
  reportCount,
  activeTab,
  setActiveTab,
  hasReport = false,
  historicalContext = null,
  onExitHistory
}: NavbarProps) {
  return (
    <header id="app-navbar" className="bg-[#090d16] border-b border-[#151d2f] sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
        
        {/* HubFive Brand Identity */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => { if (historicalContext && onExitHistory) onExitHistory(); setActiveTab('dashboard'); }}>
            <HubFiveLogo className="w-8 h-8 shrink-0 transition-transform hover:scale-105" showCircleBackground={true} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white tracking-tight">
                  Ad Intelligence <span className="text-blue-400">HubFive</span>
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-mono font-semibold bg-[#151d2f] text-blue-300 border border-[#1e2942] rounded">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 hidden sm:block font-normal">
                Inteligência Estratégica & Auditoria de Mídia
              </p>
            </div>
          </div>

          <div className="sm:hidden flex items-center gap-2">
            <button
              onClick={() => setActiveTab('history')}
              className="p-1.5 bg-[#05070c] border border-[#182033] text-blue-400 rounded-lg text-xs"
              title="Histórico de Análises"
            >
              <CalendarDays className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenUpload}
              className="p-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold"
              title="Importar Relatório"
            >
              <Upload className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Executive Right Actions */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          
          {/* Historical Context Badge if active */}
          {historicalContext ? (
            <div className="hidden lg:flex items-center gap-2.5 px-3 py-1.5 bg-[#05070c] border border-[#182033] rounded-lg text-xs">
              <CalendarDays className="w-3.5 h-3.5 text-blue-400" />
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase font-mono font-medium">Modo Histórico</span>
                <span className="font-semibold text-white font-mono flex items-center gap-1.5">
                  {historicalContext.monthLabel}
                  {historicalContext.isPartial && (
                    <span className="text-[9px] text-amber-400 bg-amber-500/10 px-1 rounded border border-amber-500/20">Parcial</span>
                  )}
                </span>
              </div>
            </div>
          ) : (
            /* Quick Metrics / Status Badge */
            <div className="hidden lg:flex items-center gap-3 px-3 py-1.5 bg-[#05070c] border border-[#182033] rounded-lg text-xs">
              {hasReport ? (
                <>
                  <div>
                    <span className="text-zinc-500 block text-[9px] uppercase font-mono font-medium">Investimento</span>
                    <span className="font-semibold text-white font-mono">
                      R$ {totalSpend.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="w-px h-5 bg-[#182033]" />
                  <div>
                    <span className="text-zinc-500 block text-[9px] uppercase font-mono font-medium">Status</span>
                    <span className="font-medium text-emerald-400 font-mono flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                      Ativo
                    </span>
                  </div>
                </>
              ) : (
                <div>
                  <span className="text-zinc-500 block text-[9px] uppercase font-mono font-medium">Status</span>
                  <span className="font-medium text-zinc-400 font-mono flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 inline-block" />
                    Aguardando Importação
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Quick Histórico Tab Button */}
          <button
            id="btn-navbar-history"
            onClick={() => setActiveTab('history')}
            className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-blue-600/20 text-blue-400 border-blue-500/40'
                : 'bg-[#05070c] hover:bg-[#151d2f] text-zinc-300 hover:text-white border-[#182033]'
            }`}
            title="Histórico de Análises Mensais"
          >
            <CalendarDays className="w-3.5 h-3.5 text-blue-400" />
            <span>Histórico</span>
          </button>

          {/* Action Buttons */}
          <button
            id="btn-open-settings"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#05070c] hover:bg-[#151d2f] text-zinc-300 hover:text-white rounded-lg text-xs font-medium border border-[#182033] transition-all cursor-pointer"
            title="Configurar Metas e Benchmarks"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            <span>Metas</span>
          </button>

          <button
            id="btn-open-upload"
            onClick={onOpenUpload}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importar CSV / XLSX</span>
          </button>
        </div>

      </div>
    </header>
  );
}


