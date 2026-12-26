import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import {
  ShoppingBag,
  Clock,
  Calendar,
  AlertTriangle,
  Eye,
  CheckCircle,
  Truck,
  RotateCcw,
  Sparkles,
  CreditCard,
  Search,
  RefreshCw,
  ArrowRight,
  X,
  UsersRound,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "../../services/booking.service";
import { bookingKeys } from "../../hooks/queries/bookingKeys";
import {
  BookingQueryParams,
  BookingResponse,
  BookingStatus,
  UpdateBookingStatusInput,
  ExtendHoldInput,
} from "../../types/booking";
import { PageHeader } from "../../components/common/PageHeader";
import { StatCard } from "../../components/common/StatCard";
import { DataTable, ColumnType, TablePagination } from "../../components/common/DataTable";
import { StatusBadge } from "../../components/common/StatusBadge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { BookingDetailModal, BulkBookingModal, UpdateStatusModal, ExtendHoldModal } from "./components";
import styles from "./OrdersPage.module.scss";

type TabFilterKey =
  | "ALL"
  | "PENDING"
  | "TODAY_DELIVER"
  | "TODAY_RETURN"
  | "DELIVERED"
  | "OVERDUE"
  | "COMPLETED"
  | "CANCELLED";

export const OrdersPage: React.FC = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<TabFilterKey>("ALL");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Modals state
  const [selectedBooking, setSelectedBooking] = useState<BookingResponse | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<BookingStatus | null>(null);
  const [bookingForStatusUpdate, setBookingForStatusUpdate] = useState<BookingResponse | null>(null);
  const [isExtendHoldModalOpen, setIsExtendHoldModalOpen] = useState(false);
  const [bookingForExtendHold, setBookingForExtendHold] = useState<BookingResponse | null>(null);

  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  // Mở thẳng một đơn từ trang khác qua ?view=<id>
  const viewId = Number(searchParams.get("view")) || undefined;
  const detailId = selectedBooking?.id ?? viewId;
  const { data: bookingDetail } = useQuery({
    queryKey: bookingKeys.detail(detailId ?? 0),
    queryFn: () => bookingService.getBookingById(detailId as number),
    enabled: detailId !== undefined && (isDetailModalOpen || viewId !== undefined),
  });
  const displayedBooking = bookingDetail ?? selectedBooking;

  const handleCloseDetail = () => {
    setIsDetailModalOpen(false);
    setSelectedBooking(null);
    if (viewId) setSearchParams({}, { replace: true });
  };

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchKeyword);
      setPage(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchKeyword]);

  // Construct Query Params based on Active Tab
  const queryParams = useMemo<BookingQueryParams>(() => {
    const params: BookingQueryParams = {
      page,
      size: pageSize,
      sort: "createdAt,desc",
    };

    if (debouncedSearch.trim()) {
      params.search = debouncedSearch.trim();
    }
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    switch (activeTab) {
      case "PENDING":
        params.status = "PENDING";
        break;
      case "TODAY_DELIVER":
        params.todayDeliver = true;
        break;
      case "TODAY_RETURN":
        params.todayReturn = true;
        break;
      case "DELIVERED":
        params.status = "DELIVERED";
        break;
      case "OVERDUE":
        params.overdue = true;
        break;
      case "COMPLETED":
        params.status = "COMPLETED";
        break;
      case "CANCELLED":
        params.status = "CANCELLED";
        break;
      case "ALL":
      default:
        break;
    }

    return params;
  }, [activeTab, debouncedSearch, startDate, endDate, page, pageSize]);

  // Fetch Bookings with TanStack Query
  const { data: pageResult, isLoading, isFetching, refetch } = useQuery({
    queryKey: bookingKeys.list(queryParams),
    queryFn: () => bookingService.getBookings(queryParams),
  });

  // Fetch KPI / Overview statistics query
  const { data: allStatsData } = useQuery({
    queryKey: bookingKeys.list({ size: 100 }),
    queryFn: () => bookingService.getBookings({ size: 100 }),
  });

  // Calculate quick stats from current batch
  const kpiStats = useMemo(() => {
    const items = allStatsData?.content || [];
    const total = allStatsData?.totalElements || items.length;
    const pending = items.filter((b) => b.status === "PENDING").length;
    const today = new Date().toISOString().split("T")[0];
    const todayDeliver = items.filter(
      (b) => b.rentalStartDate === today && (b.status === "CONFIRMED" || b.status === "DEPOSITED")
    ).length;
    const overdue = items.filter(
      (b) => b.status === "DELIVERED" && b.rentalEndDate < today
    ).length;

    return { total, pending, todayDeliver, overdue };
  }, [allStatsData]);

  // Mutation for Status Update
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateBookingStatusInput }) =>
      bookingService.updateBookingStatus(id, input),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      setIsStatusModalOpen(false);
      setBookingForStatusUpdate(null);
      setTargetStatus(null);
      if (selectedBooking && selectedBooking.id === updated.id) {
        setSelectedBooking(updated);
      }
    },
  });

  // Mutation for Hold Extension
  const extendHoldMutation = useMutation({
    mutationFn: ({ id, input }: { id: number; input: ExtendHoldInput }) =>
      bookingService.extendHold(id, input),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: bookingKeys.all });
      setIsExtendHoldModalOpen(false);
      setBookingForExtendHold(null);
      if (selectedBooking && selectedBooking.id === updated.id) {
        setSelectedBooking(updated);
      }
    },
  });

  const handleOpenExtendHold = (booking: BookingResponse) => {
    setBookingForExtendHold(booking);
    setIsExtendHoldModalOpen(true);
  };

  const handleConfirmExtendHold = async (data: ExtendHoldInput) => {
    if (!bookingForExtendHold) return;
    await extendHoldMutation.mutateAsync({
      id: bookingForExtendHold.id,
      input: data,
    });
  };

  const handleOpenDetail = (booking: BookingResponse) => {
    setSelectedBooking(booking);
    setIsDetailModalOpen(true);
  };

  const handleOpenStatusModal = (
    booking: BookingResponse,
    nextStatus: BookingStatus
  ) => {
    setBookingForStatusUpdate(booking);
    setTargetStatus(nextStatus);
    setIsStatusModalOpen(true);
  };

  const handleConfirmStatusChange = async (data: UpdateBookingStatusInput) => {
    if (!bookingForStatusUpdate) return;
    await updateStatusMutation.mutateAsync({
      id: bookingForStatusUpdate.id,
      input: data,
    });
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(val);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  const getQuickAction = useCallback(
    (record: BookingResponse) => {
      switch (record.status) {
        case "PENDING": {
          const canExtend = (record.extensionCount || 0) < 3;
          return (
            <div className={styles.actionCell}>
              <Button
                size="sm"
                variant="outline"
                className={styles.quickActionBtn}
                onClick={() => handleOpenStatusModal(record, "CONFIRMED")}
              >
                <CheckCircle className="w-3.5 h-3.5 text-blue-600" />
                {t("orders.actionsBtn.approve")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className={styles.extendHoldBtn}
                onClick={() => handleOpenExtendHold(record)}
                disabled={!canExtend}
                title={canExtend ? t("orders.extendHold.actionBtn") : t("orders.extendHold.maxExtensionsTooltip")}
              >
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                {t("orders.extendHold.actionBtn")}
              </Button>
            </div>
          );
        }
        case "CONFIRMED":
          return (
            <Button
              size="sm"
              variant="outline"
              className={styles.quickActionBtn}
              onClick={() => handleOpenStatusModal(record, "DEPOSITED")}
            >
              <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
              {t("orders.actionsBtn.deposit")}
            </Button>
          );
        case "DEPOSITED":
          return (
            <Button
              size="sm"
              variant="outline"
              className={styles.quickActionBtn}
              onClick={() => handleOpenStatusModal(record, "DELIVERED")}
            >
              <Truck className="w-3.5 h-3.5 text-burgundy" />
              {t("orders.actionsBtn.deliver")}
            </Button>
          );
        case "DELIVERED":
        case "OVERDUE":
          return (
            <Button
              size="sm"
              variant="outline"
              className={styles.quickActionBtn}
              onClick={() => handleOpenStatusModal(record, "RETURNED")}
            >
              <RotateCcw className="w-3.5 h-3.5 text-purple-600" />
              {t("orders.actionsBtn.return")}
            </Button>
          );
        case "RETURNED":
          return (
            <Button
              size="sm"
              variant="outline"
              className={styles.completeQuickBtn}
              onClick={() => handleOpenStatusModal(record, "COMPLETED")}
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              {t("orders.actionsBtn.complete")}
            </Button>
          );
        default:
          return null;
      }
    },
    [t]
  );

  // Table Columns Definition
  const columns = useMemo<ColumnType<BookingResponse>[]>(
    () => [
      {
        title: t("orders.bookingCode"),
        dataIndex: "bookingCode",
        key: "bookingCode",
        width: 170,
        render: (_val, record) => (
          <div className={styles.bookingCodeCol}>
            <button
              type="button"
              className={styles.codeLink}
              onClick={() => handleOpenDetail(record)}
            >
              {record.bookingCode}
            </button>
            <span className={styles.createdDateMini}>
              {new Date(record.createdAt).toLocaleDateString("vi-VN")}
            </span>
          </div>
        ),
      },
      {
        title: t("orders.customer"),
        dataIndex: "customerName",
        key: "customerName",
        render: (_val, record) => (
          <div className={styles.customerCol}>
            <span className={styles.customerNameText}>{record.customerName}</span>
            <span className={styles.customerPhoneText}>{record.customerPhone}</span>
            {record.isBlacklisted && <Badge variant="destructive">{t("customers.blacklisted")}</Badge>}
            {record.isGroupOrder && <Badge variant="accent">{record.groupName}</Badge>}
          </div>
        ),
      },
      {
        title: t("orders.deliveryMethod"),
        dataIndex: "deliveryMethod",
        key: "deliveryMethod",
        width: 170,
        render: (_val, record) => (
          <span className={styles.deliveryBadge}>
            {record.deliveryMethod === "PICKUP_STORE"
              ? t("orders.pickupStore")
              : t("orders.shipToAddress")}
          </span>
        ),
      },
      {
        title: t("orders.rentalPeriod"),
        dataIndex: "rentalStartDate",
        key: "rentalPeriod",
        width: 230,
        render: (_val, record) => (
          <div className={styles.dateCol}>
            <div className={styles.dateRangeText}>
              <span>{formatDate(record.rentalStartDate)}</span>
              <ArrowRight className="w-3 h-3 text-stone-400 shrink-0 inline mx-1" />
              <span>{formatDate(record.rentalEndDate)}</span>
            </div>
            <span className={styles.daysBadge}>
              {record.durationDays} {t("orders.days")}
            </span>
          </div>
        ),
      },
      {
        title: t("orders.status"),
        dataIndex: "status",
        key: "status",
        width: 190,
        render: (_val, record) => {
          let holdElement = null;
          if (record.status === "PENDING" && record.holdExpiresAt) {
            const now = Date.now();
            const target = new Date(record.holdExpiresAt).getTime();
            const diffMs = target - now;
            const diffMins = Math.ceil(diffMs / 60000);

            if (diffMs <= 0) {
              holdElement = (
                <span className={styles.holdBadgeExpired}>
                  {t("orders.extendHold.badgeExpired")}
                </span>
              );
            } else if (diffMins <= 15) {
              holdElement = (
                <span className={styles.holdBadgeUrgent}>
                  <Clock className="w-3 h-3 shrink-0 animate-pulse" />
                  {t("orders.extendHold.badgeUrgent", { minutes: diffMins })}
                </span>
              );
            } else {
              holdElement = (
                <span className={styles.holdBadgeWarning}>
                  <Clock className="w-3 h-3 shrink-0" />
                  {t("orders.extendHold.badgeRemaining", { minutes: diffMins })}
                </span>
              );
            }
          }

          return (
            <div className={styles.statusWrapper}>
              <div className="flex items-center gap-1.5">
                <StatusBadge type="order" status={record.status} />
                {record.extensionCount && record.extensionCount > 0 ? (
                  <span className={styles.extensionTag}>
                    (+{record.extensionCount}/3)
                  </span>
                ) : null}
              </div>
              {holdElement}
            </div>
          );
        },
      },
      {
        title: t("orders.totalAmount"),
        dataIndex: "totalAmount",
        key: "totalAmount",
        width: 150,
        render: (_val, record) => (
          <span className={styles.totalAmountText}>
            {formatCurrency(record.totalAmount)}
          </span>
        ),
      },
      {
        title: t("orders.actions"),
        key: "actions",
        width: 200,
        render: (_val, record) => (
          <div className={styles.actionCell}>
            <Button
              size="sm"
              variant="ghost"
              className={styles.viewDetailBtn}
              onClick={() => handleOpenDetail(record)}
              title={t("orders.actionsBtn.view")}
              aria-label={`view-order-${record.bookingCode}`}
            >
              <Eye className="w-4 h-4 text-stone-600" />
            </Button>
            {getQuickAction(record)}
          </div>
        ),
      },
    ],
    [t, getQuickAction]
  );

  const paginationConfig: TablePagination = {
    current: page + 1,
    pageSize,
    total: pageResult?.totalElements || 0,
    onChange: (newPage, newPageSize) => {
      setPage(newPage - 1);
      setPageSize(newPageSize);
    },
  };

  const handleTabChange = (key: TabFilterKey) => {
    setActiveTab(key);
    setPage(0);
  };

  const handleResetFilters = () => {
    setSearchKeyword("");
    setDebouncedSearch("");
    setStartDate("");
    setEndDate("");
    setActiveTab("ALL");
    setPage(0);
  };

  return (
    <div className={styles.ordersPage}>
      {/* Page Header */}
      <PageHeader
        title={t("orders.title")}
        subtitle={t("orders.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
          <Button leftIcon={<UsersRound className="h-4 w-4" />} onClick={() => setIsBulkModalOpen(true)}>
            {t("orders.bulk.title")}
          </Button>
          <Button
            variant="outline"
            className={styles.refreshBtn}
            onClick={() => refetch()}
            disabled={isFetching}
            title="Làm mới dữ liệu"
          >
            <RefreshCw
              className={`w-4 h-4 ${isFetching ? "animate-spin text-burgundy" : ""}`}
            />
            {t("common.loading") === "Đang tải dữ liệu..." ? "Làm mới" : "Refresh"}
          </Button>
          </div>
        }
      />

      {/* KPI Overview Cards */}
      <div className={styles.kpiGrid}>
        <StatCard
          title={t("orders.totalOrders")}
          value={kpiStats.total}
          icon={<ShoppingBag className="w-5 h-5 text-burgundy" />}
        />
        <StatCard
          title={t("orders.pendingOrders")}
          value={kpiStats.pending}
          icon={<Clock className="w-5 h-5 text-amber-600" />}
        />
        <StatCard
          title={t("orders.todayDeliver")}
          value={kpiStats.todayDeliver}
          icon={<Calendar className="w-5 h-5 text-blue-600" />}
        />
        <StatCard
          title={t("orders.overdueOrders")}
          value={kpiStats.overdue}
          icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
        />
      </div>

      {/* Filter Tabs / Pills */}
      <div className={styles.tabsWrapper}>
        <div className={styles.tabsScroll}>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "ALL" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("ALL")}
          >
            {t("orders.tabs.all")}
          </button>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "PENDING" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("PENDING")}
          >
            {t("orders.tabs.pending")}
          </button>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "TODAY_DELIVER" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("TODAY_DELIVER")}
          >
            {t("orders.tabs.todayDeliver")}
          </button>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "TODAY_RETURN" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("TODAY_RETURN")}
          >
            {t("orders.tabs.todayReturn")}
          </button>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "DELIVERED" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("DELIVERED")}
          >
            {t("orders.tabs.delivered")}
          </button>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "OVERDUE" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("OVERDUE")}
          >
            {t("orders.tabs.overdue")}
          </button>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "COMPLETED" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("COMPLETED")}
          >
            {t("orders.tabs.completed")}
          </button>
          <button
            type="button"
            className={`${styles.tabPill} ${activeTab === "CANCELLED" ? styles.tabPillActive : ""}`}
            onClick={() => handleTabChange("CANCELLED")}
          >
            {t("orders.tabs.cancelled")}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className={styles.filterCard}>
        <div className={styles.searchBox}>
          <Search className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm theo mã đơn, số điện thoại, tên khách hàng..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
          />
        </div>
        <div className={styles.dateFilterGroup}>
          <div className={styles.datePickerContainer}>
            <Calendar className="w-4 h-4 text-burgundy shrink-0 ml-2.5" />
            <div className={styles.dateInputWrapper}>
              <span className={styles.dateLabelMini}>Từ:</span>
              <input
                type="date"
                className={styles.styledDateInput}
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(0);
                }}
                aria-label="Từ ngày nhận đồ"
                title="Từ ngày nhận đồ"
              />
            </div>
            <span className={styles.dateArrow}>
              <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
            </span>
            <div className={styles.dateInputWrapper}>
              <span className={styles.dateLabelMini}>Đến:</span>
              <input
                type="date"
                className={styles.styledDateInput}
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(0);
                }}
                aria-label="Đến ngày trả đồ"
                title="Đến ngày trả đồ"
              />
            </div>
            {(startDate || endDate) && (
              <button
                type="button"
                className={styles.clearDateBtn}
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setPage(0);
                }}
                title="Xóa bộ lọc ngày"
                aria-label="Xóa bộ lọc ngày"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {(searchKeyword || startDate || endDate || activeTab !== "ALL") && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className={styles.resetBtn}
            >
              {t("common.reset")}
            </Button>
          )}
        </div>
      </div>

      {/* Data Table */}
      <div className={styles.tableCard}>
        <DataTable
          columns={columns}
          dataSource={pageResult?.content || []}
          loading={isLoading}
          rowKey="id"
          pagination={paginationConfig}
          emptyText="Chưa có đơn thuê nào phù hợp với bộ lọc hiện tại"
        />
      </div>

      {/* Modals */}
      <BookingDetailModal
        open={isDetailModalOpen || (viewId !== undefined && Boolean(displayedBooking))}
        booking={displayedBooking}
        onClose={handleCloseDetail}
        onRequestStatusChange={(next) => {
          if (displayedBooking) {
            handleOpenStatusModal(displayedBooking, next);
          }
        }}
        onRequestExtendHold={handleOpenExtendHold}
      />

      <UpdateStatusModal
        open={isStatusModalOpen}
        booking={bookingForStatusUpdate}
        targetStatus={targetStatus}
        loading={updateStatusMutation.isPending}
        onClose={() => {
          setIsStatusModalOpen(false);
          setBookingForStatusUpdate(null);
          setTargetStatus(null);
        }}
        onConfirm={handleConfirmStatusChange}
      />

      <ExtendHoldModal
        open={isExtendHoldModalOpen}
        booking={bookingForExtendHold}
        loading={extendHoldMutation.isPending}
        onClose={() => {
          setIsExtendHoldModalOpen(false);
          setBookingForExtendHold(null);
        }}
        onConfirm={handleConfirmExtendHold}
      />

      {isBulkModalOpen && (
        <BulkBookingModal
          onClose={() => setIsBulkModalOpen(false)}
          onCreated={(created) => {
            setIsBulkModalOpen(false);
            handleOpenDetail(created);
          }}
        />
      )}
    </div>
  );
};
export default OrdersPage;
