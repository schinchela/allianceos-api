import {
  mkdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { dirname } from "node:path";

export async function ensureParentDirectory(
  filePath: string,
): Promise<void> {
  await mkdir(dirname(filePath), {
    recursive: true,
  });
}

export async function readUtf8(
  filePath: string,
): Promise<string> {
  return readFile(filePath, "utf8");
}

export async function writeUtf8(
  filePath: string,
  value: string,
): Promise<void> {
  await ensureParentDirectory(filePath);
  await writeFile(filePath, value, "utf8");
}

export async function readJson<T>(
  filePath: string,
): Promise<T> {
  return JSON.parse(
    await readUtf8(filePath),
  ) as T;
}

export async function writeJson(
  filePath: string,
  value: unknown,
): Promise<void> {
  await writeUtf8(
    filePath,
    `${JSON.stringify(value, null, 2)}\n`,
  );
}
