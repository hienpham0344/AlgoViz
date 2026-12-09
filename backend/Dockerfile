# syntax=docker/dockerfile:1

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml ./
RUN sh -c 'for attempt in 1 2 3 4; do \
      mvn -B -ntp \
        -Dmaven.artifact.threads=2 \
        -Daether.connector.basic.threads=2 \
        -Daether.transport.http.retryHandler.count=5 \
        -Dmaven.wagon.http.retryHandler.count=5 \
        dependency:go-offline && exit 0; \
      [ "$attempt" -eq 4 ] && exit 1; \
      echo "Maven dependency:go-offline attempt $attempt failed, retrying..." >&2; \
      sleep $((attempt * 15)); \
    done'
COPY src ./src
RUN sh -c 'for attempt in 1 2 3; do \
      mvn -B -ntp \
        -Dmaven.artifact.threads=2 \
        -Daether.connector.basic.threads=2 \
        -Daether.transport.http.retryHandler.count=5 \
        -Dmaven.wagon.http.retryHandler.count=5 \
        -DskipTests package && exit 0; \
      [ "$attempt" -eq 3 ] && exit 1; \
      echo "Maven package attempt $attempt failed, retrying..." >&2; \
      sleep $((attempt * 15)); \
    done'

# The AST/JDI tracer needs a full JDK. Code execution also needs Python,
# C++ and Node.js at runtime.
FROM eclipse-temurin:21-jdk-jammy AS runtime
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError" \
    ALGOVIZ_PYTHON_COMMAND=python3 \
    ALGOVIZ_CPP_COMMAND=g++

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 g++ curl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 algoviz \
    && useradd --system --uid 10001 --gid algoviz --home-dir /app --shell /usr/sbin/nologin algoviz \
    && mkdir -p /app /tmp/algoviz \
    && chown -R algoviz:algoviz /app /tmp/algoviz
COPY --from=node:22-bookworm-slim /usr/local/bin/node /usr/local/bin/node
RUN node --version && python3 --version && g++ --version && javac -version

WORKDIR /app
COPY --from=build /build/target/algoViz-0.0.1-SNAPSHOT.jar /app/app.jar
USER algoviz

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD ["sh", "-c", "curl -fsS http://127.0.0.1:8080/api/ast/health || exit 1"]
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
