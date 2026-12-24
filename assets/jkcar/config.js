/*
 * JK Car site configuration.
 * Only PUBLIC values go here (the Supabase "anon" key is meant to be public).
 * Never put a service_role key in this file.
 *
 * Project: hjaetvofotpbxzncpeqq (run supabase/supabase_schema.sql then supabase/supabase_backoffice_setup.sql).
 * Availability search and booking inserts use the values below.
 */
window.JKCAR_CONFIG = {
  supabaseUrl: "https://hjaetvofotpbxzncpeqq.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhqYWV0dm9mb3RwYnh6bmNwZXFxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NTQ3OTAsImV4cCI6MjExMzAzMDc5MH0.KkTi_q7A0j-scT8EU0yeYlt-dMGbPZ0Gvg-rXBBDLTs",
  availabilityRpc: "get_unavailable_car_ids"
};
