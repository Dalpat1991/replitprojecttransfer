import { ComplaintCategory } from "@/contexts/GrievanceContext";

export function categoryIcon(category: ComplaintCategory): string {
  const map: Record<ComplaintCategory, string> = {
    "Water Supply": "droplet",
    "Electricity": "zap",
    "Roads": "map",
    "Sanitation": "trash-2",
    "Corruption": "alert-triangle",
    "Public Safety": "shield",
    "Education": "book-open",
    "Healthcare": "heart",
  };
  return map[category] || "file-text";
}

export const CATEGORIES: ComplaintCategory[] = [
  "Water Supply",
  "Electricity",
  "Roads",
  "Sanitation",
  "Corruption",
  "Public Safety",
  "Education",
  "Healthcare",
];
