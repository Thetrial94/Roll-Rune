"use client";

import {
  type ReactNode,
  useRef,
  useState,
  useCallback,
  useLayoutEffect,
} from "react";
import { createPortal } from "react-dom";

interface TooltipLine {
  label: string;
  value: string;
  highlight?: boolean;
}

interface ValueTooltipProps {
  children: ReactNode;
  formula: string;
  lines: TooltipLine[];
  total: string;
}

export function ValueTooltip({
  children,
  formula,
  lines,
  total,
}: ValueTooltipProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [anchor, setAnchor] = useState<{
    cx: number;
    top: number;
    bottom: number;
  } | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const show = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (r) {
      setAnchor({ cx: r.left + r.width / 2, top: r.top, bottom: r.bottom });
      setPos(null);
    }
  }, []);

  const hide = useCallback(() => {
    setAnchor(null);
    setPos(null);
  }, []);

  // После рендера измеряем всплывашку и удерживаем её в пределах экрана:
  // по горизонтали клампим left, по вертикали — над триггером, а если не
  // помещается, показываем под ним.
  useLayoutEffect(() => {
    if (!anchor || !boxRef.current) return;
    const b = boxRef.current.getBoundingClientRect();
    const m = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = anchor.cx - b.width / 2;
    left = Math.max(m, Math.min(left, vw - b.width - m));
    let top = anchor.top - b.height - m;
    if (top < m) {
      top = Math.min(anchor.bottom + m, vh - b.height - m);
    }
    top = Math.max(m, top);
    setPos({ top, left });
  }, [anchor]);

  return (
    <>
      <div
        ref={triggerRef}
        className="inline-flex"
        onMouseEnter={show}
        onMouseLeave={hide}
        onClick={(e) => {
          e.stopPropagation();
          if (anchor) hide();
          else show();
        }}
      >
        {children}
      </div>
      {anchor &&
        createPortal(
          <div
            ref={boxRef}
            className="pointer-events-none fixed z-[9999]"
            style={{
              top: pos?.top ?? -9999,
              left: pos?.left ?? -9999,
              maxWidth: "min(92vw, 300px)",
              visibility: pos ? "visible" : "hidden",
            }}
          >
            <div className="animate-in fade-in duration-150 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
              <div className="mb-1 font-mono text-[10px] break-words text-muted-foreground">
                {formula}
              </div>
              <div className="space-y-0.5">
                {lines.map((line, i) => (
                  <div
                    key={i}
                    className={`flex justify-between gap-2 ${line.highlight ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                  >
                    <span className="min-w-0 break-words">{line.label}</span>
                    <span className="shrink-0">{line.value}</span>
                  </div>
                ))}
              </div>
              <div className="mt-1 border-t pt-1 text-right font-semibold text-foreground">
                = {total}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
