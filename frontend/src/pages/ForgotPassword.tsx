import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Recycle, Loader2, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

export default function ForgotPassword() {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();

  const handleFetchQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({ title: t("register.fillAll") || "Please enter Email or Mobile Number", variant: "destructive" });
      return;
    }
    setLoading(true);
    
    try {
      const res = await fetch("http://localhost:5000/api/auth/get-security-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch security question");
      
      setSecurityQuestion(data.securityQuestion);
      setStep(2);
    } catch (err: any) {
      toast({ title: "Account lookup failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityAnswer || !newPassword) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: t("register.passwordMin") || "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setLoading(true);
    
    try {
      const res = await fetch("http://localhost:5000/api/auth/reset-password-security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, securityAnswer, newPassword }),
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password");
      
      toast({ title: "Success!", description: data.message });
      navigate("/login");
    } catch (err: any) {
      toast({ title: "Reset failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen hero-gradient flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card rounded-2xl border border-border shadow-xl p-8 animate-fade-in">
        <div className="text-center mb-8">
          <div className="eco-gradient w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4">
            {step === 1 ? <Recycle className="h-7 w-7 text-primary-foreground" /> : <ShieldCheck className="h-7 w-7 text-primary-foreground" />}
          </div>
          <h1 className="font-display text-2xl font-bold">Reset Password</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {step === 1 ? "Enter your ID to retrieve your security question" : "Answer your security question to reset"}
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleFetchQuestion} className="space-y-4">
            <div>
              <Label htmlFor="email">{t("login.email")} or Mobile Number</Label>
              <Input 
                id="email" 
                type="text" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="you@example.com or mobile number" 
                className="mt-1.5" 
                autoFocus
              />
            </div>
            
            <Button type="submit" disabled={loading} className="w-full eco-gradient text-primary-foreground mt-4">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                <>Next <ArrowRight className="ml-2 h-4 w-4" /></>
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4 animate-slide-up">
            <div className="p-3 bg-muted rounded-md mb-4 text-sm font-medium border border-border">
              <span className="text-muted-foreground block text-xs mb-1">Security Question:</span>
              "{securityQuestion}"
            </div>
            
            <div>
              <Label htmlFor="securityAnswer">Your Private Answer</Label>
              <Input 
                id="securityAnswer" 
                type="password" 
                value={securityAnswer} 
                onChange={(e) => setSecurityAnswer(e.target.value)} 
                placeholder="Enter answer" 
                className="mt-1.5" 
                autoFocus
              />
            </div>
            
            <div>
              <Label htmlFor="newPassword">New Password</Label>
              <div className="relative mt-1.5 flex items-center">
                <Input 
                  id="newPassword" 
                  type={showPassword ? "text" : "password"} 
                  value={newPassword} 
                  onChange={(e) => setNewPassword(e.target.value)} 
                  placeholder="Min. 6 characters" 
                  className="pr-10" 
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            
            <Button type="submit" disabled={loading} className="w-full eco-gradient text-primary-foreground mt-4">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Set New Password"}
            </Button>
            
            <Button type="button" variant="ghost" onClick={() => setStep(1)} className="w-full mt-2" disabled={loading}>
              Back
            </Button>
          </form>
        )}
        
        <p className="text-center text-sm text-muted-foreground mt-6">
          Remebered it?{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">
            {t("register.signIn")}
          </Link>
        </p>
      </div>
    </div>
  );
}
