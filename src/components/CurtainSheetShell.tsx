import { ReactNode } from "react";

/**
 * Architectural Rounded Curtain Sheet.
 * Uses pure static GPU-friendly border-radius (zero per-frame scroll repaints!).
 */
export function CurtainSheetShell({ children }: { children: ReactNode }) {
  return (
    <div className="curtain-sheet">
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 12,
          left: "50%",
          transform: "translateX(-50%)",
          width: 48,
          height: 4,
          borderRadius: 9999,
          background:
            "linear-gradient(90deg, transparent, var(--glass-border), transparent)",
          pointerEvents: "none",
        }}
      />
      {children}
    </div>
  );
}
