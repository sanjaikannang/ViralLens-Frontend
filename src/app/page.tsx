import { ProtectedRoute } from "@/features/auth";
import { DashboardShell } from "@/features/dashboard";

export default function HomePage() {
  return (
    <ProtectedRoute>
      <DashboardShell />
    </ProtectedRoute>
  );
}