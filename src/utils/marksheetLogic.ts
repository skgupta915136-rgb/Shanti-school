import { SCHOOL_CLASSES } from '../data/schoolConstants';
import type {
  AdminDashboardStats,
  ClassCountStat,
  ClassDivisionGroup,
  ClassOverview,
  MarksheetInput,
  MarksheetRecord,
  ResultStatus,
  SubjectMark,
} from '../types/marksheet';

export const BLUEPRINT_LIMITS = {
  grNumberMin: 2,
  grNumberMax: 32,
  grNumberPattern: /^[A-Z0-9\-/]+$/,
  rollNumberMin: 1,
  rollNumberMax: 20,
  rollNumberPattern: /^[A-Z0-9\-/]+$/,
  studentNameMin: 2,
  studentNameMax: 120,
  dobPattern: /^\d{4}-\d{2}-\d{2}$/,
  classNameMax: 32,
  divisionMax: 10,
  academicYearPattern: /^\d{4}-\d{2,4}$/,
  academicYearMax: 16,
  examNameMin: 2,
  examNameMax: 80,
  remarksMax: 240,
  maxSubjects: 15,
  subjectCodeMax: 20,
  subjectNameMax: 80,
};

export function normalizeGrNumber(gr: string): string {
  return gr.trim().toUpperCase().replace(/\s+/g, '');
}

export function normalizeRollNumber(roll: string): string {
  return roll.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidGrNumber(gr: string): boolean {
  const normalized = normalizeGrNumber(gr);
  return (
    normalized.length >= BLUEPRINT_LIMITS.grNumberMin &&
    normalized.length <= BLUEPRINT_LIMITS.grNumberMax &&
    BLUEPRINT_LIMITS.grNumberPattern.test(normalized)
  );
}

export function isValidDob(dob: string): boolean {
  const trimmed = dob.trim();
  if (!BLUEPRINT_LIMITS.dobPattern.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  if (y < 1980 || y > 2030 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

export async function computeLookupHash(grNumber: string, dob: string): Promise<string> {
  const canonical = `${normalizeGrNumber(grNumber)}::${dob.trim()}`;
  const data = new TextEncoder().encode(canonical);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto API is unavailable for verification hashing.');
  }
  const digest = await subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function calculateGrade(percentage: number, isPass: boolean): string {
  if (!isPass) return 'E (Fail)';
  if (percentage >= 91) return 'A1';
  if (percentage >= 81) return 'A2';
  if (percentage >= 71) return 'B1';
  if (percentage >= 61) return 'B2';
  if (percentage >= 51) return 'C1';
  if (percentage >= 41) return 'C2';
  if (percentage >= 35) return 'D';
  return 'E (Fail)';
}

export function evaluateSubject(raw: {
  subjectCode: string;
  subjectName: string;
  subjectNameHi: string;
  maxMarks: number;
  passingMarks: number;
  obtainedMarks: number;
}): SubjectMark {
  const maxMarks = Math.max(1, Math.min(200, Number(raw.maxMarks) || 100));
  const passingMarks = Math.max(0, Math.min(maxMarks, Number(raw.passingMarks) || 35));
  const obtainedMarks = Math.max(0, Math.min(maxMarks, Number(raw.obtainedMarks) || 0));
  const pct = (obtainedMarks / maxMarks) * 100;
  const status: ResultStatus = obtainedMarks >= passingMarks ? 'PASS' : 'FAIL';
  const grade = calculateGrade(pct, status === 'PASS');

  return {
    subjectCode: raw.subjectCode.trim().slice(0, BLUEPRINT_LIMITS.subjectCodeMax) || 'SUB',
    subjectName: raw.subjectName.trim().slice(0, BLUEPRINT_LIMITS.subjectNameMax),
    subjectNameHi: raw.subjectNameHi.trim().slice(0, BLUEPRINT_LIMITS.subjectNameMax),
    maxMarks,
    passingMarks,
    obtainedMarks,
    grade: status === 'FAIL' ? 'E' : grade,
    status,
  };
}

export function computeMarksheetTotals(subjects: SubjectMark[]): {
  totalMaxMarks: number;
  totalObtainedMarks: number;
  percentage: number;
  overallGrade: string;
  result: ResultStatus;
} {
  if (subjects.length === 0) {
    return {
      totalMaxMarks: 0,
      totalObtainedMarks: 0,
      percentage: 0,
      overallGrade: 'E',
      result: 'FAIL',
    };
  }

  const totalMaxMarks = subjects.reduce((sum, s) => sum + s.maxMarks, 0);
  const totalObtainedMarks = subjects.reduce((sum, s) => sum + s.obtainedMarks, 0);
  const percentage =
    totalMaxMarks > 0
      ? Math.round((totalObtainedMarks / totalMaxMarks) * 10000) / 100
      : 0;

  const allSubjectsPassed = subjects.every((s) => s.status === 'PASS');
  const result: ResultStatus = allSubjectsPassed && percentage >= 35 ? 'PASS' : 'FAIL';
  const overallGrade = result === 'FAIL' ? 'E' : calculateGrade(percentage, true);

  return {
    totalMaxMarks,
    totalObtainedMarks,
    percentage,
    overallGrade,
    result,
  };
}

export function validateMarksheetInput(input: MarksheetInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const gr = normalizeGrNumber(input.grNumber);
  const roll = normalizeRollNumber(input.rollNumber);

  if (!isValidGrNumber(gr)) {
    errors.grNumber = 'GR Number must be 2–32 chars (A-Z, 0-9, -, /).';
  }
  if (
    roll.length < BLUEPRINT_LIMITS.rollNumberMin ||
    roll.length > BLUEPRINT_LIMITS.rollNumberMax ||
    !BLUEPRINT_LIMITS.rollNumberPattern.test(roll)
  ) {
    errors.rollNumber = 'Roll Number must be 1–20 chars (A-Z, 0-9, -, /).';
  }
  const name = input.studentName.trim();
  if (
    name.length < BLUEPRINT_LIMITS.studentNameMin ||
    name.length > BLUEPRINT_LIMITS.studentNameMax
  ) {
    errors.studentName = 'Student name must be between 2 and 120 characters.';
  }
  if (input.studentNameHi.trim().length > BLUEPRINT_LIMITS.studentNameMax) {
    errors.studentNameHi = 'Hindi student name must not exceed 120 characters.';
  }
  if (!isValidDob(input.dateOfBirth)) {
    errors.dateOfBirth = 'Valid Date of Birth (YYYY-MM-DD) is required.';
  }
  if (!input.className.trim() || input.className.trim().length > BLUEPRINT_LIMITS.classNameMax) {
    errors.className = 'Class is required (max 32 characters).';
  }
  if (!input.division.trim() || input.division.trim().length > BLUEPRINT_LIMITS.divisionMax) {
    errors.division = 'Division is required (max 10 characters).';
  }
  const year = input.academicYear.trim();
  if (
    year.length > BLUEPRINT_LIMITS.academicYearMax ||
    !BLUEPRINT_LIMITS.academicYearPattern.test(year)
  ) {
    errors.academicYear = 'Academic Year must follow YYYY-YYYY or YYYY-YY (e.g. 2025-2026).';
  }
  const exam = input.examName.trim();
  if (exam.length < BLUEPRINT_LIMITS.examNameMin || exam.length > BLUEPRINT_LIMITS.examNameMax) {
    errors.examName = 'Exam Name must be between 2 and 80 characters.';
  }
  if (input.remarks.trim().length > BLUEPRINT_LIMITS.remarksMax) {
    errors.remarks = 'Remarks cannot exceed 240 characters.';
  }
  if (!input.subjects.length || input.subjects.length > BLUEPRINT_LIMITS.maxSubjects) {
    errors.subjects = 'Include between 1 and 15 subjects.';
  } else {
    input.subjects.forEach((subj, idx) => {
      if (!subj.subjectName.trim()) {
        errors[`subject_${idx}`] = `Subject #${idx + 1} name is required.`;
      } else if (subj.maxMarks < 1 || subj.maxMarks > 200) {
        errors[`subject_${idx}`] = `Subject #${idx + 1} max marks must be 1–200.`;
      } else if (subj.obtainedMarks < 0 || subj.obtainedMarks > subj.maxMarks) {
        errors[`subject_${idx}`] = `Subject #${idx + 1} obtained marks must be 0–${subj.maxMarks}.`;
      } else if (subj.passingMarks < 0 || subj.passingMarks > subj.maxMarks) {
        errors[`subject_${idx}`] = `Subject #${idx + 1} passing marks cannot exceed max marks.`;
      }
    });
  }

  return errors;
}

const CLASS_ORDER: readonly string[] = SCHOOL_CLASSES;

export function computeDashboardStats(records: MarksheetRecord[]): AdminDashboardStats {
  const uniqueGrNumbers = new Set<string>();
  const classBuckets = new Map<
    string,
    { grs: Set<string>; marksheetCount: number; passCount: number }
  >();

  let passedCount = 0;
  let failedCount = 0;

  for (const rec of records) {
    const gr = normalizeGrNumber(rec.grNumber);
    uniqueGrNumbers.add(gr);

    if (rec.result === 'PASS') passedCount += 1;
    else failedCount += 1;

    const bucket = classBuckets.get(rec.className) ?? {
      grs: new Set<string>(),
      marksheetCount: 0,
      passCount: 0,
    };
    bucket.grs.add(gr);
    bucket.marksheetCount += 1;
    if (rec.result === 'PASS') bucket.passCount += 1;
    classBuckets.set(rec.className, bucket);
  }

  const classWiseStats: ClassCountStat[] = Array.from(classBuckets.entries())
    .map(([className, bucket]) => ({
      className,
      studentCount: bucket.grs.size,
      marksheetCount: bucket.marksheetCount,
      passCount: bucket.passCount,
    }))
    .sort((a, b) => {
      const idxA = CLASS_ORDER.indexOf(a.className);
      const idxB = CLASS_ORDER.indexOf(b.className);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.className.localeCompare(b.className);
    });

  const totalMarksheets = records.length;
  const passPercentage =
    totalMarksheets > 0 ? Math.round((passedCount / totalMarksheets) * 1000) / 10 : 0;

  const recentMarksheets = [...records]
    .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))
    .slice(0, 6);

  return {
    totalStudents: uniqueGrNumbers.size,
    totalMarksheets,
    passedCount,
    failedCount,
    passPercentage,
    classWiseStats,
    recentMarksheets,
  };
}

function compareClassNames(a: string, b: string): number {
  const idxA = CLASS_ORDER.indexOf(a);
  const idxB = CLASS_ORDER.indexOf(b);
  if (idxA !== -1 && idxB !== -1) return idxA - idxB;
  if (idxA !== -1) return -1;
  if (idxB !== -1) return 1;
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

export function sortRecordsForBulkPdf(records: MarksheetRecord[]): MarksheetRecord[] {
  return [...records].sort((a, b) => {
    const clsCmp = compareClassNames(a.className, b.className);
    if (clsCmp !== 0) return clsCmp;

    const divCmp = a.division.localeCompare(b.division, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
    if (divCmp !== 0) return divCmp;

    const rollCmp = a.rollNumber.localeCompare(b.rollNumber, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
    if (rollCmp !== 0) return rollCmp;

    const grCmp = a.grNumber.localeCompare(b.grNumber, undefined, {
      numeric: true,
      sensitivity: 'base',
    });
    if (grCmp !== 0) return grCmp;

    return a.examName.localeCompare(b.examName);
  });
}

export function groupRecordsByClassDivision(
  records: MarksheetRecord[]
): ClassDivisionGroup[] {
  const map = new Map<
    string,
    {
      className: string;
      division: string;
      grs: Set<string>;
      records: MarksheetRecord[];
    }
  >();

  for (const rec of records) {
    const cleanClass = rec.className.trim();
    const cleanDiv = rec.division.trim().toUpperCase();
    const key = `${cleanClass}::${cleanDiv}`;
    const existing = map.get(key) ?? {
      className: cleanClass,
      division: cleanDiv,
      grs: new Set<string>(),
      records: [],
    };
    existing.grs.add(normalizeGrNumber(rec.grNumber));
    existing.records.push(rec);
    map.set(key, existing);
  }

  return Array.from(map.entries())
    .map(([key, bucket]) => ({
      key,
      className: bucket.className,
      division: bucket.division,
      studentCount: bucket.grs.size,
      marksheetCount: bucket.records.length,
      records: sortRecordsForBulkPdf(bucket.records),
    }))
    .sort((a, b) => {
      const clsCmp = compareClassNames(a.className, b.className);
      if (clsCmp !== 0) return clsCmp;
      return a.division.localeCompare(b.division, undefined, {
        numeric: true,
        sensitivity: 'base',
      });
    });
}

export function buildClassOverviews(
  records: MarksheetRecord[],
  baseClasses: readonly string[] = SCHOOL_CLASSES
): ClassOverview[] {
  const divisionGroups = groupRecordsByClassDivision(records);
  const classNames = new Set<string>(baseClasses);
  for (const rec of records) {
    classNames.add(rec.className.trim());
  }

  return Array.from(classNames)
    .sort(compareClassNames)
    .map((className) => {
      const classRecords = sortRecordsForBulkPdf(
        records.filter((r) => r.className.trim() === className)
      );
      const uniqueGrs = new Set(
        classRecords.map((r) => normalizeGrNumber(r.grNumber))
      );
      const divisions = divisionGroups.filter(
        (g) => g.className === className
      );

      return {
        className,
        studentCount: uniqueGrs.size,
        marksheetCount: classRecords.length,
        records: classRecords,
        divisions,
      };
    });
}

export function formatDisplayDate(isoDate: string, lang: 'en' | 'hi'): string {
  if (!isValidDob(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Parses CSV rows for bulk marksheet import.
 * Expected header:
 * grNumber,rollNumber,studentName,studentNameHi,dateOfBirth,className,division,academicYear,examName,examNameHi,medium,subjectsJson,remarks
 * Where subjects is semicolon-separated: SubjectCode:SubjectName:SubjectNameHi:Max:Pass:Obtained;...
 */
export function parseCsvMarksheets(csvText: string): {
  items: MarksheetInput[];
  errors: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      items: [],
      errors: ['CSV must contain a header row and at least one student row.'],
    };
  }

  const items: MarksheetInput[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 12) {
      errors.push(`Row ${i + 1}: expected at least 12 columns, found ${cols.length}.`);
      continue;
    }

    const [
      grNumber,
      rollNumber,
      studentName,
      studentNameHi,
      dateOfBirth,
      className,
      division,
      academicYear,
      examName,
      examNameHi,
      mediumRaw,
      subjectsSpec,
      remarks = '',
    ] = cols;

    const medium =
      mediumRaw === 'Marathi' || mediumRaw === 'English' || mediumRaw === 'Hindi'
        ? mediumRaw
        : 'Hindi';

    const subjects = subjectsSpec
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((entry) => {
        const [subjectCode, subjectName, subjectNameHi, maxStr, passStr, obtStr] = entry.split(':');
        return {
          subjectCode: subjectCode?.trim() || 'SUB',
          subjectName: subjectName?.trim() || 'Subject',
          subjectNameHi: subjectNameHi?.trim() || subjectName?.trim() || '',
          maxMarks: Number(maxStr) || 100,
          passingMarks: Number(passStr) || 35,
          obtainedMarks: Number(obtStr) || 0,
        };
      });

    const candidate: MarksheetInput = {
      grNumber: normalizeGrNumber(grNumber),
      rollNumber: normalizeRollNumber(rollNumber),
      studentName: studentName.trim(),
      studentNameHi: studentNameHi.trim(),
      dateOfBirth: dateOfBirth.trim(),
      className: className.trim(),
      division: division.trim(),
      academicYear: academicYear.trim(),
      examName: examName.trim(),
      examNameHi: examNameHi.trim(),
      medium,
      subjects,
      remarks: remarks.trim(),
    };

    const rowErrors = validateMarksheetInput(candidate);
    const firstErr = Object.values(rowErrors)[0];
    if (firstErr) {
      errors.push(`Row ${i + 1} (${grNumber}): ${firstErr}`);
    } else {
      items.push(candidate);
    }
  }

  return { items, errors };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}
