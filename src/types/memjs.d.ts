declare module 'memjs' {
    export interface Client {
      get(key: string): Promise<{ value: Buffer | null; flags: Buffer | null }>;
      set(key: string, value: string | Buffer, options?: { expires?: number }): Promise<boolean>;
      delete(key: string): Promise<boolean>;
    }
    export const Client: {
      create(servers?: string, options?: Record<string, unknown>): Client;
    };
  }
  
  