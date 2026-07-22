import { listGoodsPlaceOfSupplyRules } from "../providers/india/goods";

export class PlaceOfSupplyCoverageService {
  getIndiaGoodsCoverage() {
    return {
      countryCode: "IN",
      lawCode: "INDIA_GST",
      lawVersion: "2017",
      supplyType: "GOODS",
      section: "IGST Act, Section 10 and Section 11",
      implementedRules: listGoodsPlaceOfSupplyRules(),
      coverage: [
        { section: "10(1)(a)", ruleCode: "GOODS_MOVEMENT", implemented: true },
        { section: "10(1)(b)", ruleCode: "BILL_TO_SHIP_TO", implemented: true },
        { section: "10(1)(c)", ruleCode: "GOODS_NO_MOVEMENT", implemented: true },
        { section: "10(1)(d)", ruleCode: "INSTALLATION", implemented: true },
        { section: "10(1)(e)", ruleCode: "ONBOARD_CONVEYANCE", implemented: true },
        { section: "11(a)", ruleCode: "GOODS_IMPORT", implemented: true },
        { section: "11(b)", ruleCode: "GOODS_EXPORT", implemented: true },
        { section: "7(5)(b)", ruleCode: "SEZ_SUPPLY", implemented: true },
        { section: "High Seas", ruleCode: "HIGH_SEAS", implemented: true },
        { section: "Merchant Trade", ruleCode: "MERCHANT_TRADE", implemented: true },
        { section: "Job Work", ruleCode: "JOB_WORK", implemented: true },
        { section: "Deemed Export", ruleCode: "DEEMED_EXPORT", implemented: true },
      ],
    };
  }
}