import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  SCHOOL_CLASSES,
  SCHOOL_DIVISIONS,
  STANDARD_HIGH_SCHOOL_SUBJECTS,
} from '../data/schoolConstants';
import type { Translations } from '../i18n/translations';
import type { MarksheetInput, MarksheetRecord, MediumType } from '../types/marksheet';
import {
  computeMarksheetTotals,
  evaluateSubject,
  validateMarksheetInput,
} from '../utils/marksheetLogic';

interface MarksheetFormModalProps {
  isOpen: boolean;
  editingRecord: MarksheetRecord | null;
  defaultClassName?: string;
  t: Translations;
  onClose: () => void;
  onSubmit: (input: MarksheetInput, existingRecord: MarksheetRecord | null) => Promise<void>;
}

const CLASS_OPTIONS = SCHOOL_CLASSES;
const DIVISION_OPTIONS = SCHOOL_DIVISIONS;

const DEFAULT_FORM: MarksheetInput = {
  grNumber: '',
  rollNumber: '',
  studentName: '',
  studentNameHi: '',
  dateOfBirth: '',
  className: 'Std. 10',
  division: 'A',
  academicYear: '2025-2026',
  examName: 'Annual Examination',
  examNameHi: 'वार्षिक परीक्षा',
  medium: 'Hindi',
  subjects: STANDARD_HIGH_SCHOOL_SUBJECTS.map((s) => ({
    ...s,
    obtainedMarks: 0,
  })),
  remarks: '',
};

export function MarksheetFormModal({
  isOpen,
  editingRecord,
  defaultClassName,
  t,
  onClose,
  onSubmit,
}: MarksheetFormModalProps) {
  const [form, setForm] = useState<MarksheetInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingRecord) {
      setForm({
        grNumber: editingRecord.grNumber,
        rollNumber: editingRecord.rollNumber,
        studentName: editingRecord.studentName,
        studentNameHi: editingRecord.studentNameHi,
        dateOfBirth: editingRecord.dateOfBirth,
        className: editingRecord.className,
        division: editingRecord.division,
        academicYear: editingRecord.academicYear,
        examName: editingRecord.examName,
        examNameHi: editingRecord.examNameHi,
        medium: editingRecord.medium,
        subjects: editingRecord.subjects.map((s) => ({
          subjectCode: s.subjectCode,
          subjectName: s.subjectName,
          subjectNameHi: s.subjectNameHi,
          maxMarks: s.maxMarks,
          passingMarks: s.passingMarks,
          obtainedMarks: s.obtainedMarks,
        })),
        remarks: editingRecord.remarks,
      });
    } else {
      setForm({
        ...DEFAULT_FORM,
        className: defaultClassName || DEFAULT_FORM.className,
      });
    }
    setErrors({});
  }, [isOpen, editingRecord, defaultClassName]);

  if (!isOpen) return null;

  const evaluatedSubjects = form.subjects.map(evaluateSubject);
  const liveTotals = computeMarksheetTotals(evaluatedSubjects);

  const handleSubjectChange = (
    index: number,
    field: keyof MarksheetInput['subjects'][number],
    value: string | number
  ) => {
    setForm((prev) => {
      const next = [...prev.subjects];
      next[index] = {
        ...next[index],
        [field]: value,
      };
      return { ...prev, subjects: next };
    });
  };

  const handleAddSubject = () => {
    if (form.subjects.length >= 15) return;
    setForm((prev) => ({
      ...prev,
      subjects: [
        ...prev.subjects,
        {
          subjectCode: `SUB${prev.subjects.length + 1}`,
          subjectName: '',
          subjectNameHi: '',
          maxMarks: 100,
          passingMarks: 35,
          obtainedMarks: 0,
        },
      ],
    }));
  };

  const handleRemoveSubject = (idx: number) => {
    if (form.subjects.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((_, i) => i !== idx),
    }));
  };

  const handleLoadPreset = () => {
    setForm((prev) => ({
      ...prev,
      subjects: STANDARD_HIGH_SCHOOL_SUBJECTS.map((s) => ({
        ...s,
        obtainedMarks: 0,
      })),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateMarksheetInput(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSaving(true);
    try {
      await onSubmit(form, editingRecord);
      onClose();
    } catch (err) {
      setErrors({
        submit:
          err instanceof Error ? err.message : 'Unable to save marksheet record.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="marksheet-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#0B1F3A] text-white flex items-center justify-between gap-4 shrink-0">
          <h2 id="marksheet-modal-title" className="font-display text-lg font-bold">
            {editingRecord ? t.editModalTitle : t.createModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close marksheet dialog"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Student Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="form-gr"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.grNoLabel} *
              </label>
              <input
                id="form-gr"
                type="text"
                value={form.grNumber}
                onChange={(e) =>
                  setForm({ ...form, grNumber: e.target.value.toUpperCase() })
                }
                placeholder="SH2026008"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {errors.grNumber && (
                <p className="text-xs text-red-600 mt-1">{errors.grNumber}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="form-roll"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.rollNoLabel} *
              </label>
              <input
                id="form-roll"
                type="text"
                value={form.rollNumber}
                onChange={(e) =>
                  setForm({ ...form, rollNumber: e.target.value.toUpperCase() })
                }
                placeholder="1008"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {errors.rollNumber && (
                <p className="text-xs text-red-600 mt-1">{errors.rollNumber}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="form-dob"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.dobFieldLabel} *
              </label>
              <input
                id="form-dob"
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {errors.dateOfBirth && (
                <p className="text-xs text-red-600 mt-1">{errors.dateOfBirth}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="form-name-en"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.studentNameLabel} (English) *
              </label>
              <input
                id="form-name-en"
                type="text"
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                placeholder="Full student name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {errors.studentName && (
                <p className="text-xs text-red-600 mt-1">{errors.studentName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="form-name-hi"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.studentNameLabel} (हिन्दी)
              </label>
              <input
                id="form-name-hi"
                type="text"
                value={form.studentNameHi}
                onChange={(e) => setForm({ ...form, studentNameHi: e.target.value })}
                placeholder="छात्र का नाम (वैकल्पिक)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="form-class"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Class *
              </label>
              <select
                id="form-class"
                value={form.className}
                onChange={(e) => setForm({ ...form, className: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="form-division"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Division *
              </label>
              <select
                id="form-division"
                value={form.division}
                onChange={(e) => setForm({ ...form, division: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {DIVISION_OPTIONS.map((div) => (
                  <option key={div} value={div}>
                    Div {div}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="form-medium"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.mediumLabel} *
              </label>
              <select
                id="form-medium"
                value={form.medium}
                onChange={(e) =>
                  setForm({ ...form, medium: e.target.value as MediumType })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="Hindi">Hindi</option>
                <option value="Marathi">Marathi</option>
                <option value="English">English</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="form-year"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.academicYearLabel} *
              </label>
              <input
                id="form-year"
                type="text"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                placeholder="2025-2026"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {errors.academicYear && (
                <p className="text-xs text-red-600 mt-1">{errors.academicYear}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="form-exam-en"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.examNameLabel} (English) *
              </label>
              <input
                id="form-exam-en"
                type="text"
                value={form.examName}
                onChange={(e) => setForm({ ...form, examName: e.target.value })}
                placeholder="Annual Examination"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {errors.examName && (
                <p className="text-xs text-red-600 mt-1">{errors.examName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="form-exam-hi"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                {t.examNameLabel} (हिन्दी)
              </label>
              <input
                id="form-exam-hi"
                type="text"
                value={form.examNameHi}
                onChange={(e) => setForm({ ...form, examNameHi: e.target.value })}
                placeholder="वार्षिक परीक्षा"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Subjects Marks Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#0B1F3A]">
                Subject-wise Marks ({form.subjects.length}/15)
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadPreset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t.loadClassPresetBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddSubject}
                  disabled={form.subjects.length >= 15}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#132E54] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t.addSubjectBtn}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3 w-20">Code</th>
                    <th className="py-2.5 px-3 min-w-[160px]">Subject (EN)</th>
                    <th className="py-2.5 px-3 min-w-[140px]">Subject (HI)</th>
                    <th className="py-2.5 px-3 w-24">Max</th>
                    <th className="py-2.5 px-3 w-24">Min Pass</th>
                    <th className="py-2.5 px-3 w-24">Obtained</th>
                    <th className="py-2.5 px-3 w-20 text-center">Grade</th>
                    <th className="py-2.5 px-3 w-12" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {form.subjects.map((subj, idx) => {
                    const evalSubj = evaluatedSubjects[idx];
                    return (
                      <tr key={idx}>
                        <td className="p-2">
                          <input
                            type="text"
                            aria-label={`Subject ${idx + 1} code`}
                            value={subj.subjectCode}
                            onChange={(e) =>
                              handleSubjectChange(idx, 'subjectCode', e.target.value.toUpperCase())
                            }
                            className="w-full px-2 py-1.5 rounded border border-slate-300 font-mono text-xs"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            aria-label={`Subject ${idx + 1} English name`}
                            value={subj.subjectName}
                            onChange={(e) =>
                              handleSubjectChange(idx, 'subjectName', e.target.value)
                            }
                            placeholder="Subject name"
                            className="w-full px-2 py-1.5 rounded border border-slate-300 text-xs sm:text-sm"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            aria-label={`Subject ${idx + 1} Hindi name`}
                            value={subj.subjectNameHi}
                            onChange={(e) =>
                              handleSubjectChange(idx, 'subjectNameHi', e.target.value)
                            }
                            placeholder="विषय का नाम"
                            className="w-full px-2 py-1.5 rounded border border-slate-300 text-xs sm:text-sm"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={1}
                            max={200}
                            aria-label={`Subject ${idx + 1} max marks`}
                            value={subj.maxMarks}
                            onChange={(e) =>
                              handleSubjectChange(idx, 'maxMarks', Number(e.target.value))
                            }
                            className="w-full px-2 py-1.5 rounded border border-slate-300 font-mono text-xs sm:text-sm tabular-nums"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            max={subj.maxMarks}
                            aria-label={`Subject ${idx + 1} passing marks`}
                            value={subj.passingMarks}
                            onChange={(e) =>
                              handleSubjectChange(idx, 'passingMarks', Number(e.target.value))
                            }
                            className="w-full px-2 py-1.5 rounded border border-slate-300 font-mono text-xs sm:text-sm tabular-nums"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            max={subj.maxMarks}
                            aria-label={`Subject ${idx + 1} obtained marks`}
                            value={subj.obtainedMarks}
                            onChange={(e) =>
                              handleSubjectChange(idx, 'obtainedMarks', Number(e.target.value))
                            }
                            className="w-full px-2 py-1.5 rounded border border-slate-300 font-mono font-semibold text-xs sm:text-sm tabular-nums"
                          />
                        </td>
                        <td className="p-2 text-center font-mono font-bold">
                          <span
                            className={
                              evalSubj.status === 'PASS'
                                ? 'text-emerald-700'
                                : 'text-red-700'
                            }
                          >
                            {evalSubj.grade}
                          </span>
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveSubject(idx)}
                            disabled={form.subjects.length <= 1}
                            aria-label={`Remove subject ${idx + 1}`}
                            className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {Object.entries(errors)
              .filter(([k]) => k.startsWith('subject'))
              .map(([k, msg]) => (
                <p key={k} className="px-4 py-2 text-xs font-medium text-red-600 bg-red-50">
                  {msg}
                </p>
              ))}
          </div>

          {/* Live Calculated Totals Preview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div>
              <p className="text-xs text-slate-500">{t.totalMarksLabel}</p>
              <p className="font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
                {liveTotals.totalObtainedMarks} / {liveTotals.totalMaxMarks}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.percentageLabel}</p>
              <p className="font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
                {liveTotals.percentage.toFixed(2)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.overallGradeLabel}</p>
              <p className="font-mono text-lg font-bold text-amber-700">
                {liveTotals.overallGrade}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.finalResultLabel}</p>
              <p
                className={`text-lg font-bold ${
                  liveTotals.result === 'PASS' ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {liveTotals.result}
              </p>
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label
              htmlFor="form-remarks"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              {t.remarksLabel}
            </label>
            <input
              id="form-remarks"
              type="text"
              maxLength={240}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Promoted to next class / Distinction remarks..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {errors.submit && (
            <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
              {errors.submit}
            </p>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
              <span>{isSaving ? t.savingBtn : t.saveMarksheetBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
