import { 
  PeriodDetectionResult, 
  CoverageStatus, 
  PeriodDetectionSource,
  MetaNormalizedRow 
} from '../types';

export const MONTH_NAMES_PT: Record<number, string> = {
  1: 'Janeiro',
  2: 'Fevereiro',
  3: 'Março',
  4: 'Abril',
  5: 'Maio',
  6: 'Junho',
  7: 'Julho',
  8: 'Agosto',
  9: 'Setembro',
  10: 'Outubro',
  11: 'Novembro',
  12: 'Dezembro'
};

export const MONTH_NAMES_SHORT_PT: Record<number, string> = {
  1: 'Jan', 2: 'Fev', 3: 'Mar', 4: 'Abr', 5: 'Mai', 6: 'Jun',
  7: 'Jul', 8: 'Ago', 9: 'Set', 10: 'Out', 11: 'Nov', 12: 'Dez'
};

/**
 * Returns total days in a specific month of a given year (leap-year aware).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Formats a Date object to YYYY-MM-DD string
 */
export function formatDateISO(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Formats a YYYY-MM-DD or Date to pt-BR DD/MM/YYYY
 */
export function formatDateBR(dateInput: string | Date): string {
  if (!dateInput) return '';
  if (typeof dateInput === 'string') {
    const parts = dateInput.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
  }
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return String(dateInput);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Parses diverse date string formats (PT-BR, ISO, Meta Ads formats, Excel serials) into a valid Date object.
 */
export function parseDateString(rawVal: any): Date | null {
  if (rawVal === undefined || rawVal === null || rawVal === '') return null;

  if (rawVal instanceof Date) {
    return isNaN(rawVal.getTime()) ? null : rawVal;
  }

  // Handle Excel serial date numbers (e.g., 45474 = 2024-07-01)
  if (typeof rawVal === 'number' || (!isNaN(Number(rawVal)) && Number(rawVal) > 30000 && Number(rawVal) < 60000)) {
    const num = Number(rawVal);
    const date = new Date(Math.round((num - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) return date;
  }

  const str = String(rawVal).trim();
  if (!str || str === '-' || str === 'n/a') return null;

  // Format: YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss
  const isoMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return new Date(y, m - 1, d);
    }
  }

  // Format: DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const brMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (brMatch) {
    const d = parseInt(brMatch[1], 10);
    const m = parseInt(brMatch[2], 10);
    const y = parseInt(brMatch[3], 10);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return new Date(y, m - 1, d);
    }
  }

  // General fallback using Date.parse
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() >= 2000 && parsed.getFullYear() <= 2100) {
    return parsed;
  }

  return null;
}

/**
 * Computes a fast, deterministic hash/checksum for file content or row objects.
 */
export function generateDataChecksum(data: Record<string, any>[] | string): string {
  let str = '';
  if (typeof data === 'string') {
    str = data;
  } else {
    // Pick first 50 rows sample and summary length
    str = JSON.stringify({
      len: data.length,
      sample: data.slice(0, 50).map(r => Object.values(r).join('|'))
    });
  }

  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  return `chk_${Math.abs(hash).toString(16)}_${str.length}`;
}

/**
 * Comprehensive period detection engine for Meta Ads monthly reports.
 */
export function detectReportPeriod(
  rawRows: Record<string, any>[],
  normalizedRows?: MetaNormalizedRow[],
  rawContentSample?: string
): PeriodDetectionResult {
  const datesFound: Date[] = [];
  let source: PeriodDetectionSource = 'ROW_DATES';

  // PRIORITY 1: Check date column across rows
  if (normalizedRows && normalizedRows.length > 0) {
    for (const r of normalizedRows) {
      if (r.date) {
        const parsed = parseDateString(r.date);
        if (parsed) datesFound.push(parsed);
      }
    }
  }

  // Check rawRows date headers if not found in normalizedRows
  if (datesFound.length === 0 && rawRows && rawRows.length > 0) {
    const dateHeaders = [
      'date', 'dia', 'data', 'day', 'reporting_starts', 'reporting_ends',
      'início dos relatórios', 'inicio dos relatorios', 'início do relatório',
      'término dos relatórios', 'termino dos relatorios', 'reporting starts', 'reporting ends'
    ];

    for (const row of rawRows) {
      for (const [key, val] of Object.entries(row)) {
        const kLower = key.toLowerCase().trim();
        if (dateHeaders.some(dh => kLower.includes(dh))) {
          const parsed = parseDateString(val);
          if (parsed) datesFound.push(parsed);
        }
      }
    }
  }

  // PRIORITY 3: Inspect raw metadata lines (e.g., Meta Ads CSV footer)
  if (datesFound.length === 0 && rawContentSample) {
    source = 'RAW_METADATA';
    const lines = rawContentSample.split(/\r?\n/);
    for (const line of lines) {
      const lineLower = line.toLowerCase();
      if (
        lineLower.includes('reporting starts') || 
        lineLower.includes('reporting ends') ||
        lineLower.includes('início dos relatórios') ||
        lineLower.includes('término dos relatórios')
      ) {
        // Extract dates using regex
        const matches = line.match(/\b(\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})\b/g);
        if (matches) {
          for (const m of matches) {
            const parsed = parseDateString(m);
            if (parsed) datesFound.push(parsed);
          }
        }
      }
    }
  }

  // Default fallback if no dates were extracted
  if (datesFound.length === 0) {
    const now = new Date();
    // Default to last completed month
    const defaultMonth = now.getMonth() === 0 ? 12 : now.getMonth();
    const defaultYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const daysInM = getDaysInMonth(defaultYear, defaultMonth);
    const startStr = `${defaultYear}-${String(defaultMonth).padStart(2, '0')}-01`;
    const endStr = `${defaultYear}-${String(defaultMonth).padStart(2, '0')}-${String(daysInM).padStart(2, '0')}`;

    return {
      month: defaultMonth,
      year: defaultYear,
      monthLabel: `${MONTH_NAMES_PT[defaultMonth]} de ${defaultYear}`,
      startDate: startStr,
      endDate: endStr,
      coverageStatus: 'manually_confirmed',
      source: 'MANUAL_SELECTION',
      isMultipleMonths: false,
      daysCount: daysInM,
      daysInMonth: daysInM,
      confidence: 'MANUAL',
      message: 'Período não identificado automaticamente no arquivo. Confirme o mês de referência.'
    };
  }

  // Sort dates chronologically
  datesFound.sort((a, b) => a.getTime() - b.getTime());
  const minDate = datesFound[0];
  const maxDate = datesFound[datesFound.length - 1];

  const minYear = minDate.getFullYear();
  const minMonth = minDate.getMonth() + 1;
  const maxYear = maxDate.getFullYear();
  const maxMonth = maxDate.getMonth() + 1;

  // Check if dates span multiple distinct months
  const monthsSet = new Set<string>();
  for (const d of datesFound) {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    monthsSet.add(`${MONTH_NAMES_PT[m]} de ${y}`);
  }

  const isMultipleMonths = (minYear !== maxYear) || (minMonth !== maxMonth);
  const detectedMonthsList = Array.from(monthsSet);

  const targetMonth = minMonth;
  const targetYear = minYear;
  const daysInTargetMonth = getDaysInMonth(targetYear, targetMonth);

  const startDay = minDate.getDate();
  const endDay = maxDate.getDate();

  const startDateStr = formatDateISO(minDate);
  const endDateStr = formatDateISO(maxDate);

  // Compute coverage
  let coverageStatus: CoverageStatus = 'partial_month';
  if (!isMultipleMonths && startDay === 1 && endDay === daysInTargetMonth) {
    coverageStatus = 'complete_month';
  } else if (isMultipleMonths) {
    coverageStatus = 'invalid';
  }

  const daysDifference = Math.round((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  let message = '';
  if (isMultipleMonths) {
    message = `Relatório contém dados de múltiplos meses (${detectedMonthsList.join(', ')}). Exporte relatórios separados para cada mês.`;
  } else if (coverageStatus === 'complete_month') {
    message = `Mês completo identificado: 01/${String(targetMonth).padStart(2, '0')}/${targetYear} a ${daysInTargetMonth}/${String(targetMonth).padStart(2, '0')}/${targetYear}`;
  } else {
    message = `Período parcial identificado: ${formatDateBR(startDateStr)} a ${formatDateBR(endDateStr)} (${daysDifference} dias).`;
  }

  return {
    month: targetMonth,
    year: targetYear,
    monthLabel: `${MONTH_NAMES_PT[targetMonth]} de ${targetYear}`,
    startDate: startDateStr,
    endDate: endDateStr,
    coverageStatus,
    source,
    isMultipleMonths,
    detectedMonthsList,
    daysCount: daysDifference,
    daysInMonth: daysInTargetMonth,
    confidence: datesFound.length >= 2 ? 'HIGH' : 'MEDIUM',
    message
  };
}

/**
 * Centralized, deterministic chronological sorting for monthly histories.
 * Sorts strictly in ascending chronological order:
 *  1. Year ASC (e.g. 2025 before 2026)
 *  2. Month ASC (e.g. 1 = Janeiro, 6 = Junho, 7 = Julho)
 *  3. Fallback: period_start ISO string ASC
 * Invalid/corrupt records are safely placed at the end without crashing or mutating original array.
 */
export function sortHistoriesChronologically<T extends { 
  year?: number | null; 
  month?: number | null; 
  period_start?: string | null;
}>(items: T[]): T[] {
  if (!items || !Array.isArray(items)) return [];

  return [...items].sort((a, b) => {
    const isValidYear = (y: any): y is number => typeof y === 'number' && !isNaN(y) && y > 1900 && y < 3000;
    const isValidMonth = (m: any): m is number => typeof m === 'number' && !isNaN(m) && m >= 1 && m <= 12;

    const aValidY = isValidYear(a.year);
    const bValidY = isValidYear(b.year);
    const aValidM = isValidMonth(a.month);
    const bValidM = isValidMonth(b.month);

    // If both have valid year & month, use numerical year * 100 + month
    if (aValidY && aValidM && bValidY && bValidM) {
      const keyA = (a.year as number) * 100 + (a.month as number);
      const keyB = (b.year as number) * 100 + (b.month as number);
      if (keyA !== keyB) return keyA - keyB;

      // Fallback tie-breaker: period_start
      const startA = a.period_start || '';
      const startB = b.period_start || '';
      return startA.localeCompare(startB);
    }

    // Try fallback to period_start if year/month is incomplete
    const parseStartYearMonth = (item: T) => {
      if (item.period_start && typeof item.period_start === 'string') {
        const parts = item.period_start.split('-');
        if (parts.length >= 2) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          if (isValidYear(y) && isValidMonth(m)) {
            return y * 100 + m;
          }
        }
      }
      return null;
    };

    const keyFallbackA = aValidY && aValidM ? (a.year as number) * 100 + (a.month as number) : parseStartYearMonth(a);
    const keyFallbackB = bValidY && bValidM ? (b.year as number) * 100 + (b.month as number) : parseStartYearMonth(b);

    if (keyFallbackA !== null && keyFallbackB !== null) {
      if (keyFallbackA !== keyFallbackB) return keyFallbackA - keyFallbackB;
      const startA = a.period_start || '';
      const startB = b.period_start || '';
      return startA.localeCompare(startB);
    }

    // Valid records come before invalid records
    if (keyFallbackA !== null && keyFallbackB === null) return -1;
    if (keyFallbackA === null && keyFallbackB !== null) return 1;

    // Both invalid - preserve stable relative order or period_start fallback
    return 0;
  });
}
