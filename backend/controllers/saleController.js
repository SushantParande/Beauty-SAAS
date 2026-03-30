const db = require('../config/db');

exports.createSale = async (req, res) => {
    const { 
        customer_name, 
        phone, 
        subtotal, 
        tax_percent, 
        total_amount, 
        items, 
        payment_mode 
    } = req.body;

    const shopId = req.user.shop_id; // From JWT
    const userId = req.user.id;      // From JWT (The staff/admin making the sale)
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        // 1. Generate a unique Invoice Number
        // Format: INV-ShopID-Timestamp
        const invoiceNumber = `INV-${shopId}-${Date.now()}`;

        // 2. Insert into sales table
        const [saleResult] = await connection.query(
            `INSERT INTO sales (
                shop_id, 
                user_id, 
                invoice_number, 
                customer_name, 
                customer_phone, 
                subtotal, 
                tax_percent, 
                total_amount, 
                payment_mode
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                shopId, 
                userId, 
                invoiceNumber, 
                customer_name || 'Walking Customer', 
                phone || null, 
                subtotal || 0, 
                tax_percent || 0, 
                total_amount || 0, 
                payment_mode || 'Cash'
            ]
        );

        const saleId = saleResult.insertId;

        // 3. Insert items and update stock
        for (let item of items) {
            // SECURITY CHECK: Verify product belongs to this shop and has enough stock
            const [productCheck] = await connection.query(
                'SELECT id, stock_quantity FROM products WHERE id = ? AND shop_id = ?',
                [item.product_id, shopId]
            );

            if (productCheck.length === 0) {
                throw new Error(`Product ID ${item.product_id} not found in your shop.`);
            }

            if (productCheck[0].stock_quantity < item.quantity) {
                throw new Error(`Insufficient stock for product: ${item.name || item.product_id}`);
            }

            // A. Insert into sale_items
            await connection.query(
                `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)`,
                [saleId, item.product_id, item.quantity, item.price]
            );

            // B. Deduct stock from products table
            await connection.query(
                `UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND shop_id = ?`,
                [item.quantity, item.product_id, shopId]
            );
        }

        await connection.commit();
        res.status(201).json({ 
            success: true,
            message: "Sale completed successfully", 
            saleId,
            invoiceNumber 
        });

    } catch (error) {
        await connection.rollback();
        console.error("Sale Transaction Error:", error.message);
        res.status(400).json({ error: error.message });
    } finally {
        connection.release();
    }
};