terraform {
  required_version = "~> 1.17.2"

  # VCS-driven HCP Terraform workspace (`web-baileymjones-com`).
  # Provider tokens and account/team identifiers are supplied via the shared
  # HCP Terraform Variable Set (`web-providers`); nothing sensitive lives here.

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.29.0"
    }
    vercel = {
      source  = "vercel/vercel"
      version = "~> 5.30.0"
    }
  }
}

provider "cloudflare" {}

provider "vercel" {
  team = var.vercel_team
}
