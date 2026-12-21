# Stage 1: Build @hireflow/shared and @hireflow/web
FROM node:22-alpine AS builder

WORKDIR /app
RUN corepack enable

# Copy workspace manifests & lockfile first for layer caching
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/web/package.json ./apps/web/

RUN pnpm install --frozen-lockfile

# Copy source needed for web + shared
COPY packages/shared ./packages/shared
COPY apps/web ./apps/web

ARG VITE_SERVER_URL=http://localhost:4000
ENV VITE_SERVER_URL=${VITE_SERVER_URL}

RUN pnpm --filter @hireflow/shared build && pnpm --filter @hireflow/web build

FROM nginx:alpine AS runner

RUN printf 'server {\n\
  listen 80;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
  location / {\n\
    try_files $uri $uri/ /index.html;\n\
  }\n\
}\n' > /etc/nginx/conf.d/default.conf

COPY --from=builder /app/apps/web/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
