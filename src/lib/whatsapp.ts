export function formatWhatsAppPhone(rawPhone?: string | null): string {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const formatted = formatWhatsAppPhone(phone);
  const encoded = encodeURIComponent(message);
  return formatted ? `https://wa.me/${formatted}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildDemoMessage(params: {
  name: string;
  restaurantName: string;
  plan?: string;
}): string {
  const planLine = params.plan ? ` for the ${params.plan} plan` : "";
  return [
    `Hi ${params.name},`,
    ``,
    `Thank you for booking a Rakvih Restaurant POS demo for *${params.restaurantName}*${planLine}.`,
    `When would be a convenient time for a quick 15-minute live walkthrough of the software?`,
  ].join("\n");
}

export function buildActivationWhatsAppMessage(params: {
  brandName: string;
  plan: string;
  cycle?: string;
  renewalLabel?: string;
  email: string;
  setupLink: string;
  loginUrl: string;
  storefrontUrl?: string;
  isResend?: boolean;
}): string {
  const header = params.isResend
    ? `Rakvih Restaurant POS — Login & Setup Link for *${params.brandName}*`
    : `Welcome to Rakvih Restaurant POS — *${params.brandName}*`;

  const lines = [
    header,
    ``,
    params.isResend
      ? `Here is your fresh account setup / login link:`
      : `Your *${params.plan}* (${params.cycle === "monthly" ? "Monthly" : "Annual"} plan) is now active${params.renewalLabel ? ` and valid until *${params.renewalLabel}*` : ""}.`,
    ``,
    `• Owner Email: ${params.email}`,
    `• Setup / Password Link: ${params.setupLink}`,
    `• Login Portal: ${params.loginUrl}`,
  ];

  if (params.storefrontUrl) {
    lines.push(`• Restaurant Website: ${params.storefrontUrl}`);
  }

  lines.push(``, `Tap the setup link above to set your password and sign in to your POS dashboard.`);
  return lines.join("\n");
}
