interface ChatFABProps {
  isOpen: boolean;
  onToggle: () => void;
}

export default function ChatFAB({ isOpen, onToggle }: ChatFABProps) {
  return (
    <button
      onClick={onToggle}
      aria-label={isOpen ? "Close chat" : "Open chat"}
      aria-expanded={isOpen}
      suppressHydrationWarning
      style={{
        position: "fixed",
        bottom: "24px",
        right: "24px",
        zIndex: 50,
        width: "56px",
        height: "56px",
        borderRadius: "var(--radius-full)",
        backgroundColor: "var(--color-primary)",
        color: "var(--color-primary-fg)",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "20px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
      }}
    >
      {isOpen ? "✕" : "💬"}
    </button>
  );
}
