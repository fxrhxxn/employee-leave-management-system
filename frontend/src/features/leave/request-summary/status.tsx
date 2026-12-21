"use client";
import { labels } from "@/lib/leave";
export default function Status({ value }: { value: string }) {
  return <span className={`status status-${value}`}>{labels[value]}</span>;
}
