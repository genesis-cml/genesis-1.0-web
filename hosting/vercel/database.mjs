// The event service uses prepared statements and atomic batches on both hosts.
export function database(client) {
  function statement(sql, args = []) {
    const query = {sql, args};
    return {
      query,
      bind: (...values) => statement(sql, values),
      async first() { return (await client.execute(query)).rows[0] ?? null; },
      async all() { return {results: (await client.execute(query)).rows}; },
      async run() { return result(await client.execute(query)); },
    };
  }
  const result = row => ({meta: {changes: row.rowsAffected}});
  return {
    prepare: sql => statement(sql),
    async batch(statements) {
      return (await client.batch(statements.map(s => s.query), 'write')).map(result);
    },
  };
}
