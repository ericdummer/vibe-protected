# S3 backend. The state key is injected at init time so the same config works for
# every environment:
#
#   terraform init -backend-config="key=<environment>/terraform.tfstate"
#
# The bucket and DynamoDB table were created by bootstrap-aws/create-vpc.sh.
terraform {
  backend "s3" {
    bucket         = "startup-tfstate-490004643609"
    region         = "us-west-2"
    dynamodb_table = "startup-tfstate-lock"
    encrypt        = true
  }
}
