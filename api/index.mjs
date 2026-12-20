import {DynamoDBClient,GetItemCommand,PutItemCommand} from '@aws-sdk/client-dynamodb'
import {identity,update,view} from './access.mjs'
import {initial} from './model.mjs'
const db=new DynamoDBClient({})
const TableName=process.env.TABLE,Key={id:{S:'board'}}
const reply=(statusCode,data)=>({statusCode,headers:{'content-type':'application/json','cache-control':'no-store'},body:JSON.stringify(data)})
export async function handler(event){
 const user=identity(event.requestContext.authorizer?.jwt?.claims)
 if(!user)return reply(401,{error:'Verified sign-in required'})
 const {Item}=await db.send(new GetItemCommand({TableName,Key,ConsistentRead:true}))
 const state=Item?JSON.parse(Item.data.S):initial()
 if(event.requestContext.http.method==='GET')return reply(200,view(state,user))
 let next
 try{next=update(state,JSON.parse(event.body),user)}catch(e){return reply(409,{error:e.message})}
 try{
 await db.send(new PutItemCommand({TableName,Item:{...Key,data:{S:JSON.stringify(next)},revision:{N:String(next.version)}},
 ...(Item?{ConditionExpression:'revision = :old',ExpressionAttributeValues:{':old':{N:String(state.version)}}}:{ConditionExpression:'attribute_not_exists(id)'})}))
 }catch(e){
 if(e.name==='ConditionalCheckFailedException')return reply(409,{error:'Board changed. Refresh and retry.'})
 throw e
 }
 return reply(200,view(next,user))
}

