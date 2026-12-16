"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Headphones,
  Inbox,
  Search,
  MessageCircle,
  CheckCheck,
  Timer,
  FolderOpen,
  Send,
  ArrowLeft,
} from "lucide-react";
import type { SupportTicket as Ticket } from "@/types/pos";
import css from "./inbox.module.css";

const stages = ["Open", "In Progress", "Resolved"] as const;
const icons = [FolderOpen, Timer, CheckCheck];
export function SupportInbox({
  tickets,
  admin = false,
  action,
  busy,
  created,
  onReply,
  onStatus,
  review,
}: {
  tickets: Ticket[];
  admin?: boolean;
  action?: ReactNode;
  busy: boolean;
  created?: string;
  onReply: (ticket: Ticket, text: string) => Promise<boolean>;
  onStatus?: (ticket: Ticket, status: Ticket["status"]) => void;
  review?: (ticket: Ticket) => ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [branding, setBranding] = useState(false);
  const [id, setId] = useState("");
  const [reading, setReading] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const thread = useRef<HTMLDivElement>(null);
  const matches = tickets.filter(
    (t) =>
      (!branding || t.category.startsWith("Website ")) &&
      (status === "all" || status === t.status) &&
      [t.subject, t.category, t.outletName, t.id]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const selected = matches.find((t) => t.id === id) ?? matches[0];
  const draft = selected ? drafts[selected.id] || "" : "";
  useEffect(() => {
    if (created) {
      setQuery("");
      setStatus("all");
      setId(created);
      setReading(true);
    }
  }, [created]);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [selected?.id, selected?.messages.length, reading]);
  return (
    <div className={css.desk}>
      <header className={css.hero}>
        <div>
          <p>
            <Headphones size={15} />
            {admin ? "Restaurant support" : "Rakvih support"}
          </p>
          <h1>{admin ? "Support Ticket Queue" : "How can we help?"}</h1>
        </div>
        {action}
      </header>
      <div className={css.metrics}>
        {stages.map((stage, i) => {
          const Icon = icons[i];
          return (
            <button
              key={stage}
              aria-pressed={status === stage}
              onClick={() => {
                setStatus(status === stage ? "all" : stage);
                setReading(false);
              }}
            >
              <i>
                <Icon size={19} />
              </i>
              <span>{stage}</span>
              <strong>{tickets.filter((t) => t.status === stage).length}</strong>
            </button>
          );
        })}
      </div>
      {!admin && !tickets.length ? (
        <div className={css.firstTicket}>
          <Inbox size={26} />
          <div>
            <h2>No tickets yet</h2>Use New ticket to contact support. You’ll see replies here.
          </div>
        </div>
      ) : (
        <div className={css.inbox} data-reading={reading && !!selected}>
          <div className={css.list}>
            <div className={css.filters}>
              <div>
                <h2>
                  {admin ? "Inbox" : "Your tickets"} <small>{matches.length}</small>
                </h2>
                <select
                  aria-label="Filter ticket status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <label className={css.search}>
                <Search size={17} />
                <input
                  aria-label="Search support tickets"
                  placeholder={admin ? "Search tickets or restaurants" : "Search your tickets"}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              {admin && (
                <label className={css.check}>
                  <input type="checkbox" checked={branding} onChange={(e) => setBranding(e.target.checked)} />{" "}
                  Theme &amp; logo requests only
                </label>
              )}
            </div>
            <div className={css.rows}>
              {!matches.length && (
                <p className={css.blank}>
                  <Inbox />
                  {tickets.length ? "No tickets match these filters." : "No tickets yet"}
                </p>
              )}
              {matches.map((t) => (
                <button
                  key={t.id}
                  aria-pressed={t.id === selected?.id}
                  onClick={() => {
                    setId(t.id);
                    setReading(true);
                  }}
                >
                  <span className={css.rowMeta}>
                    {admin ? t.outletName : t.category}
                    <small data-status={t.status}>{t.status}</small>
                  </span>
                  <strong>{t.subject}</strong>
                  <span className={css.rowMeta}>
                    <span>
                      {admin ? t.category + " · " : ""}
                      {t.priority} priority
                    </span>
                    <span className={css.count}>
                      <MessageCircle size={13} />
                      {t.messages.length}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className={css.detail}>
            {selected ? (
              <>
                <div className={css.subject}>
                  <button className={css.back} onClick={() => setReading(false)}>
                    <ArrowLeft size={16} /> All tickets
                  </button>
                  <div>
                    <h2>{selected.subject}</h2>
                    <p>
                      {selected.id} · {selected.outletName} · {selected.category}
                    </p>
                  </div>
                  {onStatus ? (
                    <select
                      aria-label="Update ticket status"
                      disabled={
                        busy || (selected.category.startsWith("Website ") && selected.status === "Resolved")
                      }
                      value={selected.status}
                      onChange={(e) => onStatus(selected, e.target.value as Ticket["status"])}
                    >
                      {stages.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  ) : (
                    <small data-status={selected.status}>{selected.status}</small>
                  )}
                </div>
                <div ref={thread} className={css.thread} role="log" aria-label="Conversation">
                  {!selected.messages.length && (
                    <p className={css.blank}>
                      <MessageCircle />
                      No messages yet
                    </p>
                  )}
                  {selected.messages.map((m, i) => {
                    const own = admin ? m.sender !== selected.outletName : m.sender === selected.outletName;
                    const logo = m.text.match(/LOGO_DATA:(data:image\/(?:jpeg|png|webp);base64,[^\s]+)/)?.[1];
                    return (
                      <article key={i} data-own={own}>
                        <div>
                          <b>{m.sender}</b>
                          <span>{m.time}</span>
                        </div>
                        <p>{m.text.replace(/LOGO_DATA:\S+/g, "").trim()}</p>
                        {logo && (
                          <img
                            src={logo}
                            alt="Requested restaurant logo"
                            className="mt-2 max-h-16 rounded-lg bg-white"
                          />
                        )}
                      </article>
                    );
                  })}
                </div>
                {review?.(selected)}
                {!admin && selected.status === "Resolved" ? (
                  <p className={css.resolved}>
                    <CheckCheck size={16} /> This ticket has been resolved.
                  </p>
                ) : (
                  <form
                    className={css.compose}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (busy || !draft.trim()) return;
                      if (await onReply(selected, draft.trim()))
                        setDrafts((prev) => ({ ...prev, [selected.id]: "" }));
                    }}
                  >
                    <input
                      aria-label="Reply message"
                      disabled={busy}
                      value={draft}
                      onChange={(e) => setDrafts({ ...drafts, [selected.id]: e.target.value })}
                      placeholder={admin ? "Write a reply..." : "Add a follow-up message..."}
                    />
                    <button disabled={busy || !draft.trim()}>
                      <Send size={16} />
                      {admin ? "Reply" : "Send"}
                    </button>
                  </form>
                )}
              </>
            ) : (
              <p className={css.blank}>
                <MessageCircle size={28} />
                {tickets.length ? "Select a ticket to view details." : "Your conversations will appear here."}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
