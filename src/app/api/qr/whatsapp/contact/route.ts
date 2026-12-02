import { QRCode } from "@synapxlab/qrcode";
import { siteConfig } from "@/lib/site-config";

export function GET() {
  const svg = QRCode.toSVG(siteConfig.whatsappUrl, { size: 360, margin: 4, errorCorrection: "M" });
  return new Response(svg, {
    headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "no-store" },
  });
}
