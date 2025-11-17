import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Observalot Database Schema
 *
 * Designed for:
 * - Fast querying by time range
 * - Filtering by level, service, environment
 * - Full-text search on messages
 * - Correlation via requestId and sessionId
 */
export default defineSchema({
  logs: defineTable({
    // Core fields
    level: v.string(), // "debug" | "info" | "warn" | "error" | "fatal"
    message: v.string(),
    timestamp: v.string(), // ISO timestamp

    // Context fields
    environment: v.string(),
    service: v.string(),
    version: v.optional(v.string()),
    userId: v.optional(v.string()),
    requestId: v.optional(v.string()),
    sessionId: v.optional(v.string()),
    hostname: v.optional(v.string()),

    // Source information
    source: v.optional(
      v.object({
        file: v.optional(v.string()),
        line: v.optional(v.number()),
        function: v.optional(v.string()),
      })
    ),

    // Metadata (stored as JSON string for flexibility)
    metadata: v.optional(v.string()),

    // Original log ID from SDK
    logId: v.string(),
  })
    // Indexes for efficient querying
    .index("by_timestamp", ["timestamp"])
    .index("by_level", ["level", "timestamp"])
    .index("by_service", ["service", "timestamp"])
    .index("by_environment", ["environment", "timestamp"])
    .index("by_requestId", ["requestId"])
    .index("by_sessionId", ["sessionId"])
    .index("by_userId", ["userId"])
    // Composite index for common query patterns
    .index("by_service_level", ["service", "level", "timestamp"])
    .index("by_environment_service", ["environment", "service", "timestamp"])
    // Search index for messages
    .searchIndex("search_message", {
      searchField: "message",
      filterFields: ["level", "service", "environment"],
    }),

  // Resource table (existing)
  resource: defineTable({
    // existing fields if any
  }),
});
