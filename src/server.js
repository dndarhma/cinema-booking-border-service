const express = require('express');
const { port } = require('./config');
const { readJson, writeJson } = require('./utils/fileStore');
const { getUserById } = require('./clients/userServiceClient');
const { getProductById, decreaseProductStock } = require('./clients/productServiceClient');

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'OrderService',
    status: 'UP',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/orders', async (req, res) => {
  const { userId, productId } = req.query;
  let orders = await readJson('data/orders.json');

  if (userId) {
    orders = orders.filter((item) => item.user.id === Number(userId));
  }

  if (productId) {
    orders = orders.filter((item) => item.product.id === Number(productId));
  }

  return res.json({ success: true, message: 'Orders fetched successfully', data: orders });
});

app.get('/api/orders/:id', async (req, res) => {
  const orderId = Number(req.params.id);
  const orders = await readJson('data/orders.json');
  const order = orders.find((item) => item.id === orderId);

  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found' });
  }

  return res.json({ success: true, message: 'Order fetched successfully', data: order });
});

app.post('/api/orders', async (req, res) => {
  const { userId, productId, quantity } = req.body;
  const parsedUserId = Number(userId);
  const parsedProductId = Number(productId);
  const parsedQuantity = Number(quantity);

  if (userId == null || productId == null || quantity == null || userId === '' || productId === '' || quantity === '') {
    return res.status(400).json({ success: false, message: 'userId, productId, and quantity are required' });
  }
  if (!Number.isFinite(parsedUserId) || !Number.isInteger(parsedUserId) || parsedUserId <= 0) {
    return res.status(400).json({ success: false, message: 'userId must be a positive integer' });
  }

  if (!Number.isFinite(parsedProductId) || !Number.isInteger(parsedProductId) || parsedProductId <= 0) {
    return res.status(400).json({ success: false, message: 'productId must be a positive integer' });
  }

  if (!Number.isFinite(parsedQuantity) || !Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
    return res.status(400).json({ success: false, message: 'quantity must be a positive integer' });
  }

  try {
    const [user, product] = await Promise.all([
      getUserById(parsedUserId),
      getProductById(parsedProductId)
    ]);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found from UserService' });
    }

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found from ProductService' });
    }

    if (product.stock < parsedQuantity) {
      return res.status(400).json({ success: false, message: 'Insufficient product stock' });
    }
    await decreaseProductStock(product.id, parsedQuantity);

    const orders = await readJson('data/orders.json');
    const nextId = orders.length ? Math.max(...orders.map((item) => item.id)) + 1 : 1001;
    const newOrder = {
      id: nextId,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      product: {
        id: product.id,
        name: product.name,
        price: product.price
      },
      quantity: parsedQuantity,
      total: product.price * parsedQuantity,
      status: 'created',
      createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    await writeJson('data/orders.json', orders);

    return res.status(201).json({ success: true, message: 'Order created successfully', data: newOrder });
  } catch (error) {
    if (error.statusCode === 400 || error.statusCode === 404) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return res.status(502).json({ success: false, message: error.message });
  }
});

app.use((error, _req, res, _next) => {
  res.status(500).json({ success: false, message: error.message || 'Internal server error' });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`[OrderService] running on http://localhost:${port}`);
  });
}

module.exports = app;
