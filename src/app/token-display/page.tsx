"use client";

import React, { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { mapOrder } from "@/lib/supabase/queries";
import {
  Volume2,
  VolumeX,
  ChefHat,
  BellRing,
  CookingPot,
  ConciergeBell,
  Maximize,
  Minimize,
  LogOut,
  WifiOff,
  Ticket,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { DevicePairingGate } from "@/components/auth/DevicePairingGate";
import { PlanGate } from "@/components/auth/PlanGate";

import styles from "./board.module.css";
import { BrandOutlet } from "@/types/pos";

export default function TokenDisplayPage() {
  return (
    <PlanGate module="token">
      <DevicePairingGate
        deviceKey="token"
        deviceLabel="Token Display TV"
        deviceSubtitle="Pair this lobby TV screen once to your restaurant outlet. Runs unattended all day with live token announcements."
      >
        {(pairedOutlet, requestUnpair) => (
          <TokenDisplayWorkspace pairedOutlet={pairedOutlet} requestUnpair={requestUnpair} />
        )}
      </DevicePairingGate>
    </PlanGate>
  );
}

function TokenDisplayWorkspace({
  pairedOutlet,
  requestUnpair,
}: {
  pairedOutlet: BrandOutlet;
  requestUnpair: () => void;
}) {
  const [orders, setOrders] = useState<ReturnType<typeof mapOrder>[]>([]);
  const [soundOn, setSoundOn] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [full, setFull] = useState(false);
  const [notice, setNotice] = useState("");
  React.useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const audio = React.useRef<AudioContext | null>(null);
  React.useEffect(() => {
    let stopped = false;
    let ready = new Set<string>();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      const result = await getSupabaseBrowserClient()
        .rpc("display_queue")
        .abortSignal(AbortSignal.timeout(12000));
      if (stopped) return;
      setLoading(false);
      if (result.error) {
        setError(true);
        timer = setTimeout(refresh, 4000);
        return;
      }
      const next: typeof orders = (result.data || []).map(mapOrder);
      const ids = new Set(next.filter((o) => o.kotStatus === "ready").map((o) => o.id));
      const ctx = audio.current;
      if (ctx?.state === "running" && Array.from(ids).some((id) => !ready.has(id))) {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain();
        osc.frequency.value = 740;
        gain.gain.setValueAtTime(0.14, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      }
      ready = ids;
      setError(!!result.error);
      setOrders(next);
      timer = setTimeout(refresh, 4000);
    };
    void refresh();
    return () => {
      stopped = true;
      clearTimeout(timer);
      void audio.current?.close();
      audio.current = null;
    };
  }, [pairedOutlet.id]);
  const toggleChime = async () => {
    const ctx = (audio.current ??= new AudioContext());
    if (soundOn) await ctx.suspend();
    else await ctx.resume();
    setSoundOn(ctx.state === "running");
  };
  const preparingTokens = orders.filter(
    (o) => (o.kotStatus === "pending" || o.kotStatus === "preparing") && o.status !== "cancelled",
  );
  const readyTokens = orders.filter((o) => o.kotStatus === "ready" && o.status !== "cancelled");
  return (
    <div className={styles.screen}>
      <header>
        <div className={styles.brand}>
          <BrandLogo
            variant="dark"
            title={pairedOutlet.brandName}
            subtitle={pairedOutlet.outletName}
            logoUrl={pairedOutlet.websiteConfig?.logoUrl}
            truncate
          />
        </div>
        <span className={styles.live} data-active={!loading && !error}>
          {error ? "Reconnecting" : loading ? "Connecting" : "Live"}
        </span>
        <Time />
        <button
          title={soundOn ? "Mute chime" : "Enable chime"}
          aria-pressed={soundOn}
          onClick={() => {
            setNotice("");
            void toggleChime().catch(() => setNotice("Sound unavailable on this device"));
          }}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </button>
        <button
          title={full ? "Exit fullscreen" : "Enter fullscreen"}
          onClick={async () => {
            setNotice("");
            try {
              if (document.fullscreenElement) await document.exitFullscreen();
              else await document.documentElement.requestFullscreen();
            } catch {
              setNotice("Fullscreen unavailable on this device");
            }
          }}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
        <button
          title="Sign out"
          onClick={() => {
            if (window.confirm("Sign out of this display?")) requestUnpair();
          }}
        >
          <LogOut />
        </button>
      </header>
      <main>
        {error || loading ? (
          <div className={styles.offline} role="status">
            {error && <WifiOff />}
            {error ? "Connection lost. Retrying automatically…" : "Loading orders…"}
          </div>
        ) : (
          <>
            <Lane orders={preparingTokens} />
            <Lane orders={readyTokens} ready />
          </>
        )}
      </main>
      <footer>
        <Ticket />
        {notice || "When your token is ready, collect your order at the counter."}
      </footer>
    </div>
  );
}

function Time() {
  const [time, setTime] = useState("");
  React.useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString("en-IN", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    tick();
    const id = setInterval(tick, 10000);
    return () => clearInterval(id);
  }, []);
  return <time>{time}</time>;
}

function Lane({ orders, ready = false }: { orders: ReturnType<typeof mapOrder>[]; ready?: boolean }) {
  const pages = Math.ceil(orders.length / 6);
  const [index, setIndex] = useState(0);
  React.useEffect(() => {
    setIndex(0);
    if (pages <= 1) return;
    const timer = setInterval(() => setIndex((n) => (n + 1) % pages), 7000);
    return () => clearInterval(timer);
  }, [pages]);
  const current = index < pages ? index : 0;
  const visible = orders.slice(current * 6, current * 6 + 6);
  const Icon = ready ? BellRing : ChefHat;
  const Art = ready ? ConciergeBell : CookingPot;
  return (
    <section className={styles.lane} data-ready={ready}>
      <div className={styles.heading}>
        <i>
          <Icon />
        </i>
        <h2>{ready ? "Ready for pickup" : "Preparing"}</h2>
        <b>{orders.length}</b>
      </div>
      {!visible.length ? (
        <div className={styles.empty}>
          <div>
            <Art strokeWidth={1.4} />
          </div>
          <strong>{ready ? "Waiting for pickup tokens" : "Waiting for orders"}</strong>
          <span>{ready ? "Watch this side for your number" : "New tokens will appear here"}</span>
        </div>
      ) : (
        <div
          className={styles.grid}
          style={{
            gridTemplateColumns: visible.length < 3 ? "1fr" : "repeat(2,1fr)",
            gridTemplateRows:
              "repeat(" + (visible.length < 3 ? visible.length : Math.ceil(visible.length / 2)) + ",1fr)",
          }}
        >
          {visible.map((order) => (
            <div className={styles.token} key={order.id}>
              <strong
                style={{ fontSize: "min(52cqh, " + 138 / (String(order.tokenNumber).length + 1) + "cqw)" }}
              >
                #{order.tokenNumber}
              </strong>
              <span>{order.tableNumber ? "Table " + order.tableNumber : order.channel}</span>
            </div>
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className={styles.page}>
          Page {current + 1} of {pages}
        </div>
      )}
    </section>
  );
}
