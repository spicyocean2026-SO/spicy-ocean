"use client";

import { Phone, UtensilsCrossed } from "lucide-react";

const MAP_EMBED_SRC = "https://www.google.com/maps?q=15.8435,80.3524&z=16&output=embed";
const PHONE_NUMBERS = ["7416896578", "7416986578"];

export default function PublicMenuPage() {
  const telHref = `tel:${PHONE_NUMBERS[0]}`;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header + call */}
      <header className="sticky top-0 z-20 bg-card/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <img src="/logo.png" alt="Spicy Ocean" className="h-10 w-10 rounded-lg object-cover flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold text-gradient leading-tight truncate">Spicy Ocean</h1>
            <p className="text-[11px] text-muted-foreground truncate">Biggest Open Kitchen on Beach Road 🌊</p>
          </div>
          <a href={telHref} className="flex items-center gap-2 rounded-full gradient-primary text-primary-foreground px-4 py-2 text-sm font-semibold shadow-sm active:scale-95 transition-transform">
            <Phone className="w-4 h-4" /> Call
          </a>
        </div>
        <div className="bg-primary/10 text-primary text-center text-xs py-1.5 font-medium flex items-center justify-center gap-1 flex-wrap px-2">
          <span>📞 Tap to call:</span>
          {PHONE_NUMBERS.map((num, i) => (
            <span key={num} className="flex items-center gap-1">
              <a href={`tel:${num}`} className="underline underline-offset-2">{num}</a>
              {i < PHONE_NUMBERS.length - 1 && <span className="text-primary/50">/</span>}
            </span>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-10 flex flex-col items-center gap-6">
        <div className="w-full bg-card rounded-2xl border border-border shadow-sm p-8 flex flex-col items-center text-center gap-3">
          <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center">
            <UtensilsCrossed className="w-7 h-7 text-primary-foreground" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Menu Coming Soon</h2>
          <p className="text-sm text-muted-foreground max-w-sm">
            We&apos;re updating our menu. Please check back shortly — or give us a call to place your order.
          </p>
          <div className="flex items-center gap-3 flex-wrap justify-center mt-1">
            {PHONE_NUMBERS.map((num) => (
              <a key={num} href={`tel:${num}`} className="flex items-center gap-2 rounded-full bg-primary/10 text-primary px-4 py-2 text-sm font-semibold">
                <Phone className="w-4 h-4" /> {num}
              </a>
            ))}
          </div>
        </div>

        {/* <div className="w-full rounded-2xl overflow-hidden border border-border shadow-sm">
          <iframe
            title="Spicy Ocean location"
            src={MAP_EMBED_SRC}
            className="w-full h-64 sm:h-80"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div> */}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------------
 * Full menu browsing UI (diet filter, category chips, items list) — kept
 * here commented out so it can be restored once the menu is ready again.
 * Do not delete; uncomment and swap back in for PublicMenuPage above.
 * ------------------------------------------------------------------------

import { useMemo } from "react";

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  kind: "FOOD" | "TEA_SNACKS";
  foodType: "VEG" | "NON_VEG";
}

type Diet = "ALL" | "VEG" | "NON_VEG";

// Keyword-based category ordering so real-world names sort into a sensible
// menu flow; unmatched categories sit just before drinks, which go last.
const RANKS: { rank: number; keywords: string[] }[] = [
  { rank: 0, keywords: ["starter", "tikka", "fry", "65", "kebab"] },
  { rank: 1, keywords: ["soup"] },
  { rank: 2, keywords: ["biriyani", "biryani"] },
  { rank: 3, keywords: ["curry", "curries", "main", "gravy", "masala"] },
  { rank: 4, keywords: ["noodle", "fried rice", "chinese", "manchur", "schezwan"] },
  { rank: 5, keywords: ["rice", "pulao"] },
  { rank: 6, keywords: ["bread", "naan", "roti", "paratha", "kulcha"] },
  { rank: 7, keywords: ["dessert", "sweet", "ice cream"] },
  { rank: 9, keywords: ["juice", "mocktail", "cocktail", "soft drink", "drink", "beverage", "tea", "coffee", "lassi", "shake", "soda", "water"] },
];

function catRank(cat: string): number {
  const lc = cat.toLowerCase();
  for (const { rank, keywords } of RANKS) {
    if (keywords.some((k) => lc.includes(k))) return rank;
  }
  return 8;
}

// Small veg / non-veg symbol (green square + dot / red square + triangle).
function DietMark({ type }: { type: "VEG" | "NON_VEG" }) {
  const color = type === "VEG" ? "#16a34a" : "#dc2626";
  return (
    <span
      className="inline-grid place-items-center w-4 h-4 border rounded-[3px] flex-shrink-0"
      style={{ borderColor: color }}
      title={type === "VEG" ? "Veg" : "Non-Veg"}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}

function PublicMenuPageFull() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [phone, setPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [diet, setDiet] = useState<Diet>("ALL");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/public/menu", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed to load menu");
        setItems(data.items || []);
        setPhone(data.phone || null);
      } catch (e: any) {
        setError(e.message || "Failed to load menu");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const dietItems = useMemo(
    () => (diet === "ALL" ? items : items.filter((i) => i.foodType === diet)),
    [items, diet]
  );

  const categories = useMemo(() => {
    const set = Array.from(new Set(dietItems.map((i) => i.category)));
    return set.sort((a, b) => {
      const r = catRank(a) - catRank(b);
      return r !== 0 ? r : a.localeCompare(b);
    });
  }, [dietItems]);

  // Keep a valid selected category as the diet filter changes.
  const effectiveActive = active && categories.includes(active) ? active : categories[0] ?? null;
  useEffect(() => {
    if (categories.length && (!active || !categories.includes(active))) setActive(categories[0]);
  }, [categories, active]);

  const visibleItems = useMemo(
    () => dietItems.filter((i) => i.category === effectiveActive).sort((a, b) => a.name.localeCompare(b.name)),
    [dietItems, effectiveActive]
  );

  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : null;

  const dietTabs: { id: Diet; label: string }[] = [
    { id: "ALL", label: "All" },
    { id: "VEG", label: "Veg" },
    { id: "NON_VEG", label: "Non-Veg" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-20 bg-card/95 backdrop-blur border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <img src="/logo.png" alt="Spicy Ocean" className="h-10 w-10 rounded-lg object-cover flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold text-gradient leading-tight truncate">Spicy Ocean</h1>
            <p className="text-[11px] text-muted-foreground truncate">Biggest Open Kitchen on Beach Road 🌊</p>
          </div>
          {telHref && (
            <a href={telHref} className="flex items-center gap-2 rounded-full gradient-primary text-primary-foreground px-4 py-2 text-sm font-semibold shadow-sm active:scale-95 transition-transform">
              <Phone className="w-4 h-4" /> Call
            </a>
          )}
        </div>
        {phone && (
          <a href={telHref!} className="block bg-primary/10 text-primary text-center text-xs py-1.5 font-medium">
            📞 Tap to call: {phone}
          </a>
        )}
      </header>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-24 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading menu…
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center py-24 text-destructive">{error}</div>
      ) : items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-24 text-muted-foreground">No menu items yet.</div>
      ) : (
        <>
          <div className="max-w-5xl mx-auto w-full px-4 pt-3">
            <div className="inline-flex rounded-full bg-muted p-1">
              {dietTabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setDiet(t.id)}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    diet === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  {t.id === "VEG" && <DietMark type="VEG" />}
                  {t.id === "NON_VEG" && <DietMark type="NON_VEG" />}
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <nav className="sticky top-[57px] z-10 bg-background/95 backdrop-blur border-b border-border mt-3">
            <div className="max-w-5xl mx-auto px-3 py-2 flex gap-2 overflow-x-auto no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActive(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                    effectiveActive === cat ? "gradient-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </nav>

          <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-4">
            <h2 className="text-lg font-bold text-foreground mb-3">{effectiveActive}</h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleItems.map((item) => (
                <li key={item.id} className="flex items-center gap-3 bg-card rounded-xl border border-border px-4 py-3 shadow-sm">
                  <DietMark type={item.foodType} />
                  <span className="text-foreground font-medium flex-1 min-w-0 truncate">{item.name}</span>
                  <span className="font-bold text-primary whitespace-nowrap">₹{item.price}</span>
                </li>
              ))}
              {visibleItems.length === 0 && (
                <li className="col-span-full text-center text-muted-foreground py-10">No items here.</li>
              )}
            </ul>
            <p className="text-center text-xs text-muted-foreground mt-6 pb-6">Prices in ₹ · Taxes applied at billing</p>
          </main>
        </>
      )}
    </div>
  );
}

------------------------------------------------------------------------- */
