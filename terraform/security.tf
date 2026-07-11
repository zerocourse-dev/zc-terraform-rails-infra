# Task: least-privilege security groups.
#
# At least three: the ALB (open to the internet on 80/443), the app tier
# (accepts traffic only from the ALB), and the data tier (PostgreSQL 5432
# and Redis 6379, only from the app tier). Reference security groups by id
# rather than opening CIDR ranges.
#
# Write your aws_security_group resources below.
