import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Permission } from '../../entities/permission.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { Role } from '../../entities/role.entity';
import { User } from '../../entities/user.entity';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { AssignPermissionToRoleDto } from './dto/assign-permission-to-role.dto';
import { RemovePermissionFromRoleDto } from './dto/remove-permission-from-role.dto';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async create(createPermissionDto: CreatePermissionDto): Promise<Permission> {
    const permission = this.permissionRepository.create(createPermissionDto);
    return await this.permissionRepository.save(permission);
  }

  async findAll(): Promise<Permission[]> {
    return await this.permissionRepository.find({
      where: { deleted_at: IsNull() },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<Permission> {
    const permission = await this.permissionRepository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!permission) {
      throw new NotFoundException(`Permissão com ID ${id} não encontrada`);
    }

    return permission;
  }

  async update(id: number, updatePermissionDto: UpdatePermissionDto): Promise<Permission> {
    const permission = await this.findOne(id);
    Object.assign(permission, updatePermissionDto);
    return await this.permissionRepository.save(permission);
  }

  async remove(id: number): Promise<void> {
    const permission = await this.findOne(id);
    permission.deleted_at = new Date();
    await this.permissionRepository.save(permission);
  }

  // Métodos para gerenciar associações role-permission
  async assignPermissionToRole(assignPermissionDto: AssignPermissionToRoleDto, currentUser: User): Promise<RolePermission> {
    const { roleId, permissionId } = assignPermissionDto;

    // Verificar se o role existe
    const role = await this.roleRepository.findOne({
      where: { id: roleId, deleted_at: IsNull() },
    });
    if (!role) {
      throw new NotFoundException(`Role com ID ${roleId} não encontrado`);
    }

    // Verificar se a permission existe
    const permission = await this.findOne(permissionId);

    // Verificar se a associação já existe
    const existingAssociation = await this.rolePermissionRepository.findOne({
      where: { role_id: roleId, permission_id: permissionId },
    });
    if (existingAssociation) {
      throw new BadRequestException('Role já possui esta permission');
    }

    // Criar nova associação
    const rolePermission = this.rolePermissionRepository.create({
      role_id: roleId,
      permission_id: permissionId,
      created_by: currentUser.id,
    });

    return await this.rolePermissionRepository.save(rolePermission);
  }

  async removePermissionFromRole(removePermissionDto: RemovePermissionFromRoleDto): Promise<void> {
    const { roleId, permissionId } = removePermissionDto;

    const rolePermission = await this.rolePermissionRepository.findOne({
      where: { role_id: roleId, permission_id: permissionId },
    });

    if (!rolePermission) {
      throw new NotFoundException('Associação role-permission não encontrada');
    }

    await this.rolePermissionRepository.remove(rolePermission);
  }

  async getRolePermissions(roleId: number): Promise<RolePermission[]> {
    // Verificar se o role existe
    const role = await this.roleRepository.findOne({
      where: { id: roleId, deleted_at: IsNull() },
    });
    if (!role) {
      throw new NotFoundException(`Role com ID ${roleId} não encontrado`);
    }

    return await this.rolePermissionRepository.find({
      where: { role_id: roleId },
      relations: ['permission', 'role'],
    });
  }

  async getPermissionRoles(permissionId: number): Promise<RolePermission[]> {
    // Verificar se a permission existe
    await this.findOne(permissionId);

    return await this.rolePermissionRepository.find({
      where: { permission_id: permissionId },
      relations: ['role', 'permission'],
    });
  }
}