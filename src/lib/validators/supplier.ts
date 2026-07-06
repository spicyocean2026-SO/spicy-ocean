import { z } from "zod";

export const supplierSchema = z.object({
  supplierName: z.string().trim().min(1, "Supplier name is required"),
  phone: z.string().trim().optional().default(""),
  email: z.string().trim().email("Invalid email address").optional().default(""),
  address: z.string().trim().optional().default(""),
  GST: z.string().trim().optional().default(""),
  status: z.enum(["active", "inactive"]).default("active"),
});

export type SupplierInput = z.infer<typeof supplierSchema>;
