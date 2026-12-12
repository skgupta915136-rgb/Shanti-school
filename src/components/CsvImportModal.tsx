import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SCHOOL_CLASSES } from '../data/schoolConstants';
import type { MarksheetInput, MediumType } from '../types/marksheet';
import { isValidDob, parseCsvMarksheets } from '../utils/marksheetLogic';
import {
  buildValidatedMarksheetsFromPdf,
  extractPdfMarksheetsFromFile,
  type PdfImportMetadata,
  type PdfParsedStudentRow,
} from '../utils/pdfImportParser';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportRows: (items: MarksheetInput[]) => Promise<void>;
}

const CSV_FORMAT_TEMPLATE = [
  'grNumber,rollNumber,studentName,studentNameHi,dateOfBirth,className,division,academicYear,examName,examNameHi,medium,subjects,remarks',
  'GR001,101,Student Full Name,छात्र का नाम,2010-01-15,Std. 10,A,2025-2026,Annual Examination,वार्षिक परीक्षा,Hindi,"HIN:Hindi:हिंदी:100:35:0;MAR:Marathi:मराठी:100:35:0;ENG:English:अंग्रेजी:100:35:0;MAT:Mathematics:गणित:100:35:0;SCI:Science:विज्ञान:100:35:0;SST:Social Studies:सामाजिक विज्ञान:100:35:0",Remarks',
].join('\n');

const DEFAULT_PDF_METADATA: PdfImportMetadata = {
  className: 'Std. 10',
  division: 'A',
  academicYear: '2026-2027',
  examName: 'Annual Examination',
  examNameHi: 'वार्षिक परीक्षा',
  medium: 'Hindi',
};

export function CsvImportModal({
  isOpen,
  onClose,
  onImportRows,
}: CsvImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvText, setCsvText] = useState('');
  const [csvParsedItems, setCsvParsedItems] = useState<MarksheetInput[]>([]);
  const [csvParseErrors, setCsvParseErrors] = useState<string[]>([]);

  // PDF upload state
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [pdfRows, setPdfRows] = useState<PdfParsedStudentRow[]>([]);
  const [pdfMetadata, setPdfMetadata] = useState<PdfImportMetadata>(DEFAULT_PDF_METADATA);
  const [pdfHasDobColumn, setPdfHasDobColumn] = useState(true);
  const [pdfSubjectsSummary, setPdfSubjectsSummary] = useState<string[]>([]);
  const [pdfExtractErrors, setPdfExtractErrors] = useState<string[]>([]);
  const [bulkDefaultDob, setBulkDefaultDob] = useState('2010-01-01');
  const [isParsingPdf, setIsParsingPdf] = useState(false);

  const [isImporting, setIsImporting] = useState(false);

  const isPdfMode = pdfFileName !== null;

  const pdfValidation = useMemo(() => {
    if (!isPdfMode || pdfRows.length === 0) {
      return { items: [] as MarksheetInput[], errors: [] as string[] };
    }
    return buildValidatedMarksheetsFromPdf(pdfRows, pdfMetadata);
  }, [isPdfMode, pdfRows, pdfMetadata]);

  if (!isOpen) return null;

  const parsedItems = isPdfMode ? pdfValidation.items : csvParsedItems;
  const parseErrors = isPdfMode
    ? [...pdfExtractErrors, ...pdfValidation.errors]
    : csvParseErrors;

  const missingDobCount = pdfRows.filter((r) => !isValidDob(r.dateOfBirth)).length;

  const resetAllState = () => {
    setCsvText('');
    setCsvParsedItems([]);
    setCsvParseErrors([]);
    setPdfFileName(null);
    setPdfRows([]);
    setPdfMetadata(DEFAULT_PDF_METADATA);
    setPdfHasDobColumn(true);
    setPdfSubjectsSummary([]);
    setPdfExtractErrors([]);
    setIsParsingPdf(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (isImporting) return;
    resetAllState();
    onClose();
  };

  const handleAnalyzeCsv = (text: string) => {
    setPdfFileName(null);
    setPdfRows([]);
    setPdfExtractErrors([]);
    setCsvText(text);
    if (!text.trim()) {
      setCsvParsedItems([]);
      setCsvParseErrors([]);
      return;
    }
    const { items, errors } = parseCsvMarksheets(text);
    setCsvParsedItems(items);
    setCsvParseErrors(errors);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      setCsvText('');
      setCsvParsedItems([]);
      setCsvParseErrors([]);
      setPdfFileName(file.name);
      setPdfRows([]);
      setPdfExtractErrors([]);
      setIsParsingPdf(true);

      try {
        const result = await extractPdfMarksheetsFromFile(file);
        setPdfMetadata(result.metadata);
        setPdfRows(result.rows);
        setPdfHasDobColumn(result.hasDobColumn);
        setPdfSubjectsSummary(
          result.rows[0]?.subjects.map((s) => `${s.subjectName} (${s.maxMarks})`) ??
            result.detectedSubjectHeaders
        );
        setPdfExtractErrors(result.errors);
      } catch (err) {
        setPdfExtractErrors([
          err instanceof Error
            ? `Unable to read PDF: ${err.message}`
            : 'Unable to parse this PDF file. Please verify it contains selectable text tables.',
        ]);
      } finally {
        setIsParsingPdf(false);
      }
      return;
    }

    const text = await file.text();
    handleAnalyzeCsv(text);
  };

  const handleApplyDefaultDobToEmpty = () => {
    if (!isValidDob(bulkDefaultDob)) return;
    setPdfRows((prev) =>
      prev.map((row) =>
        isValidDob(row.dateOfBirth) ? row : { ...row, dateOfBirth: bulkDefaultDob }
      )
    );
  };

  const handleRowDobChange = (rowIndex: number, nextDob: string) => {
    setPdfRows((prev) =>
      prev.map((row) =>
        row.rowIndex === rowIndex ? { ...row, dateOfBirth: nextDob } : row
      )
    );
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([CSV_FORMAT_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shanti_school_marksheets_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = async () => {
    if (parsedItems.length === 0) return;
    setIsImporting(true);
    try {
      await onImportRows(parsedItems);
      resetAllState();
      onClose();
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 bg-[#0B1F3A] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-amber-400" />
            <h2 id="csv-modal-title" className="font-display text-lg font-bold">
              Bulk CSV / PDF Marksheet Import
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bulk import dialog"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0B1F3A] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Choose CSV or PDF File</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv,.pdf,application/pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {isPdfMode && (
                <button
                  type="button"
                  onClick={resetAllState}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Clear PDF</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV Template</span>
            </button>
          </div>

          {!isPdfMode ? (
            <div>
              <label
                htmlFor="csv-textarea"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Or paste CSV rows below (for PDFs, use "Choose CSV or PDF File" above)
              </label>
              <textarea
                id="csv-textarea"
                rows={6}
                value={csvText}
                onChange={(e) => handleAnalyzeCsv(e.target.value)}
                placeholder={CSV_FORMAT_TEMPLATE}
                className="w-full p-3 rounded-lg border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Selected PDF File Summary */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-5 h-5 text-[#0B1F3A] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0B1F3A] truncate">
                      {pdfFileName}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {isParsingPdf
                        ? 'Reading marksheet table from PDF...'
                        : `${pdfRows.length} student row(s) detected · ${pdfSubjectsSummary.length} subject(s)`}
                    </p>
                  </div>
                </div>
                {isParsingPdf && (
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B1F3A] shrink-0" />
                )}
              </div>

              {!isParsingPdf && pdfRows.length > 0 && (
                <>
                  {/* Detected Metadata Controls */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Class
                      </label>
                      <select
                        aria-label="PDF Class"
                        value={pdfMetadata.className}
                        onChange={(e) =>
                          setPdfMetadata((prev) => ({
                            ...prev,
                            className: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800"
                      >
                        {SCHOOL_CLASSES.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Division
                      </label>
                      <input
                        type="text"
                        aria-label="PDF Division"
                        value={pdfMetadata.division}
                        onChange={(e) =>
                          setPdfMetadata((prev) => ({
                            ...prev,
                            division: e.target.value.toUpperCase(),
                          }))
                        }
                        maxLength={10}
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Academic Year
                      </label>
                      <input
                        type="text"
                        aria-label="PDF Academic Year"
                        value={pdfMetadata.academicYear}
                        onChange={(e) =>
                          setPdfMetadata((prev) => ({
                            ...prev,
                            academicYear: e.target.value,
                          }))
                        }
                        placeholder="2026-2027"
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Examination
                      </label>
                      <input
                        type="text"
                        aria-label="PDF Examination"
                        value={pdfMetadata.examName}
                        onChange={(e) =>
                          setPdfMetadata((prev) => ({
                            ...prev,
                            examName: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Medium
                      </label>
                      <select
                        aria-label="PDF Medium"
                        value={pdfMetadata.medium}
                        onChange={(e) =>
                          setPdfMetadata((prev) => ({
                            ...prev,
                            medium: e.target.value as MediumType,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-medium text-slate-800"
                      >
                        <option value="Hindi">Hindi</option>
                        <option value="Marathi">Marathi</option>
                        <option value="English">English</option>
                      </select>
                    </div>
                  </div>

                  {/* Detected Subjects Summary */}
                  {pdfSubjectsSummary.length > 0 && (
                    <div className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <span className="font-semibold text-slate-800">
                        Detected Subjects &amp; Max Marks:{' '}
                      </span>
                      {pdfSubjectsSummary.join(', ')}
                    </div>
                  )}

                  {/* Missing DOB Warning + Quick Fill */}
                  {(!pdfHasDobColumn || missingDobCount > 0) && (
                    <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2.5">
                      <div className="flex items-start gap-2 text-xs text-amber-900">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <p>
                          {!pdfHasDobColumn
                            ? 'This PDF does not contain a Date of Birth (DOB) column. Students need Date of Birth along with GR Number to search their marksheet. Enter each student’s DOB below or apply a default DOB to empty rows.'
                            : `${missingDobCount} row(s) are missing a valid Date of Birth. Fill them below before importing.`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="pdf-default-dob"
                          className="text-[11px] font-semibold text-amber-900"
                        >
                          Default DOB for empty rows:
                        </label>
                        <input
                          id="pdf-default-dob"
                          type="date"
                          value={bulkDefaultDob}
                          onChange={(e) => setBulkDefaultDob(e.target.value)}
                          className="px-2.5 py-1 rounded border border-amber-300 bg-white text-xs text-slate-800"
                        />
                        <button
                          type="button"
                          onClick={handleApplyDefaultDobToEmpty}
                          className="px-3 py-1 rounded bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold cursor-pointer"
                        >
                          Apply to Empty Rows
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Parsed Student Preview Table with Editable DOB */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="max-h-56 overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Roll</th>
                            <th className="px-3 py-2 font-semibold">GR No.</th>
                            <th className="px-3 py-2 font-semibold">Student Name</th>
                            <th className="px-3 py-2 font-semibold">Total Marks</th>
                            <th className="px-3 py-2 font-semibold">Date of Birth *</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {pdfRows.map((row) => {
                            const dobOk = isValidDob(row.dateOfBirth);
                            return (
                              <tr key={row.rowIndex} className="hover:bg-slate-50">
                                <td className="px-3 py-1.5 text-slate-600">{row.rollNumber}</td>
                                <td className="px-3 py-1.5 font-mono font-semibold text-[#0B1F3A]">
                                  {row.grNumber}
                                </td>
                                <td className="px-3 py-1.5 font-medium text-slate-800">
                                  {row.studentName}
                                </td>
                                <td className="px-3 py-1.5 text-slate-700">
                                  {row.computedTotal} / {row.computedMaxTotal}
                                </td>
                                <td className="px-3 py-1.5">
                                  <input
                                    type="date"
                                    aria-label={`Date of Birth for ${row.studentName}`}
                                    value={row.dateOfBirth}
                                    onChange={(e) =>
                                      handleRowDobChange(row.rowIndex, e.target.value)
                                    }
                                    className={`px-2 py-1 rounded border text-xs ${
                                      dobOk
                                        ? 'border-emerald-300 bg-emerald-50/40 text-slate-800'
                                        : 'border-red-300 bg-red-50 text-red-900'
                                    }`}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {parseErrors.length > 0 && !(isPdfMode && missingDobCount > 0 && parseErrors.every((e) => e.includes('Date of Birth'))) && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 max-h-32 overflow-y-auto space-y-1">
              {parseErrors.map((err, i) => (
                <p key={i}>{err}</p>
              ))}
            </div>
          )}

          {parsedItems.length > 0 && parseErrors.length === 0 && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              Ready to publish {parsedItems.length} validated student marksheet(s).
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                parsedItems.length === 0 ||
                isImporting ||
                isParsingPdf ||
                (isPdfMode && parseErrors.length > 0)
              }
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {isImporting && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
              <span>Import {parsedItems.length} Record(s)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
