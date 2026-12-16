import QRCode from "qrcode";

export function generateQrMatrix(text: string) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "M" });
  return Array.from({ length: modules.size }, (_, r) =>
    Array.from({ length: modules.size }, (_, c) => Boolean(modules.get(r, c))),
  );
}

export interface TableCard {
  url: string;
  brandName: string;
  outletName: string;
  tableNumber: string;
  section: string;
}
function renderCard(opts: TableCard) {
  const matrix = generateQrMatrix(opts.url);
  const n = matrix.length;

  const width = 900;
  const height = 1180;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // Soft pastel mint-lime card background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#ECF9DE");
  bg.addColorStop(0.5, "#F9FDF5");
  bg.addColorStop(1, "#E4F5E8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Inner white card container
  const pad = 44;
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 42);
  ctx.fill();
  ctx.strokeStyle = "#CBE7BE";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top green accent pill
  ctx.fillStyle = "#E7F9EC";
  roundRect(ctx, width / 2 - 190, 92, 380, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#1E873C";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SCAN TO ORDER", width / 2, 126);

  // Brand name & outlet
  ctx.fillStyle = "#16212E";
  ctx.font = "800 44px system-ui, -apple-system, sans-serif";
  ctx.fillText(opts.brandName, width / 2, 210, 720);

  ctx.fillStyle = "#5A6B62";
  ctx.font = "600 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(opts.outletName, width / 2, 250, 720);

  // QR Frame
  const qrBoxSize = 540;
  const qrBoxX = (width - qrBoxSize) / 2;
  const qrBoxY = 295;
  ctx.fillStyle = "#FFFFFF";
  roundRect(ctx, qrBoxX - 24, qrBoxY - 24, qrBoxSize + 48, qrBoxSize + 48, 32);
  ctx.fill();
  ctx.strokeStyle = "#2E9240";
  ctx.lineWidth = 6;
  ctx.stroke();

  // Draw QR modules with quiet zone
  const quiet = 4;
  const cellSize = qrBoxSize / (n + quiet * 2);
  ctx.fillStyle = "#16212E";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        const x = qrBoxX + (c + quiet) * cellSize;
        const y = qrBoxY + (r + quiet) * cellSize;
        ctx.fillRect(x, y, Math.ceil(cellSize), Math.ceil(cellSize));
      }
    }
  }

  // Table Number Badge
  ctx.fillStyle = "#2E9240";
  roundRect(ctx, width / 2 - 170, 895, 340, 84, 42);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 40px system-ui, -apple-system, sans-serif";
  ctx.fillText(`TABLE ${opts.tableNumber}`, width / 2, 951, 308);

  // Section + Instructions
  ctx.fillStyle = "#4A5C52";
  ctx.font = "700 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${opts.section} · Instant Digital Menu`, width / 2, 1025, 720);

  ctx.fillStyle = "#7C8E84";
  ctx.font = "600 20px system-ui, -apple-system, sans-serif";
  ctx.fillText("Point your phone camera at the QR code · No app download needed", width / 2, 1072);

  return canvas;
}

export function downloadTableQrPng(opts: TableCard) {
  const canvas = renderCard(opts);
  const link = document.createElement("a");
  link.download = `${opts.brandName.replace(/\s+/g, "-")}-Table-${opts.tableNumber}-QR.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const layouts = [
  { label: "Small", cols: 3, rows: 4, w: 48, h: 63 },
  { label: "Medium", cols: 3, rows: 3, w: 60, h: 79 },
  { label: "Large", cols: 2, rows: 2, w: 90, h: 118 },
];

export async function tablePdf(cards: TableCard[], layout: (typeof layouts)[number]) {
  const { PDFDocument, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const mm = 72 / 25.4;
  const { cols, rows, w, h } = layout;
  for (let i = 0; i < cards.length; i += cols * rows) {
    const page = doc.addPage([210 * mm, 297 * mm]);
    for (const [index, card] of cards.slice(i, i + cols * rows).entries()) {
      const x = ((210 - cols * w) / 2 + (index % cols) * w) * mm;
      const y = ((297 + rows * h) / 2 - (Math.floor(index / cols) + 1) * h) * mm;
      const img = await doc.embedPng(renderCard(card).toDataURL());
      page.drawImage(img, { x, y, width: w * mm, height: h * mm });
      page.drawRectangle({
        x,
        y,
        width: w * mm,
        height: h * mm,
        borderWidth: 0.55,
        borderColor: rgb(0.32, 0.46, 0.38),
        borderDashArray: [3, 2],
      });
    }
  }
  return URL.createObjectURL(new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" }));
}
