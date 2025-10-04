import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@prisma/client";
import type { Auth } from "better-auth";

const prisma = new PrismaClient();

export const auth: Auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "sqlite",
    }),
    emailAndPassword: { 
        enabled: true, 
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
            clientId: process.env.GITHUB_CLIENT_ID as string, 
            clientSecret: process.env.GITHUB_CLIENT_SECRET as string, 
        }, 
    },
});