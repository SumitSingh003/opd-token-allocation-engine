const db = require('../db');
const { findAlternativeSlot } = require('./slotFinder.service');


async function handleOverflow(slotId) {
  const slot = await db('slots').where({ id: slotId }).first();

  const active = await db('tokens')
    .where({ slot_id: slotId, status: 'ACTIVE' })
    .orderBy('priority', 'desc');

  if (active.length <= slot.effective_capacity) return;

  const overflowCount = active.length - slot.effective_capacity;
  const overflowTokens = active.slice(0, overflowCount);

  for (const token of overflowTokens) {
    const newSlot = await findAlternativeSlot(token);

    if (newSlot && newSlot.id) {
      await db('tokens')
        .where({ id: token.id })
        .update({
          slot_id: newSlot.id,
          doctor_id: newSlot.doctor_id,
          status: 'ACTIVE'
        });
    } else {
      await db('tokens')
        .where({ id: token.id })
        .update({ status: 'WAITLISTED' });
    }
  }
}
async function handleDoctorAbsent(slotId) {
  const tokens = await db('tokens')
    .where({ slot_id: slotId, status: 'ACTIVE' })
    .orderBy('priority', 'desc');

  for (const token of tokens) {
    const newSlot = await findAlternativeSlot(token);

    if (newSlot && newSlot.id) {

      await db('tokens')
        .where({ id: token.id })
        .update({
          slot_id: newSlot.id,
          doctor_id: newSlot.doctor_id,
          status: 'ACTIVE'
        });
    } else {
      await db('tokens')
        .where({ id: token.id })
        .update({ status: 'WAITLISTED' });
    }
  }
}

module.exports = {
  handleOverflow,
  handleDoctorAbsent
};

