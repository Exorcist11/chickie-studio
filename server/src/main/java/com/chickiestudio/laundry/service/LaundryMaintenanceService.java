package com.chickiestudio.laundry.service;

import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.entity.BookingStatus;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.laundry.dto.LaundryActionResponse;
import com.chickiestudio.laundry.dto.LaundryQueueItemResponse;
import com.chickiestudio.laundry.dto.LaundryQueueItemResponse.NextBookingInfo;
import com.chickiestudio.laundry.dto.LaundrySummaryResponse;
import com.chickiestudio.laundry.dto.SendVendorRequest;
import com.chickiestudio.laundry.dto.UpdateTaskRequest;
import com.chickiestudio.laundry.entity.LaundryMaintenanceLog;
import com.chickiestudio.laundry.entity.LaundryTaskStatus;
import com.chickiestudio.laundry.entity.LaundryTaskType;
import com.chickiestudio.laundry.repository.LaundryMaintenanceLogRepository;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductItemStatus;
import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.repository.ProductItemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Hàng đợi giặt ủi và sửa chữa trang phục (CAT-008). */
@Slf4j
@Service
@RequiredArgsConstructor
public class LaundryMaintenanceService {

    private static final long URGENT_HOURS = 48;
    private static final Set<BookingStatus> UPCOMING_STATUSES =
            Set.of(BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.DEPOSITED);

    private final LaundryMaintenanceLogRepository logRepository;
    private final ProductItemRepository productItemRepository;
    private final BookingItemRepository bookingItemRepository;

    /**
     * Giữ hàng đợi khớp với trạng thái món đồ, dù trạng thái đổi từ đơn trả, biên bản hư hỏng hay màn hình kho (BR-01).
     */
    @Transactional
    public void syncWithItemStatus(ProductItem item, String actor) {
        ProductItemStatus status = item.getStatus();
        boolean isLaundry = status == ProductItemStatus.LAUNDRY;
        boolean needsTask = isLaundry || status == ProductItemStatus.MAINTENANCE;
        LaundryMaintenanceLog openLog = logRepository
                .findFirstByProductItemIdAndStatusOrderByIdDesc(item.getId(), LaundryTaskStatus.IN_PROGRESS)
                .orElse(null);

        if (openLog != null) {
            if (needsTask && openLog.getTaskType().isLaundry() == isLaundry) {
                return;
            }
            closeLog(openLog, status == ProductItemStatus.RETIRED ? LaundryTaskStatus.UNREPAIRABLE : LaundryTaskStatus.COMPLETED, actor, null);
        }
        if (needsTask) {
            openLog(item, isLaundry ? LaundryTaskType.LAUNDRY_IN_HOUSE : LaundryTaskType.REPAIR_IN_HOUSE, null, actor);
        }
    }

    @Transactional(readOnly = true)
    public boolean hasOpenTask(Long productItemId) {
        return logRepository.existsByProductItemIdAndStatus(productItemId, LaundryTaskStatus.IN_PROGRESS);
    }

    /**
     * @param laundry true: chỉ đồ giặt ủi, false: chỉ đồ sửa chữa, null: tất cả
     */
    @Transactional(readOnly = true)
    public List<LaundryQueueItemResponse> getQueue(Boolean laundry, boolean urgentOnly) {
        List<LaundryMaintenanceLog> logs = logRepository.findQueue(LaundryTaskStatus.IN_PROGRESS).stream()
                .filter(task -> laundry == null || task.getTaskType().isLaundry() == laundry)
                .toList();
        Map<Long, NextBookingInfo> nextBookings = findNextBookings(logs);
        return logs.stream()
                .map(task -> toResponse(task, nextBookings.get(task.getProductItem().getId())))
                .filter(task -> !urgentOnly || (task.nextBooking() != null && task.nextBooking().isUrgent()))
                .toList();
    }

    @Transactional(readOnly = true)
    public LaundrySummaryResponse getSummary() {
        List<LaundryQueueItemResponse> queue = getQueue(null, false);
        long inLaundry = queue.stream().filter(task -> task.taskType().isLaundry()).count();
        long urgent = queue.stream().filter(task -> task.nextBooking() != null && task.nextBooking().isUrgent()).count();
        LocalDateTime startOfWeek = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).atStartOfDay();
        long completed = logRepository.countByStatusAndActualReadyDateGreaterThanEqual(LaundryTaskStatus.COMPLETED, startOfWeek);
        return new LaundrySummaryResponse(inLaundry, queue.size() - inLaundry, urgent, completed);
    }

    @Transactional
    public LaundryQueueItemResponse sendToVendor(SendVendorRequest request) {
        LaundryMaintenanceLog task = getOpenLog(request.logId());
        LaundryTaskType type = task.getTaskType().isLaundry() ? LaundryTaskType.LAUNDRY_OUTSOURCE : LaundryTaskType.REPAIR_OUTSOURCE;
        LocalDate today = LocalDate.now();
        LocalDate expected = request.expectedReadyDate() != null ? request.expectedReadyDate() : today.plusDays(type.getDefaultDays());
        if (expected.isBefore(today)) {
            throw new BadRequestException("Ngày hẹn hoàn thành không thể ở quá khứ");
        }
        task.setTaskType(type);
        task.setVendorName(request.vendorName().trim());
        task.setSentDate(today);
        task.setExpectedReadyDate(expected);
        if (request.cost() != null) {
            task.setCost(request.cost());
        }
        if (request.issueDescription() != null && !request.issueDescription().isBlank()) {
            task.setIssueDescription(request.issueDescription().trim());
        }
        return toResponse(logRepository.save(task), null);
    }

    @Transactional
    public LaundryQueueItemResponse updateTask(Long id, UpdateTaskRequest request) {
        LaundryMaintenanceLog task = getOpenLog(id);
        task.setCost(request.cost());
        task.setExpectedReadyDate(request.expectedReadyDate());
        task.setIssueDescription(request.issueDescription());
        return toResponse(logRepository.save(task), null);
    }

    /** Nghiệm thu đạt chuẩn; luôn ghi tên người nghiệm thu để quy trách nhiệm (BR-03). */
    @Transactional
    public LaundryActionResponse complete(Long id, String qualityNote, String username) {
        LaundryMaintenanceLog task = getOpenLog(id);
        closeLog(task, LaundryTaskStatus.COMPLETED, username, qualityNote);
        return changeItemStatus(task, ProductItemStatus.AVAILABLE);
    }

    @Transactional
    public LaundryActionResponse transferToRepair(Long id, String issueDescription, String username) {
        LaundryMaintenanceLog task = getOpenLog(id);
        if (!task.getTaskType().isLaundry()) {
            throw new BadRequestException("Món đồ đã nằm trong hàng đợi sửa chữa");
        }
        closeLog(task, LaundryTaskStatus.COMPLETED, username, "Chuyển sang sửa chữa");
        openLog(task.getProductItem(), LaundryTaskType.REPAIR_IN_HOUSE, issueDescription.trim(), username);
        return changeItemStatus(task, ProductItemStatus.MAINTENANCE);
    }

    @Transactional
    public LaundryActionResponse retire(Long id, String reason, String username) {
        LaundryMaintenanceLog task = getOpenLog(id);
        task.setIssueDescription(reason.trim());
        closeLog(task, LaundryTaskStatus.UNREPAIRABLE, username, "Không thể phục hồi");
        return changeItemStatus(task, ProductItemStatus.RETIRED);
    }

    private LaundryActionResponse changeItemStatus(LaundryMaintenanceLog task, ProductItemStatus target) {
        ProductItem item = task.getProductItem();
        item.setStatus(target);
        productItemRepository.save(item);
        log.info("Món đồ {} chuyển sang {} từ hàng đợi giặt ủi", item.getItemCode(), target);
        return new LaundryActionResponse(item.getId(), item.getItemCode(), target, task.getActualReadyDate());
    }

    private void openLog(ProductItem item, LaundryTaskType type, String issueDescription, String actor) {
        LocalDate today = LocalDate.now();
        logRepository.save(LaundryMaintenanceLog.builder()
                .productItem(item)
                .taskType(type)
                .issueDescription(issueDescription)
                .sentDate(today)
                .expectedReadyDate(today.plusDays(type.getDefaultDays()))
                .createdBy(actor)
                .build());
    }

    private void closeLog(LaundryMaintenanceLog task, LaundryTaskStatus status, String actor, String qualityNote) {
        task.setStatus(status);
        task.setActualReadyDate(LocalDateTime.now());
        task.setInspectedBy(actor);
        task.setQualityNote(qualityNote);
        logRepository.save(task);
    }

    private LaundryMaintenanceLog getOpenLog(Long id) {
        LaundryMaintenanceLog task = logRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu giặt ủi / sửa chữa với ID: " + id));
        if (task.getStatus() != LaundryTaskStatus.IN_PROGRESS) {
            throw new BadRequestException("Phiếu này đã được xử lý xong trước đó");
        }
        return task;
    }

    private Map<Long, NextBookingInfo> findNextBookings(List<LaundryMaintenanceLog> logs) {
        Map<Long, NextBookingInfo> result = new HashMap<>();
        if (logs.isEmpty()) {
            return result;
        }
        List<Long> itemIds = logs.stream().map(task -> task.getProductItem().getId()).toList();
        LocalDateTime now = LocalDateTime.now();
        for (BookingItem next : bookingItemRepository.findUpcomingByProductItems(itemIds, UPCOMING_STATUSES, now.toLocalDate())) {
            // Danh sách đã sắp theo ngày nhận tăng dần nên chỉ giữ đơn gần nhất
            result.computeIfAbsent(next.getProductItem().getId(), itemId -> {
                long hours = Math.max(0, ChronoUnit.HOURS.between(now, next.getRentalStartDate().atStartOfDay()));
                return new NextBookingInfo(next.getBooking().getBookingCode(), next.getRentalStartDate(), hours, hours < URGENT_HOURS);
            });
        }
        return result;
    }

    private LaundryQueueItemResponse toResponse(LaundryMaintenanceLog task, NextBookingInfo nextBooking) {
        ProductItem item = task.getProductItem();
        ProductVariant variant = item.getVariant();
        return LaundryQueueItemResponse.builder()
                .id(task.getId())
                .itemId(item.getId())
                .barcode(item.getItemCode())
                .productName(variant.getProduct().getName())
                .variantName(variant.getSize() + " - " + variant.getColor())
                .taskType(task.getTaskType())
                .vendorName(task.getVendorName())
                .issueDescription(task.getIssueDescription())
                .sentDate(task.getSentDate())
                .expectedReadyDate(task.getExpectedReadyDate())
                .cost(task.getCost() != null ? task.getCost() : BigDecimal.ZERO)
                .status(task.getStatus())
                .nextBooking(nextBooking)
                .build();
    }
}
