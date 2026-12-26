package com.chickiestudio.report.service;

import com.chickiestudio.common.excel.ExcelUtils;
import com.chickiestudio.common.exception.BadRequestException;
import com.chickiestudio.common.exception.ForbiddenException;
import com.chickiestudio.payment.entity.PaymentMethod;
import com.chickiestudio.payment.entity.TransactionType;
import com.chickiestudio.report.dto.ReportPeriod;
import com.chickiestudio.report.dto.RevenuePointResponse;
import com.chickiestudio.report.dto.RevenueSummaryResponse;
import com.chickiestudio.report.repository.ReportRepository;
import com.chickiestudio.report.repository.ReportRepository.MethodTotal;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.function.Predicate;

/** Báo cáo doanh thu và dòng tiền, tách riêng tiền cọc khỏi doanh thu (RPT-002). */
@Service
@RequiredArgsConstructor
public class RevenueReportService {

    private static final int MAX_DAILY_RANGE = 365;
    private static final int MAX_RANGE_YEARS = 10;

    private final ReportRepository reportRepository;

    /** Nhân viên chỉ được xem số liệu của hôm nay để đối soát két (BR-02). */
    @Transactional(readOnly = true)
    public RevenueSummaryResponse getSummary(LocalDate startDate, LocalDate endDate, boolean isAdmin) {
        LocalDate today = LocalDate.now();
        if (!isAdmin && !(today.equals(startDate) && today.equals(endDate))) {
            throw new ForbiddenException("Nhân viên chỉ được xem doanh thu của ngày hôm nay");
        }
        validateRange(startDate, endDate);
        LocalDateTime from = startDate.atStartOfDay();
        LocalDateTime to = endDate.plusDays(1).atStartOfDay();
        List<MethodTotal> totals = reportRepository.sumByTypeAndMethod(from, to);

        BigDecimal rental = sum(totals, total -> total.getType() == TransactionType.RENTAL_FEE);
        BigDecimal surcharge = sum(totals, total -> total.getType() == TransactionType.SURCHARGE);
        BigDecimal deposit = sum(totals, total -> total.getType() == TransactionType.DEPOSIT);
        BigDecimal refund = sum(totals, total -> total.getType() == TransactionType.REFUND);
        long completed = reportRepository.countCompletedByDay(from, to).stream()
                .mapToLong(ReportRepository.DailyCount::getTotal).sum();
        return RevenueSummaryResponse.builder()
                .startDate(startDate)
                .endDate(endDate)
                .totalNetRevenue(rental.add(surcharge))
                .totalRentalIncome(rental)
                .totalSurchargeIncome(surcharge)
                .totalDepositCollected(deposit)
                .totalDepositRefunded(refund)
                .holdingDepositBalance(deposit.subtract(refund))
                .grossCashIn(rental.add(surcharge).add(deposit))
                .cashTotal(netByMethod(totals, method -> method == PaymentMethod.CASH))
                .bankTransferTotal(netByMethod(totals, method -> method == PaymentMethod.BANK_TRANSFER))
                .onlineTotal(netByMethod(totals, method -> method == PaymentMethod.VNPAY || method == PaymentMethod.MOMO))
                .totalOrdersCompleted(completed)
                .build();
    }

    /** Khoảng ngày trên một năm được tự động gom theo tháng. */
    @Transactional(readOnly = true)
    public List<RevenuePointResponse> getChart(LocalDate startDate, LocalDate endDate, ReportPeriod period) {
        validateRange(startDate, endDate);
        boolean isMonthly = period == ReportPeriod.MONTHLY || ChronoUnit.DAYS.between(startDate, endDate) >= MAX_DAILY_RANGE;
        Function<LocalDate, String> toLabel = isMonthly ? day -> YearMonth.from(day).toString() : LocalDate::toString;

        Map<String, Accumulator> points = new TreeMap<>();
        startDate.datesUntil(endDate.plusDays(1)).forEach(day -> points.computeIfAbsent(toLabel.apply(day), key -> new Accumulator()));
        LocalDateTime from = startDate.atStartOfDay();
        LocalDateTime to = endDate.plusDays(1).atStartOfDay();
        reportRepository.sumByDay(from, to).forEach(total ->
                points.get(toLabel.apply(total.getDay())).amounts.merge(total.getType(), total.getAmount(), BigDecimal::add));
        reportRepository.countCompletedByDay(from, to).forEach(count ->
                points.get(toLabel.apply(count.getDay())).completedOrders += count.getTotal());
        return points.entrySet().stream().map(entry -> entry.getValue().toPoint(entry.getKey())).toList();
    }

    @Transactional(readOnly = true)
    public byte[] exportExcel(LocalDate startDate, LocalDate endDate) {
        RevenueSummaryResponse summary = getSummary(startDate, endDate, true);
        List<RevenuePointResponse> points = getChart(startDate, endDate, ReportPeriod.DAILY);
        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet overview = workbook.createSheet("Tong hop");
            ExcelUtils.writeHeader(overview, 0, "Chỉ tiêu", "Giá trị");
            int row = 1;
            ExcelUtils.writeRow(overview, row++, "Từ ngày", startDate);
            ExcelUtils.writeRow(overview, row++, "Đến ngày", endDate);
            ExcelUtils.writeRow(overview, row++, "Doanh thu thuần", summary.totalNetRevenue());
            ExcelUtils.writeRow(overview, row++, "Tiền thuê", summary.totalRentalIncome());
            ExcelUtils.writeRow(overview, row++, "Phụ phí", summary.totalSurchargeIncome());
            ExcelUtils.writeRow(overview, row++, "Tiền cọc thu vào", summary.totalDepositCollected());
            ExcelUtils.writeRow(overview, row++, "Tiền cọc đã hoàn", summary.totalDepositRefunded());
            ExcelUtils.writeRow(overview, row++, "Số dư cọc trong kỳ", summary.holdingDepositBalance());
            ExcelUtils.writeRow(overview, row++, "Tiền mặt (thu trừ hoàn)", summary.cashTotal());
            ExcelUtils.writeRow(overview, row++, "Chuyển khoản (thu trừ hoàn)", summary.bankTransferTotal());
            ExcelUtils.writeRow(overview, row++, "Cổng trực tuyến (thu trừ hoàn)", summary.onlineTotal());
            ExcelUtils.writeRow(overview, row, "Số đơn hoàn tất", summary.totalOrdersCompleted());
            ExcelUtils.setColumnWidths(overview, 34, 20);

            Sheet details = workbook.createSheet("Chi tiet");
            ExcelUtils.writeHeader(details, 0, "Kỳ", "Tiền thuê", "Phụ phí", "Cọc thu vào", "Cọc đã hoàn", "Đơn hoàn tất");
            int index = 1;
            for (RevenuePointResponse point : points) {
                ExcelUtils.writeRow(details, index++, point.label(), point.rentalIncome(), point.surchargeIncome(),
                        point.depositCollected(), point.depositRefunded(), point.completedOrders());
            }
            ExcelUtils.setColumnWidths(details, 14, 16, 16, 16, 16, 14);
            return ExcelUtils.toBytes(workbook);
        } catch (IOException e) {
            throw new IllegalStateException("Không thể xuất báo cáo doanh thu", e);
        }
    }

    static void validateRange(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw new BadRequestException("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
        }
        if (endDate.isAfter(startDate.plusYears(MAX_RANGE_YEARS))) {
            throw new BadRequestException("Khoảng thời gian báo cáo tối đa " + MAX_RANGE_YEARS + " năm");
        }
    }

    private static BigDecimal netByMethod(List<MethodTotal> totals, Predicate<PaymentMethod> matches) {
        BigDecimal received = sum(totals, total -> matches.test(total.getMethod()) && total.getType() != TransactionType.REFUND);
        BigDecimal refunded = sum(totals, total -> matches.test(total.getMethod()) && total.getType() == TransactionType.REFUND);
        return received.subtract(refunded);
    }

    private static BigDecimal sum(List<MethodTotal> totals, Predicate<MethodTotal> filter) {
        return totals.stream().filter(filter).map(MethodTotal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private static final class Accumulator {
        private final Map<TransactionType, BigDecimal> amounts = new EnumMap<>(TransactionType.class);
        private long completedOrders;

        private RevenuePointResponse toPoint(String label) {
            return new RevenuePointResponse(label, amount(TransactionType.RENTAL_FEE), amount(TransactionType.SURCHARGE),
                    amount(TransactionType.DEPOSIT), amount(TransactionType.REFUND), completedOrders);
        }

        private BigDecimal amount(TransactionType type) {
            return amounts.getOrDefault(type, BigDecimal.ZERO);
        }
    }
}
