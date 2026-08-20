/**
 * FINANCIAL PARSER & NUMBER NORMALIZER FOR META ADS CSV REPORTS
 * Strictly adheres to the META_ADS_CSV_DATA_INTEGRITY_ENGINE spec.
 */

export interface ParsedFinancialResult {
  rawValue: any;
  parsedNumber: number;
  cents: number;
  currencySymbol: string;
  currencyCode: string;
  detectedFormat: string;
  isNegative: boolean;
  isValid: boolean;
}

/**
 * Robustly parses financial values from Meta Ads CSV exports.
 * Handled formats include:
 * - R$ 1.234,56 / R$ 1234,56 / 1.234,56 / 1234,56 (PT-BR standard)
 * - $1,234.56 / 1,234.56 / 1234.56 (EN standard)
 * - R$ 1.500 (thousands vs decimal context)
 * - Empty, null, "-", "N/A" -> 0
 */
export function parseFinancialValue(val: any, defaultCurrency = 'BRL'): ParsedFinancialResult {
  if (val === null || val === undefined) {
    return {
      rawValue: val,
      parsedNumber: 0,
      cents: 0,
      currencySymbol: defaultCurrency === 'BRL' ? 'R$' : '$',
      currencyCode: defaultCurrency,
      detectedFormat: 'NULL_OR_UNDEFINED',
      isNegative: false,
      isValid: true
    };
  }

  if (typeof val === 'number') {
    if (isNaN(val) || !isFinite(val)) {
      return {
        rawValue: val,
        parsedNumber: 0,
        cents: 0,
        currencySymbol: 'R$',
        currencyCode: defaultCurrency,
        detectedFormat: 'INVALID_NUMBER',
        isNegative: false,
        isValid: false
      };
    }
    const cents = Math.round(val * 100);
    const parsedNumber = cents / 100;
    return {
      rawValue: val,
      parsedNumber,
      cents,
      currencySymbol: 'R$',
      currencyCode: defaultCurrency,
      detectedFormat: 'NUMERIC',
      isNegative: parsedNumber < 0,
      isValid: true
    };
  }

  let str = String(val).trim();
  if (!str || str === '-' || str === '--' || str === 'N/A' || str === 'null' || str === 'undefined') {
    return {
      rawValue: val,
      parsedNumber: 0,
      cents: 0,
      currencySymbol: 'R$',
      currencyCode: defaultCurrency,
      detectedFormat: 'EMPTY_STRING',
      isNegative: false,
      isValid: true
    };
  }

  // Detect currency symbol
  let currencySymbol = 'R$';
  let currencyCode = defaultCurrency;
  if (str.includes('R$') || str.toUpperCase().includes('BRL')) {
    currencySymbol = 'R$';
    currencyCode = 'BRL';
  } else if (str.includes('$') || str.toUpperCase().includes('USD')) {
    currencySymbol = '$';
    currencyCode = 'USD';
  } else if (str.includes('€') || str.toUpperCase().includes('EUR')) {
    currencySymbol = '€';
    currencyCode = 'EUR';
  }

  // Detect negative format e.g. -R$ 10,00 or (10,00) or -10.00
  let isNegative = false;
  if (str.startsWith('-') || (str.startsWith('(') && str.endsWith(')'))) {
    isNegative = true;
  }

  // Remove currency symbols, parentheses, percent signs, and whitespace
  let cleanStr = str.replace(/[R$€\s%()]/gi, '');
  if (cleanStr.startsWith('-')) {
    cleanStr = cleanStr.substring(1).trim();
  }

  if (!cleanStr) {
    return {
      rawValue: val,
      parsedNumber: 0,
      cents: 0,
      currencySymbol,
      currencyCode,
      detectedFormat: 'NON_NUMERIC_AFTER_CLEANUP',
      isNegative: false,
      isValid: false
    };
  }

  const lastDot = cleanStr.lastIndexOf('.');
  const lastComma = cleanStr.lastIndexOf(',');

  let normalizedStr = cleanStr;
  let detectedFormat = 'STANDARD';

  if (lastDot !== -1 && lastComma !== -1) {
    if (lastComma > lastDot) {
      // PT-BR format: 1.234,56 -> last separator is comma (decimal)
      normalizedStr = cleanStr.replace(/\./g, '').replace(',', '.');
      detectedFormat = 'PT_BR_DOT_THOUSANDS_COMMA_DECIMAL';
    } else {
      // EN format: 1,234.56 -> last separator is dot (decimal)
      normalizedStr = cleanStr.replace(/,/g, '');
      detectedFormat = 'EN_COMMA_THOUSANDS_DOT_DECIMAL';
    }
  } else if (lastComma !== -1) {
    // Only comma present
    const digitsAfterComma = cleanStr.length - lastComma - 1;
    if (digitsAfterComma === 3 && cleanStr.indexOf(',') !== lastComma) {
      // Multiple commas e.g. 1,234,567 -> thousands
      normalizedStr = cleanStr.replace(/,/g, '');
      detectedFormat = 'MULTIPLE_COMMAS_THOUSANDS';
    } else {
      // Single comma: e.g. 1482,73 or 1234,5 -> comma is decimal
      normalizedStr = cleanStr.replace(',', '.');
      detectedFormat = 'COMMA_DECIMAL';
    }
  } else if (lastDot !== -1) {
    // Only dot present
    const digitsAfterDot = cleanStr.length - lastDot - 1;
    if (digitsAfterDot === 3 && lastDot < cleanStr.length - 3 && cleanStr.length > 4) {
      // Single dot with exactly 3 digits e.g. 1.500 -> PT-BR thousands
      // But check if it's part of a larger number.
      // If currency is BRL or symbol is R$, 1.500 is 1500.
      if (currencyCode === 'BRL' || currencySymbol === 'R$') {
        normalizedStr = cleanStr.replace(/\./g, '');
        detectedFormat = 'PT_BR_DOT_THOUSANDS_NO_DECIMAL';
      } else {
        normalizedStr = cleanStr;
        detectedFormat = 'DOT_DECIMAL';
      }
    } else {
      normalizedStr = cleanStr;
      detectedFormat = 'DOT_DECIMAL';
    }
  }

  let num = parseFloat(normalizedStr);
  if (isNaN(num)) {
    return {
      rawValue: val,
      parsedNumber: 0,
      cents: 0,
      currencySymbol,
      currencyCode,
      detectedFormat: 'PARSE_FLOAT_FAILED',
      isNegative: false,
      isValid: false
    };
  }

  if (isNegative) {
    num = -num;
  }

  // Cent precision calculation
  const cents = Math.round(num * 100);
  const parsedNumber = cents / 100;

  return {
    rawValue: val,
    parsedNumber,
    cents,
    currencySymbol,
    currencyCode,
    detectedFormat,
    isNegative,
    isValid: true
  };
}

/**
 * Standard number parser for non-financial metrics (impressions, clicks, etc.)
 */
export function parseIntegerOrDecimal(val: any): number {
  const result = parseFinancialValue(val);
  return result.parsedNumber;
}

/**
 * Formats a numeric value into BRL currency string (e.g. 1482.73 -> "R$ 1.482,73")
 */
export function formatBRL(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

/**
 * Formats integer/decimal metrics in pt-BR locale
 */
export function formatNumberBR(num: number, maxDecimals = 2): string {
  if (isNaN(num) || num === null || num === undefined) return '0';
  return new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: maxDecimals
  }).format(num);
}
