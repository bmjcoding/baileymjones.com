output "vercel_project_id" {
  description = "Vercel project ID for demo.baileymjones.com."
  value       = vercel_project.this.id
}

output "demo_url" {
  description = "Canonical public URL for the CIMIP live demo."
  value       = "https://${vercel_project_domain.demo.domain}${var.cimip_base_path}"
}

output "supabase_project_ref" {
  description = "Supabase project reference ID in us-east-2."
  value       = supabase_project.cimip_demo.id
}

output "supabase_session_pooler_url" {
  description = "Supavisor session-mode pooler URL (IPv4-compatible and supports PostgreSQL LISTEN/NOTIFY for CIMIP SSE). Substitute [YOUR-PASSWORD] with supabase_database_password and DO NOT append sslmode or sslrootcert query params (CIMIP API configures TLS CA verification via CIMIP_DB_CA_PEM)."
  value       = try(data.supabase_pooler.cimip_demo.url["session"], null)
}

output "supabase_direct_host" {
  description = "Direct PostgreSQL host (IPv6 by default; use supabase_session_pooler_url for IPv4 ECS subnets)."
  value       = "db.${supabase_project.cimip_demo.id}.supabase.co:5432"
}
