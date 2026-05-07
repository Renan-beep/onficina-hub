import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { QrCode, Download, X } from "lucide-react";

interface OSQRCodeProps {
  tokenCliente: string;
  osNumero?: string;
  placa?: string;
  modelo?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
}

export function OSQRCode({
  tokenCliente,
  osNumero,
  placa,
  modelo,
  size = "md",
  label = "QR Code",
}: OSQRCodeProps) {
  const [open, setOpen] = useState(false);

  const url = `${window.location.origin}/acompanhar/${tokenCliente}`;
  const qrSize = size === "sm" ? 80 : size === "lg" ? 220 : 160;

  const handleDownload = () => {
    const svg = document.getElementById(`qr-${tokenCliente}`);
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 340;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 300, 340);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 25, 20, 250, 250);
      ctx.fillStyle = "#111111";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(placa || "OS", 150, 295);
      if (modelo) {
        ctx.font = "12px sans-serif";
        ctx.fillStyle = "#666666";
        ctx.fillText(modelo, 150, 315);
      }
      const link = document.createElement("a");
      link.download = `qr-os-${placa || tokenCliente.slice(0, 8)}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src =
      "data:image/svg+xml;base64," +
      btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        title="Ver QR Code da OS"
      >
        <QrCode className="h-3.5 w-3.5" />
        {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center text-sm font-bold text-gray-900">
              OS #{osNumero || tokenCliente.slice(0, 8).toUpperCase()}
            </div>

            {placa && (
              <div className="mt-1 text-center">
                <div className="font-mono text-lg font-bold text-gray-900">
                  {placa}
                </div>
                {modelo && (
                  <div className="text-xs text-gray-500">{modelo}</div>
                )}
              </div>
            )}

            <div className="my-5 flex items-center justify-center rounded-xl bg-white p-3">
              <QRCodeSVG
                id={`qr-${tokenCliente}`}
                value={url}
                size={qrSize === 80 ? 220 : qrSize}
                level="M"
                includeMargin
              />
            </div>

            <p className="mb-4 text-center text-xs text-gray-500">
              Aponte a câmera do celular para acompanhar o andamento desta OS
            </p>

            <button
              type="button"
              onClick={handleDownload}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
            >
              <Download className="h-4 w-4" />
              Baixar QR Code
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default OSQRCode;
