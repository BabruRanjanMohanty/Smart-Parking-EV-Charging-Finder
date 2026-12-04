export type StationCategory = "both" | "parking" | "ev";

export type ConnectorType = "CCS2" | "Type 2" | "CHAdeMO" | "NACS";

export type BayStatus = "available" | "occupied" | "reserved";

export interface ChargerBay {
  id: string;
  label: string;
  level: string;
  isEV: boolean;
  connectorType?: ConnectorType;
  powerKw?: number;
  status: BayStatus;
  estimatedFreeInMins?: number;
}

export interface Station {
  id: string;
  name: string;
  area: string;
  address: string;
  category: StationCategory;
  coordinates: {
    lat: number;
    lng: number;
  };
  distanceKm?: number;
  etaMins?: number;
  totalParkingSpots: number;
  availableParkingSpots: number;
  totalChargers: number;
  availableChargers: number;
  parkingRatePerHour: number; // INR per hour
  evRatePerKwh: number; // INR per kWh
  idleFeePerMin: number; // INR per min
  maxDurationHours: number;
  chargerTypes: ConnectorType[];
  maxPowerKw: number;
  rating: number;
  amenities: string[];
  open24Hours: boolean;
  bays: ChargerBay[];
}

export type ReservationStatus =
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled";

export type PaymentStatus = "paid" | "pending" | "refunded";

export type PaymentMethod = "upi" | "card" | "wallet";

export interface PricingBreakdown {
  parkingFee: number;
  chargingFee: number;
  serviceFee: number;
  discount: number;
  total: number;
  estimatedKwh: number;
}

export interface Reservation {
  id: string;
  bookingCode: string;
  stationId: string;
  stationName: string;
  stationAddress: string;
  bayId: string;
  bayLabel: string;
  isEV: boolean;
  connectorType?: ConnectorType;
  powerKw?: number;
  vehicleModel: string;
  licensePlate: string;
  arrivalTime: string;
  durationHours: number;
  status: ReservationStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  transactionId?: string;
  pricing: PricingBreakdown;
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  reservationId: string;
  bookingCode: string;
  stationName: string;
  amount: number;
  method: PaymentMethod;
  promoCode?: string;
  discountApplied: number;
  cardLast4?: string;
  status: "succeeded" | "refunded";
  createdAt: string;
}

export interface NavigationStep {
  instruction: string;
  street: string;
  distanceMeters: number;
  durationMins: number;
}

export interface NavigationRoute {
  stationId: string;
  stationName: string;
  originCoords: { lat: number; lng: number };
  destinationCoords: { lat: number; lng: number };
  waypoints: Array<{ lat: number; lng: number }>;
  totalDistanceKm: number;
  etaMins: number;
  steps: NavigationStep[];
}

export type UserRole = "user" | "admin";

export interface AuthSession {
  email: string;
  name: string;
  role: UserRole;
  issuedAt: number;
}

export interface CityDatabase {
  stations: Station[];
  reservations: Reservation[];
  transactions: PaymentTransaction[];
  walletBalance: number;
}
