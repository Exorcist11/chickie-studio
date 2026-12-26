package com.chickiestudio.booking.repository;

import com.chickiestudio.booking.entity.BookingHandover;
import com.chickiestudio.booking.entity.HandoverType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BookingHandoverRepository extends JpaRepository<BookingHandover, Long> {

    List<BookingHandover> findByBookingIdOrderByIdAsc(Long bookingId);

    Optional<BookingHandover> findFirstByBookingIdAndTypeOrderByIdDesc(Long bookingId, HandoverType type);
}
