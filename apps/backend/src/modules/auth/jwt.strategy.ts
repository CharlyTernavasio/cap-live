import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Inject } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? 'cap-jwt-super-secret-2026-change-in-production',
    });
  }

  async validate(payload: any) {
    const [user] = await this.db`
      SELECT id, email, name, role, organization_id
      FROM users WHERE id = ${payload.sub} AND active = true
      LIMIT 1
    `;
    if (!user) throw new UnauthorizedException();
    return user;
  }
}
