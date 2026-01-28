import { useWebhooks, useClearWebhooks } from "@/hooks/use-webhooks";
import { WebhookList } from "@/components/WebhookList";
import { WebhookDetail } from "@/components/WebhookDetail";
import { CopyUrl } from "@/components/CopyUrl";
import { useState, useEffect } from "react";
import { Trash2, RefreshCw, Radio } from "lucide-react";
import { Webhook } from "@shared/schema";

export default function Home() {
  const { data: webhooks = [], isLoading, isError } = useWebhooks();
  const { mutate: clearWebhooks, isPending: isClearing } = useClearWebhooks();
  
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // Auto-select the first webhook when list loads or changes, if nothing is selected
  useEffect(() => {
    if (webhooks.length > 0 && selectedId === null) {
      setSelectedId(webhooks[0].id);
    } else if (webhooks.length > 0 && !webhooks.find(w => w.id === selectedId)) {
      // If selected ID no longer exists (e.g. cleared), select first
      setSelectedId(webhooks[0].id);
    }
  }, [webhooks, selectedId]);

  const selectedWebhook = webhooks.find((w) => w.id === selectedId);

  return (
    <div className="h-screen bg-background flex flex-col md:flex-row overflow-hidden font-sans">
      
      {/* Sidebar - List */}
      <div className="w-full md:w-[400px] lg:w-[450px] flex flex-col border-r border-border bg-card/50 backdrop-blur-sm z-10">
        
        {/* Sidebar Header */}
        <div className="p-4 md:p-6 border-b border-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <h1 className="font-display font-bold text-xl tracking-tight">HookInspect</h1>
            </div>
            
            <button
              onClick={() => {
                if (confirm("Are you sure you want to clear all webhook history?")) {
                  clearWebhooks();
                  setSelectedId(null);
                }
              }}
              disabled={webhooks.length === 0 || isClearing}
              className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground"
              title="Clear History"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
          
          <CopyUrl />
          
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground uppercase tracking-wider px-1">
            <span>Requests ({webhooks.length})</span>
            {isLoading && <RefreshCw className="w-3 h-3 animate-spin" />}
          </div>
        </div>

        {/* Scrollable List */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 bg-muted/40 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : isError ? (
            <div className="p-8 text-center text-destructive">
              Failed to load webhooks.
            </div>
          ) : (
            <WebhookList
              webhooks={webhooks}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          )}
        </div>
      </div>

      {/* Main Content - Detail View */}
      <div className="flex-1 bg-background/50 h-full overflow-hidden relative">
        {/* Background Pattern */}
        <div className="absolute inset-0 z-0 opacity-[0.03]" style={{ 
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")` 
        }} />

        <div className="relative z-10 h-full">
          {selectedWebhook ? (
            <WebhookDetail webhook={selectedWebhook} />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8">
              <div className="w-24 h-24 bg-muted/30 rounded-full flex items-center justify-center mb-6">
                <Radio className="w-10 h-10 opacity-20" />
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground mb-2">Ready to Inspect</h2>
              <p className="max-w-md text-center text-lg text-muted-foreground/80">
                Select a webhook from the sidebar to inspect its payload, headers, and query parameters.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
