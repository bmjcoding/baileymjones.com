# Vercel Pro BotID Deep Analysis + Edge WAF Rate-Limiting rules (fixes D-C3, D-M3,
# and matches CIMIP demo/infra/README.md § Edge and demo/shared/edge.ts exactly).
# Uses vercel/vercel 5.30.0 attribute syntax for `condition_group` and `action`.
# Note: CIMIP's middleware forwards protected writes ONLY on an explicit BotID
# human verdict, so a firewall bypass rule does not bypass BotID verification.

locals {
  normalized_base_path  = trimsuffix(var.cimip_base_path, "/")
  session_start_regex   = "^${local.normalized_base_path}/api/demo/(session|wake)$"
  control_path_regex    = "^${local.normalized_base_path}${var.control_endpoint_regex}"
  llm_post_path_regex   = "^${local.normalized_base_path}${var.llm_endpoint_regex}"
  llm_patch_path_regex  = "^${local.normalized_base_path}${var.llm_patch_endpoint_regex}"
  all_writes_path_regex = "^${local.normalized_base_path}/api/"

  firewall_rules = [
    {
      name        = "Rate limit demo session start and wake"
      description = "Fixed-window edge throttle (${var.session_start_rate_limit} POSTs / ${var.rate_limit_window_seconds}s per IP) on POST ${local.normalized_base_path}/api/demo/(session|wake)."
      condition_groups = [
        {
          conditions = [
            { type = "path", op = "re", value = local.session_start_regex, values = null },
            { type = "method", op = "eq", value = "POST", values = null },
          ]
        }
      ]
      limit = var.session_start_rate_limit
    },
    {
      name        = "Rate limit demo reset, scenario switch, and Kill Switch"
      description = "Fixed-window edge throttle (${var.control_rate_limit} POSTs / ${var.rate_limit_window_seconds}s per IP) on demo control actions."
      condition_groups = [
        {
          conditions = [
            { type = "path", op = "re", value = local.control_path_regex, values = null },
            { type = "method", op = "eq", value = "POST", values = null },
          ]
        }
      ]
      limit = var.control_rate_limit
    },
    {
      name        = "Rate limit writes that can make a model call"
      description = "Fixed-window edge throttle (${var.llm_rate_limit} writes / ${var.rate_limit_window_seconds}s per IP) on POST and PATCH model-spending endpoints."
      condition_groups = [
        {
          conditions = [
            { type = "path", op = "re", value = local.llm_post_path_regex, values = null },
            { type = "method", op = "eq", value = "POST", values = null },
          ]
        },
        {
          conditions = [
            { type = "path", op = "re", value = local.llm_patch_path_regex, values = null },
            { type = "method", op = "eq", value = "PATCH", values = null },
          ]
        },
      ]
      limit = var.llm_rate_limit
    },
    {
      name        = "Rate limit every write under /cimip/api/"
      description = "Fixed-window edge throttle (${var.all_writes_rate_limit} writes / ${var.rate_limit_window_seconds}s per IP) for all non-GET/HEAD requests under ${local.normalized_base_path}/api/."
      condition_groups = [
        {
          conditions = [
            { type = "path", op = "re", value = local.all_writes_path_regex, values = null },
            { type = "method", op = "ninc", value = null, values = ["GET", "HEAD"] },
          ]
        }
      ]
      limit = var.all_writes_rate_limit
    },
    {
      name        = "Rate limit every read under /cimip/api/"
      description = "Fixed-window edge throttle (${var.all_reads_rate_limit} GET/HEAD reads / ${var.rate_limit_window_seconds}s per IP) under ${local.normalized_base_path}/api/."
      condition_groups = [
        {
          conditions = [
            { type = "path", op = "re", value = local.all_writes_path_regex, values = null },
            { type = "method", op = "inc", value = null, values = ["GET", "HEAD"] },
          ]
        }
      ]
      limit = var.all_reads_rate_limit
    },
  ]
}

resource "vercel_firewall_config" "this" {
  project_id     = vercel_project.this.id
  enabled        = true
  bot_id_enabled = var.bot_id_enabled

  managed_rulesets {
    bot_protection {
      active = true
      action = var.bot_protection_action
    }
  }

  rules {
    dynamic "rule" {
      for_each = local.firewall_rules
      content {
        name            = rule.value.name
        description     = rule.value.description
        active          = true
        condition_group = rule.value.condition_groups

        action = {
          action = "rate_limit"
          rate_limit = {
            limit  = rule.value.limit
            window = var.rate_limit_window_seconds
            keys   = ["ip"]
            algo   = "fixed_window"
            action = "rate_limit"
          }
        }
      }
    }
  }
}
