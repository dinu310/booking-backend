import express from 'express';
import { dbAdapter } from '../models/dbAdapter.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// @desc    Get all packers and their statistics
// @route   GET /api/packers
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const packers = await dbAdapter.getUsersByRole(['packer', 'user', 'booker']);
    const orders = await dbAdapter.findOrders({});

    // Add stats to packers
    const packersWithStats = packers.map(packer => {
      const packerId = packer.id || packer._id;
      const packerOrders = orders.filter(o => o.packerId === packerId);
      const activeOrders = packerOrders.filter(o => o.status === 'packing').length;
      const completedOrders = packerOrders.filter(o => o.status === 'completed').length;
      
      return {
        _id: packer._id || packer.id,
        id: packer.id || packer._id,
        name: packer.name,
        email: packer.email,
        activeOrders,
        completedOrders
      };
    });

    res.json(packersWithStats);
  } catch (error) {
    console.error('Error fetching packers:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
