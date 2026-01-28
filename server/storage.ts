import { webhooks, type Webhook, type InsertWebhook } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getWebhooks(): Promise<Webhook[]>;
  getWebhook(id: number): Promise<Webhook | undefined>;
  insertWebhook(webhook: InsertWebhook): Promise<Webhook>;
  clearWebhooks(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getWebhooks(): Promise<Webhook[]> {
    return await db.select().from(webhooks).orderBy(desc(webhooks.receivedAt));
  }

  async getWebhook(id: number): Promise<Webhook | undefined> {
    const [webhook] = await db.select().from(webhooks).where(eq(webhooks.id, id));
    return webhook;
  }

  async insertWebhook(webhook: InsertWebhook): Promise<Webhook> {
    const [newWebhook] = await db.insert(webhooks).values(webhook).returning();
    return newWebhook;
  }

  async clearWebhooks(): Promise<void> {
    await db.delete(webhooks);
  }
}

export const storage = new DatabaseStorage();
