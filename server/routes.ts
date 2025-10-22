import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertActionSchema,
  insertWeekSchema,
  insertDraftedActionSchema,
  insertCompletedActionSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Users
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/users/:name", async (req, res) => {
    try {
      const user = await storage.getUserByName(req.params.name);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Actions
  app.get("/api/actions", async (req, res) => {
    try {
      const actions = await storage.getAllActions();
      res.json(actions);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/actions", async (req, res) => {
    try {
      const validatedData = insertActionSchema.parse(req.body);
      const action = await storage.createAction(validatedData);
      res.status(201).json(action);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.put("/api/actions/:id", async (req, res) => {
    try {
      const validatedData = insertActionSchema.parse(req.body);
      const action = await storage.updateAction(req.params.id, validatedData);
      if (!action) {
        return res.status(404).json({ message: "Action not found" });
      }
      res.json(action);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/actions/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteAction(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Action not found" });
      }
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Weeks
  app.get("/api/weeks/active", async (req, res) => {
    try {
      const week = await storage.getActiveWeek();
      if (!week) {
        return res.status(404).json({ message: "No active week" });
      }
      res.json(week);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/weeks", async (req, res) => {
    try {
      const weeks = await storage.getAllWeeks();
      res.json(weeks);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/weeks/new", async (req, res) => {
    try {
      // Deactivate all existing weeks
      await storage.deactivateAllWeeks();

      // Get the next week number
      const allWeeks = await storage.getAllWeeks();
      const weekNumber = allWeeks.length + 1;

      // Create new week
      const newWeek = await storage.createWeek({
        weekNumber,
        startDate: new Date().toISOString(),
        isActive: true,
      });

      // Copy configuration from "default" to the new week (if it exists)
      const defaultConfig = await storage.getWeeklyConfig("default");
      if (defaultConfig) {
        await storage.createOrUpdateWeeklyConfig({
          weekId: newWeek.id,
          actions1: defaultConfig.actions1,
          actions2: defaultConfig.actions2,
          actions3: defaultConfig.actions3,
          actionsSpecial: defaultConfig.actionsSpecial,
        });
      }

      res.status(201).json(newWeek);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/weeks/end", async (req, res) => {
    try {
      // Deactivate all existing weeks
      await storage.deactivateAllWeeks();
      res.status(200).json({ message: "Week ended successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/weeks/history", async (req, res) => {
    try {
      const inactiveWeeks = await storage.getInactiveWeeks();
      res.json(inactiveWeeks);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/weeks/:weekId", async (req, res) => {
    try {
      const weekId = req.params.weekId;
      
      // Delete all drafted actions for this week
      await storage.deleteDraftedActionsByWeek(weekId);
      
      // Delete all completed actions for this week
      await storage.deleteCompletedActionsByWeek(weekId);
      
      // Delete the week itself
      const deleted = await storage.deleteWeek(weekId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Week not found" });
      }
      
      res.status(200).json({ message: "Week deleted successfully" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Drafted Actions
  app.get("/api/drafts/:weekId", async (req, res) => {
    try {
      const drafts = await storage.getDraftedActionsByWeek(req.params.weekId);
      res.json(drafts);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/drafts", async (req, res) => {
    try {
      const { weekId, actionIds } = req.body;
      
      if (!weekId || !Array.isArray(actionIds)) {
        return res.status(400).json({ message: "Must provide weekId and actionIds array" });
      }

      // Get week configuration to validate action count
      const weekConfig = await storage.getWeeklyConfig(weekId);
      if (!weekConfig) {
        return res.status(400).json({ message: "Week configuration not found" });
      }

      const expectedTotal = weekConfig.actions1 + weekConfig.actions2 + weekConfig.actions3 + weekConfig.actionsSpecial;
      if (actionIds.length !== expectedTotal) {
        return res.status(400).json({ 
          message: `Must select exactly ${expectedTotal} actions based on current configuration` 
        });
      }

      // Get current user from request (in a real app, this would come from auth)
      // For now, we'll use a header or query param
      const userName = req.headers["x-user-name"] as string;
      if (!userName) {
        return res.status(400).json({ message: "User name required in x-user-name header" });
      }

      const user = await storage.getUserByName(userName);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if user already drafted for this week
      const existingDrafts = await storage.getDraftedActionsByUserAndWeek(user.id, weekId);
      if (existingDrafts.length > 0) {
        return res.status(400).json({ message: "User has already drafted for this week" });
      }

      // Validate that actions respect category limits
      const actions = await Promise.all(actionIds.map((id: string) => storage.getAction(id)));
      const actionCounts = { 1: 0, 2: 0, 3: 0, 5: 0 };
      actions.forEach((action: any) => {
        if (action) {
          actionCounts[action.points as keyof typeof actionCounts]++;
        }
      });

      if (actionCounts[1] !== weekConfig.actions1 ||
          actionCounts[2] !== weekConfig.actions2 ||
          actionCounts[3] !== weekConfig.actions3 ||
          actionCounts[5] !== weekConfig.actionsSpecial) {
        return res.status(400).json({ 
          message: `Actions must match category limits: +1: ${weekConfig.actions1}, +2: ${weekConfig.actions2}, +3: ${weekConfig.actions3}, +5: ${weekConfig.actionsSpecial}` 
        });
      }

      // Note: We allow both players to select the same actions
      // This is a fantasy game where both can "bet" on the same events

      // Create all drafted actions
      const createdDrafts = await Promise.all(
        actionIds.map((actionId) =>
          storage.createDraftedAction({
            weekId,
            userId: user.id,
            actionId,
          })
        )
      );

      res.status(201).json(createdDrafts);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/drafts/confirm", async (req, res) => {
    try {
      const { weekId } = req.body;
      
      if (!weekId) {
        return res.status(400).json({ message: "Must provide weekId" });
      }

      const userName = req.headers["x-user-name"] as string;
      if (!userName) {
        return res.status(400).json({ message: "User name required in x-user-name header" });
      }

      const user = await storage.getUserByName(userName);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Confirm draft
      await storage.confirmDraftByUserAndWeek(user.id, weekId);

      res.status(200).json({ message: "Draft confirmed successfully" });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/drafts", async (req, res) => {
    try {
      const { weekId } = req.body;
      
      if (!weekId) {
        return res.status(400).json({ message: "Must provide weekId" });
      }

      const userName = req.headers["x-user-name"] as string;
      if (!userName) {
        return res.status(400).json({ message: "User name required in x-user-name header" });
      }

      const user = await storage.getUserByName(userName);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Delete user's draft for this week
      await storage.deleteDraftsByUserAndWeek(user.id, weekId);

      res.status(200).json({ message: "Draft deleted successfully" });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Weekly Config
  app.get("/api/config/:weekId", async (req, res) => {
    try {
      const config = await storage.getWeeklyConfig(req.params.weekId);
      if (!config) {
        return res.status(404).json({ message: "Config not found for this week" });
      }
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/config", async (req, res) => {
    try {
      const { weekId, actions1, actions2, actions3, actionsSpecial } = req.body;
      
      if (!weekId || actions1 === undefined || actions2 === undefined || 
          actions3 === undefined || actionsSpecial === undefined) {
        return res.status(400).json({ message: "All fields are required" });
      }

      const config = await storage.createOrUpdateWeeklyConfig({
        weekId,
        actions1,
        actions2,
        actions3,
        actionsSpecial,
      });

      res.status(201).json(config);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Completed Actions
  app.get("/api/completed/:weekId", async (req, res) => {
    try {
      const completed = await storage.getCompletedActionsByWeek(req.params.weekId);
      res.json(completed);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/completed", async (req, res) => {
    try {
      const { weekId, actionId } = req.body;

      if (!weekId || !actionId) {
        return res.status(400).json({ message: "Must provide weekId and actionId" });
      }

      const userName = req.headers["x-user-name"] as string;
      if (!userName) {
        return res.status(400).json({ message: "User name required in x-user-name header" });
      }

      const user = await storage.getUserByName(userName);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if user drafted this action
      const userDrafts = await storage.getDraftedActionsByUserAndWeek(user.id, weekId);
      const hasDrafted = userDrafts.some((d) => d.actionId === actionId);

      if (!hasDrafted) {
        return res.status(400).json({ message: "Cannot complete an action you didn't draft" });
      }

      // Check if already completed
      const userCompleted = await storage.getCompletedActionsByUserAndWeek(user.id, weekId);
      const alreadyCompleted = userCompleted.some((c) => c.actionId === actionId);

      if (alreadyCompleted) {
        return res.status(400).json({ message: "Action already completed" });
      }

      // Create completed action
      const completed = await storage.createCompletedAction({
        weekId,
        userId: user.id,
        actionId,
      });

      res.status(201).json(completed);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.delete("/api/completed", async (req, res) => {
    try {
      const { weekId, actionId } = req.body;

      if (!weekId || !actionId) {
        return res.status(400).json({ message: "Must provide weekId and actionId" });
      }

      const userName = req.headers["x-user-name"] as string;
      if (!userName) {
        return res.status(400).json({ message: "User name required in x-user-name header" });
      }

      const user = await storage.getUserByName(userName);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Delete completed action
      await storage.deleteCompletedAction(user.id, weekId, actionId);

      res.status(200).json({ message: "Completed action removed" });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Scores
  app.get("/api/scores/total", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const allWeeks = await storage.getAllWeeks();

      const scores = await Promise.all(
        users.map(async (user) => {
          // Total score across all weeks
          let totalScore = 0;
          for (const week of allWeeks) {
            const weekCompletedActions = await storage.getCompletedActionsByUserAndWeek(user.id, week.id);
            const weekPoints = await Promise.all(
              weekCompletedActions.map(async (c) => {
                const action = await storage.getAction(c.actionId);
                return action?.points || 0;
              })
            );
            totalScore += weekPoints.reduce((sum, p) => sum + p, 0);
          }

          return {
            userId: user.id,
            userName: user.name,
            totalScore,
          };
        })
      );

      res.json(scores);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/scores/:weekId", async (req, res) => {
    try {
      const { weekId } = req.params;
      const users = await storage.getAllUsers();
      const allCompleted = await storage.getCompletedActionsByWeek(weekId);
      const allWeeks = await storage.getAllWeeks();

      const scores = await Promise.all(
        users.map(async (user) => {
          // Weekly score
          const weekCompleted = allCompleted.filter((c) => c.userId === user.id);
          const weeklyPoints = await Promise.all(
            weekCompleted.map(async (c) => {
              const action = await storage.getAction(c.actionId);
              return action?.points || 0;
            })
          );
          const weeklyScore = weeklyPoints.reduce((sum, p) => sum + p, 0);

          // Total score across all weeks
          let totalScore = 0;
          for (const week of allWeeks) {
            const weekCompletedActions = await storage.getCompletedActionsByUserAndWeek(user.id, week.id);
            const weekPoints = await Promise.all(
              weekCompletedActions.map(async (c) => {
                const action = await storage.getAction(c.actionId);
                return action?.points || 0;
              })
            );
            totalScore += weekPoints.reduce((sum, p) => sum + p, 0);
          }

          return {
            userId: user.id,
            userName: user.name,
            weeklyScore,
            totalScore,
          };
        })
      );

      res.json(scores);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
