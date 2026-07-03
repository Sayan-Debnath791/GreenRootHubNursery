const { Order, Plant } = require('../config/db');
const { sendOrderConfirmation } = require('../config/mailer');

async function createOrder(req, res) {
  const {
    items, address,
    customer_name, customer_email, customer_phone, total_amount,
  } = req.body;

  if (!items || !items.length || !address)
    return res.status(400).json({ success: false, message: 'Missing required order details' });
  if (!customer_name || !customer_email || !customer_phone)
    return res.status(400).json({ success: false, message: 'Customer details are required' });
  if (!total_amount || total_amount <= 0)
    return res.status(400).json({ success: false, message: 'Invalid order total' });

  for (const item of items) {
    if (!item.plant_id || !item.quantity || item.quantity < 1)
      return res.status(400).json({ success: false, message: 'Invalid item in cart' });
  }

  // Reserve stock one item at a time using an atomic conditional update.
  // (No multi-document transaction needed — this works on standalone MongoDB too,
  // not just replica sets, and we manually roll back if any step fails.)
  const reserved = [];
  for (const item of items) {
    const updated = await Plant.findOneAndUpdate(
      { _id: item.plant_id, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } }
    );

    if (!updated) {
      // Roll back whatever stock we already reserved before failing
      for (const r of reserved) {
        await Plant.findByIdAndUpdate(r.plant_id, { $inc: { stock: r.quantity } });
      }
      const existing = await Plant.findById(item.plant_id).select('name stock');
      if (!existing)
        return res.status(400).json({ success: false, message: `Plant not found (ID ${item.plant_id})` });
      return res.status(400).json({ success: false, message: `Only ${existing.stock} units left for ${existing.name}` });
    }

    reserved.push({ plant_id: item.plant_id, quantity: item.quantity });
  }

  let order;
  try {
    const orderItems = items.map(i => ({
      plant_id: i.plant_id,
      quantity: i.quantity,
      price:    parseFloat(i.price),
    }));

    order = await Order.create({
      user_id:        req.session.userId || null,
      status:         'pending',
      total_amount:   parseFloat(total_amount),
      address,
      customer_name:  customer_name.trim(),
      customer_email: customer_email.trim().toLowerCase(),
      customer_phone: customer_phone.trim(),
      items:          orderItems,
    });
  } catch (err) {
    console.error('Order creation failed:', err);
    // Order wasn't created — release the stock we reserved above
    for (const r of reserved) {
      await Plant.findByIdAndUpdate(r.plant_id, { $inc: { stock: r.quantity } });
    }
    return res.status(500).json({ success: false, message: 'Failed to create order. Please try again.' });
  }

  if (customer_email) sendOrderConfirmation(customer_email, order).catch(console.error);

  res.json({
    success: true,
    message: '🎉 Order placed! It is pending confirmation — we\'ll notify you once it\'s confirmed.',
    order_id: order._id,
    status: order.status,
  });
}

async function getOrderById(req, res) {
  const order = await Order.findById(req.params.id).populate('items.plant_id', 'name image');
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  const items = order.items.map(i => ({
    _id:        i._id,
    plant_id:   i.plant_id._id,
    plant_name: i.plant_id.name,
    image:      i.plant_id.image,
    quantity:   i.quantity,
    price:      i.price,
  }));

  res.json({ success: true, order: { ...order.toObject(), items } });
}

async function getUserOrders(req, res) {
  if (!req.session.userId) return res.json({ success: true, orders: [], message: 'Login to see your orders' });

  const orders = await Order.find({ user_id: req.session.userId })
    .populate('items.plant_id', 'name image')
    .sort({ created_at: -1 });

  const ordersWithItems = orders.map(order => {
    const items = order.items.map(i => ({
      _id:        i._id,
      plant_id:   i.plant_id._id,
      plant_name: i.plant_id.name,
      image:      i.plant_id.image,
      quantity:   i.quantity,
      price:      i.price,
    }));
    return { ...order.toObject(), items };
  });

  res.json({ success: true, orders: ordersWithItems });
}

async function cancelOrder(req, res) {
  if (!req.session.userId) return res.status(401).json({ success: false, message: 'Please login to continue' });

  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  if (!order.user_id || order.user_id.toString() !== req.session.userId)
    return res.status(403).json({ success: false, message: 'You can only cancel your own orders' });

  if (order.status !== 'pending')
    return res.status(400).json({ success: false, message: 'This order can no longer be cancelled directly. You can request a cancellation instead.' });

  try {
    for (const item of order.items) {
      await Plant.findByIdAndUpdate(item.plant_id, { $inc: { stock: item.quantity } });
    }
    order.status = 'cancelled';
    order.cancellation_requested = false;
    await order.save();
  } catch (err) {
    console.error('Cancel order failed:', err);
    return res.status(500).json({ success: false, message: 'Failed to cancel order. Please try again.' });
  }

  res.json({ success: true, message: 'Order cancelled successfully', status: order.status });
}

async function requestCancellation(req, res) {
  if (!req.session.userId) return res.status(401).json({ success: false, message: 'Please login to continue' });

  const { reason } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  if (!order.user_id || order.user_id.toString() !== req.session.userId)
    return res.status(403).json({ success: false, message: 'You can only manage your own orders' });

  if (!['confirmed', 'shipped'].includes(order.status))
    return res.status(400).json({ success: false, message: 'A cancellation request is not available for this order\'s current status' });

  if (order.cancellation_requested)
    return res.status(400).json({ success: false, message: 'A cancellation request is already pending for this order' });

  order.cancellation_requested = true;
  order.cancellation_reason = (reason || '').trim();
  await order.save();

  res.json({ success: true, message: 'Cancellation request submitted. Awaiting admin approval.' });
}

module.exports = { createOrder, getOrderById, getUserOrders, cancelOrder, requestCancellation };
