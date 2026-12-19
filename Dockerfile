# 1. Aşama: React (Vite) arayüzünü derle (aynı sunucudan /api ile konuşur)
FROM node:20-alpine AS frontend-build
WORKDIR /src/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_API_URL=/api
RUN npm run build

# 2. Aşama: .NET 9 backend'i derle ve yayınla
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS backend-build
WORKDIR /src/backend
COPY backend/PciDss.sln ./
COPY backend/PciDss.Entities/PciDss.Entities.csproj PciDss.Entities/
COPY backend/PciDss.DataAccess/PciDss.DataAccess.csproj PciDss.DataAccess/
COPY backend/PciDss.Business/PciDss.Business.csproj PciDss.Business/
COPY backend/PciDss.API/PciDss.API.csproj PciDss.API/
RUN dotnet restore PciDss.API/PciDss.API.csproj
COPY backend/ ./
RUN dotnet publish PciDss.API/PciDss.API.csproj -c Release -o /app/publish --no-restore

# 3. Aşama: Tek konteynerde hem API hem arayüz
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
COPY --from=backend-build /app/publish ./
COPY --from=frontend-build /src/frontend/dist ./wwwroot

# Non-root konteyner platformlarında (Render, HF Spaces vb.) yazılabilir veri klasörü
RUN mkdir -p /tmp/pcidss-data/uploads && chmod -R 777 /tmp/pcidss-data

ENV ASPNETCORE_ENVIRONMENT=Production \
    PORT=8080 \
    Database__Provider=Sqlite \
    ConnectionStrings__Default="Data Source=/tmp/pcidss-data/pcidss.db" \
    Storage__Root=/tmp/pcidss-data/uploads \
    Demo__Enabled=true

EXPOSE 8080
ENTRYPOINT ["dotnet", "PciDss.API.dll"]
