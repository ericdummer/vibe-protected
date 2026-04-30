aws_region   = "us-west-2"
project_name = "startup"
environment  = "stage"

vpc_id             = "vpc-005af5180b17d169c"
public_subnet_ids  = ["subnet-0a4f2034586362538", "subnet-03c2dc3ac51d73710"]
private_subnet_ids = ["subnet-04cda0833332c6885", "subnet-0e834d0fc8af94c3f"]
db_subnet_ids      = ["subnet-04cda0833332c6885", "subnet-0e834d0fc8af94c3f"]

container_registry_type  = "ecr"
ecr_force_delete         = true
ecr_image_tag_mutability = "IMMUTABLE"

ecs_launch_type      = "EC2"
ec2_market_type      = "spot"
ec2_instance_type    = "t3.small"
ec2_desired_capacity = 1
ec2_min_size         = 1
ec2_max_size         = 2

ecs_service_desired_count = 1
ecs_service_min_capacity  = 1
ecs_service_max_capacity  = 3

db_use_iam_auth                   = false
db_publicly_accessible            = false
db_instance_class                 = "db.t4g.micro"
db_allocated_storage              = 20
db_max_allocated_storage          = 100
db_backup_retention_period        = 1
db_multi_az                       = false
db_deletion_protection            = false
db_skip_final_snapshot            = true
db_performance_insights_enabled   = false
db_secret_recovery_window_in_days = 0

enable_container_insights        = false
enable_waf                       = false
cloudwatch_log_retention_in_days = 7
allowed_ingress_cidrs            = ["0.0.0.0/0"]

acm_certificate_arn = "arn:aws:acm:us-west-2:490004643609:certificate/6bb56df2-33b3-4c17-822a-48c2efb5c386"
domain_name         = "stage.dummer.us"
cloudflare_zone_id  = "6e34da5c5a5093f36de73cdc55b9ba1b"

app_environment = {
  APP_NAME = "startup"
  DEBUG    = "true"
}
