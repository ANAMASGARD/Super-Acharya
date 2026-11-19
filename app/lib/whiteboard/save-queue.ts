import { isSameRecord } from "@agent-native/core/save-conflict";

/** One writer per editor. Acknowledges only the snapshot actually sent. */
export class SaveQueue<T> {
  private current: T;
  private saved: T;
  private pending: (() => T) | null = null;
  private captureFailed = false;
  private revision: string;
  private running: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  error: unknown = null;

  constructor(
    initial: T,
    revision: string,
    private readonly write: (value: T, revision: string) => Promise<string>,
    private readonly changed: () => void,
    private readonly delay = 750,
  ) {
    this.current = initial;
    this.saved = initial;
    this.revision = revision;
  }
  get value() {
    return this.current;
  }
  get dirty() {
    return this.pending !== null || this.current !== this.saved;
  }
  get saving() {
    return this.running !== null;
  }
  private schedule() {
    clearTimeout(this.timer);
    if (!this.error)
      this.timer = setTimeout(() => {
        void this.flush().catch(() => {});
      }, this.delay);
  }
  private setValue(value: T) {
    // Keep equality checks off the render path, including the undo-to-saved case.
    this.current = isSameRecord(value, this.saved) ? this.saved : value;
  }
  update(value: T) {
    if (isSameRecord(value, this.snapshot())) return;
    this.setValue(value);
    this.changed();
    this.schedule();
  }
  /** Excalidraw can emit every pointer movement. Capture only the latest scene. */
  defer(capture: () => T) {
    const wasDirty = this.dirty;
    this.pending = capture;
    if (this.captureFailed) {
      this.captureFailed = false;
      this.error = null;
    }
    this.schedule();
    if (!wasDirty) this.changed();
  }
  snapshot() {
    if (this.pending) {
      try {
        this.setValue(this.pending());
        this.pending = null;
        this.captureFailed = false;
      } catch (cause) {
        this.captureFailed = true;
        throw cause;
      }
    }
    return this.current;
  }
  adopt(value: T, revision: string) {
    if (this.dirty || this.saving) return false;
    this.current = value;
    this.saved = value;
    this.revision = revision;
    this.error = null;
    this.changed();
    return true;
  }
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    if (this.running) return this.running;
    if (!this.dirty && !this.error) return;
    this.error = null;
    const work = async () => {
      while (this.dirty) {
        const sent = this.snapshot();
        if (sent === this.saved) break;
        this.revision = await this.write(sent, this.revision);
        this.saved = sent;
        if (this.current !== sent && isSameRecord(this.current, sent))
          this.current = sent;
      }
    };
    this.running = Promise.resolve()
      .then(work)
      .catch((error) => {
        this.error = error;
        throw error;
      })
      .finally(() => {
        this.running = null;
        this.changed();
      });
    this.changed();
    return this.running;
  }
  dispose() {
    clearTimeout(this.timer);
  }
}
