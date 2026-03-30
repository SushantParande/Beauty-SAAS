const db = require('../config/db');

// Get settings for the currently logged-in shop
exports.getSettings = async (req, res) => {
    // Securely pull shopId from the token, not the URL
    const shopId = req.user.shop_id;

    try {
        // 1. Fetch Shop details
        const [shopRows] = await db.query('SELECT * FROM shops WHERE id = ?', [shopId]);
        
        // 2. Fetch Admin details for this shop
        const [adminRows] = await db.query(
            'SELECT full_name, email FROM users WHERE shop_id = ? AND role = "Admin" LIMIT 1', 
            [shopId]
        );

        if (shopRows.length === 0) {
            return res.status(404).json({ message: "Shop settings not found." });
        }

        res.status(200).json({ 
            shop: shopRows[0], 
            admin: adminRows[0] || null 
        });
    } catch (error) {
        console.error("Fetch Settings Error:", error);
        res.status(500).json({ message: "Error fetching settings", error: error.message });
    }
};

// Update shop details dynamically
exports.updateShop = async (req, res) => {
    const shopId = req.user.shop_id;
    const { 
        shop_name, 
        phone, 
        address, 
        invoice_note, 
        terms_conditions, 
        currency, 
        gst_number 
    } = req.body;

    try {
        const [result] = await db.query(
            `UPDATE shops SET 
                shop_name=?, 
                phone=?, 
                address=?, 
                invoice_note=?, 
                terms_conditions=?, 
                currency=?, 
                gst_number=? 
             WHERE id=?`,
            [
                shop_name, 
                phone || null, 
                address || null, 
                invoice_note || null, 
                terms_conditions || null, 
                currency || 'INR', 
                gst_number || null, 
                shopId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Update failed. Shop not found." });
        }

        res.status(200).json({ message: "Shop settings updated successfully" });
    } catch (error) {
        console.error("Update Shop Error:", error);
        res.status(500).json({ message: "Error updating shop", error: error.message });
    }
};

const bcrypt = require('bcryptjs');

exports.updateAdmin = async (req, res) => {
    const { full_name, password } = req.body;
    const userId = req.user.id; // From your auth middleware

    try {
        let query = 'UPDATE users SET full_name = ?';
        let params = [full_name];

        // Only update password if a new one was provided
        if (password && password.trim() !== "") {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password.trim(), salt);
            query += ', password_hash = ?';
            params.push(hashedPassword);
        }

        query += ' WHERE id = ?';
        params.push(userId);

        await db.execute(query, params);

        res.json({ success: true, message: "Admin profile updated" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};