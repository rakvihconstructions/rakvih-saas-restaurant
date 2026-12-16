/** The supplied platform identity. Restaurant portal branding stays independent. */
export function PlatformLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${compact ? "w-[184px]" : "w-[210px] sm:w-[232px]"}`}>
      <img src="/images/rakvih-saas-logo-3.png" alt="Rakvih Software SaaS" width={2172} height={724} className="block h-auto w-full object-contain" />
    </span>
  );
}
