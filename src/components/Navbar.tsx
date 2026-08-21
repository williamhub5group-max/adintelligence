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
    <header id="app-navbar" className="bg-[#050811] border-b border-[#141b2d] sticky top-0 z-40 backdrop-blur-md bg-[#050811]/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* HubFive Brand Identity */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => { if (historicalContext && onExitHistory) onExitHistory(); setActiveTab('dashboard'); }}>
            <HubFiveLogo className="w-10 h-10 shrink-0 shadow-lg shadow-blue-600/30 transition-transform hover:scale-105" showCircleBackground={true} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold text-white tracking-tight uppercase">
                  Ad Intelligence <span className="text-blue-400 underline decoration-blue-500 decoration-2 underline-offset-4">HubFive</span>
                </span>
                <span className="px-2 py-0.5 text-[9px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded uppercase tracking-wider">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 hidden sm:block font-medium">
                Plataforma Executiva de Mídia & Inteligência Estratégica
              </p>
            </div>
          </div>

          <div className="sm:hidden flex items-center gap-2">
            <button
              onClick={() => setActiveTab('history')}
              className="p-2 bg-[#0a0f1d] border border-[#1a2540] text-blue-400 rounded-lg text-xs font-bold"
              title="Histórico de Análises"
            >
              <CalendarDays className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenUpload}
              className="p-2 bg-blue-600 text-white rounded-lg text-xs font-bold"
              title="Importar Relatório"
            >
              <Upload className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Executive Right Actions */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          
          {/* Historical Context Badge if active */}
          {historicalContext ? (
            <div className="hidden lg:flex items-center gap-3 px-3.5 py-1.5 bg-[#0a0f1d] border border-blue-500/30 rounded-xl text-xs">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-blue-400" />
                <div>
                  <span className="text-zinc-400 block text-[9px] uppercase font-mono font-semibold tracking-wider">Modo Histórico</span>
                  <span className="font-bold text-white font-mono flex items-center gap-1.5">
                    {historicalContext.monthLabel}
                    {historicalContext.isPartial && (
                      <span className="text-[9px] text-amber-400 bg-amber-500/10 px-1 rounded border border-amber-500/20">Parcial</span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Quick Metrics / Status Badge */
            <div className="hidden lg:flex items-center gap-4 px-3.5 py-1.5 bg-[#000000] border border-[#141b2d] rounded-xl text-xs">
              {hasReport ? (
                <>
                  <div>
                    <span className="text-zinc-400 block text-[9px] uppercase font-mono font-semibold tracking-wider">Investimento</span>
                    <span className="font-bold text-white font-mono">
                      R$ {totalSpend.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="w-px h-6 bg-[#141b2d]" />
                  <div>
                    <span className="text-zinc-400 block text-[9px] uppercase font-mono font-semibold tracking-wider">Status Operacional</span>
                    <span className="font-semibold text-blue-400 font-mono flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500 inline-block animate-pulse" />
                      Relatório Ativo
                    </span>
                  </div>
                </>
              ) : (
                <div>
                  <span className="text-zinc-400 block text-[9px] uppercase font-mono font-semibold tracking-wider">Status do Sistema</span>
                  <span className="font-semibold text-zinc-400 font-mono flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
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
            className={`hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-blue-600/20 text-blue-400 border-blue-500/40'
                : 'bg-[#0a0f1d] hover:bg-[#111930] text-zinc-300 hover:text-white border-[#1a2540]'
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
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0a0f1d] hover:bg-[#111930] text-zinc-300 hover:text-white rounded-xl text-xs font-medium border border-[#1a2540] transition-all cursor-pointer"
            title="Configurar Metas e Benchmarks"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400" />
            <span>Metas & Benchmarks</span>
          </button>

          <button
            id="btn-open-upload"
            onClick={onOpenUpload}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-600/25"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importar CSV / XLSX</span>
          </button>
        </div>

      </div>
    </header>
  );
}

