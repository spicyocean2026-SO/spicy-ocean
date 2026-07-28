import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import {
  MenuItem,
  DEFAULT_FOOD_ITEMS,
  DEFAULT_TEA_SNACKS_ITEMS,
} from "@/models/MenuItem";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serialize(doc: any) {
  return {
    id: String(doc._id),
    name: doc.name,
    price: doc.price,
    category: doc.category,
    diet: doc.diet,
    kind: doc.kind,
    foodType: doc.foodType || "VEG",
    description: doc.description,
    availability: doc.availability ?? true,
    image: doc.image,
    updatedAt: doc.updatedAt,
  };
}

// GET /api/menu?kind=FOOD|TEA_SNACKS — list items, seeding defaults on first use.
export async function GET(request: Request) {
  try {
    await connectDB();
    const count = await MenuItem.estimatedDocumentCount();
    if (count === 0) {
      await MenuItem.insertMany([...DEFAULT_FOOD_ITEMS, ...DEFAULT_TEA_SNACKS_ITEMS]);
    }

    const sp = new URL(request.url).searchParams;
    const kind = sp.get("kind");
    const diet = sp.get("diet");
    const type = sp.get("type");
    const filter: Record<string, unknown> = {};
    if (kind) filter.kind = kind;
    if (diet) filter.diet = diet;
    if (type === "VEG" || type === "NON_VEG") filter.foodType = type;
    const items = await MenuItem.find(filter as any).sort({ category: 1, name: 1 });
    return NextResponse.json(items.map(serialize));
  } catch (err) {
    console.error("GET /api/menu failed:", err);
    return NextResponse.json({ error: "Could not load menu." }, { status: 500 });
  }
}

const createSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  price: z.number().min(0, "Price must be >= 0"),
  category: z.string().trim().min(1, "Category is required"),
  diet: z.enum(["VEG", "NON_VEG"]).default("VEG"),
  kind: z.enum(["FOOD", "TEA_SNACKS"]).default("FOOD"),
  foodType: z.enum(["VEG", "NON_VEG"]).default("VEG"),
  description: z.string().trim().max(1000).optional(),
  availability: z.boolean().optional(),
  image: z.string().max(3_000_000).optional(),
});

// POST /api/menu — add a menu item.
export async function POST(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }
    await connectDB();
    const doc = await MenuItem.create(parsed.data);
    return NextResponse.json(serialize(doc), { status: 201 });
  } catch (err) {
    console.error("POST /api/menu failed:", err);
    return NextResponse.json({ error: "Could not add item." }, { status: 500 });
  }
}
