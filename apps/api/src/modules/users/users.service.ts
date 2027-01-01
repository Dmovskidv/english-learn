import { InjectRepository } from '@nestjs/typeorm';
import { ConflictException, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/db.util';
import { User } from './user.entity';

export interface CreateUserInput {
  email: string;
  password: string;
  name: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOne({ where: { email: email.trim().toLowerCase() } });
  }

  findById(id: string): Promise<User | null> {
    return this.users.findOne({ where: { id } });
  }

  async createUser(input: CreateUserInput): Promise<User> {
    const user = this.users.create({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      name: input.name.trim(),
    });
    try {
      return await this.users.save(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        // Concurrent registration raced past findByEmail: the unique index UQ_users_email won.
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async updateLanguage(userId: string, language: string): Promise<User | null> {
    const user = await this.users.preload({ id: userId, language });
    return user ? this.users.save(user) : null;
  }
}
