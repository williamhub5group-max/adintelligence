import React, { useState, useRef } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { 
  FileUp, 
  CheckCircle2, 
  AlertTriangle, 
  Calendar, 
  Clock, 
  X, 
  RefreshCw,
  ArrowRight,
  ShieldAlert,
  Info
} from 'lucide-react';
import { 
  MetaNormalizedRow, 
  UserBenchmarks, 
  MonthlyAnalysisHistoryRecord,
  CoverageStatus
} from '../types';
import { normalizeMetaData } from '../utils/normalizer';
import { calculateMetricSummary, buildFunnelData } from '../utils/calculator';
import { calculateHealthScore, buildEntityMetricsList, DEFAULT_BENCHMARKS } from '../utils/diagnostics';
import { 
  detectReportPeriod, 
  generateDataChecksum, 
  MONTH_NAMES_PT,
  formatDateBR,
  getDaysInMonth
} from '../utils/periodDetector';
import { saveMonthlyHistory, SaveHistoryResponse } from '../utils/historyService';

interface ImportMonthlyModalProps {
  isOpen: boolean;
  onClose: () => void;
  benchmarks: UserBenchmarks;
  onMonthSaved: (history: MonthlyAnalysisHistoryRecord) => void;
}

type ModalStep = 
  | 'SELECT_FILE'
  | 'PROCESSING'
  | 'CONFIRM_PERIOD'
  | 'DUPLICATE_CONFLICT'
  | 'SAVING'
  | 'ERROR';

export default function ImportMonthlyModal({
  isOpen,
  onClose,
  benchmarks,
  onMonthSaved
}: ImportMonthlyModalProps) {
  const [step, setStep] = useState<ModalStep>('SELECT_FILE');
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState('');
  const [rawTextSample, setRawTextSample] = useState('');
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [normalizedResult, setNormalizedResult] = useState<MetaNormalizedRow[]>([]);
  const [mappingResultObj, setMappingResultObj] = useState<any>(null);
  
  // Period form state
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number>(7);
  const [startDate, setStartDate] = useState<string>('2026-07-01');
  const [endDate, setEndDate] = useState<string>('2026-07-31');
  const [coverageStatus, setCoverageStatus] = useState<CoverageStatus>('complete_month');
  const [periodSource, setPeriodSource] = useState<any>('ROW_DATES');
  const [periodMessage, setPeriodMessage] = useState<string>('');
  const [isMultipleMonths, setIsMultipleMonths] = useState<boolean>(false);
  const [detectedMonthsList, setDetectedMonthsList] = useState<string[]>([]);
  
  // Duplicate info
  const [duplicateInfo, setDuplicateInfo] = useState<{
    errorType: string;
    message: string;
    existingId?: string;
  } | null>(null);

  const [errorMessage, setErrorMessage] = useState<{ title: string; desc: string; tips?: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const resetModal = () => {
    setStep('SELECT_FILE');
    setFileName('');
    setRawTextSample('');
    setParsedRows([]);
    setNormalizedResult([]);
    setMappingResultObj(null);
    setDuplicateInfo(null);
    setErrorMessage(null);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  const handleProcessFile = (file: File) => {
    setFileName(file.name);
    setStep('PROCESSING');

    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const buffer = e.target?.result as ArrayBuffer;
          const workbook = XLSX.read(buffer, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

          if (!jsonRows || jsonRows.length === 0) {
            throw new Error('A planilha XLSX selecionada está vazia.');
          }

          processRawRows(jsonRows, file.name, '');
        } catch (err: any) {
          showError('Falha na Leitura do Arquivo Excel', err.message || 'Não foi possível ler a planilha XLSX.');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // CSV reading
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        setRawTextSample(text.slice(0, 4000));

        Papa.parse(text, {
          header: true,
          skipEmptyLines: 'greedy',
          transformHeader: (h) => h.replace(/^\uFEFF/, '').trim(),
          complete: (results) => {
            if (!results.data || results.data.length === 0) {
              showError('Arquivo CSV Vazio', 'O arquivo selecionado não contém linhas de dados.');
              return;
            }
            processRawRows(results.data as any[], file.name, text);
          },
          error: (err) => {
            showError('Erro ao Interpretar CSV', err.message);
          }
        });
      };
      reader.readAsText(file, 'UTF-8');
    }
  };

  const processRawRows = (rawRows: any[], filename: string, rawText: string) => {
    try {
      const norm = normalizeMetaData(rawRows, { filename });
      const valReport = norm.mappingResult.validationReport;

      if (valReport?.status === 'FAIL') {
        const missingReq = norm.mappingResult.missingRequired || [];
        showError(
          'Colunas Obrigatórias Ausentes',
          `O relatório não contém as colunas mínimas para análise do Meta Ads.`,
          [
            missingReq.length > 0 ? `Campos ausentes: ${missingReq.join(', ')}` : 'Verifique se o relatório contém Nome da Campanha e Valor Gasto.',
            'Exporte um relatório padrão no Gerenciador de Anúncios do Meta com as colunas padrão ativadas.'
          ]
        );
        return;
      }

      setParsedRows(rawRows);
      setNormalizedResult(norm.normalizedRows);
      setMappingResultObj(norm.mappingResult);

      // Detect Period
      const period = detectReportPeriod(rawRows, norm.normalizedRows, rawText);
      
      setSelectedYear(period.year);
      setSelectedMonth(period.month);
      setStartDate(period.startDate);
      setEndDate(period.endDate);
      setCoverageStatus(period.coverageStatus);
      setPeriodSource(period.source);
      setPeriodMessage(period.message || '');
      setIsMultipleMonths(period.isMultipleMonths);
      setDetectedMonthsList(period.detectedMonthsList || []);

      setStep('CONFIRM_PERIOD');
    } catch (err: any) {
      showError('Erro na Normalização dos Dados', err.message || 'Falha ao processar as linhas do relatório.');
    }
  };

  const showError = (title: string, desc: string, tips?: string[]) => {
    setStep('ERROR');
    setErrorMessage({ title, desc, tips });
  };

  // Recomputes dates when user changes month/year manually in confirmation step
  const handleManualMonthChange = (m: number, y: number) => {
    setSelectedMonth(m);
    setSelectedYear(y);
    const daysInM = getDaysInMonth(y, m);
    const newStart = `${y}-${String(m).padStart(2, '0')}-01`;
    const newEnd = `${y}-${String(m).padStart(2, '0')}-${String(daysInM).padStart(2, '0')}`;
    setStartDate(newStart);
    setEndDate(newEnd);
    setCoverageStatus('complete_month');
  };

  const handleSaveConfirmed = async (replaceExisting = false) => {
    if (isMultipleMonths && !replaceExisting) {
      showError(
        'Relatório com Múltiplos Meses',
        'Este relatório abrange dados de mais de um mês. Para manter o histórico consistente, importe um relatório dedicado para cada mês individual.'
      );
      return;
    }

    setStep('SAVING');

    try {
      const summary = calculateMetricSummary(normalizedResult);
      const healthScore = calculateHealthScore(summary, benchmarks);
      const checksum = generateDataChecksum(parsedRows);

      const historyId = `month_${selectedYear}_${String(selectedMonth).padStart(2, '0')}`;
      const monthLabel = `${MONTH_NAMES_PT[selectedMonth]} de ${selectedYear}`;
      const nowIso = new Date().toISOString();

      const fullRecord: MonthlyAnalysisHistoryRecord = {
        id: historyId,
        workspace_or_owner_id: 'default_workspace',
        month: selectedMonth,
        year: selectedYear,
        month_label: monthLabel,
        period_start: startDate,
        period_end: endDate,
        timezone: 'America/Sao_Paulo',
        coverage_status: coverageStatus,
        period_detection_source: periodSource,
        original_file_name: fileName,
        file_type: fileName.endsWith('.xlsx') ? 'xlsx' : fileName.endsWith('.xls') ? 'xls' : 'csv',
        file_checksum: checksum,
        imported_at: nowIso,
        imported_by: 'Usuário Atual',
        processing_status: 'ready',
        data_quality_status: mappingResultObj?.validationReport?.status === 'WARN' ? 'partial_metrics' : 'valid',
        
        spend: summary.spend,
        impressions: summary.impressions,
        clicks: summary.link_clicks,
        conversions: summary.purchases + summary.leads,
        roas: summary.roas,
        rowCount: normalizedResult.length,
        healthScoreNumber: healthScore.overallScore,
        created_at: nowIso,
        updated_at: nowIso,

        normalizedRows: normalizedResult,
        summarySnapshot: summary,
        healthScoreSnapshot: healthScore,
        aiReportSnapshot: null, // Will be generated or displayed when opened
        validationReportSnapshot: mappingResultObj?.validationReport,
        importDiagnosticSnapshot: mappingResultObj?.diagnostic,
        benchmarksApplied: benchmarks,
        parser_version: '2.0.0',
        analysis_engine_version: '2.0.0'
      };

      const saveRes: SaveHistoryResponse = await saveMonthlyHistory(fullRecord, replaceExisting);

      if (!saveRes.success) {
        if (saveRes.error === 'MONTH_ALREADY_EXISTS' || saveRes.error === 'DUPLICATE_FILE') {
          setDuplicateInfo({
            errorType: saveRes.error,
            message: saveRes.message || 'Já existe uma análise salva para este mês.',
            existingId: saveRes.existingId
          });
          setStep('DUPLICATE_CONFLICT');
          return;
        }
        throw new Error(saveRes.message || 'Falha ao salvar histórico no servidor.');
      }

      // Success
      if (saveRes.history) {
        onMonthSaved(saveRes.history);
        handleClose();
      }
    } catch (err: any) {
      showError('Erro ao Persistir Histórico', err.message || 'Não foi possível salvar a análise mensal.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div 
        id="import-monthly-modal-container"
        className="bg-[#050811] border border-[#141b2d] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#141b2d] bg-[#03060f]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Importar Relatório Mensal para o Histórico
              </h3>
              <p className="text-[11px] text-zinc-400">
                Armazene a performance consolidada de um mês fechado
              </p>
            </div>
          </div>
          <button 
            onClick={handleClose}
            className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-[#0c1222] transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* STEP 1: SELECT FILE */}
          {step === 'SELECT_FILE' && (
            <div className="space-y-4">
              <div 
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleProcessFile(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  dragActive 
                    ? 'border-blue-500 bg-blue-500/10' 
                    : 'border-[#141b2d] hover:border-blue-500/50 bg-[#03060f] hover:bg-[#080d1a]'
                }`}
              >
                <input 
                  ref={fileInputRef}
                  type="file" 
                  accept=".csv,.xlsx,.xls" 
                  className="hidden" 
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleProcessFile(e.target.files[0]);
                    }
                  }}
                />
                <FileUp className="w-10 h-10 text-blue-400 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-white mb-1">
                  Arraste o relatório mensal ou clique para selecionar
                </h4>
                <p className="text-xs text-zinc-400 mb-3">
                  Formatos aceitos: CSV (delimitado por vírgula ou ponto e vírgula) ou XLSX
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full text-[11px] font-mono">
                  <span>Ex: Relatório completo de Julho de 2026</span>
                </div>
              </div>

              <div className="bg-[#03060f] border border-[#141d33] rounded-xl p-3.5 space-y-2 text-xs text-zinc-400">
                <div className="flex items-center gap-2 text-zinc-200 font-bold">
                  <Info className="w-3.5 h-3.5 text-blue-400" />
                  <span>Isolamento Garantido</span>
                </div>
                <p className="leading-relaxed">
                  A importação deste relatório mensal para o Histórico <strong className="text-white">não substitui nem altera</strong> o relatório que estiver atualmente em análise no seu Dashboard principal.
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: PROCESSING */}
          {step === 'PROCESSING' && (
            <div className="py-12 text-center space-y-4">
              <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto" />
              <h4 className="text-sm font-bold text-white">Analisando e Identificando Período...</h4>
              <p className="text-xs text-zinc-400">
                Higienizando cabeçalhos, auditando moedas em BRL e detectando intervalo de datas.
              </p>
            </div>
          )}

          {/* STEP 3: CONFIRM PERIOD & DATA QUALITY */}
          {step === 'CONFIRM_PERIOD' && (
            <div className="space-y-4">
              
              {/* Detected Period Card */}
              <div className="bg-[#03060f] border border-[#141d33] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-400">
                    Período Detectado no Arquivo
                  </span>
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                    coverageStatus === 'complete_month' 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                      : isMultipleMonths 
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  }`}>
                    {coverageStatus === 'complete_month' 
                      ? 'Mês Completo' 
                      : isMultipleMonths 
                      ? 'Múltiplos Meses' 
                      : 'Período Parcial'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-zinc-400 block mb-1">Mês de Referência</label>
                    <select
                      value={selectedMonth}
                      onChange={(e) => handleManualMonthChange(Number(e.target.value), selectedYear)}
                      className="w-full bg-[#0a0f1d] border border-[#1a2540] rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-blue-500"
                    >
                      {Object.entries(MONTH_NAMES_PT).map(([m, name]) => (
                        <option key={m} value={m}>{name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-zinc-400 block mb-1">Ano</label>
                    <select
                      value={selectedYear}
                      onChange={(e) => handleManualMonthChange(selectedMonth, Number(e.target.value))}
                      className="w-full bg-[#0a0f1d] border border-[#1a2540] rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value={2026}>2026</option>
                      <option value={2025}>2025</option>
                      <option value={2024}>2024</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Data Inicial</label>
                    <input 
                      type="date"
                      value={startDate}
                      onChange={(e) => { setStartDate(e.target.value); setCoverageStatus('partial_month'); }}
                      className="w-full bg-[#0a0f1d] border border-[#1a2540] rounded-xl px-3 py-1.5 text-xs font-mono text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-400 block mb-1">Data Final</label>
                    <input 
                      type="date"
                      value={endDate}
                      onChange={(e) => { setEndDate(e.target.value); setCoverageStatus('partial_month'); }}
                      className="w-full bg-[#0a0f1d] border border-[#1a2540] rounded-xl px-3 py-1.5 text-xs font-mono text-zinc-200"
                    />
                  </div>
                </div>

                {/* Notice message */}
                {periodMessage && (
                  <p className="text-[11px] text-zinc-400 leading-tight pt-1">
                    {periodMessage}
                  </p>
                )}

                {/* Multiple Months Warning */}
                {isMultipleMonths && (
                  <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                      <span>Atenção: Relatório abrange múltiplos meses</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      Meses encontrados: {detectedMonthsList.join(', ')}. Recomendamos exportar relatórios separados por mês para preservar a precisão histórica.
                    </p>
                  </div>
                )}
              </div>

              {/* Data Summary Preview */}
              <div className="bg-[#03060f] border border-[#141d33] rounded-2xl p-4 grid grid-cols-3 gap-3 text-center">
                <div>
                  <span className="text-[10px] text-zinc-400 block uppercase font-mono">Registros</span>
                  <span className="text-sm font-bold text-white font-mono">{normalizedResult.length}</span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block uppercase font-mono">Gasto Auditado</span>
                  <span className="text-sm font-bold text-blue-400 font-mono">
                    R$ {normalizedResult.reduce((acc, r) => acc + (r.spend || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block uppercase font-mono">Arquivo</span>
                  <span className="text-[11px] font-semibold text-zinc-300 truncate block" title={fileName}>
                    {fileName}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setStep('SELECT_FILE')}
                  className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white rounded-xl hover:bg-[#0c1222] transition-all cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  onClick={() => handleSaveConfirmed(false)}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-600/25 flex items-center gap-2"
                >
                  <span>Salvar Análise Mensal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          )}

          {/* STEP 4: DUPLICATE CONFLICT MODAL */}
          {step === 'DUPLICATE_CONFLICT' && (
            <div className="space-y-4">
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 space-y-3 text-center">
                <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
                <h4 className="text-sm font-bold text-white">Análise Já Existente para Este Mês</h4>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {duplicateInfo?.message}
                </p>
                <p className="text-[11px] text-zinc-400">
                  Deseja substituir a análise anterior com os dados deste novo relatório ou cancelar a operação?
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setStep('CONFIRM_PERIOD')}
                  className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white rounded-xl hover:bg-[#0c1222] transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleSaveConfirmed(true)}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-amber-600/25"
                >
                  Substituir Análise Existente
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: SAVING PROGRESS */}
          {step === 'SAVING' && (
            <div className="py-12 text-center space-y-4">
              <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto" />
              <h4 className="text-sm font-bold text-white">Salvando Análise no Histórico...</h4>
              <p className="text-xs text-zinc-400">
                Calculando snapshots de saúde, funil e gerando registro persistente.
              </p>
            </div>
          )}

          {/* STEP 6: ERROR STATE */}
          {step === 'ERROR' && errorMessage && (
            <div className="space-y-4">
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                  <ShieldAlert className="w-5 h-5" />
                  <span>{errorMessage.title}</span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {errorMessage.desc}
                </p>
                {errorMessage.tips && errorMessage.tips.length > 0 && (
                  <ul className="space-y-1.5 pt-2 border-t border-rose-500/20 text-[11px] text-zinc-400 list-disc list-inside">
                    {errorMessage.tips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={resetModal}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Tentar com Outro Arquivo
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
