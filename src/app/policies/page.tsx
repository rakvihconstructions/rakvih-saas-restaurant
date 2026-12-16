import { MarketingHeader } from "@/components/layout/MarketingHeader";
import { MarketingFooter } from "@/components/layout/MarketingFooter";

const policies = [
  [
    "privacy",
    "Privacy and data",
    "We collect contact details when you request a trial. The service stores restaurant settings, staff access records, orders, reservations and customer information to operate your restaurant. Browser cookies maintain sign-in and order tracking. A POS with a lost connection may retain unsynced orders on that device. Contact the restaurant for help with your order data.",
  ],
  [
    "terms",
    "Service terms",
    "Your subscription covers the outlet, features and billing period in your confirmed plan. Keep staff accounts individual, remove access when roles change and verify your menu prices and invoice settings. Access depends on a valid trial or paid term. Confirm any third-party services and equipment separately.",
  ],
  [
    "refunds",
    "Cancellations and refunds",
    "For a restaurant order, contact the restaurant with your order number. For a software subscription, send the billing team your outlet and payment reference. The team reviews each request against your agreed terms. Never send a password, card number or one-time code.",
  ],
  [
    "security",
    "Security and service levels",
    "Owners can enable two-step verification in settings. Sign out of shared terminals after use. Report unexpected access through support and include the affected outlet and time. Refer to your signed agreement for any support response or uptime commitments.",
  ],
];
export default function Policies() {
  return (
    <>
      <MarketingHeader />
      <main className="mx-auto max-w-3xl space-y-6 px-6 py-8 sm:py-10 text-emerald-950">
        <h1 className="text-4xl font-bold">Service information</h1>
        {policies.map(([id, title, text]) => (
          <section key={id} id={id} className="scroll-mt-28">
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="mt-3 leading-7 text-slate-700">{text}</p>
          </section>
        ))}
        <a href="/support" className="inline-block rounded-full bg-green-800 px-6 py-3 font-bold text-white">
          Restaurant support
        </a>
      </main>
      <MarketingFooter />
    </>
  );
}
