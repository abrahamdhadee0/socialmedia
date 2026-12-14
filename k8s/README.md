# Kubernetes deployment

Images: one per folder, built from its `Dockerfile` and pushed to the single Docker Hub repo `abrahamdhadee07/socialmed`,
one tag per service (`discover-server`, `api-gateway`, `user-service`, `posts-service`, `connections-service`,
`notification-service`, `uploader-service`, `frontend`). Every Deployment pulls `abrahamdhadee07/socialmed:<service-name>`.
In Harness, use that repo as the artifact source and set the tag per service (or override `image:` with `<+artifact.image>`).

Build and push one (example):
`docker build -t abrahamdhadee07/socialmed:user-service userService; docker push abrahamdhadee07/socialmed:user-service`

> Everything in this folder is rendered by Harness. Keep templates, placeholder Secrets and real credentials out of it.

## Apply order
0. `00-namespace.yaml` creates the `socialmedia` namespace (Harness applies Namespaces first)
1. `app-secrets` in that namespace - NOT part of this folder, so Harness never deploys placeholder values. Template: `deploy/app-secrets.example.yml`; create the real one before deploying:
   `kubectl create namespace socialmedia` (if it does not exist yet), then `kubectl -n socialmedia create secret generic app-secrets --from-literal=...`
2. Infra: `postgres.yml`, `kafka.yml`
3. `discover-server.yml`
4. Core: `user-service.yml`, `posts-service.yml`, `connections-service.yml`, `notification-service.yml`, `uploader-service.yml`
5. `api-gateway.yml`, then `frontend.yml` (LoadBalancer, port 80 - the public entry point; nginx proxies `/api/` to the gateway)

| Workload | Port | Needs from `app-secrets` |
|---|---|---|
| discover-server | 8761 | - |
| api-gateway | 8080 | JWT_SECRET_KEY |
| user-service | 9020 | DB_PASSWORD, JWT_SECRET_KEY |
| posts-service | 9010 | DB_PASSWORD |
| connections-service | 9030 | NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD, NEO4J_DATABASE |
| notification-service | 9040 | DB_PASSWORD |
| uploader-service | 9050 | CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET |
| postgres (userDB, postsDB, notificationDB) | 5432 | DB_PASSWORD |
| kafka (single node) | 9092 | - |

Neo4j is AuraDB (external), so there is no Neo4j workload. Sizing: JVM heap is capped at 384Mi (`JAVA_TOOL_OPTIONS`), container limit 640Mi;
the whole stack needs roughly 4 GB of allocatable node memory.
