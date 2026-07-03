const mongoose = require('mongoose');

async function initDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/greenroothub';

  try {
    await mongoose.connect(uri);
    console.log('✅ MongoDB connected:', mongoose.connection.host);
    await seedPlantsIfEmpty();
    await seedAISettingsIfEmpty();
    console.log('✅ Database initialized');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  }
}

// ─── Schemas ────────────────────────────────────────────────────────────────

const userSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  email:       { type: String, required: true, unique: true },
  phone:       { type: String, required: true },
  is_verified: { type: Boolean, default: false },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const plantSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  price:       { type: Number, required: true },
  unit:        { type: String, default: 'per plant', enum: ['per plant', 'per piece', 'per gram', 'per kg'] },
  category:    { type: String, required: true },
  image:       { type: String, default: 'default-plant.jpg' },
  description: { type: String, default: '' },
  care_info:   { type: String, default: '' },
  stock:       { type: Number, default: 0 },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const orderItemSchema = new mongoose.Schema({
  plant_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Plant', required: true },
  quantity: { type: Number, required: true },
  price:    { type: Number, required: true },
});

const orderSchema = new mongoose.Schema({
  user_id:                 { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  // Lifecycle: pending -> confirmed -> shipped -> delivered
  //            pending -> rejected (admin)
  //            pending -> cancelled (user cancels before confirmation)
  //            confirmed/shipped -> cancellation_requested -> cancelled (admin approves) or back to previous status (admin denies)
  status:                  { type: String, default: 'pending' },
  cancellation_requested:  { type: Boolean, default: false },
  cancellation_reason:     { type: String, default: '' },
  total_amount:            { type: Number, required: true },
  address:                 { type: mongoose.Schema.Types.Mixed, required: true },
  customer_name:           { type: String },
  customer_email:          { type: String },
  customer_phone:          { type: String },
  items:                   [orderItemSchema],
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const emailOTPSchema = new mongoose.Schema({
  email:      { type: String, required: true },
  otp:        { type: String, required: true },
  expires_at: { type: Date, required: true },
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const aiPlantRequestSchema = new mongoose.Schema({
  user_id:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  session_id: { type: String },
  image_path: { type: String },
  plant_name: { type: String },
  confidence: { type: Number },
  care_tips:  { type: String },
}, { timestamps: { createdAt: 'timestamp', updatedAt: false } });

const chatSchema = new mongoose.Schema({
  user_id:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  session_id: { type: String },
  message:    { type: String, required: true },
  reply:      { type: String, required: true },
}, { timestamps: { createdAt: 'timestamp', updatedAt: false } });

const aiSettingSchema = new mongoose.Schema({
  key:   { type: String, required: true, unique: true },
  value: { type: String, required: true },
});

// ─── Models ─────────────────────────────────────────────────────────────────

const User           = mongoose.model('User', userSchema);
const Plant          = mongoose.model('Plant', plantSchema);
const Order          = mongoose.model('Order', orderSchema);
const EmailOTP       = mongoose.model('EmailOTP', emailOTPSchema);
const AIPlantRequest = mongoose.model('AIPlantRequest', aiPlantRequestSchema);
const Chat           = mongoose.model('Chat', chatSchema);
const AISetting      = mongoose.model('AISetting', aiSettingSchema);

// ─── Seeders ─────────────────────────────────────────────────────────────────

async function seedAISettingsIfEmpty() {
  const count = await AISetting.countDocuments();
  if (count === 0) {
    await AISetting.insertMany([
      { key: 'ai_enabled',           value: 'true' },
      { key: 'chatbot_enabled',      value: 'true' },
      { key: 'plant_id_enabled',     value: 'true' },
      { key: 'daily_chat_limit',     value: '10' },
      { key: 'daily_identify_limit', value: '5' },
    ]);
  }
}

async function seedPlantsIfEmpty() {
  const count = await Plant.countDocuments();
  if (count === 0) {
    await Plant.insertMany([
      { name: 'Peace Lily',          price: 299,  category: 'Indoor',  image: 'peace-lily.jpg',      description: 'A beautiful air-purifying plant that thrives in low light conditions. Perfect for bedrooms and offices.', care_info: 'Water once a week. Keep away from direct sunlight. Mist leaves occasionally.', stock: 25 },
      { name: 'Money Plant',         price: 149,  category: 'Indoor',  image: 'money-plant.jpg',     description: 'Brings good luck and prosperity. One of the easiest plants to grow and maintain.', care_info: 'Water every 5-7 days. Can grow in water or soil. Indirect sunlight preferred.', stock: 50 },
      { name: 'Snake Plant',         price: 399,  category: 'Indoor',  image: 'snake-plant.jpg',     description: 'Extremely resilient and great for air purification. Thrives on neglect — ideal for beginners.', care_info: 'Water every 2-3 weeks. Low light tolerant. Avoid overwatering.', stock: 30 },
      { name: 'Rose Bush',           price: 549,  category: 'Outdoor', image: 'rose.jpg',            description: 'Classic red roses for your garden. Fragrant and beautiful, blooms multiple times a year.', care_info: 'Water daily in summer. Full sun required. Prune after each bloom cycle.', stock: 20 },
      { name: 'Tulsi (Holy Basil)',  price: 99,   category: 'Outdoor', image: 'tulsi.jpg',           description: 'Sacred and medicinal plant. Used in cooking and Ayurvedic medicine.', care_info: 'Water daily. Full sunlight. Pinch off flowers to encourage leaf growth.', stock: 60 },
      { name: 'Marigold',            price: 79,   category: 'Outdoor', image: 'marigold.jpg',        description: 'Bright orange and yellow flowers that repel insects. Perfect for borders and pots.', care_info: 'Water regularly. Full sun. Deadhead spent flowers for continuous blooming.', stock: 80 },
      { name: 'Tomato Seeds',        price: 49,   category: 'Seeds',   image: 'tomato-seeds.jpg',    description: 'Premium hybrid tomato seeds. Germination rate 90%+. Suitable for pots and ground.', care_info: 'Sow 0.5cm deep. Keep moist. Germination in 7-14 days. Full sun after sprouting.', stock: 200 },
      { name: 'Sunflower Seeds',     price: 59,   category: 'Seeds',   image: 'sunflower-seeds.jpg', description: 'Giant sunflower seeds that grow up to 6 feet tall. Great for gardens and kids.', care_info: 'Direct sow in sunny spot. Water regularly. Grows 2-4 feet in 2 months.', stock: 150 },
      { name: 'Coriander Seeds',     price: 39,   category: 'Seeds',   image: 'coriander-seeds.jpg', description: 'Fresh kitchen herb seeds. Fast growing and perfect for container gardening.', care_info: 'Sow directly in pot. Keep moist. Harvest in 3-4 weeks. Successive sowing recommended.', stock: 300 },
      { name: 'Terracotta Pot 6"',   price: 199,  category: 'Pots',   image: 'terracotta-pot.jpg',  description: 'Classic terracotta pot with drainage hole. Breathable material ideal for most plants.', care_info: 'Soak before first use. Has drainage hole. Suitable for indoor and outdoor plants.', stock: 45 },
      { name: 'Ceramic Planter White', price: 449, category: 'Pots',  image: 'ceramic-pot.jpg',     description: 'Minimalist white ceramic planter. Glazed finish. Perfect for succulents and small plants.', care_info: 'Drainage hole included. Wipe clean with damp cloth. Indoor use recommended.', stock: 25 },
      { name: 'Hanging Basket',      price: 299,  category: 'Pots',   image: 'hanging-basket.jpg',  description: 'Coco fiber lined hanging basket. Perfect for trailing plants and ferns.', care_info: 'Water frequently as dries out fast. Liner retains moisture. Hook included.', stock: 35 },
      { name: 'Aloe Vera',           price: 249,  category: 'Indoor',  image: 'aloe-vera.jpg',       description: 'Medicinal succulent with healing gel. Low maintenance and great for skin care.', care_info: 'Water every 2-3 weeks. Bright indirect light. Well-draining soil essential.', stock: 40 },
      { name: 'Lavender',            price: 349,  category: 'Outdoor', image: 'lavender.jpg',        description: 'Fragrant purple flowers. Attracts butterflies and repels mosquitoes naturally.', care_info: 'Water sparingly. Full sun. Well-draining soil. Prune after flowering.', stock: 22 },
      { name: 'Fiddle Leaf Fig',     price: 899,  category: 'Indoor',  image: 'fiddle-leaf.jpg',     description: 'Trendy statement plant with large violin-shaped leaves. Perfect for living rooms.', care_info: 'Water weekly. Bright indirect light. Wipe leaves monthly. Avoid cold drafts.', stock: 15 },
    ]);
    console.log('🌱 Sample plants seeded');
  }
}

module.exports = { initDB, User, Plant, Order, EmailOTP, AIPlantRequest, Chat, AISetting };
