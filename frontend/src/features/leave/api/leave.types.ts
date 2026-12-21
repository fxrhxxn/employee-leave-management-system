export type Category = "LOCAL" | "SICK" | "ABSENCE" | "OTHER";
export type Duration = "FULL" | "AM" | "PM";
export type Decision = "PENDING" | "APPROVED" | "REJECTED";
export type Status = Decision | "PARTIALLY_APPROVED" | "CANCELLED";
export type LeaveDate = {
  id: number;
  date: string;
  duration: Duration;
  decision: Decision;
  comment: string;
  reviewer: number | null;
  decided_at: string | null;
};
export type Leave = {
  id: number;
  employee: number;
  employee_username: string;
  category: Category;
  explanation: string;
  submitted_at: string;
  cancelled_at: string | null;
  cancellation_reason: string;
  status: Status;
  start_date: string | null;
  end_date: string | null;
  total_days: string;
  approved_days: string;
  dates: LeaveDate[];
};
export type Page = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Leave[];
};
export type Submission = {
  category: Category;
  explanation: string;
  dates: { date: string; duration: Duration }[];
};
export type Review = {
  decisions: { id: number; decision: "APPROVED" | "REJECTED"; comment: string }[];
};
