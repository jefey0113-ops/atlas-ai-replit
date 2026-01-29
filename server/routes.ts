import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { analyzeMessage } from "./services/ai";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // ======================
  // UI Routes
  // ======================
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

  // ======================
  // Ingestion Route
  // ======================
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

  // ======================
  // Atlas AI Webhook
  // ======================
  app.post("/api/webhook", async (req, res) => {
    try {
      const payload = req.body;

      if (!payload || typeof payload !== "object") {
        return res.status(400).json({ status: "error", message: "Invalid payload" });
      }

      const normalized = {
        source: payload.source || "unknown",
        conversationId: payload.conversationId || "temp-" + Date.now(),
        userId: payload.userId || "anonymous",
        message: payload.message || JSON.stringify(payload),
        channel: payload.channel || "unknown",
        language: payload.language || "unknown",
        timestamp: payload.timestamp || new Date().toISOString(),
        raw: payload,
      };

      console.log("📥 Webhook received:", normalized);
      console.log("🔑 API key exists:", !!process.env.OPENAI_API_KEY);

      // 👉 OpenAI
      const aiReply = await analyzeMessage(normalized.message);
      console.log("🧠 AI reply:", aiReply);

      const webhook = await storage.insertWebhook({
        method: req.method,
        path: req.path,
        headers: { ...req.headers },
        body: { ...normalized, aiReply },
        query: { ...req.query } as Record<string, any>,
      });

      res.json({
        status: "success",
        received: true,
        id: webhook.id,
        normalized,
        aiReply,
      });
    } catch (err) {
      console.error("Atlas webhook failed:", err);
      res.status(500).json({ status: "error", message: "Internal error" });
    }
  });

  await seedDatabase();
  return httpServer;
}

// ======================
// Seed DB
// ======================
async function seedDatabase() {
  const hooks = await storage.getWebhooks();
  if (hooks.length === 0) {
    await storage.insertWebhook({
      method: "POST",
      path: "/api/webhook",
      headers: { "content-type": "application/json" },
      body: { example: true },
      query: {},
    });
  }
}
