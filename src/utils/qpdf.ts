export type QpdfFailure = 'invalid' | 'already-encrypted' | 'not-encrypted' | 'wrong-password' | 'owner-password-required' | 'failed' | 'engine';
export interface QpdfRequest { operation: 'protect' | 'unlock'; data: ArrayBuffer; password: string }
export type QpdfResponse = { ok: true; data: Uint8Array; repaired: boolean } | { ok: false; reason: QpdfFailure };

/** Runs one job in a fresh worker and ends it, which releases the file and password from memory. */
export function runQpdf(request: QpdfRequest): Promise<QpdfResponse> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('../workers/qpdf.worker.ts', import.meta.url), { type: 'module' });
    const finish = (response: QpdfResponse) => {
      window.clearTimeout(timer);
      worker.terminate();
      resolve(response);
    };
    const timer = window.setTimeout(() => finish({ ok: false, reason: 'engine' }), 180_000);
    worker.onmessage = (event: MessageEvent<QpdfResponse>) => finish(event.data);
    worker.onerror = () => finish({ ok: false, reason: 'engine' });
    worker.postMessage(request, [request.data]);
  });
}
