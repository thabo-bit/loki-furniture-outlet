# Lokife Furniture Outlets — Security Specification

## 1. Data Invariants
1. **Product Integrity**: Only verified admins (`richardramashala6@gmail.com` with `email_verified == true` or listed in `/admins/{uid}`) may create, update, or delete `/products/{productId}`. All prices and stock counts must be non-negative bounded numbers.
2. **PII Isolation on Orders**: `/orders/{orderId}` stores customer PII (`customerName`, `email`, `phone`, `whatsapp`, `deliveryAddress`). Public `list` and `get` are forbidden (`isAdmin()` or authenticated owner `userId == request.auth.uid` only).
3. **Zero-PII Order Tracking**: `/orderTracking/{trackingHash}` stores non-PII status projections keyed by a 64-char SHA-256 hex digest of `orderRef:contact`. `list` is permanently disabled (`if false`) so no enumeration is possible.
4. **Payment State Locking**: Once an order reaches `Paid`, only an admin can alter `paymentStatus` or `orderStatus`. Pending orders can only be updated by `isAdmin()` or by supplying the exact `paymentSecret` generated at order creation.
5. **Enquiries & Subscribers Privacy**: Customer enquiries and newsletter emails are write-validated on create (`status == 'New'`) and readable/manageable exclusively by `isAdmin()`.
6. **Bounded Strings & Lists**: Every string enforces explicit `.size()` upper bounds and every array enforces `.size() <= MAX` to prevent Denial-of-Wallet storage abuse.

## 2. Adversarial Payloads Covered
1. Unauthenticated product mutation (`products/p1` update) -> DENIED
2. Unauthenticated full order list scraping (`orders` list) -> DENIED
3. Shadow field injection on order creation (`isAdmin: true`, `discountOverride: 9999`) -> DENIED
4. Negative totalAmount or negative subtotal on order creation -> DENIED
5. Oversized 1.5KB document ID poisoning on `orders/{id}` -> DENIED
6. Updating an already-Paid order back to Pending without admin role -> DENIED
7. Unverified email spoofing admin email (`email_verified: false`) -> DENIED
8. Listing `orderTracking` collection -> DENIED
9. Reading `enquiries` as anonymous shopper -> DENIED
10. Creating enquiry with pre-set `status: "Resolved"` -> DENIED
11. Unbounded 50-item array on `analyticsEvents` or `products` -> DENIED
12. Mutating `storeSettings` without admin privileges -> DENIED
