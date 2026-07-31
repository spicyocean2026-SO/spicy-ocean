import { z } from "zod";

export const resortSchema = z.object({
  resortName: z.string().trim().min(1, "Resort name is required"),
  ownerName: z.string().trim().min(1, "Owner name is required"),
  status: z.enum(["active", "inactive"]).default("active"),
});

export type ResortInput = z.infer<typeof resortSchema>;
