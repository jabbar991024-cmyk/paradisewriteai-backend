const express = require('express');
const router = express.Router();
const supabase = require('../db');

router.post('/users', async (req, res) => {
    const { password } = req.body;

    // Check if the provided admin password matches exactly what the user requested
    if (password !== 'keep99#@axn') {
        return res.status(401).json({ error: 'Unauthorized. Invalid admin password.' });
    }

    try {
        const { data: users, error } = await supabase
            .from('users')
            .select('id, name, email, created_at')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('error fetching users from supabase:', error);
            return res.status(500).json({ error: 'Error fetching users' });
        }

        res.status(200).json({ users });
    } catch (error) {
        console.error('catch error in admin:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
