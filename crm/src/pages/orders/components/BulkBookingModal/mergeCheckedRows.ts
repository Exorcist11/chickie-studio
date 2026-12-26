import { BulkPreview, BulkPreviewRow } from "../../../../types/booking";

/** API chỉ kiểm tra dòng đã khớp sản phẩm; giữ lại dòng lỗi để không âm thầm bỏ sót thành viên. */
export const mergeCheckedRows = (rows: BulkPreviewRow[], checked: BulkPreview): BulkPreview => {
  const checkedRows = [...checked.rows];
  const mergedRows = rows.map((row) => (row.variantId ? { ...(checkedRows.shift() ?? row), rowNumber: row.rowNumber } : row));
  return {
    ...checked,
    rows: mergedRows,
    totalMembers: rows.length,
    canCreate: checked.canCreate && rows.every((row) => row.variantId),
  };
};
