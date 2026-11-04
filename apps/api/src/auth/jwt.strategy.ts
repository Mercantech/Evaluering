import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';
import { AuthService } from './auth.service';
import { MercantecJwtPayload } from './mercantec-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    const issuer =
      process.env.AUTH_ISSUER?.trim() || 'https://auth.mercantec.tech';
    const audience =
      process.env.AUTH_AUDIENCE?.trim() || 'mercantec-apps';
    const jwksUri =
      process.env.JWKS_URI?.trim() ||
      `${issuer.replace(/\/$/, '')}/.well-known/jwks.json`;

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      audience,
      issuer,
      algorithms: ['RS256'],
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
        jwksUri,
      }),
    });
  }

  async validate(payload: MercantecJwtPayload) {
    const teacher = await this.authService.ensureFromClaims(payload);
    return {
      id: teacher.id,
      email: teacher.email,
      name: teacher.name,
      authSub: teacher.externalId,
    };
  }
}
