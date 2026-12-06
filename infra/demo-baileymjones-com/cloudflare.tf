data "cloudflare_zone" "this" {
  filter = {
    name = var.zone_name
  }
}

# DNS-only (grey cloud) so Vercel terminates TLS directly and Cloudflare never
# buffers long-lived Server-Sent Events (/cimip/api/me/stream).
resource "cloudflare_dns_record" "demo" {
  zone_id = data.cloudflare_zone.this.zone_id
  name    = var.demo_domain
  type    = "CNAME"
  content = var.vercel_cname_target
  ttl     = 1
  proxied = false
  comment = "Managed by Terraform (web-demo-baileymjones-com): DNS-only CNAME to Vercel (no SSE buffering)."
}
