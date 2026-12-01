export default defineNuxtRouteMiddleware(async to=>{
 if(['/','/login','/register'].includes(to.path))return
 const {user,load}=useAuth()
 await load()
 if(!user.value)return navigateTo({path:'/login',query:{expired:'1'}})
 if(to.path==='/admin' && user.value.role!=='Admin')return navigateTo('/requests')
})
