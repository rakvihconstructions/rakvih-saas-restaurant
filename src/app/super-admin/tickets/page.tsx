"use client";

import { canManage } from "@/lib/adminAccess";
import React, { useState } from "react";
import { BrandReview } from "./BrandReview";
import { SupportInbox } from "@/components/support/SupportInbox";
import { usePos } from "@/context/PosContext";
import { SupportTicket } from "@/types/pos";
import { supabaseRest } from "@/lib/supabase/client";

export default function SuperAdminTicketsPage() {
  const { tickets, authProfile, brandOutlets } = usePos();
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  async function saveTicket(
    ticket: SupportTicket,
    patch: Record<string, unknown>,
    expected: Record<string, string>,
    success: string,
  ) {
    if (saving) return false;
    setSaving(true);
    setFeedback("");
    try {
      const result = await supabaseRest<unknown[]>("support_tickets", {
        method: "PATCH",
        query: new URLSearchParams({ id: "eq." + ticket.id, ...expected }).toString(),
        body: patch,
      });
      if (result?.length !== 1) throw Error();

      setFeedback(success);
      window.dispatchEvent(new Event("rk-refresh"));
      return true;
    } catch {
      setFeedback("The ticket could not be saved. Refresh and try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {feedback && (
        <p role="status" className="mb-3 rounded-xl border bg-white p-3 text-sm font-semibold">
          {feedback}
        </p>
      )}
      <SupportInbox
        tickets={tickets}
        admin
        busy={saving}
        onStatus={(ticket, status) =>
          void saveTicket(ticket, { status }, { status: "eq." + ticket.status }, "Ticket status updated.")
        }
        onReply={(ticket, text) =>
          saveTicket(
            ticket,
            {
              messages: [
                ...ticket.messages,
                {
                  sender: authProfile?.fullName || "Rakvih Support",
                  text,
                  time: new Date().toLocaleString("en-IN"),
                },
              ],
            },
            { messages: "eq." + JSON.stringify(ticket.messages) },
            "Reply sent.",
          )
        }
        review={(ticket) => {
          const outlet = brandOutlets.find((o) => o.id === ticket.outletId);
          if (
            !outlet ||
            !ticket.category.startsWith("Website ") ||
            ticket.status === "Resolved" ||
            !canManage(authProfile, "themes")
          )
            return null;
          return (
            <div className="px-4">
              <BrandReview
                key={ticket.id}
                ticket={ticket}
                outlet={outlet}
                done={() => {
                  setFeedback("Website updated and request resolved.");
                  window.dispatchEvent(new Event("rk-refresh"));
                }}
              />
            </div>
          );
        }}
      />
    </>
  );
}
