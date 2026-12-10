import type { KeyboardEvent } from "react";

/** Visible, enabled menu items inside `container`, in DOM order. */
export function menuItems(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return [...container.querySelectorAll<HTMLElement>('[role^="menuitem"]')].filter(
    (el) => el.offsetParent !== null && !el.hasAttribute("disabled"),
  );
}

/**
 * Keyboard for a menu panel: ↑/↓ (wrapping), Home/End, and Tab / Shift+Tab kept inside
 * the panel (focus trap). Escape is handled by `useDismiss`.
 */
export function onMenuKeyDown(event: KeyboardEvent, container: HTMLElement | null) {
  const items = menuItems(container);
  if (items.length === 0) return;
  const index = items.indexOf(document.activeElement as HTMLElement);
  const last = items.length - 1;
  let next: number | null = null;
  if (event.key === "ArrowDown") next = index < 0 || index === last ? 0 : index + 1;
  else if (event.key === "ArrowUp") next = index <= 0 ? last : index - 1;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = last;
  else if (event.key === "Tab")
    next = event.shiftKey ? (index <= 0 ? last : index - 1) : index === last ? 0 : index + 1;
  if (next === null) return;
  event.preventDefault();
  items[next].focus();
}
