# 1. Собираем фронт
FROM node:24-slim AS front
WORKDIR /front
COPY front/package.json front/package-lock.json ./
RUN npm ci
COPY front .
RUN npm run build

# 2. Собираем бек
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /app
COPY . .
RUN dotnet publish WebAPI -c Release -o /out

# 3. Один сайт: бек отдаёт и API, и фронт
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out .
COPY --from=front /front/dist ./wwwroot
EXPOSE 8080
ENTRYPOINT ["dotnet", "WebAPI.dll"]
