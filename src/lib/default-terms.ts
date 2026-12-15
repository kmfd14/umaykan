/** Default house rules for PH private-pool / whole-home rentals (Airbnb-style). Owners can edit. */
export const DEFAULT_RESORT_TERMS = `HOUSE RULES & BOOKING TERMS

1. Booking & deposit
A booking hold is created only after you accept these terms. The stay is reserved only after the property owner confirms your deposit. Dates may be released if the deposit is not received within the time agreed in chat or on the receipt.

2. Check-in & check-out
Arrive and depart at the times confirmed with the owner (or in your booking notes). Early check-in or late check-out needs prior approval and may incur a fee.

3. Occupancy
Do not exceed the maximum guest count for the rate you booked. Overnight visitors beyond the booked party need owner approval. Day guests may be limited or charged.

4. Quiet hours & neighbors
Observe quiet hours from 10:00 PM to 7:00 AM unless the owner states otherwise. Excessive noise, parties, or karaoke that disturb neighbors may end the stay without refund.

5. Parties & events
This is a private stay, not an event venue, unless the owner approved an event in writing. Unauthorized parties, large gatherings, or commercial shoots are prohibited.

6. Smoking & vaping
No smoking or vaping indoors. Use only designated outdoor areas if allowed, and dispose of butts properly. Smoke odor indoors may be charged as deep-cleaning.

7. Pets
Pets are allowed only if the owner approved them before arrival. Unauthorized pets may be refused or charged a cleaning fee.

8. Pool, amenities & safety
Use the pool and amenities at your own risk. Supervise children at all times. No glass in the pool area. Do not leave gates, doors, or windows unlocked when you leave the property.

9. Care of the property
Treat the home and furnishings with care. Report damage or breakage immediately. You are responsible for loss, breakage, or excessive mess beyond normal stay wear; charges may be deducted from your deposit or billed after the stay.

10. Cleanliness
Leave the property reasonably tidy: dishes washed or in the dishwasher, trash bagged, furniture returned. Extra cleaning beyond normal turnover may be charged.

11. Illegal activity
No illegal drugs, weapons, or unlawful activity on the property. Violation ends the stay immediately without refund and may be reported to authorities.

12. Cancellation & refunds
Cancellations follow the policy confirmed with the owner (usually via Facebook chat). Deposits are typically non-refundable once the owner has confirmed payment, unless the owner agrees otherwise in writing.

13. Force majeure
The owner is not liable for interruptions beyond reasonable control (severe weather, utility outages, government orders). Alternate arrangements or partial refunds are at the owner's discretion.

14. Liability
You stay at your own risk. The owner is not liable for injury, illness, or loss of personal belongings except where Philippine law requires. Keep valuables secured.

15. Agreement
By checking “I agree” and typing your full name as a digital signature, you confirm you have read these terms, have authority to bind the guests in your party, and accept them for this booking.`;

export const DEFAULT_PAYMENT_INSTRUCTIONS = `Send the deposit via GCash (or the channel the owner named) using the QR or account details below. Keep your reference number. The owner will confirm receipt before the booking is reserved.`;

/**
 * Seed FAQ for Silong Private Pool — grounded answers the sandbox bot should
 * quote when testing accuracy. Keep aligned with DEFAULT_SITE_FACTS, terms,
 * and Whole villa rates (weekday ₱9,000 / weekend ₱12,000).
 */
export const DEFAULT_BOT_FAQ = `Q: What time is check-in and check-out?
A: Check-in is 2:00 PM. Check-out is 12:00 NN (Manila time). Early check-in or late check-out needs prior owner approval and may incur a fee.

Q: How many guests can stay?
A: For the booked number of guests (pax) only based on their booking. Do not exceed the booked guest count. Overnight visitors beyond your party need owner approval. Day guests may be limited or charged.

Q: How much is the stay?
A: Quote from live rates only. Check on the current rates inside the system (Fri/Sat nights count as weekend). Do not invent other prices.

Q: Is there a deposit? How do I pay?
A: Yes. Typical deposit is 50% of the stay total. Send via GCash or bank transfer using the QR or account the owner shares. Keep your reference number. The stay is reserved only after the owner confirms the deposit. Balance is due on arrival.

Q: Where is Silong Private Pool?
A: Sta. Rosa, Laguna (quiet cul-de-sac). Easy Grab drop-off. Exact pin and parking notes are confirmed in chat after you hold dates.

Q: Is parking available?
A: Yes; the number parking slots if based from the availability accommodated in the premise. Street parking is limited; ask before bringing more vehicles.

Q: What amenities are included?
A: Private pool, grill-ready yard (charcoal grill, outdoor sink, long table), whole-house kitchen, bedrooms and living room for your group only (no shared lobby). Pool use is at your own risk; supervise children; no glass in the pool area.

Q: Are pets allowed?
A: Only if the owner approved them before arrival. Unauthorized pets may be refused or charged a cleaning fee.

Q: Can we smoke or vape?
A: No smoking or vaping indoors. Use only designated outdoor areas if the owner allows, and dispose of butts properly. Indoor smoke odor may be charged as deep-cleaning.

Q: Are parties or events allowed?
A: This is a private stay, not an event venue, unless the owner approved an event in writing. Unauthorized parties, large gatherings, or commercial shoots are not allowed. Quiet hours start at 10:00 PM (until 7:00 AM) for neighbors.

Q: What is included in the house / what should we bring?
A: Whole-house stay with kitchen and grill area. Bring toiletries, charcoal/food for grilling, and any specialty linens you prefer. Confirm towel/linen inclusions with the owner if you need extras.

Q: What is the cancellation policy?
A: Follow the policy confirmed with the owner (usually via Facebook/Messenger chat). Deposits are non-refundable once the owner has confirmed payment, unless the owner agrees otherwise in writing.

Q: How do I book through this chat?
A: Share guest name, phone, check-in, check-out, guest count, and stay. When those are complete, reply YES to confirm the summary. A hold is created only after YES; the stay is reserved only after deposit confirmation.`;

/** Out-of-scope notes for Silong seed — bot should refuse and steer back to booking. */
export const DEFAULT_BOT_SCOPE_NOTES = `Stay on Silong Private Pool booking topics only (rates, dates, deposit, house rules, amenities, location, booking next steps). Do not answer politics, news, coding, medical/legal advice beyond published terms, other resorts, or general trivia. If asked off-topic, refuse briefly and offer to help book this villa.`;
