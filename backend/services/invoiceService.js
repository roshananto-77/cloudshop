const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Create invoice directory if it doesn't exist
const invoiceDir = path.join(__dirname, '../../invoices');
if (!fs.existsSync(invoiceDir)) {
    fs.mkdirSync(invoiceDir, { recursive: true });
}

// Generate PDF invoice
async function generateInvoice(order, orderItems, user) {
    return new Promise((resolve, reject) => {
        try {
            const invoiceFilename = `invoice-${order.id}-${Date.now()}.pdf`;
            const invoicePath = path.join(invoiceDir, invoiceFilename);

            const doc = new PDFDocument();
            const stream = fs.createWriteStream(invoicePath);

            doc.pipe(stream);

            // Header
            doc.fontSize(20).font('Helvetica-Bold').text('INVOICE', 50, 50);
            doc.fontSize(10).font('Helvetica').text('CloudShop E-Commerce Platform', 50, 80);
            doc.text('Email: support@cloudshop.com', 50, 95);
            doc.text('Phone: +1-800-CLOUDSHOP', 50, 110);

            // Invoice details
            doc.fontSize(10)
                .text(`Invoice #: ${order.id}`, 350, 50)
                .text(`Date: ${new Date(order.created_at).toLocaleDateString()}`, 350, 65)
                .text(`Status: ${order.order_status}`, 350, 80);

            // Customer details
            doc.fontSize(12).font('Helvetica-Bold').text('BILL TO:', 50, 150);
            doc.fontSize(10).font('Helvetica')
                .text(user.full_name || user.username, 50, 170)
                .text(user.email, 50, 185)
                .text(order.shipping_address || 'Address not provided', 50, 200);

            // Order items table header
            const tableTop = 250;
            doc.fontSize(10).font('Helvetica-Bold')
                .text('Item', 50, tableTop)
                .text('Qty', 250, tableTop)
                .text('Unit Price', 300, tableTop)
                .text('Total', 400, tableTop);

            // Horizontal line
            doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

            // Order items
            let yPosition = tableTop + 30;
            let itemTotal = 0;

            orderItems.forEach((item, index) => {
                const lineTotal = item.price * item.quantity;
                itemTotal += lineTotal;

                doc.fontSize(9).font('Helvetica')
                    .text(item.product_name || `Product #${item.product_id}`, 50, yPosition)
                    .text(item.quantity.toString(), 250, yPosition)
                    .text(`₹${item.price.toFixed(2)}`, 300, yPosition)
                    .text(`₹${lineTotal.toFixed(2)}`, 400, yPosition);

                yPosition += 20;
            });

            // Summary section
            const summaryY = yPosition + 20;
            doc.moveTo(50, summaryY).lineTo(550, summaryY).stroke();

            doc.fontSize(10).font('Helvetica-Bold')
                .text('Subtotal:', 350, summaryY + 10)
                .text(`₹${itemTotal.toFixed(2)}`, 450, summaryY + 10);

            doc.text('Tax (if applicable):', 350, summaryY + 30)
                .text('₹0.00', 450, summaryY + 30);

            doc.text('Shipping:', 350, summaryY + 50)
                .text('FREE', 450, summaryY + 50);

            // Total
            doc.fontSize(12).font('Helvetica-Bold')
                .text('Total Amount:', 350, summaryY + 80)
                .text(`₹${order.total_amount.toFixed(2)}`, 450, summaryY + 80);

            // Payment method
            doc.fontSize(10).font('Helvetica')
                .text(`Payment Method: ${order.payment_gateway || 'N/A'}`, 50, summaryY + 120)
                .text(`Payment Status: ${order.payment_status || 'N/A'}`, 50, summaryY + 140);

            // Terms and conditions
            doc.fontSize(9).font('Helvetica').text(
                'Thank you for your purchase! Terms and conditions apply. For support, contact support@cloudshop.com',
                50,
                summaryY + 180,
                { width: 500, align: 'center' }
            );

            // Footer
            doc.fontSize(8).text(
                `Generated on ${new Date().toLocaleString()}`,
                50,
                doc.page.height - 30,
                { align: 'center' }
            );

            doc.end();

            stream.on('finish', () => {
                resolve({
                    filename: invoiceFilename,
                    path: invoicePath,
                    url: `/invoices/${invoiceFilename}`
                });
            });

            stream.on('error', (err) => {
                reject(err);
            });

        } catch (error) {
            reject(error);
        }
    });
}

// Get invoice file
function getInvoiceFile(filename) {
    const filePath = path.join(invoiceDir, filename);
    if (fs.existsSync(filePath)) {
        return filePath;
    }
    return null;
}

// Delete invoice
function deleteInvoice(filename) {
    const filePath = path.join(invoiceDir, filename);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
    }
    return false;
}

module.exports = {
    generateInvoice,
    getInvoiceFile,
    deleteInvoice
};
