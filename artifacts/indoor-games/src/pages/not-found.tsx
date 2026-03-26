import { Link } from "wouter";
import { Button } from "@/components/ui/primitives";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 text-center">
      <AlertCircle className="w-24 h-24 text-destructive mb-6 opacity-80" />
      <h1 className="text-6xl font-black mb-4">404</h1>
      <p className="text-2xl text-muted-foreground font-medium mb-8">Looks like this play is out of bounds.</p>
      <Link href="/">
        <Button size="lg" className="px-10">Return to Home</Button>
      </Link>
    </div>
  );
}
