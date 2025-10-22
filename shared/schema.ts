import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  name: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Actions table
export const actions = pgTable("actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  points: integer("points").notNull(), // 1, 2, 3, or 5
});

export const insertActionSchema = createInsertSchema(actions).omit({
  id: true,
});

export type InsertAction = z.infer<typeof insertActionSchema>;
export type Action = typeof actions.$inferSelect;

// Weeks table
export const weeks = pgTable("weeks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  weekNumber: integer("week_number").notNull(),
  startDate: text("start_date").notNull(),
  isActive: boolean("is_active").notNull().default(false),
});

export const insertWeekSchema = createInsertSchema(weeks).omit({
  id: true,
});

export type InsertWeek = z.infer<typeof insertWeekSchema>;
export type Week = typeof weeks.$inferSelect;

// Drafted actions table (user's weekly selections)
export const draftedActions = pgTable("drafted_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  weekId: varchar("week_id").notNull(),
  userId: varchar("user_id").notNull(),
  actionId: varchar("action_id").notNull(),
  confirmed: boolean("confirmed").notNull().default(false),
});

export const insertDraftedActionSchema = createInsertSchema(draftedActions).omit({
  id: true,
});

export type InsertDraftedAction = z.infer<typeof insertDraftedActionSchema>;
export type DraftedAction = typeof draftedActions.$inferSelect;

// Completed actions table (actions that Carmelo actually did)
export const completedActions = pgTable("completed_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  weekId: varchar("week_id").notNull(),
  userId: varchar("user_id").notNull(),
  actionId: varchar("action_id").notNull(),
});

export const insertCompletedActionSchema = createInsertSchema(completedActions).omit({
  id: true,
});

export type InsertCompletedAction = z.infer<typeof insertCompletedActionSchema>;
export type CompletedAction = typeof completedActions.$inferSelect;

// Weekly configuration table
export const weeklyConfigs = pgTable("weekly_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  weekId: varchar("week_id").notNull().unique(),
  actions1: integer("actions_1").notNull().default(2),
  actions2: integer("actions_2").notNull().default(2),
  actions3: integer("actions_3").notNull().default(1),
  actionsSpecial: integer("actions_special").notNull().default(0),
});

export const insertWeeklyConfigSchema = createInsertSchema(weeklyConfigs).omit({
  id: true,
});

export type InsertWeeklyConfig = z.infer<typeof insertWeeklyConfigSchema>;
export type WeeklyConfig = typeof weeklyConfigs.$inferSelect;
