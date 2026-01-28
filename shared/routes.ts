import { z } from 'zod';
import { insertWebhookSchema, webhooks } from './schema';

export const api = {
  webhooks: {
    list: {
      method: 'GET' as const,
      path: '/api/webhooks',
      responses: {
        200: z.array(z.custom<typeof webhooks.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/webhooks/:id',
      responses: {
        200: z.custom<typeof webhooks.$inferSelect>(),
        404: z.object({ message: z.string() }),
      },
    },
    clear: {
      method: 'DELETE' as const,
      path: '/api/webhooks',
      responses: {
        204: z.void(),
      },
    },
    ingest: {
      method: 'POST' as const,
      path: '/api/webhook',
      input: z.unknown(),
      responses: {
        200: z.object({ status: z.string(), id: z.number() }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
