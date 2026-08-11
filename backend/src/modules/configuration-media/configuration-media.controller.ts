import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Body,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { ConfigurationMediaService } from './configuration-media.service';
import { ConfigurationMediaResponseDto } from './dto/configuration-media-response.dto';
import { UploadMediaDto } from './dto/upload-media.dto';

@ApiTags('Configuration Media')
@Controller('configuration-media')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth('JWT-auth')
export class ConfigurationMediaController {
  constructor(
    private readonly configurationMediaService: ConfigurationMediaService,
  ) {}

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('media', {
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload de imagem para configuração' })
  @ApiBody({
    description: 'Dados do upload',
    schema: {
      type: 'object',
      required: ['configuration_type_id', 'media'],
      properties: {
        configuration_type_id: {
          type: 'number',
          example: 1,
          description: 'ID da configuração',
        },
        media: {
          type: 'string',
          format: 'binary',
          description: 'Arquivo de imagem',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Imagem enviada com sucesso',
    type: ConfigurationMediaResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Arquivo inválido ou configuração não encontrada',
  })
  async uploadMedia(
    @UploadedFile() file: Express.Multer.File,
    @Body('configuration_type_id') configurationTypeId: string,
  ) {
    if (!file) {
      throw new BadRequestException('Arquivo de mídia é obrigatório');
    }

    if (!configurationTypeId) {
      throw new BadRequestException('configuration_type_id é obrigatório');
    }

    const configId = parseInt(configurationTypeId, 10);
    if (isNaN(configId)) {
      throw new BadRequestException('configuration_type_id deve ser um número');
    }

    return this.configurationMediaService.uploadMedia(configId, file);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar todas as mídias de configuração' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lista de mídias',
    type: [ConfigurationMediaResponseDto],
  })
  findAll() {
    return this.configurationMediaService.findAll();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar mídia por ID' })
  @ApiParam({ name: 'id', description: 'ID da mídia', type: 'number' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Mídia encontrada',
    type: ConfigurationMediaResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Mídia não encontrada',
  })
  findOne(@Param('id') id: string) {
    return this.configurationMediaService.findOne(+id);
  }

  @Get('configuration/:configId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar mídia por ID de configuração' })
  @ApiParam({
    name: 'configId',
    description: 'ID da configuração',
    type: 'number',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Mídia encontrada',
    type: ConfigurationMediaResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Mídia não encontrada',
  })
  findByConfigurationId(@Param('configId') configId: string) {
    return this.configurationMediaService.findByConfigurationId(+configId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar mídia' })
  @ApiParam({ name: 'id', description: 'ID da mídia', type: 'number' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Mídia deletada com sucesso',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Mídia não encontrada',
  })
  remove(@Param('id') id: string) {
    return this.configurationMediaService.remove(+id);
  }
}

