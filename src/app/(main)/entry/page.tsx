import { Suspense } from "react";
import AddEntryClient from "./client";

export default function AddEntryPage() {
  return (
    <Suspense fallback={null}>
      <AddEntryClient />
    </Suspense>
  );
}
