import { readFileSync } from 'node:fs'
import { SOUTH, WEST, NORTH, EAST } from '../../src/city.js'

const STALE_DAYS = 60
const DAY = 86400000
const TYPES = ['motor', 'sail', 'catamaran', 'fishing', 'tender']
const CONFIDENCE = ['high', 'medium', 'low']
const MARINAS = ['port-vell', 'vela', 'reial-club-maritim', 'reial-club-nautic', 'pescadors', 'golondrines']
const OUTSIDE_MARINAS = ['moll-bosch-i-alsina', 'mb92', 'barcelona-nautic-center']

const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
const isLink = value => /^https:\/\/\S/.test(value)
const isColour = value => /^#[0-9a-f]{6}$/i.test(value)
const isText = value => typeof value === 'string' && value.trim() !== ''
const within = (low, high) => value => typeof value === 'number' && value >= low && value <= high
const unknownOr = test => value => value === null || test(value)
const listOf = test => value => Array.isArray(value) && value.every(test)

const VESSEL_RULES = {
  id: value => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value),
  name: isText,
  builder: unknownOr(isText),
  model: unknownOr(isText),
  year: unknownOr(value => Number.isInteger(value) && value >= 1850 && value <= 2100),
  type: value => TYPES.includes(value),
  length: within(3, 200),
  beam: within(1, 30),
  draught: unknownOr(within(0, 12)),
  height: unknownOr(within(1, 100)),
  decks: unknownOr(value => Number.isInteger(value) && value >= 1 && value <= 9),
  hull: unknownOr(isColour),
  superstructure: unknownOr(isColour),
  features: listOf(isText),
  photos: listOf(isLink),
  specs: listOf(isLink),
}

const OBSERVED_RULES = {
  marina: value => [...MARINAS, ...OUTSIDE_MARINAS].includes(value),
  berth: unknownOr(isText),
  lat: unknownOr(within(SOUTH, NORTH)),
  lon: unknownOr(within(WEST, EAST)),
  bearing: unknownOr(value => within(0, 359.999)(value)),
  date: isDate,
  source: isLink,
  confidence: value => CONFIDENCE.includes(value),
  note: value => typeof value === 'string',
}

const broken = (record, rules, where) => Object.entries(rules)
  .filter(([field, test]) => !(field in record) || !test(record[field]))
  .map(([field]) => `${where}${field} = ${JSON.stringify(record[field])}`)

/**
 * Checks a fleet against the shared interface of docs/PORT-FLEET.md.
 * Returns one line per fault; an empty list means the fleet is valid.
 */
export function faults(fleet, today) {
  const found = isDate(fleet.made) ? [] : [`made = ${JSON.stringify(fleet.made)}`]
  if (!Array.isArray(fleet.vessels)) return [...found, 'vessels is not a list']
  const ids = new Set()
  for (const vessel of fleet.vessels) {
    const name = vessel.id ?? vessel.name ?? '(no id)'
    if (ids.has(vessel.id)) found.push(`${name}: id is used twice`)
    ids.add(vessel.id)
    found.push(...broken(vessel, VESSEL_RULES, `${name}: `))
    const observed = vessel.observed ?? {}
    found.push(...broken(observed, OBSERVED_RULES, `${name}: observed.`))
    if ((observed.lat === null) !== (observed.lon === null)) found.push(`${name}: observed has only one of lat and lon`)
    if (Date.parse(observed.date) > today) found.push(`${name}: observed.date is in the future`)
    for (const field of vessel.estimated ?? []) {
      if ((vessel[field] ?? null) === null) found.push(`${name}: estimated names ${field}, which has no value`)
    }
  }
  return found
}

export const stale = (fleet, today) => fleet.vessels
  .map(vessel => ({ vessel, days: Math.floor((today - Date.parse(vessel.observed.date)) / DAY) }))
  .filter(({ days }) => days > STALE_DAYS)
  .sort((a, b) => b.days - a.days)

if (import.meta.main) {
  const path = process.argv[2] ?? new URL('../../public/data/port/fleet.json', import.meta.url)
  const fleet = JSON.parse(readFileSync(path, 'utf8'))
  const today = Date.now()
  const found = faults(fleet, today)
  if (found.length) {
    console.error(`${path}: ${found.length} faults\n${found.map(line => `  ${line}`).join('\n')}`)
    process.exit(1)
  }
  const perMarina = Map.groupBy(fleet.vessels, vessel => vessel.observed.marina)
  console.log(`${fleet.vessels.length} vessels, valid, made ${fleet.made}`)
  for (const [marina, vessels] of perMarina) console.log(`  ${marina}: ${vessels.length}`)
  const old = stale(fleet, today)
  console.log(old.length ? `Seen more than ${STALE_DAYS} days ago:` : `No sighting is older than ${STALE_DAYS} days.`)
  for (const { vessel, days } of old) console.log(`  ${vessel.name}: ${days} days (${vessel.observed.date}), ${vessel.observed.source}`)
}
