import { changeRequest } from '../../utils/request-repository'
export default defineEventHandler(event => changeRequest(event,getRouterParam(event,'id')||''))
