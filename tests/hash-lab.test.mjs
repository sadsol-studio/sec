import {test} from 'node:test';import assert from 'node:assert/strict';
import {hashText,compareDigest,referenceDigest} from '../app/practice/hash-lab.ts';
test('SHA-256 matches reference for exact UTF-8 bytes only',async()=>{
 assert.equal(await hashText('hello'),referenceDigest);
 assert.notEqual(await hashText('Hello'),referenceDigest);
 assert.notEqual(await hashText('hello\n'),referenceDigest);
 assert.equal(await hashText(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
 assert.equal(compareDigest(await hashText('hello')),true);
 assert.equal(compareDigest(await hashText('Hello')),false);
});
