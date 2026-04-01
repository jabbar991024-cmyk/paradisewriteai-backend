const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const supabase = require('../db'); // Changed to import our new Supabase client

router.post('/signup', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Supabase Insert
        const { data, error } = await supabase
            .from('users')
            .insert([
                { name, email: email.toLowerCase(), password: hashedPassword }
            ])
            .select();

        if (error) {
            if (error.code === '23505') { // Postgres unique constraint error code
                return res.status(400).json({ error: 'Email already exists' });
            }
            console.error('Supabase error inserting user:', error);
            return res.status(500).json({ error: 'Error creating user' });
        }

        res.status(201).json({ message: 'User created successfully', userId: data[0].id });

    } catch (error) {
        console.error('Catch error in signup:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Supabase Select
        const { data: user, error } = await supabase
            .from('users')
            .select('*')
            .eq('email', email.toLowerCase())
            .single();

        if (error && error.code !== 'PGRST116') { // PGRST116 is "no rows returned"
            console.error('Supabase error fetching user:', error);
            return res.status(500).json({ error: 'Error logging in' });
        }

        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        res.status(200).json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email } });

    } catch (error) {
        console.error('Catch error in login:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
