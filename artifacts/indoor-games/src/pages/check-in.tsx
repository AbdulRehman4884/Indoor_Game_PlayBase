import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useCheckInBooking } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Input, Card } from "@/components/ui/primitives";
import { QrCode, CheckCircle2 } from "lucide-react";

export default function CheckIn() {
  const { isAuthenticated, isPlayer, isCafeOwner } = useAuth();
  const [, setLocation] = useLocation();
  const [qrCode, setQrCode] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [message, setMessage] = useState<{type: 'success'|'error', text: string} | null>(null);
  
  const checkInMutation = useCheckInBooking();

  if (!isAuthenticated) {
    return (
      <div className="container max-w-md mx-auto px-4 py-16">
        <Card className="border-white/10 p-8 text-center">
          <h2 className="text-2xl font-black mb-2">Login required</h2>
          <p className="text-muted-foreground mb-6">Check-in is available for venue staff.</p>
          <Link href="/auth">
            <Button className="w-full">Login</Button>
          </Link>
        </Card>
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

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      const id = parseInt(bookingId);
      if(isNaN(id)) throw new Error("Invalid Booking ID");
      await checkInMutation.mutateAsync({ bookingId: id, data: { qrCode } });
      setMessage({ type: 'success', text: "Successfully checked in!" });
      setQrCode("");
      setBookingId("");
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || "Invalid QR code or booking not found." });
    }
  };

  return (
    <div className="container max-w-md mx-auto px-4 py-20">
      <Card className="border-white/10 p-8 text-center">
        <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <QrCode className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-3xl font-black mb-2">Venue Check-In</h1>
        <p className="text-muted-foreground mb-8">Enter the booking ID and QR string from the customer's pass.</p>

        {message && (
          <div className={`p-4 rounded-xl mb-6 font-bold flex items-center justify-center gap-2 ${message.type === 'success' ? 'bg-primary/20 text-primary border border-primary/30' : 'bg-destructive/20 text-destructive border border-destructive/30'}`}>
            {message.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
            {message.text}
          </div>
        )}

        <form onSubmit={handleCheckIn} className="space-y-4">
          <Input 
            placeholder="Booking ID (e.g. 123)" 
            value={bookingId} 
            onChange={e => setBookingId(e.target.value)} 
            required 
          />
          <Input 
            placeholder="QR Code String" 
            value={qrCode} 
            onChange={e => setQrCode(e.target.value)} 
            required 
          />
          <Button type="submit" className="w-full h-14 text-lg mt-4" disabled={checkInMutation.isPending}>
            {checkInMutation.isPending ? "Verifying..." : "Verify & Check-In"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
