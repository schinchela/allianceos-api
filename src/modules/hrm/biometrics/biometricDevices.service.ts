export type BiometricDeviceStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";
export type BiometricVendor = "eSSL" | "ZKTeco" | "Matrix" | "CSV_IMPORT" | "API_PUSH";
export type BiometricConnectionMode = "LAN" | "CLOUD_API" | "CSV_IMPORT" | "API_PUSH" | "MANUAL";

export interface BiometricDeviceInput {
  deviceName: string;
  deviceCode: string;
  deviceType: string;
  vendor: BiometricVendor;
  connectionMode?: BiometricConnectionMode;
  ipAddress?: string | null;
  port?: number | null;
  apiUrl?: string | null;
  apiKey?: string | null;
  location?: string | null;
  serialNumber?: string | null;
  firmwareVersion?: string | null;
  status?: BiometricDeviceStatus;
  notes?: string | null;
}

export interface BiometricDeviceRow {
  id: string;
  tenant_id: string;
  device_name: string;
  device_code: string;
  device_type: string;
  vendor: string;
  connection_mode: string;
  ip_address: string | null;
  port: number | null;
  api_url: string | null;
  api_key: string | null;
  location: string | null;
  serial_number: string | null;
  firmware_version: string | null;
  status: string;
  last_sync_at: string | null;
  notes: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatement;
}

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeText(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const normalized = normalizeText(value);
  return normalized.length ? normalized : null;
}

function validateInput(input: BiometricDeviceInput): void {
  if (!normalizeText(input.deviceName)) {
    throw new Error("Device name is required.");
  }

  if (!normalizeText(input.deviceCode)) {
    throw new Error("Device code is required.");
  }

  if (!normalizeText(input.deviceType)) {
    throw new Error("Device type is required.");
  }

  if (!normalizeText(input.vendor)) {
    throw new Error("Vendor is required.");
  }

  const allowedVendors: BiometricVendor[] = ["eSSL", "ZKTeco", "Matrix", "CSV_IMPORT", "API_PUSH"];
  if (!allowedVendors.includes(input.vendor)) {
    throw new Error("Invalid biometric vendor.");
  }

  const allowedModes: BiometricConnectionMode[] = ["LAN", "CLOUD_API", "CSV_IMPORT", "API_PUSH", "MANUAL"];
  const mode = input.connectionMode ?? "MANUAL";
  if (!allowedModes.includes(mode)) {
    throw new Error("Invalid connection mode.");
  }

  const allowedStatuses: BiometricDeviceStatus[] = ["ACTIVE", "INACTIVE", "MAINTENANCE"];
  const status = input.status ?? "ACTIVE";
  if (!allowedStatuses.includes(status)) {
    throw new Error("Invalid device status.");
  }

  if (mode === "LAN" && !nullableText(input.ipAddress)) {
    throw new Error("IP address is required for LAN devices.");
  }

  if (mode === "CLOUD_API" && !nullableText(input.apiUrl)) {
    throw new Error("API URL is required for cloud API devices.");
  }

  if (input.port !== undefined && input.port !== null) {
    if (!Number.isInteger(input.port) || input.port <= 0 || input.port > 65535) {
      throw new Error("Port must be a valid number between 1 and 65535.");
    }
  }
}

export class BiometricDevicesService {
  constructor(private readonly db: D1DatabaseLike) {}

  async listDevices(tenantId: string): Promise<BiometricDeviceRow[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_biometric_devices
        WHERE tenant_id = ?
          AND deleted_at IS NULL
        ORDER BY created_at DESC
        `
      )
      .bind(tenantId)
      .all<BiometricDeviceRow>();

    return result.results ?? [];
  }

  async getDeviceById(tenantId: string, id: string): Promise<BiometricDeviceRow | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_biometric_devices
        WHERE tenant_id = ?
          AND id = ?
          AND deleted_at IS NULL
        LIMIT 1
        `
      )
      .bind(tenantId, id)
      .first<BiometricDeviceRow>();

    return row ?? null;
  }

  async createDevice(
    tenantId: string,
    input: BiometricDeviceInput,
    actorId?: string | null
  ): Promise<BiometricDeviceRow> {
    validateInput(input);

    const id = `bio_dev_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO hr_biometric_devices (
          id,
          tenant_id,
          device_name,
          device_code,
          device_type,
          vendor,
          connection_mode,
          ip_address,
          port,
          api_url,
          api_key,
          location,
          serial_number,
          firmware_version,
          status,
          notes,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        tenantId,
        normalizeText(input.deviceName),
        normalizeText(input.deviceCode),
        normalizeText(input.deviceType),
        input.vendor,
        input.connectionMode ?? "MANUAL",
        nullableText(input.ipAddress),
        input.port ?? null,
        nullableText(input.apiUrl),
        nullableText(input.apiKey),
        nullableText(input.location),
        nullableText(input.serialNumber),
        nullableText(input.firmwareVersion),
        input.status ?? "ACTIVE",
        nullableText(input.notes),
        timestamp,
        actorId ?? null,
        timestamp,
        actorId ?? null
      )
      .run();

    const created = await this.getDeviceById(tenantId, id);

    if (!created) {
      throw new Error("Device was created but could not be loaded.");
    }

    return created;
  }

  async updateDevice(
    tenantId: string,
    id: string,
    input: BiometricDeviceInput,
    actorId?: string | null
  ): Promise<BiometricDeviceRow> {
    validateInput(input);

    const existing = await this.getDeviceById(tenantId, id);
    if (!existing) {
      throw new Error("Biometric device not found.");
    }

    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        UPDATE hr_biometric_devices
        SET
          device_name = ?,
          device_code = ?,
          device_type = ?,
          vendor = ?,
          connection_mode = ?,
          ip_address = ?,
          port = ?,
          api_url = ?,
          api_key = ?,
          location = ?,
          serial_number = ?,
          firmware_version = ?,
          status = ?,
          notes = ?,
          updated_at = ?,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
          AND deleted_at IS NULL
        `
      )
      .bind(
        normalizeText(input.deviceName),
        normalizeText(input.deviceCode),
        normalizeText(input.deviceType),
        input.vendor,
        input.connectionMode ?? "MANUAL",
        nullableText(input.ipAddress),
        input.port ?? null,
        nullableText(input.apiUrl),
        nullableText(input.apiKey),
        nullableText(input.location),
        nullableText(input.serialNumber),
        nullableText(input.firmwareVersion),
        input.status ?? "ACTIVE",
        nullableText(input.notes),
        timestamp,
        actorId ?? null,
        tenantId,
        id
      )
      .run();

    const updated = await this.getDeviceById(tenantId, id);

    if (!updated) {
      throw new Error("Device was updated but could not be loaded.");
    }

    return updated;
  }

  async deleteDevice(tenantId: string, id: string, actorId?: string | null): Promise<void> {
    const existing = await this.getDeviceById(tenantId, id);
    if (!existing) {
      throw new Error("Biometric device not found.");
    }

    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        UPDATE hr_biometric_devices
        SET
          deleted_at = ?,
          deleted_by = ?,
          updated_at = ?,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
          AND deleted_at IS NULL
        `
      )
      .bind(timestamp, actorId ?? null, timestamp, actorId ?? null, tenantId, id)
      .run();
  }
}