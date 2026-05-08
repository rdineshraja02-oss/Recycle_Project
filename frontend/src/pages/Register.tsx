import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/contexts/AuthContext";
import { Recycle, Loader2, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("What is your mother's maiden name?");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { login } = useAuth();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !email || !password || !securityAnswer) {
      toast({ title: t("register.fillAll"), description: "Please fill all fields including security question.", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: t("register.passwordMin"), variant: "destructive" });
      return;
    }
    setLoading(true);
    
    try {
      const name = `${firstName.trim()} ${lastName.trim()}`;
      const res = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, securityQuestion, securityAnswer }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }
      
      toast({ title: t("register.success"), description: t("register.canSignIn") });
      navigate("/login");
    } catch (err: any) {
      toast({ title: t("register.failed"), description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Google registration failed");
      }
      
      login(data.token, data.user);
      navigate("/dashboard");
    } catch (err: any) {
      toast({ title: "Google sign-up failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen hero-gradient flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card rounded-2xl border border-border shadow-xl p-8 animate-fade-in">
        <div className="text-center mb-8">
          <div className="eco-gradient w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Recycle className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold">{t("register.title")}</h1>
          <p className="text-muted-foreground text-sm mt-1">{t("register.subtitle")}</p>
        </div>

        <div className="flex justify-center mb-4">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => toast({ title: "Google sign-up failed", variant: "destructive" })}
            theme="outline"
            size="large"
            text="signup_with"
            width="100%"
          />
        </div>

        <div className="relative mb-4">
          <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
          <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">OR</span></div>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John" className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Doe" className="mt-1.5" />
            </div>
          </div>
          <div>
            <Label htmlFor="email">{t("login.email")} or Mobile Number</Label>
            <Input id="email" type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com or 10-digit mobile number" className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="password">{t("login.password")}</Label>
            <div className="relative mt-1.5 flex items-center">
              <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min. 6 characters" className="pr-10" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 text-muted-foreground hover:text-foreground">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>

            </div>
          </div>
          <div>
            <Label htmlFor="securityQuestion">Security Question (For Password Reset)</Label>
            <select
              id="securityQuestion"
              value={securityQuestion}
              onChange={(e) => setSecurityQuestion(e.target.value)}
              className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 mt-1.5"
            >
              <option value="What is your mother's maiden name?">What is your mother's maiden name?</option>
              <option value="What was the name of your first pet?">What was the name of your first pet?</option>
              <option value="What was the make of your first car?">What was the make of your first car?</option>
              <option value="In what city were you born?">In what city were you born?</option>
              <option value="What is your favorite book?">What is your favorite book?</option>
            </select>
          </div>
          <div>
            <Label htmlFor="securityAnswer">Security Answer</Label>
            <Input id="securityAnswer" type="text" value={securityAnswer} onChange={(e) => setSecurityAnswer(e.target.value)} placeholder="Keep this secret" className="mt-1.5" />
          </div>
          <Button type="submit" disabled={loading} className="w-full eco-gradient text-primary-foreground">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("register.create")}
          </Button>
        </form>
        <p className="text-center text-sm text-muted-foreground mt-6">
          {t("register.hasAccount")}{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">
            {t("register.signIn")}
          </Link>
        </p>
      </div>
    </div>
  );
}
