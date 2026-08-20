import React, { useState, useMemo } from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  HelpCircle, 
  Search, 
  Filter, 
  Database, 
  FileSpreadsheet, 
  Video, 
  ShieldCheck, 
  AlertTriangle,
  Info
} from 'lucide-react';
import { ImportDiagnostic, HeaderMappingRecord, MetricRecognitionStatus } from '../types';

interface ImportAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  diagnostic?: ImportDiagnostic;
  filename?: string;
}

export default function ImportAuditModal({ isOpen, onClose, diagnostic, filename }: ImportAuditModalProps) {
  const [activeStatusFilter, setActiveStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const catalog = diagnostic?.headerAuditCatalog || [];

  const counts = useMemo(() => {
    return {
      total: catalog.length,
      recognized: catalog.filter(r => r.status === 'RECOGNIZED').length,
      unrecognized: catalog.filter(r => r.status === 'UNRECOGNIZED').length,
      invalid: catalog.filter(r => r.status === 'INVALID_VALUE').length,
      missing: catalog.filter(r => r.status === 'MISSING').length,
    };
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    return catalog.filter(item => {
      const matchesFilter = activeStatusFilter === 'ALL' || item.status === activeStatusFilter;
      const term = searchTerm.toLowerCase();
      const matchesSearch = 
        !term || 
        item.originalHeader.toLowerCase().includes(term) ||
        item.normalizedHeader.toLowerCase().includes(term) ||
        (item.canonicalMetric && item.canonicalMetric.toLowerCase().includes(term)) ||
        (item.warning && item.warning.toLowerCase().includes(term));
      
      return matchesFilter && matchesSearch;
    });
  }, [catalog, activeStatusFilter, searchTerm]);

  if (!isOpen) return null;

  const renderStatusBadge = (status: MetricRecognitionStatus) => {
    switch (status) {
      case 'RECOGNIZED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            1. Reconhecida
          </span>
        );
      case 'UNRECOGNIZED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
            2. Não Reconhecida
          </span>
        );
      case 'INVALID_VALUE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/30 text-xs font-semibold">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
            3. Valor Inválido
          </span>
        );
      case 'MISSING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-xs font-semibold">
            <XCircle className="w-3.5 h-3.5 text-slate-400" />
            4. Ausente no CSV
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl w-full max-w-5xl my-8 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#141b2d] flex items-center justify-between bg-[#000000]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Auditoria e Diagnóstico Completo da Importação
              </h3>
              <p className="text-xs text-zinc-400">
                Detalhamento dos 4 estados de reconhecimento de métricas e cabeçalhos do relatório <span className="text-blue-400 font-mono">{filename || 'CSV/XLSX'}</span>.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white bg-[#050811] hover:bg-[#0a0f1d] rounded-xl transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Diagnostic KPI Summary Bar */}
        <div className="p-6 bg-[#000000] border-b border-[#141b2d] grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-[#050811] border border-[#141b2d] rounded-xl p-3">
            <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Total Colunas CSV</div>
            <div className="text-lg font-mono font-bold text-white mt-0.5">{diagnostic?.totalHeaders || 0}</div>
          </div>
          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3">
            <div className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">1. Reconhecidas</div>
            <div className="text-lg font-mono font-bold text-blue-300 mt-0.5">{counts.recognized}</div>
          </div>
          <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-3">
            <div className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">2. Não Reconhecidas</div>
            <div className="text-lg font-mono font-bold text-amber-300 mt-0.5">{counts.unrecognized}</div>
          </div>
          <div className="bg-rose-950/20 border border-rose-500/20 rounded-xl p-3">
            <div className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">3. Valores Inválidos</div>
            <div className="text-lg font-mono font-bold text-rose-300 mt-0.5">{counts.invalid}</div>
          </div>
          <div className="bg-[#050811] border border-[#141b2d] rounded-xl p-3">
            <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">4. Ausentes no CSV</div>
            <div className="text-lg font-mono font-bold text-zinc-300 mt-0.5">{counts.missing}</div>
          </div>
        </div>

        {/* Video Retention Summary Banner */}
        {diagnostic?.videoDetectionSummary && (
          <div className="mx-6 mt-4 p-3.5 bg-[#000000] border border-blue-500/20 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5">
              <Video className="w-4 h-4 text-blue-400" />
              <span className="font-semibold text-zinc-200">Status Retenção de Vídeo:</span>
              <span className="text-zinc-300">{diagnostic.videoDetectionSummary.message}</span>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
              diagnostic.videoDetectionSummary.status === 'FULL'
                ? 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                : diagnostic.videoDetectionSummary.status === 'PARTIAL'
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
            }`}>
              {diagnostic.videoDetectionSummary.status === 'FULL' ? 'COMPLETA' : diagnostic.videoDetectionSummary.status === 'PARTIAL' ? 'PARCIAL' : 'AUSENTE'}
            </span>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="p-6 pb-2 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeStatusFilter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-[#000000] border border-[#141b2d] text-zinc-400 hover:text-white'
              }`}
            >
              Todas ({catalog.length})
            </button>
            <button
              onClick={() => setActiveStatusFilter('RECOGNIZED')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeStatusFilter === 'RECOGNIZED'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-[#000000] border border-[#141b2d] text-zinc-400 hover:text-white'
              }`}
            >
              Reconhecidas ({counts.recognized})
            </button>
            <button
              onClick={() => setActiveStatusFilter('UNRECOGNIZED')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeStatusFilter === 'UNRECOGNIZED'
                  ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                  : 'bg-[#000000] border border-[#141b2d] text-zinc-400 hover:text-white'
              }`}
            >
              Não Reconhecidas ({counts.unrecognized})
            </button>
            <button
              onClick={() => setActiveStatusFilter('INVALID_VALUE')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeStatusFilter === 'INVALID_VALUE'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'bg-[#000000] border border-[#141b2d] text-zinc-400 hover:text-white'
              }`}
            >
              Valores Inválidos ({counts.invalid})
            </button>
            <button
              onClick={() => setActiveStatusFilter('MISSING')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeStatusFilter === 'MISSING'
                  ? 'bg-zinc-800 text-white shadow-md'
                  : 'bg-[#000000] border border-[#141b2d] text-zinc-400 hover:text-white'
              }`}
            >
              Ausentes ({counts.missing})
            </button>
          </div>

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar coluna ou métrica..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#000000] border border-[#141b2d] rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Audit Catalog Table */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="border border-[#141b2d] rounded-xl overflow-hidden bg-[#000000]">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="bg-[#050811] border-b border-[#141b2d] text-[11px] uppercase tracking-wider text-zinc-400 font-bold">
                <tr>
                  <th className="p-3">Nome Original no CSV</th>
                  <th className="p-3">Nome Normalizado</th>
                  <th className="p-3">Métrica Canônica</th>
                  <th className="p-3">Status da Métrica</th>
                  <th className="p-3">Amostra / Observação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#141b2d] font-mono text-[11px]">
                {filteredCatalog.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-zinc-500 font-sans">
                      Nenhum cabeçalho encontrado para os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filteredCatalog.map((item, idx) => (
                    <tr key={`audit-row-${idx}`} className="hover:bg-[#0a0f1d] transition-colors">
                      <td className="p-3 font-semibold text-white max-w-[200px] truncate" title={item.originalHeader}>
                        {item.originalHeader}
                      </td>
                      <td className="p-3 text-zinc-400 max-w-[180px] truncate" title={item.normalizedHeader}>
                        {item.normalizedHeader || '-'}
                      </td>
                      <td className="p-3">
                        {item.canonicalMetric ? (
                          <span className="text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 font-bold">
                            {item.canonicalMetric}
                          </span>
                        ) : (
                          <span className="text-zinc-500 font-sans italic">Não mapeada</span>
                        )}
                      </td>
                      <td className="p-3">
                        {renderStatusBadge(item.status)}
                      </td>
                      <td className="p-3 font-sans text-xs text-zinc-400 max-w-[240px] truncate">
                        {item.warning ? (
                          <span className="text-amber-400/90 flex items-center gap-1" title={item.warning}>
                            <Info className="w-3.5 h-3.5 shrink-0" />
                            {item.warning}
                          </span>
                        ) : item.sampleValue ? (
                          <span className="text-zinc-300 font-mono">
                            Amostra: {item.sampleValue}
                          </span>
                        ) : (
                          <span className="text-zinc-600 italic">-</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-[#000000] border-t border-[#141b2d] flex items-center justify-between text-xs text-zinc-400">
          <p className="flex items-center gap-1.5">
            <Info className="w-4 h-4 text-blue-400" />
            Todas as colunas não reconhecidas são mantidas em <code className="text-blue-300 font-mono">raw_data</code> para auditoria e integridade.
          </p>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-600/20 cursor-pointer"
          >
            Fechar Auditoria
          </button>
        </div>

      </div>
    </div>
  );
}
