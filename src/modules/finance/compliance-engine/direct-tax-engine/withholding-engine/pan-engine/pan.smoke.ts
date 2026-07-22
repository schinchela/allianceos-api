import {
  DirectTaxPanEngine,
} from "./engine";

const engine = new DirectTaxPanEngine();

const validPan = engine.evaluate({
  statutoryRatePercent: 10,
  definition: {
    pan: "ABCDE1234F",
    status: "VALID",
    resident: true,
    minimumRatePercent: 20,
    section206AAApplicable: true,
    section206ABApplicable: false,
  },
});

const missingPan = engine.evaluate({
  statutoryRatePercent: 10,
  definition: {
    pan: null,
    status: "NOT_AVAILABLE",
    resident: true,
    minimumRatePercent: 20,
    section206AAApplicable: true,
    section206ABApplicable: false,
  },
});

console.log(JSON.stringify({
  validPan,
  missingPan,
}, null, 2));