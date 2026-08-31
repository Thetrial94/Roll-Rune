"use client";

import { type ReactNode, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import type { Feat } from "@/lib/feats-data";
import { featTypeLabels } from "@/lib/feats-data";

interface FeatTooltipProps {
  feat: Feat;
  children: ReactNode;
}

export function FeatTooltip({ feat, children }: FeatTooltipProps) {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const [tooltipState, setTooltipState] = useState<{
    open: boolean;
    top: number;
    left: number;
  }>({ open: false, top: 0, left: 0 });

  const show = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setTooltipState({
        open: true,
        top: rect.top,
        left: rect.left + rect.width / 2,
      });
    }
  }, []);

  const hide = useCallback(() => {
    setTooltipState((prev) => ({ ...prev, open: false }));
  }, []);

  return (
    <>
      <span
        ref={triggerRef}
        className="inline-flex"
        onMouseEnter={show}
        onMouseLeave={hide}
      >
        {children}
      </span>
      {tooltipState.open &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[9999]"
            style={{
              top: tooltipState.top - 8,
              left: tooltipState.left,
              transform: "translate(-50%, -100%)",
            }}
          >
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-150 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md max-w-xs">
              <div className="mb-1 font-semibold text-foreground">
                {feat.name}
              </div>
              <div className="mb-1 text-[10px] font-medium text-muted-foreground uppercase">
                {featTypeLabels[feat.type]}
                {feat.className
                  ? `, ${feat.className.charAt(0).toUpperCase() + feat.className.slice(1)}`
                  : feat.raceName
                    ? `, ${feat.raceName.charAt(0).toUpperCase() + feat.raceName.slice(1)}`
                    : ""}{" "}
                · ур. {feat.level}
              </div>
              {feat.description ? (
                <div className="text-muted-foreground">{feat.description}</div>
              ) : null}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
