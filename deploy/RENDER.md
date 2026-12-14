# Deploying on Render (no Eureka, no Kubernetes)

Set `SPRING_PROFILES_ACTIVE=render` on every Spring service. That profile turns the Eureka client off completely, and
the gateway routes with the `*_SERVICE_URI` variables instead of `lb://` (Eureka) lookups.

## What to create
| Render resource | Type | Root dir (Dockerfile) | `PORT` env |
|---|---|---|---|
| `api-gateway` (already `socialmedia-y4jq`) | Web Service | `APIGateway` | leave unset (Render sets it) |
| `user-service` | Private Service | `userService` | `9020` |
| `posts-service` | Private Service | `postsService` | `9010` |
| `connections-service` | Private Service | `ConnectionsService` | `9030` |
| `notification-service` | Private Service | `notification-service` | `9040` |
| `uploader-service` | Private Service | `uploader-service` | `9050` |
| Postgres | Render PostgreSQL | - | - |
| Kafka | **external** (Upstash / Confluent Cloud / Redpanda Serverless) - Render has no Kafka | - | - |
| Neo4j | AuraDB (existing) | - | - |

`DiscoverServer` is **not** deployed. One Postgres database can back user/posts/notification (their tables are `users`, `post`,
`post_like`, `notification` - no clashes).

## Env vars
Every backend service: `SPRING_PROFILES_ACTIVE=render`, `PORT=<above>`, `JAVA_TOOL_OPTIONS=-Xms64m -Xmx256m -XX:MaxMetaspaceSize=128m` (fits 512 MB instances).

- **user-service / posts-service / notification-service:** `DB_SERVER=<Render internal host>`, `DB_NAME=<db>`, `DB_USERNAME`, `DB_PASSWORD`.
- **user-service:** `JWT_SECRET_KEY` (identical to the gateway's).
- **posts-service:** `CONNECTIONS_SERVICE_URI=http://connections-service:9030`, `UPLOADER_SERVICE_URI=http://uploader-service:9050`.
- **connections-service:** `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD`, `NEO4J_DATABASE`.
- **uploader-service:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- **user / posts / connections / notification (Kafka):** `KAFKA_BOOTSTRAP_SERVERS=<host:port>` and, for SASL providers,
  `SPRING_KAFKA_PROPERTIES_SECURITY_PROTOCOL=SASL_SSL`, `SPRING_KAFKA_PROPERTIES_SASL_MECHANISM=PLAIN` (or `SCRAM-SHA-256`),
  `SPRING_KAFKA_PROPERTIES_SASL_JAAS_CONFIG=org.apache.kafka.common.security.plain.PlainLoginModule required username="..." password="...";`.
  Create topics `user_created_topic`, `post_created_topic`, `post_liked_topic` if the provider disallows auto-creation.

### api-gateway
```
SPRING_PROFILES_ACTIVE=render
JWT_SECRET_KEY=<same value as user-service>
CORS_ALLOWED_ORIGINS=https://socialmedia-wine-one.vercel.app
USER_SERVICE_URI=http://user-service:9020
POSTS_SERVICE_URI=http://posts-service:9010
CONNECTIONS_SERVICE_URI=http://connections-service:9030
NOTIFICATIONS_SERVICE_URI=http://notification-service:9040
UPLOADS_SERVICE_URI=http://uploader-service:9050
JAVA_TOOL_OPTIONS=-Xms64m -Xmx256m -XX:MaxMetaspaceSize=128m
```
Health check path: `/actuator/health`. Vercel: `VITE_API_BASE=https://socialmedia-y4jq.onrender.com/api/v1`.

Free-tier alternative (public web services, spin down after 15 min): skip `PORT`, and use each service's public URL
(`https://<name>.onrender.com`) in the `*_SERVICE_URI` values. Downstream services then become publicly reachable and trust `X-User-Id`,
so use Private Services for anything real.
