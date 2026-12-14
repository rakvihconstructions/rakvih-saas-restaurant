"use client";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
export default function SetPassword() {
  const [ready, setReady] = useState(false),
    [message, setMessage] = useState("Checking your link…");
  useEffect(() => {
    const client = getSupabaseBrowserClient();
    const hash = new URLSearchParams(location.hash.slice(1)),
      code = new URLSearchParams(location.search).get("code");
    const open = async () => {
      const { data } = hash.get("access_token")
        ? await client.auth.setSession({
            access_token: hash.get("access_token")!,
            refresh_token: hash.get("refresh_token")!,
          })
        : code
          ? await client.auth.exchangeCodeForSession(code)
          : await client.auth.getSession();
      history.replaceState(null, "", "/set-password");
      setReady(!!data.session);
      setMessage(
        data.session
          ? "Choose a new password for " + data.session.user.email
          : "The link expired. Request another link from the login page.",
      );
    };
    void open();
  }, []);
  return (
    <main className="grid min-h-screen place-items-center bg-green-50 p-5">
      <form
        className="w-full max-w-md rounded-3xl bg-white p-8 space-y-5 shadow-xl"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await getSupabaseBrowserClient().auth.updateUser({
            password: String(new FormData(e.currentTarget).get("password")),
          });
          if (error) setMessage(error.message);
          else location.replace("/portal");
        }}
      >
        <h1 className="text-2xl font-bold">Set your password</h1>
        <p>{message}</p>
        {ready && (
          <>
            <input
              required
              minLength={10}
              name="password"
              type="password"
              autoComplete="new-password"
              className="w-full rounded-xl p-3 border"
              placeholder="At least 10 characters"
            />
            <button className="rounded-full py-3 w-full text-white bg-green-700">Continue</button>
          </>
        )}
        <a href="/login" className="block text-sm">
          Back to sign in
        </a>
      </form>
    </main>
  );
}
