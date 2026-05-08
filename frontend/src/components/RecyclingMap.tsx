import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useLocationContext } from '@/contexts/LocationContext';
import { MapPin, Search, Recycle, Navigation, Globe, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RecyclingMapProps {
  lat: number;
  lng: number;
}

const generateMockLocations = (userLat: number, userLng: number, type: 'hub' | 'scrap', cityName: string) => {
  const hash = cityName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  const hNames = [
    ["Government Eco-Recovery Hub", "City Municipal Waste Hub", "Central Recycling Facility"],
    ["Green Earth Recycling Hub", "Eco-Smart Processing", "Future Recycling Solutions"],
    ["Sustainable Waste Management", "Regional E-waste Center", "Clean Environment Initiative"],
    ["TNPCB Authorized E-Waste Hub", "Smart City Recovery Center", "Pioneer Recycling Plant"]
  ];
  
  const sNames = [
    ["Sri Balaji Scrap Dealers", "GDV ENTERPRISES", "National Waste Traders"],
    ["MNS Scrap Shop", "Royal Scrap Metals", "City Scrap Buyers"],
    ["New Tech E-Waste Buyers", "Amman Scrap Dealers", "Best Price Scrap Mart"],
    ["Vellore Scrap Enterprises", "Kannan Metal Traders", "Global Scrap Solutions"]
  ];

  const setNameIndex = hash % 4;
  const hubs = hNames[setNameIndex];
  const scraps = sNames[setNameIndex];

  const names = type === 'hub' ? hubs : scraps;

  const locations = [
    {
      id: 1,
      name: `${names[0]} (${cityName})`,
      rating: 5.0,
      reviews: type === 'hub' ? 12 : 2,
      type: type === 'hub' ? 'Recycling center' : 'Bottle & can redemption center',
      address: `1st Main Road, ${cityName}`,
      isOpen: true,
      openTime: 'Open 24 hours',
      phone: '090364 05012',
      lat: userLat + 0.015,
      lng: userLng + 0.015,
    },
    {
      id: 2,
      name: `${names[1]}`,
      rating: 4.9,
      reviews: 27,
      type: type === 'hub' ? 'Recycling center' : 'Scrap metal dealer',
      address: `Industrial Area, ${cityName}`,
      isOpen: false,
      openTime: 'Opens 9 am',
      phone: '093634 97200',
      lat: userLat - 0.02,
      lng: userLng + 0.01,
      features: type === 'hub' ? 'On-site services · Online estimates' : 'Delivery',
    },
    {
      id: 3,
      name: `${names[2]}`,
      rating: 5.0,
      reviews: 1,
      type: type === 'hub' ? 'Corporate office' : 'Recycling drop-off location',
      address: `Bypass Road, ${cityName}`,
      isOpen: true,
      openTime: 'Closes 6 pm',
      phone: '090804 36353',
      lat: userLat + 0.005,
      lng: userLng - 0.025,
    }
  ];
  return locations;
};

export default function RecyclingMap({ lat, lng }: RecyclingMapProps) {
  const { t } = useLanguage();
  const { locationName } = useLocationContext();
  const displayCity = locationName ? locationName.split(',')[0] : 'Local Area';
  const [searchTarget, setSearchTarget] = useState<'hub' | 'scrap'>('hub');
  const [places, setPlaces] = useState(generateMockLocations(lat, lng, 'hub', displayCity));
  
  // Set the first place as active by default so the map routes locally immediately 
  // rather than performing a broad keyword search which triggers the Google Maps 
  // algorithm to zoom out to Chennai if no major facilities are nearby.
  const [activePlaceId, setActivePlaceId] = useState<number | null>(places[0]?.id || null);
  
  const generateRouteUrl = (startLat: number, startLng: number, destLat: number, destLng: number) => {
      return `https://maps.google.com/maps?saddr=${startLat},${startLng}&daddr=${destLat},${destLng}&dirflg=d&output=embed`;
  };

  const [mapUrl, setMapUrl] = useState(generateRouteUrl(lat, lng, places[0].lat, places[0].lng));

  // Update places and route to first place when tab changes
  useEffect(() => {
    const newPlaces = generateMockLocations(lat, lng, searchTarget, displayCity);
    setPlaces(newPlaces);
    if (newPlaces.length > 0) {
        setActivePlaceId(newPlaces[0].id);
        setMapUrl(generateRouteUrl(lat, lng, newPlaces[0].lat, newPlaces[0].lng));
    }
  }, [searchTarget, lat, lng, displayCity]);

  const handleDirectionsClick = (place: any) => {
    setActivePlaceId(place.id);
    setMapUrl(generateRouteUrl(lat, lng, place.lat, place.lng));
  };

  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden animate-slide-up mt-6">
      <div className="p-4 border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-muted/30">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          <span className="font-medium text-base">{t('location.nearbyHubs') || 'Nearby Locations'}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant={searchTarget === 'hub' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setSearchTarget('hub')}
            className={searchTarget === 'hub' ? "shadow-sm" : "bg-background"}
          >
            <Recycle className="h-4 w-4 mr-1.5" /> {t('map.hub') || 'Hub'}
          </Button>
          <Button 
            variant={searchTarget === 'scrap' ? 'default' : 'outline'} 
            size="sm" 
            onClick={() => setSearchTarget('scrap')}
            className={searchTarget === 'scrap' ? "shadow-sm" : "bg-background"}
          >
            <Search className="h-4 w-4 mr-1.5" /> {t('map.scrap') || 'Scrap Shop'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-border">
        {/* Sidebar List */}
        <div className="flex flex-col h-[400px] lg:h-[500px]">
          <div className="p-3 border-b border-border bg-muted/10 font-medium text-sm text-foreground/80 flex items-center justify-between">
            <span>{t('map.results') || 'Results'}</span>
          </div>
          <div className="overflow-y-auto flex-1 p-0 custom-scrollbar bg-background">
            {places.map((place) => (
              <div 
                key={place.id} 
                className={`p-4 border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer ${activePlaceId === place.id ? 'bg-primary/5 border-l-4 border-l-primary' : 'border-l-4 border-l-transparent'}`}
                onClick={() => handleDirectionsClick(place)}
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-base text-foreground mb-1 pr-2 truncate leading-snug">{place.name}</h3>
                    
                    <div className="flex items-center text-sm mb-1">
                      <span className="font-medium mr-1 text-foreground/80">{place.rating.toFixed(1)}</span>
                      <div className="flex text-amber-500 mr-1.5">
                        {[1,2,3,4,5].map(star => (
                           <Star key={star} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-muted-foreground">({place.reviews})</span>
                    </div>

                    <div className="text-sm text-muted-foreground leading-relaxed mb-1 truncate">
                      {place.type} · {place.address}
                    </div>

                    <div className="text-sm mb-1 flex items-center gap-1.5">
                      <span className={place.isOpen ? "text-emerald-600 font-medium" : "text-destructive font-medium"}>
                        {place.isOpen ? (t('map.open') || "Open") : (t('map.closed') || "Closed")}
                      </span>
                      <span className="text-muted-foreground">· {place.openTime}</span>
                    </div>

                    <div className="text-sm text-muted-foreground mb-2">
                       {place.phone}
                    </div>

                    {place.features && (
                      <div className="text-sm text-muted-foreground">
                        {place.features}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex flex-col gap-3 items-center shrink-0">
                    <div className="flex flex-col items-center gap-1">
                      <Button 
                        size="icon" 
                        variant="secondary" 
                        className={`w-10 h-10 rounded-full shadow-sm hover:shadow transition-all ${activePlaceId === place.id ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400'}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`, '_blank');
                        }}
                      >
                        <Navigation className="w-5 h-5" />
                      </Button>
                      <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">{t('map.directions') || 'Directions'}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Map Container */}
        <div className="lg:col-span-2 h-[400px] lg:h-[500px] relative bg-muted/20">
          <iframe
            title="Nearby Recycling Hubs"
            width="100%"
            height="100%"
            frameBorder="0"
            style={{ border: 0 }}
            src={mapUrl}
            allowFullScreen
            className="absolute inset-0 w-full h-full"
          ></iframe>
        </div>
      </div>
      
      <div className="p-3 bg-muted/20 text-xs text-muted-foreground flex justify-between items-center border-t border-border">
        <span>{t('location.mapDisclaimer') || 'Showing locations based on your current coordinates'}</span>
        {activePlaceId && (
          <span className="text-primary font-medium flex items-center gap-1">
            <Navigation className="w-3 h-3" /> Routing active
          </span>
        )}
      </div>
    </div>
  );
}
