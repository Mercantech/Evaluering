import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MercantecJwtPayload } from './mercantec-jwt';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureFromClaims(payload: MercantecJwtPayload) {
    const authSub = payload.sub?.trim();
    if (!authSub) {
      throw new UnauthorizedException('JWT mangler sub');
    }

    const email =
      (payload.email?.trim().toLowerCase() ||
        `${authSub}@users.auth.mercantec.tech`) as string;
    const name =
      payload.name?.trim() ||
      payload.email?.split('@')[0] ||
      'Underviser';

    const existing = await this.prisma.teacher.findUnique({
      where: { externalId: authSub },
    });

    if (existing) {
      if (existing.email !== email || existing.name !== name) {
        return this.prisma.teacher.update({
          where: { id: existing.id },
          data: { email, name },
        });
      }
      return existing;
    }

    // Genbrug lokal række hvis e-mail allerede findes (migration fra password-login)
    const byEmail = await this.prisma.teacher.findUnique({
      where: { email },
    });
    if (byEmail && !byEmail.externalId) {
      return this.prisma.teacher.update({
        where: { id: byEmail.id },
        data: { externalId: authSub, name },
      });
    }

    return this.prisma.teacher.create({
      data: {
        email,
        name,
        externalId: authSub,
        passwordHash: null,
      },
    });
  }

  async me(teacherId: string) {
    return this.prisma.teacher.findUnique({
      where: { id: teacherId },
      select: {
        id: true,
        email: true,
        name: true,
        externalId: true,
        createdAt: true,
      },
    });
  }
}
