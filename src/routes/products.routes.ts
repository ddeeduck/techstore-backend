import { Router, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';
import {
  getCatalogVersion,
  invalidateCatalogCache,
  getCachedData,
  setCachedData,
} from '../lib/cache';

const router = Router();

// GET /api/products (поиск, фильтры, сортировка, пагинация на уровне БД + кэш Memcached)
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 12));
    const search = (req.query.search as string)?.trim() || '';
    const minPrice = req.query.min_price ? parseFloat(req.query.min_price as string) : undefined;
    const maxPrice = req.query.max_price ? parseFloat(req.query.max_price as string) : undefined;
    const minRating = req.query.min_rating ? parseFloat(req.query.min_rating as string) : undefined;

    const sortBy = req.query.sort_by === 'price' ? 'price' : 'title';
    const order = req.query.order === 'desc' ? 'desc' : 'asc';

    // Формируем ключ кэша с учетом версии каталога и всех query-параметров
    const version = await getCatalogVersion();
    const cacheKey = `products:v${version}:p${page}:l${limit}:s${search}:minp${minPrice ?? ''}:maxp${maxPrice ?? ''}:minr${minRating ?? ''}:sb${sortBy}:o${order}`;

    const cachedResponse = await getCachedData(cacheKey);
    if (cachedResponse) {
      res.json(cachedResponse);
      return;
    }

    // Условия фильтрации для SQL-запроса (Prisma)
    const where: {
        OR?: Array<{ title?: { contains: string }; description?: { contains: string } }>;
        price?: { gte?: number; lte?: number };
        rating?: { gte?: number };
      } = {};      

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined && !isNaN(minPrice)) where.price.gte = minPrice;
      if (maxPrice !== undefined && !isNaN(maxPrice)) where.price.lte = maxPrice;
    }

    if (minRating !== undefined && !isNaN(minRating)) {
      where.rating = { gte: minRating };
    }

    const skip = (page - 1) * limit;

    // Выполняем подсчет и выборку параллельно в БД
    const [totalItems, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: { [sortBy]: order },
        skip,
        take: limit,
      }),
    ]);

    const responsePayload = {
      items,
      meta: {
        total_items: totalItems,
        total_pages: Math.ceil(totalItems / limit) || 1,
        current_page: page,
        limit,
      },
    };

    await setCachedData(cacheKey, responsePayload);
    res.json(responsePayload);
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Ошибка при получении списка товаров' });
  }
});

// GET /api/products/:id (детальная карточка товара для фронтенда)
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ message: 'Некорректный ID товара' });
      return;
    }

    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      res.status(404).json({ message: 'Товар не найден' });
      return;
    }

    res.json(product);
  } catch (error) {
    console.error('Get product by id error:', error);
    res.status(500).json({ message: 'Ошибка при получении товара' });
  }
});

// POST /api/products (Admin-only: создание товара)
router.post('/', authenticate, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, description, price, rating, images, stock_quantity } = req.body;

    if (!title || !description || price === undefined || !Array.isArray(images) || images.length < 3) {
      res.status(400).json({
        message: 'Заполните название, описание, цену и передайте массив минимум из 3 изображений',
      });
      return;
    }

    const product = await prisma.product.create({
      data: {
        title,
        description,
        price: Number(price),
        rating: rating !== undefined ? Number(rating) : 0,
        images,
        stock_quantity: stock_quantity !== undefined ? Number(stock_quantity) : 0,
      },
    });

    await invalidateCatalogCache();
    res.status(201).json(product);
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ message: 'Ошибка при создании товара' });
  }
});

// PATCH /api/products/:id (Admin-only: обновление товара)
router.patch('/:id', authenticate, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { title, description, price, rating, images, stock_quantity } = req.body;

    if (images !== undefined && (!Array.isArray(images) || images.length < 3)) {
      res.status(400).json({ message: 'Массив images должен содержать минимум 3 изображения' });
      return;
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price: Number(price) }),
        ...(rating !== undefined && { rating: Number(rating) }),
        ...(images !== undefined && { images }),
        ...(stock_quantity !== undefined && { stock_quantity: Number(stock_quantity) }),
      },
    });

    await invalidateCatalogCache();
    res.json(updated);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Ошибка при обновлении товара' });
  }
});

// DELETE /api/products/:id (Admin-only: удаление товара + сброс кэша)
router.delete('/:id', authenticate, requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      res.status(400).json({ message: 'Некорректный ID товара' });
      return;
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Товар не найден' });
      return;
    }

    // Удаление товара (CartItem удалятся автоматически благодаря onDelete: Cascade в схеме)
    await prisma.product.delete({ where: { id } });
    await invalidateCatalogCache();

    res.json({ message: 'Товар успешно удален, кэш каталога сброшен' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Ошибка при удалении товара' });
  }
});

export default router;
