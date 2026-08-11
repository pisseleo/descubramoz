import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { WalletFeesService } from './wallet-fees.service';
import { CreateWalletFeeSettingDto } from './dto/create-wallet-fee-setting.dto';
import { UpdateWalletFeeSettingDto } from './dto/update-wallet-fee-setting.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { User, UserType } from '../../entities/user.entity';
import { GetUser } from '../auth/decorators/get-user.decorator';

@ApiTags('Wallet Fees')
@Controller('wallet-fees')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth('JWT-auth')
export class WalletFeesController {
  constructor(private readonly walletFeesService: WalletFeesService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create wallet fee setting (admin/superadmin)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Wallet fee setting created' })
  create(@Body() dto: CreateWalletFeeSettingDto, @GetUser() user: User) {
    return this.walletFeesService.create(dto, user?.id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update wallet fee setting by id (admin/superadmin)' })
  @ApiParam({ name: 'id', type: 'number' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Wallet fee setting updated' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateWalletFeeSettingDto, @GetUser() user: User) {
    return this.walletFeesService.update(id, dto, user?.id);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List all wallet fee settings (any authenticated user)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Wallet fee settings list' })
  findAll() {
    return this.walletFeesService.findAll();
  }

  @Get(':identifier')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get wallet fee setting by id or payment method (any authenticated user)' })
  @ApiParam({ name: 'identifier', description: 'Numeric id or payment method (e.g., mpesa)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Wallet fee setting' })
  findOne(@Param('identifier') identifier: string) {
    return this.walletFeesService.findByIdentifier(identifier);
  }
}

