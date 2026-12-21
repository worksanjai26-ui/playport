import { NextResponse } from "next/server";
import { isGoogleDriveConfigured } from "@/lib/gdrive-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const configured = isSupabaseConfigured();
  const googleDriveConfigured = isGoogleDriveConfigured();
  let dbConnected = false;

  if (configured) {
    try {
      const supabase = await createServerSupabaseClient();
      if (supabase) {
        const { error } = await supabase.from("categories").select("id").limit(1);
        dbConnected = !error;
      }
    } catch {
      dbConnected = false;
    }
  }

  return NextResponse.json({
    status: "ok",
    app: "PlayPort",
    defaultCity: "Chennai",
    timezone: "Asia/Kolkata",
    supabaseConfigured: configured,
    databaseConnected: dbConnected,
    googleDriveConfigured,
    timestamp: new Date().toISOString(),
  });
}
