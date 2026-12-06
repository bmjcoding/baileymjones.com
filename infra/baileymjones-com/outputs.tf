output "vercel_project_id" {
  description = "Vercel project ID for baileymjones.com."
  value       = vercel_project.this.id
}

output "site_url" {
  description = "Canonical public URL for the personal site."
  value       = "https://${vercel_project_domain.apex.domain}"
}
