import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // 1. Администратор
  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@techstore.com' },
    update: {},
    create: {
      email: 'admin@techstore.com',
      password_hash: adminPassword,
      role: 'admin',
      cart: { create: {} },
    },
  });

  // 2. Промокод SAVE10
  await prisma.promoCode.upsert({
    where: { code: 'SAVE10' },
    update: { discount_percentage: 10, is_active: true },
    create: {
      code: 'SAVE10',
      discount_percentage: 10,
      is_active: true,
    },
  });

  const count = await prisma.product.count();
  if (count === 0) {
    const img1Headphones = 'https://res.cloudinary.com/ywwyiglq/image/upload/v1796301773/photo-1760708368699-69cb9ed56f52.jpg';
    const img2Computer = 'https://res.cloudinary.com/ywwyiglq/image/upload/v1796302006/photo-1673431738089-c4fc9c2e96a7.jpg';
    const img3Watch = 'https://res.cloudinary.com/ywwyiglq/image/upload/v1796302030/photo-1665860455418-017fa50d29bc.jpg';
    const img4Camera = 'https://res.cloudinary.com/ywwyiglq/image/upload/v1796302036/photo-1532272278764-53cd1fe53f72.jpg';
    const img5Speaker = 'https://res.cloudinary.com/ywwyiglq/image/upload/v1796302071/photo-1674303324806-7018a739ed11.jpg';
    const img6Tablet = 'https://res.cloudinary.com/ywwyiglq/image/upload/v1796302087/photo-1740637977676-c8040b41dc7a.jpg';

    await prisma.product.createMany({
      data: [
        {
          title: 'Premium Wireless Headphones',
          description:
            'Experience immersive audio with our premium wireless headphones. Featuring advanced noise cancellation, 40-hour battery life, and studio-quality sound. Perfect for music enthusiasts and professionals who demand the best audio experience.',
          price: 299.99,
          rating: 5,
          stock_quantity: 15,
          images: [img1Headphones, img1Headphones, img1Headphones],
        },
        {
          title: 'Professional Laptop Pro',
          description:
            'Powerful performance meets sleek design in this professional laptop. Equipped with the latest processor, stunning display, and all-day battery life. Ideal for creative professionals and power users.',
          price: 1899.99,
          rating: 4.5,
          stock_quantity: 10,
          images: [img2Computer, img2Computer, img2Computer],
        },
        {
          title: 'Smart Fitness Watch Ultra',
          description:
            'Track your fitness goals with precision and style. Features advanced health monitoring, GPS tracking, and a vibrant always-on display. Water-resistant and built for active lifestyles.',
          price: 449.99,
          rating: 4,
          stock_quantity: 25,
          images: [img3Watch, img3Watch, img3Watch],
        },
        {
          title: 'Professional DSLR Camera',
          description:
            'Capture stunning images with this professional-grade DSLR camera. Features a full-frame sensor, 4K video recording, and exceptional low-light performance. Perfect for serious photographers and videographers.',
          price: 2499.99,
          rating: 5,
          stock_quantity: 8,
          images: [img4Camera, img4Camera, img4Camera],
        },
        {
          title: 'Portable Bluetooth Speaker',
          description:
            'Take your music anywhere with this powerful portable speaker. Delivers rich, immersive sound with deep bass. Waterproof design perfect for outdoor adventures and pool parties.',
          price: 129.99,
          rating: 3.5,
          stock_quantity: 30,
          images: [img5Speaker, img5Speaker, img5Speaker],
        },
        {
          title: 'Ultra-Thin Tablet Pro',
          description:
            'Experience productivity and entertainment on a stunning display. This ultra-thin tablet features powerful performance, all-day battery, and support for stylus input. Perfect for work and play.',
          price: 799.99,
          rating: 4.5,
          stock_quantity: 18,
          images: [img6Tablet, img6Tablet, img6Tablet],
        },
      ],
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

