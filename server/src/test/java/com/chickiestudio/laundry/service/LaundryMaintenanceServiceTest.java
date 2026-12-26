package com.chickiestudio.laundry.service;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.booking.repository.BookingItemRepository;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.laundry.dto.LaundryQueueItemResponse;
import com.chickiestudio.laundry.dto.SendVendorRequest;
import com.chickiestudio.laundry.entity.LaundryMaintenanceLog;
import com.chickiestudio.laundry.entity.LaundryTaskStatus;
import com.chickiestudio.laundry.entity.LaundryTaskType;
import com.chickiestudio.laundry.repository.LaundryMaintenanceLogRepository;
import com.chickiestudio.product.entity.Product;
import com.chickiestudio.product.entity.ProductItem;
import com.chickiestudio.product.entity.ProductItemStatus;
import com.chickiestudio.product.entity.ProductVariant;
import com.chickiestudio.product.repository.ProductItemRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.atLeast;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LaundryMaintenanceServiceTest {

    @Mock
    private LaundryMaintenanceLogRepository logRepository;
    @Mock
    private ProductItemRepository productItemRepository;
    @Mock
    private BookingItemRepository bookingItemRepository;
    @InjectMocks
    private LaundryMaintenanceService service;

    private static ProductItem item(long id, ProductItemStatus status) {
        ProductVariant variant = ProductVariant.builder().size("M").color("Đỏ").product(Product.builder().name("Váy").build()).build();
        return ProductItem.builder().id(id).itemCode("SKU-" + id).status(status).variant(variant).build();
    }

    private static LaundryMaintenanceLog task(long id, LaundryTaskType type) {
        return LaundryMaintenanceLog.builder().id(id).productItem(item(id, ProductItemStatus.LAUNDRY)).taskType(type)
                .status(LaundryTaskStatus.IN_PROGRESS).build();
    }

    private static BookingItem upcoming(long itemId, int daysAhead) {
        return BookingItem.builder().productItem(item(itemId, ProductItemStatus.LAUNDRY))
                .booking(Booking.builder().bookingCode("BK-" + itemId).build())
                .rentalStartDate(LocalDate.now().plusDays(daysAhead)).build();
    }

    @ParameterizedTest
    @CsvSource({"LAUNDRY,LAUNDRY_IN_HOUSE", "MAINTENANCE,REPAIR_IN_HOUSE"})
    void syncWithItemStatus_noOpenTask_opensMatchingTask(ProductItemStatus status, LaundryTaskType expected) {
        when(logRepository.findFirstByProductItemIdAndStatusOrderByIdDesc(1L, LaundryTaskStatus.IN_PROGRESS)).thenReturn(Optional.empty());

        service.syncWithItemStatus(item(1, status), "staff");

        ArgumentCaptor<LaundryMaintenanceLog> saved = ArgumentCaptor.forClass(LaundryMaintenanceLog.class);
        verify(logRepository).save(saved.capture());
        assertThat(saved.getValue().getTaskType()).isEqualTo(expected);
    }

    @ParameterizedTest
    @CsvSource({"AVAILABLE,COMPLETED,1", "RETIRED,UNREPAIRABLE,1", "MAINTENANCE,COMPLETED,2", "LAUNDRY,IN_PROGRESS,0"})
    void syncWithItemStatus_openLaundryTask_closesOrKeepsIt(ProductItemStatus status, LaundryTaskStatus expected, int saves) {
        LaundryMaintenanceLog open = task(1, LaundryTaskType.LAUNDRY_IN_HOUSE);
        when(logRepository.findFirstByProductItemIdAndStatusOrderByIdDesc(1L, LaundryTaskStatus.IN_PROGRESS)).thenReturn(Optional.of(open));

        service.syncWithItemStatus(item(1, status), "staff");

        assertThat(open.getStatus()).isEqualTo(expected);
        verify(logRepository, saves == 0 ? never() : org.mockito.Mockito.times(saves)).save(any());
    }

    @Test
    void getQueue_nextBookingSoon_isUrgentAndCountedInSummary() {
        when(logRepository.findQueue(LaundryTaskStatus.IN_PROGRESS)).thenReturn(List.of(
                task(1, LaundryTaskType.LAUNDRY_IN_HOUSE), task(2, LaundryTaskType.LAUNDRY_OUTSOURCE), task(3, LaundryTaskType.REPAIR_IN_HOUSE)));
        when(bookingItemRepository.findUpcomingByProductItems(any(), any(), any()))
                .thenReturn(List.of(upcoming(1, 0), upcoming(1, 5), upcoming(2, 30)));

        assertThat(service.getQueue(null, true)).extracting(LaundryQueueItemResponse::id).containsExactly(1L);
        assertThat(service.getQueue(true, false)).hasSize(2);
        assertThat(service.getQueue(false, false)).extracting(LaundryQueueItemResponse::id).containsExactly(3L);
        assertThat(service.getSummary().urgent()).isEqualTo(1);
        assertThat(service.getSummary().inLaundry()).isEqualTo(2);
        assertThat(service.getSummary().inMaintenance()).isEqualTo(1);
        verify(bookingItemRepository, atLeast(4)).findUpcomingByProductItems(any(), any(), any());
    }

    @Test
    void getQueue_empty_doesNotQueryBookings() {
        when(logRepository.findQueue(LaundryTaskStatus.IN_PROGRESS)).thenReturn(List.of());

        assertThat(service.getQueue(null, false)).isEmpty();
        verify(bookingItemRepository, never()).findUpcomingByProductItems(any(), any(), any());
    }

    @Test
    void sendToVendor_repairWithoutOptionalFields_usesDefaults() {
        LaundryMaintenanceLog repair = task(4, LaundryTaskType.REPAIR_IN_HOUSE);
        when(logRepository.findById(4L)).thenReturn(Optional.of(repair));
        when(logRepository.save(repair)).thenReturn(repair);

        LaundryQueueItemResponse result = service.sendToVendor(new SendVendorRequest(4L, " Thợ may ", null, null, " "));

        assertThat(result.taskType()).isEqualTo(LaundryTaskType.REPAIR_OUTSOURCE);
        assertThat(result.vendorName()).isEqualTo("Thợ may");
        assertThat(result.expectedReadyDate()).isEqualTo(LocalDate.now().plusDays(LaundryTaskType.REPAIR_OUTSOURCE.getDefaultDays()));
        assertThat(repair.getIssueDescription()).isNull();
    }

    @Test
    void complete_unknownTask_throwsNotFound() {
        when(logRepository.findById(anyLong())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.complete(9L, null, "staff")).isInstanceOf(ResourceNotFoundException.class);
    }
}
