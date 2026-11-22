import {test} from 'node:test'
import assert from 'node:assert/strict'
import {passwordError} from '../src/utils/password.js'
test('new passwords require eight characters, a letter and a number',()=>{
 for(const value of ['','abc1234','123456789','abcdefgh','!!!!!!12'])assert(passwordError(value))
 for(const value of ['abcde123','كلمةمرور١','a1'+'x'.repeat(70)])assert.equal(passwordError(value),'')
 assert(passwordError('a1'+'x'.repeat(71)))
 assert(passwordError('ح1'+'ح'.repeat(40)))
})
