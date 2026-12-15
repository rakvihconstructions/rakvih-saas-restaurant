# Windows restaurant counter

This local service provides a separate POS, waiter and kitchen interface on the restaurant LAN. Orders, staff sessions, kitchen changes and payment recording use the Windows PC's SQLite database. The local interface can load while the internet is disconnected. The counter PC and Wi-Fi router must remain powered. Tablets open the counter address over Wi-Fi.

## Installation

Install Node.js 24 LTS on the counter PC. Copy the local-counter folder there. Run setup-windows.ps1 in PowerShell, enter the outlet ID and a fixed counter LAN IP, and choose the initial manager password. Trust the generated counter.cer certificate on the PC and tablets. Allow inbound port 4780 only on the Windows Private network. Open the displayed HTTPS address on each device. Import the catalog downloaded from Owner Operations, Local Counter. Create individual local staff accounts in Setup.

The setup script keeps its terminal open while the server runs. Restart the script with the same outlet ID and certificate password. The initial manager password is used only when creating an empty database. The service has no cloud service-role key. Local accounts are separate from cloud logins and must be disabled locally when a staff member leaves. Sessions last twelve hours. Restrict access to the Windows user account and enable disk encryption. The database is in the current Windows user's LocalAppData/RakovihCounter directory.

## Offline workflow

Cashier and waiter accounts create orders. Kitchen accounts move tickets through preparing, ready and handed over. A cashier records the payment, with confirmation that money was received. Each table accepts one open local bill. Receipt previews print through the device's browser. The optional Windows queue prints on the counter PC. Orders remain local until exported and reconciled. Local requests have stable IDs, so retries do not duplicate an order.

Before an offline shift, finish or explicitly reconcile open cloud bills. The local service does not download existing open cloud tables. Keep one ordering system authoritative during an outage. The current local interface uses base dishes and standard GST, with dine-in or takeaway packaging. Cloud variants, add-ons, discounts, splits, refunds, reservations and recipe stock are not yet available locally. Do not accept more orders than available ingredients during an outage.

Once internet returns, finish payment and kitchen handover, export completed sales from Setup, and import the JSON file in cloud Owner Operations, Local Counter. Prices, taxes and ingredient stock are validated again by the cloud. Completed local orders import as completed, preventing duplicate kitchen preparation. Upload the downloaded cloud receipt report to the local counter. Acknowledged bills no longer appear in its pending export. Imported sales are recorded at cloud synchronization time. Preserve the local receipt timestamps for reconciliation. Imports may stop if the catalog or tax rate changed or stock is insufficient. Successfully imported bills receive a receipt report, and retrying the same local IDs is safe.

Synchronization is operator initiated. There is no automatic background synchronization or full parity with all cloud operations.

## Printing and backups

Install the Windows printer manufacturer's driver and configure the receipt paper width. Enter its exact queue name during setup. Print on Windows counter uses PowerShell Out-Printer. It confirms submission to the spooler, so inspect the physical printer if a receipt does not appear. Reprinting is deliberate. Browser printing also remains available. Automatic cutter, cash drawer pulses and station printer routing require the actual printer model and hardware testing.

Stop the service before copying the counter folder as a backup. Keep backups protected since they contain local accounts and sales. Restore to the same configured outlet. Never expose the counter service to the internet. The generated certificate expires after one year. Renew and redistribute it before expiry.

The service has been tested on the development machine using Node's built-in SQLite and local browser fixtures. Node 24 currently reports SQLite as experimental. PowerShell setup, the Windows spooler, tablet certificate trust and actual printer behavior require acceptance tests on your Windows equipment.
