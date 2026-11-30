import { PageHeader } from "@/components/ui";
import { MediaManager } from "./media-manager";

export default function MediaPage() {
  return (
    <>
      <PageHeader title="Media library" description="Product shots, logos, videos and brand assets used across all content." />
      <MediaManager />
    </>
  );
}
