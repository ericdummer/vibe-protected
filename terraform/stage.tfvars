aws_region   = "us-west-2"
project_name = "startup"
environment  = "stage"

# Fill in after running bootstrap-aws/create-vpc.sh for the stage VPC.
vpc_id             = ""
public_subnet_ids  = []
private_subnet_ids = []
db_subnet_ids      = []

container_registry_type = "ecr"
ecr_force_delete        = false

ecs_launch_type      = "EC2"
ec2_market_type      = "on-demand"
ec2_instance_type    = "t3.small"
ec2_desired_capacity = 1
ec2_min_size         = 1
ec2_max_size         = 3

ecs_service_desired_count = 1
ecs_service_min_capacity  = 1
ecs_service_max_capacity  = 3

db_use_iam_auth                   = false
db_publicly_accessible            = false
db_instance_class                 = "db.t4g.small"
db_allocated_storage              = 20
db_max_allocated_storage          = 100
db_backup_retention_period        = 7
db_multi_az                       = true
db_deletion_protection            = true
db_skip_final_snapshot            = false
db_secret_recovery_window_in_days = 7
db_performance_insights_enabled   = true

enable_container_insights        = true
enable_waf                       = true
cloudwatch_log_retention_in_days = 30
allowed_ingress_cidrs             = ["0.0.0.0/0"]

app_environment = {
  APP_NAME = "startup"
  DEBUG    = "false"
}
