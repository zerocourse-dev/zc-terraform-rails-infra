terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  # Remote state in S3 with DynamoDB locking. In this lab the bucket and
  # lock table live in LocalStack (created by scripts/bootstrap-backend.sh);
  # in production they'd be a real S3 bucket + DynamoDB table. The endpoint
  # overrides below are what point the backend at LocalStack — remove them
  # for real AWS.
  backend "s3" {
    bucket         = "zc-rails-tfstate"
    key            = "rails-infra/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "zc-rails-tf-locks"
    encrypt        = true

    # LocalStack wiring (delete these five lines for real AWS):
    access_key                  = "test"
    secret_key                  = "test"
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_requesting_account_id  = true
    use_path_style              = true
    endpoints = {
      s3       = "http://localhost:4566"
      dynamodb = "http://localhost:4566"
    }
  }
}
