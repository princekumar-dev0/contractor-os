
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],

    // GitHub repository name
    base: "/contractor-os/",

    // Local development server
    server: {
        proxy: {
            "/backend": {
                target: "http://localhost/CONTRACTOROS",
                changeOrigin: true,
                secure: false,
            },
        },
    },
});
