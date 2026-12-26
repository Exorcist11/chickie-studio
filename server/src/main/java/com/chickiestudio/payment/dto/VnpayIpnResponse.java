package com.chickiestudio.payment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Định dạng phản hồi do VNPay quy định. */
public record VnpayIpnResponse(@JsonProperty("RspCode") String rspCode, @JsonProperty("Message") String message) {
}
