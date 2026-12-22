"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

interface UseLiveEventSyncOptions<T> {
  endpoint: string;
  initialData: T;
  onUnauthorized?: () => void;
}

const REALTIME_DEBOUNCE_MS = 80;
const FALLBACK_POLL_DISCONNECTED_MS = 6_000;
const FALLBACK_POLL_CONNECTED_MS = 20_000;

function extractSyncVersion(payload: unknown): number | null {
  if (
    payload &&
    typeof payload === "object" &&
    "event" in payload &&
    payload.event &&
    typeof payload.event === "object" &&
    "syncVersion" in payload.event
  ) {
    const v = Number((payload.event as { syncVersion?: unknown }).syncVersion);
    return Number.isFinite(v) ? v : null;
  }
  return null;
}

function extractCacheKey(endpoint: string, payload: unknown): string {
  if (
    payload &&
    typeof payload === "object" &&
    "self" in payload &&
    payload.self &&
    typeof payload.self === "object" &&
    "id" in payload.self &&
    typeof (payload.self as { id?: unknown }).id === "string"
  ) {
    return `fb_cache_${endpoint}_${(payload.self as { id: string }).id}`;
  }
  return `fb_cache_${endpoint}`;
}

export function useLiveEventSync<T>({
  endpoint,
  initialData,
  onUnauthorized,
}: UseLiveEventSyncOptions<T>) {
  const cacheKey = extractCacheKey(endpoint, initialData);
  const [data, setData] = useState<T>(initialData);
  const [isOnline, setIsOnline] = useState(true);
  const [isUsingCache, setIsUsingCache] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() =>
    new Date().toISOString()
  );
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const realtimeSubscribedRef = useRef(false);
  const syncVersionRef = useRef<number | null>(extractSyncVersion(initialData));
  const lastRefreshAtRef = useRef<number>(0);
  const onUnauthorizedRef = useRef(onUnauthorized);

  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);

  useEffect(() => {
    syncVersionRef.current = extractSyncVersion(data);
  }, [data]);

  // Debounced localStorage snapshot so JSON.stringify never blocks tap frames
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ data, savedAt: new Date().toISOString() })
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [cacheKey, data]);

  const refresh = useCallback(
    async (opts?: { backgroundPoll?: boolean }) => {
      if (inFlightRef.current) {
        pendingRef.current = true;
        return;
      }
      inFlightRef.current = true;
      try {
        do {
          const isBgPoll = Boolean(opts?.backgroundPoll) && !pendingRef.current;
          pendingRef.current = false;
          try {
            const url =
              isBgPoll && syncVersionRef.current !== null
                ? `${endpoint}?poll=1&v=${encodeURIComponent(String(syncVersionRef.current))}`
                : endpoint;
            const res = await fetch(url, { cache: "no-store" });
            if (res.status === 401) {
              onUnauthorizedRef.current?.();
              return;
            }
            if (res.status === 304) {
              lastRefreshAtRef.current = Date.now();
              setIsOnline(true);
              setIsUsingCache(false);
              continue;
            }
            if (res.ok) {
              const json = (await res.json()) as T;
              syncVersionRef.current = extractSyncVersion(json);
              lastRefreshAtRef.current = Date.now();
              setData(json);
              setLastSyncedAt(new Date().toISOString());
              setIsOnline(true);
              setIsUsingCache(false);
            }
          } catch {
            setIsOnline(false);
            try {
              const raw = localStorage.getItem(cacheKey);
              if (raw) {
                const parsed = JSON.parse(raw) as { data: T; savedAt: string };
                if (parsed?.data) {
                  setData(parsed.data);
                  setIsUsingCache(true);
                }
              }
            } catch {
              // Ignore parse error
            }
          }
        } while (pendingRef.current);
      } finally {
        inFlightRef.current = false;
      }
    },
    [cacheKey, endpoint]
  );

  const scheduleRefresh = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void refresh();
    }, REALTIME_DEBOUNCE_MS);
  }, [refresh]);

  useEffect(() => {
    lastRefreshAtRef.current = Date.now();
    const handleOnline = () => {
      setIsOnline(true);
      scheduleRefresh();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setIsUsingCache(true);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        scheduleRefresh();
      }
    };
    const handleFocus = () => {
      scheduleRefresh();
    };
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        scheduleRefresh();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("pageshow", handlePageShow);

    // Adaptive safety-net poll: 6s when Realtime is down, 20s conditional 304 check when healthy
    const fallbackPollId = window.setInterval(() => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const elapsed = Date.now() - lastRefreshAtRef.current;
      const threshold = realtimeSubscribedRef.current
        ? FALLBACK_POLL_CONNECTED_MS
        : FALLBACK_POLL_DISCONNECTED_MS;
      if (elapsed >= threshold) {
        void refresh({ backgroundPoll: true });
      }
    }, FALLBACK_POLL_DISCONNECTED_MS);

    let cleanupRealtime: (() => void) | undefined;

    if (isSupabaseBrowserConfigured()) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const channel = supabase
          .channel(`flux-live-${endpoint}`)
          .on("postgres_changes", { event: "*", schema: "public", table: "events" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "game_sessions" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "surprises" }, scheduleRefresh)
          .subscribe((status) => {
            realtimeSubscribedRef.current = status === "SUBSCRIBED";
          });

        cleanupRealtime = () => {
          realtimeSubscribedRef.current = false;
          void supabase.removeChannel(channel);
        };
      }
    } else {
      const es = new EventSource("/api/events/stream");
      const onUpdate = () => scheduleRefresh();
      es.onopen = () => {
        realtimeSubscribedRef.current = true;
      };
      es.addEventListener("update", onUpdate);
      es.onerror = () => {
        realtimeSubscribedRef.current = false;
      };
      cleanupRealtime = () => {
        realtimeSubscribedRef.current = false;
        es.removeEventListener("update", onUpdate);
        es.close();
      };
    }

    return () => {
      window.clearInterval(fallbackPollId);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("pageshow", handlePageShow);
      cleanupRealtime?.();
    };
  }, [endpoint, refresh, scheduleRefresh]);

  return {
    data,
    setData,
    isOnline,
    isUsingCache,
    lastSyncedAt,
    refresh,
  };
}
