const { Plant } = require('../config/db');
const { UPLOAD_DIR } = require('../config/paths');
const path = require('path');
const fs   = require('fs');

async function getAllPlants(req, res) {
  const { category, search, sort } = req.query;
  const filter = {};

  if (category && category !== 'All') filter.category = category;

  if (search) {
    filter.$or = [
      { name:        { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const sortMap = {
    price_asc:  { price: 1 },
    price_desc: { price: -1 },
    name:       { name: 1 },
  };
  const sortOpt = sortMap[sort] || { _id: 1 };

  const plants = await Plant.find(filter).sort(sortOpt);
  res.json({ success: true, plants });
}

async function getPlantById(req, res) {
  const plant = await Plant.findById(req.params.id);
  if (!plant) return res.status(404).json({ success: false, message: 'Plant not found' });
  res.json({ success: true, plant });
}

async function getCategories(req, res) {
  const categories = await Plant.distinct('category');
  res.json({ success: true, categories: ['All', ...categories.sort()] });
}

async function addPlant(req, res) {
  const { name, price, category, description, care_info, stock, unit } = req.body;
  const image = req.file ? req.file.filename : 'default-plant.jpg';

  if (!name || !price || !category) {
    return res.status(400).json({ success: false, message: 'Name, price, and category are required' });
  }

  const plant = await Plant.create({
    name, price: parseFloat(price), category, image,
    description: description || '',
    care_info:   care_info   || '',
    stock:       parseInt(stock) || 0,
    unit:        unit || 'per plant',
  });

  res.json({ success: true, message: 'Plant added successfully', plant });
}

async function updatePlant(req, res) {
  const { name, price, category, description, care_info, stock, unit } = req.body;
  const { id } = req.params;

  const plant = await Plant.findById(id);
  if (!plant) return res.status(404).json({ success: false, message: 'Plant not found' });

  if (req.file) {
    if (plant.image && plant.image !== 'default-plant.jpg') {
      const oldPath = path.join(UPLOAD_DIR, plant.image);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    plant.image = req.file.filename;
  }

  if (name        !== undefined) plant.name        = name;
  if (price       !== undefined) plant.price       = parseFloat(price);
  if (category    !== undefined) plant.category    = category;
  if (description !== undefined) plant.description = description;
  if (care_info   !== undefined) plant.care_info   = care_info;
  if (stock       !== undefined) plant.stock       = parseInt(stock);
  if (unit        !== undefined) plant.unit        = unit;

  await plant.save();
  res.json({ success: true, message: 'Plant updated', plant });
}

async function deletePlant(req, res) {
  const plant = await Plant.findById(req.params.id);
  if (!plant) return res.status(404).json({ success: false, message: 'Plant not found' });

  if (plant.image && plant.image !== 'default-plant.jpg') {
    const imgPath = path.join(UPLOAD_DIR, plant.image);
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }

  await Plant.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Plant deleted' });
}

module.exports = { getAllPlants, getPlantById, getCategories, addPlant, updatePlant, deletePlant };
