"use client";

import dynamic from "next/dynamic";
import { BottomSheet } from "@/components/ui/bottom-sheet";

/**
 * The photo picker and cropper, fetched on their own so the pages that only might use them open
 * faster. MotionHelpers fetches them once the page has settled, so the first tap doesn't wait.
 */
const loadPicker = () => import("@/components/ui/photo-picker").then((m) => m.PhotoPicker);
const loadCropper = () => import("@/components/ui/photo-cropper").then((m) => m.PhotoCropper);

/** The connection dropped before the tool arrived: say so, instead of breaking the page. */
function NotLoaded({ onClose }: { onClose: () => void }) {
  return (
    <BottomSheet open onClose={onClose} title="Photos didn't load">
      <p className="pb-4 text-sm text-zinc-600">Your connection dropped. Check your internet, refresh the page and try again.</p>
    </BottomSheet>
  );
}

export const PhotoPicker = dynamic(() => loadPicker().catch(() => NotLoaded as unknown as Awaited<ReturnType<typeof loadPicker>>), { ssr: false });
export const PhotoCropper = dynamic(
  () =>
    loadCropper().catch(
      () =>
        function CropperNotLoaded({ onCancel }: { onCancel: () => void }) {
          return <NotLoaded onClose={onCancel} />;
        } as unknown as Awaited<ReturnType<typeof loadCropper>>
    ),
  { ssr: false }
);

export function warmPhotoTools() {
  // Offline or a dropped connection: it is fetched when it's opened instead.
  void Promise.all([loadPicker(), loadCropper()]).catch(() => {});
}
