export const terminals: Record<string, string[]> = {
  Cashier: ["/pos", "/pos/operations"],
  Captain: ["/captain"],
  "Head Chef": ["/kds"],
  "Store Manager": [
    "/owner",
    "/owner/orders",
    "/owner/reports",
    "/owner/tables",
    "/pos",
    "/pos/operations",
    "/captain",
    "/kds",
    "/token-display",
  ],
  Display: ["/token-display"],
  Kiosk: ["/kiosk"],
};

export function staffCanOpen(role: string | null | undefined, path: string) {
  return !!role && Object.hasOwn(terminals, role) && terminals[role].includes(path);
}
