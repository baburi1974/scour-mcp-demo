/**
 * Mock catalog. Stands in for the real listings backend while the MCP layer is
 * designed. Shapes mirror what a gallery / studio / maker listing needs:
 * exact dimensions, materials, maker, period, location and stock status.
 */

export type Category =
  | "sideboard"
  | "dining_table"
  | "coffee_table"
  | "side_table"
  | "dining_chair"
  | "lounge_chair"
  | "sofa"
  | "bed"
  | "shelving"
  | "desk"
  | "lighting"
  | "rug";

export type Availability = "in_stock" | "made_to_order" | "on_hold" | "sold";
export type Currency = "USD" | "EUR" | "GBP";
export type SellerType = "gallery" | "studio" | "maker" | "distributor";

export interface Piece {
  id: string;
  title: string;
  category: Category;
  maker: string;
  seller: string;
  seller_type: SellerType;
  materials: string[];
  finish?: string;
  period: string; // e.g. "1960s", "contemporary"
  style: string[];
  origin: string; // country of manufacture
  width_cm: number;
  depth_cm: number;
  height_cm: number;
  price: number;
  currency: Currency;
  availability: Availability;
  lead_time_weeks?: number;
  location: { city: string; country: string };
  ships_to: string[];
  description: string;
  palette: [string, string]; // used for placeholder imagery in the views
}

const P = (p: Piece) => p;

export const CATALOG: Piece[] = [
  // ---------- Sideboards (the canonical "walnut sideboard" request) ----------
  P({ id: "sb-101", title: "Danish Walnut Sideboard, Model 18", category: "sideboard", maker: "Nordhavn Møbler", seller: "Nordhavn Gallery", seller_type: "gallery", materials: ["walnut", "brass"], finish: "oiled", period: "1960s", style: ["mid-century", "scandinavian"], origin: "Denmark", width_cm: 175, depth_cm: 45, height_cm: 78, price: 3650, currency: "USD", availability: "in_stock", location: { city: "Brooklyn", country: "US" }, ships_to: ["US", "CA"], description: "Four sliding doors with reversible drawer fronts. Restored, original brass pulls.", palette: ["#6b4226", "#c9a26b"] }),
  P({ id: "sb-102", title: "Low Walnut Credenza", category: "sideboard", maker: "Atelier Kaori", seller: "Atelier Kaori", seller_type: "studio", materials: ["walnut"], finish: "hardwax oil", period: "contemporary", style: ["japandi", "minimal"], origin: "US", width_cm: 160, depth_cm: 42, height_cm: 66, price: 3980, currency: "USD", availability: "made_to_order", lead_time_weeks: 10, location: { city: "Portland", country: "US" }, ships_to: ["US"], description: "Solid black walnut, hand-cut finger joints, push-to-open doors.", palette: ["#5a3a22", "#a07850"] }),
  P({ id: "sb-103", title: "Walnut & Cane Sideboard", category: "sideboard", maker: "Studio Lume", seller: "Studio Lume", seller_type: "studio", materials: ["walnut", "cane"], period: "contemporary", style: ["mid-century", "warm minimal"], origin: "Portugal", width_cm: 178, depth_cm: 46, height_cm: 80, price: 3400, currency: "EUR", availability: "in_stock", location: { city: "Porto", country: "PT" }, ships_to: ["EU", "UK", "US"], description: "Woven cane doors over a walnut carcass, adjustable shelves.", palette: ["#6e4a2e", "#d8c29a"] }),
  P({ id: "sb-104", title: "Long Walnut Sideboard", category: "sideboard", maker: "Hollis Woodshop", seller: "Hollis & Pine", seller_type: "gallery", materials: ["walnut"], period: "1970s", style: ["american studio", "organic"], origin: "US", width_cm: 213, depth_cm: 50, height_cm: 76, price: 3900, currency: "USD", availability: "in_stock", location: { city: "Philadelphia", country: "US" }, ships_to: ["US"], description: "Free-edge top. Too long for most alcoves at 213 cm.", palette: ["#5c3b20", "#b98d5e"] }),
  P({ id: "sb-105", title: "Rosewood & Walnut Sideboard", category: "sideboard", maker: "Dyrby Møbelfabrik", seller: "Mobelhaus Archive", seller_type: "gallery", materials: ["walnut", "rosewood veneer"], period: "1960s", style: ["mid-century"], origin: "Denmark", width_cm: 170, depth_cm: 48, height_cm: 82, price: 5200, currency: "USD", availability: "in_stock", location: { city: "Los Angeles", country: "US" }, ships_to: ["US"], description: "Exceptional grain, tambour doors. Over most budgets.", palette: ["#4a2a18", "#9b6b43"] }),
  P({ id: "sb-106", title: "Compact Walnut Cabinet", category: "sideboard", maker: "Field Works", seller: "Field Works", seller_type: "maker", materials: ["walnut", "steel"], period: "contemporary", style: ["industrial", "minimal"], origin: "US", width_cm: 140, depth_cm: 40, height_cm: 74, price: 2450, currency: "USD", availability: "in_stock", location: { city: "Chicago", country: "US" }, ships_to: ["US", "CA"], description: "Blackened steel base, walnut box with two drawers.", palette: ["#6a4529", "#2b2b2b"] }),
  P({ id: "sb-107", title: "Walnut Sideboard with Marble Top", category: "sideboard", maker: "Casa Ferro", seller: "Galleria Ferro", seller_type: "gallery", materials: ["walnut", "marble"], period: "contemporary", style: ["italian", "luxe"], origin: "Italy", width_cm: 180, depth_cm: 50, height_cm: 75, price: 3700, currency: "GBP", availability: "in_stock", location: { city: "London", country: "UK" }, ships_to: ["UK", "EU", "US"], description: "Verde Alpi marble top, walnut fluted doors.", palette: ["#5e3f27", "#3f6b4f"] }),
  P({ id: "sb-108", title: "Teak Sideboard, 1960s", category: "sideboard", maker: "Granby Furniture", seller: "Second Century", seller_type: "gallery", materials: ["teak"], period: "1960s", style: ["mid-century"], origin: "UK", width_cm: 168, depth_cm: 46, height_cm: 79, price: 1450, currency: "USD", availability: "in_stock", location: { city: "Austin", country: "US" }, ships_to: ["US"], description: "Teak, not walnut — a cheaper look-alike.", palette: ["#8a5a2f", "#d2a56d"] }),
  P({ id: "sb-109", title: "Walnut Sideboard, Model 29", category: "sideboard", maker: "Kristen Møbler", seller: "Nordhavn Gallery", seller_type: "gallery", materials: ["walnut"], period: "1960s", style: ["mid-century", "scandinavian"], origin: "Denmark", width_cm: 177, depth_cm: 44, height_cm: 80, price: 3200, currency: "USD", availability: "sold", location: { city: "Brooklyn", country: "US" }, ships_to: ["US"], description: "Sold — kept for reference and similar-piece matching.", palette: ["#6b4226", "#b0875a"] }),

  // ---------- Dining ----------
  P({ id: "dt-201", title: "Oval Oak Dining Table", category: "dining_table", maker: "Studio Lume", seller: "Studio Lume", seller_type: "studio", materials: ["oak"], period: "contemporary", style: ["warm minimal", "japandi"], origin: "Portugal", width_cm: 220, depth_cm: 105, height_cm: 75, price: 4100, currency: "EUR", availability: "made_to_order", lead_time_weeks: 8, location: { city: "Porto", country: "PT" }, ships_to: ["EU", "UK", "US"], description: "Seats 8. Rounded oval keeps circulation easy in tighter rooms.", palette: ["#c8a77a", "#e9dcc5"] }),
  P({ id: "dt-202", title: "Round Walnut Pedestal Table", category: "dining_table", maker: "Atelier Kaori", seller: "Atelier Kaori", seller_type: "studio", materials: ["walnut"], period: "contemporary", style: ["japandi"], origin: "US", width_cm: 120, depth_cm: 120, height_cm: 74, price: 2900, currency: "USD", availability: "made_to_order", lead_time_weeks: 10, location: { city: "Portland", country: "US" }, ships_to: ["US"], description: "Seats 4–5. Turned walnut pedestal.", palette: ["#5a3a22", "#a07850"] }),
  P({ id: "dt-203", title: "Travertine Dining Table", category: "dining_table", maker: "Casa Ferro", seller: "Galleria Ferro", seller_type: "gallery", materials: ["travertine"], period: "1970s", style: ["italian", "brutalist"], origin: "Italy", width_cm: 200, depth_cm: 95, height_cm: 74, price: 6800, currency: "EUR", availability: "in_stock", location: { city: "Milan", country: "IT" }, ships_to: ["EU", "UK", "US"], description: "Unfilled Roman travertine on twin plinths.", palette: ["#d9c7a8", "#f1e7d6"] }),
  P({ id: "dc-301", title: "Cantilever Cane Chair (set of 4)", category: "dining_chair", maker: "Bauform", seller: "Second Century", seller_type: "gallery", materials: ["chrome", "cane", "beech"], period: "1970s", style: ["bauhaus", "mid-century"], origin: "Italy", width_cm: 46, depth_cm: 56, height_cm: 80, price: 1600, currency: "USD", availability: "in_stock", location: { city: "Austin", country: "US" }, ships_to: ["US"], description: "Price is for the set of four.", palette: ["#c0c0c0", "#d8c29a"] }),
  P({ id: "dc-302", title: "Walnut Dining Chair", category: "dining_chair", maker: "Atelier Kaori", seller: "Atelier Kaori", seller_type: "studio", materials: ["walnut", "leather"], period: "contemporary", style: ["japandi"], origin: "US", width_cm: 48, depth_cm: 52, height_cm: 78, price: 690, currency: "USD", availability: "made_to_order", lead_time_weeks: 10, location: { city: "Portland", country: "US" }, ships_to: ["US"], description: "Price per chair. Saddle-leather seat.", palette: ["#5a3a22", "#8b5a3c"] }),

  // ---------- Living ----------
  P({ id: "so-401", title: "Bouclé Three-Seat Sofa", category: "sofa", maker: "Maison Doux", seller: "Maison Doux", seller_type: "studio", materials: ["boucle", "oak"], period: "contemporary", style: ["warm minimal"], origin: "France", width_cm: 230, depth_cm: 95, height_cm: 72, price: 5900, currency: "EUR", availability: "made_to_order", lead_time_weeks: 12, location: { city: "Lyon", country: "FR" }, ships_to: ["EU", "UK"], description: "Low, deep seat. Cream bouclé.", palette: ["#efe8dc", "#c8a77a"] }),
  P({ id: "so-402", title: "Leather Modular Sofa, 1970s", category: "sofa", maker: "Alpen Leder", seller: "Hollis & Pine", seller_type: "gallery", materials: ["leather"], period: "1970s", style: ["70s", "lounge"], origin: "Switzerland", width_cm: 260, depth_cm: 90, height_cm: 68, price: 7400, currency: "USD", availability: "in_stock", location: { city: "Philadelphia", country: "US" }, ships_to: ["US"], description: "Cognac leather, five modules.", palette: ["#8b4a24", "#c47a45"] }),
  P({ id: "lc-501", title: "Walnut Lounge Chair & Ottoman", category: "lounge_chair", maker: "Field Works", seller: "Field Works", seller_type: "maker", materials: ["walnut", "leather"], period: "contemporary", style: ["mid-century"], origin: "US", width_cm: 84, depth_cm: 85, height_cm: 83, price: 3300, currency: "USD", availability: "in_stock", location: { city: "Chicago", country: "US" }, ships_to: ["US", "CA"], description: "Molded walnut shells, black leather.", palette: ["#5a3a22", "#1f1f1f"] }),
  P({ id: "lc-502", title: "Sheepskin Lounge Chair", category: "lounge_chair", maker: "Nordhavn Editions", seller: "Nordhavn Gallery", seller_type: "gallery", materials: ["sheepskin", "oak"], period: "contemporary", style: ["scandinavian"], origin: "Denmark", width_cm: 78, depth_cm: 80, height_cm: 74, price: 2200, currency: "USD", availability: "in_stock", location: { city: "Brooklyn", country: "US" }, ships_to: ["US", "CA"], description: "Natural sheepskin on oak frame.", palette: ["#efe8dc", "#c8a77a"] }),
  P({ id: "ct-601", title: "Walnut Coffee Table, Low", category: "coffee_table", maker: "Atelier Kaori", seller: "Atelier Kaori", seller_type: "studio", materials: ["walnut"], period: "contemporary", style: ["japandi"], origin: "US", width_cm: 120, depth_cm: 60, height_cm: 35, price: 1850, currency: "USD", availability: "in_stock", location: { city: "Portland", country: "US" }, ships_to: ["US"], description: "Matches the Low Walnut Credenza.", palette: ["#5a3a22", "#a07850"] }),
  P({ id: "ct-602", title: "Travertine Coffee Table", category: "coffee_table", maker: "Casa Ferro", seller: "Galleria Ferro", seller_type: "gallery", materials: ["travertine"], period: "1970s", style: ["italian", "brutalist"], origin: "Italy", width_cm: 110, depth_cm: 110, height_cm: 32, price: 2600, currency: "EUR", availability: "in_stock", location: { city: "Milan", country: "IT" }, ships_to: ["EU", "UK", "US"], description: "Square, chunky, unfilled.", palette: ["#d9c7a8", "#f1e7d6"] }),
  P({ id: "st-701", title: "Brass & Walnut Side Table", category: "side_table", maker: "Studio Lume", seller: "Studio Lume", seller_type: "studio", materials: ["walnut", "brass"], period: "contemporary", style: ["mid-century"], origin: "Portugal", width_cm: 45, depth_cm: 45, height_cm: 52, price: 640, currency: "EUR", availability: "in_stock", location: { city: "Porto", country: "PT" }, ships_to: ["EU", "UK", "US"], description: "Turned brass stem.", palette: ["#6e4a2e", "#c9a24b"] }),
  P({ id: "sh-801", title: "Wall Shelving System, Walnut", category: "shelving", maker: "Kadow Systems", seller: "Mobelhaus Archive", seller_type: "gallery", materials: ["walnut"], period: "1960s", style: ["mid-century", "scandinavian"], origin: "Denmark", width_cm: 240, depth_cm: 35, height_cm: 190, price: 4800, currency: "USD", availability: "in_stock", location: { city: "Los Angeles", country: "US" }, ships_to: ["US"], description: "3 bays, desk unit.", palette: ["#6b4226", "#b0875a"] }),
  P({ id: "dk-901", title: "Writing Desk, Walnut", category: "desk", maker: "Field Works", seller: "Field Works", seller_type: "maker", materials: ["walnut", "steel"], period: "contemporary", style: ["minimal"], origin: "US", width_cm: 130, depth_cm: 60, height_cm: 74, price: 2100, currency: "USD", availability: "in_stock", location: { city: "Chicago", country: "US" }, ships_to: ["US", "CA"], description: "One drawer, cable channel.", palette: ["#6a4529", "#2b2b2b"] }),

  // ---------- Bedroom ----------
  P({ id: "bd-1001", title: "Upholstered Boxspring Bed, 180×200", category: "bed", maker: "Schlafwerk Atelier", seller: "Schlafwerk Atelier", seller_type: "maker", materials: ["linen", "oak"], period: "contemporary", style: ["warm minimal"], origin: "Germany", width_cm: 190, depth_cm: 215, height_cm: 115, price: 4300, currency: "EUR", availability: "made_to_order", lead_time_weeks: 6, location: { city: "Stuttgart", country: "DE" }, ships_to: ["EU", "UK"], description: "Pocket-spring boxspring with topper; headboard in washed linen.", palette: ["#d8cfc2", "#a89a86"] }),
  P({ id: "bd-1002", title: "Walnut Platform Bed, Queen", category: "bed", maker: "Atelier Kaori", seller: "Atelier Kaori", seller_type: "studio", materials: ["walnut"], period: "contemporary", style: ["japandi"], origin: "US", width_cm: 170, depth_cm: 215, height_cm: 85, price: 4600, currency: "USD", availability: "made_to_order", lead_time_weeks: 12, location: { city: "Portland", country: "US" }, ships_to: ["US"], description: "Floating platform, slatted base.", palette: ["#5a3a22", "#a07850"] }),

  // ---------- Lighting & rugs ----------
  P({ id: "lt-1101", title: "Paper Pendant, 80 cm", category: "lighting", maker: "Washi Works", seller: "Second Century", seller_type: "gallery", materials: ["paper", "bamboo"], period: "contemporary", style: ["japandi"], origin: "Japan", width_cm: 80, depth_cm: 80, height_cm: 70, price: 520, currency: "USD", availability: "in_stock", location: { city: "Austin", country: "US" }, ships_to: ["US"], description: "Large washi pendant.", palette: ["#f3eee4", "#d8cfc2"] }),
  P({ id: "lt-1102", title: "Brass Floor Lamp", category: "lighting", maker: "Studio Lume", seller: "Studio Lume", seller_type: "studio", materials: ["brass", "linen"], period: "contemporary", style: ["mid-century"], origin: "Portugal", width_cm: 40, depth_cm: 40, height_cm: 160, price: 980, currency: "EUR", availability: "in_stock", location: { city: "Porto", country: "PT" }, ships_to: ["EU", "UK", "US"], description: "Linen drum shade.", palette: ["#c9a24b", "#efe8dc"] }),
  P({ id: "rg-1201", title: "Hand-knotted Wool Rug, 200×300", category: "rug", maker: "Anatolia Loom", seller: "Anatolia Loom", seller_type: "maker", materials: ["wool"], period: "contemporary", style: ["warm minimal"], origin: "Turkey", width_cm: 300, depth_cm: 200, height_cm: 1, price: 2700, currency: "USD", availability: "in_stock", location: { city: "Izmir", country: "TR" }, ships_to: ["US", "EU", "UK"], description: "Undyed natural wool, low pile.", palette: ["#e4dccd", "#b8a98f"] }),
];

/** Demo FX rates to USD. Real platform would use daily rates. */
export const FX_TO_USD: Record<Currency, number> = { USD: 1, EUR: 1.08, GBP: 1.27 };

export function toCurrency(amount: number, from: Currency, to: Currency): number {
  return Math.round((amount * FX_TO_USD[from]) / FX_TO_USD[to]);
}
