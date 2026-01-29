const db = require('../db');
const {
  handleOverflow,
  handleDoctorAbsent
} = require('../services/reallocation.service');

async function updateDoctorStatus(req, res) {
  try {
    // ✅ ALWAYS extract req.body FIRST
    const { slot_id, status, delay_minutes = 0 } = req.body;

    if (!slot_id || !status) {
      return res.status(400).json({ error: 'slot_id and status are required' });
    }

    const slot = await db('slots').where({ id: slot_id }).first();
    if (!slot) {
      return res.status(404).json({ error: 'Slot not found' });
    }

    let newEffectiveCapacity = slot.max_capacity;

    if (status === 'DELAYED') {
      const reduction = Math.floor(delay_minutes / 15);
      newEffectiveCapacity = Math.max(slot.max_capacity - reduction, 0);
    }

    if (status === 'ABSENT') {
      newEffectiveCapacity = 0;
    }

    // ✅ Update slot first
    await db('slots')
      .where({ id: slot_id })
      .update({
        doctor_status: status,
        effective_capacity: newEffectiveCapacity
      });

    // ✅ Then reallocation logic
    if (status === 'ABSENT') {
      await handleDoctorAbsent(slot_id);
    } else {
      await handleOverflow(slot_id);
    }

    res.json({
      slot_id,
      status,
      effective_capacity: newEffectiveCapacity
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}

module.exports = { updateDoctorStatus };
