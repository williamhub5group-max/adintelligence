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
    <aside id="app-sidebar" className="w-full md:w-64 shrink-0 bg-[#050811] border-b md:border-b-0 md:border-r border-[#141b2d] p-4 space-y-6">
      
      {/* Quick Health Score Box */}
      <div className="bg-[#03060f] border border-[#141d33] rounded-2xl p-4 relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold tracking-wider uppercase text-zinc-400">Saúde da Conta</span>
          {hasReport ? (
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
              healthScoreNumber >= 80 ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' :
              healthScoreNumber >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
              'bg-rose-500/10 text-rose-400 border-rose-500/20'
            }`}>
              {healthScoreNumber}/100
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#0a0f1d] text-zinc-400 border border-[#19233d]">
              -- / 100
            </span>
          )}
        </div>
        
        <div className="w-full bg-[#0d1426] rounded-full h-1.5 mb-2 overflow-hidden">
          {hasReport ? (
            <div 
              className={`h-1.5 rounded-full transition-all duration-500 ${
                healthScoreNumber >= 80 ? 'bg-blue-500' :
                healthScoreNumber >= 60 ? 'bg-amber-400' :
                'bg-rose-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, healthScoreNumber))}%` }}
            />
          ) : (
            <div className="h-1.5 rounded-full bg-[#151f38] w-0" />
          )}
        </div>

        <p className="text-[11px] text-zinc-400 leading-tight font-medium">
          {hasReport 
            ? 'Calculado com base nas suas metas ativas.' 
            : 'Importe um relatório do Meta Ads para calcular.'}
        </p>
      </div>

      {/* Navigation Menu */}
      <nav className="space-y-1">
        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-400 px-3 mb-2">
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
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/25'
                  : 'text-zinc-400 hover:text-white hover:bg-[#0c1222]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-400'}`} />
                <span>{item.label}</span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Strategic Tip Box */}
      <div className="bg-[#03060f] border border-[#141d33] rounded-2xl p-3.5 space-y-2">
        <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Dica Estratégica</span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-relaxed font-normal">
          Não pause um anúncio apenas pelo CPL alto. Verifique o CTR e o CPM para saber se o problema é a peça publicitária ou a página de destino.
        </p>
      </div>

    </aside>
  );
}

