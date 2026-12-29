import { storeName } from "@/config";
import { Icon, Mark } from "./Artwork";
import { OrderLink } from "./Order";

export function TopBar() {
  return (
    <header className="top">
      <div className="wrap">
        <span className="brand" id="brand"><Mark />{storeName}</span>
        <OrderLink bag />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <span className="brand" id="foot"><Mark />{storeName}</span>
        <span className="payment"><Icon name="package" />الدفع عند الاستلام</span>
      </div>
    </footer>
  );
}
