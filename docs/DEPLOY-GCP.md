# Deploy on Google Cloud (Cloud Run + Neon)

Two Cloud Run services (`ubc-api`, `ubc-web`) built from the repo Dockerfiles, PostgreSQL on [Neon](https://neon.tech)
(free tier), secrets in Secret Manager. See ADR-046.

The GCP resources keep the project's first name, `ubc` (services, job, scheduler, image repository): a rename
in this file or in `ci.yml` alone would deploy to new, empty services.

## One-time setup

```sh
gcloud auth login                       # personal Google account
export PROJECT=meeple-marshal-<suffix> REGION=europe-west1
gcloud projects create $PROJECT
gcloud billing accounts list
gcloud billing projects link $PROJECT --billing-account=<ACCOUNT_ID>
gcloud config set project $PROJECT
gcloud config set run/region $REGION
gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com compute.googleapis.com
# The web reaches the internal-only API through the VPC (Direct VPC egress): Google APIs must be reachable from it
gcloud compute networks subnets update default --region $REGION --enable-private-ip-google-access
gcloud artifacts repositories create ubc --repository-format=docker --location=$REGION
gcloud auth configure-docker $REGION-docker.pkg.dev

# Secrets (DATABASE_URL = the Neon connection string, with ?sslmode=require)
printf '%s' 'postgres://…'  | gcloud secrets create DATABASE_URL --data-file=-
printf '%s' '<bgg token>'   | gcloud secrets create BGG_API_TOKEN --data-file=-
printf '%s' 'smtps://…'     | gcloud secrets create SMTP_URL --data-file=-
SA=$(gcloud projects describe $PROJECT --format='value(projectNumber)')-compute@developer.gserviceaccount.com
for s in DATABASE_URL BGG_API_TOKEN SMTP_URL; do
  gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor
done

# Tables, from the host, against Neon
DATABASE_URL='postgres://…' pnpm db:push
```

Data migrations live in [apps/api/migrations/](../apps/api/migrations/): on an existing database, run the new ones
(file name order) with `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f <file>` **before** `pnpm db:push`, which would
otherwise drop the old tables with their data.

## Deploy (first time and every release)

```sh
export PROJECT=$(gcloud config get project) REGION=europe-west1
IMG=$REGION-docker.pkg.dev/$PROJECT/ubc
TAG=$(git rev-parse --short HEAD)

# Cloud Run runs amd64 (needed on Apple Silicon)
docker buildx build --platform linux/amd64 -f apps/api/Dockerfile -t $IMG/api:$TAG --push .
docker buildx build --platform linux/amd64 -f apps/web/Dockerfile -t $IMG/web:$TAG --push .

gcloud run deploy ubc-api --image $IMG/api:$TAG --allow-unauthenticated --ingress internal --max-instances 1 \
  --set-secrets DATABASE_URL=DATABASE_URL:latest,BGG_API_TOKEN=BGG_API_TOKEN:latest,SMTP_URL=SMTP_URL:latest
API_URL=$(gcloud run services describe ubc-api --format='value(status.url)')

gcloud run deploy ubc-web --image $IMG/web:$TAG --allow-unauthenticated \
  --network default --subnet default --vpc-egress all-traffic \
  --set-env-vars API_URL=$API_URL,ADDRESS_HEADER=x-forwarded-for,XFF_DEPTH=1
WEB_URL=$(gcloud run services describe ubc-web --format='value(status.url)')

# Once the web URL is known (or a custom domain); the delimiter ^|^ keeps the commas of MAIL_FROM / ADMIN_EMAILS
gcloud run services update ubc-web --update-env-vars ORIGIN=$WEB_URL
gcloud run services update ubc-api --update-env-vars "^|^WEB_URL=$WEB_URL|TRUST_PROXY=2|MAIL_FROM=MeepleMarshal <no-reply@example.org>|ADMIN_EMAILS=you@example.org"
```

Both services scale to zero (cold start of a few seconds on the first request).

- `--ingress internal` on the API: only the web (through its VPC egress) reaches it. A public API would let anyone send
  their own `X-Forwarded-For` and dodge the sign-in link limit per client IP. Check: `curl $API_URL/api/health` from
  your machine must fail (404), and `/api/health` through the web must answer.
- `--max-instances 1` on the API: the sign-in throttles, the BGG request queue and the BGG import jobs live in the
  process memory. A second instance would double the limits and lose the import a poll does not find.
- `TRUST_PROXY=2`: the API is behind the web relay and a Google front end. Check the client IP in the API logs after a
  sign-in request: it must be your own address, not a Google or VPC one (else change the hop count).

## Popularity compaction (daily job)

A Cloud Run job runs `node dist/compact-popularity.js` (the `pnpm db:compact-popularity` script, already built in the
API image) and Cloud Scheduler starts it every night. The `deploy` job keeps its image on the released API image.

```sh
export PROJECT=$(gcloud config get project) REGION=europe-west1
SA=$(gcloud projects describe $PROJECT --format='value(projectNumber)')-compute@developer.gserviceaccount.com
IMG=$(gcloud run services describe ubc-api --format='value(spec.template.spec.containers[0].image)')
gcloud services enable cloudscheduler.googleapis.com

gcloud run jobs create ubc-compact-popularity --image $IMG --command node --args dist/compact-popularity.js \
  --set-secrets DATABASE_URL=DATABASE_URL:latest --max-retries 1 --task-timeout 5m
gcloud run jobs execute ubc-compact-popularity --wait   # first run, check the logs

gcloud run jobs add-iam-policy-binding ubc-compact-popularity --member=serviceAccount:$SA --role=roles/run.invoker
gcloud scheduler jobs create http ubc-compact-popularity --location $REGION --schedule '0 4 * * *' --time-zone Etc/UTC \
  --uri "https://run.googleapis.com/v2/projects/$PROJECT/locations/$REGION/jobs/ubc-compact-popularity:run" \
  --http-method POST --oauth-service-account-email $SA
```

## Continuous deployment (GitHub Actions)

Publishing a GitHub release runs the `deploy` job of [.github/workflows/ci.yml](../.github/workflows/ci.yml) once
`check` passes on the release tag: it builds both images (tag = commit SHA), deploys them, points the compaction job at the new API image and curls `/api/health` through the web. Env vars and
secrets are not touched by the job: change them with `gcloud run services update`.

GitHub authenticates without a key (Workload Identity Federation). One-time setup, already done:

```sh
P=ultimate-boardgame-companion; N=668263222628; REPO=kevcordier/Meeple-Marshal
SA=github-deploy@$P.iam.gserviceaccount.com
gcloud services enable iamcredentials.googleapis.com sts.googleapis.com
gcloud iam service-accounts create github-deploy
gcloud projects add-iam-policy-binding $P --member=serviceAccount:$SA --role=roles/run.developer
gcloud projects add-iam-policy-binding $P --member=serviceAccount:$SA --role=roles/artifactregistry.writer
gcloud iam service-accounts add-iam-policy-binding $N-compute@developer.gserviceaccount.com \
  --member=serviceAccount:$SA --role=roles/iam.serviceAccountUser
gcloud iam workload-identity-pools create github --location=global
gcloud iam workload-identity-pools providers create-oidc github --location=global --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping=google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref \
  --attribute-condition="assertion.repository=='$REPO' && assertion.event_name=='release' && assertion.ref.startsWith('refs/tags/')"
gcloud iam service-accounts add-iam-policy-binding $SA --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"
```
