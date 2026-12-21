async function handleOverflow(trx, slot, capacity, schedule) {
  // Keep the highest priorities in place and offer remaining seats in priority order.
  const overflow = await trx('tokens')
    .where({ slot_id: slot.id, status: 'ACTIVE' })
    .orderBy(['priority', 'id'])
    .offset(capacity);
  if (!overflow.length) return;

  const alternatives = schedule.filter(s => s.id !== slot.id && s.doctor_status === 'AVAILABLE');
  const counts = await trx('tokens').whereIn('slot_id', alternatives.map(s => s.id))
    .where('status', 'ACTIVE').groupBy('slot_id').select('slot_id').count('* as used');
  const used = new Map(counts.map(row => [row.slot_id, Number(row.used)]));

  for (const token of overflow) {
    const next = alternatives.find(s => (used.get(s.id) || 0) < s.effective_capacity);
    if (next) used.set(next.id, (used.get(next.id) || 0) + 1);
    await trx('tokens').where({ id: token.id }).update(next
      ? { slot_id: next.id, doctor_id: next.doctor_id }
      : { status: 'WAITLISTED' });
  }
}

module.exports = { handleOverflow };
