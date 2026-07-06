import { z } from "zod";

export const categoryStatusSchema = z.enum(["active", "inactive"]);

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required"),
  icon: z.string().trim().optional().default(""),
  color: z.string().trim().optional().default(""),
  status: categoryStatusSchema.default("active"),
});

export type CategoryInput = z.infer<typeof categorySchema>;
