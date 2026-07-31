export type Employee = {
  _id: string;
  name: string;
  gender: "male" | "female" | "other";
  salary: number;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
};
