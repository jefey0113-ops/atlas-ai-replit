## Packages
date-fns | Formatting timestamps (e.g., "5 mins ago")
framer-motion | Smooth animations for list items and transitions
react-syntax-highlighter | Pretty printing JSON payloads
lucide-react | Icons for the UI (already in base stack, just listing for completeness)
clsx | Utility for conditional class names (already in base stack)
tailwind-merge | Utility for merging tailwind classes (already in base stack)

## Notes
Tailwind Config - extend fontFamily:
fontFamily: {
  display: ["var(--font-display)"],
  body: ["var(--font-body)"],
  mono: ["var(--font-mono)"],
}
Polling interval for webhooks list should be around 2-3 seconds.
