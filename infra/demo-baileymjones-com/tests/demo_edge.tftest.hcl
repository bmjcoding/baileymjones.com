# Native Terraform 1.17 unit tests for demo.baileymjones.com edge, OIDC, WAF/BotID, and Supabase.

mock_provider "cloudflare" {
  mock_data "cloudflare_zone" {
    defaults = {
      zone_id = "zone-mock-baileymjones"
    }
  }
}

mock_provider "vercel" {
  mock_resource "vercel_project" {
    defaults = {
      id = "prj_mock_demo_baileymjones"
    }
  }
}

mock_provider "supabase" {
  mock_resource "supabase_project" {
    defaults = {
      id = "mockprojectref1234"
    }
  }
  mock_data "supabase_pooler" {
    defaults = {
      url = {
        session     = "postgresql://postgres.mockprojectref1234:[YOUR-PASSWORD]@aws-0-us-east-2.pooler.supabase.com:5432/postgres"
        transaction = "postgresql://postgres.mockprojectref1234:[YOUR-PASSWORD]@aws-0-us-east-2.pooler.supabase.com:6543/postgres"
      }
    }
  }
}

run "verify_oidc_botid_four_waf_rules_origin_lock_and_supabase" {
  command = apply

  variables {
    vercel_team                    = "mock-team"
    supabase_organization_id       = "mock-org"
    supabase_database_password     = "mock-db-password"
    cimip_api_origin               = "https://api.demo.baileymjones.com"
    cimip_origin_secret_wo         = "0123456789abcdef0123456789abcdef"
    cimip_origin_secret_wo_version = 1
  }

  # 1. Cloudflare DNS stays DNS-only (grey cloud) so Cloudflare never buffers SSE.
  assert {
    condition     = cloudflare_dns_record.demo.proxied == false && cloudflare_dns_record.demo.type == "CNAME" && cloudflare_dns_record.demo.name == "demo.baileymjones.com"
    error_message = "demo.baileymjones.com must be a DNS-only (proxied = false) CNAME to Vercel."
  }

  # 2. Vercel OIDC federation, cle1 region, and staged-until-promoted production domains are configured.
  assert {
    condition     = vercel_project.this.oidc_token_config.issuer_mode == "team" && contains(vercel_project.this.resource_config.function_default_regions, "cle1") && vercel_project.this.auto_assign_custom_domains == false
    error_message = "Vercel project must enable OIDC federation (issuer_mode = team), target cle1, and set auto_assign_custom_domains = false."
  }

  # 3. Vercel Pro BotID Deep Analysis and all 5 exact rate-limit WAF rules (5 [session|wake], 10, 20 [POST + PATCH], 120 writes, 600 reads) are active.
  assert {
    condition     = vercel_firewall_config.this.enabled == true && vercel_firewall_config.this.bot_id_enabled == true && length(vercel_firewall_config.this.rules.rule) == 5 && vercel_firewall_config.this.rules.rule[0].action.rate_limit.limit == 5 && vercel_firewall_config.this.rules.rule[0].condition_group[0].conditions[0].value == "^/cimip/api/demo/(session|wake)$" && vercel_firewall_config.this.rules.rule[1].action.rate_limit.limit == 10 && vercel_firewall_config.this.rules.rule[2].action.rate_limit.limit == 20 && length(vercel_firewall_config.this.rules.rule[2].condition_group) == 2 && vercel_firewall_config.this.rules.rule[3].action.rate_limit.limit == 120 && vercel_firewall_config.this.rules.rule[4].action.rate_limit.limit == 600 && vercel_firewall_config.this.rules.rule[4].condition_group[0].conditions[1].op == "inc"
    error_message = "Vercel firewall must enable BotID and the 5 exact rate-limit rules (5 session|wake, 10, 20 POST+PATCH, 120 writes, 600 GET/HEAD reads / 60s)."
  }

  # 4. Origin-lock secret and HTTPS API origin target every serving environment.
  assert {
    condition     = length(vercel_project_environment_variable.cimip_origin_secret) == 1 && vercel_project_environment_variable.cimip_origin_secret[0].sensitive == true && length(vercel_project_environment_variable.cimip_origin_secret[0].target) == 3 && length(vercel_project_environment_variable.cimip_api_origin[0].target) == 3
    error_message = "CIMIP_ORIGIN_SECRET and CIMIP_API_ORIGIN must target production, preview, and development."
  }

  # 5. Supabase runs in us-east-2 and exposes the port-5432 session-mode pooler URL without sslmode params.
  assert {
    condition     = supabase_project.cimip_demo.region == "us-east-2" && strcontains(output.supabase_session_pooler_url, ":5432/") && !strcontains(output.supabase_session_pooler_url, "sslmode")
    error_message = "Supabase must deploy in us-east-2 and output the port-5432 session-mode pooler URL with no sslmode parameter."
  }
}

run "reject_wildcard_or_short_origin_secret" {
  command = plan

  variables {
    vercel_team                    = "mock-team"
    supabase_organization_id       = "mock-org"
    supabase_database_password     = "mock-db-password"
    cimip_origin_secret_wo         = "bad*secret?with-wildcards-1234567890"
    cimip_origin_secret_wo_version = 1
  }

  expect_failures = [
    var.cimip_origin_secret_wo,
  ]
}
