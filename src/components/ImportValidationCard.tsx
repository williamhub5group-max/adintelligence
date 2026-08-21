import React, { useState } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  FileText, 
  ShieldCheck, 
  RefreshCw, 
  ChevronDown,
  ChevronUp,
  Cpu
} from 'lucide-react';
import { ImportValidationReport } from '../types';
import { formatBRL } from '../utils/financialParser';
import { runIngestionEngineUnitTests, TestCaseResult } from '../utils/testIngestionEngine';

interface ImportValidationCardProps {
  validationReport?: ImportValidationReport;
  filename: string;
  rowCount: number;
}

export default function ImportValidationCard({ 
  validationReport, 
  filename, 
  rowCount 
}: ImportValidationCardProps) {
  const [showAuditDetails, setShowAuditDetails] = useState(false);
  const [testResults, setTestResults] = useState<TestCaseResult[] | null>(null);

  if (!validationReport) {
    return null;
  }

  const { status, source_total_spend, processed_total_spend, spend_difference, field_reports, audit_log } = validationReport;

  const isPass = status === 'PASS';
  const isFail = status === 'FAIL';

  const handleRunTests = () => {
    const results = runIngestionEngineUnitTests();
    setTestResults(results);
  };

  return (
    <div className={`border rounded-xl px-4 py-3 transition-all ${
      isFail 
        ? 'bg-rose-950/20 border-rose-500/30' 
        : 'bg-[#090d16] border-[#151d2f]'
    }`}>
      
      {/* Compact Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`p-1.5 rounded-lg border shrink-0 ${
            isFail 
              ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
              : isPass 
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
              : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
          }`}>
            {isFail ? (
              <XCircle className="w-4 h-4 shrink-0" />
            ) : isPass ? (
              <ShieldCheck className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
              isFail 
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
                : isPass 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
            }`}>
              {isFail ? 'Erro de Ingestão' : isPass ? '100% Validado' : 'Aviso de Mapeamento'}
            </span>

            <span className="text-zinc-300 font-medium truncate max-w-xs sm:max-w-md">
              {isFail 
                ? 'Divergência detectada entre CSV original e dados processados' 
                : `Arquivo ${filename} • Total Validado: ${formatBRL(processed_total_spend)}`}
            </span>
          </div>
        </div>

        <button
          onClick={() => setShowAuditDetails(!showAuditDetails)}
          className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer shrink-0 font-medium ml-auto sm:ml-0"
        >
          <FileText className="w-3.5 h-3.5 text-blue-400" />
          <span>{showAuditDetails ? 'Ocultar Auditoria' : 'Auditoria dos Dados'}</span>
          {showAuditDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expanded Audit Log & Unit Tests */}
      {showAuditDetails && (
        <div className="mt-3 pt-3 border-t border-[#151d2f] space-y-3">
          
          {/* Financial Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="bg-[#05070c] border border-[#182033] rounded-lg p-2.5 font-mono text-xs">
              <span className="text-[10px] text-zinc-500 uppercase block">Total no Arquivo CSV</span>
              <span className="text-white font-semibold mt-0.5 block">{formatBRL(source_total_spend)}</span>
            </div>
            <div className="bg-[#05070c] border border-[#182033] rounded-lg p-2.5 font-mono text-xs">
              <span className="text-[10px] text-zinc-500 uppercase block">Total Processado</span>
              <span className="text-zinc-200 font-semibold mt-0.5 block">{formatBRL(processed_total_spend)}</span>
            </div>
            <div className="bg-[#05070c] border border-[#182033] rounded-lg p-2.5 font-mono text-xs">
              <span className="text-[10px] text-zinc-500 uppercase block">Diferença</span>
              <span className={`font-semibold mt-0.5 block ${spend_difference > 0.01 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {formatBRL(spend_difference)}
              </span>
            </div>
          </div>

          {/* Field comparison table */}
          <div>
            <div className="overflow-x-auto rounded-lg border border-[#182033] bg-[#05070c]">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#090d16] text-zinc-400 border-b border-[#182033] text-[10px] uppercase font-semibold">
                  <tr>
                    <th className="px-3 py-2">Métrica</th>
                    <th className="px-3 py-2 text-right">No CSV</th>
                    <th className="px-3 py-2 text-right">Processado</th>
                    <th className="px-3 py-2 text-right">Diferença</th>
                    <th className="px-3 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#182033] text-zinc-300">
                  {field_reports.map((field, idx) => (
                    <tr key={idx} className="hover:bg-zinc-900/40">
                      <td className="px-3 py-2 font-sans font-medium text-white">{field.field_label}</td>
                      <td className="px-3 py-2 text-right">{field.formatted_source}</td>
                      <td className="px-3 py-2 text-right text-zinc-200">{field.formatted_processed}</td>
                      <td className={`px-3 py-2 text-right font-semibold ${
                        field.absolute_difference > 0.01 ? 'text-rose-400' : 'text-zinc-500'
                      }`}>
                        {field.absolute_difference <= 0.01 ? '0,00' : field.absolute_difference.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {field.status === 'PASS' ? (
                          <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> OK
                          </span>
                        ) : (
                          <span className="text-rose-400 font-semibold inline-flex items-center gap-1">
                            <XCircle className="w-3 h-3" /> Erro
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Test Runner */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#05070c] border border-[#182033] p-3 rounded-lg">
            <div>
              <p className="text-xs font-semibold text-white">Suíte de Testes Automatizados de Parser</p>
              <p className="text-[11px] text-zinc-400">
                Testes com formatos BR (R$ 1.234,56), centavos, decimais e casos nulos.
              </p>
            </div>

            <button
              onClick={handleRunTests}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Executar Testes de Regressão</span>
            </button>
          </div>

          {testResults && (
            <div className="p-3 bg-[#05070c] border border-[#182033] rounded-lg space-y-2">
              <p className="text-xs font-semibold text-white font-mono uppercase tracking-wider">Resultados ({testResults.filter(t => t.passed).length}/{testResults.length} passaram):</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                {testResults.map((t) => (
                  <div key={t.id} className="p-2 bg-[#090d16] rounded border border-[#182033] flex items-center justify-between">
                    <div>
                      <span className="text-zinc-200 font-medium">{t.name}</span>
                      <span className="text-zinc-500 block text-[10px]">Input: "{String(t.input)}"</span>
                    </div>
                    {t.passed ? (
                      <span className="text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">PASS</span>
                    ) : (
                      <span className="text-rose-400 font-semibold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">FAIL</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}


