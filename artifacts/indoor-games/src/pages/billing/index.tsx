import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { 
  Plus,
  Minus,
  Trash2,
  User,
  CalendarDays,
  Clock,
  MapPin,
  CreditCard,
  Banknote,
  Smartphone,
  Printer,
  Save,
  ShoppingCart
} from "lucide-react";

const COURTS = [
  { id: 1, name: "Court 1", hourlyRate: 2500 },
  { id: 2, name: "Court 2", hourlyRate: 2500 },
  { id: 3, name: "Court 3", hourlyRate: 3000 },
];

const DAMAGE_CHARGES = [
  { id: "ball_lost", name: "Ball Lost", amount: 500 },
  { id: "racket_damage", name: "Racket Damage", amount: 1500 },
  { id: "net_damage", name: "Net Damage", amount: 2000 },
];

const PAYMENT_METHODS = [
  { id: "cash", name: "Cash", icon: Banknote },
  { id: "jazzcash", name: "JazzCash", icon: Smartphone },
  { id: "easypaisa", name: "EasyPaisa", icon: Smartphone },
  { id: "abl", name: "ABL Bank", icon: CreditCard },
  { id: "pos", name: "POS/Card", icon: CreditCard },
];

interface LineItem {
  id: string;
  type: "court" | "damage" | "manual";
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

interface PaymentEntry {
  id: string;
  method: string;
  amount: number;
  reference?: string;
  cashReceived?: number;
  changeReturned?: number;
}

export default function BillingPage() {
  const { isAuthenticated, isPlayer, isCafeOwner } = useAuth();
  const [, setLocation] = useLocation();
  
  // Booking details
  const [selectedCourt, setSelectedCourt] = useState<number | null>(null);
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState("10:00");
  const [duration, setDuration] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  
  // Line items
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [tip, setTip] = useState(0);
  
  // Payments
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [cashReceived, setCashReceived] = useState(0);

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to access billing</h2>
          <Link href="/auth">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isPlayer) {
    setLocation("/venues");
    return null;
  }
  if (isCafeOwner) {
    setLocation("/cafe");
    return null;
  }

  const addCourtCharge = () => {
    if (!selectedCourt) return;
    const court = COURTS.find(c => c.id === selectedCourt);
    if (!court) return;
    
    const existingIndex = lineItems.findIndex(item => item.type === 'court');
    if (existingIndex >= 0) {
      const updated = [...lineItems];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: duration,
        amount: court.hourlyRate * duration,
      };
      setLineItems(updated);
    } else {
      setLineItems([...lineItems, {
        id: `court-${Date.now()}`,
        type: 'court',
        name: `${court.name} (${duration} hr${duration > 1 ? 's' : ''})`,
        quantity: duration,
        unitPrice: court.hourlyRate,
        amount: court.hourlyRate * duration,
      }]);
    }
  };

  const addDamageCharge = (charge: typeof DAMAGE_CHARGES[0]) => {
    setLineItems([...lineItems, {
      id: `damage-${Date.now()}`,
      type: 'damage',
      name: charge.name,
      quantity: 1,
      unitPrice: charge.amount,
      amount: charge.amount,
    }]);
  };

  const updateItemQuantity = (id: string, delta: number) => {
    const updated = lineItems.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty, amount: newQty * item.unitPrice };
      }
      return item;
    });
    setLineItems(updated);
  };

  const removeItem = (id: string) => {
    setLineItems(lineItems.filter(item => item.id !== id));
  };

  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const totalAmount = subtotal - discount + tip;
  const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const balance = totalAmount - totalPaid;

  const addPayment = () => {
    if (paymentAmount <= 0) return;
    
    const newPayment: PaymentEntry = {
      id: `pay-${Date.now()}`,
      method: paymentMethod,
      amount: paymentAmount,
    };
    
    if (paymentMethod === 'cash' && cashReceived > 0) {
      newPayment.cashReceived = cashReceived;
      newPayment.changeReturned = cashReceived - paymentAmount;
    }
    
    setPayments([...payments, newPayment]);
    setShowPaymentModal(false);
    setPaymentAmount(0);
    setCashReceived(0);
  };

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-white">NEW BOOKING</h1>
            <p className="text-muted-foreground text-sm mt-1">Create a new booking with billing</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm">
              <Printer className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Print</span>
            </Button>
            <Button size="sm">
              <Save className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Save</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Booking Details & Items */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer & Booking */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                <User className="w-4 h-4 text-primary" /> Booking Details
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter customer name"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    <MapPin className="w-3 h-3 inline mr-1" /> Court *
                  </label>
                  <select
                    value={selectedCourt || ""}
                    onChange={(e) => setSelectedCourt(Number(e.target.value))}
                    className="w-full bg-background border border-border rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-primary"
                  >
                    <option value="">Select</option>
                    {COURTS.map(court => (
                      <option key={court.id} value={court.id}>
                        {court.name} - PKR {court.hourlyRate}/hr
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    <CalendarDays className="w-3 h-3 inline mr-1" /> Date *
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    <Clock className="w-3 h-3 inline mr-1" /> Start Time *
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Duration (hrs)
                  </label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full bg-background border border-border rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-primary"
                  >
                    <option value={0.5}>0.5 hr</option>
                    <option value={1}>1 hr</option>
                    <option value={1.5}>1.5 hrs</option>
                    <option value={2}>2 hrs</option>
                    <option value={2.5}>2.5 hrs</option>
                    <option value={3}>3 hrs</option>
                  </select>
                </div>
              </div>
              
              <Button 
                className="mt-4" 
                onClick={addCourtCharge}
                disabled={!selectedCourt}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Court Charge
              </Button>
            </div>

            {/* Damage Charges */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4">Damage / Additional Charges</h3>
              <div className="flex flex-wrap gap-2">
                {DAMAGE_CHARGES.map(charge => (
                  <button
                    key={charge.id}
                    onClick={() => addDamageCharge(charge)}
                    className="px-4 py-2 bg-red-500/10 text-red-300 rounded-xl text-sm font-bold hover:bg-red-500/20 transition-colors border border-red-500/20"
                  >
                    {charge.name} (PKR {charge.amount})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Bill Summary */}
          <div className="space-y-6">
            {/* Line Items */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4">Bill Items</h3>
              {lineItems.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No items added yet
                </div>
              ) : (
                <div className="space-y-2">
                  {lineItems.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-background rounded-lg">
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-white text-sm truncate">{item.name}</div>
                        <div className="text-xs text-muted-foreground">
                          PKR {item.unitPrice} × {item.quantity}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-primary w-20 text-right">
                          PKR {item.amount}
                        </span>
                        <button 
                          onClick={() => removeItem(item.id)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Summary */}
              <div className="border-t border-white/10 mt-4 pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="text-white">PKR {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Discount</span>
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                    className="w-24 bg-background border border-border rounded px-2 py-1 text-right text-sm"
                    min={0}
                  />
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Tip (not revenue)</span>
                  <input
                    type="number"
                    value={tip}
                    onChange={(e) => setTip(Number(e.target.value))}
                    className="w-24 bg-background border border-border rounded px-2 py-1 text-right text-sm"
                    min={0}
                  />
                </div>
                <div className="flex justify-between text-lg font-bold border-t border-white/10 pt-2">
                  <span className="text-white">Total</span>
                  <span className="text-primary">PKR {totalAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Payments */}
            <div className="padel-card p-4 sm:p-6">
              <h3 className="font-bold text-white mb-4">Payments</h3>
              
              {payments.length > 0 && (
                <div className="space-y-2 mb-4">
                  {payments.map(payment => (
                    <div key={payment.id} className="flex justify-between items-center p-2 bg-background rounded-lg text-sm">
                      <span className="text-muted-foreground capitalize">{payment.method}</span>
                      <span className="text-emerald-400 font-bold">PKR {payment.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center mb-4">
                <span className="text-muted-foreground">Total Paid</span>
                <span className="text-emerald-400 font-bold">PKR {totalPaid.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center mb-4 text-lg">
                <span className="text-white font-bold">Balance Due</span>
                <span className={`font-black ${balance > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  PKR {balance.toLocaleString()}
                </span>
              </div>

              <Button 
                className="w-full" 
                onClick={() => {
                  setPaymentAmount(balance);
                  setShowPaymentModal(true);
                }}
                disabled={balance <= 0}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Add Payment
              </Button>
            </div>
          </div>
        </div>

        {/* Payment Modal */}
        {showPaymentModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="padel-card p-6 w-full max-w-md">
              <h2 className="font-bold text-xl text-white mb-6">Add Payment</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_METHODS.map(method => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id)}
                        className={`p-3 rounded-xl border flex items-center gap-2 transition-all ${
                          paymentMethod === method.id 
                            ? 'border-primary bg-primary/10 text-primary' 
                            : 'border-border text-muted-foreground hover:border-primary/30'
                        }`}
                      >
                        <method.icon className="w-4 h-4" />
                        <span className="text-sm font-bold">{method.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                    Amount
                  </label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-lg font-bold focus:outline-none focus:border-primary"
                  />
                </div>

                {paymentMethod === 'cash' && (
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                      Cash Received
                    </label>
                    <input
                      type="number"
                      value={cashReceived}
                      onChange={(e) => setCashReceived(Number(e.target.value))}
                      className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    />
                    {cashReceived > paymentAmount && (
                      <div className="mt-2 p-3 bg-emerald-500/10 rounded-lg text-emerald-400 text-sm">
                        Change to return: <strong>PKR {(cashReceived - paymentAmount).toLocaleString()}</strong>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setShowPaymentModal(false)}>
                    Cancel
                  </Button>
                  <Button className="flex-1" onClick={addPayment}>
                    Confirm Payment
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
