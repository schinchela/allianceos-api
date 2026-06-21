import type { StorageProvider } from "./StorageProvider";

export class LocalStorageProvider implements StorageProvider {
  async upload(
    _key: string,
    _file: ArrayBuffer,
    _contentType: string
  ): Promise<void> {
    throw new Error(
      "Local storage provider is not available in Cloudflare Workers runtime."
    );
  }

  async download(_key: string): Promise<ArrayBuffer> {
    throw new Error(
      "Local storage provider is not available in Cloudflare Workers runtime."
    );
  }

  async delete(_key: string): Promise<void> {
    throw new Error(
      "Local storage provider is not available in Cloudflare Workers runtime."
    );
  }
}