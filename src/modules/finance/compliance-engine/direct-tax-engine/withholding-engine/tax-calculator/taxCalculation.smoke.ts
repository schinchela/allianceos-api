import {
  DirectTaxCalculationEngine,
} from "./engine";

const engine =
  new DirectTaxCalculationEngine();

const statutory = engine.calculate({
  transactionAmount: 100000,
  taxableAmount: 100000,
  effectiveRatePercent: 10,
  currencyCode: "INR",
});

const higherRate = engine.calculate({
  transactionAmount: 100000,
  taxableAmount: 100000,
  effectiveRatePercent: 20,
  currencyCode: "INR",
});

const lowerCertificate = engine.calculate({
  transactionAmount: 100000,
  taxableAmount: 100000,
  effectiveRatePercent: 5,
  currencyCode: "INR",
});

const nilCertificate = engine.calculate({
  transactionAmount: 100000,
  taxableAmount: 100000,
  effectiveRatePercent: 0,
  currencyCode: "INR",
});

console.log(
  JSON.stringify(
    {
      statutory,
      higherRate,
      lowerCertificate,
      nilCertificate,
    },
    null,
    2,
  ),
);