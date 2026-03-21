import { Injectable, UnauthorizedException, InternalServerErrorException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(email: string, pass: string) {
    if (!email || !pass) throw new UnauthorizedException('Email and password required');

    const formatEmail = email.toLowerCase().trim();
    
    // Check if user exists
    const existing = await this.prisma.user.findUnique({ where: { email: formatEmail } });
    if (existing) {
      throw new ConflictException('User already exists');
    }

    const referenceId = crypto.randomUUID(); // Unique per user securely
    const hashedPassword = await bcrypt.hash(pass, 10);

    const apiKey = process.env.GAMESHIFT_API_KEY;
    if (!apiKey) {
      throw new InternalServerErrorException('GAMESHIFT_API_KEY missing');
    }

    try {
      // Connect to GameShift to provision wallet
      const gsResponse = await fetch('https://api.gameshift.dev/nx/users', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({ referenceId, email: formatEmail }),
      });

      const gsData = await gsResponse.json();

      if (!gsResponse.ok) {
        throw new Error(gsData.message || 'GameShift Error');
      }

      // Save user to our local DB
      const user = await this.prisma.user.create({
        data: {
          email: formatEmail,
          password: hashedPassword,
          referenceId,
          wallet: gsData.address,
        },
      });

      // Create JWT
      const payload = { sub: user.id, email: user.email, wallet: user.wallet };
      const access_token = await this.jwtService.signAsync(payload);

      return {
        user: { id: user.id, email: user.email, wallet: user.wallet, referenceId: user.referenceId },
        gameshift: gsData,
        access_token,
      };
    } catch (e: any) {
      throw new InternalServerErrorException(e.message);
    }
  }

  async login(email: string, pass: string) {
    if (!email || !pass) throw new UnauthorizedException('KOs');

    const formatEmail = email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email: formatEmail } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(pass, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email, wallet: user.wallet };
    const access_token = await this.jwtService.signAsync(payload);

    return {
      user: { id: user.id, email: user.email, wallet: user.wallet, referenceId: user.referenceId, username: user.username, avatar: user.avatar, gender: user.gender },
      access_token,
    };
  }

  async completeProfile(userId: string, username: string, avatar: string, gender: string) {
    const existing = await this.prisma.user.findUnique({ where: { username } });
    if (existing && existing.id !== userId) {
      throw new ConflictException('Username is already taken');
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { username, avatar, gender },
    });

    return {
      user: {
        id: updated.id, email: updated.email, wallet: updated.wallet, referenceId: updated.referenceId,
        username: updated.username, avatar: updated.avatar, gender: updated.gender
      }
    };
  }
}
