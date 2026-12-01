import { appendComment } from '../../../utils/request-repository'
export default defineEventHandler(event => appendComment(event,getRouterParam(event,'id')||''))
