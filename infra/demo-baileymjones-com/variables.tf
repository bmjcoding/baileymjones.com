variable "zone_name" {
  description = "Parent Cloudflare DNS zone."
  type        = string
  default     = "baileymjones.com"
}

variable "demo_domain" {
  description = "Public hostname for interactive demos."
  type        = string
  default     = "demo.baileymjones.com"
}

variable "vercel_team" {
  description = "Vercel team slug or ID (injected via HCP Terraform Variable Set)."
  type        = string
}

variable "vercel_cname_target" {
  description = "Vercel CNAME target hostname."
  type        = string
  default     = "cname.vercel-dns.com"
}

variable "cimip_github_repository" {
  description = "GitHub repository backing demo.baileymjones.com (CIMIP live demo)."
  type        = string
  default     = "bmjcoding/cimip"
}

variable "cimip_production_branch" {
  description = "Git branch deployed to production on demo.baileymjones.com."
  type        = string
  default     = "main"
}

variable "cimip_base_path" {
  description = "URL mount path for the CIMIP live demo."
  type        = string
  default     = "/cimip"

  validation {
    condition     = startswith(var.cimip_base_path, "/") && !endswith(var.cimip_base_path, "/")
    error_message = "cimip_base_path must start with '/' and have no trailing slash."
  }
}

variable "cimip_api_origin" {
  description = "HTTPS origin of the us-east-2 ECS ALB (e.g. https://api.demo.baileymjones.com). Leave empty until AWS demo/infra is provisioned."
  type        = string
  default     = ""

  validation {
    condition     = var.cimip_api_origin == "" || startswith(var.cimip_api_origin, "https://")
    error_message = "cimip_api_origin must be empty or use HTTPS (D-H4)."
  }
}

variable "cimip_origin_secret_wo" {
  description = "Write-only shared secret (32-128 ASCII letters/digits only — ALB treats * and ? as wildcards) sent by Vercel Edge to CIMIP's ALB listener rule (D-H2). Must match /sra/demo/secrets/origin-lock-secret-arn."
  type        = string
  ephemeral   = true
  sensitive   = true
  default     = null

  validation {
    condition     = var.cimip_origin_secret_wo == null || can(regex("^[A-Za-z0-9]{32,128}$", var.cimip_origin_secret_wo))
    error_message = "cimip_origin_secret_wo must be 32 to 128 ASCII letters and digits only (no *, ?, or punctuation)."
  }
}

variable "cimip_origin_secret_wo_version" {
  description = "Increment to rotate cimip_origin_secret_wo."
  type        = number
  default     = 0
}

# ---- Vercel Pro BotID & Edge Firewall Rate-Limit Configuration (D-C3, D-M3, Part 2 §6)

variable "bot_id_enabled" {
  description = "Enable Vercel BotID Deep Analysis on the Pro plan (optional; BotID Basic still runs with OIDC federation)."
  type        = bool
  default     = true
}

variable "bot_protection_action" {
  description = "Action for Vercel's managed bot_protection ruleset ('challenge', 'deny', or 'log')."
  type        = string
  default     = "challenge"

  validation {
    condition     = contains(["challenge", "deny", "log"], var.bot_protection_action)
    error_message = "bot_protection_action must be 'challenge', 'deny', or 'log'."
  }
}

variable "rate_limit_window_seconds" {
  description = "Fixed-window duration in seconds for edge rate-limit rules."
  type        = number
  default     = 60

  validation {
    condition     = var.rate_limit_window_seconds >= 10 && var.rate_limit_window_seconds <= 3600
    error_message = "rate_limit_window_seconds must be between 10 and 3600."
  }
}

variable "session_start_rate_limit" {
  description = "Maximum POST requests per IP per window on /api/demo/(session|wake)."
  type        = number
  default     = 5
}

variable "control_rate_limit" {
  description = "Maximum POST requests per IP per window on /api/demo/(reset|scenario|kill-switch)."
  type        = number
  default     = 10
}

variable "llm_rate_limit" {
  description = "Maximum POST requests per IP per window on routes that spend the model budget."
  type        = number
  default     = 20
}

variable "all_writes_rate_limit" {
  description = "Maximum non-GET/HEAD write requests per IP per window across /api/*."
  type        = number
  default     = 120
}

variable "all_reads_rate_limit" {
  description = "Maximum GET/HEAD read requests per IP per window across /api/* (bounds request-driven cost and awake-pinning)."
  type        = number
  default     = 600
}

variable "control_endpoint_regex" {
  description = "Regex suffix appended to var.cimip_base_path matching demo reset, scenario switch, and Kill Switch POSTs."
  type        = string
  default     = "/api/demo/(reset|scenario|kill-switch)$"
}

variable "llm_endpoint_regex" {
  description = "Regex suffix appended to var.cimip_base_path matching POST routes that can make a model call (matches CIMIP demo/infra/README.md § Edge and demo/shared/edge.ts)."
  type        = string
  default     = "/api/(titles|incidents(/[^/]+/(messages|ask|title/suggest|updates/draft|updates/draft-closing|recap|summary|send-summary|command/answer|command/take))?|approvals/[^/]+/decision|runs/[^/]+/messages|demo/eitl/[^/]+)$"
}

variable "llm_patch_endpoint_regex" {
  description = "Regex suffix appended to var.cimip_base_path matching PATCH routes that can make a model call."
  type        = string
  default     = "/api/incidents/[^/]+$"
}

# ---- Supabase (us-east-2, PostgreSQL 16)

variable "supabase_organization_id" {
  description = "Supabase organization ID/slug (injected via HCP Terraform Variable Set)."
  type        = string
}

variable "supabase_project_name" {
  description = "Supabase project display name for the CIMIP live demo database."
  type        = string
  default     = "cimip-demo"
}

variable "supabase_region" {
  description = "Supabase AWS region (co-located with CIMIP ECS Fargate in us-east-2)."
  type        = string
  default     = "us-east-2"
}

variable "supabase_instance_size" {
  description = "Supabase compute size."
  type        = string
  default     = "micro"
}

variable "supabase_database_password" {
  description = "PostgreSQL database password for the CIMIP live demo (sensitive HCP workspace variable)."
  type        = string
  sensitive   = true
}
