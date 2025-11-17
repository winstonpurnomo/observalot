/**
 * Observalot SDK - Opinionated observability for modern applications
 *
 * @example
 * ```typescript
 * import { ObservalotLogger, ConsoleTransport } from '@observalot/sdk';
 *
 * const logger = new ObservalotLogger({
 *   service: 'my-app',
 *   environment: 'production',
 *   version: '1.0.0',
 *   transports: [new ConsoleTransport()],
 * });
 *
 * logger.info('Application started');
 * logger.error('Something went wrong', error);
 * ```
 */

export { ObservalotLogger } from "./logger.js";
export * from "./types.js";
export * from "./transports/index.js";
export * from "./utils.js";

// Re-export common types for convenience
export type {
  LogLevel,
  LogEntry,
  LogContext,
  LogMetadata,
  LogTransport,
  LoggerConfig,
} from "./types.js";
