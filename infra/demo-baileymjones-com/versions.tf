terraform {
  required_version = "~> 1.17.2"

  # VCS-driven HCP Terraform workspace (`web-demo-baileymjones-com`).
  # Provider tokens, org/team identifiers, the Supabase DB password, and the
  # write-only origin-lock secret live strictly in HCP Terraform sensitive
  # variables; nothing secret or org-specific lives in this public repository.

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.29.0"
    }
    vercel = {
      source  = "vercel/vercel"
      version = "~> 5.30.0"
    }
    supabase = {
      source  = "supabase/supabase"
      version = "~> 1.11.1"
    }
  }
}

provider "cloudflare" {}

provider "vercel" {
  team = var.vercel_team
}

provider "supabase" {}
