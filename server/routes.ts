import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ========== Atlas AI Standard Webhook ==========
  app.post("/api/webhook", async (req, res) => {
    try {
      const payload = req.body;

      // 1. 基础校验
      if (!payload || typeof payload !== "object") {
        return res.status(400).json({
          status: "error",
          message: "Invalid JSON payload",
        });
      }

      // 2. 标准化 Atlas AI 输入格式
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

      console.log("📥 Atlas Webhook Received:", normalized);

      // 3. 存储
      const webhook = await storage.insertWebhook({
        method: req.method,
        path: req.path,
        headers: { ...req.headers },
        body: normalized,
        query: { ...req.query } as Record<string, any>,
      });

      // 4. 返回标准响应
      res.json({
        status: "success",
        received: true,
        id: webhook.id,
        normalized,
      });
    } catch (error) {
      console.error("Webhook failed:", error);
      res.status(500).json({
        status: "error",
        message: "Internal Server Error",
      });
    }
  });

  // ========== 查看所有 webhook ==========
  app.get("/api/webhooks", async (req, res) => {
    const hooks = await storage.getWebhooks();
    res.json(hooks);
  });

  return httpServer;
}
