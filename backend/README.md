# BizRescue Backend

Java Spring Boot 3.3 + MySQL starter API for **BizRescue — Intelligent Business Risk Prevention Platform**.

## Prerequisites
- Java 17+
- Maven 3.9+
- MySQL 8+

## Setup
1. Create the MySQL database and run `src/main/resources/schema.sql`.
2. Export database environment variables (no credentials are hardcoded):
   ```bash
   DB_URL=jdbc:mysql://localhost:3306/bizrescue
   DB_USER=root
   DB_PASSWORD=your_password
   ```
3. Run the application:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
4. Check health endpoint:
   ```
   GET http://localhost:8080/api/health
   ```
