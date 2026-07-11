# Task: the network layer.
#
# Build a VPC with public and private subnets across at least two AZs, an
# internet gateway for the public tier, and a NAT gateway so private
# instances can reach the internet. Wire up the route tables.
#
# The grader checks the plan for: aws_vpc, >= 2 public subnets
# (map_public_ip_on_launch = true), >= 2 private subnets, an
# aws_internet_gateway, and an aws_nat_gateway.
#
# Write your resources below.
