import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards, Request, Get, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: Record<string, string>) {
    return this.authService.register(body.email, body.password);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() body: Record<string, string>) {
    return this.authService.login(body.email, body.password);
  }

  @UseGuards(AuthGuard('jwt'))
  @Post('complete-profile')
  async completeProfile(
    @Request() req,
    @Body() body: { username: string; avatar: string; gender: string }
  ) {
    return this.authService.completeProfile(req.user.id, body.username, body.avatar, body.gender);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('profile')
  async getProfile(@Request() req) {
    return this.authService.getProfile(req.user.id);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('users/search')
  async searchUsers(@Request() req, @Query('q') q: string) {
    return this.authService.searchUsers(q || "", req.user.id);
  }
}
