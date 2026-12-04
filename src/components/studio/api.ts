import { useCallback, useEffect, useState } from "react";

export type Staff = { displayName: string; permissions: string[]; csrfToken: string };
export type Activity = { id: string; action: string; entity: string; actor: string | null; createdAt: string; details?: { path?: string } };
export type Summary = { path: string; heading: string; inReview: boolean; published: boolean; changed: boolean };
export type LeadSummary = { id: string; kind: "contact" | "demo"; name: string; subject: string; createdAt: string };
export type Overview = { documents: Summary[]; activity: Activity[]; enquiries: LeadSummary[]; newCount: number | null };
export type StudioLocation = { view?: string | undefined; page?: string | undefined; lead?: string | undefined; kind?: "contact" | "demo" | undefined; new?: boolean | undefined };
export type OpenView = (location: StudioLocation) => void;

let csrfToken = "";
export function setCsrfToken(token: string) { csrfToken = token; }
export class StudioError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export async function cms<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/cms/${path}`, {
    method, cache: "no-store",
    ...(signal ? { signal } : {}),
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
      body: JSON.stringify(body),
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    const field = data.fields?.[0];
    throw new StudioError(response.status, field ? `${field.field || "Content"}: ${field.message}` : data.message);
  }
  return data;
}
export const message = (error: unknown) => error instanceof Error ? error.message : "The action failed. Try again.";
export const date = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
export function useStudioData<T>(path: string, enabled = true): { pending: boolean; data?: T | undefined; error?: string | undefined; refresh: () => void } {
  const [state, setState] = useState<{ path: string; pending: boolean; data?: T | undefined; error?: string | undefined }>({ path, pending: true });
  const [refreshes, setRefreshes] = useState(0);
  const refresh = useCallback(() => setRefreshes((count) => count + 1), []);
  useEffect(() => {
    if (!enabled) return;
    const stop = new AbortController();
    setState((old) => ({ path, pending: true, data: old.path === path ? old.data : undefined }));
    cms<T>(path, "GET", undefined, stop.signal).then((data) => setState({ path, pending: false, data })).catch((error: unknown) => {
      if (!stop.signal.aborted) setState({ path, pending: false, error: message(error) });
    });
    return () => stop.abort();
  }, [path, refreshes, enabled]);
  return { ...(state.path === path ? state : { pending: enabled }), refresh };
}
