# Security Specification — Shanti School Online Marksheet Portal

## 1. Data Invariants
1. **Zero Public Admin Escalation**: Unauthenticated or non-admin users can never read, list, create, update, or delete `/admins/{adminUid}`.
2. **Admin-Only Master Marksheets**: Only verified administrators (`isAdmin()`) can read, list, create, update, or delete `/marksheets/{marksheetId}`.
3. **Un-enumerable Student Verification**: Public users can only perform single-document `get` on `/public_marksheets/{lookupHash}` where `lookupHash` is a 64-character lowercase SHA-256 hex digest of `GR_NUMBER::YYYY-MM-DD`. Collection `list` on `/public_marksheets` is strictly restricted to `isAdmin()`.
4. **Immutable Audit Ownership**: On `/marksheets`, `createdBy` must equal `request.auth.uid` on create and remain unchanged on update; `createdAt` must equal `request.time` on create and remain unchanged on update; `updatedAt` must equal `request.time` on both create and update.
5. **Strict Schema & Bounds**: Every string field has min/max length bounds; `subjects` array is bounded `1..15`; `exams` array is bounded `1..10`; extra shadow/ghost fields are rejected via `hasAll` and `hasOnly`.
6. **Immutable 5-Year Vault Archives**: `/vault_backups/{backupId}`, `/vault_audit_logs/{logId}`, and `/vault_settings/{settingId}` are strictly `allow update, delete: if false;` so not even authenticated admins can delete or overwrite archived student backups or tamper with audit history.
7. **Admin-Only Encrypted Vault Access**: All `/vault_*` collections deny unauthenticated and non-admin reads (`get` and `list` require `isAdmin()`), and sensitive marksheet payloads inside `/vault_backups` are stored as AES-256-GCM ciphertext with SHA-256 integrity digests.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Anonymous Admin Escalation**: Unauthenticated `setDoc('/admins/attacker', { uid: 'attacker', role: 'admin', ... })` -> `PERMISSION_DENIED`.
2. **Signed-in Non-Admin Self-Grant**: Non-admin user creating `/admins/{ownUid}` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: User with admin email but `email_verified: false` reading `/marksheets` or `/vault_backups` -> `PERMISSION_DENIED`.
4. **Student Listing Master Marksheets**: Unauthenticated `getDocs('/marksheets')` -> `PERMISSION_DENIED`.
5. **Student Listing Public Bundles**: Unauthenticated `getDocs('/public_marksheets')` -> `PERMISSION_DENIED`.
6. **Direct Guessing Short Doc ID**: Unauthenticated `getDoc('/public_marksheets/SH2026001')` -> `PERMISSION_DENIED` (fails 64-hex hash format guard).
7. **Shadow Field Injection on Create**: Admin creating `/marksheets/{id}` or `/vault_backups/{id}` with extra field `isBypassed: true` -> `PERMISSION_DENIED`.
8. **Shadow Field Injection on Update**: Admin updating `/marksheets/{id}` with `affectedKeys` including `createdBy` or `ghostField` -> `PERMISSION_DENIED`.
9. **Client-Spoofed Timestamp**: Admin creating `/marksheets/{id}` or `/vault_backups/{id}` with `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Oversized String / Denial-of-Wallet**: Admin creating `/marksheets/{id}` with 5000-char `studentName` -> `PERMISSION_DENIED`.
11. **Admin Attempting Archive Deletion or Tampering**: Authenticated admin calling `deleteDoc('/vault_backups/{id}')`, `updateDoc('/vault_backups/{id}', ...)`, or `deleteDoc('/vault_audit_logs/{id}')` -> `PERMISSION_DENIED`.
12. **Path Variable Poisoning**: Admin writing `/marksheets/invalid$id!@#` or `/vault_backups/bad$id` -> `PERMISSION_DENIED` (`isValidId` guard).
13. **Vault Key Seed Listing / Overwrite**: Non-admin reading `/vault_settings/primary`, or admin calling `getDocs('/vault_settings')` or `updateDoc('/vault_settings/primary', ...)` -> `PERMISSION_DENIED`.
