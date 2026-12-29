/* ===== CHANGE ONLY THESE 3 LINES ===== */
export const STORE = "";      // your store name
export const PRICE = 0;       // selling price in DH, for example 199
export const WHATSAPP = "";   // your number with 212 and no +, for example 2126XXXXXXXX
/* ===================================== */

export const storeName = STORE || "قطّاعة الخضر";

export function dirhams(amount: number) {
  return `${amount} درهم`;
}
