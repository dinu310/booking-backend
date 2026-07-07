import express from 'express';
import { dbAdapter } from '../models/dbAdapter.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get all orders (filtered based on role)
// @route   GET /api/orders
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    
    // If the logged in user is a booker, they can see all orders they booked.
    // If a packer, we can show them orders assigned to them or unassigned orders.
    // For convenience in this business app, let's let everyone see all orders, but flag assignments.
    // Or we can filter:
    if (req.user.role === 'packer') {
      // Packers can see everything to assign themselves, or we can filter based on query params
      if (req.query.assignedOnly === 'true') {
        filter.packerId = req.user.id || req.user._id;
      }
    } else if (req.user.role === 'booker') {
      if (req.query.myBookings === 'true') {
        filter.bookerId = req.user.id || req.user._id;
      }
    }

    const orders = await dbAdapter.findOrders(filter);
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Get single order details
// @route   GET /api/orders/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await dbAdapter.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Create a new order entry
// @route   POST /api/orders
// @access  Private (Booker or Packer)
router.post('/', protect, async (req, res) => {
  const { orderNumber, dateTime, registerDate, entryType, description, punchList, packerId } = req.body;

  if (!orderNumber) {
    return res.status(400).json({ message: 'Order Number is required' });
  }

  try {
    const creatorId = req.user.id || req.user._id;
    const isPackedType = entryType === 'packed';

    const orderData = {
      orderNumber,
      title: `Order #${orderNumber}`,
      description: description || '',
      dateTime: dateTime || new Date(),
      registerDate: registerDate || new Date(),
      entryType: isPackedType ? 'packed' : 'booked',
      bookerId: isPackedType ? null : creatorId,
      packerId: isPackedType ? creatorId : null,
      punchList: punchList || [],
      status: isPackedType ? 'completed' : 'pending'
    };

    const newOrder = await dbAdapter.createOrder(orderData);
    res.status(201).json(newOrder);
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Update order assignment or status
// @route   PUT /api/orders/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  const { status, packerId, bookerId } = req.body;

  try {
    const order = await dbAdapter.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const updateObj = {};
    if (status) {
      if (!['pending', 'packing', 'completed'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status value' });
      }
      updateObj.status = status;
    }

    if (packerId !== undefined) {
      // Both bookers can assign, and packers can self-assign
      updateObj.packerId = packerId === '' ? null : packerId;
      if (packerId && order.status === 'pending') {
        updateObj.status = 'packing';
      }
    }

    if (bookerId !== undefined) {
      updateObj.bookerId = bookerId === '' ? null : bookerId;
    }

    const updatedOrder = await dbAdapter.updateOrder(req.params.id, updateObj);
    res.json(updatedOrder);
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @desc    Update punch list items
// @route   PUT /api/orders/:id/punch
// @access  Private
router.put('/:id/punch', protect, async (req, res) => {
  const { punchList } = req.body;

  if (!Array.isArray(punchList)) {
    return res.status(400).json({ message: 'Punch list must be an array' });
  }

  try {
    const order = await dbAdapter.findOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Update punch list
    const updateObj = { punchList };

    // Automatically transition status to 'packing' if items are checked but it's still 'pending'
    const hasCompletedItems = punchList.some(item => item.completed);
    const allCompleted = punchList.every(item => item.completed);
    
    if (order.status === 'pending' && hasCompletedItems) {
      updateObj.status = 'packing';
    } else if (order.status === 'packing' && allCompleted && punchList.length > 0) {
      updateObj.status = 'completed';
    } else if (order.status === 'completed' && !allCompleted) {
      updateObj.status = 'packing';
    }

    const updatedOrder = await dbAdapter.updateOrder(req.params.id, updateObj);
    res.json(updatedOrder);
  } catch (error) {
    console.error('Error updating punch list:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
