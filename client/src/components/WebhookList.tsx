import { Webhook } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface WebhookListProps {
  webhooks: Webhook[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function WebhookList({ webhooks, selectedId, onSelect }: WebhookListProps) {
  if (webhooks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground">
        <div className="w-16 h-16 mb-4 rounded-2xl bg-muted/50 flex items-center justify-center">
          <svg
            className="w-8 h-8 opacity-50"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-foreground mb-1">No Webhooks Yet</h3>
        <p className="text-sm max-w-[200px]">
          Send a request to your unique URL to see it appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/40">
      {webhooks.map((webhook) => (
        <WebhookListItem
          key={webhook.id}
          webhook={webhook}
          isSelected={selectedId === webhook.id}
          onClick={() => onSelect(webhook.id)}
        />
      ))}
    </div>
  );
}

function WebhookListItem({
  webhook,
  isSelected,
  onClick,
}: {
  webhook: Webhook;
  isSelected: boolean;
  onClick: () => void;
}) {
  const getMethodColor = (method: string) => {
    switch (method.toUpperCase()) {
      case "GET": return "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 border-blue-200 dark:border-blue-500/30";
      case "POST": return "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300 border-green-200 dark:border-green-500/30";
      case "PUT": return "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300 border-orange-200 dark:border-orange-500/30";
      case "DELETE": return "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300 border-red-200 dark:border-red-500/30";
      default: return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700";
    }
  };

  return (
    <motion.button
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onClick}
      className={cn(
        "w-full text-left p-4 transition-all duration-200 hover:bg-muted/50 relative group",
        isSelected
          ? "bg-primary/5 dark:bg-primary/10 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-primary"
          : "transparent"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span
          className={cn(
            "px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase border",
            getMethodColor(webhook.method)
          )}
        >
          {webhook.method}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatDistanceToNow(new Date(webhook.receivedAt), { addSuffix: true })}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground truncate max-w-[180px] font-mono">
          {webhook.path}
        </span>
        <svg
          className={cn(
            "w-4 h-4 text-muted-foreground/50 transition-transform duration-200",
            isSelected ? "text-primary translate-x-1" : "group-hover:translate-x-1"
          )}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </motion.button>
  );
}
