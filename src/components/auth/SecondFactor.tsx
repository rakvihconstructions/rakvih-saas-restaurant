"use client";
import { useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
export function SecondFactor({ challenge = false }: { challenge?: boolean }) {
  const [factor, setFactor] = useState(""),
    [image, setImage] = useState(""),
    [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const begin = async () => {
    setBusy(true);
    try {
      const { mfa } = getSupabaseBrowserClient().auth;
      const { data, error } = await mfa.listFactors();
      if (error) throw error;
      if (data.totp.length) {
        setMessage("Two-step sign-in is enabled.");
        return;
      }
      const result = await mfa.enroll({ factorType: "totp", friendlyName: "Restaurant " + Date.now() });
      if (result.error) throw result.error;
      setImage(result.data.totp.qr_code);
      setFactor(result.data.id);
      setMessage("");
    } catch {
      setMessage("Unable to enable two-step sign-in. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (!challenge && !factor)
    return (
      <div className="text-xs font-bold">
        <button className="border bg-white rounded-full px-4 py-2" disabled={busy} onClick={begin}>
          Set up two-step sign-in
        </button>{" "}
        {message}
      </div>
    );
  return (
    <form
      className="rounded-2xl bg-white border p-6 space-y-4 max-w-md"
      onSubmit={async (e) => {
        e.preventDefault();
        const code = String(new FormData(e.currentTarget).get("code"));
        setBusy(true);
        try {
          const { mfa } = getSupabaseBrowserClient().auth;
          const factorId = factor || (await mfa.listFactors()).data?.totp[0]?.id;
          if (!factorId) throw Error();
          const { error } = await mfa.challengeAndVerify({ factorId, code });
          if (error) throw error;
          location.replace("/login");
        } catch {
          setMessage("Verification failed. Try a new code.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="font-bold text-lg">Authenticator verification</h2>
      {image && (
        <>
          <p>Scan this QR code in your authenticator app.</p>
          <img src={image} width={185} alt="Authenticator setup" />
        </>
      )}
      <input
        className="border p-3 rounded-xl w-full"
        name="code"
        pattern="[0-9]{6}"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        placeholder="Six-digit code"
      />
      {message && <p role="alert">{message}</p>}
      <button disabled={busy} className="px-5 py-2 rounded-full bg-green-800 text-white font-bold">
        Verify
      </button>
      {challenge && (
        <button
          className="ml-4"
          type="button"
          onClick={async () => {
            await getSupabaseBrowserClient().auth.signOut();
            location.replace("/login");
          }}
        >
          Sign out
        </button>
      )}
    </form>
  );
}
