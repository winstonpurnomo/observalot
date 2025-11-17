/**
 * Log levels in order of severity
 * Best practice: Use the right level for the right situation
 * - debug: Detailed diagnostic information
 * - info: General informational messages about app operation
 * - warn: Warning messages for potentially harmful situations
 * - error: Error events that might still allow the app to continue
 * - fatal: Very severe errors that will likely cause the app to abort
 */
export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

/**
 * Severity ranking for filtering
 */
export const LOG_LEVEL_SEVERITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  fatal: 4,
};

/**
 * Context that should be included with every log
 * Opinionated: Always include timestamp, environment, and correlation IDs
 */
export interface LogContext {
  /** ISO timestamp when the log was created */
  timestamp: string;
  /** Application environment (e.g., production, staging, development) */
  environment: string;
  /** Service or application name */
  service: string;
  /** Version of the application */
  version?: string;
  /** User ID if available */
  userId?: string;
  /** Request ID for tracing across services */
  requestId?: string;
  /** Session ID for user session tracking */
  sessionId?: string;
  /** Hostname or instance ID */
  hostname?: string;
}

/**
 * Additional metadata for a log entry
 * Use this for structured data that helps debugging
 */
export interface LogMetadata {
  /** Free-form metadata object */
  [key: string]: unknown;
  /** Optional error object */
  error?: Error | ErrorLike;
  /** Duration in milliseconds (for performance tracking) */
  duration?: number;
  /** HTTP status code (for request logging) */
  statusCode?: number;
  /** Request method (for request logging) */
  method?: string;
  /** Request path (for request logging) */
  path?: string;
  /** Tags for categorization */
  tags?: string[];
}

/**
 * Error-like object for serialization
 */
export interface ErrorLike {
  name: string;
  message: string;
  stack?: string;
  cause?: unknown;
}

/**
 * Complete log entry structure
 * Opinionated: Enforces structured logging with required fields
 */
export interface LogEntry {
  /** Unique identifier for this log entry */
  id: string;
  /** Log level */
  level: LogLevel;
  /** Human-readable message */
  message: string;
  /** Context information */
  context: LogContext;
  /** Additional metadata */
  metadata?: LogMetadata;
  /** Source location (file, line, function) */
  source?: {
    file?: string;
    line?: number;
    function?: string;
  };
}

/**
 * Transport interface for sending logs to different destinations
 */
export interface LogTransport {
  /** Name of the transport */
  name: string;
  /** Minimum log level this transport handles */
  level: LogLevel;
  /** Send a log entry */
  send(entry: LogEntry): Promise<void> | void;
  /** Flush any pending logs */
  flush?(): Promise<void>;
}

/**
 * Configuration for the logger
 */
export interface LoggerConfig {
  /** Service name */
  service: string;
  /** Environment */
  environment: string;
  /** Application version */
  version?: string;
  /** Minimum log level to record */
  level?: LogLevel;
  /** Transports to use */
  transports?: LogTransport[];
  /** Default context to include with every log */
  defaultContext?: Partial<LogContext>;
  /** Default metadata to include with every log */
  defaultMetadata?: LogMetadata;
  /** Whether to capture stack traces */
  captureStackTrace?: boolean;
}
