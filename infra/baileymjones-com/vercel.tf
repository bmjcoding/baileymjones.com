resource "vercel_project" "this" {
  name             = "baileymjones-com"
  framework        = "vite"
  root_directory   = "web"
  install_command  = "npm ci --ignore-scripts"
  build_command    = "npm run build"
  output_directory = "dist"
  node_version     = "24.x"

  git_repository = {
    type              = "github"
    repo              = var.github_repository
    production_branch = "main"
  }
}

resource "vercel_project_domain" "apex" {
  project_id = vercel_project.this.id
  domain     = var.domain
}

resource "vercel_project_domain" "www" {
  project_id           = vercel_project.this.id
  domain               = "www.${var.domain}"
  redirect             = var.domain
  redirect_status_code = 308
}
