# Terraform Rails Infrastructure

Provision a complete, production-shaped Rails infrastructure on AWS with
Terraform — VPC with public/private subnets, RDS PostgreSQL, ElastiCache
Redis, S3, an autoscaling app tier behind an Application Load Balancer,
and least-privilege security groups — with remote state in S3 and
DynamoDB locking, plus an Ansible playbook to configure the app servers.

Everything is verified against **LocalStack** (a local AWS emulator), so
`terraform plan` runs offline with no real cloud account and no cost. The
real-cloud `apply` and the Ansible run against live EC2 are the
AI-reviewed milestones.

## What you build

| File | Resources |
|---|---|
| `terraform/network.tf` | VPC, public + private subnets (2 AZs), internet gateway, NAT gateway, route tables |
| `terraform/security.tf` | ALB / app / data security groups (least privilege, referenced by id) |
| `terraform/data_stores.tf` | RDS PostgreSQL (multi-AZ, private, encrypted), ElastiCache Redis, S3 assets bucket |
| `terraform/compute.tf` | Launch template + autoscaling group, ALB, target group, listener |
| `terraform/outputs.tf` | VPC id, ALB DNS, RDS + Redis endpoints, bucket name |
| `ansible/site.yml` | Configure the app server: runtime, deploy user, Puma systemd unit, log rotation |

The provider and backend (`terraform/versions.tf`, `terraform/providers.tf`)
are already wired to LocalStack — the comments show exactly which lines to
delete for real AWS.

## Getting started

You need **Docker**, **Terraform 1.6+**, **Node 22+**, and the **AWS CLI**.

```bash
# 1. Start LocalStack
docker run -d --name localstack -p 4566:4566 \
  -e SERVICES=s3,dynamodb,ec2,iam,sts localstack/localstack:3.8

# 2. Create the state backend (S3 bucket + DynamoDB lock table)
AWS_ENDPOINT_URL=http://localhost:4566 bash scripts/bootstrap-backend.sh

# 3. Grade your work
AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1 \
  node scripts/grade.mjs
```

The grader runs `terraform fmt -check`, `init`, `validate`, and `plan`,
then inspects the plan JSON for every required resource. Work through the
`terraform/*.tf` files until all checks are green.

> If `AWS_PROFILE` is set in your shell, unset it first — Terraform will
> otherwise try to load that profile instead of the test credentials.

## The real-cloud half (AI-reviewed)

Two milestones the grader can't check — write them up:

- **`apply` to real AWS.** Delete the LocalStack endpoint blocks, point the
  backend at a real S3 bucket, and describe the plan/apply, the cost
  estimate, and how you'd tear it down.
- **Ansible against live EC2.** Fill `ansible/inventory.ini` from the
  Terraform outputs and run `ansible-playbook -i inventory.ini site.yml`.
  Document the run and how you verified the app came up.

## Tips

- Reference security groups by id (`security_groups = [aws_security_group.app.id]`),
  never by opening a CIDR range to the data tier.
- Put RDS and ElastiCache in the **private** subnets; only the ALB lives in
  public subnets.
- `map_public_ip_on_launch = true` is what marks a subnet public — the
  grader keys on it.
- Keep `terraform fmt` clean as you go (`terraform fmt -recursive`).
