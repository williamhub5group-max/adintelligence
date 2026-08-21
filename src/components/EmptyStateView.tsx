import React from 'react';
import { FileUp, FileSpreadsheet, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface EmptyStateViewProps {
  onOpenUpload: () => void;
  onLoadDemoData?: () => void;
}

export default function EmptyStateView({ onOpenUpload, onLoadDemoData }: EmptyStateViewProps) {
  return (
    <div className="max-w-3xl mx-auto py-10 px-4 space-y-6">
      
      {/* Main Hero Welcome Card */}
      <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-8 sm:p-10 text-center relative overflow-hidden">
        <div className="relative z-10 space-y-4 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-mono font-semibold uppercase tracking-wider">
            <span>Inteligência de Tráfego Pago</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Análise & Diagnóstico de Meta Ads
          </h1>

          <p className="text-zinc-400 text-xs leading-relaxed max-w-md mx-auto">
            Importe o relatório exportado do Gerenciador de Anúncios para processar métricas de funil, saúde da conta, ranking de criativos e retenção de atenção.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              id="empty-state-import-btn"
              onClick={onOpenUpload}
              className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer text-xs"
            >
              <FileUp className="w-4 h-4" />
              <span>Importar CSV / XLSX Meta Ads</span>
            </button>

            {onLoadDemoData && (
              <button
                id="empty-state-demo-btn"
                onClick={onLoadDemoData}
                className="w-full sm:w-auto px-4 py-2.5 bg-[#05070c] hover:bg-[#151d2f] text-zinc-300 font-medium rounded-lg border border-[#182033] flex items-center justify-center gap-2 transition-colors text-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                <span>Dados de Demonstração</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-3 text-zinc-500 text-[10px] font-mono">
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 space-y-1.5">
          <div className="w-6 h-6 rounded bg-[#05070c] border border-[#151d2f] text-blue-400 flex items-center justify-center font-bold text-xs font-mono">
            1
          </div>
          <h3 className="text-xs font-bold text-white">Exporte do Meta Ads</h3>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            No Gerenciador de Anúncios, selecione o período desejado e exporte o relatório em formato CSV ou XLSX.
          </p>
        </div>

        <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 space-y-1.5">
          <div className="w-6 h-6 rounded bg-[#05070c] border border-[#151d2f] text-blue-400 flex items-center justify-center font-bold text-xs font-mono">
            2
          </div>
          <h3 className="text-xs font-bold text-white">Importe Sem Alterações</h3>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            O motor detecta delimitadores, pontuações decimais e mapeia colunas nativas automaticamente.
          </p>
        </div>

        <div className="bg-[#090d16] border border-[#151d2f] rounded-xl p-4 space-y-1.5">
          <div className="w-6 h-6 rounded bg-[#05070c] border border-[#151d2f] text-blue-400 flex items-center justify-center font-bold text-xs font-mono">
            3
          </div>
          <h3 className="text-xs font-bold text-white">Diagnóstico Instantâneo</h3>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Acesse imediatamente o score de saúde, análise de funil, ranking de criativos e retenção de vídeo.
          </p>
        </div>
      </div>

    </div>
  );
}

