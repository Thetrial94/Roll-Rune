import { HomeMainMenu } from "@/components/home-main-menu";

export default function HomePage() {
  return (
    <div className="min-h-[calc(100vh-9rem)] tavern-ambient">
      <div className="container mx-auto px-2 sm:px-4 py-2 sm:py-4">
        <div className="mx-auto max-w-5xl">
          <HomeMainMenu />
        </div>
      </div>
    </div>
  );
}
