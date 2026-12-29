// PDF encryption runs here with qpdf compiled to WebAssembly. Files and passwords stay in this
// worker's memory; nothing is logged, stored or sent anywhere. The caller ends the worker after one job.
import createModule from '@neslinesli93/qpdf-wasm';
import wasmUrl from '@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url';
import type { QpdfRequest, QpdfResponse, QpdfFailure } from '../utils/qpdf';

// qpdf's output can contain the password. This build ignores the `print` options and writes to the
// console instead, so the console of this isolated worker is redirected to memory and never restored.
const lines: string[] = [];
const keep = (...parts: unknown[]) => { lines.push(parts.join(' ')); };
console.log = console.info = console.warn = console.error = console.debug = keep;

const IN = '/in.pdf';
const OUT = '/out.pdf';

async function qpdf(args: string[], input: Uint8Array) {
  lines.length = 0;
  const module: any = await (createModule as any)({ locateFile: () => wasmUrl, noInitialRun: true });
  module.FS.writeFile(IN, input);
  const code: number = module.callMain(args);
  let output: Uint8Array | null = null;
  try { output = module.FS.readFile(OUT); } catch { /* this command writes no file */ }
  const text = lines.join('\n');
  lines.length = 0;
  return { code, text, output };
}

type Inspection = 'plain' | 'needs-password' | 'restricted' | 'invalid';

async function inspect(input: Uint8Array): Promise<Inspection> {
  const { code, text } = await qpdf(['--show-encryption', IN], input);
  if (/invalid password/i.test(text)) return 'needs-password';
  if (code !== 0 && code !== 3) return 'invalid';
  return /File is not encrypted/i.test(text) ? 'plain' : 'restricted';
}

const fail = (reason: QpdfFailure): QpdfResponse => ({ ok: false, reason });
// qpdf exits with 3 when it succeeded but had to repair something.
const done = (code: number) => code === 0 || code === 3;

async function protect(input: Uint8Array, password: string): Promise<QpdfResponse> {
  const state = await inspect(input);
  if (state === 'invalid') return fail('invalid');
  if (state !== 'plain') return fail('already-encrypted');

  const owner = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
  const made = await qpdf(['--encrypt', `--user-password=${password}`, `--owner-password=${owner}`, '--bits=256', '--', IN, OUT], input);
  if (!done(made.code) || !made.output) return fail('failed');

  // Never hand back a file that has not been proven to be AES-256 and locked.
  if (await inspect(made.output) !== 'needs-password') return fail('failed');
  const check = await qpdf([`--password=${password}`, '--show-encryption', IN], made.output);
  if (!done(check.code) || !/file encryption method: AESv3/.test(check.text) || !/^R = 6$/m.test(check.text)) return fail('failed');
  return { ok: true, data: made.output, repaired: made.code === 3 };
}

async function unlock(input: Uint8Array, password: string): Promise<QpdfResponse> {
  const state = await inspect(input);
  if (state === 'invalid') return fail('invalid');
  if (state === 'plain') return fail('not-encrypted');

  let check = await qpdf([`--password=${password}`, '--show-encryption', IN], input);
  // Keyboards can type accented letters in two ways. Protect PDF saves the composed form, so try that too.
  if (!done(check.code) && password.normalize('NFC') !== password) {
    password = password.normalize('NFC');
    check = await qpdf([`--password=${password}`, '--show-encryption', IN], input);
  }
  if (!done(check.code)) return fail('wrong-password');
  // A file that opens without a password but limits printing or editing needs its owner password.
  if (state === 'restricted' && !/Supplied password is owner password/.test(check.text)) return fail('owner-password-required');

  const made = await qpdf([`--password=${password}`, '--decrypt', IN, OUT], input);
  if (!done(made.code) || !made.output) return fail('failed');
  if (await inspect(made.output) !== 'plain') return fail('failed');
  return { ok: true, data: made.output, repaired: made.code === 3 };
}

self.onmessage = async ({ data }: MessageEvent<QpdfRequest>) => {
  let response: QpdfResponse;
  try {
    const input = new Uint8Array(data.data);
    response = data.operation === 'protect' ? await protect(input, data.password) : await unlock(input, data.password);
  } catch {
    response = fail('engine');
  }
  self.postMessage(response);
};
