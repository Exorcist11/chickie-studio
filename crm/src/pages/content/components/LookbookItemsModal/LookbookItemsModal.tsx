import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { FormModal } from "../../../../components/common/FormModal";
import { HotspotEditor } from "../../../../components/common/HotspotEditor";
import { ImageUrlField } from "../../../../components/common/ImageUrlField";
import { Modal } from "../../../../components/common/Modal";
import { Button } from "../../../../components/ui/Button";
import { Spinner } from "../../../../components/ui/Spinner";
import { TextField } from "../../../../components/ui/TextField";
import { contentKeys } from "../../../../hooks/queries/contentKeys";
import { useApiMutation } from "../../../../hooks/useApiMutation";
import { contentService } from "../../../../services/content.service";
import { Hotspot, LookbookItem, LookbookItemInput } from "../../../../types/content";

interface ItemFormProps {
  lookbookId: number;
  item?: LookbookItem;
  nextOrder: number;
  onClose: () => void;
}

const LookbookItemForm: React.FC<ItemFormProps> = ({ lookbookId, item, nextOrder, onClose }) => {
  const { t } = useTranslation();
  const [images, setImages] = useState<string[]>(item ? [item.imageUrl] : []);
  const [caption, setCaption] = useState(item?.caption ?? "");
  const [sortOrder, setSortOrder] = useState(item?.sortOrder ?? nextOrder);
  const [hotspots, setHotspots] = useState<Hotspot[]>(item?.hotspots ?? []);
  const mutation = useApiMutation({
    mutationFn: (data: LookbookItemInput) =>
      item ? contentService.updateLookbookItem(lookbookId, item.id, data) : contentService.addLookbookItem(lookbookId, data),
    successMessage: t("content.saveSuccess"),
    invalidateKeys: [contentKeys.all],
    onSuccess: onClose,
  });

  return (
    <FormModal
      title={item ? t("content.lookbook.editImage") : t("content.lookbook.addImage")}
      maxWidth="xl"
      onClose={onClose}
      isDisabled={images.length === 0}
      isSubmitting={mutation.isPending}
      onSubmit={() =>
        mutation.mutate({
          imageUrl: images[0],
          caption: caption.trim(),
          sortOrder,
          hotspots: hotspots.map(({ x, y, productId }) => ({ x, y, productId })),
        })
      }
    >
      <ImageUrlField required label={t("content.lookbook.image")} value={images} onChange={setImages} />
      <TextField label={t("content.lookbook.caption")} maxLength={255} value={caption} onChange={(e) => setCaption(e.target.value)} />
      <TextField type="number" label={t("content.sortOrder")} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
      {images[0] && <HotspotEditor imageUrl={images[0]} value={hotspots} onChange={setHotspots} />}
    </FormModal>
  );
};

export interface LookbookItemsModalProps {
  lookbookId: number;
  title: string;
  onClose: () => void;
}

/** Quản lý ảnh trong bộ sưu tập và các điểm ghim sản phẩm trên từng ảnh. */
export const LookbookItemsModal: React.FC<LookbookItemsModalProps> = ({ lookbookId, title, onClose }) => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<{ item?: LookbookItem }>();
  const { data } = useQuery({
    queryKey: contentKeys.lookbook(lookbookId),
    queryFn: () => contentService.getLookbook(lookbookId),
  });
  const deleteMutation = useApiMutation({
    mutationFn: (itemId: number) => contentService.deleteLookbookItem(lookbookId, itemId),
    successMessage: t("content.deleteSuccess"),
    invalidateKeys: [contentKeys.all],
  });
  const items = data?.items ?? [];

  return (
    <>
      <Modal open onClose={onClose} title={title} maxWidth="2xl" footer={<Button onClick={() => setEditing({})}>{t("content.lookbook.addImage")}</Button>}>
        {!data && <Spinner />}
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="space-y-2 rounded-lg border border-line p-2">
              <img src={item.imageUrl} alt={item.caption ?? ""} className="aspect-[3/4] w-full rounded object-cover" />
              <p className="text-sm">{item.caption || "-"}</p>
              <p className="text-xs text-ink-muted">{t("content.lookbook.hotspotCount", { count: item.hotspots.length })}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setEditing({ item })}>
                  {t("common.edit")}
                </Button>
                <Button size="sm" variant="ghost" className="text-danger" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(item.id)}>
                  {t("common.delete")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {data && items.length === 0 && <p className="text-sm text-ink-muted">{t("common.empty")}</p>}
      </Modal>
      {editing && <LookbookItemForm lookbookId={lookbookId} item={editing.item} nextOrder={items.length} onClose={() => setEditing(undefined)} />}
    </>
  );
};
