export interface OrganizationLegalProfile {
  id:string; financeTenantId:string; organizationId:string; canonicalPartyId:string; tradeName:string|null;
  registeredAddressId:string|null; principalAddressId:string|null; primaryContactId:string|null;
  panRegistrationId:string|null; incorporationRegistrationId:string|null; remittanceBankAccountId:string|null;
  authorizedSignatoryId:string|null; logoAttachmentId:string|null; invoiceFooter:string|null;
  metadata:Record<string,unknown>|null; status:"ACTIVE"|"INACTIVE"; version:number;
}
export interface OrganizationBranch {
  id:string; financeTenantId:string; organizationId:string; branchCode:string; branchName:string; branchType:string;
  addressId:string; taxRegistrationId:string|null; contactId:string|null; bankAccountId:string|null; signatoryId:string|null;
  isDefaultInvoicingBranch:boolean; effectiveFrom:string|null; effectiveTo:string|null; metadata:Record<string,unknown>|null;
  status:"ACTIVE"|"INACTIVE"|"ARCHIVED"; version:number;
}
