import { useState } from "react";
import { api } from "@/api/client";
import { ApiError, type NewSaleInput, type PaymentMethod, type Sale } from "@/api/types";
import { useAuth } from "@/auth/AuthContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Notice } from "@/components/ui/Notice";
import { changeDue, cmp, formatPHP, isMoney } from "@/lib/money";

interface Props {
  method: PaymentMethod;
  saleNo: string;
  total: string;
  lines: NewSaleInput["lines"];
  onClose: () => void;
  onDone: (sale: Sale) => void;
}

export function CheckoutDialog({ method, saleNo, total, lines, onClose, onDone }: Props) {
  const { session } = useAuth();
  const [received, setReceived] = useState("");
  const [ref, setRef] = useState("");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const cashOk = isMoney(received) && cmp(received, total) >= 0;
  const refOk = /^[A-Za-z0-9]{6,30}$/.test(ref);
  const canSubmit = method === "Cash" ? cashOk : refOk;

  async function submit() {
    setBusy(true); setError("");
    try {
      const sale = await api.createSale(
        method === "Cash"
          ? { lines, method, amountReceived: received }
          : { lines, method, gcashRef: ref, verification: verified ? "Verified" : "Pending" },
        session?.name ?? "Staff",
      );
      onDone(sale);
    } catch (e) {
      if (e instanceof ApiError) setError(e.message); else throw e;
    } finally { setBusy(false); }
  }

  if (method === "Cash") {
    return (
      <Modal title="Cash checkout" subtitle={`${saleNo} · Enter the cash handed over by the customer.`} onClose={onClose}
        actions={<><Button variant="secondary" onClick={onClose}>Go back</Button>
          <Button disabled={!cashOk || busy} onClick={submit}>{busy ? "Completing…" : "Complete sale"}</Button></>}>
        <div className="font-mono text-[11px] leading-[34px]">
          <div className="flex justify-between"><span>Total due</span><span>{formatPHP(total)}</span></div>
          <div className="flex justify-between"><span>Change to give</span><span>{cashOk ? formatPHP(changeDue(total, received)) : "—"}</span></div>
        </div>
        <TextField label="Cash received (₱)" inputMode="decimal" value={received} onChange={(e) => setReceived(e.target.value)}
          error={received && !cashOk ? (isMoney(received) ? "Less than the total due." : "Enter an amount like 1500.00") : undefined}
          hint="Count the cash before you confirm." />
        {error && <Notice tone="danger" title="Could not complete the sale">{error}</Notice>}
      </Modal>
    );
  }

  return (
    <Modal title="GCash checkout" subtitle={`${saleNo} · Staff must check the payment manually.`} onClose={onClose}
      actions={<><Button variant="secondary" onClick={onClose}>Go back</Button>
        <Button disabled={!refOk || busy} onClick={submit}>{busy ? "Saving…" : verified ? "Complete sale" : "Save as pending"}</Button></>}>
      <p className="font-mono text-[11px] leading-[34px]">Total due&nbsp;&nbsp;&nbsp;{formatPHP(total)}</p>
      <TextField label="GCash reference number" value={ref} onChange={(e) => setRef(e.target.value.trim())}
        error={ref && !refOk ? "Use 6–30 letters or digits." : undefined}
        hint="Record the reference shown on the customer’s payment receipt." />
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-semibold">Verification status</p>
        {verified ? <Badge tone="success">Verified · Manual</Badge> : <Badge tone="warning">Pending · Manual</Badge>}
      </div>
      <Notice tone="warning" title="GCash is never verified automatically">
        Check the merchant’s GCash receipt and amount yourself. Saving as pending does not complete this sale or deduct stock.
      </Notice>
      <div><Button variant="secondary" onClick={() => setVerified((v) => !v)}>{verified ? "Undo verification" : "Mark verified manually"}</Button></div>
      {error && <Notice tone="danger" title="Could not save the sale">{error}</Notice>}
    </Modal>
  );
}
