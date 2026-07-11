# Task: the app tier and its load balancer.
#
#   * A launch template + autoscaling group of Rails servers in the private
#     subnets (aws_launch_template + aws_autoscaling_group), OR aws_instance
#   * An Application Load Balancer (aws_lb) in the public subnets, with a
#     target group and listener forwarding to the app
#
# Write your resources below.
