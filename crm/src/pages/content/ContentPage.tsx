import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { PageHeader } from "../../components/common/PageHeader";
import { PillTabs } from "../../components/common/PillTabs";
import { useAuth } from "../../context/AuthContext";
import { BannersTab } from "./components/BannersTab";
import { LookbooksTab } from "./components/LookbooksTab";
import { PostsTab } from "./components/PostsTab";
import { ReviewsTab } from "./components/ReviewsTab";

type ContentTab = "posts" | "lookbooks" | "reviews" | "banners";

const TAB_CONTENT: Record<ContentTab, React.FC> = {
  posts: PostsTab,
  lookbooks: LookbooksTab,
  reviews: ReviewsTab,
  banners: BannersTab,
};

export const ContentPage: React.FC = () => {
  const { t } = useTranslation();
  const { hasRole } = useAuth();
  const [tab, setTab] = useState<ContentTab>("posts");
  // Banner chỉ dành cho quản trị viên (CNT-006)
  const tabs = (Object.keys(TAB_CONTENT) as ContentTab[]).filter((key) => key !== "banners" || hasRole("ROLE_ADMIN"));
  const ActiveTab = TAB_CONTENT[tab];

  return (
    <div className="space-y-6">
      <PageHeader title={t("content.title")} subtitle={t("content.subtitle")} />
      <PillTabs label={t("content.title")} value={tab} onChange={setTab} tabs={tabs.map((key) => ({ key, label: t(`content.tabs.${key}`) }))} />
      <ActiveTab />
    </div>
  );
};
