import { ImageResponse } from "next/og";

// Imagem de pré-visualização quando o link do Spuri é partilhado
// (WhatsApp, LinkedIn, Facebook, X...). Gerada no build.
export const alt = "Spuri — Plataforma de Gestão Acadêmica para escolas e universidades em Angola";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 88px",
          background: "linear-gradient(135deg, #1e2a78 0%, #465fff 100%)",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, textTransform: "uppercase", opacity: 0.85 }}>
          Plataforma de Gestão Acadêmica
        </div>
        <div style={{ display: "flex", fontSize: 156, fontWeight: 700, marginTop: 12 }}>Spuri</div>
        <div style={{ display: "flex", fontSize: 44, lineHeight: 1.25, marginTop: 8, maxWidth: 940 }}>
          Sistema de gestão acadêmica para escolas e universidades em Angola
        </div>
        <div style={{ display: "flex", fontSize: 30, marginTop: 40, opacity: 0.9 }}>
          Demonstração gratuita de 15 dias
        </div>
      </div>
    ),
    { ...size }
  );
}
