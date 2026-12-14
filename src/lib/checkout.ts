export async function payOrder(id: string) {
  try {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const result = await res.json();
    if (res.ok && result.url) {
      window.location.assign(result.url);
      return;
    }
    alert(result.error || "Unable to start checkout. Please pay at the restaurant.");
  } catch {
    alert("No payment was confirmed. Contact the restaurant.");
  }
}
