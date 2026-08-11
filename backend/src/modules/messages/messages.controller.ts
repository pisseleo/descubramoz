import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { User } from '../../entities/user.entity';

@ApiTags('Messages')
@ApiBearerAuth('JWT-auth')
@UseGuards(AuthGuard('jwt'))
@Controller('messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @ApiOperation({ summary: 'Enviar uma mensagem para um provedor' })
  async createMessage(
    @GetUser() user: User,
    @Body() createMessageDto: CreateMessageDto,
  ) {
    return this.messagesService.createMessage(user, createMessageDto);
  }

  @Get('tourist/conversations')
  @ApiOperation({ summary: 'Obter lista de provedores com quem o turista conversou' })
  async getTouristConversations(@GetUser() user: User) {
    return this.messagesService.getTouristConversations(user.id);
  }

  @Get('tourist/:providerId')
  @ApiOperation({ summary: 'Obter mensagens entre o turista logado e um provedor' })
  async getMessagesForTourist(
    @GetUser() user: User,
    @Param('providerId', ParseIntPipe) providerId: number,
  ) {
    return this.messagesService.getMessagesForTourist(user.id, providerId);
  }

  @Get('provider/conversations')
  @ApiOperation({ summary: 'Obter lista de conversas do provedor logado' })
  async getProviderConversations(@GetUser() user: User) {
    return this.messagesService.getProviderConversations(user.id);
  }

  @Get('provider/:providerId/:touristId')
  @ApiOperation({ summary: 'Obter mensagens de uma conversa específica (visão do provedor)' })
  async getMessagesForProvider(
    @GetUser() user: User,
    @Param('providerId', ParseIntPipe) providerId: number,
    @Param('touristId', ParseIntPipe) touristId: number,
  ) {
    return this.messagesService.getMessagesForProvider(user.id, touristId, providerId);
  }
}
