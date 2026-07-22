import {
  DirectTaxEffectiveRateEngine,
} from "./engine";

const engine = new DirectTaxEffectiveRateEngine();

const statutoryOnly = engine.resolve({
  rate: {
    resolved: true,
    rate: 10,
    rateSource: "LEGISLATION",
    resident: true,
    sectionReference: "Section 194J",
    withholdingCode: "TDS_194J_PROFESSIONAL_SERVICES",
    paymentNatureCode: "PROFESSIONAL_SERVICES",
    reason: "Resident statutory rate selected.",
  },
  pan: {
    evaluated: true,
    pan: "ABCDE1234F",
    panStatus: "VALID",
    panAvailable: true,
    higherRateApplicable: false,
    applicableMinimumRatePercent: null,
    section206AAApplied: false,
    section206ABApplied: false,
    reason: "Valid PAN available. No higher rate applied.",
  },
  certificate: {
    resolved: true,
    certificateAvailable: false,
    certificateApplied: false,
    certificateId: null,
    certificateNumber: null,
    effectiveRatePercent: null,
    amountCovered: null,
    remainingCertificateAmount: null,
    adjustment: {
      adjustmentType: "NONE",
      applicableAmount: 100000,
      applied: false,
      reason: "No active lower/nil deduction certificate found.",
    },
    reason: "No certificate applicable.",
  },
});

const panHigherRate = engine.resolve({
  rate: {
    resolved: true,
    rate: 10,
    rateSource: "LEGISLATION",
    resident: true,
    sectionReference: "Section 194J",
    withholdingCode: "TDS_194J_PROFESSIONAL_SERVICES",
    paymentNatureCode: "PROFESSIONAL_SERVICES",
    reason: "Resident statutory rate selected.",
  },
  pan: {
    evaluated: true,
    pan: null,
    panStatus: "NOT_AVAILABLE",
    panAvailable: false,
    higherRateApplicable: true,
    applicableMinimumRatePercent: 20,
    section206AAApplied: true,
    section206ABApplied: false,
    reason: "Higher rate applicable due to PAN / specified person rules.",
  },
  certificate: {
    resolved: true,
    certificateAvailable: false,
    certificateApplied: false,
    certificateId: null,
    certificateNumber: null,
    effectiveRatePercent: null,
    amountCovered: null,
    remainingCertificateAmount: null,
    adjustment: {
      adjustmentType: "NONE",
      applicableAmount: 100000,
      applied: false,
      reason: "No active lower/nil deduction certificate found.",
    },
    reason: "No certificate applicable.",
  },
});

const certificateLowerRate = engine.resolve({
  rate: {
    resolved: true,
    rate: 10,
    rateSource: "LEGISLATION",
    resident: true,
    sectionReference: "Section 194J",
    withholdingCode: "TDS_194J_PROFESSIONAL_SERVICES",
    paymentNatureCode: "PROFESSIONAL_SERVICES",
    reason: "Resident statutory rate selected.",
  },
  pan: {
    evaluated: true,
    pan: "ABCDE1234F",
    panStatus: "VALID",
    panAvailable: true,
    higherRateApplicable: false,
    applicableMinimumRatePercent: null,
    section206AAApplied: false,
    section206ABApplied: false,
    reason: "Valid PAN available. No higher rate applied.",
  },
  certificate: {
    resolved: true,
    certificateAvailable: true,
    certificateApplied: true,
    certificateId: "cert_001",
    certificateNumber: "LOWER-001",
    effectiveRatePercent: 5,
    amountCovered: 100000,
    remainingCertificateAmount: 1000000,
    adjustment: {
      adjustmentType: "LOWER_RATE",
      certificateId: "cert_001",
      certificateNumber: "LOWER-001",
      certificateRatePercent: 5,
      certificateAmountLimit: 1000000,
      remainingAmount: 1000000,
      applicableAmount: 100000,
      effectiveRatePercent: 5,
      applied: true,
      reason: "Lower/nil deduction certificate applied.",
    },
    reason: "Certificate adjustment applied.",
  },
});

console.log(JSON.stringify({
  statutoryOnly,
  panHigherRate,
  certificateLowerRate,
}, null, 2));