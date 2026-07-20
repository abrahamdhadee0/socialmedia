# loop

A LinkedIn-style social network built from Spring Boot microservices behind a single API gateway.

## Planned services

| Service | Port | Role |
|---|---|---|
| DiscoverServer | 8761 | Eureka service registry |
| APIGateway | 8080 | Routing, JWT authentication |
| userService | 9020 | Signup / login |
| postsService | 9010 | Posts, feed, likes |
| ConnectionsService | 9030 | Social graph |
| notification-service | 9040 | Alerts from Kafka events |
| uploader-service | 9050 | Image uploads |
