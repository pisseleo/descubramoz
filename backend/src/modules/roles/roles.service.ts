import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Role } from '../../entities/role.entity';
import { User } from '../../entities/user.entity';
import { Permission } from '../../entities/permission.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto';
import { AssignRoleToUserDto } from './dto/assign-role-to-user.dto';
import { RemoveRoleFromUserDto } from './dto/remove-role-from-user.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private rolePermissionRepository: Repository<RolePermission>,
  ) {}

  async create(createRoleDto: CreateRoleDto): Promise<Role> {
    const newRole = new Role();
    newRole.type = createRoleDto.type;
    newRole.designation = createRoleDto.designation || '';

    return await this.roleRepository.save(newRole);
  }

  async findAll(): Promise<Role[]> {
    return await this.roleRepository.find({
      where: { deleted_at: IsNull() },
      order: { type: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!role) {
      throw new NotFoundException(`Role com ID ${id} não encontrado`);
    }

    return role;
  }

  async update(id: number, updateRoleDto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOne(id);
    Object.assign(role, updateRoleDto);
    return await this.roleRepository.save(role);
  }

  async remove(id: number): Promise<void> {
    const role = await this.findOne(id);
    role.deleted_at = new Date();
    await this.roleRepository.save(role);
  }

  
  async assignRoleToUser(assignRoleDto: AssignRoleToUserDto, currentUser: User): Promise<User> {
    const { userId, roleId } = assignRoleDto;

    // Verificar se o usuário existe
    const user = await this.userRepository.findOne({
      where: { id: userId, deleted_at: IsNull() },
      relations: ['role'],
    });
    if (!user) {
      throw new NotFoundException(`Usuário com ID ${userId} não encontrado`);
    }

    // Verificar se o role existe
    const role = await this.findOne(roleId);

    // Verificar se o usuário já possui este role
    if (user.role_id === roleId) {
      throw new BadRequestException('Usuário já possui este role');
    }

    // Atribuir o role ao usuário
    user.role_id = roleId;
    user.updated_at = new Date();

    return await this.userRepository.save(user);
  }

  async removeRoleFromUser(removeRoleDto: RemoveRoleFromUserDto): Promise<User> {
    const { userId, roleId } = removeRoleDto;

    const user = await this.userRepository.findOne({
      where: { id: userId, deleted_at: IsNull() },
      relations: ['role'],
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${userId} não encontrado`);
    }

    if (user.role_id !== roleId) {
      throw new NotFoundException('Usuário não possui este role');
    }

    // Remover o role do usuário
    user.role_id = null;
    user.updated_at = new Date();

    return await this.userRepository.save(user);
  }

  async getUserRoles(userId: number): Promise<{ user: User; role: Role | null }> {
    const user = await this.userRepository.findOne({
      where: { id: userId, deleted_at: IsNull() },
      relations: ['role'],
    });

    if (!user) {
      throw new NotFoundException(`Usuário com ID ${userId} não encontrado`);
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        user_type: user.user_type,
        role_id: user.role_id,
        created_at: user.created_at,
        updated_at: user.updated_at,
      } as User,
      role: user.role || null,
    };
  }

  async getRoleUsers(roleId: number): Promise<User[]> {
    // Verificar se o role existe
    await this.findOne(roleId);

    return await this.userRepository.find({
      where: { role_id: roleId, deleted_at: IsNull() },
      relations: ['role'],
      order: { name: 'ASC' },
    });
  }

  async updateRolePermissions(roleId: number, updateRolePermissionsDto: UpdateRolePermissionsDto, currentUser: User): Promise<{ message: string }> {
    const { permissions } = updateRolePermissionsDto;

    // Verificar se o role existe
    const role = await this.findOne(roleId);

    // Verificar se todas as permissões existem
    const permissionEntities = await this.permissionRepository.find({
      where: permissions.map(id => ({ id, deleted_at: IsNull() })),
    });

    if (permissionEntities.length !== permissions.length) {
      const foundIds = permissionEntities.map(p => p.id);
      const missingIds = permissions.filter(id => !foundIds.includes(id));
      throw new BadRequestException(`Permissões não encontradas: ${missingIds.join(', ')}`);
    }

    // Remover todas as permissões antigas do role
    await this.rolePermissionRepository.delete({ role_id: roleId });

    // Adicionar as novas permissões
    const newRolePermissions = permissions.map(permissionId => 
      this.rolePermissionRepository.create({
        role_id: roleId,
        permission_id: permissionId,
        created_by: currentUser.id,
      })
    );

    await this.rolePermissionRepository.save(newRolePermissions);

    return { message: 'A operação ocorreu com sucesso! As permissões atualizadas com sucesso!' };
  }
}