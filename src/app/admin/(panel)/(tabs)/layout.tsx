import { AdminNav } from "@/components/admin/AdminNav";

/** Screens with the bottom tab bar. Long forms live outside this group. */
export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="pb-24">{children}</div>
      <AdminNav />
    </>
  );
}
