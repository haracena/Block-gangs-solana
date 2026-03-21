import { Navbar } from "@/components/layout/Navbar";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background relative">
      <Navbar />
      <div className="flex-1 w-full relative h-full">
        {children}
      </div>
    </div>
  );
}
