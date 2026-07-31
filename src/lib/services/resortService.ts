import { Resort } from "@/models/Resort";
import { connectDB } from "@/lib/mongodb";
import { ResortInput } from "@/lib/validators/resort";

export async function listResorts() {
  await connectDB();
  return Resort.find({}).sort({ resortName: 1 }).lean();
}

export async function getResortById(id: string) {
  await connectDB();
  return Resort.findById(id).lean();
}

export async function createResort(data: ResortInput) {
  await connectDB();
  return Resort.create(data);
}

export async function updateResort(id: string, data: Partial<ResortInput>) {
  await connectDB();
  return Resort.findByIdAndUpdate(id, data, { new: true }).lean();
}

export async function deleteResort(id: string) {
  await connectDB();
  return Resort.findByIdAndDelete(id).lean();
}
