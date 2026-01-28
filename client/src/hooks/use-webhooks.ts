import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { Webhook } from "@shared/schema";

// GET /api/webhooks
export function useWebhooks() {
  return useQuery({
    queryKey: [api.webhooks.list.path],
    queryFn: async () => {
      const res = await fetch(api.webhooks.list.path);
      if (!res.ok) throw new Error("Failed to fetch webhooks");
      return api.webhooks.list.responses[200].parse(await res.json());
    },
    // Poll every 2 seconds for real-time updates
    refetchInterval: 2000,
  });
}

// GET /api/webhooks/:id
export function useWebhook(id: number | null) {
  return useQuery({
    queryKey: [api.webhooks.get.path, id],
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.webhooks.get.path, { id });
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error("Failed to fetch webhook details");
      }
      return api.webhooks.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

// DELETE /api/webhooks
export function useClearWebhooks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.webhooks.clear.path, {
        method: api.webhooks.clear.method,
      });
      if (!res.ok) throw new Error("Failed to clear webhooks");
    },
    onSuccess: () => {
      // Invalidate the list to refresh the UI
      queryClient.invalidateQueries({ queryKey: [api.webhooks.list.path] });
      // Also invalidate detail view if one was open (optional, but good practice)
      queryClient.invalidateQueries({ queryKey: [api.webhooks.get.path] });
    },
  });
}
