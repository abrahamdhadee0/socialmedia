# syntax=docker/dockerfile:1
# ---- Stage 1: build the fat jar
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
# -Djib.skip: the jib plugin is bound to `package` for pushing images from a dev machine; not needed here
RUN mvn -B clean package -DskipTests -Djib.skip=true

# ---- Stage 2: slim runtime
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /build/target/*.jar app.jar
USER app
# Keeps 7 JVMs comfortably inside a small cluster (container limit is 640Mi)
ENV JAVA_TOOL_OPTIONS="-Xms128m -Xmx384m"
EXPOSE 8761
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
