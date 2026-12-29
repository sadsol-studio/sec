import {test} from 'node:test';import assert from 'node:assert/strict';
import {byteValue,byteBits} from '../app/practice/byte-model.ts';
test('all byte representations round-trip',()=>{for(let n=0;n<256;n++){const bits=byteBits(n);assert.equal(bits.length,8);assert.equal(byteValue(bits),n)}});
test('byte model rejects invalid numbers and bit arrays',()=>{for(const n of [-1,256,0.5,NaN])assert.throws(()=>byteBits(n));assert.throws(()=>byteValue([0,1]));assert.throws(()=>byteValue([0,0,0,0,0,0,0,2]));});
