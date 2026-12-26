package com.chickiestudio.customer.repository;

import com.chickiestudio.customer.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByPhone(String phone);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    @Query("SELECT c FROM Customer c " +
           "WHERE (:search IS NULL OR LOWER(c.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR c.phone LIKE CONCAT('%', :search, '%')) " +
           "AND (:blacklisted IS NULL OR c.isBlacklisted = :blacklisted)")
    Page<Customer> search(@Param("search") String search, @Param("blacklisted") Boolean blacklisted, Pageable pageable);
}
