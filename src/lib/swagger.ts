export const swaggerDocument = {
    openapi: '3.0.0',
    info: {
      title: 'TechStore REST API',
      version: '1.0.0',
      description: 'Серверная часть интернет-магазина (Express + MySQL + Prisma + Memcached)',
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Регистрация пользователя',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', example: 'user@example.com' },
                    password: { type: 'string', example: '123456' },
                  },
                },
              },
            },
          },
          responses: { 201: { description: 'Пользователь создан, возвращен JWT' } },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Авторизация пользователя',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', example: 'admin@techstore.com' },
                    password: { type: 'string', example: 'admin123' },
                  },
                },
              },
            },
          },
          responses: { 200: { description: 'Успешный вход, возвращен JWT' } },
        },
      },
      '/api/products': {
        get: {
          tags: ['Products'],
          summary: 'Получить каталог товаров (с фильтрами, сортировкой, пагинацией и кэшем Memcached)',
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 12 } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
            { name: 'min_price', in: 'query', schema: { type: 'number' } },
            { name: 'max_price', in: 'query', schema: { type: 'number' } },
            { name: 'min_rating', in: 'query', schema: { type: 'number' } },
            { name: 'sort_by', in: 'query', schema: { type: 'string', enum: ['price', 'title'] } },
            { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
          ],
          responses: { 200: { description: 'Список товаров и мета-информация пагинации' } },
        },
        post: {
          tags: ['Products'],
          summary: 'Добавить товар (Admin-only)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['title', 'description', 'price', 'images'],
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    price: { type: 'number' },
                    rating: { type: 'number' },
                    stock_quantity: { type: 'integer' },
                    images: {
                      type: 'array',
                      items: { type: 'string' },
                      example: ['https://example.com', 'https://example.com', 'https://example.com'],
                    },
                  },
                },
              },
            },
          },
          responses: { 201: { description: 'Товар создан' } },
        },
      },
      '/api/products/{id}': {
        get: {
          tags: ['Products'],
          summary: 'Получить товар по ID',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Данные товара' } },
        },
        delete: {
          tags: ['Products'],
          summary: 'Удалить товар и сбросить кэш (Admin-only)',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Товар удален' } },
        },
      },
      '/api/cart': {
        get: {
          tags: ['Cart'],
          summary: 'Получить корзину текущего пользователя',
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: 'Содержимое корзины' } },
        },
      },
      '/api/cart/items': {
        post: {
          tags: ['Cart'],
          summary: 'Добавить товар в корзину',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['product_id'],
                  properties: {
                    product_id: { type: 'integer', example: 1 },
                    quantity: { type: 'integer', example: 1 },
                  },
                },
              },
            },
          },
          responses: { 201: { description: 'Корзина обновлена' } },
        },
      },
      '/api/cart/items/{id}': {
        patch: {
          tags: ['Cart'],
          summary: 'Изменить количество товара в корзине',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['quantity'],
                  properties: { quantity: { type: 'integer', example: 2 } },
                },
              },
            },
          },
          responses: { 200: { description: 'Количество обновлено' } },
        },
        delete: {
          tags: ['Cart'],
          summary: 'Удалить позицию из корзины',
          security: [{ bearerAuth: [] }],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
          responses: { 200: { description: 'Позиция удалена' } },
        },
      },
      '/api/cart/apply-promo': {
        post: {
          tags: ['Cart'],
          summary: 'Применить промокод (SAVE10)',
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['code'],
                  properties: { code: { type: 'string', example: 'SAVE10' } },
                },
              },
            },
          },
          responses: { 200: { description: 'Расчет скидки по промокоду' } },
        },
      },
    },
  };
  