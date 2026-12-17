export class RequestGeneration {
  private value = 0;

  capture() { return this.value; }
  begin() { return ++this.value; }
  isCurrent(value: number) { return this.value === value; }
}

export async function currentResult<T>(
  session: RequestGeneration,
  sessionId: number,
  request: RequestGeneration,
  requestId: number,
  load: () => Promise<T>,
): Promise<{ current: true; value: T } | { current: false }> {
  const isCurrent = () => session.isCurrent(sessionId) && request.isCurrent(requestId);
  try {
    const value = await load();
    return isCurrent() ? { current: true, value } : { current: false };
  } catch (reason) {
    if (!isCurrent()) return { current: false };
    throw reason;
  }
}

export class ScanLock {
  private locked = false;

  reset() { this.locked = false; }
  claim() {
    if (this.locked) return false;
    this.locked = true;
    return true;
  }
}

export class WriteLock {
  private active: symbol | null = null;

  get pending() { return this.active !== null; }
  get canReconcile() { return this.active === null; }
  begin() {
    if (this.active) return null;
    return this.active = Symbol('write');
  }
  finish(write: symbol) {
    if (this.active === write) this.active = null;
  }
  reset() { this.active = null; }
}
