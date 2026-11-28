FROM node:20-alpine AS contracting
WORKDIR /app
COPY contracting/package.json ./
RUN npm install --no-audit --no-fund
COPY contracting/ ./
RUN npm run build

FROM node:20-alpine AS enablement
WORKDIR /app
COPY enablement/package.json ./
RUN npm install --no-audit --no-fund
COPY enablement/ ./
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY shell/ /usr/share/nginx/html/shell/
COPY hosts/contratacao/ /usr/share/nginx/html/contratacao/
COPY hosts/habilitacao/ /usr/share/nginx/html/habilitacao/
COPY --from=contracting /app/dist/contracting/browser/ /usr/share/nginx/html/assets/contracting/
COPY --from=enablement /app/dist/ /usr/share/nginx/html/assets/enablement/
