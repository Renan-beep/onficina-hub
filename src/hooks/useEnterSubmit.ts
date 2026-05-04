import * as React from "react";

/**
 * Quando o usuário pressiona Enter dentro de um Dialog/Sheet, dispara o
 * clique no botão primário (último botão visível e habilitado, excluindo
 * o botão de fechar do Radix). Ignora textareas, selects abertos,
 * contenteditable, combobox e quando Shift/Ctrl/Meta/Alt estão pressionados.
 */
export function useEnterSubmit<T extends HTMLElement>() {
  return React.useCallback((e: React.KeyboardEvent<T>) => {
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.isDefaultPrevented()) return;

    const target = e.target as HTMLElement | null;
    if (!target) return;

    const tag = target.tagName;
    if (
      tag === "TEXTAREA" ||
      tag === "BUTTON" ||
      tag === "A" ||
      target.isContentEditable
    ) {
      return;
    }
    const role = target.getAttribute("role");
    if (role === "combobox" || role === "listbox" || role === "menu" || role === "menuitem") {
      return;
    }

    const container = e.currentTarget as HTMLElement;
    const buttons = Array.from(
      container.querySelectorAll<HTMLButtonElement>("button:not([disabled])"),
    ).filter((b) => {
      // Exclui o botão de fechar (X) do Radix
      if (b.querySelector("span.sr-only")?.textContent?.trim() === "Close") return false;
      if (b.getAttribute("aria-label")?.toLowerCase() === "close") return false;
      // Ignora botões com type="button" marcados como secundários
      if (b.dataset.enterIgnore === "true") return false;
      return true;
    });

    if (buttons.length === 0) return;

    // Prefere botão marcado explicitamente
    const primary =
      buttons.find((b) => b.dataset.enterSubmit === "true") || buttons[buttons.length - 1];

    e.preventDefault();
    primary.click();
  }, []);
}
