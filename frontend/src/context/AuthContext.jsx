import React, {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import {
    loginUser,
    logoutUser,
    getCurrentUser
} from "../services/api";


// ============================================================
// AUTH CONTEXT
// ============================================================

const AuthContext = createContext(null);


// ============================================================
// AUTH PROVIDER
// ============================================================

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);


    // ========================================================
    // RESTORE EXISTING SESSION
    // ========================================================

    useEffect(() => {

        let mounted = true;


        const checkAuthentication = async () => {

            try {

                setLoading(true);


                const data =
                    await getCurrentUser();


                /*
                 * Expected response:
                 *
                 * {
                 *     success: true,
                 *     authenticated: true,
                 *     user: {
                 *         id,
                 *         name,
                 *         email,
                 *         role,
                 *         company_id,
                 *         phone,
                 *         status
                 *     }
                 * }
                 */


                if (
                    mounted &&
                    data?.success === true &&
                    data?.authenticated === true &&
                    data?.user
                ) {

                    setUser(data.user);

                } else if (mounted) {

                    setUser(null);

                }

            } catch (error) {

                console.error(
                    "Authentication check failed:",
                    error
                );


                if (mounted) {

                    setUser(null);

                }

            } finally {

                if (mounted) {

                    setLoading(false);

                }

            }

        };


        checkAuthentication();


        return () => {

            mounted = false;

        };

    }, []);


    // ========================================================
    // LOGIN
    // ========================================================

    const login = async (
        email,
        password
    ) => {

        try {

            const data =
                await loginUser(
                    email,
                    password
                );


            /*
             * Login must return:
             *
             * success: true
             * user: {...}
             */


            if (
                !data?.success ||
                !data?.user
            ) {

                throw new Error(
                    data?.message ||
                    "Invalid email or password."
                );

            }


            /*
             * Immediately update authentication
             * state after successful login.
             */

            setUser(data.user);


            return data;

        } catch (error) {

            console.error(
                "Login error:",
                error
            );


            throw error;

        }

    };


    // ========================================================
    // LOGOUT
    // ========================================================

    const logout = async () => {

        try {

            /*
             * Tell backend to destroy
             * the PHP session.
             */

            await logoutUser();

        } catch (error) {

            /*
             * Even if backend logout fails,
             * frontend authentication must be
             * cleared.
             */

            console.error(
                "Logout API error:",
                error
            );

        } finally {

            /*
             * VERY IMPORTANT
             *
             * Always remove authenticated
             * user from React state.
             */

            setUser(null);

        }

    };


    // ========================================================
    // ROLE CHECK
    // ========================================================

    const hasRole = (roles) => {

        if (!user) {

            return false;

        }


        const roleList =
            Array.isArray(roles)
                ? roles
                : [roles];


        const currentRole = String(user.role || "").toLowerCase();
        return roleList.map(role => String(role).toLowerCase()).includes(currentRole);

    };


    // ========================================================
    // COMPANY CHECK
    // ========================================================

    const hasCompany = () => {

        if (!user) {

            return false;

        }


        return (
            user.company_id !== null &&
            user.company_id !== undefined &&
            user.company_id !== ""
        );

    };


    // ========================================================
    // COMPANY ID
    // ========================================================

    const companyId =
        user?.company_id ??
        null;


    // ========================================================
    // ROLE FLAGS
    // ========================================================

    const isAdmin =
        String(user?.role || "").toLowerCase() === "admin";


    const isManager =
        String(user?.role || "").toLowerCase() === "manager";


    const isAccountant =
        String(user?.role || "").toLowerCase() === "accountant";


    const isDriver =
        String(user?.role || "").toLowerCase() === "driver";


    // ========================================================
    // COMPANY OWNER
    // ========================================================

    /*
     * Current architecture:
     *
     * admin + company_id
     *
     * = Company Owner
     */

    const isCompanyOwner =
        String(user?.role || "").toLowerCase() === "admin" &&
        hasCompany();


    // ========================================================
    // PLATFORM ADMIN
    // ========================================================

    /*
     * Platform admin:
     *
     * role = admin
     * company_id = null
     *
     * This user manages ContractorOS itself.
     */

    const isPlatformAdmin =
        String(user?.role || "").toLowerCase() === "admin" &&
        !hasCompany();


    // ========================================================
    // AUTHENTICATION STATUS
    // ========================================================

    const isAuthenticated =
        !!user;


    // ========================================================
    // CONTEXT VALUE
    // ========================================================

    const authValue = {

        // ----------------------------------------------------
        // USER
        // ----------------------------------------------------

        user,


        // ----------------------------------------------------
        // AUTH STATE
        // ----------------------------------------------------

        loading,

        isAuthenticated,


        // ----------------------------------------------------
        // AUTH ACTIONS
        // ----------------------------------------------------

        login,

        logout,


        // ----------------------------------------------------
        // ROLE
        // ----------------------------------------------------

        hasRole,

        isAdmin,

        isManager,

        isAccountant,

        isDriver,


        // ----------------------------------------------------
        // COMPANY / OWNER
        // ----------------------------------------------------

        hasCompany,

        companyId,

        isCompanyOwner,

        isPlatformAdmin

    };


    return (

        <AuthContext.Provider
            value={authValue}
        >

            {children}

        </AuthContext.Provider>

    );

};


// ============================================================
// USE AUTH HOOK
// ============================================================

export const useAuth = () => {

    const context =
        useContext(AuthContext);


    if (!context) {

        throw new Error(
            "useAuth must be used inside AuthProvider. " +
            "Make sure the component is wrapped with <AuthProvider>."
        );

    }


    return context;

};