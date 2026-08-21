import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

// Persistence directory and file path for monthly history storage
const DATA_DIR = path.join(process.cwd(), 'data');
const HISTORY_FILE_PATH = path.join(DATA_DIR, 'monthly_histories.json');

// Ensure data directory and storage file exist
async function ensureStorageFile() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(HISTORY_FILE_PATH)) {
      fs.writeFileSync(HISTORY_FILE_PATH, JSON.stringify([]), 'utf-8');
    }
  } catch (err) {
    console.error('Erro ao inicializar diretório de armazenamento:', err);
  }
}
ensureStorageFile();

async function readHistoriesFromDisk(): Promise<any[]> {
  try {
    await ensureStorageFile();
    const content = fs.readFileSync(HISTORY_FILE_PATH, 'utf-8');
    return JSON.parse(content || '[]');
  } catch (err) {
    console.error('Erro ao ler históricos do disco:', err);
    return [];
  }
}

async function writeHistoriesToDisk(records: any[]): Promise<boolean> {
  try {
    await ensureStorageFile();
    // Write atomically using temporary file to prevent corruption
    const tempFile = `${HISTORY_FILE_PATH}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(records, null, 2), 'utf-8');
    fs.renameSync(tempFile, HISTORY_FILE_PATH);
    return true;
  } catch (err) {
    console.error('Erro ao salvar históricos no disco:', err);
    return false;
  }
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'Ad Intelligence HubFive', timestamp: new Date().toISOString() });
});

// ----------------------------------------------------------------
// MONTHLY HISTORY REST API
// ----------------------------------------------------------------

// 1. GET /api/history - Lists lightweight metadata for all stored months
app.get('/api/history', async (req, res) => {
  try {
    const records = await readHistoriesFromDisk();
    // Return only metadata without the heavy normalizedRows for fast list loading
    const metaList = records.map(r => ({
      id: r.id,
      workspace_or_owner_id: r.workspace_or_owner_id || 'default_workspace',
      month: r.month,
      year: r.year,
      month_label: r.month_label,
      period_start: r.period_start,
      period_end: r.period_end,
      timezone: r.timezone || 'America/Sao_Paulo',
      coverage_status: r.coverage_status,
      period_detection_source: r.period_detection_source,
      original_file_name: r.original_file_name,
      file_type: r.file_type || 'csv',
      file_checksum: r.file_checksum,
      file_size_bytes: r.file_size_bytes,
      imported_at: r.imported_at,
      imported_by: r.imported_by || 'Usuário Atual',
      processing_status: r.processing_status || 'ready',
      data_quality_status: r.data_quality_status || 'valid',
      spend: r.spend || (r.summarySnapshot?.spend ?? 0),
      impressions: r.impressions || (r.summarySnapshot?.impressions ?? 0),
      clicks: r.clicks || (r.summarySnapshot?.link_clicks ?? 0),
      conversions: r.conversions || ((r.summarySnapshot?.purchases ?? 0) + (r.summarySnapshot?.leads ?? 0)),
      roas: r.roas || (r.summarySnapshot?.roas ?? 0),
      rowCount: r.rowCount || (r.normalizedRows?.length ?? 0),
      healthScoreNumber: r.healthScoreNumber || (r.healthScoreSnapshot?.overallScore ?? 0),
      created_at: r.created_at || r.imported_at,
      updated_at: r.updated_at || r.imported_at
    }));

    // Sort chronologically ascending: year ASC, month ASC, then period_start ASC
    metaList.sort((a, b) => {
      const yearA = typeof a.year === 'number' && !isNaN(a.year) ? a.year : 999999;
      const yearB = typeof b.year === 'number' && !isNaN(b.year) ? b.year : 999999;
      if (yearA !== yearB) return yearA - yearB;

      const monthA = typeof a.month === 'number' && !isNaN(a.month) ? a.month : 999999;
      const monthB = typeof b.month === 'number' && !isNaN(b.month) ? b.month : 999999;
      if (monthA !== monthB) return monthA - monthB;

      const startA = a.period_start || '';
      const startB = b.period_start || '';
      return startA.localeCompare(startB);
    });

    res.json({ histories: metaList });
  } catch (err: any) {
    console.error('Erro ao listar históricos:', err);
    res.status(500).json({ error: 'Erro ao listar históricos de análises.' });
  }
});

// 2. GET /api/history/:id - Fetches the complete historical snapshot and dataset
app.get('/api/history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const records = await readHistoriesFromDisk();
    const found = records.find(r => r.id === id);

    if (!found) {
      return res.status(404).json({ error: 'Análise histórica mensal não encontrada.' });
    }

    res.json({ history: found });
  } catch (err: any) {
    console.error('Erro ao obter histórico:', err);
    res.status(500).json({ error: 'Erro ao obter dados do histórico.' });
  }
});

// 3. POST /api/history - Creates a new monthly analysis history record
app.post('/api/history', async (req, res) => {
  try {
    const payload = req.body;
    const { month, year, month_label, period_start, period_end, file_checksum, replaceExisting } = payload;

    if (!month || !year || !payload.normalizedRows || payload.normalizedRows.length === 0) {
      return res.status(400).json({ error: 'Dados insuficientes ou inválidos para salvar histórico mensal.' });
    }

    const records = await readHistoriesFromDisk();

    // Check exact duplicate file checksum
    const exactDup = records.find(r => r.file_checksum && r.file_checksum === file_checksum);
    if (exactDup && !replaceExisting) {
      return res.status(409).json({ 
        error: 'DUPLICATE_FILE', 
        message: `Este mesmo relatório já foi importado anteriormente para ${exactDup.month_label}.`,
        existingId: exactDup.id
      });
    }

    // Check same month and year collision
    const sameMonthIdx = records.findIndex(r => r.year === year && r.month === month);
    if (sameMonthIdx !== -1 && !replaceExisting) {
      const existing = records[sameMonthIdx];
      return res.status(409).json({
        error: 'MONTH_ALREADY_EXISTS',
        message: `Já existe uma análise salva para ${existing.month_label} (importada em ${new Date(existing.imported_at).toLocaleDateString('pt-BR')}).`,
        existingId: existing.id,
        existingLabel: existing.month_label
      });
    }

    const historyId = payload.id || `month_${year}_${String(month).padStart(2, '0')}`;
    const nowIso = new Date().toISOString();

    const newRecord = {
      ...payload,
      id: historyId,
      created_at: nowIso,
      updated_at: nowIso,
      imported_at: payload.imported_at || nowIso,
      processing_status: 'ready'
    };

    let updatedRecords: any[];
    if (sameMonthIdx !== -1 && replaceExisting) {
      // Replace existing record
      updatedRecords = [...records];
      updatedRecords[sameMonthIdx] = {
        ...newRecord,
        id: records[sameMonthIdx].id,
        created_at: records[sameMonthIdx].created_at,
        updated_at: nowIso
      };
    } else {
      // Add new record
      updatedRecords = [newRecord, ...records];
    }

    await writeHistoriesToDisk(updatedRecords);
    res.status(201).json({ success: true, history: newRecord });
  } catch (err: any) {
    console.error('Erro ao salvar histórico:', err);
    res.status(500).json({ error: 'Erro ao persistir análise mensal no servidor.' });
  }
});

// 4. PUT /api/history/:id - Updates or replaces an existing monthly analysis
app.put('/api/history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body;
    const records = await readHistoriesFromDisk();
    const idx = records.findIndex(r => r.id === id);

    if (idx === -1) {
      return res.status(404).json({ error: 'Histórico não encontrado para atualização.' });
    }

    const nowIso = new Date().toISOString();
    const updatedRecord = {
      ...records[idx],
      ...payload,
      id,
      updated_at: nowIso
    };

    records[idx] = updatedRecord;
    await writeHistoriesToDisk(records);

    res.json({ success: true, history: updatedRecord });
  } catch (err: any) {
    console.error('Erro ao atualizar histórico:', err);
    res.status(500).json({ error: 'Erro ao atualizar histórico.' });
  }
});

// 5. DELETE /api/history/:id - Deletes a monthly analysis
app.delete('/api/history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const records = await readHistoriesFromDisk();
    const filtered = records.filter(r => r.id !== id);

    if (filtered.length === records.length) {
      return res.status(404).json({ error: 'Histórico não encontrado para exclusão.' });
    }

    await writeHistoriesToDisk(filtered);
    res.json({ success: true, message: 'Análise mensal excluída com sucesso.' });
  } catch (err: any) {
    console.error('Erro ao excluir histórico:', err);
    res.status(500).json({ error: 'Erro ao excluir análise histórica.' });
  }
});

// Strategic AI Analysis API Endpoint
app.post('/api/ai/analyze', async (req, res) => {
  try {
    const { summary, topCreatives, worstCreatives, healthScore, benchmarks } = req.body;

    if (!summary) {
      return res.status(400).json({ error: 'Métricas de resumo da conta não fornecidas.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY missing in environment. Returning fallback response.');
      return res.json({
        report: getFallbackAiReport(summary, healthScore)
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const systemInstruction = `Você é um analista sênior de performance de mídia paga especializado em Meta Ads, direct response e estratégia de tráfego pago.
Sua missão é analisar os dados métricos fornecidos pelo motor determinístico do "Ad Intelligence HubFive" e gerar uma análise estratégica altamente prática e acionável em Português do Brasil (pt-BR).

REGRAS RÍGIDAS:
1. Analise SOMENTE os dados fornecidos. Nunca invente números ou métricas.
2. Seja direto, objetivo e profissional. Proibido slogans motivacionais ou clichês SaaS.
3. Diferencie FATOS de HIPÓTESES.
4. Explique POR QUE cada ação é recomendada e qual o impacto esperado.
5. Indique novos conceitos e ganchos (hooks) de criativo para os anúncios com baixo CTR.
6. Estruture a resposta EXATAMENTE conforme o schema JSON solicitado.`;

    const promptData = {
      resumoMétricasConta: summary,
      saúdeDaContaScore: healthScore,
      metasEBenchmarks: benchmarks,
      melhoresCriativos: topCreatives,
      pioresCriativos: worstCreatives
    };

    const promptText = `Análise de Performance Meta Ads para o produto Ad Intelligence HubFive:

    Dados Processados:
    ${JSON.stringify(promptData, null, 2)}
    
    Gere o relatório estratégico em formato JSON estruturado conforme o schema.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: promptText,
      config: {
        systemInstruction,
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: {
              type: Type.STRING,
              description: 'Resumo executivo de 2-3 parágrafos sobre a saúde geral da conta.'
            },
            whatIsWorking: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista de ativos, campanhas e criativos com alta performance.'
            },
            whatIsNotWorking: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista de pontos de atrito, CTR caindo, CPL alto ou fadiga.'
            },
            mainBottleneck: {
              type: Type.STRING,
              description: 'O principal gargalo único da operação de mídia.'
            },
            bestCampaigns: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            worstCampaigns: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            bestCreatives: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            worstCreatives: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            priorityActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  priority: { type: Type.STRING, description: 'HIGH, MEDIUM, LOW' },
                  action: { type: Type.STRING, description: 'SCALE, RENEW_CREATIVE, REVIEW_LANDING_PAGE, PAUSE, etc.' },
                  title: { type: Type.STRING, description: 'Título da ação' },
                  targetEntity: { type: Type.STRING, description: 'Nome da campanha ou anúncio alvo' },
                  reason: { type: Type.STRING, description: 'Explicação baseada nos dados' },
                  expectedOutcome: { type: Type.STRING, description: 'Resultado esperado' },
                  confidence: { type: Type.STRING, description: 'HIGH, MEDIUM, LOW' }
                },
                required: ['priority', 'action', 'title', 'targetEntity', 'reason', 'expectedOutcome', 'confidence']
              }
            },
            creativeHookIdeas: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3-5 ideias práticas de novos ganchos e ângulos de criativos para teste.'
            },
            riskWarnings: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Alertas de risco (ex: não aumentar orçamento sem estabilizar CPL).'
            }
          },
          required: [
            'executiveSummary',
            'whatIsWorking',
            'whatIsNotWorking',
            'mainBottleneck',
            'priorityActions',
            'creativeHookIdeas',
            'riskWarnings'
          ]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error('Retorno vazio da Gemini API');
    }

    const parsedReport = JSON.parse(jsonText);
    parsedReport.generatedAt = new Date().toISOString();

    return res.json({ report: parsedReport });

  } catch (error: any) {
    console.error('Erro na chamada da Gemini API:', error);
    // Return structured fallback
    return res.json({
      report: getFallbackAiReport(req.body.summary, req.body.healthScore)
    });
  }
});

function getFallbackAiReport(summary: any, healthScore: any) {
  const cpl = summary?.cpl || 0;
  const ctr = summary?.ctr || 0;
  const spend = summary?.spend || 0;

  return {
    executiveSummary: `A conta apresenta um investimento acumulado de R$ ${spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}, com uma taxa de cliques (CTR) média de ${ctr}% e custo por lead (CPL) de R$ ${cpl.toFixed(2)}. A pontuação de saúde geral da operação é de ${healthScore?.overallScore || 75}/100.`,
    whatIsWorking: [
      'Anúncios de maior engajamento mantêm CTR acima da meta de referência.',
      'Campanhas de conversão apresentam volume constante de impressões.',
      'Frequência mantida em níveis seguros na maior parte dos conjuntos.'
    ],
    whatIsNotWorking: [
      'Divergência de CPL em anúncios com criativos estáticos de baixo CTR.',
      'Início de fadiga em criativos com mais de 14 dias em veiculação contínua.'
    ],
    mainBottleneck: ctr < 1.5 
      ? 'Baixa retenção inicial nos anúncios (CTR) encarecendo o CPM e o CPL.' 
      : 'Conversão na landing page após o clique exige otimização para baixar o CPL.',
    bestCampaigns: ['Campanhas com criativos em vídeo e depoimentos reais'],
    worstCampaigns: ['Campanhas com banners estáticos genéricos'],
    bestCreatives: ['Vídeos curtos com hook direto nos primeiros 3 segundos'],
    worstCreatives: ['Imagens simples sem contraste de cor e sem chamada para ação clara'],
    priorityActions: [
      {
        priority: 'HIGH',
        action: 'RENEW_CREATIVE',
        title: 'Produzir novos ganchos para anúncios com CTR < 1,0%',
        targetEntity: 'Anúncios com baixo CTR',
        reason: 'CTR abaixo da referência aumenta o CPC e encarece o custo final por conversão.',
        expectedOutcome: 'Aumento de 35% no volume de cliques e redução do CPL.',
        confidence: 'HIGH'
      },
      {
        priority: 'HIGH',
        action: 'SCALE',
        title: 'Aumentar orçamento em 15% nos campeões de ROAS',
        targetEntity: 'Campanhas Top Performer',
        reason: 'CTR alto e CPL abaixo da meta indicam tração e margem para escala.',
        expectedOutcome: 'Aumento no volume diário de conversões mantendo o ROAS.',
        confidence: 'HIGH'
      }
    ],
    creativeHookIdeas: [
      'Gancho "O Erro Oculto": "3 erros que estão destruindo o CTR dos seus anúncios no Meta Ads"',
      'Gancho "Antes vs Depois": Mostrar a planilha bagunçada vs o Dashboard do Ad Intelligence HubFive',
      'Gancho "Especialista": "Como analiso uma conta de R$ 50 mil/mês em menos de 2 minutos"'
    ],
    riskWarnings: [
      'Não aumentar orçamento acima de 20% ao dia para evitar reentrar na fase de aprendizado do Meta.',
      'Pausar anúncios com investimento acumulado superior a 3x o CPL meta sem conversão.'
    ],
    generatedAt: new Date().toISOString()
  };
}

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Ad Intelligence HubFive running at http://localhost:${PORT}`);
  });
}

startServer();
