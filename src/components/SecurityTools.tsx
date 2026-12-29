import React, { useState } from 'react';
import { Download, Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react';
import { translate } from '../data/i18n';
import { baseName, downloadPdf, fileSize, looksLikePdf } from '../utils/pdfFile';
import { runQpdf, type QpdfFailure } from '../utils/qpdf';

const MAX_MB = 50;
const MESSAGES: Record<QpdfFailure, string> = {
  invalid: 'This file could not be read as a PDF. It may be damaged.',
  'already-encrypted': 'This PDF is already encrypted. Unlock it with its password first, then protect the copy.',
  'not-encrypted': 'This PDF is not password protected, so there is nothing to unlock.',
  'wrong-password': 'That password is not correct.',
  'owner-password-required': 'This PDF opens without a password but restricts printing or editing. Removing those limits needs the owner password.',
  failed: 'The PDF could not be processed. No file was created.',
  engine: 'The encryption tool could not start in this browser. Reload the page or try a current browser.',
};

export function passwordStrength(password: string): { score: 0 | 1 | 2 | 3; label: string } {
  if (!password) return { score: 0, label: '' };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((kind) => kind.test(password)).length;
  if (password.length >= 16 || (password.length >= 12 && kinds >= 3)) return { score: 3, label: 'Strong' };
  if (password.length >= 8 && kinds >= 2) return { score: 2, label: 'Fair' };
  return { score: 1, label: 'Weak' };
}

interface Props { mode: 'protect' | 'unlock'; language: string; filePickerInputRef: React.Ref<HTMLInputElement> }

export default function SecurityTools({ mode, language, filePickerInputRef }: Props) {
  const tr = (phrase: string) => translate(language, phrase);
  const protecting = mode === 'protect';
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const strength = passwordStrength(password);

  const clearPasswords = () => { setPassword(''); setConfirm(''); setVisible(false); };
  const reset = () => { setFile(null); clearPasswords(); setStatus(null); };
  const error = (msg: string) => setStatus({ type: 'error', msg });

  const choose = async (chosen?: File) => {
    if (!chosen) return;
    reset();
    if (chosen.size > MAX_MB * 1024 * 1024) return error(`File exceeds the ${MAX_MB} MB limit.`);
    if (!await looksLikePdf(chosen)) return error('This is not a PDF file.');
    setFile(chosen);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) return;
    if (protecting) {
      if (password.length < 6) return error('Use at least 6 characters. 12 or more is safer.');
      if (new TextEncoder().encode(password.normalize('NFC')).length > 127) return error('The password is too long. Use 127 bytes or fewer.');
      if (password !== confirm) return error('The passwords do not match.');
    } else if (!password) return error('Enter the password for this PDF.');

    setBusy(true);
    setStatus(null);
    try {
      const result = await runQpdf({ operation: mode, data: await file.arrayBuffer(), password: protecting ? password.normalize('NFC') : password });
      if (!result.ok) return error(MESSAGES[result.reason]);
      downloadPdf(result.data, `${baseName(file.name)}-${protecting ? 'protected' : 'unlocked'}.pdf`);
      clearPasswords();
      const done = protecting ? 'Your protected PDF was downloaded. Keep the password safe: MyPDFBuilder cannot recover it.' : 'Your unlocked PDF was downloaded. Store it carefully, because anyone can now open it.';
      setStatus({ type: 'success', msg: result.repaired ? 'Downloaded. The original had errors that were repaired, so check every page.' : done });
    } catch {
      error(MESSAGES.failed);
    } finally {
      setBusy(false);
    }
  };

  const Icon = protecting ? Lock : Unlock;
  const field = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950';

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5"><Icon className="h-5 w-5 text-indigo-600" /><h3 className="text-lg font-bold">{tr(protecting ? 'Set a password' : 'Remove the password')}</h3></div>
      <input type="file" ref={filePickerInputRef} accept=".pdf,application/pdf" className="hidden" aria-label={tr(protecting ? 'Choose a PDF to protect' : 'Choose a PDF to unlock')}
        onChange={(e) => { const chosen = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void choose(chosen); }} />
      {file ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900">
          <span className="min-w-0 break-all"><strong>{file.name}</strong> ({fileSize(file.size)})</span>
          <button type="button" onClick={reset} disabled={busy} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"><Trash2 className="h-4 w-4" />{tr('Remove')}</button>
        </div>
      ) : <p className="text-sm text-slate-500">{tr('Choose a file above to get started.')}</p>}

      {file && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="pdf-password" className="mb-1 block text-xs font-semibold">{tr(protecting ? 'Password' : 'PDF password')}</label>
            <div className="flex gap-2">
              <input id="pdf-password" type={visible ? 'text' : 'password'} value={password} autoComplete={protecting ? 'new-password' : 'off'} spellCheck={false} autoCapitalize="off" onChange={(e) => { setPassword(e.target.value); setStatus(null); }} className={field} />
              <button type="button" onClick={() => setVisible((shown) => !shown)} aria-pressed={visible} aria-label={tr('Show password')} className="shrink-0 rounded-xl border border-slate-200 px-3 dark:border-slate-700">{visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            </div>
          </div>
          {protecting && (
            <>
              <div>
                <div className="flex gap-1" aria-hidden="true">{[1, 2, 3].map((step) => <span key={step} className={`h-1.5 flex-1 rounded ${strength.score >= step ? ['bg-rose-500', 'bg-amber-500', 'bg-emerald-600'][strength.score - 1] : 'bg-slate-200 dark:bg-slate-700'}`} />)}</div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{strength.label ? `${tr('Password strength')}: ${tr(strength.label)}. ` : ''}{tr('A long phrase of 12 or more characters is strongest.')}</p>
              </div>
              <div>
                <label htmlFor="pdf-password-confirm" className="mb-1 block text-xs font-semibold">{tr('Confirm password')}</label>
                <input id="pdf-password-confirm" type={visible ? 'text' : 'password'} value={confirm} autoComplete="new-password" spellCheck={false} autoCapitalize="off" onChange={(e) => { setConfirm(e.target.value); setStatus(null); }} aria-invalid={!!confirm && confirm !== password} className={field} />
                {!!confirm && confirm !== password && <p className="mt-1 text-xs font-semibold text-rose-600">{tr('The passwords do not match.')}</p>}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">{tr('Encryption: AES-256. There is no password recovery, so write it down somewhere safe.')}</p>
            </>
          )}
          {!protecting && <p className="text-sm text-slate-600 dark:text-slate-400">{tr('Only unlock documents you own or are allowed to change.')}</p>}
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">
            <Download className="h-4 w-4" />{busy ? tr('Working...') : tr(protecting ? 'Protect & Download PDF' : 'Unlock & Download PDF')}
          </button>
        </form>
      )}
      {status && <p role={status.type === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200' : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200'}`}>{tr(status.msg)}</p>}
    </div>
  );
}
