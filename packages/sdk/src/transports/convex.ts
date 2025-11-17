import type { LogTransport, LogEntry, LogLevel } from "../types.js";

/**
 * Convex transport for sending logs to Convex backend
 * Batches logs for efficiency
 */
export class ConvexTransport implements LogTransport {
  name = "convex";
  level: LogLevel;

  private sendLogMutation: (entry: LogEntry) => Promise<void>;
  private batchSize: number;
  private batchTimeout: number;
  private queue: LogEntry[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    sendLogMutation: (entry: LogEntry) => Promise<void>,
    options: {
      level?: LogLevel;
      batchSize?: number;
      batchTimeout?: number;
    } = {}
  ) {
    this.sendLogMutation = sendLogMutation;
    this.level = options.level || "info";
    this.batchSize = options.batchSize || 10;
    this.batchTimeout = options.batchTimeout || 1000;
  }

  send(entry: LogEntry): void {
    this.queue.push(entry);

    // Send immediately for errors and fatal logs
    if (entry.level === "error" || entry.level === "fatal") {
      this.flush();
      return;
    }

    // Batch other logs
    if (this.queue.length >= this.batchSize) {
      this.flush();
    } else if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.batchTimeout);
    }
  }

  async flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    if (this.queue.length === 0) return;

    const logsToSend = [...this.queue];
    this.queue = [];

    // Send logs one by one (could be optimized with batch mutation)
    await Promise.allSettled(
      logsToSend.map((entry) => this.sendLogMutation(entry))
    );
  }
}
