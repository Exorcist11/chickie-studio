package com.chickiestudio.fitting.repository;

import com.chickiestudio.fitting.entity.FittingAppointment;
import com.chickiestudio.fitting.entity.FittingStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FittingAppointmentRepository extends JpaRepository<FittingAppointment, Long> {

    List<FittingAppointment> findByAppointmentDateAndStatusNot(LocalDate date, FittingStatus excludedStatus);

    List<FittingAppointment> findByAppointmentDateBetweenOrderByAppointmentDateAscTimeSlotAscRoomNumberAsc(LocalDate from, LocalDate to);

    Optional<FittingAppointment> findByAppointmentCode(String appointmentCode);

    boolean existsByAppointmentCode(String appointmentCode);
}
