# --- Build ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Laisser vide si le backend est derrière le même domaine (proxy Nginx de ce conteneur)
ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL
# Lien de connexion de l'admin Bon Plan (vide = la page Bons plans garde les bons plans du backend)
ARG VITE_BONPLAN_URL=
ENV VITE_BONPLAN_URL=$VITE_BONPLAN_URL
RUN npm run build

# --- Serve ---
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
