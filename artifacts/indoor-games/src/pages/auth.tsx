import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useLoginUser, useRegisterUser } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { homeForUser } from "@/lib/home-for-user";
import { safeReturnUrl } from "@/lib/safe-return-url";
import { Button, Input, Card, CardContent } from "@/components/ui/primitives";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [, setLocation] = useLocation();
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const venuePortal = searchParams.get("portal") === "venue";
  const returnUrl = safeReturnUrl(searchParams.get("returnUrl"));

  const { setToken, setUser } = useAuth();

  const loginMutation = useLoginUser();
  const registerMutation = useRegisterUser();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });
  const [registerAccountType, setRegisterAccountType] = useState<"player" | "venue_owner">(
    venuePortal ? "venue_owner" : "player",
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isLogin && venuePortal) setRegisterAccountType("venue_owner");
  }, [isLogin, venuePortal]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    try {
      if (isLogin) {
        const res = await loginMutation.mutateAsync({
          data: { email: formData.email, password: formData.password },
        });
        localStorage.setItem("auth_token", res.token);
        setToken(res.token);
        setUser(res.user);
        setLocation(returnUrl ?? homeForUser(res.user));
      } else {
        const res = await registerMutation.mutateAsync({
          data: {
            name: formData.name,
            email: formData.email,
            password: formData.password,
            phone: formData.phone || undefined,
            ...(registerAccountType !== "player" ? { accountType: registerAccountType } : {}),
          },
        });
        localStorage.setItem("auth_token", res.token);
        setToken(res.token);
        setUser(res.user);
        setLocation(returnUrl ?? homeForUser(res.user));
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An error occurred during authentication.";
      setErrorMsg(msg);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 relative">
      <div
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `url(${import.meta.env.BASE_URL}images/pattern.png)`,
          backgroundSize: "cover",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <Card className="border-white/10 p-2 overflow-visible">
          <div className="flex gap-2 p-2 mb-6 bg-background rounded-xl">
            <Button
              variant={isLogin ? "default" : "ghost"}
              className="flex-1"
              onClick={() => {
                setIsLogin(true);
                setErrorMsg("");
              }}
            >
              Sign In
            </Button>
            <Button
              variant={!isLogin ? "default" : "ghost"}
              className="flex-1"
              onClick={() => {
                setIsLogin(false);
                setErrorMsg("");
              }}
            >
              Register
            </Button>
          </div>

          <CardContent>
            <h2 className="text-3xl font-black mb-2">
              {venuePortal && !isLogin ? "Venue owner signup" : isLogin ? "Welcome Back" : "Create Account"}
            </h2>
            <p className="text-muted-foreground mb-8">
              {venuePortal && !isLogin
                ? "Register to manage your venues and bookings in the owner portal."
                : isLogin
                  ? "Enter your credentials to access your account."
                  : "Sign up to book venues or manage your facility."}
            </p>

            {venuePortal && (
              <p className="text-xs text-muted-foreground mb-4 -mt-4">
                Players can{" "}
                <button
                  type="button"
                  className="text-primary font-bold underline-offset-2 hover:underline"
                  onClick={() => setLocation("/auth")}
                >
                  use the regular sign-up
                </button>{" "}
                without the owner portal.
              </p>
            )}

            {errorMsg && (
              <div className="bg-destructive/20 border border-destructive text-destructive px-4 py-3 rounded-xl mb-6 text-sm font-bold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <span className="text-sm font-semibold text-foreground tracking-tight">Account type</span>
                  <div
                    className="flex rounded-xl border border-border bg-muted/40 p-1 gap-1"
                    role="group"
                    aria-label="Account type"
                  >
                    <button
                      type="button"
                      onClick={() => setRegisterAccountType("player")}
                      className={cn(
                        "flex-1 rounded-lg py-2.5 px-3 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        registerAccountType === "player"
                          ? "bg-background text-foreground shadow-sm border border-border/80"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      Player
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegisterAccountType("venue_owner")}
                      className={cn(
                        "flex-1 rounded-lg py-2.5 px-3 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        registerAccountType === "venue_owner"
                          ? "bg-background text-foreground shadow-sm border border-border/80"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      Venue owner
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {registerAccountType === "venue_owner"
                      ? "You will access the venue dashboard to manage your facilities and bookings."
                      : "You will use the app to discover venues, book courts, and join clubs or tournaments."}
                  </p>
                </div>
              )}

              {!isLogin && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">
                    Full Name
                  </label>
                  <Input
                    name="name"
                    placeholder="John Doe"
                    required={!isLogin}
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Email Address
                </label>
                <Input
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  required
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              {!isLogin && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">
                    Phone Number (Optional)
                  </label>
                  <Input
                    name="phone"
                    type="tel"
                    placeholder="+92 300 1234567"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">
                  Password
                </label>
                <Input
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  minLength={6}
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>

              <Button
                type="submit"
                className="w-full mt-6"
                size="lg"
                disabled={loginMutation.isPending || registerMutation.isPending}
              >
                {loginMutation.isPending || registerMutation.isPending
                  ? "Processing..."
                  : isLogin
                    ? "Sign In"
                    : "Register"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
