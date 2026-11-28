// Port of the website's src/api.ts for React Native (same types, helpers and endpoints).
import { API_URL as SERVER_URL } from "../services/api";
import { COVERS } from "../theme";

export const API_URL = `${SERVER_URL}/api`;

export type Role = "ATTENDEE" | "ORGANIZER" | "EVENT_ADMIN" | "PLATFORM_ADMIN";

export type User = { id: number; name: string; email: string; role: Role };

export type TicketType = {
  id: number;
  name: string;
  price: number;
  isPaid: boolean;
  totalQuantity: number;
  remainingQuantity: number;
};

export type Event = {
  id: number;
  title: string;
  description?: string | null;
  venueName: string;
  venueAddress: string;
  startTime: string;
  endTime: string;
  capacity: number;
  isPublished: boolean;
  paidSalesActive: boolean;
  status: "UPCOMING" | "ACTIVE" | "COMPLETED";
  price: number;
  ticketTypes: TicketType[];
};

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn;
};

export class ApiError extends Error {
  status: number;
  body: Record<string, unknown>;
  constructor(status: number, message: string, body: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, `Cannot reach the server at ${SERVER_URL}. Check Wi-Fi and EXPO_PUBLIC_API_URL.`, {});
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && authToken) onUnauthorized?.();
    throw new ApiError(response.status, data.error || data.message || `Request failed (${response.status})`, data);
  }
  return data as T;
}

export const money = (value: number) =>
  `${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })} ₸`;

export const dateTime = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const CATEGORY_RULES: [RegExp, string][] = [
  [/conference|summit|tech|forum|hackathon|meetup/i, "Conference"],
  [/jazz|concert|music|tour|orchestra/i, "Concert"],
  [/festival|fest/i, "Festival"],
  [/comedy|stand-?up/i, "Comedy"],
  [/football|match|championship|sport|cup/i, "Sports"],
  [/open day|university|workshop|lecture|course/i, "Education"],
];

export const CATEGORIES = ["Conference", "Concert", "Festival", "Comedy", "Sports", "Education", "Other"];

export const categoryOf = (title: string) => CATEGORY_RULES.find(([re]) => re.test(title))?.[1] ?? "Other";

export const coverOf = (title: string) => COVERS[categoryOf(title)];

export const shortDate = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};

export const priceLabel = (e: { price: number }) =>
  e.price > 0 ? `from ₸ ${e.price.toLocaleString("ru-RU")}` : "Free entry";

export const calendarUrl = (eventId: number) => `${API_URL}/events/${eventId}/calendar.ics`;

export const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);
