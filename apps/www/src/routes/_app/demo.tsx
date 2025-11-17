import { convexMutation } from "@convex-dev/react-query";
import { api } from "@repo/backend/convex/_generated/api";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { defineTanstackRouteHead, Title } from "@/components/header";

export const Route = createFileRoute("/_app/demo")({
  ...defineTanstackRouteHead("Demo"),
  component: DemoPage,
});

// Simulate the SDK logger for demo purposes
function createDemoLog(
  level: "debug" | "info" | "warn" | "error" | "fatal",
  message: string,
  metadata?: any
) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
    level,
    message,
    context: {
      timestamp: new Date().toISOString(),
      environment: "demo",
      service: "demo-app",
      version: "1.0.0",
      requestId: `req-${Math.random().toString(36).substring(2, 11)}`,
      sessionId: `sess-${Math.random().toString(36).substring(2, 11)}`,
      userId: "demo-user",
      hostname: "demo.observalot.app",
    },
    metadata,
    source: {
      file: "demo.tsx",
      line: Math.floor(Math.random() * 100) + 1,
      function: "handleDemoAction",
    },
  };
}

function DemoPage() {
  const [isGenerating, setIsGenerating] = useState(false);

  const createLogMutation = useMutation(
    convexMutation(api.logs.createLog, {})
  );

  const handleGenerateLog = async (
    level: "debug" | "info" | "warn" | "error" | "fatal"
  ) => {
    const messages = {
      debug: [
        "Database query executed successfully",
        "Cache hit for user preferences",
        "API request validated",
      ],
      info: [
        "User logged in successfully",
        "Payment processed",
        "Email sent to user",
      ],
      warn: [
        "API rate limit approaching threshold",
        "Deprecated function called",
        "Cache miss for frequently accessed data",
      ],
      error: [
        "Failed to connect to database",
        "Invalid API response received",
        "File upload failed",
      ],
      fatal: [
        "Out of memory error",
        "Critical service unavailable",
        "Data corruption detected",
      ],
    };

    const message = messages[level][Math.floor(Math.random() * messages[level].length)];

    const metadata: any = {
      tags: ["demo", level],
    };

    if (level === "info" || level === "warn") {
      metadata.duration = Math.floor(Math.random() * 1000) + 100;
    }

    if (level === "error" || level === "fatal") {
      metadata.error = {
        name: "DemoError",
        message: `Simulated ${level} error`,
        stack: "Error: Simulated error\n    at handleDemoAction (demo.tsx:42)\n    at onClick (demo.tsx:89)",
      };
    }

    const log = createDemoLog(level, message, metadata);

    await createLogMutation.mutateAsync({ entry: log });
  };

  const handleGenerateMultipleLogs = async () => {
    setIsGenerating(true);
    const levels: Array<"debug" | "info" | "warn" | "error" | "fatal"> = [
      "debug",
      "info",
      "info",
      "info",
      "warn",
      "error",
    ];

    for (const level of levels) {
      await handleGenerateLog(level);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    setIsGenerating(false);
  };

  return (
    <div className="flex h-full flex-col">
      <Title>Demo</Title>

      <div className="mx-auto w-full max-w-4xl space-y-8">
        <div>
          <h1 className="font-bold text-3xl">Observalot Demo</h1>
          <p className="mt-2 text-muted-foreground">
            Test the observability platform by generating sample logs
          </p>
        </div>

        {/* SDK Example */}
        <div className="space-y-4 rounded-lg border border-border bg-card p-6">
          <h2 className="font-semibold text-xl">SDK Usage Example</h2>

          <div className="space-y-3">
            <p className="text-muted-foreground text-sm">
              Here's how you would use the Observalot SDK in your application:
            </p>

            <pre className="overflow-x-auto rounded-md bg-muted p-4 font-mono text-sm">
{`import { ObservalotLogger, ConvexTransport } from '@observalot/sdk';
import { ConvexHttpClient } from 'convex/browser';
import { api } from './convex/_generated/api';

// Initialize Convex client
const convex = new ConvexHttpClient(process.env.CONVEX_URL);

// Create logger with Convex transport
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

// Use the logger
logger.info('User logged in', { userId: user.id });
logger.error('Payment failed', error, { amount: 99.99 });

// Create child logger with request context
const requestLogger = logger.child({
  requestId: req.id,
  userId: req.user.id,
});

requestLogger.info('Processing payment');`}
            </pre>
          </div>
        </div>

        {/* Generate Logs */}
        <div className="space-y-4 rounded-lg border border-border bg-card p-6">
          <h2 className="font-semibold text-xl">Generate Sample Logs</h2>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <button
              onClick={() => handleGenerateLog("debug")}
              disabled={createLogMutation.isPending}
              className="rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 font-medium text-gray-700 text-sm transition-colors hover:bg-gray-100 disabled:opacity-50"
              type="button"
            >
              Generate Debug
            </button>

            <button
              onClick={() => handleGenerateLog("info")}
              disabled={createLogMutation.isPending}
              className="rounded-lg border border-blue-300 bg-blue-50 px-4 py-3 font-medium text-blue-700 text-sm transition-colors hover:bg-blue-100 disabled:opacity-50"
              type="button"
            >
              Generate Info
            </button>

            <button
              onClick={() => handleGenerateLog("warn")}
              disabled={createLogMutation.isPending}
              className="rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3 font-medium text-yellow-700 text-sm transition-colors hover:bg-yellow-100 disabled:opacity-50"
              type="button"
            >
              Generate Warn
            </button>

            <button
              onClick={() => handleGenerateLog("error")}
              disabled={createLogMutation.isPending}
              className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 font-medium text-red-700 text-sm transition-colors hover:bg-red-100 disabled:opacity-50"
              type="button"
            >
              Generate Error
            </button>

            <button
              onClick={() => handleGenerateLog("fatal")}
              disabled={createLogMutation.isPending}
              className="rounded-lg border border-purple-300 bg-purple-50 px-4 py-3 font-medium text-purple-700 text-sm transition-colors hover:bg-purple-100 disabled:opacity-50"
              type="button"
            >
              Generate Fatal
            </button>

            <button
              onClick={handleGenerateMultipleLogs}
              disabled={isGenerating || createLogMutation.isPending}
              className="rounded-lg bg-primary px-4 py-3 font-medium text-primary-foreground text-sm transition-colors hover:bg-primary/90 disabled:opacity-50"
              type="button"
            >
              {isGenerating ? "Generating..." : "Generate Multiple"}
            </button>
          </div>

          {createLogMutation.isSuccess && (
            <div className="rounded-md bg-green-50 p-3 text-green-700 text-sm">
              Log created successfully! Check the{" "}
              <a href="/logs" className="font-medium underline">
                Logs page
              </a>{" "}
              to see it.
            </div>
          )}

          {createLogMutation.isError && (
            <div className="rounded-md bg-red-50 p-3 text-red-700 text-sm">
              Failed to create log. Please try again.
            </div>
          )}
        </div>

        {/* Best Practices */}
        <div className="space-y-4 rounded-lg border border-border bg-card p-6">
          <h2 className="font-semibold text-xl">Opinionated Best Practices</h2>

          <div className="space-y-3">
            <div>
              <h3 className="font-medium">1. Use the right log level</h3>
              <ul className="mt-1 space-y-1 pl-5 text-muted-foreground text-sm list-disc">
                <li>
                  <strong>Debug:</strong> Detailed diagnostic information
                </li>
                <li>
                  <strong>Info:</strong> General informational messages
                </li>
                <li>
                  <strong>Warn:</strong> Potentially harmful situations
                </li>
                <li>
                  <strong>Error:</strong> Error events that might allow the app to
                  continue
                </li>
                <li>
                  <strong>Fatal:</strong> Severe errors causing app termination
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-medium">2. Include context</h3>
              <p className="mt-1 text-muted-foreground text-sm">
                Always include request IDs, session IDs, and user IDs for
                traceability across your distributed system.
              </p>
            </div>

            <div>
              <h3 className="font-medium">3. Add structured metadata</h3>
              <p className="mt-1 text-muted-foreground text-sm">
                Include relevant data as metadata objects instead of
                interpolating into the message string. This makes logs
                searchable and analyzable.
              </p>
            </div>

            <div>
              <h3 className="font-medium">4. Use child loggers</h3>
              <p className="mt-1 text-muted-foreground text-sm">
                Create child loggers for request-scoped logging to automatically
                propagate context like request IDs.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
