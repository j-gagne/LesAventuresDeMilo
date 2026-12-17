export class PerformanceMeter {
  private readonly samples: number[] = [];
  private cursor = 0;
  private totalMs = 0;
  private frames = 0;
  private slowFrames = 0;
  private longestFrame = 0;
  private searches = 0;
  private navigationMax = 0;
  private navigationLast = 0;

  frame(milliseconds: number): void {
    if (!(milliseconds > 0) || !Number.isFinite(milliseconds)) return;
    this.samples[this.cursor] = milliseconds;
    this.cursor = (this.cursor + 1) % 600;
    this.frames++;
    this.totalMs += milliseconds;
    if (milliseconds > 33.34) this.slowFrames++;
    this.longestFrame = Math.max(this.longestFrame, milliseconds);
  }
  navigation(milliseconds: number): void {
    this.searches++;
    this.navigationLast = milliseconds;
    this.navigationMax = Math.max(this.navigationMax, milliseconds);
  }
  reset(): void {
    this.samples.length = 0;
    this.cursor = this.totalMs = this.frames = this.slowFrames = this.longestFrame = this.searches = this.navigationMax = this.navigationLast = 0;
  }
  snapshot() {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const sum = sorted.reduce((total, value) => total + value, 0);
    return {
      fps: sum ? sorted.length * 1000 / sum : 0,
      averageFps: this.totalMs ? this.frames * 1000 / this.totalMs : 0,
      p95: sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)] ?? 0,
      p99: sorted[Math.max(0, Math.ceil(sorted.length * 0.99) - 1)] ?? 0,
      activeSeconds: this.totalMs / 1000, frames: this.frames, slowFrames: this.slowFrames,
      longestFrame: this.longestFrame, searches: this.searches,
      navigationLast: this.navigationLast, navigationMax: this.navigationMax,
      sampleCount: sorted.length,
    };
  }
}
