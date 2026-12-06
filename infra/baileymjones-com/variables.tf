variable "domain" {
  description = "Primary apex domain for the personal site."
  type        = string
  default     = "baileymjones.com"
}

variable "vercel_team" {
  description = "Vercel team slug or ID (injected via HCP Terraform Variable Set)."
  type        = string
}

variable "github_repository" {
  description = "GitHub repository connected to Vercel (owner/name)."
  type        = string
  default     = "bmjcoding/baileymjones.com"
}

variable "vercel_apex_ip" {
  description = "Vercel apex A-record target IPv4 address."
  type        = string
  default     = "76.76.21.21"
}

variable "vercel_cname_target" {
  description = "Vercel CNAME target hostname."
  type        = string
  default     = "cname.vercel-dns.com"
}
