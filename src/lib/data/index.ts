import "server-only";
import { DemoFileRepository } from "@/lib/data/demo-store";
import type { EventRepository } from "@/lib/data/repository";
import { SupabaseRepository } from "@/lib/data/supabase-store";
import { isSupabaseConfigured } from "@/lib/supabase/admin";

let demoInstance: DemoFileRepository | null = null;
let supabaseInstance: SupabaseRepository | null = null;

export function getRepository(): EventRepository {
  if (isSupabaseConfigured()) {
    if (!supabaseInstance) {
      supabaseInstance = new SupabaseRepository();
    }
    return supabaseInstance;
  }
  if (!demoInstance) {
    demoInstance = new DemoFileRepository();
  }
  return demoInstance;
}
