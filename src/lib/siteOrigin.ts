// Only deployment-controlled values may become account recovery redirect targets.
export function siteOrigin() {
  const raw =
    process.env.SITE_URL ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:" + (process.env.PORT || 3000)
      : process.env.VERCEL_ENV === "preview"
        ? ""
        : "https://rakvih-saas-restaurant.vercel.app");
  try {
    const url = new URL(raw);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !(loopback && url.protocol === "http:")) return "";
    if (url.username || url.password || url.search || url.hash || url.pathname !== "/") return "";
    return url.origin;
  } catch {
    return "";
  }
}
