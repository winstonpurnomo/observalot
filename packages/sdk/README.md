# @observalot/sdk

> Opinionated TypeScript logging SDK for modern applications

The Observalot SDK provides a powerful, type-safe logging solution with built-in best practices for observability.

## Installation

```bash
npm install @observalot/sdk
# or
pnpm add @observalot/sdk
# or
yarn add @observalot/sdk
```

## Quick Start

```typescript
import { ObservalotLogger, ConsoleTransport } from '@observalot/sdk';

const logger = new ObservalotLogger({
  service: 'my-app',
  environment: 'production',
  version: '1.0.0',
  transports: [new ConsoleTransport()],
});

logger.info('Application started');
```

## Core Concepts

### Log Levels

The SDK enforces five log levels in order of severity:

1. **debug** - Detailed diagnostic information
2. **info** - General informational messages
3. **warn** - Warning messages for potentially harmful situations
4. **error** - Error events that might still allow the app to continue
5. **fatal** - Very severe errors that will likely cause the app to abort

### Structured Logging

Every log entry has a consistent structure:

```typescript
interface LogEntry {
  id: string;              // Unique identifier
  level: LogLevel;         // Log level
  message: string;         // Human-readable message
  context: LogContext;     // Contextual information
  metadata?: LogMetadata;  // Additional metadata
  source?: {               // Source location
    file?: string;
    line?: number;
    function?: string;
  };
}
```

### Context

Context is automatically included with every log:

```typescript
interface LogContext {
  timestamp: string;      // ISO 8601 timestamp
  environment: string;    // Environment (production, staging, etc.)
  service: string;        // Service name
  version?: string;       // Application version
  userId?: string;        // User ID
  requestId?: string;     // Request ID for tracing
  sessionId?: string;     // Session ID
  hostname?: string;      // Hostname or instance ID
}
```

### Metadata

Add structured metadata for rich debugging:

```typescript
logger.info('Payment processed', {
  amount: 99.99,
  currency: 'USD',
  userId: '123',
  paymentMethod: 'card',
  duration: 1234, // ms
});
```

## Usage Examples

### Basic Logging

```typescript
logger.debug('Database query executed', { query: 'SELECT * FROM users' });
logger.info('User logged in', { userId: '123' });
logger.warn('API rate limit approaching', { current: 95, limit: 100 });
logger.error('Payment failed', error, { userId: '123', amount: 99.99 });
logger.fatal('Database connection lost', error);
```

### Child Loggers

Create child loggers to automatically propagate context:

```typescript
// Create child logger for a request
const requestLogger = logger.child({
  requestId: 'req-abc123',
  userId: 'user-456',
});

// All logs from this logger will include the context
requestLogger.info('Processing request');
requestLogger.info('Validating input');
requestLogger.info('Request completed');
```

### Performance Tracking

Track operation duration automatically:

```typescript
const endTimer = logger.startTimer('Database query');

const results = await db.query('SELECT * FROM users');

endTimer(); // Logs "Database query" with duration in metadata
```

### HTTP Request Logging

Standardized request logging:

```typescript
app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.logRequest(
      req.method,
      req.path,
      res.statusCode,
      duration,
      { userId: req.user?.id }
    );
  });

  next();
});
```

### Express/Connect Middleware Example

```typescript
import { ObservalotLogger, ConvexTransport } from '@observalot/sdk';

// Create logger
const logger = new ObservalotLogger({
  service: 'api-server',
  environment: process.env.NODE_ENV,
  version: process.env.APP_VERSION,
});

// Add to request
app.use((req, res, next) => {
  // Create request-scoped logger
  req.logger = logger.child({
    requestId: req.id,
    userId: req.user?.id,
    sessionId: req.session?.id,
  });
  next();
});

// Use in routes
app.post('/api/users', async (req, res) => {
  req.logger.info('Creating user', { email: req.body.email });

  try {
    const user = await createUser(req.body);
    req.logger.info('User created successfully', { userId: user.id });
    res.json(user);
  } catch (error) {
    req.logger.error('Failed to create user', error, {
      email: req.body.email,
    });
    res.status(500).json({ error: 'Failed to create user' });
  }
});
```

## Transports

### Console Transport

Outputs logs to the console with colored formatting:

```typescript
import { ConsoleTransport } from '@observalot/sdk';

const transport = new ConsoleTransport('info'); // Minimum level

logger.addTransport(transport);
```

### Convex Transport

Sends logs to Convex backend with automatic batching:

```typescript
import { ConvexTransport } from '@observalot/sdk';
import { ConvexHttpClient } from 'convex/browser';
import { api } from './convex/_generated/api';

const convex = new ConvexHttpClient(process.env.CONVEX_URL);

const transport = new ConvexTransport(
  (entry) => convex.mutation(api.logs.createLog, { entry }),
  {
    level: 'info',
    batchSize: 10,      // Number of logs to batch
    batchTimeout: 1000, // Max time to wait before sending batch (ms)
  }
);

logger.addTransport(transport);
```

### Custom Transport

Create your own transport:

```typescript
import type { LogTransport, LogEntry } from '@observalot/sdk';

class CustomTransport implements LogTransport {
  name = 'custom';
  level = 'info';

  send(entry: LogEntry): void {
    // Send log to your backend
    fetch('/api/logs', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }

  async flush(): Promise<void> {
    // Optional: Flush any pending logs
  }
}

logger.addTransport(new CustomTransport());
```

## Configuration

### Logger Config

```typescript
interface LoggerConfig {
  // Required
  service: string;              // Service name
  environment: string;          // Environment

  // Optional
  version?: string;             // Application version
  level?: LogLevel;             // Minimum log level (default: 'info')
  transports?: LogTransport[];  // Array of transports
  defaultContext?: Partial<LogContext>;   // Default context
  defaultMetadata?: LogMetadata;          // Default metadata
  captureStackTrace?: boolean;  // Capture source info (default: true)
}
```

### Example Configuration

```typescript
const logger = new ObservalotLogger({
  service: 'api-server',
  environment: process.env.NODE_ENV,
  version: '1.0.0',
  level: 'debug',
  transports: [
    new ConsoleTransport('debug'),
    new ConvexTransport(sendLog, { level: 'info' }),
  ],
  defaultContext: {
    hostname: os.hostname(),
  },
  defaultMetadata: {
    tags: ['api', 'production'],
  },
  captureStackTrace: true,
});
```

## Best Practices

### 1. Use Appropriate Log Levels

```typescript
// ✅ Good
logger.debug('Cache miss', { key: 'user:123' });
logger.info('User logged in', { userId: '123' });
logger.warn('API quota at 90%', { current: 900, limit: 1000 });
logger.error('Payment failed', error, { userId: '123' });
logger.fatal('Database unavailable', error);

// ❌ Bad
logger.error('User logged in'); // Not an error!
logger.debug('Payment failed'); // Too low severity!
```

### 2. Include Structured Metadata

```typescript
// ✅ Good - Structured and searchable
logger.info('Order placed', {
  orderId: '123',
  userId: 'user-456',
  total: 99.99,
  items: 3,
});

// ❌ Bad - Unstructured string
logger.info('Order 123 placed by user-456 for $99.99 with 3 items');
```

### 3. Use Child Loggers for Context Propagation

```typescript
// ✅ Good - Context automatically propagates
const reqLogger = logger.child({
  requestId: req.id,
  userId: req.user.id,
});
reqLogger.info('Processing request');
reqLogger.info('Validated input');

// ❌ Bad - Repeating context
logger.info('Processing request', { requestId: req.id, userId: req.user.id });
logger.info('Validated input', { requestId: req.id, userId: req.user.id });
```

### 4. Always Log Errors with Error Objects

```typescript
// ✅ Good - Error object included
logger.error('Payment processing failed', error, {
  userId: user.id,
  amount: 99.99,
});

// ❌ Bad - Only error message
logger.error('Payment processing failed: ' + error.message);
```

### 5. Use Performance Tracking

```typescript
// ✅ Good - Automatic duration tracking
const endTimer = logger.startTimer('Database query');
const results = await db.query();
endTimer();

// ❌ Bad - Manual timing
const start = Date.now();
const results = await db.query();
logger.info('Database query', { duration: Date.now() - start });
```

## API Reference

See the main [Observalot README](../../README.md#api-reference) for the complete API reference.

## TypeScript Support

The SDK is written in TypeScript and provides full type definitions:

```typescript
import type {
  LogLevel,
  LogEntry,
  LogContext,
  LogMetadata,
  LogTransport,
  LoggerConfig,
} from '@observalot/sdk';
```

## License

MIT
