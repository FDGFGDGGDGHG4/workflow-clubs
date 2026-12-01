import { session } from '../../utils/auth'
export default defineEventHandler(event=>session(event))
