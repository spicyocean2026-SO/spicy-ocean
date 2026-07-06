export type Supplier = {
  _id: string;
  supplierName: string;
  phone?: string;
  email?: string;
  address?: string;
  GST?: string;
  status: "active" | "inactive";
};
