export class RequestGeneration {
  private value = 0;

  capture() { return this.value; }
  begin() { return ++this.value; }
  isCurrent(value: number) { return this.value === value; }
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
