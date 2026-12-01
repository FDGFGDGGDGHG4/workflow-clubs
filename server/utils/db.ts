import pg from 'pg'
let pool: pg.Pool
export function database() {
 return pool ??= new pg.Pool({ connectionString: useRuntimeConfig().databaseUrl, max: 10 })
}
export async function transaction<T>(run: (client: pg.PoolClient) => Promise<T>) {
 const client = await database().connect()
 try { await client.query('BEGIN'); const result = await run(client); await client.query('COMMIT'); return result }
 catch(error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
}
