import AppLayout from "@/components/AppLayout";
import { RestaurantProvider } from "@/context/RestaurantContext";

// Layout for all authenticated app routes. Middleware ensures the user is
// signed in before any of these render; this just adds the sidebar shell.
export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RestaurantProvider>
      <AppLayout>{children}</AppLayout>
    </RestaurantProvider>
  );
}
