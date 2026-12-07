import { useState } from "react";
import { cn } from "@/lib/utils";

function getInitials(name?: string): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface UserAvatarProps {
  name?: string;
  imageUrl?: string | null;
  className?: string;
  alt?: string;
}

export function UserAvatar({
  name,
  imageUrl,
  className,
  alt,
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(imageUrl) && failedUrl !== imageUrl;

  return (
    <div
      className={cn(
        "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] font-bold flex items-center justify-center shrink-0 overflow-hidden select-none",
        className,
      )}
    >
      {showImage ? (
        <img
          src={imageUrl!}
          alt={alt || name || "Profile photo"}
          onError={() => setFailedUrl(imageUrl ?? null)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
}

export default UserAvatar;
