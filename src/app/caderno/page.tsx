import { Suspense } from "react";
import { CadernoScreen } from "@/components/caderno-screen";

export default function CadernoPage() {
  return (
    <Suspense>
      <CadernoScreen />
    </Suspense>
  );
}
