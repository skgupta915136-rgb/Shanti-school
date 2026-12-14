import fs from 'node:fs';
import path from 'node:path';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const NAVY = [11, 31, 58];
const GOLD = [217, 119, 6];
const SLATE_DARK = [15, 23, 42];
const SLATE_MUTED = [71, 85, 105];
const SLATE_LIGHT = [248, 250, 252];
const BORDER = [203, 213, 225];

const PRIMARY_URL = 'https://shantihindischool.vercel.app/';
const MIRROR_URL = 'https://ais-pre-wb77kld4uzokj76tzvkpw5-235929025815.asia-east1.run.app';
const DEV_EMAIL = 's.k.gupta915136@gmail.com';
const SCHOOL_NAME = 'SHANTI HINDI / MARATHI MEDIUM & HIGH SCHOOL';
const ORG_NAME = 'SHANTI SHIKSHAN PRACHAR MANDAL';

const LOGO_PATH = path.resolve(
  process.cwd(),
  'public/assets/aistudio/Screenshot_2026-12-04_131055_f62a2fdc.png'
);
const LOGO_DATA_URL = fs.existsSync(LOGO_PATH)
  ? `data:image/png;base64,${fs.readFileSync(LOGO_PATH).toString('base64')}`
  : null;

function drawPageHeader(doc, { eyebrow, title, rightLabel, showLogo = false }) {
  const pageWidth = doc.internal.pageSize.getWidth();

  // Outer page frame
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.rect(8, 8, pageWidth - 16, 281);

  // Navy header band
  doc.setFillColor(...NAVY);
  doc.rect(8, 8, pageWidth - 16, 26, 'F');

  // Gold accent strip
  doc.setFillColor(...GOLD);
  doc.rect(8, 34, pageWidth - 16, 1.8, 'F');

  const textX = showLogo && LOGO_DATA_URL ? 34 : 14;
  if (showLogo && LOGO_DATA_URL) {
    doc.addImage(LOGO_DATA_URL, 'PNG', 13, 11.5, 17, 17);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(251, 191, 36);
  doc.text(eyebrow, textX, 17);

  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(title, textX, 26.5);

  if (rightLabel) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(226, 232, 240);
    doc.text(rightLabel, pageWidth - 14, 17, { align: 'right' });
  }
}

function drawFooter(doc, pageNum, totalPages, label) {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Page ${pageNum} of ${totalPages} — ${label}`,
    pageWidth / 2,
    285,
    { align: 'center' }
  );
}

function drawSectionHeading(doc, text, y) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text(text, 14, y);
  return y + 5;
}

function drawWrappedParagraph(doc, text, x, y, maxWidth, lineHeight = 4.6, fontSize = 9.2) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(...SLATE_DARK);
  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
}

function drawInvoicePage(doc, { pageNum, totalPages, footerLabel }) {
  drawPageHeader(doc, {
    eyebrow: 'SHANTI SCHOOL ONLINE MARKSHEET PORTAL',
    title: 'PROJECT INVOICE / BILL',
    rightLabel: 'Invoice No: INV-2026-001',
    showLogo: true,
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_DARK);
  doc.text('Invoice Date: ____ / ____ / 2026', 196, 44, { align: 'right' });

  // From / Bill To box
  doc.setFillColor(...SLATE_LIGHT);
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.roundedRect(14, 48, 182, 39, 1.5, 1.5, 'FD');
  doc.line(105, 48, 105, 87);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(...NAVY);
  doc.text('FROM (SERVICE PROVIDER / DEVELOPER)', 18, 55);
  doc.text('BILL TO (CLIENT / SCHOOL)', 109, 55);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  doc.setTextColor(...SLATE_DARK);
  doc.text('Name / Firm: _______________________________', 18, 63);
  doc.text(`Email: ${DEV_EMAIL}`, 18, 68.5);
  doc.text('Phone: ____________________________________', 18, 74);
  doc.text('Address: __________________________________', 18, 79.5);

  doc.text(`Organization: ${ORG_NAME}`, 109, 63);
  doc.text('School: Shanti Hindi / Marathi Medium & High School', 109, 68.5);
  doc.text('Attn: Principal / Management Trustee', 109, 74);
  doc.text('Phone / Address: __________________________', 109, 79.5);

  autoTable(doc, {
    startY: 93,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.8,
      cellPadding: 3,
    },
    bodyStyles: {
      textColor: SLATE_DARK,
      fontSize: 8.4,
      cellPadding: 3,
      lineColor: BORDER,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { cellWidth: 118 },
      2: { halign: 'center', cellWidth: 14 },
      3: { halign: 'right', cellWidth: 38, fontStyle: 'bold' },
    },
    head: [['Sr.', 'Description of Software & Services', 'Qty', 'Amount (INR)']],
    body: [
      [
        '1',
        'Shanti School Online Marksheet Portal — Design, Development & Deployment\n' +
          '• Public Student Marksheet Search Portal (GR Number & Date of Birth check)\n' +
          '• Official Printable A4 Certificate & Bilingual UI (English & Hindi)\n' +
          '• Protected Admin Dashboard (/admin) with Firebase Auth & RBAC Allowlist\n' +
          '• Individual Marksheet Upload, Edit, Delete, Class-wise Analytics (Std. 1–10)\n' +
          '• Bulk CSV & Tabular Marksheet PDF Import + One-Click Class/Division Bulk PDF',
        '1',
        'Rs. 15,000.00',
      ],
      [
        '2',
        'School Data Vault, Security Hardening & Live Production Handover\n' +
          '• AES-256-GCM Encrypted Data Vault (24h Auto-Backup + 1-Year Auto-Expiry)\n' +
          '• Student Backup Finder (GR No., DOB & Class-Wise), Restore & Audit Trail\n' +
          `• Live URLs: ${PRIMARY_URL}\n` +
          `  Mirror: ${MIRROR_URL}`,
        '1',
        'Included',
      ],
      ['', 'Sub-Total', '', 'Rs. 15,000.00'],
      ['', 'Advance Paid (if any)', '', 'Rs. _________'],
      [
        '',
        { content: 'TOTAL BALANCE PAYABLE', styles: { fontStyle: 'bold', fillColor: SLATE_LIGHT } },
        { content: '', styles: { fillColor: SLATE_LIGHT } },
        { content: 'Rs. 15,000.00', styles: { fontStyle: 'bold', fillColor: SLATE_LIGHT } },
      ],
    ],
  });

  const afterTableY = doc.lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...SLATE_DARK);
  doc.text('Amount in Words:', 14, afterTableY);
  doc.setFont('helvetica', 'normal');
  doc.text('Rupees Fifteen Thousand Only (or as mutually agreed).', 45, afterTableY);

  // Payment instructions box
  const payY = afterTableY + 6;
  doc.setFillColor(...SLATE_LIGHT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(14, payY, 182, 29, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...NAVY);
  doc.text('PAYMENT INSTRUCTIONS', 18, payY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(...SLATE_DARK);
  doc.text('UPI ID / GPay / PhonePe: __________________________________________________', 18, payY + 14);
  doc.text('Bank Name & Account No.: _________________________________________________', 18, payY + 19.5);
  doc.text('IFSC Code: _______________________   Payment Mode: UPI / NEFT / Cheque', 18, payY + 25);

  // Signature lines
  const sigY = 268;
  doc.setDrawColor(100, 116, 139);
  doc.line(16, sigY, 82, sigY);
  doc.line(128, sigY, 194, sigY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY);
  doc.text('Receiver / School Stamp & Signature', 49, sigY + 5, { align: 'center' });
  doc.text('Authorized Signatory (Developer)', 161, sigY + 5, { align: 'center' });

  drawFooter(doc, pageNum, totalPages, footerLabel);
}

function drawAgreementPage(doc, { pageNum, totalPages, footerLabel }) {
  drawPageHeader(doc, {
    eyebrow: 'SHANTI SCHOOL ONLINE MARKSHEET PORTAL',
    title: 'WEBSITE SALE & SERVICE AGREEMENT',
    rightLabel: 'Shanti School Portal',
    showLogo: false,
  });

  let y = 44;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...SLATE_DARK);
  doc.text(
    'This Website Development, Handover & Service Agreement ("Agreement") is entered into on ____ / ____ / 2026 between:',
    14,
    y
  );
  y += 5;

  doc.setFillColor(...SLATE_LIGHT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(14, y, 182, 27, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...NAVY);
  doc.text('1. Developer (Service Provider):', 18, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE_DARK);
  doc.text(
    `Name: ___________________________________    Email: ${DEV_EMAIL}`,
    18,
    y + 12
  );
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...NAVY);
  doc.text('2. Client (School):', 18, y + 18.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE_DARK);
  doc.text(
    'Shanti Hindi / Marathi Medium & High School (Shanti Shikshan Prachar Mandal), Est. 1970',
    18,
    y + 24
  );

  y += 35;

  y = drawSectionHeading(doc, '1. Scope of Work & Deliverables', y);
  y = drawWrappedParagraph(
    doc,
    `The Developer delivers the complete Shanti School Online Marksheet Portal hosted live at ${PRIMARY_URL} (with cloud preview mirror at ${MIRROR_URL}), including: (a) Student Marksheet Verification Portal using GR Number and Date of Birth; (b) Official printable A4 certificate and PDF download; (c) English & Hindi bilingual interface; (d) Role-restricted Admin Dashboard (/admin) with Firebase Authentication; (e) Marksheet upload, edit, delete, Std. 1–10 analytics, Bulk CSV & Tabular Marksheet PDF Import, and Class/Division Bulk PDF download; and (f) Encrypted School Data Vault with automatic 24-hour/batch backups, 1-year auto-expiry, Student Backup Finder, PDF archive download, and audit log.`,
    14,
    y,
    182
  );
  y += 5;

  y = drawSectionHeading(doc, '2. Project Fee & Payment Terms', y);
  y = drawWrappedParagraph(
    doc,
    'The agreed one-time fee for portal setup and handover is Rs. 15,000/- (or agreed sum Rs. __________). Payment Schedule: Rs. 5,000/- advance upon confirmation, and Rs. 10,000/- balance upon final portal handover and Admin login verification. Optional Annual Maintenance & Result Upload Support from Year 2 onwards is Rs. 4,000/- per year if opted by the Client. Any custom domain name (.edu.in / .org / .com) registration or renewal fee is separate.',
    14,
    y,
    182
  );
  y += 5;

  y = drawSectionHeading(doc, '3. Ownership, Admin Access & Data Privacy', y);
  y = drawWrappedParagraph(
    doc,
    'Upon full payment, the Client holds full operational control of the Admin Dashboard and all uploaded student records. Student data is stored in Google Cloud Firestore protected by default-deny rules ensuring students view only their own verified marksheet using exact GR Number and Date of Birth. Vault backups are AES-256-GCM encrypted and retained for 1 year before automatic expiry. The Client is responsible for safeguarding admin login credentials and verifying accuracy of uploaded marks.',
    14,
    y,
    182
  );
  y += 5;

  y = drawSectionHeading(doc, '4. Post-Delivery Support & Revisions', y);
  y = drawWrappedParagraph(
    doc,
    'The Developer provides 30 days of complimentary technical bug-fix support from the handover date for existing portal features. Any new modules or major structural changes outside the above scope will be estimated and billed separately.',
    14,
    y,
    182
  );
  y += 5;

  y = drawSectionHeading(doc, '5. Acceptance & Signatures', y);
  y = drawWrappedParagraph(
    doc,
    'By signing below, both parties acknowledge that they have reviewed the live portal functionality, security architecture, and backup controls, and agree to the terms of this Agreement.',
    14,
    y,
    182
  );

  autoTable(doc, {
    startY: Math.max(y + 6, 224),
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.8,
      cellPadding: 3.2,
    },
    bodyStyles: {
      textColor: SLATE_DARK,
      fontSize: 8.8,
      cellPadding: 4,
      lineColor: BORDER,
      lineWidth: 0.3,
    },
    columnStyles: {
      0: { cellWidth: 91 },
      1: { cellWidth: 91 },
    },
    head: [['FOR DEVELOPER (SERVICE PROVIDER)', 'FOR CLIENT (SCHOOL MANAGEMENT)']],
    body: [
      [
        'Name: _______________________________\n\nSignature: ___________________________\n\nDate: ____ / ____ / 2026',
        'Name & Designation: __________________\n\nSignature & School Stamp: _____________\n\nDate: ____ / ____ / 2026',
      ],
    ],
  });

  drawFooter(doc, pageNum, totalPages, footerLabel);
}

function drawSecurityControlsPage(doc, { pageNum, totalPages, footerLabel }) {
  drawPageHeader(doc, {
    eyebrow: `${SCHOOL_NAME} (EST. 1970)`,
    title: 'PORTAL SECURITY, ENCRYPTION & PRIVACY PAPER',
    rightLabel: 'Official Technical Assurance',
    showLogo: false,
  });

  doc.setFillColor(...SLATE_LIGHT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(14, 41, 182, 23, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.7);
  doc.setTextColor(...NAVY);
  doc.text('Institution:', 18, 47.5);
  doc.text('Primary Live URL:', 18, 53.5);
  doc.text('Security Standard:', 18, 59.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...SLATE_DARK);
  doc.text(`${ORG_NAME} — Shanti Hindi / Marathi Medium & High School`, 52, 47.5);
  doc.text(`${PRIMARY_URL}  |  Firestore Project: coherent-cortex-6mln4`, 52, 53.5);
  doc.text('Firebase Auth + Firestore Default-Deny + SHA-256 Lookup + AES-256-GCM Vault', 52, 59.5);

  let y = 71;
  y = drawSectionHeading(doc, '1. Executive Security Summary', y);
  y = drawWrappedParagraph(
    doc,
    'This Security Paper certifies the data protection, encryption, access control, and privacy safeguards implemented in the Shanti School Online Marksheet Portal. The system uses a Zero-Trust, Default-Deny database model so only authorized school administrators manage marksheets and backups, while students strictly view only their own verified marksheet.',
    14,
    y,
    182
  );

  y += 4;
  y = drawSectionHeading(doc, '2. Implemented Security & Backup Controls', y);

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.4,
      cellPadding: 2.5,
    },
    bodyStyles: {
      textColor: SLATE_DARK,
      fontSize: 7.9,
      cellPadding: 2.4,
      lineColor: BORDER,
      lineWidth: 0.25,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 34, fontStyle: 'bold', textColor: NAVY },
      1: { cellWidth: 78 },
      2: { cellWidth: 70 },
    },
    head: [['Security Layer', 'Implemented Safeguard', 'Protection Guarantee']],
    body: [
      [
        '1. Admin Login & RBAC Lock',
        'Firebase Auth (Email/Password & Google) + explicit /admins/{uid} allowlist. Public signup is disabled.',
        'Unauthorized users are signed out immediately and cannot access /admin or read master collections.',
      ],
      [
        '2. Student Record Isolation',
        'Public lookup uses a 64-char SHA-256 hash derived from exact GR Number + Date of Birth (YYYY-MM-DD).',
        'Students cannot browse, list, or guess other students’ marksheets. Collection listing is blocked.',
      ],
      [
        '3. Master Database Protection',
        'Master /marksheets enforces isAdmin() on get, list, create, update, and delete in Firestore Rules.',
        'Direct API queries outside the UI are blocked by Google Cloud Firestore with PERMISSION_DENIED.',
      ],
      [
        '4. Default-Deny Firewall Rules',
        'Root match /{document=**} denies all reads & writes; only 7 explicitly validated collections are opened.',
        'Prevents accidental data exposure on any unconfigured path or collection.',
      ],
      [
        '5. Schema & Marks Validation',
        'Firestore Rules verify field keys, types, regex (GR, DOB, Year), passing bounds, and immutable timestamps.',
        'Blocks malformed payloads, tampered totals, or forged audit timestamps.',
      ],
      [
        '6. AES-256-GCM Data Vault',
        'Backups are encrypted in-browser with AES-256-GCM + SHA-256 checksum before storing in /vault_backups.',
        'Even raw database snapshots remain unreadable without verified vault decryption & checksum check.',
      ],
      [
        '7. 1-Year Expiry & Audit Trail',
        'Backups store expiresAt (+1 year) and auto-purge; /vault_audit_logs is strictly append-only (no edits/deletes).',
        'Outdated archives expire after 1 year; all downloads, restores, and deletions stay permanently audited.',
      ],
      [
        '8. Zero Secrets in Frontend',
        'No admin passwords, private keys, or hardcoded student marksheets exist in browser source code.',
        'Eliminates credential leakage via browser developer tools or static bundle inspection.',
      ],
      [
        '9. Encrypted HTTPS Transport',
        'All Vercel hosting traffic, Firebase Auth tokens, and Firestore API calls run strictly over TLS/HTTPS.',
        'Protects student details and marksheets from interception over public or home networks.',
      ],
    ],
  });

  drawFooter(doc, pageNum, totalPages, footerLabel);
}

function drawGovernanceAndMatrixPage(doc, { pageNum, totalPages, footerLabel }) {
  drawPageHeader(doc, {
    eyebrow: `${SCHOOL_NAME} (EST. 1970)`,
    title: 'DATABASE ACCESS MATRIX & GOVERNANCE',
    rightLabel: 'School Administration Copy',
    showLogo: false,
  });

  let y = 43;
  y = drawSectionHeading(doc, '3. Role-Based Access Control (RBAC) & Admin Ownership', y);
  const bulletsRbac = [
    '• Exclusivity for School Management: Only pre-authorized school administrator accounts in /admins/{uid} (and primary admin) can view, upload, edit, delete, or back up student marksheets.',
    '• Instant Rejection of Unauthorized Accounts: Non-admin logins are immediately signed out on detection with zero dashboard data exposed.',
    '• Controlled Admin Delegation: Existing verified admins can add or revoke school staff UIDs inside "Authorized Admins" (self-deletion is blocked by rule to prevent lockout).',
    '• Clean Separation of Duties: Students have read-only single-document access via exact SHA-256 lookup hash; public write access is never granted.',
  ];
  for (const line of bulletsRbac) {
    y = drawWrappedParagraph(doc, line, 14, y, 182, 4.4, 8.8) + 1.5;
  }

  y += 3;
  y = drawSectionHeading(doc, '4. Complete Firestore Collection Access Matrix (7 Collections)', y);

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.3,
      cellPadding: 2.4,
    },
    bodyStyles: {
      textColor: SLATE_DARK,
      fontSize: 7.9,
      cellPadding: 2.3,
      lineColor: BORDER,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: 54, fontStyle: 'bold', textColor: NAVY },
      1: { cellWidth: 44 },
      2: { cellWidth: 84 },
    },
    head: [['Firestore Collection', 'Public / Student Access', 'Authorized Admin Access & Rule Guarantees']],
    body: [
      [
        '/admins/{adminUid}',
        'Denied (No read/write)',
        'Verified Admins can list, add, update role, or remove other admins (self-delete blocked).',
      ],
      [
        '/marksheets/{marksheetId}',
        'Denied (No read/write)',
        'Admin-Only Read, List, Create, Update & Delete with strict marks, GR, DOB & year validation.',
      ],
      [
        '/public_marksheets/{lookupHash}',
        'Single GET by exact 64-char SHA-256 hash only; LIST denied',
        'Admin-Only Create, Update & Delete synchronized automatically whenever marksheets change.',
      ],
      [
        '/vault_settings/{settingId}',
        'Denied (No read/write)',
        'Admin GET & Create once (immutable vault encryption configuration; update & delete blocked).',
      ],
      [
        '/vault_backups/{backupId}',
        'Denied (No read/write)',
        'Admin Read/List, Create (with 1-year expiresAt bounds), Delete (audited). Updates blocked.',
      ],
      [
        '/vault_schedule/{scheduleId}',
        'Denied (No read/write)',
        'Admin Read, Create & Update 24-hour auto-backup status/schedule. Delete blocked.',
      ],
      [
        '/vault_audit_logs/{logId}',
        'Denied (No read/write)',
        'Append-only Admin Read & Create for backups, PDF downloads, restores & deletions (no edit/delete).',
      ],
    ],
  });

  y = doc.lastAutoTable.finalY + 7;
  y = drawSectionHeading(doc, '5. Recommended Operational Best Practices for School Staff', y);
  const opsBullets = [
    '• Protect all authorized school administrator accounts with Google 2-Step Verification (2FA) and strong passwords.',
    '• Always click "Logout" after completing result updates on shared school office computers.',
    '• Keep the School Data Vault active: automatic backups run every 24 hours and after bulk imports (>= 5 rows), and backups automatically expire after 1 year (for unattended expiry when closed, enable Firestore TTL on field "expiresAt" in Firebase Console).',
    '• Immediately revoke staff access under "Authorized Admins" if any staff member leaves or changes role.',
  ];
  for (const line of opsBullets) {
    y = drawWrappedParagraph(doc, line, 14, y, 182, 4.4, 8.8) + 1.5;
  }

  y += 3;
  doc.setFillColor(...SLATE_LIGHT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(14, y, 182, 22, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...NAVY);
  doc.text('SECURITY VERIFICATION DECLARATION', 18, y + 6.5);
  drawWrappedParagraph(
    doc,
    'The Developer confirms that the Zero-Trust Firestore rules, AES-256-GCM encrypted School Data Vault, SHA-256 student verification isolation, and admin access controls documented here have been verified and deployed for Shanti Hindi / Marathi Medium & High School.',
    18,
    y + 12,
    174,
    4.2,
    8.5
  );

  drawFooter(doc, pageNum, totalPages, footerLabel);
}

function drawCoverPage(doc, totalPages) {
  drawPageHeader(doc, {
    eyebrow: `${ORG_NAME} · ESTABLISHED 1970`,
    title: 'COMPLETE WEBSITE PAPERWORK & HANDOVER DOSSIER',
    rightLabel: 'Official School Record',
    showLogo: true,
  });

  let y = 43;
  y = drawWrappedParagraph(
    doc,
    'This official paperwork dossier consolidates the complete project documentation for the Shanti Hindi / Marathi Medium & High School Online Marksheet Portal — covering Live Deployment Credentials, Project Invoice, Sale & Service Agreement, Technical Security & Encryption Paper, Firestore Collection Matrix, and School Office Standard Operating Guide.',
    14,
    y,
    182,
    4.6,
    9.2
  );
  y += 4;

  // Deployment Summary Card
  doc.setFillColor(...SLATE_LIGHT);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(14, y, 182, 44, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text('PORTAL DEPLOYMENT & INFRASTRUCTURE SUMMARY', 18, y + 7);

  const metaRows = [
    ['School / Trust:', `${SCHOOL_NAME} (${ORG_NAME})`],
    ['Primary Live URL:', PRIMARY_URL],
    ['Cloud Preview URL:', MIRROR_URL],
    ['Admin Login Path:', '/admin (Role-Restricted · No Public Registration)'],
    ['Database & Auth:', 'Google Cloud Firestore (coherent-cortex-6mln4) + Firebase Auth'],
    ['Developer Contact:', DEV_EMAIL],
  ];

  let my = y + 13.5;
  for (const [k, v] of metaRows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    doc.setTextColor(...NAVY);
    doc.text(k, 18, my);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...SLATE_DARK);
    doc.text(v, 56, my);
    my += 5.2;
  }

  y += 51;
  y = drawSectionHeading(doc, 'Delivered System Modules & Feature Inventory (Std. 1 to Std. 10)', y);

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      cellPadding: 2.6,
    },
    bodyStyles: {
      textColor: SLATE_DARK,
      fontSize: 8.1,
      cellPadding: 2.5,
      lineColor: BORDER,
      lineWidth: 0.25,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 11 },
      1: { cellWidth: 49, fontStyle: 'bold', textColor: NAVY },
      2: { cellWidth: 122 },
    },
    head: [['#', 'Module', 'Delivered Functionality & Capabilities']],
    body: [
      [
        '1',
        'Student Verification Portal',
        'Privacy-locked lookup requiring exact GR Number + Date of Birth (SHA-256 verification). Multi-exam switcher for the same student.',
      ],
      [
        '2',
        'Official Marksheet Certificate',
        'Bilingual (English & Hindi) statement of marks with subject-wise grades, percentage, pass/fail status, print view & instant A4 PDF download.',
      ],
      [
        '3',
        'Examination Records Admin',
        'Protected /admin workspace with KPI dashboard, Std. 1–10 class counts, add/edit/delete marksheets, search & class/division/result filters.',
      ],
      [
        '4',
        'Bulk CSV & Tabular PDF Import',
        'Supports both CSV files/paste and direct tabular marksheet PDF uploads with automatic subject/marks extraction and DOB verification table.',
      ],
      [
        '5',
        'Class & Division Bulk PDF',
        'One-click generation of print-ready multi-student A4 PDF packets grouped by Class (Std. 1–10) & Division or current search filter.',
      ],
      [
        '6',
        'School Data Vault (Tab)',
        'Dedicated encrypted vault tab (AES-256-GCM + SHA-256). Runs 24-hour & batch (>=5 uploads) auto-backups + manual snapshots.',
      ],
      [
        '7',
        '1-Year Expiry & Backup Delete',
        'Automatic purge of backups >= 1 year old + admin Delete Backup button with confirmation and permanent Security Audit Log tracking.',
      ],
      [
        '8',
        'Student Backup Finder',
        'Search encrypted archives by GR Number, Date of Birth & Class-Wise (Std. 1–10), download student Marksheet PDF, or restore deleted records.',
      ],
    ],
  });

  const noteY = doc.lastAutoTable.finalY + 7;
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(245, 158, 11);
  doc.roundedRect(14, noteY, 182, 20, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(146, 64, 14);
  doc.text('DOCUMENT CONTENTS (6 PAGES):', 18, noteY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const contentLines = doc.splitTextToSize(
    'Page 1: Handover Summary  |  Page 2: Project Invoice  |  Page 3: Sale & Service Agreement  |  Page 4: Security Paper  |  Page 5: DB Access Matrix  |  Page 6: Staff Guide & Sign-Off',
    174
  );
  doc.text(contentLines, 18, noteY + 11.5);

  drawFooter(doc, 1, totalPages, 'Complete Website Paperwork & Handover Dossier');
}

function drawStaffSopAndSignOffPage(doc, { pageNum, totalPages, footerLabel }) {
  drawPageHeader(doc, {
    eyebrow: `${SCHOOL_NAME} (EST. 1970)`,
    title: 'STAFF OPERATING GUIDE & FINAL HANDOVER SIGN-OFF',
    rightLabel: 'Office SOP & Acceptance',
    showLogo: false,
  });

  let y = 43;
  y = drawSectionHeading(doc, 'A. Student & Parent Guide (Public Portal)', y);
  y = drawWrappedParagraph(
    doc,
    `1. Open ${PRIMARY_URL} on mobile or computer. 2. Select English or Hindi at top-right if desired. 3. Enter exact GR Number and Date of Birth, then click "View Marksheet". 4. Click "Download Marksheet PDF" or "Print Marksheet" for an official A4 copy.`,
    14,
    y,
    182
  );
  y += 4;

  y = drawSectionHeading(doc, 'B. School Admin Workflow (/admin — Examination Records)', y);
  y = drawWrappedParagraph(
    doc,
    '1. Sign in at /admin using Authorized Admin Email + Password (or Google Account on allowed domains).  2. Click "Upload Marksheet" for a single student, or "Bulk CSV / PDF Import" to upload a CSV or class result PDF directly (fill/apply Date of Birth in the preview table if the PDF lacks a DOB column).  3. Use "One-Click Class & Division Bulk PDF Download" to print all marksheets for any class together.',
    14,
    y,
    182
  );
  y += 4;

  y = drawSectionHeading(doc, 'C. School Data Vault Workflow (Backups, 1-Year Auto-Expiry & Recovery)', y);
  y = drawWrappedParagraph(
    doc,
    '1. Switch to the "Data Vault" tab inside /admin. Backups run automatically every 24 hours and after >= 5 bulk uploads, or click "Create Vault Backup Now".  2. Use "Find Student Backup (GR No., DOB & Class-Wise)" or click any Std. 1–10 class bar to retrieve a deleted/old student marksheet, download its Marksheet PDF, or click "Restore Student" to restore it to live records.  3. Backups older than 1 year auto-delete, or admins can delete any backup file safely (logged in Security Audit Log).',
    14,
    y,
    182
  );

  y += 5;
  y = drawSectionHeading(doc, 'D. Final Handover & Acceptance Checklist', y);

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.4,
      cellPadding: 2.5,
    },
    bodyStyles: {
      textColor: SLATE_DARK,
      fontSize: 8.2,
      cellPadding: 2.4,
      lineColor: BORDER,
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 120 },
      2: { cellWidth: 46, halign: 'center' },
    },
    head: [['Status', 'Handover Verification Item', 'Verified By']],
    body: [
      ['[  OK  ]', `Live Student Portal accessible at ${PRIMARY_URL}`, 'School / Developer'],
      ['[  OK  ]', 'Admin Portal (/admin) login & authorized admin registry verified', 'School Principal'],
      ['[  OK  ]', 'Bulk CSV / PDF Import & Class-wise Bulk A4 PDF download tested', 'Exam In-Charge'],
      ['[  OK  ]', 'School Data Vault AES-256-GCM backup, 1-year expiry & student finder tested', 'School / Developer'],
      ['[  OK  ]', 'Firestore Security Rules deployed & zero-trust isolation verified', 'Developer'],
    ],
  });

  const sigTableY = Math.max(doc.lastAutoTable.finalY + 9, 224);
  autoTable(doc, {
    startY: sigTableY,
    margin: { left: 14, right: 14 },
    theme: 'grid',
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.8,
      cellPadding: 3,
    },
    bodyStyles: {
      textColor: SLATE_DARK,
      fontSize: 8.6,
      cellPadding: 3.8,
      lineColor: BORDER,
      lineWidth: 0.3,
    },
    columnStyles: {
      0: { cellWidth: 91 },
      1: { cellWidth: 91 },
    },
    head: [['DEVELOPER HANDOVER SIGN-OFF', 'SCHOOL AUTHORITY ACCEPTANCE']],
    body: [
      [
        `Name: _______________________________\nEmail: ${DEV_EMAIL}\nSignature: ___________________________\nDate: ____ / ____ / 2026`,
        'Name & Designation: __________________\nSchool: Shanti Hindi / Marathi High School\nSignature & Stamp: ____________________\nDate: ____ / ____ / 2026',
      ],
    ],
  });

  drawFooter(doc, pageNum, totalPages, footerLabel);
}

function saveToBothTargets(doc, filename) {
  const bytes = Buffer.from(doc.output('arraybuffer'));
  for (const dir of ['docs', 'public']) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, filename), bytes);
  }
  console.log(`Generated ${filename} (${bytes.length} bytes) in docs/ and public/`);
}

// 1. Complete 6-page Master Paperwork Dossier PDF
const completeDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
drawCoverPage(completeDoc, 6);
completeDoc.addPage();
drawInvoicePage(completeDoc, {
  pageNum: 2,
  totalPages: 6,
  footerLabel: 'Official Project Invoice (INV-2026-001)',
});
completeDoc.addPage();
drawAgreementPage(completeDoc, {
  pageNum: 3,
  totalPages: 6,
  footerLabel: 'Website Sale & Service Agreement',
});
completeDoc.addPage();
drawSecurityControlsPage(completeDoc, {
  pageNum: 4,
  totalPages: 6,
  footerLabel: 'Portal Security, Encryption & Privacy Paper',
});
completeDoc.addPage();
drawGovernanceAndMatrixPage(completeDoc, {
  pageNum: 5,
  totalPages: 6,
  footerLabel: 'Firestore Database Matrix & Governance',
});
completeDoc.addPage();
drawStaffSopAndSignOffPage(completeDoc, {
  pageNum: 6,
  totalPages: 6,
  footerLabel: 'Staff Operating Guide & Final Handover Sign-Off',
});
saveToBothTargets(completeDoc, 'Shanti_School_Complete_Website_Paperwork.pdf');

// 2. Refresh standalone Invoice & Agreement PDF (2 pages) so existing links stay up-to-date
const invoiceDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
drawInvoicePage(invoiceDoc, {
  pageNum: 1,
  totalPages: 2,
  footerLabel: 'Official Project Invoice',
});
invoiceDoc.addPage();
drawAgreementPage(invoiceDoc, {
  pageNum: 2,
  totalPages: 2,
  footerLabel: 'Website Sale & Service Agreement',
});
saveToBothTargets(invoiceDoc, 'Shanti_School_Invoice_and_Agreement.pdf');

// 3. Refresh standalone Security Paper PDF (2 pages) so existing links stay up-to-date
const secDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
drawSecurityControlsPage(secDoc, {
  pageNum: 1,
  totalPages: 2,
  footerLabel: 'Shanti School Portal Security & Privacy Paper',
});
secDoc.addPage();
drawGovernanceAndMatrixPage(secDoc, {
  pageNum: 2,
  totalPages: 2,
  footerLabel: 'Security Governance & Handover Certificate',
});
saveToBothTargets(secDoc, 'Shanti_School_Security_Paper.pdf');
