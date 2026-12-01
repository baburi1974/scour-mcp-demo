import type { Piece } from "./catalog.js";

/**
 * Placeholder imagery for the mock catalog: a simple silhouette per category
 * in the piece's palette. The real backend returns gallery photos instead.
 */
export function pieceSvg(p: Piece): string {
  const [a, b] = p.palette;
  const shapes: Record<string, string> = {
    sideboard: `<rect x="90" y="150" width="420" height="150" rx="6" fill="${a}"/><line x1="195" y1="160" x2="195" y2="290" stroke="${b}" stroke-width="4"/><line x1="300" y1="160" x2="300" y2="290" stroke="${b}" stroke-width="4"/><line x1="405" y1="160" x2="405" y2="290" stroke="${b}" stroke-width="4"/><rect x="110" y="300" width="10" height="50" fill="${a}"/><rect x="480" y="300" width="10" height="50" fill="${a}"/>`,
    dining_table: `<rect x="80" y="170" width="440" height="24" rx="12" fill="${a}"/><rect x="140" y="194" width="16" height="150" fill="${b}"/><rect x="444" y="194" width="16" height="150" fill="${b}"/>`,
    coffee_table: `<rect x="110" y="240" width="380" height="30" rx="8" fill="${a}"/><rect x="150" y="270" width="300" height="70" fill="${b}"/>`,
    side_table: `<ellipse cx="300" cy="190" rx="110" ry="18" fill="${a}"/><rect x="292" y="200" width="16" height="140" fill="${b}"/>`,
    dining_chair: `<rect x="220" y="90" width="160" height="130" rx="20" fill="${a}"/><rect x="210" y="220" width="180" height="26" rx="8" fill="${b}"/><rect x="225" y="246" width="12" height="100" fill="${a}"/><rect x="363" y="246" width="12" height="100" fill="${a}"/>`,
    lounge_chair: `<path d="M170 300 Q160 120 300 110 Q440 120 430 300 Z" fill="${a}"/><rect x="190" y="230" width="220" height="50" rx="20" fill="${b}"/>`,
    sofa: `<rect x="70" y="150" width="460" height="110" rx="30" fill="${a}"/><rect x="90" y="220" width="420" height="70" rx="20" fill="${b}"/><rect x="100" y="290" width="12" height="40" fill="${a}"/><rect x="488" y="290" width="12" height="40" fill="${a}"/>`,
    bed: `<rect x="80" y="110" width="440" height="110" rx="14" fill="${b}"/><rect x="70" y="210" width="460" height="100" rx="12" fill="${a}"/>`,
    shelving: `<rect x="100" y="60" width="400" height="290" fill="none" stroke="${a}" stroke-width="10"/><line x1="100" y1="140" x2="500" y2="140" stroke="${a}" stroke-width="8"/><line x1="100" y1="220" x2="500" y2="220" stroke="${a}" stroke-width="8"/><rect x="130" y="230" width="140" height="110" fill="${b}"/>`,
    desk: `<rect x="100" y="170" width="400" height="22" fill="${a}"/><rect x="380" y="192" width="110" height="50" fill="${b}"/><rect x="110" y="192" width="10" height="150" fill="${b}"/><rect x="480" y="242" width="10" height="100" fill="${b}"/>`,
    lighting: `<circle cx="300" cy="170" r="110" fill="${a}"/><line x1="300" y1="0" x2="300" y2="60" stroke="${b}" stroke-width="4"/>`,
    rug: `<rect x="70" y="110" width="460" height="230" rx="4" fill="${a}"/><rect x="100" y="140" width="400" height="170" fill="none" stroke="${b}" stroke-width="6"/>`,
  };
  const label = p.title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400">
<rect width="600" height="400" fill="#f6f3ee"/>
${shapes[p.category] ?? ""}
<text x="300" y="385" font-family="Helvetica, Arial, sans-serif" font-size="16" fill="#555" text-anchor="middle">${label} · mock image</text>
</svg>`;
}
