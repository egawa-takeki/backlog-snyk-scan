variable "aws_region" {
  description = "AWS region to deploy resources"
  type        = string
  default     = "ap-northeast-1"
}

variable "project_name" {
  description = "Project name to be used as a prefix for resources"
  type        = string
  default     = "snyk-cicd-test"
}

variable "environment" {
  description = "Environment name (dev, staging, prod)"
  type        = string
  default     = "dev"
}

variable "git_repo_url" {
  description = "Backlog Git repository URL for cloning (SSH format)"
  type        = string
  default     = "git@your-space.backlog.jp:/YOUR_PROJECT/repository.git"
}

variable "log_retention_days" {
  description = "CloudWatch Logs retention period in days"
  type        = number
  default     = 7
}

variable "snyk_api_token_placeholder" {
  description = "Placeholder for Snyk API token (update manually in Parameter Store)"
  type        = string
  default     = "CHANGE_ME_AFTER_TERRAFORM_APPLY"
  sensitive   = true
}

variable "backlog_git_ssh_key_placeholder" {
  description = "Placeholder for Backlog Git SSH private key (update manually in Parameter Store)"
  type        = string
  default     = "CHANGE_ME_AFTER_TERRAFORM_APPLY"
  sensitive   = true
}

variable "snyk_org_id" {
  description = "Snyk organization ID (found in Snyk Web UI settings)"
  type        = string
  default     = ""
}
