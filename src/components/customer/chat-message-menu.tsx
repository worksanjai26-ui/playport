"use client";

import { useRef } from "react";
import { Copy, Flag, Pencil, Reply, Trash2 } from "lucide-react";
import { ExpandMenu, menuRowClass, type MenuAnchor } from "@/components/ui/expand-menu";
import { usePressHold } from "@/hooks/use-press-hold";
import type { ChatMessage } from "@/types";

/** The space the menu needs above or below the message. */
const ROOM = 230;

/** Around one message: press and hold it (right click, or Enter on a keyboard) for its options. */
export function HoldMessage({
  isSelf,
  wide = false,
  label,
  onHold,
  children,
}: {
  isSelf: boolean;
  /** Voice messages take a little more of the screen. */
  wide?: boolean;
  label: string;
  onHold: (anchor: MenuAnchor) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  function open() {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    onHold({
      // Just under the message, or just above it lower down the screen.
      top: Math.min(r.bottom + 6, window.innerHeight - ROOM),
      bottom: Math.max(r.top - 6, ROOM),
      up: r.bottom + 6 + ROOM > window.innerHeight,
      ...(isSelf ? { right: r.right } : { right: r.right, left: r.left }),
    });
  }
  const { holding, bind } = usePressHold(open);
  return (
    <div
      ref={ref}
      {...bind}
      role="group"
      tabIndex={0}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.target !== e.currentTarget) return;
        e.preventDefault();
        open();
      }}
      onDragStart={(e) => e.preventDefault()}
      className={`flex ${wide ? "max-w-[92%]" : "max-w-[82%]"} flex-col rounded-2xl transition-transform duration-200 [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand pointer-coarse:select-none motion-reduce:transition-none ${
        isSelf ? "items-end" : "items-start"
      } ${holding ? "scale-[0.97]" : ""}`}
    >
      {children}
    </div>
  );
}

export interface HeldMessage {
  message: ChatMessage;
  anchor: MenuAnchor;
  /** Yours, and sent recently enough to change. */
  canEdit: boolean;
}

/** What you can do with one message. */
export function MessageMenu({
  held,
  canReply,
  onClose,
  onReply,
  onCopy,
  onEdit,
  onDelete,
  onReport,
}: {
  held: HeldMessage | null;
  canReply: boolean;
  onClose: () => void;
  onReply: (m: ChatMessage) => void;
  onCopy: (m: ChatMessage) => void;
  onEdit: (m: ChatMessage) => void;
  onDelete: (m: ChatMessage) => void;
  onReport: (m: ChatMessage) => void;
}) {
  const message = held?.message;
  const run = (action: (m: ChatMessage) => void) => () => {
    onClose();
    if (message) action(message);
  };
  return (
    <ExpandMenu anchor={held?.anchor ?? null} onClose={onClose} label="Message options">
      {message && (
        <ul>
          {canReply && (
            <li>
              <button type="button" className={menuRowClass} onClick={run(onReply)}>
                <Reply /> Reply
              </button>
            </li>
          )}
          {message.body && (
            <li>
              <button type="button" className={menuRowClass} onClick={run(onCopy)}>
                <Copy /> Copy text
              </button>
            </li>
          )}
          {held.canEdit && canReply && (
            <li>
              <button type="button" className={menuRowClass} onClick={run(onEdit)}>
                <Pencil /> Edit
              </button>
            </li>
          )}
          {(canReply || message.body) && <li className="mx-3 my-1 border-t border-black/5" aria-hidden />}
          <li>
            <button type="button" className={`${menuRowClass} text-red-700`} onClick={run(onDelete)}>
              <Trash2 /> Delete
            </button>
          </li>
          {message.sender_id !== "self" && (
            <li>
              <button type="button" className={`${menuRowClass} text-red-700`} onClick={run(onReport)}>
                <Flag /> Report
              </button>
            </li>
          )}
        </ul>
      )}
    </ExpandMenu>
  );
}
