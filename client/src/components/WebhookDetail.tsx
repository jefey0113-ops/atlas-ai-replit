import { Webhook } from "@shared/schema";
import { format } from "date-fns";
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import { vscDarkPlus, coy } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Clock, Globe, Database, Code, Check } from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

// Register JSON language
SyntaxHighlighter.registerLanguage('json', json);

interface WebhookDetailProps {
  webhook: Webhook;
}

export function WebhookDetail({ webhook }: WebhookDetailProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Basic dark mode detection for syntax highlighting theme
    const isDarkMode = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDark(isDarkMode);
  }, []);

  return (
    <div className="h-full overflow-y-auto p-6 md:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Section */}
      <div className="flex flex-col gap-4 pb-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <span className="text-3xl font-bold font-display tracking-tight text-foreground">
            Webhook Details
          </span>
          <span className="px-3 py-1 bg-muted rounded-full text-xs font-mono text-muted-foreground border border-border">
            ID: #{webhook.id}
          </span>
        </div>
        
        <div className="flex flex-wrap gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <span className="font-medium">Received:</span>
            <span>{format(new Date(webhook.receivedAt), "PPP 'at' pp")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-accent" />
            <span className="font-medium">Method:</span>
            <span className="uppercase">{webhook.method}</span>
          </div>
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-purple-500" />
            <span className="font-medium">Path:</span>
            <span className="font-mono">{webhook.path}</span>
          </div>
        </div>
      </div>

      {/* Payload Sections */}
      <div className="grid gap-8">
        
        {/* Headers */}
        <Section title="Headers" icon={<Code className="w-4 h-4" />}>
          <div className="rounded-xl border border-border overflow-hidden bg-muted/30">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-xs uppercase text-muted-foreground font-semibold">
                <tr>
                  <th className="px-4 py-3 font-medium">Key</th>
                  <th className="px-4 py-3 font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {Object.entries(webhook.headers as Record<string, string>).map(([key, value]) => (
                  <tr key={key} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-2 font-mono text-primary/80 whitespace-nowrap align-top">{key}</td>
                    <td className="px-4 py-2 font-mono text-foreground break-all">{String(value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* Query Params */}
        {Object.keys(webhook.query as object).length > 0 && (
          <Section title="Query Parameters" icon={<Globe className="w-4 h-4" />}>
            <JsonViewer data={webhook.query} isDark={isDark} />
          </Section>
        )}

        {/* Body */}
        <Section title="Request Body" icon={<Database className="w-4 h-4" />}>
           {webhook.body ? (
             <JsonViewer data={webhook.body} isDark={isDark} />
           ) : (
             <div className="p-8 text-center border-2 border-dashed border-border rounded-xl text-muted-foreground bg-muted/10">
               No body content
             </div>
           )}
        </Section>

      </div>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-foreground font-semibold">
        <div className="p-1.5 rounded-md bg-primary/10 text-primary">
          {icon}
        </div>
        <h3>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function JsonViewer({ data, isDark }: { data: unknown; isDark: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group rounded-xl overflow-hidden border border-border shadow-sm">
      <button
        onClick={handleCopy}
        className="absolute right-3 top-3 p-2 rounded-lg bg-background/80 backdrop-blur border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-all opacity-0 group-hover:opacity-100 z-10"
        title="Copy JSON"
      >
        {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
      </button>
      <SyntaxHighlighter
        language="json"
        style={isDark ? vscDarkPlus : coy}
        customStyle={{
          margin: 0,
          padding: '1.5rem',
          fontSize: '0.875rem',
          lineHeight: '1.6',
          borderRadius: 0, // Parent handles radius
          backgroundColor: isDark ? '#1e1e1e' : '#f9fafb', // Match bg-muted/10 roughly
        }}
        wrapLines={true}
        wrapLongLines={true}
      >
        {JSON.stringify(data, null, 2)}
      </SyntaxHighlighter>
    </div>
  );
}
