const { User, Plant, Order, Chat, AIPlantRequest, AISetting } = require('../config/db');
require('dotenv').config();

function adminLogin(req, res) {
  const { email, password } = req.body;
  if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
    req.session.isAdmin    = true;
    req.session.adminEmail = email;
    res.json({ success: true, message: 'Admin login successful' });
  } else {
    res.status(401).json({ success: false, message: 'Invalid admin credentials' });
  }
}

function adminLogout(req, res) {
  req.session.destroy();
  res.json({ success: true });
}

async function getDashboardStats(req, res) {
  const today     = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow  = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);

  const [
    total_plants, total_orders, total_users,
    revenueAgg, pending_orders, today_orders, low_stock_plants, cancellation_requests,
  ] = await Promise.all([
    Plant.countDocuments(),
    Order.countDocuments(),
    User.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$total_amount' } } }]),
    Order.countDocuments({ status: 'pending' }),
    Order.countDocuments({ created_at: { $gte: today, $lt: tomorrow } }),
    Plant.countDocuments({ stock: { $lt: 5 } }),
    Order.countDocuments({ cancellation_requested: true }),
  ]);

  res.json({
    success: true,
    stats: {
      total_plants,
      total_orders,
      total_users,
      total_revenue:   revenueAgg[0]?.total || 0,
      pending_orders,
      today_orders,
      low_stock_plants,
      cancellation_requests,
    },
  });
}

async function getAllOrders(req, res) {
  const orders = await Order.find()
    .populate('items.plant_id', 'name')
    .sort({ created_at: -1 });

  const ordersWithItems = orders.map(order => {
    const items = order.items.map(i => ({
      plant_name: i.plant_id?.name || 'Unknown',
      quantity:   i.quantity,
      price:      i.price,
    }));
    return { ...order.toObject(), items };
  });

  res.json({ success: true, orders: ordersWithItems });
}

async function updateOrderStatus(req, res) {
  const { status } = req.body;
  const { id } = req.params;

  const validStatuses = ['pending', 'confirmed', 'rejected', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status))
    return res.status(400).json({ success: false, message: 'Invalid status' });

  const order = await Order.findById(id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  const stockRestoringStatuses = ['cancelled', 'rejected'];
  const wasAlreadyClosed = stockRestoringStatuses.includes(order.status);
  const becomesClosed    = stockRestoringStatuses.includes(status);

  // Restore stock when an order moves into cancelled/rejected for the first time
  if (becomesClosed && !wasAlreadyClosed) {
    for (const item of order.items) {
      await Plant.findByIdAndUpdate(item.plant_id, { $inc: { stock: item.quantity } });
    }
  }

  order.status = status;
  // A direct status change by admin resolves any pending cancellation request
  order.cancellation_requested = false;
  await order.save();

  res.json({ success: true, message: 'Order status updated' });
}

async function respondToCancellationRequest(req, res) {
  const { approve } = req.body;
  const { id } = req.params;

  const order = await Order.findById(id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  if (!order.cancellation_requested)
    return res.status(400).json({ success: false, message: 'This order has no pending cancellation request' });

  if (approve) {
    const wasAlreadyClosed = ['cancelled', 'rejected'].includes(order.status);
    if (!wasAlreadyClosed) {
      for (const item of order.items) {
        await Plant.findByIdAndUpdate(item.plant_id, { $inc: { stock: item.quantity } });
      }
    }
    order.status = 'cancelled';
    order.cancellation_requested = false;
    await order.save();
    return res.json({ success: true, message: 'Cancellation approved. Order has been cancelled.' });
  }

  order.cancellation_requested = false;
  await order.save();
  res.json({ success: true, message: 'Cancellation request denied. Order remains unchanged.' });
}

async function getAllUsers(req, res) {
  const users = await User.find().sort({ created_at: -1 });
  res.json({ success: true, users });
}

async function getAIAnalytics(req, res) {
  const today    = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);

  const [today_chats, today_identifies, total_chats, total_identifies, settingsDocs] = await Promise.all([
    Chat.countDocuments({ timestamp: { $gte: today, $lt: tomorrow } }),
    AIPlantRequest.countDocuments({ timestamp: { $gte: today, $lt: tomorrow } }),
    Chat.countDocuments(),
    AIPlantRequest.countDocuments(),
    AISetting.find(),
  ]);

  const settings = Object.fromEntries(settingsDocs.map(s => [s.key, s.value]));

  res.json({ success: true, analytics: { today_chats, today_identifies, total_chats, total_identifies, settings } });
}

async function updateAISettings(req, res) {
  const { key, value } = req.body;
  const validKeys = ['ai_enabled', 'chatbot_enabled', 'plant_id_enabled', 'daily_chat_limit', 'daily_identify_limit'];
  if (!validKeys.includes(key))
    return res.status(400).json({ success: false, message: 'Invalid setting key' });

  await AISetting.findOneAndUpdate({ key }, { value: value.toString() }, { upsert: true });
  res.json({ success: true, message: 'Setting updated' });
}

async function getAllPlants(req, res) {
  const plants = await Plant.find().sort({ created_at: -1 });
  res.json({ success: true, plants });
}

async function deleteOrder(req, res) {
  const { id } = req.params;
  const order = await Order.findByIdAndDelete(id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, message: 'Order deleted' });
}

async function deleteUser(req, res) {
  const { id } = req.params;
  const user = await User.findByIdAndDelete(id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, message: 'User deleted' });
}

module.exports = {
  adminLogin, adminLogout, getDashboardStats, getAllOrders,
  updateOrderStatus, respondToCancellationRequest, deleteOrder, deleteUser, getAllUsers,
  getAIAnalytics, updateAISettings, getAllPlants,
};
