import { useMemo, useState } from "react";
import { useSearch, useLocation } from "wouter";
import { Button, Card } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";
import { CheckCircle, Smartphone, Loader2 } from "lucide-react";

type InitRes = {
  paymentId: string;
  bookingId: number;
  shareIndex: number;
  amount: number;
  currency: string;
  gatewayHint: string;
};

type ConfirmRes = {
  sharePaid: boolean;
  allPaid: boolean;
  alreadyPaid: boolean;
  booking?: unknown;
};

export default function SplitPayPage() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const token = useMemo(() => new URLSearchParams(search).get("t") || "", [search]);

  const [method, setMethod] = useState<"jazzcash" | "easypaisa" | "mobile_wallet">("jazzcash");
  const [step, setStep] = useState<"idle" | "loading" | "paying" | "done" | "err">("idle");
  const [initData, setInitData] = useState<InitRes | null>(null);
  const [err, setErr] = useState("");

  const loadShare = async () => {
    if (!token) return;
    setStep("loading");
    setErr("");
    try {
      const res = await fetch("/api/payments/split/initiate-share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteToken: token, paymentMethod: method }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Invalid link");
      }
      setInitData(data as InitRes);
      setStep("idle");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to load");
      setStep("err");
    }
  };

  const pay = async () => {
    if (!token || !initData) return;
    setStep("paying");
    setErr("");
    try {
      await new Promise((r) => setTimeout(r, 1200));
      const res = await fetch("/api/payments/split/confirm-share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteToken: token, paymentId: initData.paymentId }),
      });
      const data = (await res.json()) as ConfirmRes & { message?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.message || data.error || "Payment failed");
      }
      setStep("done");
      if (data.allPaid) {
        setTimeout(() => setLocation("/bookings"), 2500);
      }
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Payment failed");
      setStep("idle");
    }
  };

  if (!token) {
    return (
      <div className="container max-w-lg mx-auto px-4 py-16 text-center text-muted-foreground">
        Invalid payment link. Ask your friend for the full invite URL.
      </div>
    );
  }

  if (step === "done") {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <Card className="p-10 max-w-md w-full text-center border-white/10">
          <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-black mb-2">Hissa ada ho gaya</h1>
          <p className="text-muted-foreground text-sm">
            Jab saare dost apna hissa bhar denge, booking confirm ho jayegi.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-lg mx-auto px-4 py-12">
      <h1 className="text-3xl font-black mb-2 text-center">Split payment</h1>
      <p className="text-center text-muted-foreground text-sm mb-8">
        Apna hissa ada karein (JazzCash / EasyPaisa — abhi demo / mock)
      </p>

      {err && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/15 text-destructive text-sm text-center">{err}</div>
      )}

      {!initData ? (
        <Card className="p-6 space-y-4 border-white/10">
          <div className="text-xs font-bold text-muted-foreground uppercase">Wallet</div>
          <div className="grid gap-2">
            {(
              [
                ["jazzcash", "JazzCash"],
                ["easypaisa", "EasyPaisa"],
                ["mobile_wallet", "Dusra mobile wallet"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => setMethod(v)}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                  method === v ? "border-primary bg-primary/10" : "border-white/10 hover:border-white/30"
                }`}
              >
                <Smartphone className="w-5 h-5 shrink-0" />
                <span className="font-semibold">{label}</span>
              </button>
            ))}
          </div>
          <Button className="w-full" onClick={loadShare} disabled={step === "loading"}>
            {step === "loading" ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading…
              </>
            ) : (
              "Amount dekhein"
            )}
          </Button>
        </Card>
      ) : (
        <Card className="p-6 space-y-6 border-white/10">
          <div className="text-center">
            <div className="text-xs font-bold text-muted-foreground uppercase mb-1">Apka hissa</div>
            <div className="text-4xl font-black text-primary">{formatCurrency(initData.amount)}</div>
            <div className="text-xs text-muted-foreground mt-2">Share #{initData.shareIndex}</div>
          </div>
          <p className="text-sm text-muted-foreground bg-white/5 p-3 rounded-lg">{initData.gatewayHint}</p>
          <Button className="w-full h-12" onClick={pay} disabled={step === "paying"}>
            {step === "paying" ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing…
              </>
            ) : (
              `Pay ${formatCurrency(initData.amount)}`
            )}
          </Button>
        </Card>
      )}
    </div>
  );
}
