data "cloudflare_zone" "this" {
  filter = {
    name = var.domain
  }
}

# DNS-only (grey cloud) so Vercel terminates TLS and serves Edge Functions directly.
resource "cloudflare_dns_record" "apex" {
  zone_id = data.cloudflare_zone.this.zone_id
  name    = var.domain
  type    = "A"
  content = var.vercel_apex_ip
  ttl     = 1
  proxied = false
  comment = "Managed by Terraform (web-baileymjones-com): Vercel apex."
}

resource "cloudflare_dns_record" "www" {
  zone_id = data.cloudflare_zone.this.zone_id
  name    = "www.${var.domain}"
  type    = "CNAME"
  content = var.vercel_cname_target
  ttl     = 1
  proxied = false
  comment = "Managed by Terraform (web-baileymjones-com): Vercel www redirect."
}
