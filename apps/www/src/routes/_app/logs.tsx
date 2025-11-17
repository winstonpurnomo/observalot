import { convexQuery } from "@convex-dev/react-query";
import { api } from "@repo/backend/convex/_generated/api";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type SortingState,
} from "@tanstack/react-table";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Filter, RefreshCw, Search } from "lucide-react";
import { useState, useMemo } from "react";
import { defineTanstackRouteHead, Title } from "@/components/header";
import { LogDetailRow } from "@/components/log-detail-row";

export const Route = createFileRoute("/_app/logs")({
  ...defineTanstackRouteHead("Logs"),
  component: LogsPage,
});

// Type for our log data
interface LogEntry {
  _id: string;
  _creationTime: number;
  logId: string;
  level: string;
  message: string;
  timestamp: string;
  environment: string;
  service: string;
  version?: string;
  userId?: string;
  requestId?: string;
  sessionId?: string;
  hostname?: string;
  source?: {
    file?: string;
    line?: number;
    function?: string;
  };
  metadata?: any;
}

const columnHelper = createColumnHelper<LogEntry>();

// Log level badge component
function LogLevelBadge({ level }: { level: string }) {
  const styles = {
    debug: "bg-gray-100 text-gray-700 border-gray-300",
    info: "bg-blue-100 text-blue-700 border-blue-300",
    warn: "bg-yellow-100 text-yellow-700 border-yellow-300",
    error: "bg-red-100 text-red-700 border-red-300",
    fatal: "bg-purple-100 text-purple-700 border-purple-300",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-medium text-xs uppercase ${styles[level as keyof typeof styles] || styles.info}`}
    >
      {level}
    </span>
  );
}

// Timestamp formatter
function formatTimestamp(timestamp: string) {
  const date = new Date(timestamp);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function LogsPage() {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "timestamp", desc: true },
  ]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedLevel, setSelectedLevel] = useState<string>("all");
  const [selectedService, setSelectedService] = useState<string>("all");

  // Fetch logs from Convex
  const { data: logs = [], refetch } = useSuspenseQuery(
    convexQuery(api.logs.getLogs, {
      limit: 1000,
    })
  );

  // Get unique services for filter
  const services = useMemo(() => {
    const uniqueServices = new Set(logs.map((log) => log.service));
    return Array.from(uniqueServices).sort();
  }, [logs]);

  // Define columns
  const columns = useMemo(
    () => [
      columnHelper.accessor("timestamp", {
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold hover:text-foreground"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            type="button"
          >
            Timestamp
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="h-4 w-4" />
            ) : null}
          </button>
        ),
        cell: (info) => (
          <span className="font-mono text-sm">
            {formatTimestamp(info.getValue())}
          </span>
        ),
        size: 180,
      }),
      columnHelper.accessor("level", {
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold hover:text-foreground"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            type="button"
          >
            Level
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="h-4 w-4" />
            ) : null}
          </button>
        ),
        cell: (info) => <LogLevelBadge level={info.getValue()} />,
        size: 100,
      }),
      columnHelper.accessor("service", {
        header: ({ column }) => (
          <button
            className="flex items-center gap-1 font-semibold hover:text-foreground"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            type="button"
          >
            Service
            {column.getIsSorted() === "asc" ? (
              <ChevronUp className="h-4 w-4" />
            ) : column.getIsSorted() === "desc" ? (
              <ChevronDown className="h-4 w-4" />
            ) : null}
          </button>
        ),
        cell: (info) => (
          <span className="font-medium text-sm">{info.getValue()}</span>
        ),
        size: 120,
      }),
      columnHelper.accessor("message", {
        header: "Message",
        cell: (info) => (
          <span className="text-sm">{info.getValue()}</span>
        ),
        size: 400,
      }),
      columnHelper.accessor("requestId", {
        header: "Request ID",
        cell: (info) =>
          info.getValue() ? (
            <span className="font-mono text-muted-foreground text-xs">
              {info.getValue()}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">-</span>
          ),
        size: 150,
      }),
      columnHelper.accessor("source", {
        header: "Source",
        cell: (info) => {
          const source = info.getValue();
          return source?.file ? (
            <span className="font-mono text-muted-foreground text-xs">
              {source.file}:{source.line}
            </span>
          ) : (
            <span className="text-muted-foreground text-xs">-</span>
          );
        },
        size: 200,
      }),
    ],
    []
  );

  // Filter logs based on selected filters
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (selectedLevel !== "all" && log.level !== selectedLevel) return false;
      if (selectedService !== "all" && log.service !== selectedService)
        return false;
      return true;
    });
  }, [logs, selectedLevel, selectedService]);

  const table = useReactTable({
    data: filteredLogs,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="flex h-full flex-col">
      <Title>Logs</Title>

      {/* Header with filters */}
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-3xl">Observability Logs</h1>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-primary-foreground transition-colors hover:bg-primary/90"
            type="button"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search messages..."
              value={globalFilter ?? ""}
              onChange={(e) => setGlobalFilter(e.target.value)}
              className="w-full rounded-lg border border-border bg-background py-2 pr-3 pl-10 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Level filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="all">All Levels</option>
              <option value="debug">Debug</option>
              <option value="info">Info</option>
              <option value="warn">Warn</option>
              <option value="error">Error</option>
              <option value="fatal">Fatal</option>
            </select>
          </div>

          {/* Service filter */}
          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="all">All Services</option>
            {services.map((service) => (
              <option key={service} value={service}>
                {service}
              </option>
            ))}
          </select>

          {/* Log count */}
          <div className="rounded-lg bg-muted px-3 py-2 text-muted-foreground text-sm">
            {filteredLogs.length} logs
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-lg border border-border">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10 bg-muted">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    style={{ width: header.column.getSize() }}
                    className="border-b border-border px-4 py-3 text-left text-muted-foreground text-sm"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="bg-background">
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row) => (
                <>
                  <tr
                    key={row.id}
                    className="border-b border-border transition-colors hover:bg-muted/50"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr key={`${row.id}-details`} className="bg-muted/10">
                    <td colSpan={columns.length} className="px-4 py-2">
                      <LogDetailRow log={row.original} />
                    </td>
                  </tr>
                </>
              ))
            ) : (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-muted-foreground"
                >
                  No logs found. Start logging to see data here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
