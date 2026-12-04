# Star Garden home server in a container: Python's standard library only, about 30 MB of memory.
#   docker compose up -d        (see docker-compose.yml)
# Data (SQLite, CSV copies, token) lives in /data; mount it so it survives updates.
FROM python:3.12-alpine

WORKDIR /app
COPY build.py CHANGELOG.md ./
COPY src ./src
COPY server ./server
RUN mkdir -p apps-script && python build.py \
 && adduser -D -H -u 10001 stargarden \
 && mkdir -p /data && chown stargarden /data

ENV STAR_GARDEN_DATA=/data STAR_GARDEN_QUIET=1 PYTHONUNBUFFERED=1
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=4)"
# starts as root only to make /data writable, then runs the server as stargarden (server/docker-start.sh)
CMD ["sh", "server/docker-start.sh"]
