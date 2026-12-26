package com.chickiestudio.customer.service;

import com.chickiestudio.booking.repository.BookingRepository;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ConflictException;
import com.chickiestudio.common.exception.ForbiddenException;
import com.chickiestudio.common.exception.ResourceNotFoundException;
import com.chickiestudio.common.util.PhoneUtils;
import com.chickiestudio.customer.dto.BlacklistResponse;
import com.chickiestudio.customer.dto.CustomerDetailResponse;
import com.chickiestudio.customer.dto.CustomerNoteResponse;
import com.chickiestudio.customer.dto.CustomerSpendingStats;
import com.chickiestudio.customer.dto.CustomerSummaryResponse;
import com.chickiestudio.customer.dto.UpdateCustomerRequest;
import com.chickiestudio.customer.entity.Customer;
import com.chickiestudio.customer.entity.CustomerNote;
import com.chickiestudio.customer.mapper.CustomerMapper;
import com.chickiestudio.customer.repository.CustomerNoteRepository;
import com.chickiestudio.customer.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Quản lý hồ sơ khách hàng, ghi chú nội bộ và danh sách đen (CUS-001, CUS-002). */
@Slf4j
@Service
@RequiredArgsConstructor
public class CustomerService {

    private static final String BLOCKED_MESSAGE =
            "Số điện thoại này hiện không thể đặt giữ chỗ trực tuyến. Quý khách vui lòng liên hệ trực tiếp hotline cửa hàng.";

    private final CustomerRepository customerRepository;
    private final CustomerNoteRepository customerNoteRepository;
    private final BookingRepository bookingRepository;
    private final CustomerMapper customerMapper;

    /** Chặn đơn online từ số điện thoại nằm trong danh sách đen (CUS-002). */
    @Transactional(readOnly = true)
    public void assertCanBookOnline(String phone) {
        customerRepository.findByPhone(PhoneUtils.normalize(phone))
                .filter(customer -> Boolean.TRUE.equals(customer.getIsBlacklisted()))
                .ifPresent(customer -> {
                    log.warn("Chặn đơn online của khách hàng #{} trong danh sách đen", customer.getId());
                    throw new ForbiddenException(BLOCKED_MESSAGE);
                });
    }

    /** Tìm khách theo SĐT đã chuẩn hóa, cập nhật thông tin mới nhất hoặc tạo mới (CUS-001). */
    @Transactional
    public Customer findOrCreateCustomer(String fullName, String phone, String email, String address) {
        String normalizedPhone = PhoneUtils.normalize(phone);
        Customer customer = customerRepository.findByPhone(normalizedPhone)
                .orElseGet(() -> Customer.builder().phone(normalizedPhone).build());
        customer.setFullName(fullName.trim());
        blankToOptional(email).ifPresent(customer::setEmail);
        blankToOptional(address).ifPresent(customer::setAddress);
        return customerRepository.save(customer);
    }

    @Transactional(readOnly = true)
    public Optional<Customer> findById(Long id) {
        return id == null ? Optional.empty() : customerRepository.findById(id);
    }

    @Transactional(readOnly = true)
    public Page<CustomerSummaryResponse> getCustomers(String search, Boolean blacklisted, Pageable pageable) {
        Page<Customer> page = customerRepository.search(blankToOptional(search).orElse(null), blacklisted, pageable);
        Map<Long, CustomerSpendingStats> stats = getStats(page.map(Customer::getId).getContent());
        return page.map(customer -> {
            CustomerSpendingStats stat = stats.get(customer.getId());
            return customerMapper.toSummary(customer, totalOrders(stat), totalSpent(stat));
        });
    }

    @Transactional(readOnly = true)
    public CustomerDetailResponse getCustomer(Long id) {
        return toDetail(getEntity(id));
    }

    @Transactional
    public CustomerDetailResponse updateCustomer(Long id, UpdateCustomerRequest request) {
        Customer customer = getEntity(id);
        String phone = PhoneUtils.normalize(request.phone());
        if (customerRepository.existsByPhoneAndIdNot(phone, id)) {
            throw new ConflictException("Số điện thoại " + phone + " đã thuộc về khách hàng khác");
        }
        customer.setFullName(request.fullName().trim());
        customer.setPhone(phone);
        customer.setEmail(blankToOptional(request.email()).orElse(null));
        customer.setAddress(blankToOptional(request.address()).orElse(null));
        customer.setNote(blankToOptional(request.note()).orElse(null));
        return toDetail(customerRepository.save(customer));
    }

    @Transactional
    public BlacklistResponse addToBlacklist(Long id, String reason, String username) {
        Customer customer = getEntity(id);
        if (Boolean.TRUE.equals(customer.getIsBlacklisted())) {
            throw new BadRequestException("Khách hàng đã nằm trong danh sách đen");
        }
        customer.setIsBlacklisted(true);
        customer.setBlacklistReason(reason.trim());
        customer.setBlacklistedBy(username);
        customer.setBlacklistedAt(LocalDateTime.now());
        saveNote(id, "[ĐƯA VÀO DANH SÁCH ĐEN] " + reason.trim(), username);
        log.info("{} đã đưa khách hàng #{} vào danh sách đen", username, id);
        return customerMapper.toBlacklistResponse(customerRepository.save(customer));
    }

    /** Gỡ danh sách đen; lý do cũ và lý do gỡ được giữ lại trong ghi chú nội bộ để tra soát. */
    @Transactional
    public BlacklistResponse removeFromBlacklist(Long id, String reason, String username) {
        Customer customer = getEntity(id);
        if (!Boolean.TRUE.equals(customer.getIsBlacklisted())) {
            throw new BadRequestException("Khách hàng không nằm trong danh sách đen");
        }
        customer.setIsBlacklisted(false);
        customer.setBlacklistReason(null);
        customer.setBlacklistedBy(null);
        customer.setBlacklistedAt(null);
        saveNote(id, "[GỠ KHỎI DANH SÁCH ĐEN] " + reason.trim(), username);
        log.info("{} đã gỡ khách hàng #{} khỏi danh sách đen", username, id);
        return customerMapper.toBlacklistResponse(customerRepository.save(customer));
    }

    @Transactional
    public CustomerNoteResponse addNote(Long customerId, String content, String username) {
        getEntity(customerId);
        return customerMapper.toNoteResponse(saveNote(customerId, content.trim(), username));
    }

    @Transactional(readOnly = true)
    public List<CustomerNoteResponse> getNotes(Long customerId) {
        getEntity(customerId);
        return customerMapper.toNoteResponses(customerNoteRepository.findByCustomerIdOrderByCreatedAtDesc(customerId));
    }

    private CustomerNote saveNote(Long customerId, String content, String username) {
        return customerNoteRepository.save(CustomerNote.builder()
                .customerId(customerId)
                .content(content)
                .createdBy(username)
                .build());
    }

    private CustomerDetailResponse toDetail(Customer customer) {
        CustomerSpendingStats stat = getStats(List.of(customer.getId())).get(customer.getId());
        return customerMapper.toDetail(customer, totalOrders(stat), totalSpent(stat),
                customerMapper.toOrders(bookingRepository.findByCustomerIdOrderByCreatedAtDesc(customer.getId())));
    }

    private Map<Long, CustomerSpendingStats> getStats(List<Long> customerIds) {
        if (customerIds.isEmpty()) {
            return Map.of();
        }
        return bookingRepository.sumCompletedByCustomerIds(customerIds).stream()
                .collect(Collectors.toMap(CustomerSpendingStats::getCustomerId, Function.identity()));
    }

    private Customer getEntity(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khách hàng với ID: " + id));
    }

    private static long totalOrders(CustomerSpendingStats stat) {
        return stat == null ? 0 : stat.getTotalOrders();
    }

    private static BigDecimal totalSpent(CustomerSpendingStats stat) {
        return stat == null ? BigDecimal.ZERO : stat.getTotalSpent();
    }

    private static Optional<String> blankToOptional(String value) {
        return Optional.ofNullable(value).map(String::trim).filter(text -> !text.isEmpty());
    }
}
