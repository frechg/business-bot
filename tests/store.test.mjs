import test from 'node:test'
import assert from 'node:assert/strict'
import {clean} from '../src/store.js'
test('requires an order control for each selected sweater',()=>{
 assert.throws(()=>clean('<button data-order="cream">Choose</button>',['cream','rust']))
})
test('keeps product controls and removes untrusted scripts and remote images',()=>{
 const html=clean('<script>alert(1)</script><img src="https://example.org/x"><button onclick="alert(1)" data-order="cream">Choose</button>',['cream'])
 assert.match(html,/data-order="cream"/)
 assert.doesNotMatch(html,/alert|example.org|onclick/)
})
