import type {
  StorageProvider,
} from "./StorageProvider";

export class R2StorageProvider
  implements StorageProvider
{
  constructor(
    private readonly bucket: R2Bucket,
  ) {}

  async upload(
    key: string,
    file: ArrayBuffer,
    contentType: string,
  ): Promise<void> {
    await this.bucket.put(
      key,
      file,
      {
        httpMetadata: {
          contentType,
        },
      },
    );
  }

  async download(
    key: string,
  ): Promise<ArrayBuffer> {
    const object =
      await this.bucket.get(key);

    if (!object) {
      throw new Error(
        "File not found in R2 storage.",
      );
    }

    return object.arrayBuffer();
  }

  async delete(
    key: string,
  ): Promise<void> {
    await this.bucket.delete(key);
  }
}
