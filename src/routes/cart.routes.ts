import { Router, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middlewares/auth.middleware';

const router = Router();

// Все маршруты корзины доступны только авторизованным пользователям
router.use(authenticate);

// Вспомогательная функция для получения или создания корзины пользователя
const getOrCreateCart = async (userId: number) => {
  let cart = await prisma.cart.findUnique({
    where: { user_id: userId },
    include: {
      items: {
        include: { product: true },
        orderBy: { id: 'asc' },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { user_id: userId },
      include: {
        items: {
          include: { product: true },
          orderBy: { id: 'asc' },
        },
      },
    });
  }

  const totalPrice = cart.items.reduce(
    (sum: number, item: { quantity: number; product: { price: number } }) =>
      sum + item.product.price * item.quantity,
    0
  );

  return {
    id: cart.id,
    items: cart.items,
    total_price: Number(totalPrice.toFixed(2)),
  };
};

// GET /api/cart
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cartData = await getOrCreateCart(req.user!.userId);
    res.json(cartData);
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({ message: 'Ошибка при получении корзины' });
  }
});

// POST /api/cart/items (добавить товар в корзину)
router.post('/items', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { product_id, quantity = 1 } = req.body;
    const productId = Number(product_id);
    const qty = Math.max(1, Number(quantity) || 1);

    if (!productId || isNaN(productId)) {
      res.status(400).json({ message: 'Укажите корректный product_id' });
      return;
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      res.status(404).json({ message: 'Товар не найден' });
      return;
    }

    const cart = await getOrCreateCart(req.user!.userId);

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cart_id_product_id: {
          cart_id: cart.id,
          product_id: productId,
        },
      },
    });

    if (existingItem) {
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + qty },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cart_id: cart.id,
          product_id: productId,
          quantity: qty,
        },
      });
    }

    const updatedCart = await getOrCreateCart(req.user!.userId);
    res.status(201).json(updatedCart);
  } catch (error) {
    console.error('Add cart item error:', error);
    res.status(500).json({ message: 'Ошибка при добавлении товара в корзину' });
  }
});

// PATCH /api/cart/items/:id (изменить количество товара в корзине)
router.patch('/items/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const itemId = parseInt(String(req.params.id), 10);
    const { quantity } = req.body;

    if (isNaN(itemId) || quantity === undefined) {
      res.status(400).json({ message: 'Укажите корректный ID позиции и количество (quantity)' });
      return;
    }

    const cart = await getOrCreateCart(req.user!.userId);
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cart_id: cart.id },
    });

    if (!item) {
      res.status(404).json({ message: 'Позиция в корзине не найдена' });
      return;
    }

    const newQty = Number(quantity);
    if (newQty <= 0) {
      await prisma.cartItem.delete({ where: { id: itemId } });
    } else {
      await prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity: newQty },
      });
    }

    const updatedCart = await getOrCreateCart(req.user!.userId);
    res.json(updatedCart);
  } catch (error) {
    console.error('Update cart item error:', error);
    res.status(500).json({ message: 'Ошибка при обновлении количества товара' });
  }
});

// DELETE /api/cart/items/:id (удалить позицию из корзины)
router.delete('/items/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const itemId = parseInt(String(req.params.id), 10);
    if (isNaN(itemId)) {
      res.status(400).json({ message: 'Некорректный ID позиции' });
      return;
    }

    const cart = await getOrCreateCart(req.user!.userId);
    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cart_id: cart.id },
    });

    if (!item) {
      res.status(404).json({ message: 'Позиция в корзине не найдена' });
      return;
    }

    await prisma.cartItem.delete({ where: { id: itemId } });
    const updatedCart = await getOrCreateCart(req.user!.userId);
    res.json(updatedCart);
  } catch (error) {
    console.error('Delete cart item error:', error);
    res.status(500).json({ message: 'Ошибка при удалении товара из корзины' });
  }
});

// POST /api/cart/apply-promo (применение промокода, например SAVE10)
router.post('/apply-promo', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ message: 'Введите промокод' });
      return;
    }

    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.is_active) {
      res.status(400).json({ message: 'Неверный промокод' });
      return;
    }

    const cart = await getOrCreateCart(req.user!.userId);
    const discountAmount = (cart.total_price * promo.discount_percentage) / 100;
    const finalPrice = Math.max(0, cart.total_price - discountAmount);

    res.json({
      code: promo.code,
      discount_percentage: promo.discount_percentage,
      original_price: cart.total_price,
      discount_amount: Number(discountAmount.toFixed(2)),
      final_price: Number(finalPrice.toFixed(2)),
    });
  } catch (error) {
    console.error('Apply promo error:', error);
    res.status(500).json({ message: 'Ошибка при применении промокода' });
  }
});

export default router;
