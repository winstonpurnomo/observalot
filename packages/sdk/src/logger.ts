import type {
  LogLevel,
  LogEntry,
  LogContext,
  LogMetadata,
  LoggerConfig,
  LogTransport,
} from "./types.js";
import { LOG_LEVEL_SEVERITY } from "./types.js";
import { generateId, serializeError, getCallerInfo } from "./utils.js";

/**
 * Observalot Logger - Opinionated logging for modern applications
 *
 * Best practices enforced:
 * 1. Structured logging - Every log has consistent structure
 * 2. Context propagation - Request IDs, user IDs, etc. flow through
 * 3. Appropriate log levels - Use the right level for the situation
 * 4. Rich metadata - Include relevant debugging information
 * 5. Error handling - Proper error serialization
 */
export class ObservalotLogger {
  private config: Required<Omit<LoggerConfig, "version" | "defaultContext" | "defaultMetadata" | "captureStackTrace">> & {
    version?: string;
    defaultContext?: Partial<LogContext>;
    defaultMetadata?: LogMetadata;
    captureStackTrace: boolean;
  };
  private transports: LogTransport[];
  private contextStack: Partial<LogContext>[] = [];

  constructor(config: LoggerConfig) {
    this.config = {
      service: config.service,
      environment: config.environment,
      version: config.version,
      level: config.level || "info",
      transports: config.transports || [],
      defaultContext: config.defaultContext,
      defaultMetadata: config.defaultMetadata,
      captureStackTrace: config.captureStackTrace ?? true,
    };
    this.transports = this.config.transports;
  }

  /**
   * Create a child logger with additional context
   * Best practice: Use child loggers for request-scoped logging
   */
  child(context: Partial<LogContext>): ObservalotLogger {
    const child = new ObservalotLogger(this.config);
    child.contextStack = [...this.contextStack, context];
    child.transports = this.transports;
    return child;
  }

  /**
   * Add context to the current logger
   * Useful for adding context during the lifecycle of a request
   */
  withContext(context: Partial<LogContext>): this {
    this.contextStack.push(context);
    return this;
  }

  /**
   * Create a log entry with timing
   * Returns a function to end the timer
   */
  startTimer(message: string, metadata?: LogMetadata): () => void {
    const start = Date.now();
    return () => {
      const duration = Date.now() - start;
      this.info(message, { ...metadata, duration });
    };
  }

  /**
   * Debug level logging
   * Use for: Detailed diagnostic information useful for debugging
   */
  debug(message: string, metadata?: LogMetadata): void {
    this.log("debug", message, metadata);
  }

  /**
   * Info level logging
   * Use for: General informational messages about app operation
   */
  info(message: string, metadata?: LogMetadata): void {
    this.log("info", message, metadata);
  }

  /**
   * Warn level logging
   * Use for: Potentially harmful situations that don't prevent operation
   */
  warn(message: string, metadata?: LogMetadata): void {
    this.log("warn", message, metadata);
  }

  /**
   * Error level logging
   * Use for: Error events that might still allow the app to continue
   */
  error(message: string, error?: Error | unknown, metadata?: LogMetadata): void {
    const errorMetadata = error instanceof Error
      ? { ...metadata, error: serializeError(error) }
      : metadata;
    this.log("error", message, errorMetadata);
  }

  /**
   * Fatal level logging
   * Use for: Very severe errors that will cause the app to abort
   */
  fatal(message: string, error?: Error | unknown, metadata?: LogMetadata): void {
    const errorMetadata = error instanceof Error
      ? { ...metadata, error: serializeError(error) }
      : metadata;
    this.log("fatal", message, errorMetadata);
  }

  /**
   * Log an HTTP request
   * Opinionated: Standardized request logging
   */
  logRequest(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    metadata?: LogMetadata
  ): void {
    const level = statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info";
    this.log(level, `${method} ${path} ${statusCode}`, {
      ...metadata,
      method,
      path,
      statusCode,
      duration,
      tags: ["http", "request"],
    });
  }

  /**
   * Core logging method
   */
  private log(level: LogLevel, message: string, metadata?: LogMetadata): void {
    // Check if this log level should be recorded
    if (LOG_LEVEL_SEVERITY[level] < LOG_LEVEL_SEVERITY[this.config.level]) {
      return;
    }

    // Build context from defaults and stack
    const context: LogContext = {
      timestamp: new Date().toISOString(),
      environment: this.config.environment,
      service: this.config.service,
      version: this.config.version,
      ...this.config.defaultContext,
      ...this.mergeContextStack(),
    };

    // Build metadata
    const finalMetadata = {
      ...this.config.defaultMetadata,
      ...metadata,
    };

    // Create log entry
    const entry: LogEntry = {
      id: generateId(),
      level,
      message,
      context,
      metadata: Object.keys(finalMetadata).length > 0 ? finalMetadata : undefined,
    };

    // Add source information if enabled
    if (this.config.captureStackTrace) {
      entry.source = getCallerInfo();
    }

    // Send to all transports
    this.sendToTransports(entry);
  }

  /**
   * Merge all context from the stack
   */
  private mergeContextStack(): Partial<LogContext> {
    return this.contextStack.reduce((acc, ctx) => ({ ...acc, ...ctx }), {});
  }

  /**
   * Send log entry to all transports
   */
  private sendToTransports(entry: LogEntry): void {
    for (const transport of this.transports) {
      if (LOG_LEVEL_SEVERITY[entry.level] >= LOG_LEVEL_SEVERITY[transport.level]) {
        try {
          const result = transport.send(entry);
          if (result instanceof Promise) {
            result.catch((error) => {
              console.error(`Transport ${transport.name} failed:`, error);
            });
          }
        } catch (error) {
          console.error(`Transport ${transport.name} failed:`, error);
        }
      }
    }
  }

  /**
   * Flush all transports
   */
  async flush(): Promise<void> {
    const flushPromises = this.transports
      .filter((t) => t.flush)
      .map((t) => t.flush!());
    await Promise.all(flushPromises);
  }

  /**
   * Change the minimum log level
   */
  setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  /**
   * Add a transport
   */
  addTransport(transport: LogTransport): void {
    this.transports.push(transport);
  }

  /**
   * Remove a transport by name
   */
  removeTransport(name: string): void {
    this.transports = this.transports.filter((t) => t.name !== name);
  }
}
