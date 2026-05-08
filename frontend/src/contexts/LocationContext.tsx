import React, { createContext, useContext, useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "./LanguageContext";

interface Coordinates {
  lat: number;
  lng: number;
}

interface LocationContextType {
  locationEnabled: boolean;
  coordinates: Coordinates | null;
  locationName: string | null;
  toggleLocation: () => void;
  setManualLocation: (name: string, lat: number, lng: number) => void;
}

export const TAMIL_NADU_CITIES = [
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore", lat: 11.0168, lng: 76.9558 },
  { name: "Madurai", lat: 9.9252, lng: 78.1198 },
  { name: "Tiruchirappalli", lat: 10.7905, lng: 78.7047 },
  { name: "Salem", lat: 11.6643, lng: 78.1460 },
  { name: "Tirunelveli", lat: 8.7139, lng: 77.7567 },
  { name: "Vellore", lat: 12.9165, lng: 79.1325 },
  { name: "Tiruppur", lat: 11.1085, lng: 77.3411 },
  { name: "Erode", lat: 11.3410, lng: 77.7172 },
  { name: "Thoothukudi", lat: 8.7642, lng: 78.1348 }
];

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export const LocationProvider = ({ children }: { children: React.ReactNode }) => {
  const [locationEnabled, setLocationEnabled] = useState(false);
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const { toast } = useToast();
  const { t } = useLanguage();

  const requestLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: t("location.error") || "Geolocation is not supported by your browser",
        variant: "destructive",
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setCoordinates({ lat, lng });
        setLocationEnabled(true);
        
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
          const data = await res.json();
          const name = data.address?.city || data.address?.town || data.address?.village || data.address?.state || "Unknown Location";
          setLocationName(name);
        } catch (error) {
          console.error("Error fetching location name", error);
        }

        toast({
          title: t("location.enabled") || "Location enabled successfully",
        });
      },
      (error) => {
        console.error("Error getting location", error);
        toast({
          title: t("location.denied") || "Location access denied. Please enable it in your browser settings.",
          variant: "destructive",
        });
        setLocationEnabled(false);
        setCoordinates(null);
        setLocationName(null);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const toggleLocation = () => {
    if (locationEnabled) {
      setLocationEnabled(false);
      setCoordinates(null);
      setLocationName(null);
      toast({
        title: t("location.disabled") || "Location disabled",
      });
    } else {
      requestLocation();
    }
  };

  const setManualLocation = (name: string, lat: number, lng: number) => {
    setCoordinates({ lat, lng });
    setLocationName(name);
    setLocationEnabled(true);
    toast({
      title: `${t("location.enabled") || "Location set to"} ${name}`,
    });
  };

  return (
    <LocationContext.Provider value={{ locationEnabled, coordinates, locationName, toggleLocation, setManualLocation }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationContext = () => {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error("useLocationContext must be used within a LocationProvider");
  }
  return context;
};
