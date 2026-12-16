"use client";

import { useState } from "react";
import { DeskDialog } from "./ClientDesk";

export interface Review {
  title: string;
  summary: string;
  details: Array<[string, string]>;
  action: string;
  danger?: boolean;
  back?: () => void;
  run: () => Promise<void>;
}

export function ActionReview({ review, close }: { review: Review | null; close: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function dismiss() {
    if (saving) return;
    setError("");
    close();
  }

  if (!review) return null;
  return (
    <DeskDialog title={review.title} close={dismiss}>
      <div className="space-y-4">
        <p className="text-sm text-gray-600">{review.summary}</p>
        <dl className="space-y-3 rounded-2xl border border-green-100 bg-green-50/60 p-4 text-sm">
          {review.details.map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1">
              <dt className="text-gray-600">{label}</dt>
              <dd className="font-semibold text-ink-950 whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              dismiss();
              review.back?.();
            }}
            className="rounded-xl border px-4 py-2.5 text-sm font-bold"
          >
            {review.back ? "Edit details" : "Cancel"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              if (saving) return;
              setSaving(true);
              setError("");
              try {
                await review.run();
                close();
              } catch (error) {
                setError(error instanceof Error ? error.message : "The change could not be saved.");
              } finally {
                setSaving(false);
              }
            }}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 ${review.danger ? "bg-red-700 hover:bg-red-800" : "bg-brand-600 hover:bg-brand-700"}`}
          >
            {saving ? "Saving…" : review.action}
          </button>
        </div>
      </div>
    </DeskDialog>
  );
}
