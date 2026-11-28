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
FROM tomcat:10.1-jdk17-temurin
COPY chassis/ /usr/local/tomcat/webapps/ROOT/
COPY --from=contracting /app/dist/contracting/browser/ /usr/local/tomcat/webapps/ROOT/assets/contracting/
COPY --from=enablement /app/dist/ /usr/local/tomcat/webapps/ROOT/assets/enablement/
