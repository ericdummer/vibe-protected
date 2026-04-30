resource "cloudflare_dns_record" "app" {
  count = local.normalized_domain_name != null && var.cloudflare_zone_id != null && var.cloudflare_zone_id != "" ? 1 : 0

  zone_id = var.cloudflare_zone_id
  name    = local.normalized_domain_name
  type    = "CNAME"
  content = aws_lb.app.dns_name
  proxied = var.cloudflare_proxied
  ttl     = var.cloudflare_proxied ? 1 : 300
}
