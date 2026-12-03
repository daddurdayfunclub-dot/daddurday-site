// Cost picker for event forms: Free or Paid, then the amount and what it's per.
import { PRICE_PER } from '../lib/events'

export default function CostField({ value, onChange, id = 'cost' }) {
  const { paid, amount, per } = value
  const set = patch => onChange({ ...value, ...patch })
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={`${id}-mode`}>Cost</label>
      <div className="cost-field">
        <select id={`${id}-mode`} className="form-select" value={paid ? 'paid' : 'free'} onChange={e => set({ paid: e.target.value === 'paid' })}>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>
        {paid && <>
          <label className="cost-amount">
            <span aria-hidden="true">$</span>
            <input id={`${id}-amount`} className="form-input" type="number" inputMode="decimal" min="1" max="9999" step="0.01" value={amount}
              onChange={e => set({ amount: e.target.value })} placeholder="10" aria-label="Amount in dollars" />
          </label>
          <select className="form-select" value={per} onChange={e => set({ per: e.target.value })} aria-label="Charged">
            {Object.entries(PRICE_PER).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </>}
      </div>
      <div className="form-hint">{paid ? 'Collected in person (cash or Venmo). Whoever checks families in sees what each one owes.' : 'No charge to come.'}</div>
    </div>
  )
}

// Helpers to go between the form value and the event row
export const costFromEvent = ev => ({
  paid: Number(ev?.price_amount) > 0,
  amount: Number(ev?.price_amount) > 0 ? String(Number(ev.price_amount)) : '',
  per: ev?.price_per || 'family'
})
export function costError(c) {
  if (!c.paid) return ''
  const n = Number(c.amount)
  return !(n > 0) ? 'Enter how much it costs, or set Cost to Free.' : n >= 10000 ? 'That amount looks too high.' : ''
}
