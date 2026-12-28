# BizRescue Backend — REST API & MySQL

Java **Spring Boot 3.3.5** + **MySQL 8** backend for **BizRescue — Intelligent Business Risk Prevention Platform**.

## Prerequisites
- Java 17+
- Maven 3.9+
- MySQL 8+

## Database Setup (MySQL)
1. Run the schema script to create the `bizrescue` database and all business-scoped tables:
   ```bash
   mysql -u root -p < src/main/resources/schema.sql
   ```
2. Load sample demo data:
   ```bash
   mysql -u root -p < src/main/resources/seed.sql
   ```
3. Set database environment variables (no credentials are hardcoded):
   ```bash
   DB_URL=jdbc:mysql://localhost:3306/bizrescue?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   DB_USER=root
   DB_PASSWORD=your_password
   ```
4. Run the Spring Boot REST API:
   ```bash
   cd backend
   mvn spring-boot:run
   ```

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health & module list |
| `POST` | `/api/auth/register` | Create business workspace + BCrypt owner account |
| `POST` | `/api/auth/login` | Validate credentials & return safe profile |
| `GET` | `/api/dashboard/summary?businessId=1` | Live KPI summary & composite risk index |
| `GET` | `/api/suppliers?businessId=1` | List suppliers |
| `POST` | `/api/suppliers?lateThresholdPct=30` | Add supplier + auto-flag late delivery risk |
| `DELETE` | `/api/suppliers/{id}` | Delete supplier |
| `GET` | `/api/inventory?businessId=1` | List inventory items |
| `POST` | `/api/inventory` | Add SKU + auto-flag low stock risk |
| `POST` | `/api/inventory/{id}/restock` | Restock SKU & log audit event |
| `GET` | `/api/invoices?businessId=1` | List customer invoices |
| `POST` | `/api/invoices/{id}/pay` | Mark invoice paid & log audit event |
| `GET` | `/api/expenses?businessId=1` | List monthly expense variance |
| `GET` | `/api/sales?businessId=1` | List branch Q3 vs Q4 sales |
| `GET` | `/api/risks?businessId=1` | List scored risks (ordered by score) |
| `PATCH` | `/api/risks/{id}/status` | Update risk status (`OPEN` / `RESOLVED`) |
| `GET` | `/api/actions?businessId=1` | List mitigation actions |
| `POST` | `/api/actions` | Assign new risk action |
| `PATCH` | `/api/actions/{id}/status` | Move action (`OPEN` / `IN_PROGRESS` / `RESOLVED`) |
| `GET` | `/api/audit-logs?businessId=1` | Latest 50 governance audit events |

## Running Tests
```bash
cd backend
mvn test
```

## Production Security Note
`SecurityConfig.java` currently opens `/api/**` for easy local Postman & frontend testing. Before public deployment, attach a JWT verification filter on non-`/api/auth/**` endpoints.
