"use client";

// Event the Navbar listens for, so any button on the page can open the menu
export const OPEN_MENU_EVENT = "menu:open";

export default function OpenMenuButton({ className = "", children = "Menu" }) {
  return (
    <button
      type="button"
      className={className}
      aria-controls="menu"
      onClick={() => window.dispatchEvent(new Event(OPEN_MENU_EVENT))}
    >
      {children}
    </button>
  );
}
