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
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setIsSyncing(true);
    try {
      const res = await fetch(endpoint, { cache: "no-store" });
      if (res.status === 401) {
        onUnauthorized?.();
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
    } finally {
      inFlightRef.current = false;
      setIsSyncing(false);
    }
  }, [cacheKey, endpoint, onUnauthorized]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void refresh();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setIsUsingCache(true);
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };
    const handleFocus = () => {
      void refresh();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);

    let cleanupRealtime: (() => void) | undefined;

    if (isSupabaseBrowserConfigured()) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const channel = supabase
          .channel(`flux-live-${endpoint}`)
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "events" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "event_stages" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "announcements" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "teams" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "team_members" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "pairing_rounds" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "pairing_members" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "surprises" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "song_submissions" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "song_votes" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "park_quotes" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "game_scores" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "polls" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "poll_options" },
            () => void refresh()
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "awards" },
            () => void refresh()
          )
          .subscribe();

        cleanupRealtime = () => {
          void supabase.removeChannel(channel);
        };
      }
    } else {
      const es = new EventSource("/api/events/stream");
      const onUpdate = () => {
        void refresh();
      };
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
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      cleanupRealtime?.();
    };
  }, [endpoint, refresh]);

  return { data, isSyncing, isOnline, isUsingCache, lastSyncedAt, refresh };
}
