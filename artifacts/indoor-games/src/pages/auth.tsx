import { useState } from "react";
import { useLocation } from "wouter";
import { useLoginUser, useRegisterUser } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Input, Card, CardContent } from "@/components/ui/primitives";
import { motion } from "framer-motion";

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [, setLocation] = useLocation();
  const { setToken, setUser } = useAuth();
  
  const loginMutation = useLoginUser();
  const registerMutation = useRegisterUser();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: ''
  });
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({...prev, [e.target.name]: e.target.value}));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    try {
      if (isLogin) {
        const res = await loginMutation.mutateAsync({ data: { email: formData.email, password: formData.password }});
        localStorage.setItem('auth_token', res.token);
        setToken(res.token);
        setUser(res.user);
        setLocation("/");
      } else {
        const res = await registerMutation.mutateAsync({ data: formData });
        localStorage.setItem('auth_token', res.token);
        setToken(res.token);
        setUser(res.user);
        setLocation("/");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred during authentication.");
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 relative">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}images/pattern.png)`, backgroundSize: 'cover' }} />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <Card className="border-white/10 p-2">
          <div className="flex gap-2 p-2 mb-6 bg-background rounded-xl">
            <Button 
              variant={isLogin ? "default" : "ghost"} 
              className="flex-1"
              onClick={() => {setIsLogin(true); setErrorMsg("");}}
            >
              Sign In
            </Button>
            <Button 
              variant={!isLogin ? "default" : "ghost"} 
              className="flex-1"
              onClick={() => {setIsLogin(false); setErrorMsg("");}}
            >
              Register
            </Button>
          </div>

          <CardContent>
            <h2 className="text-3xl font-black mb-2">{isLogin ? "Welcome Back" : "Create Account"}</h2>
            <p className="text-muted-foreground mb-8">
              {isLogin ? "Enter your credentials to access your account." : "Sign up to start booking venues."}
            </p>

            {errorMsg && (
              <div className="bg-destructive/20 border border-destructive text-destructive px-4 py-3 rounded-xl mb-6 text-sm font-bold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">Full Name</label>
                  <Input name="name" placeholder="John Doe" required={!isLogin} value={formData.name} onChange={handleChange} />
                </div>
              )}
              
              <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">Email Address</label>
                <Input name="email" type="email" placeholder="john@example.com" required value={formData.email} onChange={handleChange} />
              </div>

              {!isLogin && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">Phone Number (Optional)</label>
                  <Input name="phone" type="tel" placeholder="+92 300 1234567" value={formData.phone} onChange={handleChange} />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">Password</label>
                <Input name="password" type="password" placeholder="••••••••" required minLength={6} value={formData.password} onChange={handleChange} />
              </div>

              <Button type="submit" className="w-full mt-6" size="lg" disabled={loginMutation.isPending || registerMutation.isPending}>
                {loginMutation.isPending || registerMutation.isPending ? "Processing..." : (isLogin ? "Sign In" : "Register")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
