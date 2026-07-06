import mongoose from "mongoose";
import { publishOrdersChanged } from "@/lib/ably";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";

const RESET_STATE_ID = "daily-order-reset";
const RESET_TIME_ZONE = "Asia/Kolkata";

function todayKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: RESET_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export async function resetActiveOrdersForNewDay() {
  await connectDB();

  const processedDate = todayKey();
  const stateCollection = mongoose.connection.collection("app_state");
  const state = await stateCollection.findOne<{ lastProcessedDate?: string }>({ _id: RESET_STATE_ID } as any);

  if (state?.lastProcessedDate === processedDate) {
    return { processedDate, reset: false, modifiedCount: 0 };
  }

  const result = await Order.updateMany(
    { status: "active" },
    {
      $set: {
        paymentStatus: "pending",
        tableFreed: false,
        "items.$[].status": "added",
      },
    }
  );

  await stateCollection.updateOne(
    { _id: RESET_STATE_ID } as any,
    { $set: { lastProcessedDate: processedDate, processedAt: new Date(), modifiedCount: result.modifiedCount } },
    { upsert: true }
  );

  if (result.modifiedCount > 0) {
    await publishOrdersChanged({ action: "daily-reset", processedDate, modifiedCount: result.modifiedCount });
  }

  return { processedDate, reset: true, modifiedCount: result.modifiedCount };
}
