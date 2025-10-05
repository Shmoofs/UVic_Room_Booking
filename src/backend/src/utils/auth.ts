import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "sqlite",
    }),
    emailAndPassword: { 
        enabled: true,
        requireEmailVerification: false, // Set to true if you want email verification
    },
    user: {
        additionalFields: {
            role: {
                type: "string",
                defaultValue: "STAFF",
            },
        },
    },
    socialProviders: { 
        github: { 
            clientId: process.env.GITHUB_CLIENT_ID || "", 
            clientSecret: process.env.GITHUB_CLIENT_SECRET || "", 
        }, 
    },
    secret: process.env.BETTER_AUTH_SECRET || "your-secret-key-change-in-production",
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
    trustedOrigins: ["http://localhost:3000"], // Frontend URL
});
