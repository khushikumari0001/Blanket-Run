import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,change,available} from './api/model.mjs'
const claim={type:'claim',name:'Lee',points:0,shelters:0,item:2,qty:24,version:0}
const reserved=change(initial(),claim)
const picked=change(reserved,{version:1,type:'pickup',id:1})
test('competing claims and capacity',()=>{
 assert.throws(()=>change(reserved,claim))
 assert.throws(()=>change(reserved,{...claim,version:1}))
 assert.throws(()=>change(initial(),{...claim,points:1,shelters:2,qty:28}))
 assert.equal(available(reserved,'points',0,2),18)
})
test('in transit reduction blocks delivery until return',()=>{
 const reduced=change(picked,{...claim,type:'need',qty:5,version:2})
 assert.throws(()=>change(reduced,{version:3,type:'deliver',id:1}))
 const returned=change(reduced,{version:3,type:'return',id:1})
 assert.equal(available(returned,'points',0,2),42)
 assert.equal(available(returned,'shelters',0,2),5)
})
test('delivery debits once',()=>{
 const done=change(picked,{version:2,type:'deliver',id:1})
 assert.equal(available(done,'points',0,2),18)
 assert.equal(done.shelters[0][2],0)
 assert.throws(()=>change(done,{version:3,type:'deliver',id:1}))
})
