"use client";
import { useState, type FormEvent } from "react";
import { designs } from "@/components/storefront/RestaurantHero";

import type { SupportTicket, BrandOutlet } from "@/types/pos";

export function BrandReview({
  ticket,
  outlet,
  done,
}: {
  ticket: SupportTicket;
  outlet: BrandOutlet;
  done: () => void;
}) {
  const theme = ticket.category !== "Website logo";
  const logo = ticket.category !== "Website theme";
  const [design, setDesign] = useState("");
  const [image, setImage] = useState("");
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > 1500000 || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError("Choose a JPG, PNG or WebP up to 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    setBusy(true);
    reader.onload = () => setImage(String(reader.result));
    reader.onerror = () => setError("Could not read the image.");
    reader.onloadend = () => setBusy(false);
    reader.readAsDataURL(file);
  }
  async function apply(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (logo && !remove && !/^(https:\/\/\S+|data:image\/(png|jpeg|webp);base64,.+)$/.test(image))
      return setError("Upload a logo or enter an HTTPS image link.");
    setBusy(true);
    setError("");
    try {
      const response=await fetch("/api/admin/outlet-branding",{
        method:"PATCH",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({outletId:outlet.id,ticketId:ticket.id,template:theme?design:undefined,logoUrl:logo?(remove?"":image):undefined})
      });
      if(!response.ok)throw Error();
      done();
    } catch {
      setError("Could not apply the request. Check the ticket status, website plan and database migration.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={apply}
      className="my-4 space-y-4 rounded-2xl border border-green-900/15 bg-green-50/60 p-4"
    >
      <h3 className="font-bold">
        {outlet.brandName} · {outlet.outletName}
      </h3>
      {theme && (
        <fieldset>
          <legend className="mb-3 text-sm font-bold">Choose website theme</legend>
          <div className="grid grid-cols-2 gap-3">
            {designs.map((d) => (
              <label
                key={d.id}
                className={`cursor-pointer overflow-hidden rounded-xl border-2 bg-white ${design === d.id ? "border-green-700" : "border-transparent"}`}
              >
                <img src={d.image} alt="" className="h-20 w-full object-cover" />
                <span className="flex items-center gap-1 p-2 text-xs font-bold">
                  <input
                    type="radio"
                    required
                    name="design"
                    value={d.id}
                    checked={d.id === design}
                    onChange={() => setDesign(d.id)}
                  />
                  {d.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {logo && (
        <div className="space-y-3 text-sm">
          {(image || outlet.websiteConfig?.logoUrl) && !remove && (
            <img
              className="size-16 rounded-xl bg-white object-contain"
              alt="Logo preview"
              src={image || outlet.websiteConfig?.logoUrl}
            />
          )}
          <label className="block font-bold">
            Upload new logo
            <input
              type="file"
              disabled={busy || remove}
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => upload(e.target.files?.[0])}
              className="block w-full py-2"
            />
          </label>
          <input
            aria-label="Logo link"
            placeholder="Or paste an HTTPS logo link"
            disabled={remove || busy}
            className="w-full rounded-xl border p-3"
            value={image.startsWith("data:") ? "" : image}
            onChange={(e) => setImage(e.target.value.trim())}
          />
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={remove} onChange={(e) => setRemove(e.target.checked)} />
            Remove existing logo
          </label>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        disabled={busy}
        className="rounded-xl bg-green-900 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
      >
        Apply changes &amp; resolve request
      </button>
    </form>
  );
}
