import type { User } from "@workspace/api-client-react";

export function homeForUser(user: User) {
  if (user.role === "super_admin" || user.role === "admin") return "/admin";
  if (user.role === "venue_manager") return "/venue-manager";
  if (user.role === "cafe_owner") return "/cafe";
  if (user.role === "player") return "/venues";
  return "/";
}
