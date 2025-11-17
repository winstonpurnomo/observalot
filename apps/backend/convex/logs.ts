import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/**
 * Log entry validator matching SDK types
 */
const logEntryValidator = v.object({
  id: v.string(),
  level: v.string(),
  message: v.string(),
  context: v.object({
    timestamp: v.string(),
    environment: v.string(),
    service: v.string(),
    version: v.optional(v.string()),
    userId: v.optional(v.string()),
    requestId: v.optional(v.string()),
    sessionId: v.optional(v.string()),
    hostname: v.optional(v.string()),
  }),
  metadata: v.optional(v.any()),
  source: v.optional(
    v.object({
      file: v.optional(v.string()),
      line: v.optional(v.number()),
      function: v.optional(v.string()),
    })
  ),
});

/**
 * Create a new log entry
 * Called by the SDK's ConvexTransport
 */
export const createLog = mutation({
  args: {
    entry: logEntryValidator,
  },
  handler: async (ctx, args) => {
    const { entry } = args;

    // Store log with flattened structure for better querying
    const logId = await ctx.db.insert("logs", {
      logId: entry.id,
      level: entry.level,
      message: entry.message,
      timestamp: entry.context.timestamp,
      environment: entry.context.environment,
      service: entry.context.service,
      version: entry.context.version,
      userId: entry.context.userId,
      requestId: entry.context.requestId,
      sessionId: entry.context.sessionId,
      hostname: entry.context.hostname,
      source: entry.source,
      metadata: entry.metadata ? JSON.stringify(entry.metadata) : undefined,
    });

    return logId;
  },
});

/**
 * Batch create log entries
 * More efficient for multiple logs
 */
export const createLogsBatch = mutation({
  args: {
    entries: v.array(logEntryValidator),
  },
  handler: async (ctx, args) => {
    const { entries } = args;

    const logIds = await Promise.all(
      entries.map((entry) =>
        ctx.db.insert("logs", {
          logId: entry.id,
          level: entry.level,
          message: entry.message,
          timestamp: entry.context.timestamp,
          environment: entry.context.environment,
          service: entry.context.service,
          version: entry.context.version,
          userId: entry.context.userId,
          requestId: entry.context.requestId,
          sessionId: entry.context.sessionId,
          hostname: entry.context.hostname,
          source: entry.source,
          metadata: entry.metadata ? JSON.stringify(entry.metadata) : undefined,
        })
      )
    );

    return logIds;
  },
});

/**
 * Get logs with pagination and filtering
 */
export const getLogs = query({
  args: {
    limit: v.optional(v.number()),
    cursor: v.optional(v.string()),
    level: v.optional(v.string()),
    service: v.optional(v.string()),
    environment: v.optional(v.string()),
    userId: v.optional(v.string()),
    requestId: v.optional(v.string()),
    sessionId: v.optional(v.string()),
    startTime: v.optional(v.string()),
    endTime: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const {
      limit = 100,
      level,
      service,
      environment,
      userId,
      requestId,
      sessionId,
      startTime,
      endTime,
    } = args;

    // Build query based on filters
    let logsQuery;

    if (requestId) {
      logsQuery = ctx.db.query("logs").withIndex("by_requestId", (q) =>
        q.eq("requestId", requestId)
      );
    } else if (sessionId) {
      logsQuery = ctx.db.query("logs").withIndex("by_sessionId", (q) =>
        q.eq("sessionId", sessionId)
      );
    } else if (userId) {
      logsQuery = ctx.db.query("logs").withIndex("by_userId", (q) =>
        q.eq("userId", userId)
      );
    } else if (service && level) {
      logsQuery = ctx.db.query("logs").withIndex("by_service_level", (q) =>
        q.eq("service", service).eq("level", level)
      );
    } else if (environment && service) {
      logsQuery = ctx.db.query("logs").withIndex("by_environment_service", (q) =>
        q.eq("environment", environment).eq("service", service)
      );
    } else if (service) {
      logsQuery = ctx.db.query("logs").withIndex("by_service", (q) =>
        q.eq("service", service)
      );
    } else if (environment) {
      logsQuery = ctx.db.query("logs").withIndex("by_environment", (q) =>
        q.eq("environment", environment)
      );
    } else if (level) {
      logsQuery = ctx.db.query("logs").withIndex("by_level", (q) =>
        q.eq("level", level)
      );
    } else {
      logsQuery = ctx.db.query("logs").withIndex("by_timestamp");
    }

    // Apply additional filters
    let logs = await logsQuery.order("desc").take(limit);

    // Filter by time range if provided
    if (startTime || endTime) {
      logs = logs.filter((log) => {
        if (startTime && log.timestamp < startTime) return false;
        if (endTime && log.timestamp > endTime) return false;
        return true;
      });
    }

    // Parse metadata back to objects
    const logsWithMetadata = logs.map((log) => ({
      ...log,
      metadata: log.metadata ? JSON.parse(log.metadata) : undefined,
    }));

    return logsWithMetadata;
  },
});

/**
 * Search logs by message
 */
export const searchLogs = query({
  args: {
    searchTerm: v.string(),
    limit: v.optional(v.number()),
    level: v.optional(v.string()),
    service: v.optional(v.string()),
    environment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { searchTerm, limit = 100, level, service, environment } = args;

    // Build search query
    let searchQuery = ctx.db
      .query("logs")
      .withSearchIndex("search_message", (q) => q.search("message", searchTerm));

    // Apply filters
    if (level) {
      searchQuery = searchQuery.filter((q) => q.eq(q.field("level"), level));
    }
    if (service) {
      searchQuery = searchQuery.filter((q) => q.eq(q.field("service"), service));
    }
    if (environment) {
      searchQuery = searchQuery.filter((q) =>
        q.eq(q.field("environment"), environment)
      );
    }

    const logs = await searchQuery.take(limit);

    // Parse metadata back to objects
    const logsWithMetadata = logs.map((log) => ({
      ...log,
      metadata: log.metadata ? JSON.parse(log.metadata) : undefined,
    }));

    return logsWithMetadata;
  },
});

/**
 * Get logs for a specific request (trace)
 */
export const getLogsByRequestId = query({
  args: {
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    const logs = await ctx.db
      .query("logs")
      .withIndex("by_requestId", (q) => q.eq("requestId", args.requestId))
      .order("asc")
      .collect();

    // Parse metadata back to objects
    const logsWithMetadata = logs.map((log) => ({
      ...log,
      metadata: log.metadata ? JSON.parse(log.metadata) : undefined,
    }));

    return logsWithMetadata;
  },
});

/**
 * Get log statistics
 */
export const getLogStats = query({
  args: {
    service: v.optional(v.string()),
    environment: v.optional(v.string()),
    startTime: v.optional(v.string()),
    endTime: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { service, environment, startTime, endTime } = args;

    let logsQuery;

    if (service && environment) {
      logsQuery = ctx.db.query("logs").withIndex("by_environment_service", (q) =>
        q.eq("environment", environment).eq("service", service)
      );
    } else if (service) {
      logsQuery = ctx.db.query("logs").withIndex("by_service", (q) =>
        q.eq("service", service)
      );
    } else if (environment) {
      logsQuery = ctx.db.query("logs").withIndex("by_environment", (q) =>
        q.eq("environment", environment)
      );
    } else {
      logsQuery = ctx.db.query("logs");
    }

    let logs = await logsQuery.collect();

    // Filter by time range if provided
    if (startTime || endTime) {
      logs = logs.filter((log) => {
        if (startTime && log.timestamp < startTime) return false;
        if (endTime && log.timestamp > endTime) return false;
        return true;
      });
    }

    // Calculate statistics
    const stats = {
      total: logs.length,
      byLevel: {
        debug: logs.filter((l) => l.level === "debug").length,
        info: logs.filter((l) => l.level === "info").length,
        warn: logs.filter((l) => l.level === "warn").length,
        error: logs.filter((l) => l.level === "error").length,
        fatal: logs.filter((l) => l.level === "fatal").length,
      },
      services: [...new Set(logs.map((l) => l.service))],
      environments: [...new Set(logs.map((l) => l.environment))],
    };

    return stats;
  },
});

/**
 * Delete old logs (for cleanup)
 */
export const deleteOldLogs = mutation({
  args: {
    beforeTimestamp: v.string(),
  },
  handler: async (ctx, args) => {
    const logs = await ctx.db
      .query("logs")
      .withIndex("by_timestamp")
      .filter((q) => q.lt(q.field("timestamp"), args.beforeTimestamp))
      .collect();

    for (const log of logs) {
      await ctx.db.delete(log._id);
    }

    return { deleted: logs.length };
  },
});
