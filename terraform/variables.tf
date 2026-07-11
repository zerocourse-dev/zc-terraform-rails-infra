variable "aws_region" {
  description = "AWS region for all resources."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project name, used for tagging and resource names."
  type        = string
  default     = "zc-rails"
}

variable "environment" {
  description = "Deployment environment (e.g. production, staging)."
  type        = string
  default     = "production"
}

variable "localstack_endpoint" {
  description = "LocalStack endpoint. Set empty for real AWS (providers.tf endpoints then no-op)."
  type        = string
  default     = "http://localhost:4566"
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC."
  type        = string
  default     = "10.0.0.0/16"
}

variable "azs" {
  description = "Availability zones to spread subnets across."
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]
}

variable "db_instance_class" {
  description = "RDS instance class."
  type        = string
  default     = "db.t3.micro"
}

variable "db_password" {
  description = "Master password for RDS PostgreSQL."
  type        = string
  default     = "changeme-in-production"
  sensitive   = true
}

variable "app_instance_type" {
  description = "EC2 instance type for the Rails app servers."
  type        = string
  default     = "t3.small"
}
