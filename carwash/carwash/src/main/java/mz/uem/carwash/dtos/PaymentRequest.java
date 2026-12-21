package mz.uem.carwash.dtos;

import mz.uem.carwash.models.enums.PaymentMethod;

public record PaymentRequest(PaymentMethod metodo) {
}