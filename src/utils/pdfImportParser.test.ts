import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildValidatedMarksheetsFromPdf,
  normalizePdfDobValue,
  parsePdfPagesToMarksheets,
  type PdfTextItem,
} from './pdfImportParser';

async function loadPdfTextPages(filePath: string): Promise<PdfTextItem[][]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const buf = fs.readFileSync(filePath);
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buf),
    verbosity: 0,
  }).promise;

  const pages: PdfTextItem[][] = [];
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const items: PdfTextItem[] = [];
    for (const item of tc.items) {
      if ('str' in item && item.str.trim()) {
        items.push({
          str: item.str,
          x: item.transform[4],
          y: item.transform[5],
          w: item.width,
        });
      }
    }
    pages.push(items);
  }
  return pages;
}

test('parses Class 10A Annual Examination attached PDF accurately', async () => {
  const pages = await loadPdfTextPages(
    'public/assets/aistudio/Class_10A_Annual_Examination_2026-2027_Test_Data_-_Copy_1e406d44.pdf'
  );
  const parsed = parsePdfPagesToMarksheets(pages);

  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.hasDobColumn, false);
  assert.equal(parsed.metadata.className, 'Std. 10');
  assert.equal(parsed.metadata.division, 'A');
  assert.equal(parsed.metadata.academicYear, '2026-2027');
  assert.equal(parsed.metadata.examName, 'Annual Examination');
  assert.equal(parsed.metadata.examNameHi, 'वार्षिक परीक्षा');

  assert.deepEqual(parsed.detectedSubjectHeaders, [
    'Hindi',
    'English',
    'Marathi',
    'Mathematics 1',
    'Mathematics 2',
    'Science 1',
    'Science 2',
    'History',
    'Geography',
  ]);

  assert.equal(parsed.rows.length, 10);

  const expectedTotals: Record<string, { name: string; total: number }> = {
    GR2026001: { name: 'Aarav Sharma', total: 403 },
    GR2026002: { name: 'Ananya Patil', total: 444 },
    GR2026003: { name: 'Vivaan Gupta', total: 361 },
    GR2026004: { name: 'Isha Jadhav', total: 429 },
    GR2026005: { name: 'Aditya More', total: 361 },
    GR2026006: { name: 'Saanvi Deshmukh', total: 456 },
    GR2026007: { name: 'Reyansh Kulkarni', total: 337 },
    GR2026008: { name: 'Kavya Shinde', total: 403 },
    GR2026009: { name: 'Arjun Pawar', total: 296 },
    GR2026010: { name: 'Myra Joshi', total: 439 },
  };

  for (const row of parsed.rows) {
    const expected = expectedTotals[row.grNumber];
    assert.ok(expected, `Unexpected GR number: ${row.grNumber}`);
    assert.equal(row.studentName, expected.name);
    assert.equal(row.subjects.length, 9);
    assert.equal(row.computedMaxTotal, 480);
    assert.equal(row.computedTotal, expected.total);
    assert.equal(row.pdfReportedTotal, expected.total);
  }

  // Verify Hindi/English max=80 & Math1/2 max=40
  const firstSubjects = parsed.rows[0].subjects;
  assert.equal(firstSubjects[0].maxMarks, 80);
  assert.equal(firstSubjects[0].passingMarks, 28);
  assert.equal(firstSubjects[3].subjectName, 'Mathematics 1');
  assert.equal(firstSubjects[3].maxMarks, 40);
  assert.equal(firstSubjects[3].obtainedMarks, 34);
  assert.equal(firstSubjects[4].subjectName, 'Mathematics 2');
  assert.equal(firstSubjects[4].maxMarks, 40);
  assert.equal(firstSubjects[4].obtainedMarks, 31);

  // Without DOB, validation rejects until admin sets DOB
  const missingDobResult = buildValidatedMarksheetsFromPdf(parsed.rows, parsed.metadata);
  assert.equal(missingDobResult.items.length, 0);
  assert.equal(missingDobResult.errors.length, 10);

  // With DOB filled, all 10 validate cleanly
  const rowsWithDob = parsed.rows.map((r, idx) => ({
    ...r,
    dateOfBirth: `2010-05-${String(10 + idx).padStart(2, '0')}`,
  }));
  const validResult = buildValidatedMarksheetsFromPdf(rowsWithDob, parsed.metadata);
  assert.equal(validResult.errors.length, 0);
  assert.equal(validResult.items.length, 10);
});

test('parses explicit DOB column in DD/MM/YYYY format and normalizes dashes', () => {
  assert.equal(normalizePdfDobValue('15/08/2011'), '2011-08-15');
  assert.equal(normalizePdfDobValue('05–02–2012'), '2012-02-05');
  assert.equal(normalizePdfDobValue('2010-12-01'), '2010-12-01');
  assert.equal(normalizePdfDobValue('invalid'), '');

  const syntheticPage: PdfTextItem[] = [
    { str: 'CLASS 8TH – DIVISION B | UNIT TEST 1 | ACADEMIC YEAR 2026–2027', x: 100, y: 700, w: 300 },
    { str: 'Roll No.', x: 40, y: 650, w: 30 },
    { str: 'GR No.', x: 90, y: 650, w: 30 },
    { str: 'Student Name', x: 150, y: 650, w: 60 },
    { str: 'DOB', x: 250, y: 650, w: 25 },
    { str: 'Hindi', x: 320, y: 650, w: 25 },
    { str: 'English', x: 380, y: 650, w: 30 },
    { str: '1', x: 48, y: 620, w: 8 },
    { str: 'SH801', x: 90, y: 620, w: 32 },
    { str: 'Rohan Verma', x: 150, y: 620, w: 60 },
    { str: '14/07/2013', x: 242, y: 620, w: 42 },
    { str: '42', x: 325, y: 620, w: 12 },
    { str: '45', x: 388, y: 620, w: 12 },
    { str: 'Maximum marks: Hindi 50, English 50.', x: 40, y: 580, w: 200 },
  ];

  const res = parsePdfPagesToMarksheets([syntheticPage]);
  assert.equal(res.hasDobColumn, true);
  assert.equal(res.metadata.className, 'Std. 8');
  assert.equal(res.metadata.division, 'B');
  assert.equal(res.metadata.examName, 'Unit Test 1');
  assert.equal(res.rows.length, 1);
  assert.equal(res.rows[0].dateOfBirth, '2013-07-14');
  assert.equal(res.rows[0].subjects[0].maxMarks, 50);

  const built = buildValidatedMarksheetsFromPdf(res.rows, res.metadata);
  assert.equal(built.errors.length, 0);
  assert.equal(built.items.length, 1);
});
