const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// REGISTER: Create Shop + Admin User
exports.register = async (req, res) => {
    const { shop_name, full_name, email, password } = req.body;

    // 1. Basic validation
    if (!shop_name || !full_name || !email || !password) {
        return res.status(400).json({ message: "Please provide all required fields." });
    }

    const connection = await db.getConnection();
    
    try {
        await connection.beginTransaction();

        // 2. Check if user already exists BEFORE creating a shop
        const [existingUser] = await connection.execute(
            'SELECT id FROM users WHERE email = ?',
            [email.trim().toLowerCase()]
        );

        if (existingUser.length > 0) {
            await connection.rollback();
            return res.status(400).json({ message: "This email is already registered." });
        }

        // 3. Create the Shop
        const [shopResult] = await connection.execute(
            'INSERT INTO shops (shop_name, owner_email) VALUES (?, ?)',
            [shop_name.trim(), email.trim().toLowerCase()]
        );
        const shopId = shopResult.insertId;

        // 4. Hash Password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password.trim(), salt);

        // 5. Create the Admin User for that Shop
        await connection.execute(
            'INSERT INTO users (shop_id, full_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
            [shopId, full_name.trim(), email.trim().toLowerCase(), hashedPassword, 'Admin']
        );

        await connection.commit();
        res.status(201).json({ 
            success: true,
            message: "Registration successful! You can now login." 
        });

    } catch (err) {
        await connection.rollback();
        console.error("Registration Transaction Error:", err);
        res.status(500).json({ message: "Registration failed. Please try again later." });
    } finally {
        connection.release();
    }
};

// LOGIN: Verify User + Generate JWT
exports.login = async (req, res) => {
    const email = req.body.email ? req.body.email.trim().toLowerCase() : "";
    const password = req.body.password ? req.body.password.trim() : "";

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
    }

    try {
        // Query user and join with shop
        const [users] = await db.execute(
            `SELECT u.*, s.shop_name, s.logo_url 
             FROM users u 
             JOIN shops s ON u.shop_id = s.id 
             WHERE u.email = ?`, 
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const user = users[0];

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password_hash);
        
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        // Check for JWT Secret
        if (!process.env.JWT_SECRET) {
            console.error("FATAL: JWT_SECRET is not defined in environment variables.");
            return res.status(500).json({ message: "Internal server configuration error." });
        }

        // Generate Token
        const token = jwt.sign(
            { id: user.id, shop_id: user.shop_id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Final response object
        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                shopId: user.shop_id,
                shopName: user.shop_name,
                fullName: user.full_name,
                email: user.email,
                role: user.role,
                logoUrl: user.logo_url
            }
        });

    } catch (error) {
        console.error("Login Server Error:", error);
        res.status(500).json({ message: "An error occurred during login." });
    }
};