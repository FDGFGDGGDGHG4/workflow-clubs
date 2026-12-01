import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const databaseDir=fileURLToPath(new URL('../.data/postgres',import.meta.url))
const pg=new EmbeddedPostgres({databaseDir,user:'workflow',password:'workflow',port:5432,persistent:true,autoRehydrateSymlinks:true,postgresFlags:['-h','127.0.0.1']})
if(!existsSync(databaseDir+'/PG_VERSION'))await pg.initialise()
await pg.start()
const client=pg.getPgClient();await client.connect()
if(!(await client.query("SELECT 1 FROM pg_database WHERE datname='workflow'")).rowCount)await pg.createDatabase('workflow')
await client.end()
console.log('PostgreSQL ready on 127.0.0.1:5432')
let stopping=false
async function stop(){if(stopping)return;stopping=true;await pg.stop();process.exit(0)}
process.on('SIGINT',stop);process.on('SIGTERM',stop)
setInterval(()=>{},60000)
