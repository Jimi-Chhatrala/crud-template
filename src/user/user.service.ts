import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { Repository } from 'src/modules/repo/repository';
import { UUID } from 'crypto';

@Injectable()
export class UserService {
  repo: Repository;
  constructor() {
    this.repo = new Repository();
  }
  async create(userData: CreateUserDto) {
    const { name, age, gender, date_of_birth } = userData;
    const newUser = {
      name,
      age,
      gender,
      date_of_birth,
    };
    const data = { table: User, data: newUser };
    const result = await this.repo.funInsertRow(data);
    if (result) {
      return {
        success: true,
        message: 'User created',
      };
    }
  }

  async findAll(params) {
    const page = Number(params?.page) || 1;
    const limit = Number(params?.limit) || 5;
    const offset = (page - 1) * limit;

    const options = {
      offset,
      limit,
      table: User,
      attributes: [
        'id',
        'name',
        'age',
        'gender',
        'date_of_birth',
        'created_at',
      ],
    };

    const users = await this.repo.funGetTableWithCountWhereData(options);

    const totalRecords = users.count;
    const totalPages = Math.ceil(totalRecords / limit);

    return {
      success: true,
      message: 'User fetched successfully',
      data: users.rows,
      totalRecords: users.count,
      totalPages,
      currentPage: page,
    };
  }

  findOne(id: number) {
    return `This action returns a #${id} user`;
  }

  async update(id: UUID, userData: UpdateUserDto) {
    const { name, age, gender, date_of_birth } = userData;

    if (!id) {
      throw new Error('id param is missing');
    }

    const updatedUser = {
      name,
      age,
      gender,
      date_of_birth,
    };

    const data = { table: User, data: updatedUser, id };
    await this.repo.funUpdateRowById(data);

    return {
      success: true,
      message: 'User updated',
    };
  }

  async remove(id: number) {
    const data = {
      id,
      table: User,
    };

    await this.repo.funDeleteRowById(data);
    return {
      success: true,
      message: 'User deleted',
    };
  }

  async testConnection() {
    const result = await this.repo.funTestConnection();
    if (result) {
      return {
        success: true,
        message: 'Connected',
      };
    } else {
      return {
        success: false,
        message: 'Not connected',
      };
    }
  }
}
