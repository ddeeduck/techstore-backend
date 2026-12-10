# TechStore Backend — REST API интернет-магазина

Серверная часть и REST API для интернет-магазина (Вариант 1: Node.js, Express, TypeScript, MySQL, Prisma ORM, Memcached).

## Публичные ссылки (Деплой и документация)
* **Base API URL:** `https://techstore-backend-bxan.onrender.com`
* **Интерактивная документация (Swagger UI):** `https://techstore-backend-bxan.onrender.com/api/docs`
* **Health Check:** `https://techstore-backend-bxan.onrender.com/api/health`

**Полный сайт:** `https://techstore-frontend-wwfw.onrender.com/`

## Технологический стек и инфраструктура
* **Runtime & Framework:** Node.js (LTS), Express, TypeScript
* **СУБД и ORM:** MySQL 8.0+ / TiDB Cloud (Serverless MySQL), Prisma ORM
* **Кэширование:** Memcached (TTL 90 сек, версионная инвалидация кэша при изменении каталога)
* **Хранилище медиафайлов:** Cloudinary
* **Контейнеризация:** Docker (Multi-stage build, `USER node`), Docker Compose
* **Хостинг:** Render

## Переменные окружения (Environment Variables)

Для запуска проекта необходимы следующие переменные (шаблон находится в `.env.example`):

| Переменная | Описание | Пример значения |
| :--- | :--- | :--- |
| `PORT` | Порт, на котором запускается сервер | `5000` |
| `DATABASE_URL` | Строка подключения к MySQL / TiDB Cloud | `mysql://root:rootpassword@mysql:3306/techstore_db` |
| `MEMCACHED_URL` | Адрес сервера Memcached (`host:port`) | `memcached:11211` |
| `JWT_SECRET` | Секретный ключ для подписи JWT-токенов | `super_secret_jwt_key_change_in_prod` |
| `FRONTEND_URL` | Разрешенный origin для CORS-запросов фронтенда | `http://localhost:3000` |

## Пошаговый локальный запуск (Docker Compose)

1. **Клонируйте репозиторий:**
   ```bash
   git clone https://github.com
   cd techstore-backend
   ```

2. **Создайте файл `.env` на основе `.env.example`:**
   ```bash
   cp .env.example .env
   ```

3. **Соберите и запустите контейнеры (`app`, `mysql`, `memcached`):**
   ```bash
   docker compose up --build -d
   ```
   *(При запуске автоматически применяются миграции Prisma `prisma migrate deploy`).*

4. **Наполните базу начальными данными (опционально — администратор, товары и промокод `SAVE10`):**
   ```bash
   docker compose exec app npx ts-node-dev --transpile-only prisma/seed.ts
   ```

5. **Проверьте работу API:**
   * Документация Swagger: `http://localhost:5000/api/docs`
   * Каталог товаров: `http://localhost:5000/api/products`

## Тестовые учетные данные и промокод
* **Администратор (RBAC `admin`):** `admin@techstore.com` / `admin123`
* **Активный промокод на скидку 10%:** `SAVE10`
