import { Category, Duration } from "@/lib/leave";
export type Assignment = {
  date: string;
  category: Category;
  duration: Duration;
  explanation: string;
};
export type Entry = {
  id: number;
  employee_username: string;
  category: Category;
  date: string;
  duration: Duration;
  status: string;
  decision: string;
  cancelled_at: string | null;
};
