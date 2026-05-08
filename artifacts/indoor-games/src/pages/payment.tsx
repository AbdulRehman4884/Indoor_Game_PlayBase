import { useCallback, useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetBooking,
  useInitiatePayment,
  useConfirmPayment,
  getGetBookingQueryKey,
} from "@workspace/api-client-react";
import { Button, Card } from "@/components/ui/primitives";
import { CreditCard, Landmark, Smartphone, CheckCircle, Users, Link2, Copy, Check } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { motion } from "framer-motion";

type SplitSetupRes = {
  bookingId: number;
  splitCount: number;
  localGateway: string;
  shares: { shareIndex: number; amount: number; inviteToken: string; status: string }[];
};

type SplitStatusRes = {
  bookingId: number;
  totalAmount: number;
  paymentStatus: string;
  shares: { shareIndex: number; amount: number; inviteToken: string; status: string }[];
};

function splitInviteUrl(token: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const prefix = base === "/" ? "" : base.replace(/\/$/, "");
  const path = `${prefix}/split-pay?t=${encodeURIComponent(token)}`;
  return `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export default function Payment() {
  const [, params] = useRoute("/payment/:id");
  const bookingId = parseInt(params?.id || "0", 10);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const [method, setMethod] = useState<"card" | "bank_transfer" | "mobile_wallet">("card");
  const [step, setStep] = useState<"select" | "processing" | "success">("select");
  const [payMode, setPayMode] = useState<"full" | "split">("full");
  const [splitCount, setSplitCount] = useState(4);
  const [localGw, setLocalGw] = useState<"jazzcash" | "easypaisa" | "mobile_wallet">("jazzcash");
  const [splitStatus, setSplitStatus] = useState<SplitStatusRes | null>(null);
  const [splitBusy, setSplitBusy] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const { data: booking } = useGetBooking(bookingId, {
    query: { queryKey: getGetBookingQueryKey(bookingId), enabled: !!bookingId },
  });
  const initiateMutation = useInitiatePayment();
  const confirmMutation = useConfirmPayment();

  const refreshBooking = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: getGetBookingQueryKey(bookingId) });
  }, [queryClient, bookingId]);

  const loadSplitStatus = useCallback(async () => {
    if (!bookingId) return;
    const res = await fetch(`/api/payments/split/booking/${bookingId}`);
    if (!res.ok) return;
    setSplitStatus((await res.json()) as SplitStatusRes);
  }, [bookingId]);

  useEffect(() => {
    if (booking?.paymentStatus === "partial") {
      void loadSplitStatus();
    } else {
      setSplitStatus(null);
    }
  }, [booking?.paymentStatus, loadSplitStatus]);

  if (!booking) return <div className="p-20 text-center animate-pulse">Loading payment details...</div>;

  if (booking.paymentStatus === "paid" || booking.status === "confirmed") {
    return (
      <div className="container max-w-lg mx-auto px-4 py-16 text-center">
        <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
        <h1 className="text-2xl font-black mb-2">Already paid</h1>
        <Button onClick={() => setLocation("/bookings")}>My bookings</Button>
      </div>
    );
  }

  const handlePayFull = async () => {
    setStep("processing");
    try {
      const initRes = await initiateMutation.mutateAsync({ data: { bookingId, paymentMethod: method } });
      await new Promise((r) => setTimeout(r, 1500));
      await confirmMutation.mutateAsync({ data: { bookingId, paymentId: initRes.paymentId } });
      setStep("success");
      setTimeout(() => setLocation("/bookings"), 2000);
    } catch {
      alert("Payment failed. Please try again.");
      setStep("select");
    }
  };

  const handleSetupSplit = async () => {
    setSplitBusy(true);
    try {
      const res = await fetch("/api/payments/split/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          splitCount,
          localGateway: localGw,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Split setup failed");
      }
      setSplitStatus({
        bookingId: (data as SplitSetupRes).bookingId,
        totalAmount: booking.totalAmount,
        paymentStatus: "partial",
        shares: (data as SplitSetupRes).shares,
      });
      await refreshBooking();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "Split setup failed");
    } finally {
      setSplitBusy(false);
    }
  };

  const copyLink = async (token: string, idx: number) => {
    const url = splitInviteUrl(token);
    await navigator.clipboard.writeText(url);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  if (step === "success") {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center glass-panel p-12 rounded-3xl max-w-md w-full"
        >
          <CheckCircle className="w-24 h-24 text-primary mx-auto mb-6" />
          <h2 className="text-3xl font-black mb-2">Payment Successful!</h2>
          <p className="text-muted-foreground mb-8">Your booking is confirmed.</p>
          <div className="w-12 h-1 bg-primary/20 mx-auto rounded-full overflow-hidden">
            <motion.div className="h-full bg-primary" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 2 }} />
          </div>
        </motion.div>
      </div>
    );
  }

  const showSplitPanel = payMode === "split" || booking.paymentStatus === "partial";

  return (
    <div className="container max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8 text-center">Complete Payment</h1>

      <Card className="p-6 md:p-10 border-white/10">
        <div className="text-center mb-10">
          <div className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-2">Amount Due</div>
          <div className="text-5xl font-black text-primary">{formatCurrency(booking.totalAmount)}</div>
          <div className="mt-2 text-muted-foreground font-medium">
            {booking.venueName} • {booking.bookingDate}
          </div>
        </div>

        {booking.paymentStatus !== "partial" && (
          <div className="flex rounded-2xl border border-white/10 p-1 mb-8 bg-background/50">
            <button
              type="button"
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${payMode === "full" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              onClick={() => setPayMode("full")}
            >
              Full payment
            </button>
            <button
              type="button"
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${payMode === "split" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              onClick={() => setPayMode("split")}
            >
              <Users className="w-4 h-4" />
              Split (2–4 dost)
            </button>
          </div>
        )}

        {showSplitPanel && (
          <div className="mb-10 space-y-4 rounded-2xl border border-primary/30 bg-primary/5 p-5">
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">Pakistan split pay:</strong> har dost apna hissa JazzCash / EasyPaisa se (abhi demo). Jab saare shares complete hon, booking confirm ho jati hai.
            </p>

            {!splitStatus?.shares?.length ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {([2, 3, 4] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSplitCount(n)}
                      className={`py-3 rounded-xl font-bold border-2 ${splitCount === n ? "border-primary bg-primary/15" : "border-white/10"}`}
                    >
                      {n} log
                    </button>
                  ))}
                </div>
                <div className="text-xs font-bold text-muted-foreground uppercase">Default wallet</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["jazzcash", "JazzCash"],
                      ["easypaisa", "EasyPaisa"],
                      ["mobile_wallet", "Other"],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setLocalGw(v)}
                      className={`py-2 rounded-lg text-sm font-semibold border ${localGw === v ? "border-primary bg-primary/10" : "border-white/10"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <Button className="w-full" onClick={handleSetupSplit} disabled={splitBusy}>
                  {splitBusy ? "Setting up…" : `Create ${splitCount} payment links`}
                </Button>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-between text-sm font-bold">
                  <span>Progress</span>
                  <span>
                    {splitStatus.shares.filter((s) => s.status === "paid").length}/{splitStatus.shares.length} paid
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{
                      width: `${(100 * splitStatus.shares.filter((s) => s.status === "paid").length) / splitStatus.shares.length}%`,
                    }}
                  />
                </div>
                <ul className="space-y-2">
                  {splitStatus.shares.map((s) => (
                    <li
                      key={s.shareIndex}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 p-3 text-sm"
                    >
                      <div>
                        <span className="font-bold">Friend {s.shareIndex}</span> — {formatCurrency(s.amount)}{" "}
                        <span className={s.status === "paid" ? "text-green-500" : "text-amber-500"}>
                          ({s.status})
                        </span>
                      </div>
                      {s.status === "pending" && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => copyLink(s.inviteToken, s.shareIndex)}
                        >
                          {copiedIdx === s.shareIndex ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedIdx === s.shareIndex ? "Copied" : "Copy link"}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground flex items-start gap-2">
                  <Link2 className="w-4 h-4 shrink-0 mt-0.5" />
                  Har dost ko alag link bhejein. Khud ka hissa ada karne ke liye bhi link use karein.
                </p>
                <Button variant="outline" className="w-full" onClick={() => void loadSplitStatus()}>
                  Refresh status
                </Button>
              </div>
            )}
          </div>
        )}

        {payMode === "full" && booking.paymentStatus !== "partial" && (
          <>
            <div className="space-y-4 mb-10">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">
                Select Payment Method
              </label>

              <button
                type="button"
                onClick={() => setMethod("card")}
                className={`w-full flex items-center p-5 rounded-2xl border-2 transition-all ${method === "card" ? "border-primary bg-primary/10" : "border-white/10 bg-background hover:border-white/30"}`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${method === "card" ? "bg-primary text-primary-foreground" : "bg-white/5 text-muted-foreground"}`}
                >
                  <CreditCard />
                </div>
                <div className="text-left">
                  <div className="font-bold text-lg">Credit / Debit Card</div>
                  <div className="text-sm text-muted-foreground">Visa, Mastercard, UnionPay</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMethod("mobile_wallet")}
                className={`w-full flex items-center p-5 rounded-2xl border-2 transition-all ${method === "mobile_wallet" ? "border-primary bg-primary/10" : "border-white/10 bg-background hover:border-white/30"}`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${method === "mobile_wallet" ? "bg-primary text-primary-foreground" : "bg-white/5 text-muted-foreground"}`}
                >
                  <Smartphone />
                </div>
                <div className="text-left">
                  <div className="font-bold text-lg">Mobile Wallet</div>
                  <div className="text-sm text-muted-foreground">JazzCash, EasyPaisa, SadaPay</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMethod("bank_transfer")}
                className={`w-full flex items-center p-5 rounded-2xl border-2 transition-all ${method === "bank_transfer" ? "border-primary bg-primary/10" : "border-white/10 bg-background hover:border-white/30"}`}
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${method === "bank_transfer" ? "bg-primary text-primary-foreground" : "bg-white/5 text-muted-foreground"}`}
                >
                  <Landmark />
                </div>
                <div className="text-left">
                  <div className="font-bold text-lg">Bank Transfer</div>
                  <div className="text-sm text-muted-foreground">Direct online transfer</div>
                </div>
              </button>
            </div>

            <Button size="lg" className="w-full h-14 text-lg" onClick={handlePayFull} disabled={step === "processing"}>
              {step === "processing" ? "Processing Secure Payment..." : `Pay ${formatCurrency(booking.totalAmount)}`}
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}
