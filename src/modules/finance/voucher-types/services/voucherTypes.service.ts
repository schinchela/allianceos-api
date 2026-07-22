import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import { VoucherTypesRepository } from "../repository/voucherTypes.repository";
import type {
  CreateVoucherTypeDto,
  UpdateVoucherTypeDto,
} from "../types/voucherTypes.types";

export class VoucherTypesService extends BaseFinanceService {
  private readonly repository: VoucherTypesRepository;

  constructor(db: D1Database) {
    super();
    this.repository = new VoucherTypesRepository(db);
  }

  async listVoucherTypes(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    status?: string;
  }) {
    return this.repository.listVoucherTypes(params);
  }

  async getVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
  }) {
    const voucherType = await this.repository.getVoucherType(params);

    if (!voucherType) {
      throw new Error("Voucher type not found.");
    }

    return voucherType;
  }

  async createVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string;
    dto: CreateVoucherTypeDto;
  }) {
    const codeExists = await this.repository.existsByCode({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.dto.organizationId,
      voucherCode: params.dto.voucherCode,
    });

    if (codeExists) {
      throw new Error("Voucher code already exists.");
    }

    const nameExists = await this.repository.existsByName({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.dto.organizationId,
      voucherName: params.dto.voucherName,
    });

    if (nameExists) {
      throw new Error("Voucher name already exists.");
    }

    const id = await this.repository.createVoucherType(params);

    return this.repository.getVoucherType({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.dto.organizationId,
      voucherTypeId: id,
    });
  }

  async updateVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
    dto: UpdateVoucherTypeDto;
  }) {
    const existing = await this.repository.getVoucherType(params);

    if (!existing) {
      throw new Error("Voucher type not found.");
    }

    if (existing.isSystem && params.dto.isSystem === false) {
      throw new Error("System voucher type flag cannot be removed.");
    }

    if (params.dto.voucherCode) {
      const codeExists = await this.repository.existsByCode({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        voucherCode: params.dto.voucherCode,
        excludeId: params.voucherTypeId,
      });

      if (codeExists) {
        throw new Error("Voucher code already exists.");
      }
    }

    if (params.dto.voucherName) {
      const nameExists = await this.repository.existsByName({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        voucherName: params.dto.voucherName,
        excludeId: params.voucherTypeId,
      });

      if (nameExists) {
        throw new Error("Voucher name already exists.");
      }
    }

    const updated = await this.repository.updateVoucherType(params);

    if (!updated) {
      throw new Error("Voucher type not found.");
    }

    return updated;
  }

  async deleteVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
  }) {
    const existing = await this.repository.getVoucherType(params);

    if (!existing) {
      throw new Error("Voucher type not found.");
    }

    if (existing.isSystem) {
      throw new Error("System voucher types cannot be deleted.");
    }

    await this.repository.deleteVoucherType(params);

    return {
      deleted: true,
    };
  }

  async activateVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
  }) {
    const voucherType = await this.repository.activateVoucherType(params);

    if (!voucherType) {
      throw new Error("Voucher type not found.");
    }

    return voucherType;
  }

  async deactivateVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
  }) {
    const voucherType = await this.repository.deactivateVoucherType(params);

    if (!voucherType) {
      throw new Error("Voucher type not found.");
    }

    return voucherType;
  }

  async archiveVoucherType(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    voucherTypeId: string;
    userId: string;
  }) {
    const voucherType = await this.repository.archiveVoucherType(params);

    if (!voucherType) {
      throw new Error("Voucher type not found.");
    }

    return voucherType;
  }
}