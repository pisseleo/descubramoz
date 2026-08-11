import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { ProvincesService } from './provinces.service';
import { CreateProvinceDto } from './dto/create-province.dto';
import { UpdateProvinceDto } from './dto/update-province.dto';
import { DistrictsService } from '../districts/districts.service';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { UserType } from '../../entities/user.entity';

@ApiTags('Provinces')
@Controller('provinces')
export class ProvincesController {
  constructor(
    private readonly provincesService: ProvincesService,
    private readonly districtsService: DistrictsService,
  ) {}

  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar uma nova província' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Província criada com sucesso',
  })
  create(@Body() createProvinceDto: CreateProvinceDto) {
    return this.provincesService.create(createProvinceDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar todas as províncias' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de províncias' })
  findAll() {
    return this.provincesService.findAll();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar província por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Província encontrada' })
  findOne(@Param('id') id: string) {
    return this.provincesService.findOne(+id);
  }

  @Get(':id/districts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar distritos por província ID' })
  @ApiParam({ name: 'id', description: 'ID da província', type: 'number' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de distritos da província' })
  findDistrictsByProvince(@Param('id') id: string) {
    return this.districtsService.findByProvince(+id);
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Atualizar província' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Província atualizada com sucesso',
  })
  update(
    @Param('id') id: string,
    @Body() updateProvinceDto: UpdateProvinceDto,
  ) {
    return this.provincesService.update(+id, updateProvinceDto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(UserType.ADMIN, UserType.SUPERADMIN)
  @ApiBearerAuth('JWT-auth')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar província' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Província deletada com sucesso',
  })
  remove(@Param('id') id: string) {
    return this.provincesService.remove(+id);
  }
}
