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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { MediaService } from './media.service';
import { CreateMediaDto } from './dto/create-media.dto';
import { CreateMediaBase64Dto } from './dto/create-media-base64.dto';
import { UpdateMediaDto } from './dto/update-media.dto';

@ApiTags('Media')
@Controller('media')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth('JWT-auth')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Fazer upload e criar um novo media' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Media criado com sucesso',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(process.cwd(), 'uploads'),
        filename: (req, file, callback) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          const filename = `${file.fieldname}-${uniqueSuffix}${ext}`;
          callback(null, filename);
        },
      }),
      fileFilter: (req, file, callback) => {
        const imageMimes = [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/avif',
          'image/webp',
        ];

        const otherMimes = ['video/mp4', 'application/pdf'];

        const allowedMimes = [...imageMimes, ...otherMimes];

        if (allowedMimes.includes(file.mimetype)) {
          callback(null, true);
        } else {
          callback(
            new BadRequestException('Tipo de arquivo não permitido'),
            false,
          );
        }
      },
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
    }),
  )
  async create(
    @UploadedFile() file: any,
    @Body() createMediaDto: CreateMediaDto,
  ) {
    if (!file) {
      throw new BadRequestException('Arquivo é obrigatório');
    }

    return this.mediaService.create(createMediaDto, file);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Listar todos os media' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Lista de media' })
  findAll() {
    return this.mediaService.findAll();
  }

  @Post('base64')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar media usando Base64' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Media criado com sucesso usando Base64',
  })
  async createFromBase64(@Body() createMediaBase64Dto: CreateMediaBase64Dto) {
    return this.mediaService.createFromBase64(createMediaBase64Dto);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Buscar media por ID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Media encontrado' })
  findOne(@Param('id') id: string) {
    return this.mediaService.findOne(+id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Atualizar media' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Media atualizado com sucesso',
  })
  update(@Param('id') id: string, @Body() updateMediaDto: UpdateMediaDto) {
    return this.mediaService.update(+id, updateMediaDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deletar media' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Media deletado com sucesso',
  })
  remove(@Param('id') id: string) {
    return this.mediaService.remove(+id);
  }
}
