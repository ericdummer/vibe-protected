aws_region   = "us-west-2"
project_name = "startup"
environment  = "stage"

vpc_id             = "vpc-005af5180b17d169c"
public_subnet_ids  = ["subnet-0a4f2034586362538", "subnet-03c2dc3ac51d73710"]
private_subnet_ids = ["subnet-04cda0833332c6885", "subnet-0e834d0fc8af94c3f"]
db_subnet_ids      = ["subnet-04cda0833332c6885", "subnet-0e834d0fc8af94c3f"]

container_registry_type = "ecr"
ecr_force_delete        = true
container_image_tag     = "latest"

ecs_launch_type      = "EC2"
ec2_market_type      = "spot"
ec2_instance_type    = "t3.small"
ec2_desired_capacity = 1
ec2_min_size         = 1
ec2_max_size         = 2

ecs_service_desired_count = 1
ecs_service_min_capacity  = 1
ecs_service_max_capacity  = 3

db_use_iam_auth                  = false
db_publicly_accessible           = false
db_instance_class                = "db.t4g.micro"
db_allocated_storage             = 20
db_max_allocated_storage         = 100
db_backup_retention_period       = 1
db_multi_az                      = false
db_deletion_protection           = false
db_skip_final_snapshot           = true
db_performance_insights_enabled  = false

enable_container_insights        = false
enable_waf                       = false
cloudwatch_log_retention_in_days = 7
allowed_ingress_cidrs            = ["0.0.0.0/0"]

app_environment = {
  APP_NAME = "startup"
  DEBUG    = "true"
}
