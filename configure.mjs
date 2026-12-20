import {writeFileSync} from 'node:fs'
const {API_URL,CLIENT_ID,REGION}=process.env
const url=new URL(API_URL)
if(url.protocol!=='https:'||!CLIENT_ID||!REGION)throw Error('Set API_URL, CLIENT_ID and REGION from SAM outputs')
writeFileSync('public/config.js','Object.assign(window,'+JSON.stringify({API:url.href,CLIENT_ID,REGION})+')')
