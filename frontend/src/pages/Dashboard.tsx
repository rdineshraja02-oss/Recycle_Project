import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Upload, BarChart3, Recycle, Clock, Trash2, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import heroBg from "@/assets/hero-bg.jpg";

interface Prediction {
  predicted_class: string;
  item_name?: string;
  confidence_score: number;
  chat_response: string;
  created_at: string;
  image_url: string;
  _id: string; // MongoDB distincts ID
}

const binColors: Record<string, string> = {
  Plastic: "bg-blue-500",
  Paper: "bg-amber-500",
  Glass: "bg-cyan-500",
  Metal: "bg-gray-500",
  Organic: "bg-green-600",
  "E-Waste": "bg-purple-500",
  Hazardous: "bg-red-500",
};

export default function Dashboard() {
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();
  const { token } = useAuth();

  useEffect(() => {
    fetchPredictions();
  }, [token]);

  const fetchPredictions = async () => {
    if (!token) return;
    try {
      const res = await fetch("http://localhost:5000/api/predictions", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPredictions(data);
      } else {
        throw new Error("Failed to fetch predictions");
      }
    } catch (error) {
       toast({ title: "Error loading history", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const deletePrediction = async (id: string) => {
    try {
      const res = await fetch(`http://localhost:5000/api/predictions/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to delete");
      
      setPredictions((prev) => prev.filter((p) => p._id !== id));
      toast({ title: t("dashboard.predictionDeleted") || "History item deleted" });
    } catch (err) {
      toast({ title: t("dashboard.deleteFailed") || "Failed to delete item", variant: "destructive" });
    }
  };

  const totalUploads = predictions.length;
  const mostCommon = totalUploads > 0
    ? Object.entries(
        predictions.reduce<Record<string, number>>((acc, p) => {
          acc[p.predicted_class] = (acc[p.predicted_class] || 0) + 1;
          return acc;
        }, {})
      ).sort((a, b) => b[1] - a[1])[0]?.[0] || "N/A"
    : "N/A";

  const stats = [
    { label: t("dashboard.totalUploads"), value: totalUploads, icon: Upload },
    { label: t("dashboard.mostCommon"), value: mostCommon, icon: Recycle },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="fixed inset-0 opacity-5 pointer-events-none z-0">
        <img src={heroBg} alt="" className="w-full h-full object-cover" />
      </div>
      <div className="container mx-auto px-4 py-8 max-w-5xl relative z-10">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold">{t("dashboard.title")}</h1>
            <p className="text-muted-foreground">{t("dashboard.subtitle")}</p>
          </div>
          <Link to="/upload">
            <Button className="eco-gradient text-primary-foreground gap-2">
              <Upload className="h-4 w-4" /> {t("dashboard.newUpload")}
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-card rounded-xl border border-border p-5 animate-fade-in">
              <div className="flex items-center gap-3 mb-2">
                <div className="eco-gradient w-10 h-10 rounded-lg flex items-center justify-center">
                  <s.icon className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="text-sm text-muted-foreground">{s.label}</span>
              </div>
              <p className="font-display font-bold text-2xl">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Waste Category Counts Section */}
        <div className="mb-8">
          <h2 className="font-display font-semibold text-lg mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Waste Counts
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {Object.keys(binColors).map((category) => {
              const count = predictions.reduce((acc, p) => {
                const cat = p.predicted_class || "Unknown";
                return cat.toLowerCase() === category.toLowerCase() ? acc + 1 : acc;
              }, 0);

              return (
                <div key={category} className="bg-card rounded-xl border border-border p-4 animate-fade-in flex flex-col items-center justify-center text-center shadow-sm">
                  <div className={`w-8 h-8 rounded-full mb-2 flex items-center justify-center ${binColors[category] || "bg-primary"}`}>
                    <Recycle className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-xs font-medium text-muted-foreground mb-1">{category}</span>
                  <span className="font-display font-bold text-xl">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* History */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="p-5 border-b border-border flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="font-display font-semibold text-lg">{t("dashboard.history")}</h2>
          </div>
          {loading ? (
            <div className="p-12 text-center text-muted-foreground">{t("dashboard.loading")}</div>
          ) : predictions.length === 0 ? (
            <div className="p-12 text-center">
              <Recycle className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">{t("dashboard.noHistory")}</p>
              <Link to="/upload">
                <Button className="mt-4 eco-gradient text-primary-foreground gap-2">
                  <Upload className="h-4 w-4" /> {t("dashboard.uploadImage")}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {predictions.map((p) => (
                <div key={p._id} className="p-4 flex items-center gap-4 hover:bg-accent/30 transition-colors">
                  <img 
                    src={p.image_url} 
                    alt={p.predicted_class} 
                    className="w-14 h-14 rounded-lg object-cover flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity" 
                    onClick={() => setSelectedImage(p.image_url)}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {p.predicted_class === "Not Waste" ? (
                        <>
                          <span className="w-3 h-3 rounded-full flex-shrink-0 bg-destructive" />
                          <span className="font-medium">{t("upload.notWaste") || "Image Not Identified As Waste"}</span>
                        </>
                      ) : (
                        <>
                          <span className={`w-3 h-3 rounded-full flex-shrink-0 ${binColors[p.predicted_class] || "bg-primary"}`} />
                          <span className="font-medium">
                            {p.predicted_class}
                            {p.item_name && p.item_name !== "N/A" && <span className="text-muted-foreground ml-1 break-words line-clamp-1">— {p.item_name}</span>}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">{p.chat_response}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-xs text-muted-foreground hidden sm:block">
                      {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => deletePrediction(p._id)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-300"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex items-center justify-center animate-in zoom-in duration-300">
            <button 
              className="absolute -top-3 -right-3 z-10 bg-background text-foreground rounded-full p-1.5 shadow-lg hover:scale-110 transition-transform"
              onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }}
            >
              <X className="h-5 w-5" />
            </button>
            <img 
              src={selectedImage} 
              alt="Enlarged view" 
              className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl bg-black/10" 
              onClick={(e) => e.stopPropagation()} 
            />
          </div>
        </div>
      )}
    </div>
  );
}
