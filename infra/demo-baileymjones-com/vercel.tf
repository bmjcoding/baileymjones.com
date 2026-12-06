resource "vercel_project" "this" {
  name             = "demo-baileymjones-com"
  install_command  = "pnpm install --frozen-lockfile"
  build_command    = "pnpm run build:vercel"
  output_directory = "dist/vercel"
  node_version     = "24.x"

  # Keep production builds staged until explicitly promoted after CIMIP's ECS
  # demo/infra apply finishes; auto-assigning on push swaps client assets before
  # the new API exists and causes 404s on /cimip scripts.
  auto_assign_custom_domains = false

  # OIDC federation on so BotID's server-side verification authenticates with the
  # project OIDC token on production writes (previews are read-only and answer
  # 403 preview_read_only at the edge).
  oidc_token_config = {
    issuer_mode = "team"
  }

  resource_config = {
    function_default_regions = ["cle1"] # us-east-2 (Ohio), co-located with AWS ECS + Supabase
  }

  git_repository = {
    type              = "github"
    repo              = var.cimip_github_repository
    production_branch = var.cimip_production_branch
  }
}

resource "vercel_project_domain" "demo" {
  project_id = vercel_project.this.id
  domain     = var.demo_domain
}

resource "vercel_project_environment_variable" "cimip_base_path" {
  project_id = vercel_project.this.id
  key        = "CIMIP_BASE_PATH"
  value      = var.cimip_base_path
  sensitive  = false
  target     = ["production", "preview", "development"]
  comment    = "Public mount path for the CIMIP live demo."
}

resource "vercel_project_environment_variable" "cimip_api_origin" {
  count      = var.cimip_api_origin != "" ? 1 : 0
  project_id = vercel_project.this.id
  key        = "CIMIP_API_ORIGIN"
  value      = var.cimip_api_origin
  sensitive  = false
  target     = ["production", "preview", "development"]
  comment    = "HTTPS ALB origin for CIMIP us-east-2 ECS Fargate API."
}

# D-H2 fix: Shared origin-lock secret sent by Vercel Edge and verified by CIMIP's
# ALB listener rule so direct ALB requests bypassing BotID/WAF return 403.
# Write-only (`value_wo`) keeps plaintext out of Terraform state.
resource "vercel_project_environment_variable" "cimip_origin_secret" {
  count            = var.cimip_origin_secret_wo_version > 0 ? 1 : 0
  project_id       = vercel_project.this.id
  key              = "CIMIP_ORIGIN_SECRET"
  value_wo         = var.cimip_origin_secret_wo
  value_wo_version = var.cimip_origin_secret_wo_version
  sensitive        = true
  target           = ["production", "preview", "development"]
  comment          = "Origin-lock shared secret verified by CIMIP ALB listener rules (D-H2)."
}
