# ==========================================
# Stage 1: Build React application
# ==========================================

FROM node:24-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

ARG VITE_APP_NAME=LivePoll
ARG VITE_AUTH_API_URL=/gateway/auth/api/v1
ARG VITE_SESSION_API_URL=/gateway/session/api/v1
ARG VITE_RESPONSE_API_URL=/gateway/response/api/v1
ARG VITE_SOCKET_URL=/
ARG VITE_API_TIMEOUT=10000

ENV VITE_APP_NAME=${VITE_APP_NAME}
ENV VITE_AUTH_API_URL=${VITE_AUTH_API_URL}
ENV VITE_SESSION_API_URL=${VITE_SESSION_API_URL}
ENV VITE_RESPONSE_API_URL=${VITE_RESPONSE_API_URL}
ENV VITE_SOCKET_URL=${VITE_SOCKET_URL}
ENV VITE_API_TIMEOUT=${VITE_API_TIMEOUT}

RUN npm run build


# ==========================================
# Stage 2: Production Nginx server
# ==========================================

FROM nginx:stable-alpine AS production

RUN rm -f /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s \
    --timeout=5s \
    --start-period=10s \
    --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]