import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  formatRegisterValue,
  maxRegisterValueLength,
  parseRegisterValue,
  splitRegisterValue,
} from './registerValue.ts'

test('pads hexadecimal values to the register width and keeps one digit for zero', () => {
  assert.deepEqual(splitRegisterValue(0x401014n, 64, 'hex'), { padding: '0x0000000000', digits: '401014' })
  assert.deepEqual(splitRegisterValue(0n, 64, 'hex'), { padding: `0x${'0'.repeat(15)}`, digits: '0' })
  assert.deepEqual(splitRegisterValue(0xffff_ffffn, 32, 'hex'), { padding: '0x', digits: 'ffffffff' })
  assert.deepEqual(splitRegisterValue(0n, 64, 'decimal'), { padding: '', digits: '0' })
})

test('formats all 64 bits exactly', () => {
  assert.equal(formatRegisterValue(0xffff_ffff_ffff_ff80n, 'hex'), '0xffffffffffffff80')
  assert.equal(formatRegisterValue(0xffff_ffff_ffff_ff80n, 'decimal'), '18446744073709551488')
})

test('reserves room for the longest value in either radix', () => {
  assert.equal(maxRegisterValueLength(64), '-9223372036854775808'.length)
  assert.equal(maxRegisterValueLength(32), '-2147483648'.length)
  assert.equal(maxRegisterValueLength(8), '0xff'.length)
})

test('accepts the bounds of each width and rejects the next value', () => {
  const cases = [
    {
      bits: 64,
      hex: { largest: 'ffffffffffffffff', tooLarge: '10000000000000000', lowest: '-8000000000000000', tooLow: '-8000000000000001' },
      decimal: { largest: '18446744073709551615', tooLarge: '18446744073709551616', lowest: '-9223372036854775808', tooLow: '-9223372036854775809' },
    },
    {
      bits: 32,
      hex: { largest: 'ffffffff', tooLarge: '100000000', lowest: '-80000000', tooLow: '-80000001' },
      decimal: { largest: '4294967295', tooLarge: '4294967296', lowest: '-2147483648', tooLow: '-2147483649' },
    },
  ]
  for (const { bits, ...byRadix } of cases) {
    const error = `The value does not fit in ${bits} bits`
    for (const radix of ['hex', 'decimal'] as const) {
      const { largest, tooLarge, lowest, tooLow } = byRadix[radix]
      assert.deepEqual(parseRegisterValue(largest, bits, radix), { value: 2n ** BigInt(bits) - 1n }, largest)
      assert.deepEqual(parseRegisterValue(lowest, bits, radix), { value: 2n ** BigInt(bits - 1) }, lowest)
      assert.deepEqual(parseRegisterValue(tooLarge, bits, radix), { error }, tooLarge)
      assert.deepEqual(parseRegisterValue(tooLow, bits, radix), { error }, tooLow)
    }
  }
})

test('reads digits in the radix and lets 0x select hexadecimal', () => {
  assert.deepEqual(parseRegisterValue(' 20 ', 64, 'hex'), { value: 0x20n })
  assert.deepEqual(parseRegisterValue('0X2a', 64, 'hex'), { value: 0x2an })
  assert.deepEqual(parseRegisterValue('20', 64, 'decimal'), { value: 20n })
  assert.deepEqual(parseRegisterValue('0x20', 64, 'decimal'), { value: 0x20n })
  assert.deepEqual(parseRegisterValue('-1', 32, 'decimal'), { value: 0xffff_ffffn })
  assert.deepEqual(parseRegisterValue('-0x80', 64, 'hex'), { value: 0xffff_ffff_ffff_ff80n })
})

test('rejects text that is not a number in the radix', () => {
  for (const text of ['', '-', '0x', 'rax', '1 2', '--1', '1.5']) {
    assert.ok('error' in parseRegisterValue(text, 64, 'hex'), text)
    assert.ok('error' in parseRegisterValue(text, 64, 'decimal'), text)
  }
  assert.ok('error' in parseRegisterValue('2a', 64, 'decimal'))
})
