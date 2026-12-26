package com.chickiestudio.customer.mapper;

import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.customer.dto.BlacklistResponse;
import com.chickiestudio.customer.dto.CustomerDetailResponse;
import com.chickiestudio.customer.dto.CustomerNoteResponse;
import com.chickiestudio.customer.dto.CustomerOrderResponse;
import com.chickiestudio.customer.dto.CustomerSummaryResponse;
import com.chickiestudio.customer.entity.Customer;
import com.chickiestudio.customer.entity.CustomerNote;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.math.BigDecimal;
import java.util.List;

@Mapper(componentModel = "spring")
public interface CustomerMapper {

    CustomerSummaryResponse toSummary(Customer customer, long totalOrders, BigDecimal totalSpent);

    CustomerDetailResponse toDetail(Customer customer, long totalOrders, BigDecimal totalSpent, List<CustomerOrderResponse> orders);

    @Mapping(target = "customerId", source = "id")
    BlacklistResponse toBlacklistResponse(Customer customer);

    CustomerNoteResponse toNoteResponse(CustomerNote note);

    List<CustomerNoteResponse> toNoteResponses(List<CustomerNote> notes);

    @Mapping(target = "bookingId", source = "id")
    @Mapping(target = "productNames", source = "items")
    CustomerOrderResponse toOrder(Booking booking);

    List<CustomerOrderResponse> toOrders(List<Booking> bookings);

    default String toProductName(BookingItem item) {
        return item.getVariant() != null && item.getVariant().getProduct() != null
                ? item.getVariant().getProduct().getName()
                : "";
    }
}
