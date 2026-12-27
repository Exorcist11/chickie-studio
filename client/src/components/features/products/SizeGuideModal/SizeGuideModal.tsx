"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { X, Ruler, Check, Sparkles, Camera, ShieldCheck, Heart } from "lucide-react";
import { Button } from "@/components/ui";
import { BusinessPillar } from "../product-pillar.config";

export interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  pillar?: BusinessPillar;
  onSelectSize?: (size: string) => void;
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  onClose,
  pillar = "COSTUME",
  onSelectSize,
}) => {
  const t = useTranslations("sizeGuide");
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 sm:p-8 shadow-2xl border border-line space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-line pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-burgundy text-xs font-semibold uppercase tracking-wider">
              <Ruler className="w-4 h-4 text-burgundy" />
              <span>{t("badge")}</span>
            </div>
            <h2 id="size-guide-title" className="font-serif text-2xl font-semibold text-ink">
              {pillar === "CAMERA"
                ? t("cameraTitle")
                : pillar === "PHOTOGRAPHY"
                ? t("photographyTitle")
                : t("costumeTitle")}
            </h2>
            <p className="text-xs text-ink-muted">
              {pillar === "CAMERA"
                ? t("cameraDesc")
                : pillar === "PHOTOGRAPHY"
                ? t("photographyDesc")
                : t("costumeDesc")}
            </p>
          </div>

          <button
            type="button"
            aria-label={t("close")}
            onClick={onClose}
            className="text-ink-muted hover:text-ink p-1.5 rounded-full hover:bg-ivory transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Costume Size Table */}
        {pillar === "COSTUME" && (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-xs text-ink">
                <thead className="bg-ivory/80 text-ink uppercase tracking-wider font-semibold border-b border-line">
                  <tr>
                    <th scope="col" className="p-3">Size</th>
                    <th scope="col" className="p-3">{t("bust")}</th>
                    <th scope="col" className="p-3">{t("waist")}</th>
                    <th scope="col" className="p-3">{t("hips")}</th>
                    <th scope="col" className="p-3">{t("height")}</th>
                    <th scope="col" className="p-3">{t("weight")}</th>
                    <th scope="col" className="p-3 text-right">{t("select")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr className="hover:bg-ivory/30 transition-colors">
                    <td className="p-3 font-semibold text-burgundy">XS</td>
                    <td className="p-3">78 - 81 cm</td>
                    <td className="p-3">58 - 61 cm</td>
                    <td className="p-3">82 - 85 cm</td>
                    <td className="p-3">1m48 - 1m55</td>
                    <td className="p-3">38 - 43 kg</td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="text-xs h-7 px-2"
                        onClick={() => {
                          onSelectSize?.("XS");
                          onClose();
                        }}
                      >
                        {t("selectXs")}
                      </Button>
                    </td>
                  </tr>
                  <tr className="bg-burgundy/5 font-medium hover:bg-burgundy/10 transition-colors">
                    <td className="p-3 font-bold text-burgundy">{t("sPopular")}</td>
                    <td className="p-3">82 - 85 cm</td>
                    <td className="p-3">62 - 66 cm</td>
                    <td className="p-3">86 - 90 cm</td>
                    <td className="p-3">1m52 - 1m62</td>
                    <td className="p-3">43 - 48 kg</td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant="primary"
                        className="text-xs h-7 px-2.5"
                        onClick={() => {
                          onSelectSize?.("S");
                          onClose();
                        }}
                      >
                        {t("selectS")}
                      </Button>
                    </td>
                  </tr>
                  <tr className="hover:bg-ivory/30 transition-colors">
                    <td className="p-3 font-semibold text-burgundy">M</td>
                    <td className="p-3">86 - 89 cm</td>
                    <td className="p-3">67 - 71 cm</td>
                    <td className="p-3">91 - 95 cm</td>
                    <td className="p-3">1m56 - 1m66</td>
                    <td className="p-3">49 - 54 kg</td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="text-xs h-7 px-2"
                        onClick={() => {
                          onSelectSize?.("M");
                          onClose();
                        }}
                      >
                        {t("selectM")}
                      </Button>
                    </td>
                  </tr>
                  <tr className="hover:bg-ivory/30 transition-colors">
                    <td className="p-3 font-semibold text-burgundy">L</td>
                    <td className="p-3">90 - 94 cm</td>
                    <td className="p-3">72 - 76 cm</td>
                    <td className="p-3">96 - 100 cm</td>
                    <td className="p-3">1m60 - 1m70</td>
                    <td className="p-3">55 - 60 kg</td>
                    <td className="p-3 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="text-xs h-7 px-2"
                        onClick={() => {
                          onSelectSize?.("L");
                          onClose();
                        }}
                      >
                        {t("selectL")}
                      </Button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Measuring Tips */}
            <div className="rounded-xl bg-ivory/50 border border-line p-4 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <Sparkles className="w-4 h-4 text-burgundy" />
                <span>{t("tipsTitle")}</span>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-ink-muted">
                <li className="space-y-1">
                  <strong className="text-ink block font-medium">{t("tipBust")}</strong>
                  {t("tipBustDesc")}
                </li>
                <li className="space-y-1">
                  <strong className="text-ink block font-medium">{t("tipWaist")}</strong>
                  {t("tipWaistDesc")}
                </li>
                <li className="space-y-1">
                  <strong className="text-ink block font-medium">{t("tipHips")}</strong>
                  {t("tipHipsDesc")}
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* Camera Spec Guide */}
        {pillar === "CAMERA" && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-ivory/50 border border-line space-y-2">
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <Camera className="w-4 h-4 text-burgundy" />
                  <span>{t("kitTitle")}</span>
                </div>
                <ul className="space-y-1.5 text-ink-muted">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-success shrink-0" />
                    <span>{t("kit1")}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-success shrink-0" />
                    <span>{t("kit2")}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-success shrink-0" />
                    <span>{t("kit3")}</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-success shrink-0" />
                    <span>{t("kit4")}</span>
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-ivory/50 border border-line space-y-2">
                <div className="flex items-center gap-2 font-semibold text-ink">
                  <ShieldCheck className="w-4 h-4 text-burgundy" />
                  <span>{t("handoverTitle")}</span>
                </div>
                <p className="text-ink-muted leading-relaxed">
                  {t("handoverDesc")}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Photography Service Guide */}
        {pillar === "PHOTOGRAPHY" && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-ivory/50 border border-line space-y-2">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <Heart className="w-4 h-4 text-burgundy" />
                <span>{t("photoTitle")}</span>
              </div>
              <ul className="space-y-1.5 text-ink-muted">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-success shrink-0" />
                  <span>{t("photo1")}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-success shrink-0" />
                  <span>{t("photo2")}</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-success shrink-0" />
                  <span>{t("photo3")}</span>
                </li>
              </ul>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t("closeButton")}
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            {t("confirm")}
          </Button>
        </div>
      </div>
    </div>
  );
};
