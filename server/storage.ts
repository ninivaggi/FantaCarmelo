import {
  type User,
  type InsertUser,
  type Action,
  type InsertAction,
  type Week,
  type InsertWeek,
  type DraftedAction,
  type InsertDraftedAction,
  type CompletedAction,
  type InsertCompletedAction,
  type WeeklyConfig,
  type InsertWeeklyConfig,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByName(name: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;

  // Actions
  getAction(id: string): Promise<Action | undefined>;
  getAllActions(): Promise<Action[]>;
  createAction(action: InsertAction): Promise<Action>;
  updateAction(id: string, action: InsertAction): Promise<Action | undefined>;
  deleteAction(id: string): Promise<boolean>;

  // Weeks
  getWeek(id: string): Promise<Week | undefined>;
  getActiveWeek(): Promise<Week | undefined>;
  getAllWeeks(): Promise<Week[]>;
  getInactiveWeeks(): Promise<Week[]>;
  createWeek(week: InsertWeek): Promise<Week>;
  deactivateAllWeeks(): Promise<void>;
  deleteWeek(weekId: string): Promise<boolean>;

  // Drafted Actions
  getDraftedActionsByWeek(weekId: string): Promise<DraftedAction[]>;
  getDraftedActionsByUserAndWeek(userId: string, weekId: string): Promise<DraftedAction[]>;
  createDraftedAction(draft: InsertDraftedAction): Promise<DraftedAction>;
  deleteDraftsByUserAndWeek(userId: string, weekId: string): Promise<void>;
  deleteDraftedActionsByWeek(weekId: string): Promise<void>;
  confirmDraftByUserAndWeek(userId: string, weekId: string): Promise<void>;
  isDraftConfirmed(userId: string, weekId: string): Promise<boolean>;

  // Completed Actions
  getCompletedActionsByWeek(weekId: string): Promise<CompletedAction[]>;
  getCompletedActionsByUserAndWeek(userId: string, weekId: string): Promise<CompletedAction[]>;
  createCompletedAction(completed: InsertCompletedAction): Promise<CompletedAction>;
  deleteCompletedAction(userId: string, weekId: string, actionId: string): Promise<void>;
  deleteCompletedActionsByWeek(weekId: string): Promise<void>;

  // Weekly Config
  getWeeklyConfig(weekId: string): Promise<WeeklyConfig | undefined>;
  createOrUpdateWeeklyConfig(config: InsertWeeklyConfig): Promise<WeeklyConfig>;
}

const DATA_FILE_PATH = path.join(process.cwd(), "data.json");

interface StorageData {
  users: Array<User>;
  actions: Array<Action>;
  weeks: Array<Week>;
  draftedActions: Array<DraftedAction>;
  completedActions: Array<CompletedAction>;
  weeklyConfigs: Array<WeeklyConfig>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private actions: Map<string, Action>;
  private weeks: Map<string, Week>;
  private draftedActions: Map<string, DraftedAction>;
  private completedActions: Map<string, CompletedAction>;
  private weeklyConfigs: Map<string, WeeklyConfig>;

  constructor() {
    this.users = new Map();
    this.actions = new Map();
    this.weeks = new Map();
    this.draftedActions = new Map();
    this.completedActions = new Map();
    this.weeklyConfigs = new Map();
    
    this.initializeData();
  }

  private async loadFromFile(): Promise<StorageData | null> {
    try {
      const fileContent = await fs.readFile(DATA_FILE_PATH, "utf-8");
      const data = JSON.parse(fileContent) as StorageData;
      return data;
    } catch (error) {
      // File doesn't exist or is invalid
      return null;
    }
  }

  private async saveToFile(): Promise<void> {
    const data: StorageData = {
      users: Array.from(this.users.values()),
      actions: Array.from(this.actions.values()),
      weeks: Array.from(this.weeks.values()),
      draftedActions: Array.from(this.draftedActions.values()),
      completedActions: Array.from(this.completedActions.values()),
      weeklyConfigs: Array.from(this.weeklyConfigs.values()),
    };

    await fs.writeFile(DATA_FILE_PATH, JSON.stringify(data, null, 2), "utf-8");
  }

  private async initializeData() {
    // Try to load from file first
    const savedData = await this.loadFromFile();
    
    if (savedData) {
      // Load data from file
      savedData.users.forEach(user => this.users.set(user.id, user));
      savedData.actions.forEach(action => this.actions.set(action.id, action));
      savedData.weeks.forEach(week => this.weeks.set(week.id, week));
      savedData.draftedActions.forEach(draft => this.draftedActions.set(draft.id, draft));
      savedData.completedActions.forEach(completed => this.completedActions.set(completed.id, completed));
      savedData.weeklyConfigs.forEach(config => this.weeklyConfigs.set(config.weekId, config));
      
      console.log("✓ Data loaded from data.json");
    } else {
      // Initialize with default data
      this.initializeDefaultData();
      // Save default data to file
      await this.saveToFile();
      console.log("✓ Initialized with default data and saved to data.json");
    }
  }

  private initializeDefaultData() {
    // Create default users
    const lorenzo: User = { id: randomUUID(), name: "Lorenzo" };
    const stefano: User = { id: randomUUID(), name: "Stefano" };
    this.users.set(lorenzo.id, lorenzo);
    this.users.set(stefano.id, stefano);

    // Create default weekly configuration
    const defaultConfig: WeeklyConfig = {
      id: randomUUID(),
      weekId: "default",
      actions1: 2,
      actions2: 2,
      actions3: 1,
      actionsSpecial: 0,
    };
    this.weeklyConfigs.set("default", defaultConfig);

    // Create default actions - +1 points
    const actions1 = [
      "mal di culo da sgabello",
      "beve un bicchiere d'acqua",
      "doveva andare in palestra",
      "critica il profeta",
      "ti mostra o commenta il profilo di una figa",
      "beve almeno 3 monster",
      "mangia l'arrabbiata ai gamberetti",
      "arriva tardi (post 10:00)",
      "parla di email sponsor",
      "ha mal di testa",
      "si taglia i capelli",
      "beve caffè",
      "esce con una figa",
      "si lamenta di uno dei suoi fanta",
    ];

    actions1.forEach((name) => {
      const action: Action = { id: randomUUID(), name, points: 1 };
      this.actions.set(action.id, action);
    });

    // +2 points
    const actions2 = [
      "beve caffè mai",
      "beve monster tutti i giorni",
      "viene in ufficio tutti i giorni !!!",
      "mangia frutta o verdura",
      "è andato o va allo stadio",
      "è andato o va al lago",
      "mal di pancia/stomaco",
      "arriva un pacco in ufficio",
      "fa serata con quelli della Zeta",
      "Vi devo raccontare",
      "Call con Guglielmo",
      "Rimane in bagno per più di 20 minuti",
      "Cazziatone da Fede",
      "parla del viaggio in giappone",
    ];

    actions2.forEach((name) => {
      const action: Action = { id: randomUUID(), name, points: 2 };
      this.actions.set(action.id, action);
    });

    // +3 points
    const actions3 = [
      "beve monster mai",
      "mangia una banana",
      "non ordina da mangiare",
      "dice che deve sistemare la saletta",
      "dimentica qualcosa in ufficio",
      "esce con una nuova figa",
      "va a trovare o fanno visita parenti",
      "prende Lore tutta la settimana",
      "torna a usare il poggia polso in ufficio",
      "è andato in palestra",
      "Guadagnerei di meno senza FantaLab",
      "beve caffè tutti i giorni",
      "aveva la febbre",
      "dice che si segna una task per una cazzata",
      "va a vedere il como",
      "si dimentica le chiavi dell'ufficio",
    ];

    actions3.forEach((name) => {
      const action: Action = { id: randomUUID(), name, points: 3 };
      this.actions.set(action.id, action);
    });

    // +5 points (SPECIAL)
    const actions5 = [
      "va in chiesa",
      "formiche in casa",
      "litiga con un creator",
      "Si riporta a casa la cassetta degli attrezzi",
      "problemi con l'auto",
      "va a vedere la juve",
      "conduce Calcio Franco",
      "scopa",
    ];

    actions5.forEach((name) => {
      const action: Action = { id: randomUUID(), name, points: 5 };
      this.actions.set(action.id, action);
    });
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByName(name: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((user) => user.name === name);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    await this.saveToFile();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Actions
  async getAction(id: string): Promise<Action | undefined> {
    return this.actions.get(id);
  }

  async getAllActions(): Promise<Action[]> {
    return Array.from(this.actions.values());
  }

  async createAction(insertAction: InsertAction): Promise<Action> {
    const id = randomUUID();
    const action: Action = { ...insertAction, id };
    this.actions.set(id, action);
    await this.saveToFile();
    return action;
  }

  async updateAction(id: string, insertAction: InsertAction): Promise<Action | undefined> {
    const existing = this.actions.get(id);
    if (!existing) return undefined;
    const updated: Action = { ...insertAction, id };
    this.actions.set(id, updated);
    await this.saveToFile();
    return updated;
  }

  async deleteAction(id: string): Promise<boolean> {
    const deleted = this.actions.delete(id);
    if (deleted) {
      await this.saveToFile();
    }
    return deleted;
  }

  // Weeks
  async getWeek(id: string): Promise<Week | undefined> {
    return this.weeks.get(id);
  }

  async getActiveWeek(): Promise<Week | undefined> {
    return Array.from(this.weeks.values()).find((week) => week.isActive);
  }

  async getAllWeeks(): Promise<Week[]> {
    return Array.from(this.weeks.values());
  }

  async createWeek(insertWeek: InsertWeek): Promise<Week> {
    const id = randomUUID();
    const week: Week = { ...insertWeek, id, isActive: insertWeek.isActive ?? false };
    this.weeks.set(id, week);
    await this.saveToFile();
    return week;
  }

  async deactivateAllWeeks(): Promise<void> {
    this.weeks.forEach((week) => {
      week.isActive = false;
    });
    await this.saveToFile();
  }

  async getInactiveWeeks(): Promise<Week[]> {
    return Array.from(this.weeks.values()).filter((week) => !week.isActive);
  }

  async deleteWeek(weekId: string): Promise<boolean> {
    const deleted = this.weeks.delete(weekId);
    if (deleted) {
      await this.saveToFile();
    }
    return deleted;
  }

  // Drafted Actions
  async getDraftedActionsByWeek(weekId: string): Promise<DraftedAction[]> {
    return Array.from(this.draftedActions.values()).filter((da) => da.weekId === weekId);
  }

  async getDraftedActionsByUserAndWeek(userId: string, weekId: string): Promise<DraftedAction[]> {
    return Array.from(this.draftedActions.values()).filter(
      (da) => da.userId === userId && da.weekId === weekId
    );
  }

  async createDraftedAction(insertDraft: InsertDraftedAction): Promise<DraftedAction> {
    const id = randomUUID();
    const draft: DraftedAction = { ...insertDraft, id, confirmed: insertDraft.confirmed ?? false };
    this.draftedActions.set(id, draft);
    await this.saveToFile();
    return draft;
  }

  async deleteDraftsByUserAndWeek(userId: string, weekId: string): Promise<void> {
    const toDelete = Array.from(this.draftedActions.entries())
      .filter(([, da]) => da.userId === userId && da.weekId === weekId)
      .map(([id]) => id);
    
    toDelete.forEach((id) => this.draftedActions.delete(id));
    await this.saveToFile();
  }

  async deleteDraftedActionsByWeek(weekId: string): Promise<void> {
    const toDelete = Array.from(this.draftedActions.entries())
      .filter(([, da]) => da.weekId === weekId)
      .map(([id]) => id);
    
    toDelete.forEach((id) => this.draftedActions.delete(id));
    await this.saveToFile();
  }

  async confirmDraftByUserAndWeek(userId: string, weekId: string): Promise<void> {
    const userDrafts = Array.from(this.draftedActions.values()).filter(
      (da) => da.userId === userId && da.weekId === weekId
    );
    
    userDrafts.forEach((draft) => {
      draft.confirmed = true;
    });
    
    await this.saveToFile();
  }

  async isDraftConfirmed(userId: string, weekId: string): Promise<boolean> {
    const userDrafts = Array.from(this.draftedActions.values()).filter(
      (da) => da.userId === userId && da.weekId === weekId
    );
    
    if (userDrafts.length === 0) return false;
    
    return userDrafts.every((draft) => draft.confirmed);
  }

  // Completed Actions
  async getCompletedActionsByWeek(weekId: string): Promise<CompletedAction[]> {
    return Array.from(this.completedActions.values()).filter((ca) => ca.weekId === weekId);
  }

  async getCompletedActionsByUserAndWeek(userId: string, weekId: string): Promise<CompletedAction[]> {
    return Array.from(this.completedActions.values()).filter(
      (ca) => ca.userId === userId && ca.weekId === weekId
    );
  }

  async createCompletedAction(insertCompleted: InsertCompletedAction): Promise<CompletedAction> {
    const id = randomUUID();
    const completed: CompletedAction = { ...insertCompleted, id };
    this.completedActions.set(id, completed);
    await this.saveToFile();
    return completed;
  }

  async deleteCompletedAction(userId: string, weekId: string, actionId: string): Promise<void> {
    const toDelete = Array.from(this.completedActions.entries())
      .filter(([, ca]) => ca.userId === userId && ca.weekId === weekId && ca.actionId === actionId)
      .map(([id]) => id);
    
    toDelete.forEach((id) => this.completedActions.delete(id));
    await this.saveToFile();
  }

  async deleteCompletedActionsByWeek(weekId: string): Promise<void> {
    const toDelete = Array.from(this.completedActions.entries())
      .filter(([, ca]) => ca.weekId === weekId)
      .map(([id]) => id);
    
    toDelete.forEach((id) => this.completedActions.delete(id));
    await this.saveToFile();
  }

  // Weekly Config
  async getWeeklyConfig(weekId: string): Promise<WeeklyConfig | undefined> {
    return this.weeklyConfigs.get(weekId);
  }

  async createOrUpdateWeeklyConfig(insertConfig: InsertWeeklyConfig): Promise<WeeklyConfig> {
    // Check if config for this weekId already exists
    const existing = this.weeklyConfigs.get(insertConfig.weekId);
    
    if (existing) {
      // Update existing config
      const updated: WeeklyConfig = { ...existing, ...insertConfig };
      this.weeklyConfigs.set(insertConfig.weekId, updated);
      await this.saveToFile();
      return updated;
    } else {
      // Create new config
      const id = randomUUID();
      const config: WeeklyConfig = { 
        ...insertConfig,
        id,
        actions1: insertConfig.actions1 ?? 2,
        actions2: insertConfig.actions2 ?? 2,
        actions3: insertConfig.actions3 ?? 1,
        actionsSpecial: insertConfig.actionsSpecial ?? 0,
      };
      this.weeklyConfigs.set(insertConfig.weekId, config);
      await this.saveToFile();
      return config;
    }
  }
}

export const storage = new MemStorage();
