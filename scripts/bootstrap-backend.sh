#!/usr/bin/env bash
# Creates the Terraform remote-state backend in LocalStack: an S3 bucket
# for the state file and a DynamoDB table for state locking. Idempotent.
# Run once before `terraform init`.
#
#   AWS_ENDPOINT_URL=http://localhost:4566 scripts/bootstrap-backend.sh
set -euo pipefail

ENDPOINT="${AWS_ENDPOINT_URL:-http://localhost:4566}"
BUCKET="${TF_STATE_BUCKET:-zc-rails-tfstate}"
TABLE="${TF_LOCK_TABLE:-zc-rails-tf-locks}"
REGION="${AWS_REGION:-us-east-1}"

export AWS_ACCESS_KEY_ID="${AWS_ACCESS_KEY_ID:-test}"
export AWS_SECRET_ACCESS_KEY="${AWS_SECRET_ACCESS_KEY:-test}"
export AWS_DEFAULT_REGION="$REGION"

aws --endpoint-url "$ENDPOINT" s3api create-bucket --bucket "$BUCKET" \
  --region "$REGION" 2>/dev/null || true

aws --endpoint-url "$ENDPOINT" dynamodb create-table \
  --table-name "$TABLE" \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region "$REGION" 2>/dev/null || true

echo "Backend ready: s3://$BUCKET, dynamodb table $TABLE (endpoint $ENDPOINT)"
