import { describe, it, expectTypeOf } from 'vitest'
import type { ApplePayStartData, GooglePayPaymentData, PaymentData, RecurringPaymentData, SimplePayRecurringRequestBody, SimplePayTokenRequestBody, StartData, TokenPaymentData } from './types'

describe('payment start data types', () => {
    it('every start data type carries the start fields', () => {
        expectTypeOf<PaymentData>().toExtend<StartData>()
        expectTypeOf<RecurringPaymentData>().toExtend<StartData>()
        expectTypeOf<TokenPaymentData>().toExtend<StartData>()
        expectTypeOf<GooglePayPaymentData>().toExtend<StartData>()
        expectTypeOf<ApplePayStartData>().toExtend<StartData>()
    })

    it('every start takes the caller\'s timeout', () => {
        expectTypeOf<TokenPaymentData['timeout']>().toEqualTypeOf<StartData['timeout']>()
        expectTypeOf<GooglePayPaymentData['timeout']>().toEqualTypeOf<StartData['timeout']>()
        expectTypeOf<ApplePayStartData['timeout']>().toEqualTypeOf<StartData['timeout']>()
    })

    // The order data carries customer only when set, so the recurring and token
    // starts must state it themselves: these keep that line from being dropped.
    it('recurring and token request bodies require customer', () => {
        expectTypeOf<SimplePayRecurringRequestBody['customer']>().toEqualTypeOf<string>()
        expectTypeOf<SimplePayTokenRequestBody['customer']>().toEqualTypeOf<string>()
    })

    it('recurring and token data require customer', () => {
        expectTypeOf<RecurringPaymentData['customer']>().toEqualTypeOf<string>()
        expectTypeOf<TokenPaymentData['customer']>().toEqualTypeOf<string>()
    })
})
