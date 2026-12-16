"use client";
import { usePos } from "@/context/PosContext";
import styles from "./menu.module.css";

export default function MenuLayout({ children }: { children: React.ReactNode }) {
  const { currentBrandOutlet, menuSetup } = usePos();
  if (!currentBrandOutlet || menuSetup === "loading") return <p>Loading menu…</p>;
  return (
    <div key={currentBrandOutlet.id} className={styles.menu}>
      {menuSetup === "error" && (
        <p role="alert">
          Could not refresh the menu. Check your connection and retry before saving.
          <button
            type="button"
            className="ml-2 font-bold underline"
            onClick={() => window.dispatchEvent(new Event("rk-refresh"))}
          >
            Retry
          </button>
        </p>
      )}
      {menuSetup === "legacy" && (
        <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Run 20261216_menu_hierarchy.sql in Supabase to enable custom categories, subcategories and photo
          uploads. You can still use existing categories and photo links.
        </p>
      )}
      {children}
    </div>
  );
}
