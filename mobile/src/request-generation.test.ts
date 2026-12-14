import { describe, expect, it } from 'vitest';
import { RequestGeneration, ScanLock } from './request-generation';

const pending = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

describe('generacije zahtev', () => {
  it('ne sprejme starega 401 po začetku nove seje', async () => {
    const sessions = new RequestGeneration();
    const old = sessions.begin();
    const response = pending<void>();
    let expired = false;
    const completion = response.promise.catch(() => { if (sessions.isCurrent(old)) expired = true; });
    const current = sessions.begin();
    response.reject(new Error('401'));
    await completion;
    expect(sessions.isCurrent(current)).toBe(true);
    expect(expired).toBe(false);
  });

  it('ne prepiše seznama novega uporabnika s počasnim odzivom stare seje', async () => {
    const sessions = new RequestGeneration();
    const old = sessions.begin();
    const response = pending<string[]>();
    let visible = ['oprema novega uporabnika'];
    const completion = response.promise.then(items => { if (sessions.isCurrent(old)) visible = items; });
    sessions.begin();
    response.resolve(['oprema starega uporabnika']);
    await completion;
    expect(visible).toEqual(['oprema novega uporabnika']);
  });

  it('ne sprejme stare naprave po novi QR poizvedbi', async () => {
    const requests = new RequestGeneration();
    const old = requests.begin();
    const slow = pending<string>();
    let shown: string | null = null;
    const completion = slow.promise.then(value => { if (requests.isCurrent(old)) shown = value; });
    const latest = requests.begin();
    shown = null;
    slow.resolve('prejšnja naprava');
    await completion;
    expect(requests.isCurrent(latest)).toBe(true);
    expect(shown).toBeNull();
  });

  it('isti posnetek QR obdela samo enkrat do novega odprtja skenerja', () => {
    const scan = new ScanLock();
    expect(scan.claim()).toBe(true);
    expect(scan.claim()).toBe(false);
    scan.reset();
    expect(scan.claim()).toBe(true);
  });
});
