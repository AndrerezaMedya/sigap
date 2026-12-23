import type { TransportMode } from "@/lib/types";

export const TRANSPORT_OPTIONS: Array<{ value: TransportMode; label: string }> =
  [
    { value: "motorcycle", label: "Motor" },
    { value: "car", label: "Mobil" },
    { value: "walking", label: "Jalan kaki" },
    { value: "cycling", label: "Sepeda" },
    { value: "public_transport", label: "Transportasi umum" },
  ];

export const DEFAULT_DEMO_LOCATION = {
  label: "Mendeteksi lokasi...",
  lat: -6.9025,
  lng: 107.6188,
  adm4Code: "32.73.14.1002", // Bandung Wetan - Citarum
};

/** The BMKG forecast above is only shown to users this close to that point. */
export const BMKG_COVERAGE_RADIUS_KM = 15;
