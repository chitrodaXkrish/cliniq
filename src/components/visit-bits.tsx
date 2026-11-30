import type { VisitStatus } from "@/lib/visits";

export function statusLabel(status: VisitStatus) {
  if (status === "completed") return "Completed";
  if (status === "cancelled") return "Cancelled";
  return "In consultation";
}

export function statusTone(status: VisitStatus): "teal" | "amber" | "red" | "neutral" {
  if (status === "completed") return "teal";
  if (status === "cancelled") return "red";
  return "amber";
}
