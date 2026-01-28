import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // UI Routes
  app.get(api.webhooks.list.path, async (req, res) => {
    const hooks = await storage.getWebhooks();
    res.json(hooks);
  });

  app.get(api.webhooks.get.path, async (req, res) => {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(404).json({ message: "Invalid ID" });
    const hook = await storage.getWebhook(id);
    if (!hook) return res.status(404).json({ message: "Webhook not found" });
    res.json(hook);
  });

  app.delete(api.webhooks.clear.path, async (req, res) => {
    await storage.clearWebhooks();
    res.status(204).send();
  });

  // Ingestion Route
  app.post(api.webhooks.ingest.path, async (req, res) => {
    try {
      const webhook = await storage.insertWebhook({
        method: req.method,
        path: req.path,
        headers: { ...req.headers },
        body: req.body || {},
        query: { ...req.query } as Record<string, any>,
      });
      res.json({ status: "success", id: webhook.id });
    } catch (error) {
      console.error("Webhook ingestion failed:", error);
      res.status(500).json({ status: "error", message: "Internal Server Error" });
    }
  });

  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const hooks = await storage.getWebhooks();
  if (hooks.length === 0) {
    await storage.insertWebhook({
      method: "POST",
      path: "/api/webhook",
      headers: {
        "content-type": "application/json",
        "user-agent": "Stripe/1.0",
        "stripe-signature": "t=1492774577,v1=5257a869e7ecebeda32afa62cdca3fa516357e04972f16df4d498f58b5cc1f6c"
      },
      body: {
        "id": "evt_123",
        "object": "event",
        "type": "payment_intent.succeeded",
        "data": {
          "object": {
            "id": "pi_123",
            "amount": 2000,
            "currency": "usd"
          }
        }
      },
      query: {}
    });

    await storage.insertWebhook({
      method: "POST",
      path: "/api/webhook",
      headers: {
        "content-type": "application/json",
        "user-agent": "GitHub-Hookshot/123",
        "x-github-event": "push"
      },
      body: {
        "ref": "refs/heads/main",
        "repository": {
          "name": "webhook-inspector",
          "full_name": "user/webhook-inspector"
        },
        "pusher": {
          "name": "user"
        }
      },
      query: {
        "source": "github"
      }
    });
  }
}
