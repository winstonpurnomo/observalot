import type { ErrorLike } from "./types.js";

/**
 * Generate a unique ID for log entries
 * Using a simple timestamp + random approach
 * In production, you might want to use UUID or nanoid
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Serialize an error object for logging
 * Handles nested errors and circular references
 */
export function serializeError(error: Error): ErrorLike {
  const serialized: ErrorLike = {
    name: error.name,
    message: error.message,
    stack: error.stack,
  };

  // Handle nested errors
  if (error.cause) {
    serialized.cause =
      error.cause instanceof Error
        ? serializeError(error.cause)
        : error.cause;
  }

  return serialized;
}

/**
 * Get caller information from stack trace
 * This is used to determine where a log was called from
 */
export function getCallerInfo(): { file?: string; line?: number; function?: string } | undefined {
  try {
    const stack = new Error().stack;
    if (!stack) return undefined;

    const lines = stack.split("\n");
    // Skip first 3 lines: Error, this function, log method, public method
    const callerLine = lines[4];
    if (!callerLine) return undefined;

    // Parse stack trace line
    // Format: "    at functionName (file:line:col)"
    const match = callerLine.match(/at\s+(.*?)\s+\((.*?):(\d+):\d+\)/) ||
                  callerLine.match(/at\s+(.*?):(\d+):\d+/);

    if (!match) return undefined;

    if (match.length === 4) {
      return {
        function: match[1],
        file: match[2],
        line: parseInt(match[3], 10),
      };
    } else if (match.length === 3) {
      return {
        file: match[1],
        line: parseInt(match[2], 10),
      };
    }

    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Safely stringify any value for logging
 * Handles circular references and non-serializable values
 */
export function safeStringify(value: unknown, indent = 0): string {
  const seen = new WeakSet();

  return JSON.stringify(
    value,
    (key, val) => {
      if (typeof val === "object" && val !== null) {
        if (seen.has(val)) {
          return "[Circular]";
        }
        seen.add(val);
      }

      // Handle special types
      if (val instanceof Error) {
        return serializeError(val);
      }
      if (val instanceof Date) {
        return val.toISOString();
      }
      if (typeof val === "function") {
        return "[Function]";
      }
      if (typeof val === "undefined") {
        return "[Undefined]";
      }
      if (typeof val === "symbol") {
        return val.toString();
      }

      return val;
    },
    indent
  );
}
