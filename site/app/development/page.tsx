import { Suspense } from "react";
import { Sparkles } from "lucide-react";

import DevelopmentBrowser from "@/components/development-browser";
import { Screen, ScreenHeader } from "@/components/screen";

export default function DevelopmentPage() {
  return (
    <Screen width="wide" ambient>
      <ScreenHeader
        size="hero"
        icon={Sparkles}
        title="Развитие"
        subtitle="Классовые, расовые, общие черты и черты навыков"
      />
      <Suspense
        fallback={
          <div className="py-10 text-center t-body text-muted-foreground">
            Загрузка…
          </div>
        }
      >
        <DevelopmentBrowser />
      </Suspense>
    </Screen>
  );
}
