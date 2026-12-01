import { readRecord } from '../../../utils/request-repository'
export default defineEventHandler(async event => (await readRecord(event,getRouterParam(event,'id')||'')).activity)
