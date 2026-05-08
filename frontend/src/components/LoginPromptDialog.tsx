import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";

export default function LoginPromptDialog() {
  const { user, loading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  useEffect(() => {
    // If user is logged in, loading, or on auth pages, do nothing
    if (loading || user || location.pathname === "/login" || location.pathname === "/register") {
      setIsOpen(false);
      return;
    }

    // If the dialog is not open, start a 15-second timer to open it
    if (!isOpen) {
      const timer = setTimeout(() => {
        if (!user) {
          setIsOpen(true);
        }
      }, 30000);

      return () => clearTimeout(timer);
    }
  }, [user, loading, location.pathname, isOpen]);

  const handleLoginClick = () => {
    setIsOpen(false);
    navigate("/login");
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {t("prompt.title") || "Unlock Full Features"}
          </DialogTitle>
          <DialogDescription className="text-base pt-3 pb-1">
            <span className="block mb-4 text-muted-foreground">
              {t("prompt.description") || 
                "Please log in to use our smart recycling chatbot and get the full experience. It only takes a second!"}
            </span>
            <span className="flex items-center justify-center bg-primary/10 text-primary font-bold px-4 py-3 rounded-lg border-2 border-primary/20 text-lg shadow-sm">
              login to use our chatbot
            </span>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-6 flex sm:justify-between items-center w-full gap-2">
          <Button variant="ghost" onClick={() => setIsOpen(false)} className="w-full sm:w-auto">
            {t("prompt.later") || "Maybe Later"}
          </Button>
          <Button onClick={handleLoginClick} className="w-full sm:w-auto eco-gradient text-primary-foreground">
            {t("prompt.login") || "Log In Now"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
