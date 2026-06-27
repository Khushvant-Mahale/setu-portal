# Setu Portal Launch Checklist

## Wallet And Settlement

- [ ] Razorpay test keys added in the deployment environment.
- [ ] Cyber Agent wallet recharge tested with Razorpay test checkout.
- [ ] Submit with sufficient wallet balance tested.
- [ ] Submit with low wallet balance tested.
- [ ] Duplicate Razorpay payment/order does not credit wallet twice.
- [ ] Duplicate application submit does not debit wallet twice.
- [ ] Service fee split verified: service charge equals admin cut + processor earning + agent margin.
- [ ] Processor completion moves settlement from pending to earned.
- [ ] Admin manual settlement marks earned processor payout as settled.
- [ ] Processor My Earnings page shows pending, earned, and settled records.
