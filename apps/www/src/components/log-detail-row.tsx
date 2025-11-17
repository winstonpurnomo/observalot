import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

interface LogDetailRowProps {
  log: {
    logId: string;
    requestId?: string;
    sessionId?: string;
    userId?: string;
    hostname?: string;
    version?: string;
    environment: string;
    metadata?: any;
    source?: {
      file?: string;
      line?: number;
      function?: string;
    };
  };
}

export function LogDetailRow({ log }: LogDetailRowProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const hasDetails =
    log.metadata ||
    log.requestId ||
    log.sessionId ||
    log.userId ||
    log.hostname ||
    log.source;

  if (!hasDetails) {
    return null;
  }

  return (
    <>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1 text-muted-foreground text-xs transition-colors hover:text-foreground"
        type="button"
      >
        {isExpanded ? (
          <ChevronDown className="h-3 w-3" />
        ) : (
          <ChevronRight className="h-3 w-3" />
        )}
        {isExpanded ? "Hide" : "Show"} details
      </button>

      {isExpanded && (
        <div className="mt-2 space-y-3 rounded-md border border-border bg-muted/30 p-4">
          {/* Context Information */}
          {(log.requestId || log.sessionId || log.userId || log.hostname) && (
            <div className="space-y-1">
              <h4 className="font-medium text-sm">Context</h4>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {log.requestId && (
                  <>
                    <dt className="text-muted-foreground">Request ID:</dt>
                    <dd className="font-mono">{log.requestId}</dd>
                  </>
                )}
                {log.sessionId && (
                  <>
                    <dt className="text-muted-foreground">Session ID:</dt>
                    <dd className="font-mono">{log.sessionId}</dd>
                  </>
                )}
                {log.userId && (
                  <>
                    <dt className="text-muted-foreground">User ID:</dt>
                    <dd className="font-mono">{log.userId}</dd>
                  </>
                )}
                {log.hostname && (
                  <>
                    <dt className="text-muted-foreground">Hostname:</dt>
                    <dd className="font-mono">{log.hostname}</dd>
                  </>
                )}
                {log.version && (
                  <>
                    <dt className="text-muted-foreground">Version:</dt>
                    <dd className="font-mono">{log.version}</dd>
                  </>
                )}
              </dl>
            </div>
          )}

          {/* Source Information */}
          {log.source && (
            <div className="space-y-1">
              <h4 className="font-medium text-sm">Source</h4>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                {log.source.file && (
                  <>
                    <dt className="text-muted-foreground">File:</dt>
                    <dd className="font-mono">{log.source.file}</dd>
                  </>
                )}
                {log.source.line && (
                  <>
                    <dt className="text-muted-foreground">Line:</dt>
                    <dd className="font-mono">{log.source.line}</dd>
                  </>
                )}
                {log.source.function && (
                  <>
                    <dt className="text-muted-foreground">Function:</dt>
                    <dd className="font-mono">{log.source.function}</dd>
                  </>
                )}
              </dl>
            </div>
          )}

          {/* Metadata */}
          {log.metadata && (
            <div className="space-y-1">
              <h4 className="font-medium text-sm">Metadata</h4>
              <pre className="overflow-x-auto rounded bg-background p-2 font-mono text-xs">
                {JSON.stringify(log.metadata, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </>
  );
}
