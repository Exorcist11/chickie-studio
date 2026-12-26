package com.chickiestudio.booking.service;

import com.chickiestudio.booking.dto.BulkExcelRow;
import com.chickiestudio.booking.entity.Booking;
import com.chickiestudio.booking.entity.BookingItem;
import com.chickiestudio.common.excel.ExcelUtils;
import com.chickiestudio.common.exception.BadRequestException;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** Đọc danh sách lớp và xuất phiếu giao nhận dạng Excel (BOK-008). */
@Slf4j
@Service
public class BulkExcelService {

    private static final int MAX_MEMBERS = 200;
    private static final String[] TEMPLATE_HEADERS = {
            "Họ tên", "Số điện thoại", "Mã sản phẩm", "Màu", "Size", "Giới tính", "Chiều cao (cm)", "Cân nặng (kg)"};

    public List<BulkExcelRow> parse(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Vui lòng chọn file Excel danh sách thành viên");
        }
        try (Workbook workbook = new XSSFWorkbook(file.getInputStream())) {
            return readRows(workbook.getSheetAt(0));
        } catch (IOException | RuntimeException e) {
            if (e instanceof BadRequestException badRequest) {
                throw badRequest;
            }
            log.warn("Không đọc được file Excel danh sách nhóm: {}", e.getMessage());
            throw new BadRequestException("Không đọc được file. Vui lòng dùng file mẫu định dạng .xlsx");
        }
    }

    public byte[] createTemplate() {
        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Danh sach");
            ExcelUtils.writeHeader(sheet, 0, TEMPLATE_HEADERS);
            ExcelUtils.writeRow(sheet, 1, "Nguyễn Văn A", "0912345678", "PRD-XXXX", "Trắng", "M", "Nữ", 160, 50);
            ExcelUtils.setColumnWidths(sheet, 28, 18, 18, 14, 8, 12, 16, 16);
            return ExcelUtils.toBytes(workbook);
        } catch (IOException e) {
            throw new IllegalStateException("Không thể tạo file mẫu", e);
        }
    }

    /** Phiếu giao nhận có tên từng thành viên và ô ký nhận (BR-03). */
    public byte[] createPackingList(Booking booking) {
        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Phieu giao nhan");
            ExcelUtils.writeRow(sheet, 0, "PHIẾU GIAO NHẬN ĐỒ", booking.getBookingCode());
            ExcelUtils.writeRow(sheet, 1, "Nhóm", booking.getGroupName());
            ExcelUtils.writeRow(sheet, 2, "Người đại diện", booking.getCustomerName(), booking.getCustomerPhone());
            ExcelUtils.writeRow(sheet, 3, "Ngày thuê", booking.getRentalStartDate() + " đến " + booking.getRentalEndDate());
            int rowIndex = 5;
            ExcelUtils.writeHeader(sheet, rowIndex++, "STT", "Họ tên", "Số điện thoại", "Trang phục", "Size", "Màu", "Barcode",
                    "Ký nhận đồ", "Ký trả đồ", "Ghi chú");
            int index = 1;
            for (BookingItem item : booking.getItems()) {
                ExcelUtils.writeRow(sheet, rowIndex++, index++, item.getMemberName(), item.getMemberPhone(),
                        item.getVariant().getProduct().getName(), item.getVariant().getSize(), item.getVariant().getColor(),
                        item.getProductItem().getItemCode(), "", "", "");
            }
            ExcelUtils.setColumnWidths(sheet, 18, 28, 18, 34, 8, 14, 20, 16, 16, 20);
            return ExcelUtils.toBytes(workbook);
        } catch (IOException e) {
            throw new IllegalStateException("Không thể tạo phiếu giao nhận", e);
        }
    }

    private static List<BulkExcelRow> readRows(Sheet sheet) {
        DataFormatter formatter = new DataFormatter();
        List<BulkExcelRow> rows = new ArrayList<>();
        for (int i = 1; i <= sheet.getLastRowNum(); i++) {
            Row row = sheet.getRow(i);
            if (row == null || ExcelUtils.readText(row, 0, formatter).isEmpty()) {
                continue;
            }
            if (rows.size() == MAX_MEMBERS) {
                throw new BadRequestException("File vượt quá " + MAX_MEMBERS + " thành viên, vui lòng tách thành nhiều đơn");
            }
            rows.add(new BulkExcelRow(
                    i + 1,
                    ExcelUtils.readText(row, 0, formatter),
                    ExcelUtils.readText(row, 1, formatter),
                    ExcelUtils.readText(row, 2, formatter),
                    ExcelUtils.readText(row, 3, formatter),
                    ExcelUtils.readText(row, 4, formatter),
                    parseNumber(ExcelUtils.readText(row, 6, formatter)),
                    parseNumber(ExcelUtils.readText(row, 7, formatter))));
        }
        if (rows.isEmpty()) {
            throw new BadRequestException("File không có thành viên nào. Vui lòng nhập danh sách từ dòng 2");
        }
        return rows;
    }

    private static Double parseNumber(String text) {
        try {
            return text.isEmpty() ? null : Double.valueOf(text.replace(',', '.'));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
