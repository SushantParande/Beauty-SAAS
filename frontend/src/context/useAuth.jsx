import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // 1. Initial Load: Check for saved session
    useEffect(() => {
        const savedUser = localStorage.getItem('beauty_user');
        if (savedUser) {
            try {
                const parsedUser = JSON.parse(savedUser);
                setUser(parsedUser);
                
                // Set the default Authorization header for all future axios calls
                if (parsedUser.token) {
                    axios.defaults.headers.common['Authorization'] = `Bearer ${parsedUser.token}`;
                }
            } catch (e) {
                console.error("Session restore failed", e);
                localStorage.removeItem('beauty_user');
            }
        }
        setLoading(false);
    }, []);

    // 2. Login Logic
    const login = async (email, password) => {
        try {
            const response = await axios.post('http://localhost:5000/api/auth/login', { 
                email, 
                password 
            });

            // Flatten the structure: merge user details and token into one object
            const fullUserData = { 
                ...response.data.user, 
                token: response.data.token 
            };

            // Set global axios header so we don't have to do it manually in every component
            axios.defaults.headers.common['Authorization'] = `Bearer ${fullUserData.token}`;
            
            setUser(fullUserData);
            localStorage.setItem('beauty_user', JSON.stringify(fullUserData));
            
            return fullUserData;
        } catch (error) {
            // Log specific error for debugging
            console.error("Login failed:", error.response?.data?.message || error.message);
            throw error; 
        }
    };

    // 3. Update User (Profile/Shop changes)
    const updateUser = useCallback((updatedData) => {
        setUser((prev) => {
            const newUserState = { ...prev, ...updatedData };
            localStorage.setItem('beauty_user', JSON.stringify(newUserState));
            return newUserState;
        });
    }, []);

    // 4. Logout
    const logout = useCallback(() => {
        localStorage.removeItem('beauty_user');
        delete axios.defaults.headers.common['Authorization'];
        setUser(null);
    }, []);

    const value = {
        user,
        setUser,
        updateUser,
        login,
        logout,
        loading,
        isAuthenticated: !!user // Quick helper to check if logged in
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children} 
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};