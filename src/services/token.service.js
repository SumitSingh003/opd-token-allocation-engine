const db = require('../db');
const PRIORITY = require('../utils/priority');
const { randomUUID: uuid } = require('node:crypto');

async function createToken({ patient_id, slot_id, source } = {}) {
  if (!patient_id || !slot_id || typeof source !== 'string' || !Object.hasOwn(PRIORITY, source)) {
    throw new Error('patient_id, slot_id and a valid source are required');
  }
  const priority = PRIORITY[source];

  return db.transaction(async (trx) => {
    // lock slot row
    const slot = await trx('slots')
        .where({ id: slot_id })
        .first()
        .forUpdate();

    if (!slot) {
        throw new Error('Invalid slot');
    }

    if (slot.doctor_status === 'ABSENT') {
        throw new Error('Doctor absent for this slot');
    }

    const activeTokens = await trx('tokens')
      .where({ slot_id, status: 'ACTIVE' })
      .orderBy('priority', 'desc');

    const tokenId = uuid();

    // capacity available
    if (activeTokens.length < slot.effective_capacity){
      await trx('tokens').insert({
        id: tokenId,
        patient_id,
        slot_id,
        doctor_id: slot.doctor_id,
        priority,
        source,
        status: 'ACTIVE'
      });
      return { tokenId, status: 'ACTIVE' };
    }

    // slot full → try preemption
    const lowest = activeTokens[0];

    if (lowest && priority < lowest.priority) {
      await trx('tokens')
        .where({ id: lowest.id })
        .update({ status: 'WAITLISTED' });

      await trx('tokens').insert({
        id: tokenId,
        patient_id,
        slot_id,
        doctor_id: slot.doctor_id,
        priority,
        source,
        status: 'ACTIVE'
      });

      return { tokenId, status: 'ACTIVE (PREEMPTED)' };
    }

    // else waitlist
    await trx('tokens').insert({
      id: tokenId,
      patient_id,
      slot_id,
      doctor_id: slot.doctor_id,
      priority,
      source,
      status: 'WAITLISTED'
    });

    return { tokenId, status: 'WAITLISTED' };
  });
}

module.exports = { createToken };
