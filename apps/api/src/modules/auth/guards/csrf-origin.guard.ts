import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Defense-in-depth CSRF check for the cookie-authenticated endpoints
 * (POST /auth/refresh, POST /auth/logout).
 *
 * In production the refresh cookie is SameSite=None; Secure (the API and
 * the frontend live on different sites), so a malicious website can make
 * the victim's browser send cross-site POSTs with the cookie attached.
 * CORS only blocks reading the response, not the request itself — and a
 * cross-site check via `Sec-Fetch-Site` would even reject the legitimate
 * frontend (it is itself cross-site relative to the API), so it must not
 * be used as a rejection signal here.
 *
 * Instead: browsers always attach `Origin` to POST requests and cross-site
 * JavaScript cannot forge it (it is a forbidden header name). The same
 * allowlist as CORS (FRONTEND_ORIGIN) is therefore the single source of
 * truth:
 *  - no `Origin` (curl, e2e tests, native clients) -> allowed
 *  - `Origin` in the allowlist                     -> allowed
 *  - anything else (including `Origin: null`)      -> 403
 */
@Injectable()
export class CsrfOriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const origin: string | undefined = request.headers['origin'];
    if (!origin) {
      return true; // Non-browser client; nothing can be forced cross-site here.
    }
    const allowed = this.config.get<string[]>('FRONTEND_ORIGIN') ?? [];
    if (!allowed.includes(origin.replace(/\/+$/, ''))) {
      throw new ForbiddenException('Origin is not allowed');
    }
    return true;
  }
}
