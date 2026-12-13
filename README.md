# loop — a LinkedIn-style social network on Spring Boot microservices

A professional-network backend built as independent Spring Boot services behind a single gateway, with a matte-black, editorial React frontend.

```
 React (Vite)  ──►  API Gateway :8080  ──►  user · posts · connections · notification · uploader
                         │  (JWT check, X-User-Id)          │
                         └──── Eureka :8761 ◄───────────────┘        Kafka :9092 (events)
```

## Services

| Service | Port | Context path | Storage | Role |
|---|---|---|---|---|
| `DiscoverServer` | 8761 | – | – | Eureka service registry |
| `APIGateway` | 8080 | `/api/v1/**` | – | Spring Cloud Gateway, JWT authentication filter, CORS |
| `userService` | 9020 | `/users` | PostgreSQL `userDB` | Signup / login, issues JWTs |
| `postsService` | 9010 | `/posts` | PostgreSQL `postsDB` | Posts, feed, likes; publishes Kafka events |
| `ConnectionsService` | 9030 | `/connections` | Neo4j | Social graph: discover, request, accept, reject |
| `notification-service` | 9040 | `/notifications` | PostgreSQL `notificationDB` | Consumes Kafka events, serves alerts |
| `uploader-service` | 9050 | `/uploads` | Cloudinary | Image uploads |

**Kafka topics:** `user_created_topic` (user → connections), `post_created_topic` and `post_liked_topic` (posts → notifications).

## Frontend

`frontend/` — React, TypeScript, Tailwind CSS v4. Floating pill dock, 3D feed and profile cards, hover-members connection strip, distraction-free composer, network discovery and requests. Vite proxies `/api` to the gateway.

## Run locally

Prerequisites: JDK 21, Node 20+, PostgreSQL with `userDB`, `postsDB`, `notificationDB`, a Neo4j database (e.g. AuraDB), Docker (for Kafka).

```powershell
copy .env.example .env      # fill in the values
. .\load-env.ps1            # exports .env into this shell (repeat per terminal)
docker compose up -d        # Kafka on localhost:9092
```

Start in this order, each from its folder with `.\mvnw.cmd spring-boot:run`:
`DiscoverServer` → `userService` → `uploader-service` → `postsService`, `ConnectionsService`, `notification-service` → `APIGateway`.

```powershell
cd frontend; npm install; npm run dev    # http://localhost:5173
```

## Configuration

All secrets come from environment variables (see `.env.example`): `JWT_SECRET_KEY` (shared by gateway and userService), `DB_USERNAME` / `DB_PASSWORD`, `NEO4J_*`, `CLOUDINARY_*`. Nothing sensitive is committed. `k8s/` holds Kubernetes manifests (images, Postgres, Neo4j, Kafka, ingress) that read credentials from Secrets — see `k8s/secrets.example.yml`.
