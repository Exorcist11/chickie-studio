"use client";

import * as React from "react";
import { Megaphone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useShopSettings } from "@/components/providers/ShopSettingsProvider";

const LINK_CLASS = "hover:underline underline-offset-4";

/** Dải thông báo do quản trị viên bật trên CRM (SET-002). */
export const AnnouncementBar: React.FC = () => {
  const { announcementText, announcementLink } = useShopSettings();
  if (!announcementText) return null;

  const isInternal = /^\/(?!\/)/.test(announcementLink ?? "");
  const isExternal = /^https?:\/\//.test(announcementLink ?? "");

  return (
    <div
      role="status"
      className="bg-burgundy text-warm-white text-xs sm:text-sm text-center px-4 py-2 flex items-center justify-center gap-2"
    >
      <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
      {isInternal && (
        <Link href={announcementLink as string} className={LINK_CLASS}>
          {announcementText}
        </Link>
      )}
      {isExternal && (
        <a href={announcementLink} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
          {announcementText}
        </a>
      )}
      {!isInternal && !isExternal && <span>{announcementText}</span>}
    </div>
  );
};
