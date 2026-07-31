import { z } from "zod";

export const employeeSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  gender: z.enum(["male", "female", "other"], { errorMap: () => ({ message: "Gender is required" }) }),
  salary: z.coerce.number({ invalid_type_error: "Salary must be a number" }).min(0, "Salary cannot be negative"),
  status: z.enum(["active", "inactive"]).default("active"),
});

export type EmployeeInput = z.infer<typeof employeeSchema>;
