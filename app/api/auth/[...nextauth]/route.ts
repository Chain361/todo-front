import { NextAuthOptions } from "next-auth";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { session } from "@/app/lib/session";
import { syncUserToBackend } from "@/app/lib/api/syncUser";

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!

const authOption: NextAuthOptions = {
    session: {
        strategy: 'jwt'
    },
    providers: [
        Google({
            clientId: GOOGLE_CLIENT_ID,
            clientSecret: GOOGLE_CLIENT_SECRET,
            authorization: {
                params: {
                    prompt: "consent",
                    access_type: "offline",
                    response_type: "code",
                    // Request permissions for profile info AND calendar events
                    scope: "openid email profile https://www.googleapis.com/auth/calendar.events"
                }
            }
        })
    ],
    callbacks: {
        async signIn({account, profile}) {
            if (!profile?.email) {
                throw new Error('No profile')
            }

            if (!account?.access_token) {
                throw new Error('No access token from Google')
            }

            console.log("[Auth SignIn] User profile:", profile)
            console.log("[Auth SignIn] Account:", account)
            
            // Sync user to backend API (actual sync happens in jwt callback)
            // This is just validation that we have required data
            return true;
        },
        session,
        async jwt({token, user, account, profile}) {
            // On first sign in, sync user to backend API and store user_id
            if (account && profile) {
                try {
                    const email = profile.email!;
                    const name = profile.name || 'Unknown';
                    const accessToken = account.access_token!;
                    const refreshToken = account.refresh_token; // Only available on first login

                    console.log("[Auth JWT] Syncing user to backend...")
                    const userId = await syncUserToBackend(
                        email,
                        name,
                        accessToken,
                        refreshToken
                    );

                    token.id = userId;
                    token.email = email;
                } catch (error) {
                    console.error("[Auth JWT] Failed to sync user:", error)
                    throw new Error(`Authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
                }
            }
            return token
        }
    }
}

const handler = NextAuth(authOption)
export { handler as GET, handler as POST}