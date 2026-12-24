import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { MediaAsset } from "@/lib/types";

export function LandingPhotoPreview({
  resortName,
  tagline,
  heroUrl,
  assets,
}: {
  resortName: string;
  tagline: string;
  heroUrl: string;
  assets: MediaAsset[];
}) {
  const gallery = assets.filter(
    (a) => a.section !== "hero" && a.section !== "bir_seal",
  );
  const hero =
    assets.find((a) => a.section === "hero")?.id != null
      ? `/api/media/${assets.find((a) => a.section === "hero")!.id}`
      : heroUrl;

  return (
    <Card className="rounded-3xl">
      <CardHeader>
        <CardTitle>Public page preview</CardTitle>
        <CardDescription>
          Hero and gallery as guests see them on your resort URL.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div
          className="flex min-h-[12rem] flex-col justify-end rounded-2xl px-5 pb-5 pt-10 text-white"
          style={{
            backgroundImage: `linear-gradient(120deg, rgba(6,78,76,0.78), rgba(26,43,36,0.5)), url(${hero})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <p className="font-heading text-2xl leading-tight">{resortName}</p>
          <p className="mt-1 text-sm text-white/85">{tagline}</p>
        </div>
        {gallery.length === 0 ? (
          <p className="type-muted">
            Upload facility or room photos. They appear here in a three-up
            gallery on your public page.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3">
            {gallery.slice(0, 6).map((asset) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={asset.id}
                src={`/api/media/${asset.id}`}
                alt={asset.title || asset.section}
                className="aspect-video w-full rounded-2xl object-cover"
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
