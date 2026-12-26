// Lets CI split one slow test file between several jobs. SHARD=2/4 runs every 4th test, starting at the 2nd, and marks
// the others as skipped; with SHARD unset every test runs, as before. Each test goes to exactly one shard, so the
// shards of a file together run all of it. Import `it` or `test` from here instead of from node:test.
import { it as plainIt, test as plainTest } from 'node:test'

const [index, of] = (process.env.SHARD ?? '1/1').split('/').map(Number)
if (!Number.isInteger(index) || !Number.isInteger(of) || index < 1 || index > of) throw new Error(`SHARD must look like 2/4, not "${process.env.SHARD}"`)

let seen = 0
const split = (base) => (name, ...rest) => {
  if (seen++ % of === index - 1) return base(name, ...rest)
  const fn = rest.pop()
  return base(name, { ...rest[0], skip: `shard ${index}/${of}` }, fn)
}

export const it = split(plainIt)
export const test = split(plainTest)
