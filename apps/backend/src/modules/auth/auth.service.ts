import { Injectable, UnauthorizedException, Logger, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { DB_TOKEN } from '../../database/database.module';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(DB_TOKEN) private readonly db: any,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    this.logger.log(`Login attempt for: ${email}`);

    const [schema] = await this.db`
      SELECT current_schema(), current_user
    `;
    this.logger.log(`DB schema: ${JSON.stringify(schema)}`);

    const tables = await this.db`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'users'
      ) as exists
    `;
    this.logger.log(`Users table found: ${tables[0]?.exists}`);

    const [user] = await this.db`
      SELECT id, email, name, role, password_hash, active, allowed_verticals
      FROM users
      WHERE email = ${email} AND active = true
    `;

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const payload = {
      sub:               user.id,
      email:             user.email,
      role:              user.role,
      allowed_verticals: user.allowed_verticals ?? [],
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id:                user.id,
        email:             user.email,
        name:              user.name,
        role:              user.role,
        allowed_verticals: user.allowed_verticals ?? [],
      },
    };
  }

  async getMe(userId: string) {
    const [user] = await this.db`
      SELECT id, email, name, role, active, allowed_verticals
      FROM users WHERE id = ${userId}
    `;
    return user;
  }
}
