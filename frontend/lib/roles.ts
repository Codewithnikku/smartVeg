import type { UserRole } from "@/types";

export const ROLE_HOME: Record<UserRole, string> = {
  distributor: "/distributor",
  driver: "/driver",
  admin: "/admin",
  facility_operator: "/operator",
};

export const ROLE_LABEL: Record<UserRole, string> = {
  distributor: "Distributor",
  driver: "Collection Driver",
  admin: "Market Administrator",
  facility_operator: "Facility Operator",
};
