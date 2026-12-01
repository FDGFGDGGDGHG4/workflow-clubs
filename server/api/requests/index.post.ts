import { createRequest } from '../../utils/request-repository'
export default defineEventHandler(event => createRequest(event))
