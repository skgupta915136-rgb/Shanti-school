import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SCHOOL_LOGO_PATH } from '../data/schoolConstants';
import type {
  AdmissionRecord,
  Language,
  MarksheetRecord,
  PublicExamItem,
  PublicMarksheetBundle,
} from '../types/marksheet';
import { formatDisplayDate, sortRecordsForBulkPdf } from './marksheetLogic';

async function loadCircularLogoDataUrl(): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Logo load failed'));
      img.src = SCHOOL_LOGO_PATH;
    });

    const size = 240;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // Crop slightly inward to eliminate screenshot border artifacts
    const srcMin = Math.min(img.naturalWidth, img.naturalHeight);
    const cropMargin = srcMin * 0.145;
    const cropSize = srcMin - cropMargin * 2;
    const sx = (img.naturalWidth - cropSize) / 2;
    const sy = (img.naturalHeight - cropSize) / 2;
    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size);
    ctx.restore();

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

function renderMarksheetPageOnDoc(
  doc: jsPDF,
  bundle: PublicMarksheetBundle,
  exam: PublicExamItem,
  lang: Language,
  logoDataUrl: string | null
): void {
  const pageW = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [11, 31, 58];
  const gold: [number, number, number] = [217, 119, 6];
  const slateText: [number, number, number] = [30, 41, 59];
  const mutedText: [number, number, number] = [100, 116, 139];

  // Outer institutional border
  doc.setDrawColor(...navy);
  doc.setLineWidth(0.8);
  doc.rect(10, 10, pageW - 20, 277);
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.35);
  doc.rect(12, 12, pageW - 24, 273);

  // Header band
  doc.setFillColor(...navy);
  doc.rect(12, 12, pageW - 24, 34, 'F');

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 17, 16, 26, 26);
  }

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SHANTI SHIKSHAN PRACHAR MANDAL', pageW / 2 + 8, 21, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13.5);
  doc.text('SHANTI HINDI / MARATHI MEDIUM & HIGH SCHOOL', pageW / 2 + 8, 29, {
    align: 'center',
  });

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'ESTABLISHED : 1970  |  ONLINE OFFICIAL STATEMENT OF MARKS',
    pageW / 2 + 8,
    36,
    { align: 'center' }
  );

  // Gold accent divider under header
  doc.setFillColor(...gold);
  doc.rect(12, 46, pageW - 24, 1.5, 'F');

  // Certificate Title
  doc.setTextColor(...navy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('STATEMENT OF MARKS / PROGRESS REPORT', pageW / 2, 56, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...mutedText);
  doc.text(`${exam.examName}  (${exam.academicYear})`, pageW / 2, 62, { align: 'center' });

  // Student Metadata Grid
  autoTable(doc, {
    startY: 67,
    margin: { left: 16, right: 16 },
    theme: 'grid',
    styles: {
      fontSize: 9,
      cellPadding: 2.5,
      textColor: slateText,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 36 },
      1: { cellWidth: 58 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 36 },
      3: { cellWidth: 48 },
    },
    body: [
      [
        'Student Name',
        bundle.studentName,
        'GR Number',
        bundle.grNumber,
      ],
      [
        'Class & Division',
        `${exam.className} - Div ${exam.division}`,
        'Roll Number',
        exam.rollNumber,
      ],
      [
        'Date of Birth',
        formatDisplayDate(bundle.dateOfBirth, lang === 'hi' ? 'en' : 'en'),
        'Academic Year',
        exam.academicYear,
      ],
      [
        'Examination',
        exam.examName,
        'Medium',
        bundle.medium,
      ],
    ],
  });

  const afterMetaY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 102;

  // Subject-wise Marks Table
  autoTable(doc, {
    startY: afterMetaY + 6,
    margin: { left: 16, right: 16 },
    head: [['Code', 'Subject Name', 'Max Marks', 'Min Pass', 'Obtained', 'Grade', 'Status']],
    body: exam.subjects.map((s) => [
      s.subjectCode,
      s.subjectName,
      String(s.maxMarks),
      String(s.passingMarks),
      String(s.obtainedMarks),
      s.grade,
      s.status,
    ]),
    foot: [
      [
        '',
        'GRAND TOTAL',
        String(exam.totalMaxMarks),
        '',
        String(exam.totalObtainedMarks),
        exam.overallGrade,
        exam.result,
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: navy,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'center',
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: navy,
      fontStyle: 'bold',
      fontSize: 9,
      halign: 'center',
    },
    styles: {
      fontSize: 9,
      cellPadding: 2.8,
      textColor: slateText,
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 18 },
      1: { halign: 'left' },
      2: { halign: 'center', cellWidth: 22 },
      3: { halign: 'center', cellWidth: 20 },
      4: { halign: 'center', cellWidth: 22, fontStyle: 'bold' },
      5: { halign: 'center', cellWidth: 18 },
      6: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        const val = String(data.cell.raw);
        data.cell.styles.textColor = val === 'PASS' ? [22, 163, 74] : [220, 38, 38];
      }
      if (data.section === 'foot' && data.column.index === 1) {
        data.cell.styles.halign = 'left';
      }
      if (data.section === 'foot' && data.column.index === 6) {
        data.cell.styles.textColor =
          exam.result === 'PASS' ? [22, 163, 74] : [220, 38, 38];
      }
    },
  });

  const afterTableY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 185;

  // Summary Strip Box
  const summaryY = afterTableY + 8;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(...navy);
  doc.setLineWidth(0.3);
  doc.roundedRect(16, summaryY, pageW - 32, 22, 2, 2, 'FD');

  const colW = (pageW - 32) / 4;
  const summaryItems = [
    { label: 'TOTAL MARKS', value: `${exam.totalObtainedMarks} / ${exam.totalMaxMarks}` },
    { label: 'PERCENTAGE', value: `${exam.percentage.toFixed(2)}%` },
    { label: 'OVERALL GRADE', value: exam.overallGrade },
    { label: 'FINAL RESULT', value: exam.result },
  ];

  summaryItems.forEach((item, idx) => {
    const cx = 16 + colW * idx + colW / 2;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...mutedText);
    doc.text(item.label, cx, summaryY + 7.5, { align: 'center' });

    doc.setFontSize(12);
    if (idx === 3) {
      if (exam.result === 'PASS') {
        doc.setTextColor(22, 163, 74);
      } else {
        doc.setTextColor(220, 38, 38);
      }
    } else {
      doc.setTextColor(...navy);
    }
    doc.text(item.value, cx, summaryY + 16, { align: 'center' });
  });

  // Remarks
  if (exam.remarks) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...navy);
    doc.text('Remarks:', 16, summaryY + 32);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...slateText);
    doc.text(exam.remarks, 34, summaryY + 32, { maxWidth: pageW - 50 });
  }

  // Signature section
  const sigY = 258;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  const sigPositions = [38, pageW / 2, pageW - 38];
  const sigLabels = ['Class Teacher', 'Examination Controller', 'Principal'];

  sigPositions.forEach((x, idx) => {
    doc.line(x - 22, sigY, x + 22, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...navy);
    doc.text(sigLabels[idx], x, sigY + 5, { align: 'center' });
  });

  // Footer verification line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  doc.text(
    `Digitally Verified Marksheet · GR No: ${bundle.grNumber} · Shanti Hindi / Marathi Medium & High School (Est. 1970)`,
    pageW / 2,
    277,
    { align: 'center' }
  );
}

export async function downloadMarksheetPdf(
  bundle: PublicMarksheetBundle,
  exam: PublicExamItem,
  lang: Language
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const logoDataUrl = await loadCircularLogoDataUrl();
  renderMarksheetPageOnDoc(doc, bundle, exam, lang, logoDataUrl);

  const safeExam = exam.examName.replace(/[^a-zA-Z0-9]+/g, '_');
  doc.save(`Shanti_School_Marksheet_${bundle.grNumber}_${safeExam}.pdf`);
}

export async function downloadClassMarksheetsPdf(
  records: MarksheetRecord[],
  classLabel: string,
  lang: Language
): Promise<void> {
  if (records.length === 0) return;

  const sorted = sortRecordsForBulkPdf(records);
  const logoDataUrl = await loadCircularLogoDataUrl();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  sorted.forEach((rec, index) => {
    if (index > 0) {
      doc.addPage();
    }

    const bundle: PublicMarksheetBundle = {
      grNumber: rec.grNumber,
      studentName: rec.studentName,
      studentNameHi: rec.studentNameHi,
      dateOfBirth: rec.dateOfBirth,
      rollNumber: rec.rollNumber,
      className: rec.className,
      division: rec.division,
      academicYear: rec.academicYear,
      medium: rec.medium,
      exams: [],
    };

    const exam: PublicExamItem = {
      marksheetId: rec.id,
      examName: rec.examName,
      examNameHi: rec.examNameHi,
      academicYear: rec.academicYear,
      className: rec.className,
      division: rec.division,
      rollNumber: rec.rollNumber,
      subjects: rec.subjects,
      totalMaxMarks: rec.totalMaxMarks,
      totalObtainedMarks: rec.totalObtainedMarks,
      percentage: rec.percentage,
      overallGrade: rec.overallGrade,
      result: rec.result,
      remarks: rec.remarks,
      updatedAt: rec.updatedAtIso,
    };

    renderMarksheetPageOnDoc(doc, bundle, exam, lang, logoDataUrl);
  });

  const safeLabel = classLabel.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  doc.save(`Shanti_School_${safeLabel || 'Class'}_Marksheets.pdf`);
}

function pdfAsciiSafe(val: string | undefined): string {
  if (!val) return '-';
  const cleaned = val.replace(/[^\x20-\x7E]/g, '').trim();
  return cleaned || '-';
}

export async function downloadAdmissionApplicationPdf(
  record: AdmissionRecord
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [11, 31, 58];
  const gold: [number, number, number] = [217, 119, 6];
  const slateText: [number, number, number] = [30, 41, 59];
  const mutedText: [number, number, number] = [100, 116, 139];

  const logoDataUrl = await loadCircularLogoDataUrl();

  doc.setDrawColor(...navy);
  doc.setLineWidth(0.8);
  doc.rect(10, 10, pageW - 20, 277);
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.35);
  doc.rect(12, 12, pageW - 24, 273);

  doc.setFillColor(...navy);
  doc.rect(12, 12, pageW - 24, 34, 'F');

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 17, 16, 26, 26);
  }

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SHANTI SHIKSHAN PRACHAR MANDAL', pageW / 2 + 8, 21, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13.5);
  doc.text('SHANTI HINDI / MARATHI MEDIUM & HIGH SCHOOL', pageW / 2 + 8, 29, {
    align: 'center',
  });

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'ESTABLISHED : 1970  |  ONLINE STUDENT ADMISSION APPLICATION RECEIPT',
    pageW / 2 + 8,
    36,
    { align: 'center' }
  );

  doc.setFillColor(...gold);
  doc.rect(12, 46, pageW - 24, 1.5, 'F');

  doc.setTextColor(...navy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('ADMISSION APPLICATION FORM & RECEIPT', pageW / 2, 56, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...mutedText);
  const submittedStr = new Date(record.submittedAtIso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  doc.text(
    `Application No: ${record.applicationNo}   |   Submitted: ${submittedStr}   |   Status: ${record.status}`,
    pageW / 2,
    62,
    { align: 'center' }
  );

  autoTable(doc, {
    startY: 67,
    margin: { left: 16, right: 16 },
    head: [['1. STUDENT PARTICULARS', 'DETAILS']],
    body: [
      ['Student Full Name', pdfAsciiSafe(record.studentName)],
      ['Gender', pdfAsciiSafe(record.gender)],
      ['Date of Birth', formatDisplayDate(record.dateOfBirth, 'en')],
      ['Applying For Class', `${pdfAsciiSafe(record.className)} (${pdfAsciiSafe(record.medium)} Medium)`],
      ['Academic Year', pdfAsciiSafe(record.academicYear)],
      ['Category', pdfAsciiSafe(record.category)],
      ['Previous School', pdfAsciiSafe(record.previousSchool)],
      ['Previous Class Passed', pdfAsciiSafe(record.previousClass)],
    ],
    theme: 'grid',
    headStyles: { fillColor: navy, textColor: [255, 255, 255], fontSize: 9, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.5, textColor: slateText, lineColor: [203, 213, 225], lineWidth: 0.2 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 55 },
      1: { cellWidth: pageW - 32 - 55 },
    },
  });

  const yAfterStudent = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 130;

  autoTable(doc, {
    startY: yAfterStudent + 5,
    margin: { left: 16, right: 16 },
    head: [['2. PARENT / GUARDIAN & CONTACT DETAILS', 'DETAILS']],
    body: [
      ["Father's Full Name", pdfAsciiSafe(record.fatherName)],
      ["Mother's Full Name", pdfAsciiSafe(record.motherName)],
      ['Primary Mobile No.', pdfAsciiSafe(record.parentPhone)],
      ['Alternate Phone No.', pdfAsciiSafe(record.alternatePhone)],
      ['Parent Email', pdfAsciiSafe(record.parentEmail)],
      ['Parent Occupation', pdfAsciiSafe(record.parentOccupation)],
      ['Residential Address', pdfAsciiSafe(record.address)],
      ['City / Village & PIN', `${pdfAsciiSafe(record.city)} - ${pdfAsciiSafe(record.pincode)}`],
    ],
    theme: 'grid',
    headStyles: { fillColor: navy, textColor: [255, 255, 255], fontSize: 9, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 2.5, textColor: slateText, lineColor: [203, 213, 225], lineWidth: 0.2 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 55 },
      1: { cellWidth: pageW - 32 - 55 },
    },
  });

  const yAfterParents = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 210;

  if (record.adminRemarks) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...navy);
    doc.text('School Office Remarks:', 16, yAfterParents + 9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...slateText);
    doc.text(pdfAsciiSafe(record.adminRemarks), 16, yAfterParents + 15, {
      maxWidth: pageW - 32,
    });
  }

  const sigY = 258;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  const sigPositions = [42, pageW - 42];
  const sigLabels = ['Parent / Guardian Signature', 'Principal / Admission Office'];

  sigPositions.forEach((x, idx) => {
    doc.line(x - 26, sigY, x + 26, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...navy);
    doc.text(sigLabels[idx], x, sigY + 5, { align: 'center' });
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  doc.text(
    `Online Admission Receipt · ${record.applicationNo} · Shanti Hindi / Marathi Medium & High School (Est. 1970)`,
    pageW / 2,
    277,
    { align: 'center' }
  );

  doc.save(`Shanti_School_Admission_${record.applicationNo}.pdf`);
}

export async function downloadLeavingCertificatePdf(record: {
  applicationNo: string;
  lcNumber: string;
  lcIssuedAtIso: string;
  studentName: string;
  gender: string;
  dateOfBirth: string;
  className: string;
  medium: string;
  academicYear: string;
  category: string;
  previousSchool: string;
  previousClass: string;
  fatherName: string;
  motherName: string;
  parentPhone: string;
  address: string;
  city: string;
  pincode: string;
  adminRemarks: string;
}): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [11, 31, 58];
  const gold: [number, number, number] = [217, 119, 6];
  const slateText: [number, number, number] = [30, 41, 59];
  const mutedText: [number, number, number] = [100, 116, 139];

  const logoDataUrl = await loadCircularLogoDataUrl();

  doc.setDrawColor(...navy);
  doc.setLineWidth(0.9);
  doc.rect(10, 10, pageW - 20, 277);
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.4);
  doc.rect(12, 12, pageW - 24, 273);

  doc.setFillColor(...navy);
  doc.rect(12, 12, pageW - 24, 34, 'F');

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', 17, 16, 26, 26);
  }

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('SHANTI SHIKSHAN PRACHAR MANDAL', pageW / 2 + 8, 21, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13.5);
  doc.text('SHANTI HINDI / MARATHI MEDIUM & HIGH SCHOOL', pageW / 2 + 8, 29, {
    align: 'center',
  });

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'ESTABLISHED : 1970  |  OFFICIAL SCHOOL LEAVING CERTIFICATE (LC)',
    pageW / 2 + 8,
    36,
    { align: 'center' }
  );

  doc.setFillColor(...gold);
  doc.rect(12, 46, pageW - 24, 1.5, 'F');

  doc.setTextColor(...navy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SCHOOL LEAVING CERTIFICATE (LC)', pageW / 2, 57, { align: 'center' });

  const issuedDate = record.lcIssuedAtIso
    ? new Date(record.lcIssuedAtIso).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(22, 101, 52);
  doc.text(
    `LC No: ${record.lcNumber || 'PENDING'}   |   Admission App No: ${record.applicationNo}   |   Issue Date: ${issuedDate}`,
    pageW / 2,
    64,
    { align: 'center' }
  );

  autoTable(doc, {
    startY: 70,
    margin: { left: 16, right: 16 },
    head: [['SR.', 'OFFICIAL STUDENT & ADMISSION REGISTER DETAILS', 'RECORDED VALUE']],
    body: [
      ['01', 'LC / Register Certificate Number', pdfAsciiSafe(record.lcNumber)],
      ['02', 'Admission Application No.', pdfAsciiSafe(record.applicationNo)],
      ['03', 'Name of Pupil (In Full)', pdfAsciiSafe(record.studentName)],
      ['04', "Father's Full Name", pdfAsciiSafe(record.fatherName)],
      ['05', "Mother's Full Name", pdfAsciiSafe(record.motherName)],
      ['06', 'Gender & Category', `${pdfAsciiSafe(record.gender)}  |  ${pdfAsciiSafe(record.category)}`],
      ['07', 'Date of Birth (Verified)', formatDisplayDate(record.dateOfBirth, 'en')],
      ['08', 'Admitted Class & Medium', `${pdfAsciiSafe(record.className)} (${pdfAsciiSafe(record.medium)} Medium)`],
      ['09', 'Academic Year', pdfAsciiSafe(record.academicYear)],
      ['10', 'Previous School Attended', pdfAsciiSafe(record.previousSchool)],
      ['11', 'Previous Class Passed', pdfAsciiSafe(record.previousClass)],
      ['12', 'Parent Contact Number', pdfAsciiSafe(record.parentPhone)],
      ['13', 'Residential Address', `${pdfAsciiSafe(record.address)}, ${pdfAsciiSafe(record.city)} - ${pdfAsciiSafe(record.pincode)}`],
      ['14', 'Admission Approval Status', 'APPROVED & VERIFIED BY SCHOOL ADMINISTRATION'],
      ['15', 'Office / Principal Remarks', pdfAsciiSafe(record.adminRemarks || 'Good Conduct & Satisfactory Progress')],
    ],
    theme: 'grid',
    headStyles: { fillColor: navy, textColor: [255, 255, 255], fontSize: 8.5, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3, textColor: slateText, lineColor: [203, 213, 225], lineWidth: 0.2 },
    columnStyles: {
      0: { halign: 'center', fontStyle: 'bold', cellWidth: 12, fillColor: [248, 250, 252] },
      1: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 66 },
      2: { cellWidth: pageW - 32 - 78 },
    },
  });

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(...mutedText);
  doc.text(
    'Certified that the above information is in accordance with the School General Admission Register upon approval of online admission.',
    16,
    236,
    { maxWidth: pageW - 32 }
  );

  const sigY = 258;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  const sigPositions = [38, pageW / 2, pageW - 38];
  const sigLabels = ['Class Teacher', 'Admission Clerk', 'Principal (With Seal)'];

  sigPositions.forEach((x, idx) => {
    doc.line(x - 22, sigY, x + 22, sigY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...navy);
    doc.text(sigLabels[idx], x, sigY + 5, { align: 'center' });
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  doc.text(
    `Auto-Generated LC · ${record.lcNumber} · Shanti Hindi / Marathi Medium & High School (Est. 1970)`,
    pageW / 2,
    277,
    { align: 'center' }
  );

  doc.save(`Shanti_School_LC_${record.lcNumber || record.applicationNo}.pdf`);
}


