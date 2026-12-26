import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/Container";

export interface PageIntroProps {
  icon: LucideIcon;
  badge: string;
  title: string;
  description?: string;
}

/** Phần mở đầu thống nhất cho các trang danh sách và biểu mẫu. */
export const PageIntro: React.FC<PageIntroProps> = ({
  icon: Icon,
  badge,
  title,
  description,
}) => (
  <section className="bg-gradient-to-b from-ivory/80 via-ivory/40 to-warm-white py-10 md:py-14 border-b border-line">
    <Container className="text-center max-w-3xl space-y-3">
      <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-burgundy/10 text-burgundy text-xs font-semibold uppercase tracking-wider">
        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{badge}</span>
      </div>
      <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium text-ink">
        {title}
      </h1>
      {description && (
        <p className="text-sm text-ink-muted max-w-xl mx-auto leading-relaxed">
          {description}
        </p>
      )}
    </Container>
  </section>
);
