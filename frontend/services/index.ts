import { api, downloadFile } from "@/lib/api";
import type {
  Batch,
  BatchDetail,
  ClassificationResult,
  Collection,
  DashboardStats,
  Driver,
  EnvironmentalImpact,
  Facility,
  Market,
  Notification,
  Page,
  ProcessingRecord,
  RouteAssignment,
  RouteResult,
  User,
  Vehicle,
  VehicleAnalytics,
  WasteAnalytics,
  WasteRequest,
  WasteRequestDetail,
} from "@/types";

function qs(params: Record<string, unknown> = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.append(key, String(value));
    }
  });
  const str = search.toString();
  return str ? `?${str}` : "";
}

export const authService = {
  me: () => api.get<User>("/auth/me"),
  forgotPassword: (email: string) =>
    api.post<{ detail: string }>("/auth/forgot-password", { email }, { auth: false }),
  resetPassword: (token: string, password: string, confirm_password: string) =>
    api.post<{ detail: string }>(
      "/auth/reset-password",
      { token, password, confirm_password },
      { auth: false },
    ),
};

export const marketService = {
  list: () => api.get<Market[]>("/markets", { auth: false }),
};

export const distributorService = {
  profile: () => api.get<any>("/distributors/profile"),
  updateProfile: (payload: Record<string, unknown>) => api.put<any>("/distributors/profile", payload),
  list: (params: { search?: string; page?: number; page_size?: number } = {}) =>
    api.get<Page<any>>(`/distributors${qs(params)}`),
};

export const requestService = {
  list: (params: { status?: string; search?: string; page?: number; page_size?: number } = {}) =>
    api.get<Page<WasteRequest>>(`/waste-requests${qs(params)}`),
  get: (id: number) => api.get<WasteRequestDetail>(`/waste-requests/${id}`),
  create: (payload: Record<string, unknown>) => api.post<WasteRequest>("/waste-requests", payload),
  changeStatus: (id: number, status: string, notes?: string, vegetable_type?: string) =>
    api.patch<WasteRequest>(`/waste-requests/${id}/status`, { status, notes, vegetable_type }),
  verify: (id: number, corrected_category?: string) =>
    api.post<WasteRequest>(
      `/waste-requests/${id}/verify${qs({ corrected_category })}`,
    ),
  reject: (id: number, notes?: string) =>
    api.post<WasteRequest>(`/waste-requests/${id}/reject`, { notes }),
};

export const vehicleService = {
  list: (params: { availability_status?: string; page?: number; page_size?: number } = {}) =>
    api.get<Page<Vehicle>>(`/vehicles${qs(params)}`),
  create: (payload: Record<string, unknown>) => api.post<Vehicle>("/vehicles", payload),
  update: (id: number, payload: Record<string, unknown>) => api.patch<Vehicle>(`/vehicles/${id}`, payload),
  remove: (id: number) => api.delete<{ detail: string }>(`/vehicles/${id}`),
};

export const driverService = {
  list: (params: { page?: number; page_size?: number } = {}) =>
    api.get<Page<Driver>>(`/drivers${qs(params)}`),
  me: () => api.get<Driver>("/drivers/me"),
  update: (id: number, payload: { vehicle_id: number | null }) => api.patch<Driver>(`/drivers/${id}`, payload),
  create: (payload: { user_id: number; vehicle_id?: number | null }) =>
    api.post<Driver>("/drivers", payload),
};

export const collectionService = {
  list: (params: { page?: number; page_size?: number } = {}) =>
    api.get<Page<Collection>>(`/collections${qs(params)}`),
  batches: (params: { page?: number; page_size?: number } = {}) =>
    api.get<Page<Batch>>(`/collections/batches${qs(params)}`),
  assign: (payload: { vehicle_id: number; request_ids: number[]; facility_id?: number | null }) =>
    api.post<BatchDetail>("/collections/assign", payload),
  pickup: (id: number, payload: { actual_weight: number; proof_url?: string; notes?: string }) =>
    api.post<Collection>(`/collections/${id}/pickup`, payload),
  delivery: (id: number, payload: { facility_id?: number | null; notes?: string }) =>
    api.post<Collection>(`/collections/${id}/delivery`, payload),
};

export const facilityService = {
  list: () => api.get<Facility[]>("/facilities"),
  create: (payload: Record<string, unknown>) => api.post<Facility>("/facilities", payload),
  incomingBatches: (id: number) => api.get<Batch[]>(`/facilities/${id}/incoming-batches`),
};

export const processingService = {
  list: (params: { page?: number; page_size?: number } = {}) =>
    api.get<Page<ProcessingRecord>>(`/processing${qs(params)}`),
  receive: (batchId: number, payload: Record<string, unknown>) =>
    api.post<ProcessingRecord>(`/processing${qs({ batch_id: batchId })}`, payload),
  start: (id: number, payload: Record<string, unknown>) =>
    api.post<ProcessingRecord>(`/processing/${id}/start`, payload),
  complete: (id: number, output_quantity: number) =>
    api.post<ProcessingRecord>(`/processing/${id}/complete`, { output_quantity }),
};

export const routeService = {
  list: () => api.get<RouteAssignment[]>("/routes"),
  optimize: (payload: {
    vehicle_id: number;
    request_ids: number[];
    facility_id?: number | null;
    assigned_date?: string;
  }) => api.post<RouteResult>("/routes/optimize", payload),
};

export const aiService = {
  status: () =>
    api.get<{ demo_mode: boolean; model_version: string; categories: string[]; torch_available: boolean }>(
      "/ai/status",
    ),
  classify: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.upload<ClassificationResult>("/ai/classify-image", form);
  },
};

export const uploadService = {
  image: (file: File, folder = "waste") => {
    const form = new FormData();
    form.append("file", file);
    return api.upload<{ url: string }>(`/uploads/image${qs({ folder })}`, form);
  },
};

export const analyticsService = {
  dashboard: () => api.get<DashboardStats>("/analytics/dashboard"),
  waste: (days = 14) => api.get<WasteAnalytics>(`/analytics/waste${qs({ days })}`),
  vehicles: () => api.get<VehicleAnalytics>("/analytics/vehicles"),
  environment: () => api.get<EnvironmentalImpact>("/analytics/environment"),
  distributor: () => api.get<any>("/analytics/distributor"),
};

export const notificationService = {
  list: (params: { unread_only?: boolean; page?: number; page_size?: number } = {}) =>
    api.get<Page<Notification>>(`/notifications${qs(params)}`),
  unreadCount: () => api.get<{ unread: number }>("/notifications/unread-count"),
  markRead: (id: number) => api.post<{ detail: string }>(`/notifications/${id}/read`),
  markAllRead: () => api.post<{ detail: string }>("/notifications/read-all"),
};

export const userService = {
  list: (params: { role?: string; is_active?: boolean; search?: string; page?: number; page_size?: number } = {}) =>
    api.get<Page<User>>(`/users${qs(params)}`),
  create: (payload: Record<string, unknown>) => api.post<User>("/users", payload),
  update: (id: number, payload: Record<string, unknown>) => api.patch<User>(`/users/${id}`, payload),
  deactivate: (id: number) => api.delete<{ detail: string }>(`/users/${id}`),
};

export const auditService = {
  list: (params: { entity_type?: string; action?: string; page?: number; page_size?: number } = {}) =>
    api.get<Page<any>>(`/audit-logs${qs(params)}`),
};

export const reportService = {
  download: (reportType: string, format: "csv" | "pdf") =>
    downloadFile(
      `/reports/${reportType}${qs({ format })}`,
      `smartveg_${reportType}.${format}`,
    ),
};
