import OrderCounter from "@/models/OrderCounter";
import { allocateOrderReference } from "./order-number.js";

export async function nextOrderReference() {
  const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Colombo" }).format(new Date());
  return allocateOrderReference(OrderCounter, year);
}
