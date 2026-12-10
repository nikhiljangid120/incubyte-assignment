import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { vi, type Mock } from 'vitest';
import { AuthService } from './auth.service';
import { User, UserRole } from './entities/user.entity';

describe('AuthService', () => {
  let service: AuthService;
  let mockUserRepo: {
    findOne: Mock;
    create: Mock;
    save: Mock;
  };
  let mockJwtService: {
    signAsync: Mock;
  };

  beforeEach(async () => {
    mockUserRepo = {
      findOne: vi.fn(),
      create: vi.fn((data) => ({ id: 'user-1', ...data })),
      save: vi.fn(async (user) => user),
    };
    mockJwtService = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('hashes password, saves user, and returns accessToken without passwordHash', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      const result = await service.register({
        name: 'Nikhil',
        email: 'nikhil@example.com',
        password: 'password123',
      });

      expect(mockUserRepo.findOne).toHaveBeenCalledWith({
        where: { email: 'nikhil@example.com' },
      });
      expect(mockUserRepo.save).toHaveBeenCalled();
      const savedArg = mockUserRepo.save.mock.calls[0][0];
      expect(savedArg.passwordHash).toBeDefined();
      expect(savedArg.passwordHash).not.toBe('password123');
      expect(result).toEqual({
        accessToken: 'signed-jwt-token',
        user: {
          id: 'user-1',
          name: 'Nikhil',
          email: 'nikhil@example.com',
          role: UserRole.USER,
        },
      });
    });

    it('throws ConflictException when email already exists', async () => {
      mockUserRepo.findOne.mockResolvedValue({
        id: 'existing',
        email: 'nikhil@example.com',
      });

      await expect(
        service.register({
          name: 'Nikhil',
          email: 'nikhil@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns accessToken and user when credentials are valid', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      mockUserRepo.findOne.mockResolvedValue({
        id: 'user-1',
        name: 'Nikhil',
        email: 'nikhil@example.com',
        passwordHash,
        role: UserRole.USER,
      });

      const result = await service.login({
        email: 'nikhil@example.com',
        password: 'password123',
      });

      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.user.email).toBe('nikhil@example.com');
    });

    it('throws UnauthorizedException when user is not found', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'missing@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when password is incorrect', async () => {
      const passwordHash = await bcrypt.hash('correct-pass', 10);
      mockUserRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'nikhil@example.com',
        passwordHash,
        role: UserRole.USER,
      });

      await expect(
        service.login({
          email: 'nikhil@example.com',
          password: 'wrong-pass',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
