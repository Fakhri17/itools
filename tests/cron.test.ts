import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { describeCron, getNextRuns, parseCron } from '@/lib/cron'

describe('cron', () => {
  it('parses macros, named ranges, and normalizes Sunday 7 to 0', () => {
    const daily = parseCron('@daily')
    assert.equal(daily.expression, '0 0 * * *')
    assert.equal(describeCron(daily), 'At 00:00.')

    const named = parseCron('*/15 9-17 * jan,dec mon-fri,7')
    assert.deepEqual(named.fields.minute.values, [0, 15, 30, 45])
    assert.deepEqual(named.fields.month.values, [1, 12])
    assert.deepEqual(named.fields.dayOfWeek.values, [0, 1, 2, 3, 4, 5])
  })

  it('computes upcoming scheduled runs accurately', () => {
    const parsed = parseCron('30 8 * * *')
    const from = new Date(2026, 0, 1, 8, 30, 0)
    const runs = getNextRuns(parsed, from, 3)

    assert.equal(runs.length, 3)
    assert.deepEqual(
      runs.map((d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]),
      [
        [2026, 1, 2, 8, 30],
        [2026, 1, 3, 8, 30],
        [2026, 1, 4, 8, 30],
      ],
    )
  })

  it('rejects invalid cron expressions', () => {
    assert.throws(() => parseCron(''), /Enter a cron expression/i)
    assert.throws(() => parseCron('@unknown'), /Unknown macro/i)
    assert.throws(() => parseCron('* * *'), /must have 5 fields/i)
    assert.throws(() => parseCron('60 * * * *'), /0–59/)
    assert.throws(() => parseCron('10-5 * * * *'), /reversed/i)
  })
})
