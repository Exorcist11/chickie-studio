import type { LucideIcon } from "lucide-react";
import {
  Sparkles,
  Truck,
  RotateCcw,
  ShieldCheck,
  HardDrive,
  Sliders,
  FolderCheck,
  Camera,
  CheckCircle2,
  Palette,
  Cpu,
  Sparkle,
} from "lucide-react";

export type BusinessPillar = "COSTUME" | "CAMERA" | "PHOTOGRAPHY";

export interface PillarGuarantee {
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface PillarBookingConfig {
  title: string;
  subtitle: string;
  variantLabel: string;
  showSizeGuide: boolean;
  colorLabel: string;
  dateRangeLabel: string;
  durationUnitLabel: string;
  deliveryAddressLabel: string;
  deliveryAddressPlaceholder: string;
  noteLabel: string;
  notePlaceholder: string;
  depositSummaryLabel: string;
  depositSummaryNote: string;
  submitBtnText: string;
  successModalTitle: string;
  successModalSubtitle: string;
  successItemLabel: string;
  successVariantLabel: string;
  successFollowupNote: string;
  successContinueBtnText: string;
}

export interface PillarConfig {
  pillar: BusinessPillar;
  pillarBadgeLabel: string;
  availabilityLabel: string;
  priceUnit: string;
  depositBadge: (formattedDeposit: string) => string;
  specs: {
    materialLabel: string;
    occasionLabel: string;
    materialIcon: LucideIcon;
    occasionIcon: LucideIcon;
  };
  descriptionTitle: string;
  guarantees: PillarGuarantee[];
  booking: PillarBookingConfig;
  relatedHeading: {
    title: string;
    description: string;
  };
}

export function resolveProductPillar(
  type?: string,
  categoryName?: string
): BusinessPillar {
  if (type) {
    const upper = type.toUpperCase();
    if (upper === "CAMERA") return "CAMERA";
    if (upper === "PHOTOGRAPHY") return "PHOTOGRAPHY";
    if (upper === "COSTUME") return "COSTUME";
  }

  if (categoryName) {
    const cat = categoryName.toLowerCase();
    if (
      cat.includes("máy ảnh") ||
      cat.includes("camera") ||
      cat.includes("ống kính") ||
      cat.includes("lens") ||
      cat.includes("phụ kiện")
    ) {
      return "CAMERA";
    }
    if (
      cat.includes("chụp ảnh") ||
      cat.includes("gói chụp") ||
      cat.includes("photography") ||
      cat.includes("concept")
    ) {
      return "PHOTOGRAPHY";
    }
  }

  return "COSTUME";
}

export function getPillarBasePath(pillar: BusinessPillar): string {
  switch (pillar) {
    case "CAMERA":
      return "/thue-may-anh";
    case "PHOTOGRAPHY":
      return "/dich-vu-chup";
    case "COSTUME":
    default:
      return "/thue-trang-phuc";
  }
}

type Translate = (key: string, values?: Record<string, string>) => string;

interface PillarLayout {
  materialIcon: LucideIcon;
  occasionIcon: LucideIcon;
  guaranteeIcons: LucideIcon[];
  showSizeGuide: boolean;
}

const PILLAR_LAYOUTS: Record<BusinessPillar, PillarLayout> = {
  COSTUME: {
    materialIcon: Sparkle,
    occasionIcon: Sparkles,
    guaranteeIcons: [Sparkles, Truck, RotateCcw],
    showSizeGuide: true,
  },
  CAMERA: {
    materialIcon: Cpu,
    occasionIcon: Camera,
    guaranteeIcons: [ShieldCheck, HardDrive, Sliders],
    showSizeGuide: false,
  },
  PHOTOGRAPHY: {
    materialIcon: CheckCircle2,
    occasionIcon: Palette,
    guaranteeIcons: [FolderCheck, Camera, Sparkles],
    showSizeGuide: false,
  },
};

/** Nội dung hiển thị của từng trụ cột kinh doanh; `t` là hàm dịch của namespace "pillar". */
export function getPillarConfig(pillar: BusinessPillar, t: Translate): PillarConfig {
  const layout = PILLAR_LAYOUTS[pillar];
  const text = (key: string) => t(`${pillar}.${key}`);

  return {
    pillar,
    pillarBadgeLabel: text("badge"),
    availabilityLabel: text("availability"),
    priceUnit: text("priceUnit"),
    depositBadge: (formattedDeposit) =>
      t(`${pillar}.depositBadge`, { amount: formattedDeposit }),
    specs: {
      materialLabel: text("material"),
      occasionLabel: text("occasion"),
      materialIcon: layout.materialIcon,
      occasionIcon: layout.occasionIcon,
    },
    descriptionTitle: text("descriptionTitle"),
    guarantees: layout.guaranteeIcons.map((icon, index) => ({
      icon,
      title: text(`guarantees.item${index + 1}.title`),
      description: text(`guarantees.item${index + 1}.description`),
    })),
    booking: {
      showSizeGuide: layout.showSizeGuide,
      title: text("booking.title"),
      subtitle: text("booking.subtitle"),
      variantLabel: text("booking.variantLabel"),
      colorLabel: text("booking.colorLabel"),
      dateRangeLabel: text("booking.dateRangeLabel"),
      durationUnitLabel: text("booking.durationUnitLabel"),
      deliveryAddressLabel: text("booking.deliveryAddressLabel"),
      deliveryAddressPlaceholder: text("booking.deliveryAddressPlaceholder"),
      noteLabel: text("booking.noteLabel"),
      notePlaceholder: text("booking.notePlaceholder"),
      depositSummaryLabel: text("booking.depositSummaryLabel"),
      depositSummaryNote: text("booking.depositSummaryNote"),
      submitBtnText: text("booking.submitBtnText"),
      successModalTitle: text("booking.successModalTitle"),
      successModalSubtitle: text("booking.successModalSubtitle"),
      successItemLabel: text("booking.successItemLabel"),
      successVariantLabel: text("booking.successVariantLabel"),
      successFollowupNote: text("booking.successFollowupNote"),
      successContinueBtnText: text("booking.successContinueBtnText"),
    },
    relatedHeading: {
      title: text("related.title"),
      description: text("related.description"),
    },
  };
}
