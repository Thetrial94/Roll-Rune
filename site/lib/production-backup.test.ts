import { describe, expect, it } from 'vitest';
import { encode, decode, rowHash, collectionHash, seal, unseal } from '../scripts/production-backup';
import type { AttributeValue } from '@aws-sdk/client-dynamodb';

describe('production backup representation', () => {
  it('encrypts each object independently and rejects tampering or the wrong recovery key', () => {
    const secret = 'a'.repeat(48), data = Buffer.from('private account data');
    const a = seal(data, secret), b = seal(data, secret);
    expect(a.equals(b)).toBe(false);
    expect(a.includes(data)).toBe(false);
    expect(unseal(a, secret)).toEqual(data);
    expect(() => unseal(a, 'b'.repeat(48))).toThrow();
    a[a.length - 1] ^= 1;
    expect(() => unseal(a, secret)).toThrow();
  });
  it('round-trips binary, arbitrary precision numbers, sets, empty and nested attributes', () => {
    const row: Record<string, AttributeValue> = { id: { S: 'account' }, big: { N: '123456789012345678901234567890.123' },
      data: { B: Buffer.from([0, 255, 17]) }, bool: { BOOL: false }, nil: { NULL: true },
      set: { BS: [Buffer.from('b'), Buffer.from('a')] }, ns: { NS: ['9', '1'] }, ss: { SS: ['b', 'a'] },
      nested: { M: { __rnr_binary__: { S: 'preserve this user key' }, empty: { S: '' }, list: { L: [{ N: '1' }, { S: '' }] } } } };
    const restored = decode(JSON.parse(JSON.stringify(encode(row)))) as typeof row;
    expect(rowHash(restored)).toBe(rowHash(row));
    expect(restored.big.N).toBe(row.big.N);
    expect(Buffer.from(restored.data.B!)).toEqual(Buffer.from([0, 255, 17]));
    expect(restored.nested.M?.__rnr_binary__.S).toBe('preserve this user key');
  });
  it('ignores item, attribute and set order but detects changed content or lost duplicates', () => {
    const a = { id: { S: 'x' }, tags: { SS: ['a', 'b'] } };
    const b = { tags: { SS: ['b', 'a'] }, id: { S: 'x' } };
    expect(rowHash(a)).toBe(rowHash(b));
    const h = rowHash(a), other = rowHash({ id: { S: 'y' } });
    expect(collectionHash([h, other])).toBe(collectionHash([other, h]));
    expect(collectionHash([h, h])).not.toBe(collectionHash([h]));
    expect(rowHash({ id: { S: 'changed' } })).not.toBe(h);
  });
});
