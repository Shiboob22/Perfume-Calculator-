import React from "react";
import { useNavigate } from "../motion";
import { COLORS } from "../lib/theme";
import { Stagger } from "../motion";
import EmptyFlacon from "./kx/EmptyFlacon";

// A first-visit panel: what this tab is for, and the one step that fills it.
export default function EmptyState({ title, text, action, to }) {
  const navigate = useNavigate();
  return (
    <Stagger eager className="kx-empty p-6 text-center">
      <EmptyFlacon className="mb-3 mx-auto" />
      {title && <p className="font-serif text-xl mb-1" style={{ color: COLORS.ink }}>{title}</p>}
      <p className="text-sm mb-4 max-w-md mx-auto" style={{ color: COLORS.inkSoft }}>{text}</p>
      <button type="button" onClick={() => navigate(to)} className="kx-primary kx-fill px-4 min-h-[44px] text-sm font-semibold">
        {action}
      </button>
    </Stagger>
  );
}
