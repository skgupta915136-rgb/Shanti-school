import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClassOverviews,
  calculateGrade,
  computeDashboardStats,
  computeLookupHash,
  computeMarksheetTotals,
  evaluateSubject,
  groupRecordsByClassDivision,
  isValidDob,
  isValidGrNumber,
  normalizeGrNumber,
  parseCsvMarksheets,
  sortRecordsForBulkPdf,
  validateMarksheetInput,
} from './marksheetLogic';
import type { MarksheetRecord } from '../types/marksheet';

test('GR number normalization and validation', () => {
  assert.equal(normalizeGrNumber('  sh 2026-001 '), 'SH2026-001');
  assert.equal(isValidGrNumber('SH2026001'), true);
  assert.equal(isValidGrNumber('GR-2026/04'), true);
  assert.equal(isValidGrNumber('A'), false);
  assert.equal(isValidGrNumber('BAD$GR!'), false);
});

test('DOB validation rejects invalid calendar dates', () => {
  assert.equal(isValidDob('2010-05-14'), true);
  assert.equal(isValidDob('2011-02-29'), false); // 2011 is not leap year
  assert.equal(isValidDob('2012-02-29'), true);
  assert.equal(isValidDob('14-05-2010'), false);
});

test('computeLookupHash is deterministic and normalizes GR case/spaces', async () => {
  const h1 = await computeLookupHash('sh2026001', '2010-05-14');
  const h2 = await computeLookupHash('  SH2026001 ', '2010-05-14');
  const h3 = await computeLookupHash('SH2026001', '2010-05-15');
  assert.equal(h1.length, 64);
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
});

test('subject evaluation and overall marksheet pass/fail logic', () => {
  const sub1 = evaluateSubject({
    subjectCode: 'HIN',
    subjectName: 'Hindi',
    subjectNameHi: 'हिंदी',
    maxMarks: 100,
    passingMarks: 35,
    obtainedMarks: 92,
  });
  const sub2 = evaluateSubject({
    subjectCode: 'MAT',
    subjectName: 'Mathematics',
    subjectNameHi: 'गणित',
    maxMarks: 100,
    passingMarks: 35,
    obtainedMarks: 28,
  });

  assert.equal(sub1.status, 'PASS');
  assert.equal(sub1.grade, 'A1');
  assert.equal(sub2.status, 'FAIL');
  assert.equal(sub2.grade, 'E');

  const totalsFail = computeMarksheetTotals([sub1, sub2]);
  assert.equal(totalsFail.totalMaxMarks, 200);
  assert.equal(totalsFail.totalObtainedMarks, 120);
  assert.equal(totalsFail.percentage, 60);
  assert.equal(totalsFail.result, 'FAIL'); // Fails because Mathematics < passingMarks
  assert.equal(totalsFail.overallGrade, 'E');

  const sub2Pass = evaluateSubject({
    subjectCode: 'MAT',
    subjectName: 'Mathematics',
    subjectNameHi: 'गणित',
    maxMarks: 100,
    passingMarks: 35,
    obtainedMarks: 88,
  });
  const totalsPass = computeMarksheetTotals([sub1, sub2Pass]);
  assert.equal(totalsPass.percentage, 90);
  assert.equal(totalsPass.result, 'PASS');
  assert.equal(totalsPass.overallGrade, 'A2');
  assert.equal(calculateGrade(95, true), 'A1');
});

test('validateMarksheetInput enforces blueprint constraints', () => {
  const errs = validateMarksheetInput({
    grNumber: '!',
    rollNumber: '',
    studentName: 'A',
    studentNameHi: '',
    dateOfBirth: '2010-13-40',
    className: 'Std. 10',
    division: 'A',
    academicYear: '2025',
    examName: 'X',
    examNameHi: '',
    medium: 'Hindi',
    subjects: [],
    remarks: '',
  });
  assert.ok(errs.grNumber);
  assert.ok(errs.rollNumber);
  assert.ok(errs.studentName);
  assert.ok(errs.dateOfBirth);
  assert.ok(errs.academicYear);
  assert.ok(errs.examName);
  assert.ok(errs.subjects);
});

test('computeDashboardStats aggregates unique students and class counts', () => {
  const baseSub = evaluateSubject({
    subjectCode: 'ENG',
    subjectName: 'English',
    subjectNameHi: 'अंग्रेजी',
    maxMarks: 100,
    passingMarks: 35,
    obtainedMarks: 80,
  });
  const records: MarksheetRecord[] = [
    {
      id: '1',
      grNumber: 'SH2026001',
      rollNumber: '101',
      studentName: 'Aarav Sharma',
      studentNameHi: 'आरव शर्मा',
      dateOfBirth: '2010-05-14',
      className: 'Std. 10',
      division: 'A',
      academicYear: '2025-2026',
      examName: 'Mid-Term',
      examNameHi: 'मध्यावधि परीक्षा',
      medium: 'Hindi',
      lookupHash: 'a'.repeat(64),
      subjects: [baseSub],
      totalMaxMarks: 100,
      totalObtainedMarks: 80,
      percentage: 80,
      overallGrade: 'B1',
      result: 'PASS',
      remarks: 'Good',
      createdBy: 'admin1',
      createdAtIso: '2026-03-01T10:00:00Z',
      updatedAtIso: '2026-03-01T10:00:00Z',
    },
    {
      id: '2',
      grNumber: 'SH2026001', // Same student, second exam
      rollNumber: '101',
      studentName: 'Aarav Sharma',
      studentNameHi: 'आरव शर्मा',
      dateOfBirth: '2010-05-14',
      className: 'Std. 10',
      division: 'A',
      academicYear: '2025-2026',
      examName: 'Annual Exam',
      examNameHi: 'वार्षिक परीक्षा',
      medium: 'Hindi',
      lookupHash: 'a'.repeat(64),
      subjects: [baseSub],
      totalMaxMarks: 100,
      totalObtainedMarks: 80,
      percentage: 80,
      overallGrade: 'B1',
      result: 'PASS',
      remarks: 'Excellent',
      createdBy: 'admin1',
      createdAtIso: '2026-04-01T10:00:00Z',
      updatedAtIso: '2026-04-01T10:00:00Z',
    },
  ];

  const stats = computeDashboardStats(records);
  assert.equal(stats.totalStudents, 1);
  assert.equal(stats.totalMarksheets, 2);
  assert.equal(stats.passedCount, 2);
  assert.equal(stats.passPercentage, 100);
  assert.equal(stats.classWiseStats[0].className, 'Std. 10');
  assert.equal(stats.classWiseStats[0].studentCount, 1);
  assert.equal(stats.classWiseStats[0].marksheetCount, 2);
});

test('parseCsvMarksheets parses valid rows and catches malformed rows', () => {
  const csv = [
    'grNumber,rollNumber,studentName,studentNameHi,dateOfBirth,className,division,academicYear,examName,examNameHi,medium,subjects,remarks',
    'SH2026010,110,Riya Verma,रिया वर्मा,2011-03-15,Std. 9,B,2025-2026,Annual Examination,वार्षिक परीक्षा,Hindi,HIN:Hindi:हिंदी:100:35:86;MAT:Mathematics:गणित:100:35:79,Promoted',
    'BAD,1,X,X,bad-date,Std. 9,B,2025,Annual,Annual,Hindi,HIN:Hindi:हिंदी:100:35:50,Ok',
  ].join('\n');

  const parsed = parseCsvMarksheets(csv);
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.errors.length, 1);
  assert.equal(parsed.items[0].grNumber, 'SH2026010');
  assert.equal(parsed.items[0].subjects.length, 2);
});

test('groupRecordsByClassDivision groups by class and division and sorts rolls numerically', () => {
  const baseSub = evaluateSubject({
    subjectCode: 'HIN',
    subjectName: 'Hindi',
    subjectNameHi: 'हिंदी',
    maxMarks: 100,
    passingMarks: 35,
    obtainedMarks: 82,
  });

  const makeRec = (
    id: string,
    className: string,
    division: string,
    rollNumber: string,
    grNumber: string
  ): MarksheetRecord => ({
    id,
    grNumber,
    rollNumber,
    studentName: `Student ${id}`,
    studentNameHi: '',
    dateOfBirth: '2011-05-10',
    className,
    division,
    academicYear: '2025-2026',
    examName: 'Annual Examination',
    examNameHi: 'वार्षिक परीक्षा',
    medium: 'Hindi',
    lookupHash: 'b'.repeat(64),
    subjects: [baseSub],
    totalMaxMarks: 100,
    totalObtainedMarks: 82,
    percentage: 82,
    overallGrade: 'A2',
    result: 'PASS',
    remarks: '',
    createdBy: 'admin1',
    createdAtIso: '2026-04-01T10:00:00Z',
    updatedAtIso: '2026-04-01T10:00:00Z',
  });

  const input = [
    makeRec('1', 'Std. 10', 'A', '1', 'GR100'),
    makeRec('2', 'Std. 9', 'A', '10', 'GR010'),
    makeRec('3', 'Std. 9', 'A', '2', 'GR002'),
    makeRec('4', 'Std. 9', 'B', '1', 'GR020'),
  ];

  const sorted = sortRecordsForBulkPdf(input);
  assert.deepEqual(
    sorted.map((r) => r.id),
    ['3', '2', '4', '1']
  );

  const groups = groupRecordsByClassDivision(input);
  assert.equal(groups.length, 3);
  assert.equal(groups[0].className, 'Std. 9');
  assert.equal(groups[0].division, 'A');
  assert.equal(groups[0].marksheetCount, 2);
  assert.deepEqual(
    groups[0].records.map((r) => r.rollNumber),
    ['2', '10']
  );
  assert.equal(groups[1].className, 'Std. 9');
  assert.equal(groups[1].division, 'B');
  assert.equal(groups[2].className, 'Std. 10');

  const overviews = buildClassOverviews(input);
  assert.equal(overviews.length, 10);
  assert.equal(overviews[0].className, 'Std. 1');
  assert.equal(overviews[0].marksheetCount, 0);
  assert.equal(overviews[8].className, 'Std. 9');
  assert.equal(overviews[8].studentCount, 3);
  assert.equal(overviews[8].marksheetCount, 3);
  assert.equal(overviews[8].divisions.length, 2);
  assert.equal(overviews[9].className, 'Std. 10');
  assert.equal(overviews[9].marksheetCount, 1);
});
