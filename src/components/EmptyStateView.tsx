import React from 'react';
import { FileUp, FileSpreadsheet, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface EmptyStateViewProps {
  onOpenUpload: () => void;
  onLoadDemoData?: () => void;
}

export default function EmptyStateView({ onOpenUpload, onLoadDemoData }: EmptyStateViewProps) {
  return (
    <div className="max-w-4xl mx-auto py-12 px-4 space-y-8 animate-in fade-in duration-300">
      
      {/* Main Hero Welcome Card */}
      <div className="bg-[#050811] border border-[#141b2d] rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden shadow-2xl">
        <div className="relative z-10 space-y-6 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono font-bold tracking-wider uppercase">
            <span>Motor de Inteligência de Tráfego Pago</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight uppercase">
            Comece sua análise de tráfego
          </h1>

          <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed max-w-xl mx-auto font-medium">
            Importe um relatório CSV ou XLSX do Meta Ads para calcular KPIs, identificar gargalos de conversão e acessar auditorias determinísticas e estratégicas.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              id="empty-state-import-btn"
              onClick={onOpenUpload}
              className="w-full sm:w-auto px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2.5 transition-colors cursor-pointer text-xs uppercase tracking-wider"
            >
              <FileUp className="w-4 h-4" />
              <span>Importar CSV / XLSX Meta Ads</span>
            </button>

            {onLoadDemoData && (
              <button
                id="empty-state-demo-btn"
                onClick={onLoadDemoData}
                className="w-full sm:w-auto px-5 py-3.5 bg-[#000000] hover:bg-[#0a0f1d] text-zinc-300 font-bold rounded-xl border border-[#141b2d] flex items-center justify-center gap-2 transition-colors text-xs cursor-pointer font-mono"
              >
                <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                <span>Dados de Demonstração</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-zinc-500 text-[11px] font-mono">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Validação Financeira Exata</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
              <span>Compatível com PT-BR e EN</span>
            </div>
          </div>
        </div>
      </div>

      {/* Steps Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-5 space-y-2">
          <div className="w-7 h-7 rounded-lg bg-[#000000] border border-[#141b2d] text-blue-400 flex items-center justify-center font-bold text-xs font-mono">
            01
          </div>
          <h3 className="text-xs font-extrabold text-white uppercase tracking-tight">Exporte do Meta Ads</h3>
          <p className="text-[11px] text-zinc-400 leading-relaxed font-medium">
            No Gerenciador de Anúncios, selecione o período desejado e exporte o relatório em formato CSV ou XLSX.
          </p>
        </div>

        <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-5 space-y-2">
          <div className="w-7 h-7 rounded-lg bg-[#000000] border border-[#141b2d] text-blue-400 flex items-center justify-center font-bold text-xs font-mono">
            02
          </div>
          <h3 className="text-xs font-extrabold text-white uppercase tracking-tight">Importe Sem Alterações</h3>
          <p className="text-[11px] text-zinc-400 leading-relaxed font-medium">
            O motor lê delimitadores, encodings e mapeia colunas nativas em português e inglês automaticamente.
          </p>
        </div>

        <div className="bg-[#050811] border border-[#141b2d] rounded-2xl p-5 space-y-2">
          <div className="w-7 h-7 rounded-lg bg-[#000000] border border-[#141b2d] text-blue-400 flex items-center justify-center font-bold text-xs font-mono">
            03
          </div>
          <h3 className="text-xs font-extrabold text-white uppercase tracking-tight">Diagnóstico Instantâneo</h3>
          <p className="text-[11px] text-zinc-400 leading-relaxed font-medium">
            Acesse imediatamente o score de saúde, análise de funil, ranking de criativos e relatórios inteligentes.
          </p>
        </div>
      </div>

    </div>
  );
}

