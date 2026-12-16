import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
}

export type CanonicalColumn =
  | 'serialNumber'
  | 'name'
  | 'registerNumber'
  | 'rollNumber'
  | 'department'
  | 'year'
  | 'semester'
  | 'section'
  | 'email'
  | 'ignore';

export interface ParsedImportData {
  headers: string[];
  rows: string[][];
  suggestedMapping: Record<number, CanonicalColumn>;
  sourceType: 'excel' | 'csv' | 'pdf' | 'word' | 'paste';
  requiresManualVerification: boolean;
}

const COLUMN_SYNONYMS: Record<Exclude<CanonicalColumn, 'ignore'>, string[]> = {
  serialNumber: ['s.no', 'sno', 'sl.no', 'sl no', 'serial', 'serial number', '#'],
  name: ['student name', 'name', 'full name', 'candidate name', 'student'],
  registerNumber: ['register number', 'register no', 'reg no', 'reg.no', 'regno', 'registration number', 'usn', 'id'],
  rollNumber: ['roll number', 'roll no', 'rollno', 'roll'],
  department: ['department', 'dept', 'branch', 'programme', 'program'],
  year: ['year', 'yr', 'study year'],
  semester: ['semester', 'sem'],
  section: ['section', 'sec', 'batch'],
  email: ['email', 'email address', 'mail', 'e-mail', 'institutional email'],
};

export function detectColumnMapping(headers: string[]): Record<number, CanonicalColumn> {
  const mapping: Record<number, CanonicalColumn> = {};
  const used = new Set<CanonicalColumn>();

  headers.forEach((header, idx) => {
    const norm = header.trim().toLowerCase().replace(/[_-]+/g, ' ');
    let matched: CanonicalColumn = 'ignore';
    for (const [key, synonyms] of Object.entries(COLUMN_SYNONYMS)) {
      const col = key as Exclude<CanonicalColumn, 'ignore'>;
      if (used.has(col)) continue;
      if (synonyms.some((s) => norm === s || norm.includes(s))) {
        matched = col;
        used.add(col);
        break;
      }
    }
    mapping[idx] = matched;
  });

  return mapping;
}

export function parsePastedText(text: string): ParsedImportData {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      headers: [],
      rows: [],
      suggestedMapping: {},
      sourceType: 'paste',
      requiresManualVerification: false,
    };
  }

  const delimiter = lines[0].includes('\t') ? '\t' : lines[0].includes(',') ? ',' : /\s{2,}/;
  const grid = lines.map((line) =>
    (typeof delimiter === 'string' ? line.split(delimiter) : line.split(delimiter)).map((c) => c.trim())
  );

  const firstRow = grid[0];
  const looksLikeHeader = firstRow.some((cell) =>
    /name|reg|roll|dept|email|serial|s\.no|section/i.test(cell)
  );

  const headers = looksLikeHeader
    ? firstRow
    : firstRow.map((_, idx) => `Column ${idx + 1}`);
  const rows = looksLikeHeader ? grid.slice(1) : grid;

  return {
    headers,
    rows,
    suggestedMapping: detectColumnMapping(headers),
    sourceType: 'paste',
    requiresManualVerification: false,
  };
}

export async function parseImportFile(file: File): Promise<ParsedImportData> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawGrid = XLSX.utils.sheet_to_json<(string | number)[]>(firstSheet, { header: 1 });
    const cleanGrid = rawGrid
      .map((r) => r.map((c) => String(c ?? '').trim()))
      .filter((r) => r.some((cell) => cell.length > 0));

    const headers = cleanGrid[0] || [];
    const rows = cleanGrid.slice(1);
    return {
      headers,
      rows,
      suggestedMapping: detectColumnMapping(headers),
      sourceType: ext === 'csv' ? 'csv' : 'excel',
      requiresManualVerification: false,
    };
  }

  if (ext === 'docx') {
    const buffer = await file.arrayBuffer();
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlResult.value, 'text/html');
    const tables = doc.querySelectorAll('table');
    if (tables.length > 0) {
      const trs = Array.from(tables[0].querySelectorAll('tr'));
      const grid = trs
        .map((tr) =>
          Array.from(tr.querySelectorAll('th, td')).map((td) => (td.textContent || '').trim())
        )
        .filter((r) => r.some(Boolean));
      const headers = grid[0] || [];
      const rows = grid.slice(1);
      return {
        headers,
        rows,
        suggestedMapping: detectColumnMapping(headers),
        sourceType: 'word',
        requiresManualVerification: true,
      };
    }
    const textResult = await mammoth.extractRawText({ arrayBuffer: buffer });
    const parsed = parsePastedText(textResult.value);
    return { ...parsed, sourceType: 'word', requiresManualVerification: true };
  }

  if (ext === 'pdf') {
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const lines: string[] = [];
    for (let pageNo = 1; pageNo <= Math.min(pdf.numPages, 20); pageNo += 1) {
      const page = await pdf.getPage(pageNo);
      const textContent = await page.getTextContent();
      const rowMap = new Map<number, { x: number; text: string }[]>();
      for (const item of textContent.items as Array<{ str: string; transform: number[] }>) {
        if (!item.str || !item.str.trim()) continue;
        const y = Math.round(item.transform[5] / 5) * 5;
        const x = item.transform[4];
        const bucket = rowMap.get(y) || [];
        bucket.push({ x, text: item.str.trim() });
        rowMap.set(y, bucket);
      }
      const sortedYs = Array.from(rowMap.keys()).sort((a, b) => b - a);
      for (const y of sortedYs) {
        const items = (rowMap.get(y) || []).sort((a, b) => a.x - b.x);
        lines.push(items.map((i) => i.text).join('\t'));
      }
    }
    const parsed = parsePastedText(lines.join('\n'));
    return {
      ...parsed,
      sourceType: 'pdf',
      requiresManualVerification: true,
    };
  }

  throw new Error(`Unsupported file format ".${ext}". Please upload Excel, CSV, Word (.docx), or PDF.`);
}

export interface ValidatedStudentImportRow {
  rowIndex: number;
  serialNumber: string;
  name: string;
  registerNumber: string;
  rollNumber: string;
  department: string;
  year: string;
  semester: string;
  section: string;
  email: string;
  errors: string[];
  isDuplicate: boolean;
}

export function validateImportRows(
  rows: string[][],
  mapping: Record<number, CanonicalColumn>,
  existingRegisterNumbers: Set<string>,
  autoAssignIds: boolean,
  idPrefix: string
): ValidatedStudentImportRow[] {
  const seenRegs = new Set<string>();
  let seq = 1;

  return rows.map((row, index) => {
    const rec: Record<CanonicalColumn, string> = {
      serialNumber: '',
      name: '',
      registerNumber: '',
      rollNumber: '',
      department: '',
      year: '',
      semester: '',
      section: '',
      email: '',
      ignore: '',
    };

    Object.entries(mapping).forEach(([colIdxStr, target]) => {
      if (target !== 'ignore') {
        rec[target] = (row[Number(colIdxStr)] || '').trim();
      }
    });

    if (!rec.registerNumber && autoAssignIds) {
      rec.registerNumber = `${idPrefix}${String(seq).padStart(3, '0')}`;
      seq += 1;
    }

    const errors: string[] = [];
    if (!rec.name) errors.push('Missing student name');
    if (!rec.registerNumber) errors.push('Missing register number');
    if (rec.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email)) {
      errors.push('Invalid email address');
    }

    const regUpper = rec.registerNumber.toUpperCase();
    const isDuplicate =
      regUpper.length > 0 && (existingRegisterNumbers.has(regUpper) || seenRegs.has(regUpper));
    if (isDuplicate) {
      errors.push('Duplicate register number');
    }
    if (regUpper) seenRegs.add(regUpper);

    return {
      rowIndex: index + 1,
      serialNumber: rec.serialNumber || String(index + 1),
      name: rec.name,
      registerNumber: rec.registerNumber,
      rollNumber: rec.rollNumber,
      department: rec.department,
      year: rec.year,
      semester: rec.semester,
      section: rec.section,
      email: rec.email,
      errors,
      isDuplicate,
    };
  });
}
