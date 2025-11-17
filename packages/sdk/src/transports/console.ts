import type { LogTransport, LogEntry, LogLevel } from "../types.js";
import { safeStringify } from "../utils.js";

/**
 * Console transport for development
 * Outputs logs to the console with nice formatting
 */
export class ConsoleTransport implements LogTransport {
  name = "console";
  level: LogLevel;

  private colors = {
    debug: "\x1b[36m", // Cyan
    info: "\x1b[32m",  // Green
    warn: "\x1b[33m",  // Yellow
    error: "\x1b[31m", // Red
    fatal: "\x1b[35m", // Magenta
    reset: "\x1b[0m",
  };

  constructor(level: LogLevel = "debug") {
    this.level = level;
  }

  send(entry: LogEntry): void {
    const color = this.colors[entry.level];
    const timestamp = new Date(entry.context.timestamp).toISOString();
    const prefix = `${color}[${entry.level.toUpperCase()}]${this.colors.reset}`;

    // Build log line
    const parts = [
      `${timestamp}`,
      prefix,
      `[${entry.context.service}]`,
      entry.message,
    ];

    if (entry.context.requestId) {
      parts.push(`(reqId: ${entry.context.requestId})`);
    }

    console.log(parts.join(" "));

    // Log metadata if present
    if (entry.metadata && Object.keys(entry.metadata).length > 0) {
      console.log("  Metadata:", safeStringify(entry.metadata, 2));
    }

    // Log source if present
    if (entry.source) {
      console.log(`  Source: ${entry.source.file}:${entry.source.line}`);
    }
  }
}
