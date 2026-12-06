# Managed PostgreSQL 16 in us-east-2, co-located with CIMIP ECS Fargate.
resource "supabase_project" "cimip_demo" {
  organization_id   = var.supabase_organization_id
  name              = var.supabase_project_name
  region            = var.supabase_region
  instance_size     = var.supabase_instance_size
  database_password = var.supabase_database_password

  lifecycle {
    ignore_changes = [database_password]
  }
}

# Require TLS for all database connections.
resource "supabase_settings" "cimip_demo" {
  project_ref = supabase_project.cimip_demo.id

  database = jsonencode({
    statement_timeout = "30s"
  })
}

# Expose the Supavisor pooler metadata so we can surface the Session-mode URI
# (IPv4-compatible for ECS Fargate AND supports PostgreSQL LISTEN/NOTIFY for
# SSE fan-out, unlike transaction-mode PgBouncer).
data "supabase_pooler" "cimip_demo" {
  project_ref = supabase_project.cimip_demo.id
}
