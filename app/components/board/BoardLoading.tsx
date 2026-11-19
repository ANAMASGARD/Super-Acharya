import enUS from "@/i18n/en-US";

// The public SSR placeholder renders before the session and locale providers mount.
export function BoardLoading({
  label = enUS.whiteboard.loading,
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      className="grid h-dvh w-full place-items-center bg-background text-foreground"
    >
      {label}
    </div>
  );
}
