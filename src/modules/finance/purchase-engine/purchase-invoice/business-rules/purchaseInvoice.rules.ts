import type {CreatePurchaseInvoiceInput,PurchaseInvoiceStatus,PurchaseInvoiceTransition} from "../entities";
const round2=(v:number)=>Math.round((v+Number.EPSILON)*100)/100;
export class PurchaseInvoiceRules {
 static evaluateCreate(input:CreatePurchaseInvoiceInput):string[]{const e:string[]=[];if(!input.lines.length)e.push("Invoice must have at least one line.");return e;}
 static calculateTotals(lines:CreatePurchaseInvoiceInput["lines"]){let net=0,tax=0;for(const l of lines){const base=round2(l.quantity*l.rate-(l.discount??0));const lt=(l.taxTreatment&&l.taxTreatment!=="TAXABLE")?0:round2(base*(l.taxRate??0)/100);net+=base;tax+=lt;}return{netAmount:round2(net),totalTaxAmount:round2(tax),totalAmount:round2(net+tax)};}
 static validateTransition(current:PurchaseInvoiceStatus,action:PurchaseInvoiceTransition):string|null{if(current==="DRAFT"&&(action==="POST"||action==="CANCEL"))return null;if(current==="POSTED"&&action==="REVERSE")return null;return `Invalid ${action} transition from ${current}.`;}
 static transitionStatus(action:PurchaseInvoiceTransition):PurchaseInvoiceStatus{return action==="POST"?"POSTED":action==="CANCEL"?"CANCELLED":"REVERSED";}
}
