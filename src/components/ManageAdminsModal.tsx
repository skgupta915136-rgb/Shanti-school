import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Loader2, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase';
import {
  addAdminUserAdmin,
  fetchAdminsListAdmin,
  removeAdminUserAdmin,
} from '../services/marksheetService';
import type { AdminUserRecord } from '../types/marksheet';

interface ManageAdminsModalProps {
  isOpen: boolean;
  currentUser: User;
  onClose: () => void;
}

export function ManageAdminsModal({
  isOpen,
  currentUser,
  onClose,
}: ManageAdminsModalProps) {
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'admin' | 'principal'>('admin');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAdmins = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchAdminsListAdmin();
      setAdmins(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load authorized admins.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadAdmins();
      setSuccessMsg(null);
      setErrorMsg(null);
    }
  }, [isOpen, loadAdmins]);

  if (!isOpen) return null;

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSaving(true);
    try {
      await addAdminUserAdmin({ uid, email, displayName, role });
      setSuccessMsg(`Authorized ${displayName.trim()} (${email.trim()}) as ${role}.`);
      setUid('');
      setEmail('');
      setDisplayName('');
      setRole('admin');
      await loadAdmins();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to authorize admin.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveAdmin = async (admin: AdminUserRecord) => {
    if (admin.uid === currentUser.uid) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await removeAdminUserAdmin(admin.uid);
      setSuccessMsg(`Removed administrator access for ${admin.email}.`);
      await loadAdmins();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove administrator.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-admins-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-6 py-4 bg-[#0B1F3A] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <h2 id="manage-admins-title" className="font-display text-lg font-bold">
              Authorized School Administrators
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authorized admins dialog"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1">
            <p className="font-semibold">
              Strict Admin Access Lock Active
            </p>
            <p>
              Only the primary owner (<span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span>)
              and UIDs explicitly listed below can access the Admin Dashboard. All other accounts
              are automatically rejected and signed out.
            </p>
            <p className="font-mono text-[11px] text-amber-900 pt-1">
              Your Current UID: {currentUser.uid}
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
              {successMsg}
            </div>
          )}

          {/* Add School Admin Form */}
          <form
            onSubmit={handleAddAdmin}
            className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-4"
          >
            <h3 className="text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-amber-600" />
              <span>Authorize a School Staff / Principal Account</span>
            </h3>
            <p className="text-xs text-slate-600">
              Ask the school administrator to try signing in once on <span className="font-mono">/admin</span>{' '}
              — the Access Restricted card displays their exact Firebase UID, which you can paste below.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="admin-reg-uid"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Firebase User UID *
                </label>
                <input
                  id="admin-reg-uid"
                  type="text"
                  required
                  value={uid}
                  onChange={(e) => setUid(e.target.value)}
                  placeholder="Paste user UID here"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-reg-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Full Name *
                </label>
                <input
                  id="admin-reg-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Principal / Clerk Name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-reg-email"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Email Address *
                </label>
                <input
                  id="admin-reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="principal@school.edu.in"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-reg-role"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Role *
                </label>
                <select
                  id="admin-reg-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'admin' | 'principal')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="principal">Principal</option>
                  <option value="admin">School Admin / Clerk</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {isSaving && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
                  <span>Authorize Admin</span>
                </button>
              </div>
            </div>
          </form>

          {/* Authorized Admins List */}
          <div>
            <h3 className="text-sm font-bold text-[#0B1F3A] mb-3">
              Registered School Admins ({admins.length})
            </h3>
            {isLoading ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                <span>Loading authorized accounts...</span>
              </div>
            ) : admins.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 border border-dashed border-slate-200 rounded-lg text-center">
                No additional school admins added yet. Currently only the primary owner email ({BOOTSTRAPPED_ADMIN_EMAIL}) has access.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {admins.map((adm) => (
                  <div
                    key={adm.uid}
                    className="p-3.5 flex items-center justify-between gap-3 bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                        {adm.displayName}{' '}
                        <span className="ml-1.5 text-[11px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          {adm.role}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 truncate">{adm.email}</p>
                      <p className="text-[11px] font-mono text-slate-400 truncate">
                        UID: {adm.uid}
                      </p>
                    </div>
                    {adm.uid !== currentUser.uid && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAdmin(adm)}
                        aria-label={`Revoke admin access for ${adm.email}`}
                        title="Revoke access"
                        className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
