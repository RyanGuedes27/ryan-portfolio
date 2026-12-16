#!/usr/bin/env bash
# Publica o portfólio: infraestrutura (CloudFormation) e arquivos do site (S3 + CloudFront).
# Requer AWS CLI v2 autenticada (ex.: `aws login`) na conta dona da zona do wrgdev.com.
set -euo pipefail

STACK="${STACK:-ryan-portfolio}"
ZONE="${ZONE:-wrgdev.com}"
DOMAIN="${DOMAIN:-ryan.$ZONE}"
REGION="us-east-1" # o certificado do CloudFront precisa estar em us-east-1
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export AWS_REGION="$REGION"

step() { printf '\n\033[1m› %s\033[0m\n' "$*"; }
output() {
  aws cloudformation describe-stacks --stack-name "$STACK" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

step "Conta AWS"
aws sts get-caller-identity --query Arn --output text

step "Zona DNS de $ZONE"
ZONE_ID="$(aws route53 list-hosted-zones-by-name --dns-name "$ZONE" \
  --query "HostedZones[?Name=='${ZONE}.'] | [0].Id" --output text)"
ZONE_ID="${ZONE_ID##*/}"
if [[ -z "$ZONE_ID" || "$ZONE_ID" == "None" ]]; then
  echo "Zona de $ZONE não encontrada nesta conta." >&2
  exit 1
fi
echo "$ZONE_ID"

step "Infraestrutura de $DOMAIN (CloudFormation, pode levar ~10 min na primeira vez)"
aws cloudformation deploy \
  --stack-name "$STACK" \
  --template-file "$ROOT/infra/template.yaml" \
  --parameter-overrides "DomainName=$DOMAIN" "HostedZoneId=$ZONE_ID" \
  --no-fail-on-empty-changeset

step "Site (S3 + CloudFront)"
BUCKET="$(output SiteBucketName)"
# Os nomes dos arquivos não têm hash: imagens e fontes ficam 1 dia no cache do navegador,
# HTML, CSS e JS são revalidados a cada visita.
aws s3 sync "$ROOT/site/assets" "s3://$BUCKET/assets" --exclude ".DS_Store" \
  --cache-control "public,max-age=86400" --delete --only-show-errors
aws s3 sync "$ROOT/site" "s3://$BUCKET" --exclude "assets/*" --exclude ".DS_Store" \
  --cache-control "no-cache" --delete --only-show-errors
aws cloudfront create-invalidation --distribution-id "$(output DistributionId)" --paths "/*" \
  --query Invalidation.Id --output text

step "Pronto: $(output SiteUrl)"
