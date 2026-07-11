# AWS provider. The endpoint overrides point every service at LocalStack
# so `terraform plan` runs offline against the fake cloud. For real AWS,
# delete the endpoints block and the test credentials — the rest is
# unchanged.
provider "aws" {
  region                      = var.aws_region
  access_key                  = "test"
  secret_key                  = "test"
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true

  default_tags {
    tags = {
      Project     = var.project_name
      Environment = var.environment
      ManagedBy   = "terraform"
    }
  }

  endpoints {
    s3          = var.localstack_endpoint
    ec2         = var.localstack_endpoint
    rds         = var.localstack_endpoint
    elasticache = var.localstack_endpoint
    elb         = var.localstack_endpoint
    elbv2       = var.localstack_endpoint
    iam         = var.localstack_endpoint
    sts         = var.localstack_endpoint
  }
}
