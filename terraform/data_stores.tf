# Task: the managed data stores, all in the private subnets.
#
#   * RDS PostgreSQL (aws_db_instance) — multi-AZ, encrypted, NOT publicly
#     accessible, in a db subnet group over the private subnets
#   * ElastiCache Redis (aws_elasticache_cluster)
#   * An S3 bucket for assets (aws_s3_bucket), with public access blocked
#
# Write your resources below.
