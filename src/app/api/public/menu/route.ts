import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import {
  MenuItem,
  DEFAULT_FOOD_ITEMS,
  DEFAULT_TEA_SNACKS_ITEMS,
} from "@/models/MenuItem";
import { Profile } from "@/models/Profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/public/menu?kind=FOOD|TEA_SNACKS — PUBLIC (no auth). Read-only menu
// listing for a customer-facing menu page, plus the restaurant contact number.
export async function GET(request: Request) {
  try {
    await connectDB();
    const count = await MenuItem.estimatedDocumentCount();
    if (count === 0) {
      await MenuItem.insertMany([...DEFAULT_FOOD_ITEMS, ...DEFAULT_TEA_SNACKS_ITEMS]);
    }

    const sp = new URL(request.url).searchParams;
    const kind = sp.get("kind");
    const type = sp.get("type"); // VEG | NON_VEG
    const filter: Record<string, unknown> = {};
    if (kind) filter.kind = kind;
    if (type === "VEG" || type === "NON_VEG") filter.foodType = type;

    const [items, profile] = await Promise.all([
      MenuItem.find(filter).sort({ category: 1, name: 1 }),
      Profile.findOne({ key: "primary" }).lean() as any,
    ]);

    const phone = profile?.mobile
      ? `${profile.countryCode || ""} ${profile.mobile}`.trim()
      : null;

    return NextResponse.json({
      phone,
      items: items.map((d: any) => ({
        id: String(d._id),
        name: d.name,
        price: d.price,
        category: d.category,
        kind: d.kind,
        foodType: d.foodType || "VEG",
      })),
    });
  } catch (err) {
    console.error("GET /api/public/menu failed:", err);
    return NextResponse.json({ error: "Could not load menu." }, { status: 500 });
  }
}
