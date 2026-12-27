import { describe, expect, it } from 'vitest';
import gallopers from '../src/simulation/content/rides/gallopers.json' with { type: 'json' };
import pirate from '../src/simulation/content/themes/pirate.json' with { type: 'json' };
import { checkDefinitions, definitionProblems, readDefinitions } from './definitions.ts';

const files = readDefinitions('src/simulation/content');
const check = (changes: object) =>
  definitionProblems('rides', 'gallopers', { ...gallopers, ...changes });

describe('definition check', () => {
  it('accepts every definition in the game', () => {
    expect(files.length).toBeGreaterThan(9);
    expect(checkDefinitions(files)).toEqual([]);
  });

  it.each([
    ['a missing field', { name: undefined }, /name/],
    ['an unknown field', { speed: 4 }, /speed/],
    ['an unknown engine', { engine: 'trebuchet' }, /engine/],
    ['a price that is not whole pennies', { price: 2.5 }, /price/],
    ['more riders than seats', { capacity: 99 }, /capacity is 99, but there is room for 24/],
    ['an entrance inside the Ride', { entrance: { x: 2, z: 2 } }, /entrance must touch/],
    ['an entrance and exit in one place', { entrance: { x: 3, z: 5 } }, /cannot share/],
    ['an ID that does not match its file', { id: 'horses' }, /match the file name/],
    [
      'motion that would hit something',
      { motion: { ...gallopers.motion, rows: [{ ...gallopers.motion.rows[0], rise: 3 }] } },
      /through the deck/,
    ],
  ])('rejects %s', (_, changes, message) => {
    expect(check(changes).join('\n')).toMatch(message);
  });

  it.each([
    ['scenery that is not there', { scenery: [...pirate.scenery, 'kraken'] }, /called "kraken"/],
    ['scenery that is listed twice', { lamp: pirate.fence }, /listed twice/],
    ['a lamp that gives no light', { lamp: 'topiary' }, /must give light/],
    ['too little scenery', { scenery: ['topiary'] }, /scenery/],
  ])('rejects a theme with %s', (_, changes, message) => {
    const theme = files.find(({ id }) => id === 'pirate');
    if (!theme) throw new Error('There is no pirate theme');
    const others = files.filter((file) => file !== theme);
    const text = JSON.stringify({ ...pirate, ...changes });
    expect(checkDefinitions([...others, { ...theme, text }]).join('\n')).toMatch(message);
  });

  it('names the file, and catches broken JSON and repeated IDs', () => {
    const [first] = files;
    if (!first) throw new Error('There are no definitions');
    expect(checkDefinitions([{ ...first, text: '{' }])[0]).toContain(first.path);
    expect(checkDefinitions([first, first]).join('\n')).toMatch(/already used/);
  });
});
