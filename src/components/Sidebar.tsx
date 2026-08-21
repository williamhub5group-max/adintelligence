import React from 'react';
import { 
  LayoutDashboard, 
  Layers, 
  Users, 
  Sparkles, 
  FileUp, 
  Settings2, 
  Flame,
  Video,
  Bot,
  CalendarDays
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  healthScoreNumber?: number;
  hasReport?: boolean;
}

export default function Sidebar({ activeTab, setActiveTab, healthScoreNumber = 0, hasReport = false }: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard Geral', icon: LayoutDashboard },
    { id: 'campaigns', label: 'Campanhas', icon: Layers },
    { id: 'adsets', label: 'Conjuntos de Anúncios', icon: Users },
    { id: 'creatives', label: 'Criativos & Anúncios', icon: Flame },
    { id: 'video-retention', label: 'Retenção do Vídeo', icon: Video },
    { id: 'ai-analysis', label: 'Análise Estratégica IA', icon: Bot },
    { id: 'history', label: 'Histórico', icon: CalendarDays },
    { id: 'upload', label: 'Importar Relatório', icon: FileUp },
    { id: 'settings', label: 'Metas & Benchmarks', icon: Settings2 },
  ];

  return (
    <aside id="app-sidebar" className="w-full md:w-60 shrink-0 bg-[#090d16] border-b md:border-b-0 md:border-r border-[#151d2f] p-3 space-y-4">
      
      {/* Quick Health Score Box */}
      <div className="bg-[#05070c] border border-[#182033] rounded-lg p-3 relative overflow-hidden">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Saúde da Conta</span>
          {hasReport ? (
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border ${
              healthScoreNumber >= 80 ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
              healthScoreNumber >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
              'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}>
              {healthScoreNumber}/100
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#151d2f] text-zinc-400 border border-[#1e2942]">
              -- / 100
            </span>
          )}
        </div>
        
        <div className="w-full bg-[#151d2f] rounded-full h-1.5 mb-1.5 overflow-hidden">
          {hasReport ? (
            <div 
              className={`h-1.5 rounded-full transition-all duration-500 ${
                healthScoreNumber >= 80 ? 'bg-emerald-400' :
                healthScoreNumber >= 60 ? 'bg-amber-400' :
                'bg-rose-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, healthScoreNumber))}%` }}
            />
          ) : (
            <div className="h-1.5 rounded-full bg-[#151d2f] w-0" />
          )}
        </div>

        <p className="text-[10px] text-zinc-400 leading-tight">
          {hasReport 
            ? 'Calculado com base nas metas ativas.' 
            : 'Importe um relatório para calcular.'}
        </p>
      </div>

      {/* Navigation Menu */}
      <nav className="space-y-0.5">
        <div className="text-[9px] font-mono font-semibold uppercase tracking-wider text-zinc-400 px-2.5 mb-1">
          Módulos de Análise
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              id={`nav-item-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-zinc-400 hover:text-white hover:bg-[#151d2f]'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                <span>{item.label}</span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Strategic Tip Box */}
      <div className="bg-[#05070c] border border-[#182033] rounded-lg p-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-zinc-300 font-semibold text-xs">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Diretriz</span>
        </div>
        <p className="text-[10px] text-zinc-400 leading-relaxed">
          Verifique CTR e CPC antes de pausar anúncios por CPL alto para isolar criativo de landing page.
        </p>
      </div>

    </aside>
  );
}


