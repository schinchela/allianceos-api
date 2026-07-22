export interface StorageProvider {
  upload(
    key: string,
    file: ArrayBuffer,
    contentType: string,
  ): Promise<void>;

  download(
    key: string,
  ): Promise<ArrayBuffer>;

  delete(
    key: string,
  ): Promise<void>;
}
