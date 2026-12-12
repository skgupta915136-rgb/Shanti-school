import { SCHOOL_CLASSES } from '../data/schoolConstants';
import type { MarksheetInput, MediumType } from '../types/marksheet';
import {
  isValidDob,
  isValidGrNumber,
  normalizeGrNumber,
  normalizeRollNumber,
  validateMarksheetInput,
} from './marksheetLogic';

export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  w: number;
}

export interface PdfImportMetadata {
  className: string;
  division: string;
  academicYear: string;
  examName: string;
  examNameHi: string;
  medium: MediumType;
}

export interface PdfParsedStudentRow {
  rowIndex: number;
  grNumber: string;
  rollNumber: string;
  studentName: string;
  studentNameHi: string;
  dateOfBirth: string;
  subjects: MarksheetInput['subjects'];
  pdfReportedTotal?: number;
  computedTotal: number;
  computedMaxTotal: number;
}

export interface PdfParseResult {
  metadata: PdfImportMetadata;
  rows: PdfParsedStudentRow[];
  hasDobColumn: boolean;
  detectedSubjectHeaders: string[];
  errors: string[];
}

interface TextLine {
  y: number;
  items: PdfTextItem[];
  fullText: string;
}

type ColumnKind = 'roll' | 'gr' | 'name' | 'dob' | 'ignore' | 'subject';

interface TableColumn {
  kind: ColumnKind;
  label: string;
  centerX: number;
}

const SUBJECT_BILINGUAL_MAP: Record<string, { code: string; hi: string }> = {
  hindi: { code: 'HIN', hi: 'हिंदी' },
  english: { code: 'ENG', hi: 'अंग्रेजी' },
  marathi: { code: 'MAR', hi: 'मराठी' },
  mathematics: { code: 'MAT', hi: 'गणित' },
  'mathematics 1': { code: 'MAT1', hi: 'गणित भाग 1' },
  'mathematics 2': { code: 'MAT2', hi: 'गणित भाग 2' },
  'maths 1': { code: 'MAT1', hi: 'गणित भाग 1' },
  'maths 2': { code: 'MAT2', hi: 'गणित भाग 2' },
  maths: { code: 'MAT', hi: 'गणित' },
  math: { code: 'MAT', hi: 'गणित' },
  science: { code: 'SCI', hi: 'विज्ञान' },
  'science 1': { code: 'SCI1', hi: 'विज्ञान भाग 1' },
  'science 2': { code: 'SCI2', hi: 'विज्ञान भाग 2' },
  'science & technology': { code: 'SCI', hi: 'विज्ञान एवं प्रौद्योगिकी' },
  history: { code: 'HIS', hi: 'इतिहास' },
  geography: { code: 'GEO', hi: 'भूगोल' },
  civics: { code: 'CIV', hi: 'नागरिक शास्त्र' },
  'social studies': { code: 'SST', hi: 'सामाजिक विज्ञान' },
  'social science': { code: 'SST', hi: 'सामाजिक विज्ञान' },
  evs: { code: 'EVS', hi: 'पर्यावरण अध्ययन' },
  'environmental studies': { code: 'EVS', hi: 'पर्यावरण अध्ययन' },
  computer: { code: 'COM', hi: 'कंप्यूटर' },
  sanskrit: { code: 'SAN', hi: 'संस्कृत' },
  drawing: { code: 'DRW', hi: 'चित्रकला' },
  pt: { code: 'PT', hi: 'शारीरिक शिक्षा' },
  'physical education': { code: 'PE', hi: 'शारीरिक शिक्षा' },
};

const EXAM_HINDI_MAP: Array<[RegExp, string, string]> = [
  [/annual/i, 'Annual Examination', 'वार्षिक परीक्षा'],
  [/final/i, 'Final Examination', 'वार्षिक परीक्षा'],
  [/first\s*term|sem(?:ester)?\s*1|1st\s*term/i, 'First Term Examination', 'प्रथम सत्र परीक्षा'],
  [/second\s*term|sem(?:ester)?\s*2|2nd\s*term/i, 'Second Term Examination', 'द्वितीय सत्र परीक्षा'],
  [/half\s*yearly/i, 'Half Yearly Examination', 'अर्धवार्षिक परीक्षा'],
  [/unit\s*test\s*1/i, 'Unit Test 1', 'प्रथम इकाई परीक्षा'],
  [/unit\s*test\s*2/i, 'Unit Test 2', 'द्वितीय इकाई परीक्षा'],
  [/unit\s*test/i, 'Unit Test', 'इकाई परीक्षा'],
  [/prelim/i, 'Preliminary Examination', 'पूर्व-वार्षिक परीक्षा'],
];

function normalizeDashes(text: string): string {
  return text.replace(/[\u2012\u2013\u2014\u2015\u2212]/g, '-');
}

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

function normalizeSubjectKey(name: string): string {
  return name
    .replace(/\(\s*\d+\s*\)/g, '')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function deriveSubjectMeta(
  rawName: string,
  index: number,
  maxMarksMap: Map<string, number>
): {
  subjectCode: string;
  subjectName: string;
  subjectNameHi: string;
  maxMarks: number;
  passingMarks: number;
} {
  const inlineMaxMatch = rawName.match(/\((\d{1,3})\)/);
  const cleanName = rawName.replace(/\(\s*\d+\s*\)/g, '').replace(/\s+/g, ' ').trim();
  const key = normalizeSubjectKey(cleanName);
  const known = SUBJECT_BILINGUAL_MAP[key];

  const mappedMax =
    maxMarksMap.get(key) ??
    (inlineMaxMatch ? Number(inlineMaxMatch[1]) : undefined) ??
    100;
  const maxMarks = Math.max(1, Math.min(200, Math.round(mappedMax)));
  const passingMarks = Math.ceil(maxMarks * 0.35);

  if (known) {
    return {
      subjectCode: known.code,
      subjectName: cleanName,
      subjectNameHi: known.hi,
      maxMarks,
      passingMarks,
    };
  }

  const words = cleanName.split(/\s+/).filter(Boolean);
  const autoCode =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
      : cleanName.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() || `SUB${index + 1}`;

  return {
    subjectCode: autoCode,
    subjectName: cleanName,
    subjectNameHi: cleanName,
    maxMarks,
    passingMarks,
  };
}

/**
 * Splits PDF text items that visually sit side-by-side without whitespace
 * (e.g. "Mathematics 1Mathematics 2", "HistoryGeography", "Roll No.GR No.")
 * and assigns proportional horizontal X-centers to each split token.
 */
function splitMergedHeaderItem(item: PdfTextItem): PdfTextItem[] {
  const raw = item.str.trim();
  if (!raw) return [];

  // Insert boundary between digit/lowercase/% and an uppercase word start
  const parts = raw
    .replace(/([0-9%])([A-Z][a-z])/g, '$1\u0000$2')
    .replace(/([a-z.])([A-Z][a-z])/g, '$1\u0000$2')
    .split('\u0000')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    return [{ ...item, str: raw }];
  }

  const totalChars = parts.reduce((sum, p) => sum + p.length, 0) || 1;
  let cursorX = item.x;
  return parts.map((part) => {
    const partWidth = item.w * (part.length / totalChars);
    const slice: PdfTextItem = {
      str: part,
      x: cursorX,
      y: item.y,
      w: partWidth,
    };
    cursorX += partWidth;
    return slice;
  });
}

function groupPageItemsIntoLines(items: PdfTextItem[]): TextLine[] {
  const filtered = items
    .filter((it) => it.str && it.str.trim().length > 0)
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: TextLine[] = [];
  for (const item of filtered) {
    const existing = lines.find((line) => Math.abs(line.y - item.y) <= 3.5);
    if (existing) {
      existing.items.push(item);
    } else {
      lines.push({ y: item.y, items: [item], fullText: '' });
    }
  }

  for (const line of lines) {
    line.items.sort((a, b) => a.x - b.x);
    line.fullText = line.items.map((it) => it.str.trim()).join(' ').replace(/\s+/g, ' ').trim();
  }

  return lines.sort((a, b) => b.y - a.y);
}

function classifyHeaderColumn(label: string): ColumnKind {
  const clean = label.trim().toLowerCase().replace(/\s+/g, ' ');
  if (/^roll\s*no\.?$|^roll\s*number$|^r\.?\s*no\.?$/.test(clean)) return 'roll';
  if (/^g\.?\s*r\.?(\s*no\.?|\s*number)?$|^reg\.?\s*no\.?$/.test(clean)) return 'gr';
  if (/^(student\s*name|name\s*of\s*student|name)$/.test(clean)) return 'name';
  if (/^(dob|d\.o\.b\.?|date\s*of\s*birth|birth\s*date)$/.test(clean)) return 'dob';
  if (
    /^(total|grand\s*total|%|percent|percentage|result|grade|rank|remarks?|status|division|div\.?|class)$/.test(
      clean
    ) ||
    /^total\s*\//.test(clean)
  ) {
    return 'ignore';
  }
  return 'subject';
}

function isHeaderLine(line: TextLine): boolean {
  const joined = line.fullText.toLowerCase();
  const hasGr = /\bgr\s*(?:no|number)?\b/.test(joined);
  const hasName = /\bstudent\s*name\b|\bname\b/.test(joined);
  return hasGr && hasName;
}

function isFooterOrNonDataLine(text: string): boolean {
  return /^(?:maximum\s*marks|note:|sample\s*\/\s*test|class\s*teacher|exam\s*in-?charge|principal|shanti\s+hindi|page\s+\d+)/i.test(
    text.trim()
  );
}

function parseMaxMarksFromLines(lines: TextLine[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const line of lines) {
    const match = line.fullText.match(/maximum\s*marks\s*[:\-]\s*(.+)$/i);
    if (!match) continue;
    const body = match[1]
      .replace(/\.?\s*grand\s*total.*$/i, '')
      .replace(/\.+\s*$/, '')
      .trim();
    const entries = body.split(/[,;]/);
    for (const entry of entries) {
      const pair = entry.trim().replace(/\.+$/, '').match(/^(.+?)\s+(\d{1,3})$/);
      if (!pair) continue;
      const key = normalizeSubjectKey(pair[1]);
      const val = Number(pair[2]);
      if (key && Number.isFinite(val) && val > 0 && val <= 200) {
        map.set(key, val);
      }
    }
  }
  return map;
}

export function extractMetadataFromLines(lines: TextLine[]): PdfImportMetadata {
  const headerBlob = normalizeDashes(
    lines
      .slice(0, 10)
      .map((l) => l.fullText)
      .join(' | ')
  );

  // Class: e.g. "CLASS 10TH", "Class 9", "Std. 8" -> "Std. 10"
  let className = 'Std. 10';
  const classMatch = headerBlob.match(/\b(?:class|std\.?)\s*(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (classMatch) {
    const num = Number(classMatch[1]);
    const matchedClass = `Std. ${num}`;
    if ((SCHOOL_CLASSES as readonly string[]).includes(matchedClass)) {
      className = matchedClass;
    } else if (num >= 1 && num <= 12) {
      className = matchedClass;
    }
  }

  // Division: e.g. "DIVISION A", "DIV B", "10TH - A"
  let division = 'A';
  const divMatch = headerBlob.match(/\b(?:division|div\.?)\s*[-:]?\s*([A-Za-z0-9]{1,4})\b/i);
  if (divMatch) {
    division = divMatch[1].toUpperCase();
  } else {
    const shortClassDiv = headerBlob.match(/\bclass\s*\d{1,2}(?:st|nd|rd|th)?\s*[- ]\s*([A-D])\b/i);
    if (shortClassDiv) {
      division = shortClassDiv[1].toUpperCase();
    }
  }

  // Academic Year: "ACADEMIC YEAR 2026-2027" or any YYYY-YYYY
  let academicYear = '2026-2027';
  const yearMatch = headerBlob.match(/(\d{4})\s*-\s*(\d{2,4})/);
  if (yearMatch) {
    academicYear = `${yearMatch[1]}-${yearMatch[2]}`;
  }

  // Exam Name
  let examName = 'Annual Examination';
  let examNameHi = 'वार्षिक परीक्षा';
  const segments = headerBlob.split('|').map((s) => s.trim()).filter(Boolean);
  const examSegment = segments.find((seg) =>
    /(?:examination|exam|unit\s*test|term|semester|prelim|annual)/i.test(seg)
  );
  if (examSegment) {
    const matchedKnown = EXAM_HINDI_MAP.find(([regex]) => regex.test(examSegment));
    if (matchedKnown) {
      examName = matchedKnown[1];
      examNameHi = matchedKnown[2];
    } else {
      examName = toTitleCase(examSegment);
      examNameHi = '';
    }
  }

  // Medium
  let medium: MediumType = 'Hindi';
  if (/\bmarathi\s+medium\b/i.test(headerBlob) && !/hindi\s*\/\s*marathi/i.test(headerBlob)) {
    medium = 'Marathi';
  } else if (/\benglish\s+medium\b/i.test(headerBlob)) {
    medium = 'English';
  }

  return {
    className,
    division,
    academicYear,
    examName,
    examNameHi,
    medium,
  };
}

export function normalizePdfDobValue(raw: string): string {
  const cleaned = normalizeDashes(raw).trim();
  if (!cleaned) return '';
  if (isValidDob(cleaned)) return cleaned;

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const dd = dmy[1].padStart(2, '0');
    const mm = dmy[2].padStart(2, '0');
    const yyyy = dmy[3];
    const candidate = `${yyyy}-${mm}-${dd}`;
    return isValidDob(candidate) ? candidate : '';
  }

  // YYYY/MM/DD
  const ymd = cleaned.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (ymd) {
    const candidate = `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
    return isValidDob(candidate) ? candidate : '';
  }

  return '';
}

function buildColumnsFromHeaderLine(headerLine: TextLine): TableColumn[] {
  const splitTokens = headerLine.items.flatMap(splitMergedHeaderItem);
  return splitTokens
    .map((tok) => {
      const label = tok.str.trim();
      return {
        kind: classifyHeaderColumn(label),
        label,
        centerX: tok.x + tok.w / 2,
      };
    })
    .sort((a, b) => a.centerX - b.centerX);
}

function assignLineItemsToColumns(
  line: TextLine,
  columns: TableColumn[]
): Map<number, string> {
  const cellValues = new Map<number, string>();
  if (columns.length === 0) return cellValues;

  for (const item of line.items) {
    const cx = item.x + item.w / 2;
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < columns.length; i += 1) {
      const dist = Math.abs(cx - columns[i].centerX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }

    const prev = cellValues.get(bestIdx);
    cellValues.set(bestIdx, prev ? `${prev} ${item.str.trim()}` : item.str.trim());
  }

  return cellValues;
}

export function parsePdfPagesToMarksheets(pages: PdfTextItem[][]): PdfParseResult {
  const allPageLines = pages.map(groupPageItemsIntoLines);
  const flatLines = allPageLines.flat();

  const metadata = extractMetadataFromLines(flatLines);
  const maxMarksMap = parseMaxMarksFromLines(flatLines);
  const errors: string[] = [];

  let activeColumns: TableColumn[] = [];
  let hasDobColumn = false;
  let detectedSubjectHeaders: string[] = [];
  const rows: PdfParsedStudentRow[] = [];

  for (let pIdx = 0; pIdx < allPageLines.length; pIdx += 1) {
    const pageLines = allPageLines[pIdx];
    const headerIdx = pageLines.findIndex(isHeaderLine);

    let dataStartIdx = 0;
    if (headerIdx !== -1) {
      activeColumns = buildColumnsFromHeaderLine(pageLines[headerIdx]);
      hasDobColumn = hasDobColumn || activeColumns.some((c) => c.kind === 'dob');
      const subjLabels = activeColumns
        .filter((c) => c.kind === 'subject')
        .map((c) => c.label);
      if (subjLabels.length > detectedSubjectHeaders.length) {
        detectedSubjectHeaders = subjLabels;
      }
      dataStartIdx = headerIdx + 1;
    } else if (activeColumns.length === 0) {
      continue;
    }

    for (let lIdx = dataStartIdx; lIdx < pageLines.length; lIdx += 1) {
      const line = pageLines[lIdx];
      if (!line.fullText || isHeaderLine(line)) continue;
      if (isFooterOrNonDataLine(line.fullText)) {
        if (/^maximum\s*marks/i.test(line.fullText)) break;
        continue;
      }

      const cells = assignLineItemsToColumns(line, activeColumns);
      let rollRaw = '';
      let grRaw = '';
      let nameRaw = '';
      let dobRaw = '';
      let reportedTotal: number | undefined;
      const subjects: MarksheetInput['subjects'] = [];

      activeColumns.forEach((col, colIdx) => {
        const val = (cells.get(colIdx) || '').trim();
        if (col.kind === 'roll') {
          rollRaw = val;
        } else if (col.kind === 'gr') {
          grRaw = val;
        } else if (col.kind === 'name') {
          nameRaw = val;
        } else if (col.kind === 'dob') {
          dobRaw = val;
        } else if (col.kind === 'ignore') {
          if (/^total/i.test(col.label) && /^\d+(?:\.\d+)?$/.test(val)) {
            reportedTotal = Number(val);
          }
        } else if (col.kind === 'subject') {
          const subjectMeta = deriveSubjectMeta(col.label, subjects.length, maxMarksMap);
          const numericMatch = val.match(/\d+(?:\.\d+)?/);
          const obtained = numericMatch ? Number(numericMatch[0]) : 0;
          subjects.push({
            subjectCode: subjectMeta.subjectCode,
            subjectName: subjectMeta.subjectName,
            subjectNameHi: subjectMeta.subjectNameHi,
            maxMarks: subjectMeta.maxMarks,
            passingMarks: subjectMeta.passingMarks,
            obtainedMarks: Math.max(
              0,
              Math.min(subjectMeta.maxMarks, Math.round(obtained))
            ),
          });
        }
      });

      const grNumber = normalizeGrNumber(grRaw);
      const rollNumber = normalizeRollNumber(rollRaw || String(rows.length + 1));
      const studentName = nameRaw.replace(/\s+/g, ' ').trim();

      if (!isValidGrNumber(grNumber) || studentName.length < 2) {
        continue;
      }

      const dateOfBirth = normalizePdfDobValue(dobRaw);
      const computedTotal = subjects.reduce((s, subj) => s + subj.obtainedMarks, 0);
      const computedMaxTotal = subjects.reduce((s, subj) => s + subj.maxMarks, 0);

      rows.push({
        rowIndex: rows.length + 1,
        grNumber,
        rollNumber,
        studentName,
        studentNameHi: '',
        dateOfBirth,
        subjects,
        pdfReportedTotal: reportedTotal,
        computedTotal,
        computedMaxTotal,
      });
    }
  }

  if (rows.length === 0) {
    errors.push(
      'No student marks table found in this PDF. Make sure the PDF contains a tabular list with GR No., Student Name, and subject marks (not a scanned image).'
    );
  }

  return {
    metadata,
    rows,
    hasDobColumn,
    detectedSubjectHeaders,
    errors,
  };
}

export function buildValidatedMarksheetsFromPdf(
  rows: PdfParsedStudentRow[],
  metadata: PdfImportMetadata
): { items: MarksheetInput[]; errors: string[] } {
  const items: MarksheetInput[] = [];
  const errors: string[] = [];

  rows.forEach((row) => {
    const candidate: MarksheetInput = {
      grNumber: normalizeGrNumber(row.grNumber),
      rollNumber: normalizeRollNumber(row.rollNumber),
      studentName: row.studentName.trim(),
      studentNameHi: row.studentNameHi.trim(),
      dateOfBirth: row.dateOfBirth.trim(),
      className: metadata.className.trim(),
      division: metadata.division.trim().toUpperCase(),
      academicYear: normalizeDashes(metadata.academicYear).trim(),
      examName: metadata.examName.trim(),
      examNameHi: metadata.examNameHi.trim(),
      medium: metadata.medium,
      subjects: row.subjects,
      remarks: '',
    };

    const validationErrors = validateMarksheetInput(candidate);
    const firstErr = Object.values(validationErrors)[0];
    if (firstErr) {
      errors.push(`Row ${row.rowIndex} (${row.grNumber || row.studentName}): ${firstErr}`);
    } else {
      items.push(candidate);
    }
  });

  return { items, errors };
}

export async function extractPdfMarksheetsFromFile(file: File): Promise<PdfParseResult> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrlModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrlModule.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const doc = await loadingTask.promise;

  const pages: PdfTextItem[][] = [];
  for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();
    const pageItems: PdfTextItem[] = [];
    for (const item of content.items) {
      if ('str' in item && item.str.trim()) {
        pageItems.push({
          str: item.str,
          x: item.transform[4],
          y: item.transform[5],
          w: item.width,
        });
      }
    }
    pages.push(pageItems);
  }

  return parsePdfPagesToMarksheets(pages);
}
