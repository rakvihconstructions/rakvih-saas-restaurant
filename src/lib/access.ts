export const terminals: Record<string, string[]> = {
  Cashier: ["/pos"],
  Captain: ["/captain"],
  "Head Chef": ["/kds"],
  "Store Manager": ["/pos", "/captain", "/kds", "/token-display"],
  Display: ["/token-display"],
  Kiosk: ["/kiosk"],
};
export function staffCanOpen(role: string | null | undefined, path: string) {
  return !!role && Object.hasOwn(terminals, role) && terminals[role].includes(path);
}
