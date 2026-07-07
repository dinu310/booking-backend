import mongoose from 'mongoose';

const punchItemSchema = new mongoose.Schema({
  item: {
    type: String,
    required: true
  },
  completed: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    default: ''
  }
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true
  },
  title: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  dateTime: {
    type: Date,
    default: Date.now
  },
  registerDate: {
    type: Date,
    default: Date.now
  },
  entryType: {
    type: String,
    enum: ['booked', 'packed'],
    default: 'booked'
  },
  bookerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  packerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'packing', 'completed'],
    default: 'pending'
  },
  punchList: [punchItemSchema],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Order = mongoose.model('Order', orderSchema);
export default Order;
