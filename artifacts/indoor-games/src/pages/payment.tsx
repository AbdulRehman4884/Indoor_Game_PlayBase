import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetBooking, useInitiatePayment, useConfirmPayment } from "@workspace/api-client-react";
import { Button, Card } from "@/components/ui/primitives";
import { CreditCard, Landmark, Smartphone, CheckCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Payment() {
  const [, params] = useRoute("/payment/:id");
  const bookingId = parseInt(params?.id || "0");
  const [, setLocation] = useLocation();
  
  const [method, setMethod] = useState<'card' | 'bank_transfer' | 'mobile_wallet'>('card');
  const [step, setStep] = useState<'select' | 'processing' | 'success'>('select');
  
  const { data: booking } = useGetBooking(bookingId, { query: { enabled: !!bookingId } });
  const initiateMutation = useInitiatePayment();
  const confirmMutation = useConfirmPayment();

  if (!booking) return <div className="p-20 text-center animate-pulse">Loading payment details...</div>;

  const handlePay = async () => {
    setStep('processing');
    try {
      // 1. Initiate
      const initRes = await initiateMutation.mutateAsync({ data: { bookingId, paymentMethod: method } });
      
      // Simulate real payment gateway delay
      await new Promise(r => setTimeout(r, 1500));
      
      // 2. Confirm
      await confirmMutation.mutateAsync({ data: { bookingId, paymentId: initRes.paymentId } });
      
      setStep('success');
      setTimeout(() => setLocation('/bookings'), 2000);
    } catch (err) {
      alert("Payment failed. Please try again.");
      setStep('select');
    }
  };

  if (step === 'success') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center glass-panel p-12 rounded-3xl max-w-md w-full">
          <CheckCircle className="w-24 h-24 text-primary mx-auto mb-6" />
          <h2 className="text-3xl font-black mb-2">Payment Successful!</h2>
          <p className="text-muted-foreground mb-8">Your booking is confirmed.</p>
          <div className="w-12 h-1 bg-primary/20 mx-auto rounded-full overflow-hidden">
            <motion.div className="h-full bg-primary" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 2 }} />
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8 text-center">Complete Payment</h1>

      <Card className="p-6 md:p-10 border-white/10">
        <div className="text-center mb-10">
          <div className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-2">Amount Due</div>
          <div className="text-5xl font-black text-primary">{formatCurrency(booking.totalAmount)}</div>
          <div className="mt-2 text-muted-foreground font-medium">{booking.venueName} • {booking.bookingDate}</div>
        </div>

        <div className="space-y-4 mb-10">
          <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider ml-1">Select Payment Method</label>
          
          <button onClick={() => setMethod('card')} className={`w-full flex items-center p-5 rounded-2xl border-2 transition-all ${method === 'card' ? 'border-primary bg-primary/10' : 'border-white/10 bg-background hover:border-white/30'}`}>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${method === 'card' ? 'bg-primary text-primary-foreground' : 'bg-white/5 text-muted-foreground'}`}><CreditCard /></div>
            <div className="text-left"><div className="font-bold text-lg">Credit / Debit Card</div><div className="text-sm text-muted-foreground">Visa, Mastercard, UnionPay</div></div>
          </button>
          
          <button onClick={() => setMethod('mobile_wallet')} className={`w-full flex items-center p-5 rounded-2xl border-2 transition-all ${method === 'mobile_wallet' ? 'border-primary bg-primary/10' : 'border-white/10 bg-background hover:border-white/30'}`}>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${method === 'mobile_wallet' ? 'bg-primary text-primary-foreground' : 'bg-white/5 text-muted-foreground'}`}><Smartphone /></div>
            <div className="text-left"><div className="font-bold text-lg">Mobile Wallet</div><div className="text-sm text-muted-foreground">JazzCash, EasyPaisa, SadaPay</div></div>
          </button>
          
          <button onClick={() => setMethod('bank_transfer')} className={`w-full flex items-center p-5 rounded-2xl border-2 transition-all ${method === 'bank_transfer' ? 'border-primary bg-primary/10' : 'border-white/10 bg-background hover:border-white/30'}`}>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 ${method === 'bank_transfer' ? 'bg-primary text-primary-foreground' : 'bg-white/5 text-muted-foreground'}`}><Landmark /></div>
            <div className="text-left"><div className="font-bold text-lg">Bank Transfer</div><div className="text-sm text-muted-foreground">Direct online transfer</div></div>
          </button>
        </div>

        <Button size="lg" className="w-full h-14 text-lg" onClick={handlePay} disabled={step === 'processing'}>
          {step === 'processing' ? "Processing Secure Payment..." : `Pay ${formatCurrency(booking.totalAmount)}`}
        </Button>
      </Card>
    </div>
  );
}
