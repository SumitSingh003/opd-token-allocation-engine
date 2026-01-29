const db = require('../db');

async function findAlternativeSlot(token) {
  // 1️⃣ Get original doctor
  const originalDoctor = await db('doctors')
    .where({ id: token.doctor_id })
    .first();

  if (!originalDoctor) return null;

  // 2️⃣ Get original slot
  const originalSlot = await db('slots')
    .where({ id: token.slot_id })
    .first();

  if (!originalSlot) return null;

  // 3️⃣ SAME TIME SLOT, SAME SPECIALIZATION
  const sameTimeSlots = await db('slots')
    .join('doctors', 'slots.doctor_id', 'doctors.id')
    .where('doctors.specialization', originalDoctor.specialization)
    .where('slots.start_time', originalSlot.start_time)
    .whereNot('slots.id', token.slot_id)
    .where('slots.doctor_status', 'AVAILABLE')
    .select('slots.*');

  for (const slot of sameTimeSlots) {
    const activeCount = await db('tokens')
      .where({ slot_id: slot.id, status: 'ACTIVE' })
      .count('* as count');

    if (Number(activeCount[0].count) < slot.effective_capacity) {
      return slot; // ✅ VALID SLOT
    }
  }

  // 4️⃣ NEXT SLOT (TIME-BASED)
  const nextSlots = await db('slots')
    .join('doctors', 'slots.doctor_id', 'doctors.id')
    .where('doctors.specialization', originalDoctor.specialization)
    .where('slots.start_time', '>', originalSlot.start_time)
    .where('slots.doctor_status', 'AVAILABLE')
    .orderBy('slots.start_time')
    .select('slots.*');

  for (const slot of nextSlots) {
    const activeCount = await db('tokens')
      .where({ slot_id: slot.id, status: 'ACTIVE' })
      .count('* as count');

    if (Number(activeCount[0].count) < slot.effective_capacity) {
      return slot; // ✅ VALID SLOT
    }
  }

  // 5️⃣ NO SAFE SLOT FOUND
  return null;
}

module.exports = { findAlternativeSlot };
