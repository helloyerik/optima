import { NextResponse } from 'next/server'
// The client you created from the Server-Side Auth instructions
import { createClient } from '@/lib/supabase/server'

/**
 * Validates that a redirect path is safe (relative path only, no protocol injection).
 * Prevents open redirect attacks by ensuring the path:
 * - Starts with a single forward slash
 * - Does not start with // (protocol-relative URL)
 * - Does not contain protocol schemes
 */
function getSafeRedirectPath(path: string | null): string {
    const defaultPath = '/'

    if (!path) return defaultPath

    // Must start with / but not // (protocol-relative URL)
    if (!path.startsWith('/') || path.startsWith('//')) {
        return defaultPath
    }

    // Block any protocol schemes (javascript:, data:, etc.)
    if (/^\/.*:/i.test(path)) {
        return defaultPath
    }

    return path
}

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    // Safely validate the redirect path to prevent open redirect attacks
    const next = getSafeRedirectPath(searchParams.get('next'))

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            const forwardedHost = request.headers.get('x-forwarded-host') // original origin before load balancer
            const isLocalEnv = process.env.NODE_ENV === 'development'
            if (isLocalEnv) {
                // we can be sure that there is no load balancer in between, so no need to watch for X-Forwarded-Host
                return NextResponse.redirect(`${origin}${next}`)
            } else if (forwardedHost) {
                return NextResponse.redirect(`https://${forwardedHost}${next}`)
            } else {
                return NextResponse.redirect(`${origin}${next}`)
            }
        }
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
