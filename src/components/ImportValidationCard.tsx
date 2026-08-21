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
    <div className={`border rounded-2xl p-4 sm:p-5 transition-all shadow-sm ${
      isFail 
        ? 'bg-rose-950/20 border-rose-500/30 text-rose-100' 
        : isPass 
        ? 'bg-[#050811] border-blue-500/30 text-blue-100' 
        : 'bg-[#050811] border-amber-500/30 text-amber-100'
    }`}>
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl border ${
            isFail 
              ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
              : isPass 
              ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' 
              : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
          }`}>
            {isFail ? (
              <XCircle className="w-5 h-5 shrink-0" />
            ) : isPass ? (
              <ShieldCheck className="w-5 h-5 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 font-mono">
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                isFail 
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' 
                  : isPass 
                  ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' 
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
              }`}>
                {isFail ? 'ERRO DE CONSISTÊNCIA' : isPass ? 'IMPORTAÇÃO VALIDADA' : 'AVISO DE MAPEAMENTO'}
              </span>
              <span className="text-[10px] text-zinc-500">
                {audit_log.delimiter === ';' ? 'Delimitador: (;)' : 'Delimitador: (,)'}
              </span>
            </div>

            <h4 className="text-xs font-bold text-white mt-1">
              {isFail 
                ? 'Divergência detectada entre o CSV original e o valor processado!' 
                : 'Os valores financeiros e métricas correspondem 100% ao relatório original do Meta Ads.'}
            </h4>
          </div>
        </div>

        <button
          onClick={() => setShowAuditDetails(!showAuditDetails)}
          className="flex items-center gap-1.5 text-xs font-mono font-bold px-3 py-1.5 bg-[#000000] hover:bg-[#0a0f1d] border border-[#141b2d] text-zinc-300 rounded-xl transition-all cursor-pointer shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-blue-400" />
          <span>{showAuditDetails ? 'Ocultar Auditoria' : 'Ver Auditoria Completa'}</span>
          {showAuditDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Financial Comparison Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#181b26]">
        
        <div className="bg-[#05070a] border border-[#1b1e28] rounded-xl p-3 font-mono">
          <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Investimento no CSV</p>
          <p className="text-base font-bold text-white mt-0.5">
            {formatBRL(source_total_spend)}
          </p>
        </div>

        <div className="bg-[#05070a] border border-[#1b1e28] rounded-xl p-3 font-mono">
          <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Investimento Processado</p>
          <p className="text-base font-bold text-zinc-200 mt-0.5">
            {formatBRL(processed_total_spend)}
          </p>
        </div>

        <div className={`bg-[#05070a] border rounded-xl p-3 font-mono ${
          spend_difference > 0.01 ? 'border-rose-500/30 bg-rose-950/10' : 'border-emerald-500/30'
        }`}>
          <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Diferença / Inconsistência</p>
          <p className={`text-base font-bold mt-0.5 ${
            spend_difference > 0.01 ? 'text-rose-400' : 'text-emerald-400'
          }`}>
            {formatBRL(spend_difference)}
          </p>
        </div>

      </div>

      {/* Expanded Audit Log & Unit Tests */}
      {showAuditDetails && (
        <div className="mt-4 pt-4 border-t border-[#181b26] space-y-4">
          
          {/* Field comparison table */}
          <div>
            <h5 className="text-xs font-extrabold text-white uppercase tracking-tight mb-2 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-zinc-400" />
              <span>Validação Campo a Campo (CSV x Processado)</span>
            </h5>

            <div className="overflow-x-auto rounded-xl border border-[#181b26] bg-[#05070a]">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#090a0f] text-zinc-400 border-b border-[#181b26] text-[10px] uppercase font-bold">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Métrica</th>
                    <th className="px-3 py-2 font-semibold">Valor no CSV</th>
                    <th className="px-3 py-2 font-semibold">Valor Processado</th>
                    <th className="px-3 py-2 font-semibold">Diferença</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#181b26] text-zinc-300">
                  {field_reports.map((field, idx) => (
                    <tr key={idx} className="hover:bg-zinc-900/40">
                      <td className="px-3 py-2 font-sans font-bold text-white">{field.field_label}</td>
                      <td className="px-3 py-2">{field.formatted_source}</td>
                      <td className="px-3 py-2 text-zinc-200">{field.formatted_processed}</td>
                      <td className={`px-3 py-2 font-bold ${
                        field.absolute_difference > 0.01 ? 'text-rose-400' : 'text-zinc-500'
                      }`}>
                        {field.absolute_difference <= 0.01 ? '0,00' : field.absolute_difference.toFixed(2)}
                      </td>
                      <td className="px-3 py-2">
                        {field.status === 'PASS' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                          </span>
                        ) : (
                          <span className="text-rose-400 font-bold flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> FAIL
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Technical Metadata */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[10px] font-mono bg-[#05070a] border border-[#181b26] p-3 rounded-xl">
            <div>
              <span className="text-zinc-500 block uppercase font-bold">Arquivo:</span>
              <span className="text-zinc-200">{audit_log.filename}</span>
            </div>
            <div>
              <span className="text-zinc-500 block uppercase font-bold">Linhas Lidas:</span>
              <span className="text-zinc-200">{audit_log.row_count_original}</span>
            </div>
            <div>
              <span className="text-zinc-500 block uppercase font-bold">Moeda Detectada:</span>
              <span className="text-white font-bold">{audit_log.currency}</span>
            </div>
            <div>
              <span className="text-zinc-500 block uppercase font-bold">Regras de Parsing:</span>
              <span className="text-zinc-200">PT-BR / EN Auto</span>
            </div>
          </div>

          {/* Regression Unit Test Runner Button */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#05070a] border border-[#181b26] p-3 rounded-xl">
            <div>
              <p className="text-xs font-bold text-white uppercase tracking-tight">Suíte de Testes Automatizados de Regressão</p>
              <p className="text-[11px] text-zinc-400 font-medium">
                Verifica suporte a formatos brasileiros (R$ 1.234,56), centavos, decimais e nulos.
              </p>
            </div>

            <button
              onClick={handleRunTests}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Executar 10 Testes</span>
            </button>
          </div>

          {testResults && (
            <div className="p-3 bg-[#05070a] border border-[#181b26] rounded-xl space-y-2">
              <p className="text-xs font-bold text-white font-mono uppercase tracking-wider">Resultado dos Testes de Regressão:</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                {testResults.map((t) => (
                  <div key={t.id} className="p-2 bg-[#0d0e14] rounded border border-[#181b26] flex items-center justify-between">
                    <div>
                      <span className="text-zinc-200 font-bold">{t.name}</span>
                      <span className="text-zinc-500 block text-[10px]">Input: "{String(t.input)}" → Expected: {t.expectedOutput}</span>
                    </div>
                    {t.passed ? (
                      <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">PASS</span>
                    ) : (
                      <span className="text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">FAIL</span>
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

