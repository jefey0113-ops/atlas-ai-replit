import { useState } from "react";
import { Copy, Check, Link as LinkIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function CopyUrl() {
  const [copied, setCopied] = useState(false);
  // Construct the URL dynamically based on current location
  const endpointUrl = `${window.location.origin}/api/webhook`;

  const handleCopy = () => {
    navigator.clipboard.writeText(endpointUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full p-4 bg-card border border-border rounded-xl shadow-sm mb-6 space-y-2">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
        <LinkIcon className="w-3 h-3" />
        Your Webhook Endpoint
      </label>
      <div className="flex items-center gap-2">
        <div className="relative flex-1 group">
          <input
            readOnly
            value={endpointUrl}
            className="w-full px-4 py-2.5 bg-muted/50 border border-border rounded-lg text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
          <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-muted/50 to-transparent pointer-events-none" />
        </div>
        <button
          onClick={handleCopy}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-200 shadow-sm border",
            copied
              ? "bg-green-500 text-white border-green-600 hover:bg-green-600"
              : "bg-primary text-primary-foreground border-primary hover:bg-primary/90 hover:shadow-md"
          )}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
