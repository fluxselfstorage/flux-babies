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

export function useLiveEventSync<T>({
  endpoint,
  initialData,
  onUnauthorized,
}: UseLiveEventSyncOptions<T>) {
  const cacheKey = `fb_cache_${endpoint}`;
  const [data, setData] = useState<T>(initialData);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [isUsingCache, setIsUsingCache] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>(() =>
    new Date().toISOString()
  );
  const inFlightRef = useRef(false);
  const pendingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const onUnauthorizedRef = useRef(onUnauthorized);

  useEffect(() => {
    onUnauthorizedRef.current = onUnauthorized;
  }, [onUnauthorized]);

  // Persist fresh SSR or synced snapshots to localStorage for patchy park signal
  useEffect(() => {
    try {
      localStorage.setItem(
        cacheKey,
        JSON.stringify({ data, savedAt: new Date().toISOString() })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [cacheKey, data]);

  const refresh = useCallback(async () => {
    if (inFlightRef.current) {
      pendingRef.current = true;
      return;
    }
    inFlightRef.current = true;
    setIsSyncing(true);
    try {
      do {
        pendingRef.current = false;
        try {
          const res = await fetch(endpoint, { cache: "no-store" });
          if (res.status === 401) {
            onUnauthorizedRef.current?.();
            return;
          }
          if (res.ok) {
            const json = (await res.json()) as T;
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
      setIsSyncing(false);
    }
  }, [cacheKey, endpoint]);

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

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);

    // Light safety-net polling for patchy park signal (e.g. silent WebSocket drops)
    const fallbackPollId = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        scheduleRefresh();
      }
    }, 7000);

    let cleanupRealtime: (() => void) | undefined;

    if (isSupabaseBrowserConfigured()) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const channel = supabase
          .channel(`flux-live-${endpoint}`)
          .on("postgres_changes", { event: "*", schema: "public", table: "events" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "event_stages" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "event_guests" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "announcements" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "teams" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "team_members" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "pairing_rounds" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "pairing_members" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "surprises" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "song_submissions" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "song_votes" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "park_quotes" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "game_sessions" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "game_scores" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "polls" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "poll_options" }, scheduleRefresh)
          .on("postgres_changes", { event: "*", schema: "public", table: "awards" }, scheduleRefresh)
          .subscribe();

        cleanupRealtime = () => {
          void supabase.removeChannel(channel);
        };
      }
    } else {
      const es = new EventSource("/api/events/stream");
      const onUpdate = () => scheduleRefresh();
      es.addEventListener("update", onUpdate);
      es.onerror = () => {
        // Browser auto-reconnects EventSource; visibilitychange handles wakeups
      };
      cleanupRealtime = () => {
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
      cleanupRealtime?.();
    };
  }, [endpoint, scheduleRefresh]);

  return {
    data,
    setData,
    isSyncing,
    isOnline,
    isUsingCache,
    lastSyncedAt,
    refresh,
  };
}
