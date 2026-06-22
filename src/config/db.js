const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

let isConnected = false;
let useFallback = false;

// Simple file-based database fallback that mimics Mongoose model APIs
class JsonDb {
  constructor(modelName) {
    this.modelName = modelName;
    this.filePath = path.join(__dirname, '..', '..', 'data', `${modelName.toLowerCase()}s.json`);
    this.ensureDirectoryExistence(this.filePath);
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2));
    }
  }

  ensureDirectoryExistence(filePath) {
    const dirname = path.dirname(filePath);
    if (fs.existsSync(dirname)) return true;
    this.ensureDirectoryExistence(dirname);
    fs.mkdirSync(dirname);
  }

  read() {
    try {
      if (!fs.existsSync(this.filePath)) {
        return [];
      }
      const data = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(data || '[]');
    } catch (e) {
      console.error(`Error reading database file for ${this.modelName}:`, e);
      return [];
    }
  }

  write(data) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
    } catch (e) {
      console.error(`Error writing database file for ${this.modelName}:`, e);
    }
  }

  async find(query = {}) {
    const items = this.read();
    return items.filter(item => this.matchesQuery(item, query));
  }

  async findOne(query = {}) {
    const items = this.read();
    return items.find(item => this.matchesQuery(item, query)) || null;
  }

  async findById(id) {
    const items = this.read();
    return items.find(item => item._id === id || item.id === id) || null;
  }

  async create(data) {
    const items = this.read();
    const newItem = {
      _id: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...data
    };
    items.push(newItem);
    this.write(items);
    return newItem;
  }

  async findByIdAndUpdate(id, update, options = { new: true }) {
    const items = this.read();
    const index = items.findIndex(item => item._id === id || item.id === id);
    if (index === -1) return null;

    const item = items[index];
    let updatedItem = { ...item };

    if (update.$set) {
      updatedItem = { ...updatedItem, ...update.$set };
    } else if (update.$inc) {
      for (const key in update.$inc) {
        updatedItem[key] = (Number(updatedItem[key]) || 0) + Number(update.$inc[key]);
      }
    } else if (update.$push) {
      for (const key in update.$push) {
        if (!Array.isArray(updatedItem[key])) updatedItem[key] = [];
        updatedItem[key].push(update.$push[key]);
      }
    } else if (update.$pull) {
      for (const key in update.$pull) {
        if (Array.isArray(updatedItem[key])) {
          updatedItem[key] = updatedItem[key].filter(val => {
            if (val && typeof val === 'object' && typeof update.$pull[key] === 'object') {
              return JSON.stringify(val) !== JSON.stringify(update.$pull[key]);
            }
            return val !== update.$pull[key];
          });
        }
      }
    } else {
      updatedItem = { ...updatedItem, ...update };
    }

    updatedItem.updatedAt = new Date().toISOString();
    items[index] = updatedItem;
    this.write(items);
    return updatedItem;
  }

  async updateOne(query, update, options = {}) {
    const items = this.read();
    const index = items.findIndex(item => this.matchesQuery(item, query));
    if (index === -1) return { n: 0, nModified: 0, ok: 0 };

    await this.findByIdAndUpdate(items[index]._id, update, options);
    return { n: 1, nModified: 1, ok: 1 };
  }

  async updateMany(query, update, options = {}) {
    const items = this.read();
    let count = 0;
    for (let i = 0; i < items.length; i++) {
      if (this.matchesQuery(items[i], query)) {
        await this.findByIdAndUpdate(items[i]._id, update, options);
        count++;
      }
    }
    return { n: count, nModified: count, ok: 1 };
  }

  async deleteOne(query = {}) {
    const items = this.read();
    const index = items.findIndex(item => this.matchesQuery(item, query));
    if (index === -1) return { n: 0, deletedCount: 0 };
    items.splice(index, 1);
    this.write(items);
    return { n: 1, deletedCount: 1 };
  }

  async deleteMany(query = {}) {
    let items = this.read();
    const originalLength = items.length;
    items = items.filter(item => !this.matchesQuery(item, query));
    this.write(items);
    return { deletedCount: originalLength - items.length };
  }

  async countDocuments(query = {}) {
    const items = this.read();
    return items.filter(item => this.matchesQuery(item, query)).length;
  }

  matchesQuery(item, query) {
    for (const key in query) {
      const queryVal = query[key];
      
      // Simple operator checks
      if (queryVal && typeof queryVal === 'object' && !Array.isArray(queryVal)) {
        for (const op in queryVal) {
          const val = queryVal[op];
          if (op === '$in') {
            if (!Array.isArray(val) || !val.includes(item[key])) return false;
          } else if (op === '$nin') {
            if (!Array.isArray(val) || val.includes(item[key])) return false;
          } else if (op === '$gt') {
            if (item[key] <= val) return false;
          } else if (op === '$gte') {
            if (item[key] < val) return false;
          } else if (op === '$lt') {
            if (item[key] >= val) return false;
          } else if (op === '$lte') {
            if (item[key] > val) return false;
          } else if (op === '$ne') {
            if (item[key] === val) return false;
          }
        }
      } else {
        // Direct value comparison
        if (item[key] !== queryVal) return false;
      }
    }
    return true;
  }
}

let dbInitialized = false;

const connectDB = async () => {
  if (dbInitialized) return;
  const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/english-learning-platform';
  console.log('Connecting to database...');
  try {
    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 2500,
      connectTimeoutMS: 2500
    });
    console.log('MongoDB database connected successfully.');
    isConnected = true;
    useFallback = false;
  }
  catch (error) {
 console.error('MONGODB ERROR:', error);
  console.warn('MongoDB connection failed. Falling back to self-contained JSON-file database.');
    isConnected = false;
    useFallback = true;
  }
  dbInitialized = true;
};

const getModel = (modelName, schema) => {
  // If not initialized yet, determine fallback mode based on env, but we assume true until connected
  if (!dbInitialized) {
    // If running in development and we haven't connected, check if mongoURI is provided.
    // To be safe, if we don't call connectDB first, default to fallback
    useFallback = true;
  }
  if (useFallback) {
    return new JsonDb(modelName);
  }
  try {
    return mongoose.model(modelName);
  } catch (e) {
    return mongoose.model(modelName, schema);
  }
};

module.exports = {
  connectDB,
  getModel,
  isFallback: () => useFallback
};
