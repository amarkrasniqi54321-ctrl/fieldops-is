export interface DatabaseClient {
  $queryRaw<T = unknown>(query: TemplateStringsArray): Promise<T>;
}

export function createDatabaseHealthCheck(client: DatabaseClient) {
  return {
    async ping(): Promise<void> {
      await client.$queryRaw`SELECT 1`;
    },
  };
}
