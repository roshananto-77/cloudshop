# AWS SES Setup for CloudShop

CloudShop now has SES wired into the backend and a live test endpoint. The remaining AWS-side work is to verify the sender identity and, if needed, request SES production access.

## What is already implemented

- Backend emails use AWS SES through Nodemailer in `backend/services/emailService.js`.
- Order emails, shipment emails, refund emails, and admin notifications all use the SES transport.
- An admin-only test route exists at `POST /api/admin/email/test-ses`.

## AWS setup steps

1. Open the AWS SES console in the same region as `AWS_REGION`.
2. Verify a sender identity.
   - For quick testing, verify a single email address.
   - For production, verify a domain and enable DKIM.
3. If your account is still in the SES sandbox, request production access so you can send to real customer emails.
4. Set the sender email in the app environment:

```bash
AWS_SES_FROM_EMAIL=verified-sender@your-domain.com
SES_TEST_RECIPIENT=verified-recipient@your-domain.com
```

5. Restart the backend container or app process.

## How to test

Use the admin panel or call the endpoint directly:

```bash
POST /api/admin/email/test-ses
{
  "recipientEmail": "verified-recipient@your-domain.com"
}
```

Expected success response:

```json
{
  "success": true,
  "message": "SES test email sent successfully"
}
```

## Important note

If SES returns `Email address is not verified`, the code is correct but AWS still needs the sender or recipient identity approved in SES.