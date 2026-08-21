import { 
  MonthlyHistoricalItemMeta, 
  MonthlyAnalysisHistoryRecord 
} from '../types';
import { sortHistoriesChronologically } from './periodDetector';

export { sortHistoriesChronologically };

const LOCAL_STORAGE_KEY = 'hubfive_monthly_history_cache';

// Helper to manage local fallback cache
function getLocalCache(): MonthlyAnalysisHistoryRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

function saveLocalCache(records: MonthlyAnalysisHistoryRecord[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.warn('LocalStorage quota or unavailable:', err);
  }
}

/**
 * Lists all stored monthly histories (lightweight metadata).
 */
export async function fetchMonthlyHistories(): Promise<MonthlyHistoricalItemMeta[]> {
  try {
    const res = await fetch('/api/history');
    if (res.ok) {
      const data = await res.json();
      return sortHistoriesChronologically<MonthlyHistoricalItemMeta>(data.histories || []);
    }
  } catch (err) {
    console.warn('Falha ao conectar com endpoint /api/history. Usando cache local:', err);
  }

  // Local fallback
  const local = getLocalCache();
  const mapped = local.map(r => ({
    id: r.id,
    workspace_or_owner_id: r.workspace_or_owner_id,
    month: r.month,
    year: r.year,
    month_label: r.month_label,
    period_start: r.period_start,
    period_end: r.period_end,
    timezone: r.timezone,
    coverage_status: r.coverage_status,
    period_detection_source: r.period_detection_source,
    original_file_name: r.original_file_name,
    file_type: r.file_type,
    file_checksum: r.file_checksum,
    imported_at: r.imported_at,
    processing_status: r.processing_status,
    data_quality_status: r.data_quality_status,
    spend: r.summarySnapshot?.spend ?? 0,
    impressions: r.summarySnapshot?.impressions ?? 0,
    clicks: r.summarySnapshot?.link_clicks ?? 0,
    conversions: (r.summarySnapshot?.purchases ?? 0) + (r.summarySnapshot?.leads ?? 0),
    roas: r.summarySnapshot?.roas ?? 0,
    rowCount: r.normalizedRows?.length ?? 0,
    healthScoreNumber: r.healthScoreSnapshot?.overallScore ?? 0,
    created_at: r.created_at,
    updated_at: r.updated_at
  }));

  return sortHistoriesChronologically<MonthlyHistoricalItemMeta>(mapped);
}

/**
 * Fetches the complete monthly record including dataset and analysis snapshots.
 */
export async function fetchMonthlyHistoryById(id: string): Promise<MonthlyAnalysisHistoryRecord | null> {
  try {
    const res = await fetch(`/api/history/${id}`);
    if (res.ok) {
      const data = await res.json();
      return data.history || null;
    }
  } catch (err) {
    console.warn('Falha ao buscar histórico do servidor:', err);
  }

  // Local fallback
  const local = getLocalCache();
  return local.find(r => r.id === id) || null;
}

export interface SaveHistoryResponse {
  success: boolean;
  history?: MonthlyAnalysisHistoryRecord;
  error?: 'DUPLICATE_FILE' | 'MONTH_ALREADY_EXISTS' | 'SERVER_ERROR' | string;
  message?: string;
  existingId?: string;
  existingLabel?: string;
}

/**
 * Saves a new monthly analysis history.
 */
export async function saveMonthlyHistory(
  record: MonthlyAnalysisHistoryRecord, 
  replaceExisting: boolean = false
): Promise<SaveHistoryResponse> {
  try {
    const res = await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...record, replaceExisting })
    });

    if (res.status === 409) {
      const errData = await res.json();
      return {
        success: false,
        error: errData.error,
        message: errData.message,
        existingId: errData.existingId,
        existingLabel: errData.existingLabel
      };
    }

    if (res.ok) {
      const data = await res.json();
      // Sync local cache
      const local = getLocalCache().filter(r => r.id !== data.history.id && !(r.year === record.year && r.month === record.month));
      saveLocalCache([data.history, ...local]);
      return { success: true, history: data.history };
    }
  } catch (err) {
    console.warn('Erro na requisição ao servidor:', err);
  }

  // Fallback save to local storage
  const local = getLocalCache();
  const existingIdx = local.findIndex(r => r.year === record.year && r.month === record.month);
  if (existingIdx !== -1 && !replaceExisting) {
    return {
      success: false,
      error: 'MONTH_ALREADY_EXISTS',
      message: `Já existe uma análise salva para ${local[existingIdx].month_label}.`,
      existingId: local[existingIdx].id
    };
  }

  let updated: MonthlyAnalysisHistoryRecord[];
  if (existingIdx !== -1 && replaceExisting) {
    updated = [...local];
    updated[existingIdx] = record;
  } else {
    updated = [record, ...local];
  }
  saveLocalCache(updated);

  return { success: true, history: record };
}

/**
 * Deletes a monthly history by ID.
 */
export async function deleteMonthlyHistory(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/history/${id}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      const local = getLocalCache().filter(r => r.id !== id);
      saveLocalCache(local);
      return true;
    }
  } catch (err) {
    console.warn('Erro ao deletar no servidor:', err);
  }

  // Local fallback
  const local = getLocalCache().filter(r => r.id !== id);
  saveLocalCache(local);
  return true;
}
