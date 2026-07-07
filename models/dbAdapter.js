import fs from 'fs';
import path from 'path';
import User from './User.js';
import Order from './Order.js';
import { getDbMode, getDataDir } from '../config/db.js';

// Helper functions for mock file operations
const readMockFile = (filename) => {
  const filePath = path.join(getDataDir(), filename);
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error(`Error reading mock file ${filename}:`, err);
    return [];
  }
};

const writeMockFile = (filename, data) => {
  const filePath = path.join(getDataDir(), filename);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error(`Error writing mock file ${filename}:`, err);
  }
};

export const dbAdapter = {
  // --- USER OPERATIONS ---

  async findUserByEmail(email) {
    if (getDbMode()) {
      const users = readMockFile('users.json');
      return users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
    } else {
      return await User.findOne({ email });
    }
  },

  async findUserById(id) {
    if (getDbMode()) {
      const users = readMockFile('users.json');
      return users.find(u => u.id === id || u._id === id) || null;
    } else {
      return await User.findById(id);
    }
  },

  async createUser(userObj) {
    if (getDbMode()) {
      const users = readMockFile('users.json');
      const newUser = {
        id: Math.random().toString(36).substring(2, 11),
        _id: Math.random().toString(36).substring(2, 11), // For consistency
        ...userObj,
        createdAt: new Date().toISOString()
      };
      users.push(newUser);
      writeMockFile('users.json', users);
      return newUser;
    } else {
      const user = new User(userObj);
      return await user.save();
    }
  },

  async getUsersByRole(role) {
    const roles = Array.isArray(role) ? role : [role];
    if (getDbMode()) {
      const users = readMockFile('users.json');
      return users.filter(u => roles.includes(u.role));
    } else {
      return await User.find({ role: { $in: roles } }).select('-password');
    }
  },

  // --- ORDER OPERATIONS ---

  async findOrders(filter = {}) {
    if (getDbMode()) {
      let orders = readMockFile('orders.json');
      
      // Filter logic for mock data
      if (filter.bookerId) {
        orders = orders.filter(o => o.bookerId === filter.bookerId);
      }
      if (filter.packerId) {
        orders = orders.filter(o => o.packerId === filter.packerId);
      }
      
      // Map user names for convenience
      const users = readMockFile('users.json');
      return orders.map(o => {
        const booker = users.find(u => u.id === o.bookerId || u._id === o.bookerId);
        const packer = users.find(u => u.id === o.packerId || u._id === o.packerId);
        return {
          ...o,
          bookerName: booker ? booker.name : 'Unassigned',
          packerName: packer ? packer.name : 'Unassigned'
        };
      });
    } else {
      // Mongoose populate query
      const query = {};
      if (filter.bookerId) query.bookerId = filter.bookerId;
      if (filter.packerId) query.packerId = filter.packerId;
      
      const orders = await Order.find(query)
        .populate('bookerId', 'name email')
        .populate('packerId', 'name email')
        .sort({ createdAt: -1 });
        
      return orders.map(o => {
        const orderObj = o.toObject();
        return {
          ...orderObj,
          bookerName: orderObj.bookerId ? orderObj.bookerId.name : 'Unassigned',
          packerName: orderObj.packerId ? orderObj.packerId.name : 'Unassigned',
          bookerId: orderObj.bookerId ? orderObj.bookerId._id : null,
          packerId: orderObj.packerId ? orderObj.packerId._id : null
        };
      });
    }
  },

  async findOrderById(id) {
    if (getDbMode()) {
      const orders = readMockFile('orders.json');
      const order = orders.find(o => o.id === id || o._id === id);
      if (!order) return null;
      
      const users = readMockFile('users.json');
      const booker = users.find(u => u.id === order.bookerId || u._id === order.bookerId);
      const packer = users.find(u => u.id === order.packerId || u._id === order.packerId);
      
      return {
        ...order,
        bookerName: booker ? booker.name : 'Unassigned',
        packerName: packer ? packer.name : 'Unassigned'
      };
    } else {
      const order = await Order.findById(id)
        .populate('bookerId', 'name email')
        .populate('packerId', 'name email');
      
      if (!order) return null;
      
      const orderObj = order.toObject();
      return {
        ...orderObj,
        bookerName: orderObj.bookerId ? orderObj.bookerId.name : 'Unassigned',
        packerName: orderObj.packerId ? orderObj.packerId.name : 'Unassigned',
        bookerId: orderObj.bookerId ? orderObj.bookerId._id : null,
        packerId: orderObj.packerId ? orderObj.packerId._id : null
      };
    }
  },

  async createOrder(orderObj) {
    if (getDbMode()) {
      const orders = readMockFile('orders.json');
      const newOrder = {
        id: Math.random().toString(36).substring(2, 11),
        _id: Math.random().toString(36).substring(2, 11),
        ...orderObj,
        status: 'pending',
        punchList: orderObj.punchList.map(item => ({
          id: Math.random().toString(36).substring(2, 11),
          _id: Math.random().toString(36).substring(2, 11),
          item: item.item,
          completed: false,
          notes: ''
        })),
        createdAt: new Date().toISOString()
      };
      orders.push(newOrder);
      writeMockFile('orders.json', orders);
      return newOrder;
    } else {
      const order = new Order(orderObj);
      await order.save();
      return order;
    }
  },

  async updateOrder(id, updateObj) {
    if (getDbMode()) {
      const orders = readMockFile('orders.json');
      const index = orders.findIndex(o => o.id === id || o._id === id);
      if (index === -1) return null;
      
      const updatedOrder = {
        ...orders[index],
        ...updateObj,
        updatedAt: new Date().toISOString()
      };
      orders[index] = updatedOrder;
      writeMockFile('orders.json', orders);
      return updatedOrder;
    } else {
      const order = await Order.findByIdAndUpdate(id, updateObj, { new: true })
        .populate('bookerId', 'name email')
        .populate('packerId', 'name email');
      return order;
    }
  }
};
