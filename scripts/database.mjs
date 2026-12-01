import pg from 'pg'
import { readFile } from 'node:fs/promises'
import { randomBytes, scryptSync } from 'node:crypto'
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL||'postgres://workflow:workflow@localhost:5432/workflow'})
const client=await pool.connect()
try {
 await client.query('BEGIN')
 await client.query(await readFile(new URL('../server/database/schema.sql',import.meta.url),'utf8'))
 if(process.argv.includes('--seed')){
  await client.query("INSERT INTO customers VALUES ('vector','АО «Вектор»'),('pulse','ООО «Пульс»') ON CONFLICT DO NOTHING")
  await client.query("INSERT INTO categories VALUES ('access','Доступ и учётные записи'),('equipment','Оборудование'),('clubs','Детские кружки') ON CONFLICT DO NOTHING")
  const password=process.env.SEED_PASSWORD||'Workflow123!'
  for(const [id,name,role,customer,active] of [
   ['client','Мария Смирнова','Client','vector',true],['other','Анна Иванова','Client','pulse',true],
   ['operator','Алексей Козлов','Operator',null,true],['agent','Брунгильда Брунгильдовна','Agent',null,true],
   ['inactive','Олег Соколов','Agent',null,false],['admin','Администратор','Admin',null,true]]){
   const salt=randomBytes(16).toString('hex'), hash=salt+':'+scryptSync(password,salt,64).toString('hex')
   await client.query('INSERT INTO users(id,name,email,password_hash,role,customer_id,active) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING',[id,name,id+'@workflow.local',hash,role,customer,active])
  }
  for(const [id,title,status,priority,customer,creator,agent] of [
   ['WF-1042','Не работает доступ к CRM','Новая','Высокий','vector','client',null],
   ['WF-1040','Подключить нового сотрудника','Назначена','Обычный','vector','client','agent'],
   ['WF-1037','Сбой печати документов','Решена','Низкий','pulse','other','agent'],
   ['WF-1033','Недоступен файловый сервер','В работе','Критический','vector','client','agent']]){
   await client.query('INSERT INTO requests(id,title,description,status,priority,customer_id,creator_id,assignee_id,category_id,resolution) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT DO NOTHING',[id,title,'После обновления не удаётся войти в систему. Проблема затрагивает отдел продаж.',status,priority,customer,creator,agent,'access',status==='Решена'?'Работа восстановлена':null])
  }
 }
 await client.query('COMMIT')
 console.log('Database ready'+(process.argv.includes('--seed')?'; demo accounts: client/other/operator/agent/admin@workflow.local; password: SEED_PASSWORD or Workflow123!':''))
} catch(e){await client.query('ROLLBACK');throw e} finally {client.release();await pool.end()}
