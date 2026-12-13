import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ADMIN_COOKIE, CUSTOMER_COOKIE, DRIVER_COOKIE } from './session.service';
import { isOriginAllowed } from '../common/origin';

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
    const cookie = req.headers.cookie ?? '';
    if (
      !cookie.includes(`${ADMIN_COOKIE}=`) &&
      !cookie.includes(`${DRIVER_COOKIE}=`) &&
      !cookie.includes(`${CUSTOMER_COOKIE}=`)
    ) {
      return true;
    }

    const origin = req.headers.origin as string | undefined;
    if (
      !origin ||
      !isOriginAllowed(origin, {
        rawAllowed: this.config.get<string>('WEB_ORIGINS'),
        nodeEnv: this.config.get<string>('NODE_ENV'),
        allowVercelPreviews: this.config.get<string>('ALLOW_VERCEL_PREVIEWS'),
      })
    ) {
      throw new ForbiddenException('Request origin is not allowed.');
    }
    return true;
  }
}
