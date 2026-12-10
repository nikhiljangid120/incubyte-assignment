import { Injectable } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

@Injectable()
export class AuthService {
  async register(_dto: RegisterDto): Promise<AuthResponse> {
    throw new Error('Not implemented');
  }

  async login(_dto: LoginDto): Promise<AuthResponse> {
    throw new Error('Not implemented');
  }
}
