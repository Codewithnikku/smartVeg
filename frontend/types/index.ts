export type UserRole = "distributor" | "driver" | "admin" | "facility_operator";

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at?: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export type WasteCondition = "fresh" | "slightly_spoiled" | "spoiled" | "rotten" | "mixed";

export type RequestStatus =
  | "submitted"
  | "verified"
  | "assigned"
  | "collected"
  | "delivered"
  | "processing"
  | "processed"
  | "rejected"
  | "exception"
  | "failed_pickup";

export interface WasteRequest {
  id: number;
  request_number: string;
  distributor_id: number;
  vegetable_type: string;
  estimated_weight: number;
  condition: WasteCondition;
  image_url?: string | null;
  ai_classification?: string | null;
  ai_condition?: string | null;
  ai_confidence?: number | null;
  ai_is_demo: boolean;
  notes?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: RequestStatus;
  priority: string;
  created_at: string;
  distributor_name?: string | null;
  market_name?: string | null;
  stall_number?: string | null;
  assigned_vehicle?: string | null;
  expected_pickup?: string | null;
}

export interface StatusHistory {
  id: number;
  previous_status?: RequestStatus | null;
  new_status: RequestStatus;
  changed_by_user_id?: number | null;
  notes?: string | null;
  timestamp: string;
}

export interface WasteRequestDetail extends WasteRequest {
  history: StatusHistory[];
}

export interface Vehicle {
  id: number;
  registration_number: string;
  capacity_kg: number;
  availability_status: string;
  current_load_kg: number;
  driver_name?: string | null;
}

export interface Driver {
  id: number;
  user_id: number;
  vehicle_id?: number | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  vehicle_registration?: string | null;
}

export interface Facility {
  id: number;
  name: string;
  facility_type: string;
  capacity: number;
  address: string;
  latitude: number;
  longitude: number;
  current_incoming_batches?: number;
}

export interface Batch {
  id: number;
  batch_number: string;
  vehicle_id?: number | null;
  facility_id?: number | null;
  total_estimated_weight: number;
  actual_weight?: number | null;
  status: string;
  created_at: string;
  vehicle_registration?: string | null;
  facility_name?: string | null;
}

export interface BatchStop {
  request_id: number;
  request_number: string;
  distributor_name?: string | null;
  stall_number?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  estimated_weight: number;
  status: string;
}

export interface BatchDetail extends Batch {
  stops: BatchStop[];
}

export interface DriverRouteStop {
  sequence: number;
  request_id: number;
  request_number: string;
  distributor_name?: string | null;
  latitude: number;
  longitude: number;
  location_is_approximate?: boolean;
  estimated_weight: number;
  distance_from_previous_m: number;
  cumulative_weight: number;
}

export interface RouteAssignment {
  id: number;
  vehicle_id: number;
  driver_id?: number | null;
  assigned_date: string;
  route_sequence: DriverRouteStop[];
  total_distance_m?: number | null;
  estimated_duration_s?: number | null;
  total_estimated_weight?: number | null;
  is_simulated: boolean;
  route_status: string;
}

export interface Collection {
  id: number;
  request_id: number;
  batch_id?: number | null;
  vehicle_id?: number | null;
  driver_id?: number | null;
  actual_weight?: number | null;
  status: string;
  proof_url?: string | null;
  pickup_time?: string | null;
  delivery_time?: string | null;
}

export interface ProcessingRecord {
  id: number;
  batch_id: number;
  facility_id: number;
  received_weight?: number | null;
  accepted_weight?: number | null;
  rejected_weight: number;
  contamination_notes?: string | null;
  inspection_notes?: string | null;
  processing_method?: string | null;
  input_quantity?: number | null;
  output_quantity?: number | null;
  status: string;
  received_at?: string | null;
  completed_at?: string | null;
}

export interface Notification {
  id: number;
  message: string;
  notification_type: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface DashboardStats {
  total_waste_collected_kg: number;
  pending_requests: number;
  active_vehicles: number;
  completed_collections: number;
  recovery_rate: number;
  processing_facilities: number;
  total_requests: number;
  total_distributors: number;
}

export interface TimeSeriesPoint {
  label: string;
  value: number;
}

export interface CategoryBreakdown {
  category: string;
  weight_kg: number;
  count: number;
}

export interface WasteAnalytics {
  daily: TimeSeriesPoint[];
  weekly: TimeSeriesPoint[];
  monthly: TimeSeriesPoint[];
  by_category: CategoryBreakdown[];
  by_stall: CategoryBreakdown[];
}

export interface VehicleUtilization {
  vehicle_id: number;
  registration_number: string;
  trips: number;
  total_weight_kg: number;
  utilization_pct: number;
}

export interface FacilityPerformance {
  facility_id: number;
  name: string;
  batches_received: number;
  input_kg: number;
  output_kg: number;
  recovery_pct: number;
}

export interface VehicleAnalytics {
  utilization: VehicleUtilization[];
  facilities: FacilityPerformance[];
}

export interface EnvironmentalImpact {
  total_collected_kg: number;
  total_recovered_kg: number;
  total_rejected_kg: number;
  co2_saved_kg: number;
  compost_produced_kg: number;
  landfill_diversion_kg: number;
  recovery_rate_pct: number;
}

export interface RouteStop {
  sequence: number;
  request_id: number;
  request_number: string;
  distributor_name?: string | null;
  latitude: number;
  longitude: number;
  location_is_approximate?: boolean;
  estimated_weight: number;
  distance_from_previous_m: number;
  cumulative_weight: number;
}

export interface RouteResult {
  vehicle_id: number;
  vehicle_registration?: string | null;
  is_simulated: boolean;
  stops: RouteStop[];
  total_distance_m: number;
  estimated_duration_s: number;
  total_estimated_weight: number;
  facility_id?: number | null;
  geometry?: number[][] | null;
}

export interface ClassificationResult {
  predicted_category: string;
  predicted_condition?: string | null;
  confidence: number;
  is_demo: boolean;
  model_version: string;
  image_reference?: string | null;
  classified_at: string;
  top_k: { category: string; probability: number }[];
  notice?: string | null;
}

export interface Market {
  id: number;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}
