import { describe, expect, it } from 'vitest';
import { currentResult, RequestGeneration, ScanLock } from './request-generation';

const pending = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

describe('generacije zahtev', () => {
  it('ne sprejme starega 401 po začetku nove seje', async () => {
    const sessions = new RequestGeneration();
    const requests = new RequestGeneration();
    const oldSession = sessions.begin();
    const request = requests.begin();
    const response = pending<void>();
    const completion = currentResult(sessions, oldSession, requests, request, () => response.promise);
    sessions.begin();
    response.reject(new Error('401'));
    await expect(completion).resolves.toEqual({ current: false });
  });

  it('ne prepiše seznama novega uporabnika s počasnim odzivom stare seje', async () => {
    const sessions = new RequestGeneration();
    const requests = new RequestGeneration();
    const oldSession = sessions.begin();
    const request = requests.begin();
    const response = pending<string[]>();
    const completion = currentResult(sessions, oldSession, requests, request, () => response.promise);
    sessions.begin();
    response.resolve(['oprema starega uporabnika']);
    await expect(completion).resolves.toEqual({ current: false });
  });

  it('ne sprejme stare naprave po novi QR poizvedbi', async () => {
    const sessions = new RequestGeneration();
    const requests = new RequestGeneration();
    const old = requests.begin();
    const slow = pending<string>();
    const completion = currentResult(sessions, sessions.capture(), requests, old, () => slow.promise);
    const latest = requests.begin();
    const current = await currentResult(sessions, sessions.capture(), requests, latest, async () => 'nova naprava');
    slow.resolve('prejšnja naprava');
    await expect(completion).resolves.toEqual({ current: false });
    expect(current).toEqual({ current: true, value: 'nova naprava' });
  });

  it('napako aktualne zahteve prepusti prijavnemu zaslonu', async () => {
    const sessions = new RequestGeneration();
    const requests = new RequestGeneration();
    await expect(currentResult(sessions, sessions.capture(), requests, requests.begin(), async () => {
      throw new Error('401');
    })).rejects.toThrow('401');
  });

  it('isti posnetek QR obdela samo enkrat do novega odprtja skenerja', () => {
    const scan = new ScanLock();
    expect(scan.claim()).toBe(true);
    expect(scan.claim()).toBe(false);
    scan.reset();
    expect(scan.claim()).toBe(true);
  });
});
