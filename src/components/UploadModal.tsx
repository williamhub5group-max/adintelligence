import React, { useState } from 'react';
import { 
  Upload, 
  FileSpreadsheet, 
  AlertCircle, 
  CheckCircle2, 
  Download, 
  X,
  Loader2,
  FileCheck,
  BarChart3,
  ShieldCheck
} from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { normalizeMetaData, detectCsvDelimiter } from '../utils/normalizer';
import { MetaNormalizedRow, ColumnMappingResult } from '../types';
import { formatBRL } from '../utils/financialParser';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataLoaded: (rows: MetaNormalizedRow[], mapping: ColumnMappingResult, filename: string) => void;
}

type UploadStep = 'IDLE' | 'READING' | 'ANALYZING' | 'NORMALIZING' | 'SUCCESS' | 'ERROR';

export default function UploadModal({ isOpen, onClose, onDataLoaded }: UploadModalProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [step, setStep] = useState<UploadStep>('IDLE');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorDetails, setErrorDetails] = useState<{ title: string; desc: string; tips?: string[] } | null>(null);
  const [successData, setSuccessData] = useState<{
    filename: string;
    rowCount: number;
    totalSpend: number;
    mappedColumns: number;
    rows: MetaNormalizedRow[];
    mapping: ColumnMappingResult;
  } | null>(null);

  if (!isOpen) return null;

  const resetState = () => {
    setStep('IDLE');
    setStatusMessage('');
    setErrorDetails(null);
    setSuccessData(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const processDataRows = (rawData: Record<string, any>[], filename: string, fileSize: number, rawSample?: string) => {
    try {
      setStep('NORMALIZING');
      setStatusMessage('Padronizando métricas financeiras e auditando integridade...');

      const { normalizedRows, mappingResult } = normalizeMetaData(rawData, {
        filename,
        fileSize,
        rawContentSample: rawSample
      });

      if (!normalizedRows || normalizedRows.length === 0) {
        setStep('ERROR');
        setErrorDetails({
          title: 'Nenhum registro de anúncio válido encontrado',
          desc: 'O arquivo contém cabeçalhos mas nenhuma linha de dados válida ou todas as linhas eram totais/resumos.',
          tips: [
            'Verifique se a exportação do Meta Ads contém dados no período selecionado.',
            'Certifique-se de que não foi exportado apenas o cabeçalho vazio.',
            'Tente exportar novamente selecionando "Dados da tabela inteira" no Gerenciador de Anúncios.'
          ]
        });
        return;
      }

      const valReport = mappingResult.validationReport;
      const missingReq = mappingResult.missingRequired || [];
      if (valReport?.status === 'FAIL') {
        setStep('ERROR');
        setErrorDetails({
          title: 'Falha na Validação das Colunas Obrigatórias',
          desc: `O relatório não possui as colunas essenciais para análise. Encontradas: ${mappingResult.diagnostic?.recognizedHeaders || 0} colunas mapeadas.`,
          tips: [
            missingReq.length > 0 ? `Campos obrigatórios ausentes: ${missingReq.join(', ')}` : 'Verifique os cabeçalhos das colunas.',
            'Certifique-se de incluir Nome da Campanha/Anúncio, Valor Gasto, Impressões e Cliques no link.',
            'Baixe nosso modelo CSV de exemplo abaixo para comparar a estrutura de colunas.'
          ]
        });
        return;
      }

      // Calculate total spend for instant preview
      const totalSpend = normalizedRows.reduce((sum, r) => sum + (r.spend || 0), 0);

      setSuccessData({
        filename,
        rowCount: normalizedRows.length,
        totalSpend,
        mappedColumns: mappingResult.diagnostic?.recognizedHeaders || 0,
        rows: normalizedRows,
        mapping: mappingResult
      });

      setStep('SUCCESS');
      setStatusMessage('Relatório validado com sucesso!');
    } catch (err: any) {
      console.error('Erro ao normalizar dados:', err);
      setStep('ERROR');
      setErrorDetails({
        title: 'Erro no Processamento dos Dados',
        desc: err?.message || 'Ocorreu um erro inesperado ao converter e auditar os dados do relatório.',
        tips: [
          'Verifique a integridade do arquivo CSV/XLSX.',
          'Certifique-se de que o arquivo não está corrompido ou protegido por senha.'
        ]
      });
    }
  };

  const handleFile = (file: File) => {
    if (!file) return;
    setErrorDetails(null);
    setSuccessData(null);
    setStep('READING');
    setStatusMessage(`Lendo ${file.name} (${Math.round(file.size / 1024)} KB)...`);

    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'csv') {
      const reader = new FileReader();
      reader.onload = (e) => {
        setStep('ANALYZING');
        setStatusMessage('Detectando delimitador e codificação do CSV...');

        const textContent = (e.target?.result as string) || '';
        if (!textContent.trim()) {
          setStep('ERROR');
          setErrorDetails({
            title: 'Arquivo CSV Vazio',
            desc: 'O arquivo selecionado tem tamanho zero ou contém apenas espaços em branco.',
            tips: ['Selecione um arquivo CSV com dados exportados do Meta Ads.']
          });
          return;
        }

        // Clean UTF-8 BOM if present
        const cleanContent = textContent.replace(/^\uFEFF/, '');
        const delimiter = detectCsvDelimiter(cleanContent);

        Papa.parse(cleanContent, {
          header: true,
          delimiter: delimiter || undefined,
          skipEmptyLines: 'greedy',
          dynamicTyping: false,
          complete: (results) => {
            if (results.errors && results.errors.length > 0) {
              console.warn('Avisos de parsing no CSV:', results.errors);
            }
            const rawData = results.data as Record<string, any>[];
            if (!rawData || rawData.length === 0) {
              setStep('ERROR');
              setErrorDetails({
                title: 'Nenhum dado encontrado no CSV',
                desc: 'O parser não conseguiu identificar colunas ou registros válidos.',
                tips: [
                  'Verifique se o delimitador é vírgula ou ponto e vírgula.',
                  'Confirme que o arquivo não está vazio.'
                ]
              });
              return;
            }

            processDataRows(rawData, file.name, file.size, cleanContent.substring(0, 4096));
          },
          error: (err) => {
            setStep('ERROR');
            setErrorDetails({
              title: 'Erro ao analisar CSV',
              desc: err.message,
              tips: ['Verifique a formatação do arquivo CSV.']
            });
          }
        });
      };
      reader.onerror = () => {
        setStep('ERROR');
        setErrorDetails({
          title: 'Falha na leitura do arquivo',
          desc: 'Não foi possível ler o arquivo do disco.',
          tips: ['Tente selecionar o arquivo novamente.']
        });
      };
      reader.readAsText(file);
    } else if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          setStep('ANALYZING');
          setStatusMessage('Lendo abas e células da planilha XLSX...');

          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          
          if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
            setStep('ERROR');
            setErrorDetails({
              title: 'Planilha Sem Abas',
              desc: 'O arquivo Excel não contém abas de dados legíveis.',
              tips: ['Certifique-se de que a planilha possui pelo menos uma aba com dados.']
            });
            return;
          }

          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const rawData = XLSX.utils.sheet_to_json(worksheet, { raw: false }) as Record<string, any>[];

          if (!rawData || rawData.length === 0) {
            setStep('ERROR');
            setErrorDetails({
              title: 'Planilha Excel Vazia',
              desc: `A aba "${firstSheetName}" não contém linhas de dados.`,
              tips: ['Verifique se a primeira aba da planilha contém os dados exportados.']
            });
            return;
          }

          processDataRows(rawData, file.name, file.size);
        } catch (err: any) {
          console.error('Erro ao processar XLSX:', err);
          setStep('ERROR');
          setErrorDetails({
            title: 'Erro ao processar arquivo XLSX',
            desc: err?.message || 'Falha ao decodificar a estrutura do Excel.',
            tips: ['Tente exportar o relatório como CSV ou salvar novamente em formato XLSX padrão.']
          });
        }
      };
      reader.onerror = () => {
        setStep('ERROR');
        setErrorDetails({
          title: 'Falha na leitura do arquivo Excel',
          desc: 'Não foi possível carregar o buffer do arquivo.',
          tips: ['Tente selecionar o arquivo novamente.']
        });
      };
      reader.readAsArrayBuffer(file);
    } else {
      setStep('ERROR');
      setErrorDetails({
        title: 'Formato de Arquivo Não Suportado',
        desc: `A extensão ".${ext || 'desconhecida'}" não é suportada.`,
        tips: ['Utilize arquivos exportados nos formatos .CSV ou .XLSX do Meta Ads.']
      });
    }
  };

  const handleConfirmSuccess = () => {
    if (successData) {
      onDataLoaded(successData.rows, successData.mapping, successData.filename);
      handleClose();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const downloadSampleCsv = () => {
    const csvContent = 
      `Nome da campanha,Nome do conjunto de anúncios,Nome do anúncio,Valor gasto,Impressões,Alcance,Cliques no link,CTR (taxa de cliques no link),CPC (custo por clique no link),CPM (custo por 1.000 impressões),Frequência,Resultados,Leads,Custo por lead,Compras,Custo por compra,Valor de conversão das compras,ROAS de compras,Visualizações da página de destino,Reproduções de vídeo,Reproduções de vídeo de 3 segundos,ThruPlays,Reproduções do vídeo em 25%,Reproduções do vídeo em 50%,Reproduções do vídeo em 75%,Reproduções do vídeo em 100%,Tempo médio de reprodução do vídeo\n` +
      `CAM [Conversao] - Vendas 2026,Publico Aberto Brasil,AD01_Video_Hook01,1500.50,60000,42000,1350,2.25,1.11,25.00,1.42,90,90,16.67,15,100.03,4500.00,3.00,1200,45000,38000,28000,32000,22000,14000,8500,12.4\n` +
      `CAM [Conversao] - Vendas 2026,Publico Aberto Brasil,AD02_Video_Depoimento,1200.00,45000,32000,900,2.00,1.33,26.66,1.40,55,55,21.81,9,133.33,2700.00,2.25,810,32000,26000,19000,21000,14000,9200,5100,10.2\n` +
      `CAM [Captura] - Ebook Gratis,Interesses Marketing,AD03_Ebook_Design_Red,800.00,50000,38000,450,0.90,1.77,16.00,1.31,20,20,40.00,1,800.00,300.00,0.37,400,0,0,0,0,0,0,0,0\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'exemplo_relatorio_meta_ads_hubfive.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isProcessing = step === 'READING' || step === 'ANALYZING' || step === 'NORMALIZING';

  return (
    <div id="upload-modal-overlay" className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#050811] border border-[#141b2d] rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative">
        
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#000000] border border-blue-500/20 text-blue-400 rounded-xl">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white uppercase tracking-tight">Importar Relatório Meta Ads</h3>
              <p className="text-xs text-zinc-400 font-medium">
                Suporta exportações em português e inglês do Gerenciador de Anúncios (.CSV ou .XLSX)
              </p>
            </div>
          </div>
          
          <button 
            id="close-upload-modal-btn"
            onClick={handleClose}
            className="text-zinc-500 hover:text-white p-1 rounded-lg hover:bg-[#0a0f1d] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PROCESSING PROGRESS STATE */}
        {isProcessing && (
          <div className="p-6 bg-[#000000] border border-blue-500/30 rounded-2xl space-y-4 text-center">
            <div className="flex items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
              <span className="text-sm font-bold text-white uppercase tracking-tight">Processando Relatório</span>
            </div>
            
            <div className="space-y-2">
              <div className="w-full bg-[#0a0f1d] h-2 rounded-full overflow-hidden border border-[#141b2d]">
                <div 
                  className={`h-full bg-blue-500 transition-all duration-300 ${
                    step === 'READING' ? 'w-1/3' : step === 'ANALYZING' ? 'w-2/3' : 'w-5/6'
                  }`} 
                />
              </div>
              <p className="text-xs text-zinc-400 font-mono">{statusMessage}</p>
            </div>

            <div className="flex items-center justify-center gap-4 text-[10px] text-zinc-500 font-mono pt-1">
              <span className={step === 'READING' ? 'text-blue-400 font-bold' : 'text-zinc-500'}>1. Leitura</span>
              <span>•</span>
              <span className={step === 'ANALYZING' ? 'text-blue-400 font-bold' : 'text-zinc-500'}>2. Delimitador & BOM</span>
              <span>•</span>
              <span className={step === 'NORMALIZING' ? 'text-blue-400 font-bold' : 'text-zinc-500'}>3. Auditoria BRL</span>
            </div>
          </div>
        )}

        {/* SUCCESS STATE */}
        {step === 'SUCCESS' && successData && (
          <div className="p-5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-tight">Relatório Auditado com Sucesso!</h4>
                <p className="text-xs text-emerald-400 font-mono">{successData.filename}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="p-3 bg-[#000000] border border-[#141b2d] rounded-xl text-center">
                <p className="text-[10px] text-zinc-400 uppercase font-mono">Linhas Válidas</p>
                <p className="text-base font-extrabold text-white font-mono">{successData.rowCount}</p>
              </div>
              <div className="p-3 bg-[#000000] border border-[#141b2d] rounded-xl text-center">
                <p className="text-[10px] text-zinc-400 uppercase font-mono">Gasto Auditado</p>
                <p className="text-base font-extrabold text-emerald-400 font-mono">{formatBRL(successData.totalSpend)}</p>
              </div>
              <div className="p-3 bg-[#000000] border border-[#141b2d] rounded-xl text-center">
                <p className="text-[10px] text-zinc-400 uppercase font-mono">Colunas Mapeadas</p>
                <p className="text-base font-extrabold text-blue-400 font-mono">{successData.mappedColumns}</p>
              </div>
            </div>

            <button
              id="confirm-import-btn"
              onClick={handleConfirmSuccess}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2"
            >
              <BarChart3 className="w-4 h-4" />
              <span>Ver Dashboard e Análise Completa</span>
            </button>
          </div>
        )}

        {/* ERROR STATE */}
        {step === 'ERROR' && errorDetails && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl space-y-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white uppercase">{errorDetails.title}</h4>
                <p className="text-xs text-rose-300 leading-relaxed">{errorDetails.desc}</p>
              </div>
            </div>

            {errorDetails.tips && errorDetails.tips.length > 0 && (
              <div className="p-3 bg-[#000000] border border-rose-500/20 rounded-xl space-y-1 text-[11px] text-zinc-300">
                <p className="font-semibold text-rose-400">Como resolver:</p>
                <ul className="list-disc list-inside space-y-0.5 text-zinc-400">
                  {errorDetails.tips.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            <button
              onClick={() => setStep('IDLE')}
              className="w-full py-2 bg-[#000000] hover:bg-[#0a0f1d] border border-rose-500/30 text-rose-300 hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              Tentar Selecionar Outro Arquivo
            </button>
          </div>
        )}

        {/* Drag & Drop Area (Shown when IDLE) */}
        {step === 'IDLE' && (
          <div
            id="drop-zone-container"
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
              isDragging 
                ? 'border-blue-500 bg-blue-500/10' 
                : 'border-[#141b2d] hover:border-blue-500/50 bg-[#000000]'
            }`}
            onClick={() => {
              const el = document.getElementById('file-upload-input');
              if (el) el.click();
            }}
          >
            <input
              id="file-upload-input"
              type="file"
              accept=".csv, .xlsx, .xls"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFile(e.target.files[0]);
                }
              }}
            />

            <div className="space-y-3">
              <div className="p-3 bg-[#050811] border border-blue-500/20 rounded-full inline-block text-blue-400">
                <Upload className="w-5 h-5" />
              </div>

              <div>
                <p className="text-xs font-bold text-white uppercase tracking-tight">
                  Arraste seu arquivo CSV ou XLSX aqui
                </p>
                <p className="text-[11px] text-zinc-500 mt-1 font-medium">
                  ou clique para selecionar do seu computador
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 text-[10px] text-zinc-400 font-mono pt-2">
                <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded">CSV</span>
                <span className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded">XLSX</span>
                <span className="flex items-center gap-1 text-emerald-400">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Detecção de Delimitador & BOM</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-[#141b2d]">
          <button
            id="download-sample-csv-btn"
            onClick={downloadSampleCsv}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-blue-400 font-mono cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar CSV modelo</span>
          </button>

          <button
            onClick={handleClose}
            className="w-full sm:w-auto px-4 py-2 bg-[#000000] hover:bg-[#0a0f1d] border border-[#141b2d] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
}


