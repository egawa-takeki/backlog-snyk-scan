resource "aws_ssm_parameter" "snyk_api_token" {
  name        = "/${var.project_name}/snyk-api-token"
  description = "Snyk API Token for security scanning"
  type        = "SecureString"
  value       = var.snyk_api_token_placeholder

  tags = {
    Name        = "${var.project_name}-snyk-token"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }

  lifecycle {
    ignore_changes = [value]
  }
}

resource "aws_ssm_parameter" "backlog_git_ssh_key" {
  name        = "/${var.project_name}/backlog-git-ssh-key"
  description = "Backlog Git SSH private key for repository cloning"
  type        = "SecureString"
  value       = var.backlog_git_ssh_key_placeholder

  tags = {
    Name        = "${var.project_name}-git-ssh-key"
    Environment = var.environment
    ManagedBy   = "Terraform"
  }

  lifecycle {
    ignore_changes = [value]
  }
}

