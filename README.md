# Observalot

> A comprehensive, beginner-friendly observability platform for modern applications

Observalot is an opinionated observability platform that makes logging simple, powerful, and beginner-friendly. Built with TypeScript, Convex, and Tanstack Start, it provides everything you need to monitor your applications effectively.

## Features

- **TypeScript SDK** - Fully typed, opinionated logging library
- **Real-time Dashboard** - Beautiful log viewer with advanced filtering and sorting
- **Convex Backend** - Serverless, real-time database for log storage
- **Beginner Friendly** - Opinionated best practices baked in
- **Advanced Filtering** - Search, filter by level, service, environment, and more
- **Context Propagation** - Request IDs, session IDs, and user tracking
- **Structured Logging** - Rich metadata support
- **Performance Tracking** - Built-in duration tracking

## Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Convex

```bash
cd apps/backend
pnpm run setup
```

### 3. Start Development

```bash
# From the root directory
pnpm dev
```

This will start:
- Convex backend (development mode)
- Web dashboard at `http://localhost:3001`

## Project Structure

```
observalot/
├── apps/
│   ├── backend/          # Convex backend
│   │   └── convex/
│   │       ├── schema.ts # Database schema
│   │       └── logs.ts   # Log mutations and queries
│   └── www/              # Tanstack Start dashboard
│       └── src/
│           ├── routes/
│           │   └── _app/
│           │       ├── logs.tsx  # Log viewer
│           │       └── demo.tsx  # Demo page
│           └── components/
└── packages/
    └── sdk/              # TypeScript logging SDK
        └── src/
            ├── logger.ts      # Main logger class
            ├── types.ts       # Type definitions
            └── transports/    # Log transports
```

## Using the SDK

### Basic Usage

```typescript
import { ObservalotLogger, ConsoleTransport } from '@observalot/sdk';

const logger = new ObservalotLogger({
  service: 'my-app',
  environment: 'production',
  version: '1.0.0',
  transports: [new ConsoleTransport()],
});

logger.info('Application started');
logger.error('Something went wrong', error);
```

### With Convex Transport

```typescript
import { ObservalotLogger, ConvexTransport } from '@observalot/sdk';
import { ConvexHttpClient } from 'convex/browser';
import { api } from './convex/_generated/api';

const convex = new ConvexHttpClient(process.env.CONVEX_URL);

const logger = new ObservalotLogger({
  service: 'my-app',
  environment: process.env.NODE_ENV,
  version: '1.0.0',
  transports: [
    new ConvexTransport(
      (entry) => convex.mutation(api.logs.createLog, { entry })
    ),
  ],
});
```

### Child Loggers (Request Scoping)

```typescript
// Create a child logger with request context
const requestLogger = logger.child({
  requestId: req.id,
  userId: req.user.id,
  sessionId: req.session.id,
});

requestLogger.info('Processing payment', {
  amount: 99.99,
  currency: 'USD',
});
```

### Performance Tracking

```typescript
const endTimer = logger.startTimer('Database query');

// ... perform operation ...

endTimer(); // Logs with duration in metadata
```

### HTTP Request Logging

```typescript
logger.logRequest('POST', '/api/users', 201, 145, {
  userId: '123',
  created: true,
});
```

## Log Levels

Observalot enforces the use of appropriate log levels:

- **debug** - Detailed diagnostic information (e.g., variable values, function calls)
- **info** - General informational messages (e.g., "User logged in", "Email sent")
- **warn** - Potentially harmful situations (e.g., "API rate limit approaching")
- **error** - Error events that might allow the app to continue (e.g., "Payment failed")
- **fatal** - Severe errors that will cause the app to abort (e.g., "Out of memory")

## Opinionated Best Practices

### 1. Always Include Context

Every log automatically includes:
- Timestamp (ISO 8601)
- Service name
- Environment
- Request ID (when available)
- Session ID (when available)
- User ID (when available)

### 2. Use Structured Metadata

```typescript
// ✅ Good - Structured metadata
logger.info('Payment processed', {
  amount: 99.99,
  currency: 'USD',
  userId: '123',
  paymentMethod: 'card',
});

// ❌ Bad - Interpolated message
logger.info(`Payment of $99.99 USD processed for user 123 via card`);
```

### 3. Proper Error Handling

```typescript
try {
  await processPayment();
} catch (error) {
  // ✅ Good - Error object passed separately
  logger.error('Payment processing failed', error, {
    userId: user.id,
    amount: 99.99,
  });
}
```

### 4. Use Child Loggers for Scoped Context

```typescript
// ✅ Good - Context propagates automatically
const requestLogger = logger.child({
  requestId: req.id,
  userId: req.user.id,
});

requestLogger.info('Starting payment processing');
requestLogger.info('Payment validated');
requestLogger.info('Payment completed');

// ❌ Bad - Manual context repetition
logger.info('Starting payment processing', { requestId: req.id });
logger.info('Payment validated', { requestId: req.id });
logger.info('Payment completed', { requestId: req.id });
```

## Dashboard Features

### Log Viewer (`/logs`)

- **Real-time updates** - Logs appear instantly via Convex subscriptions
- **Advanced filtering** - Filter by level, service, environment
- **Full-text search** - Search log messages
- **Sortable columns** - Click column headers to sort
- **Expandable details** - View full metadata, source info, and context
- **Request tracing** - Group logs by request ID

### Demo Page (`/demo`)

- Generate sample logs to test the platform
- See SDK usage examples
- Learn best practices

## API Reference

### ObservalotLogger

#### Constructor

```typescript
new ObservalotLogger(config: LoggerConfig)
```

**Config Options:**

```typescript
interface LoggerConfig {
  service: string;              // Service name (required)
  environment: string;          // Environment (required)
  version?: string;             // App version
  level?: LogLevel;             // Minimum log level (default: 'info')
  transports?: LogTransport[];  // Log transports
  defaultContext?: Partial<LogContext>;   // Default context
  defaultMetadata?: LogMetadata;          // Default metadata
  captureStackTrace?: boolean;  // Capture source info (default: true)
}
```

#### Methods

- `logger.debug(message, metadata?)` - Log debug message
- `logger.info(message, metadata?)` - Log info message
- `logger.warn(message, metadata?)` - Log warning message
- `logger.error(message, error?, metadata?)` - Log error message
- `logger.fatal(message, error?, metadata?)` - Log fatal message
- `logger.child(context)` - Create child logger with additional context
- `logger.startTimer(message, metadata?)` - Start performance timer
- `logger.logRequest(method, path, statusCode, duration, metadata?)` - Log HTTP request
- `logger.setLevel(level)` - Change minimum log level
- `logger.addTransport(transport)` - Add a transport
- `logger.removeTransport(name)` - Remove a transport
- `logger.flush()` - Flush all transports

### Transports

#### ConsoleTransport

Outputs logs to the console with colored formatting.

```typescript
new ConsoleTransport(level?: LogLevel)
```

#### ConvexTransport

Sends logs to Convex backend with batching.

```typescript
new ConvexTransport(
  sendLogMutation: (entry: LogEntry) => Promise<void>,
  options?: {
    level?: LogLevel;
    batchSize?: number;      // Default: 10
    batchTimeout?: number;   // Default: 1000ms
  }
)
```

## Environment Variables

```bash
# Convex
CONVEX_URL=https://your-deployment.convex.cloud

# Optional - for custom deployments
NODE_ENV=development|production
```

## Technology Stack

- **TypeScript** - Type-safe development
- **Convex** - Serverless backend with real-time subscriptions
- **Tanstack Start** - Modern React framework
- **Tanstack React Table** - Powerful table component
- **Tanstack React Query** - Data fetching and caching
- **Tailwind CSS** - Utility-first styling
- **Turbo** - Monorepo build system
- **pnpm** - Fast package manager

## Contributing

Contributions are welcome! Please read our contributing guidelines first.

## License

MIT

## Support

For issues and questions, please visit our [GitHub Issues](https://github.com/observalot/observalot/issues).
