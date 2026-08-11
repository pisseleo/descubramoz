import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from '../../entities/message.entity';
import { Provider } from '../../entities/provider.entity';
import { User, UserType } from '../../entities/user.entity';
import { ProviderUser } from '../../entities/provider-user.entity';
import { CreateMessageDto } from './dto/create-message.dto';
import { EmailService } from '../auth/email.service';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    @InjectRepository(Provider)
    private providerRepository: Repository<Provider>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(ProviderUser)
    private providerUserRepository: Repository<ProviderUser>,
    private emailService: EmailService,
  ) {}

  async createMessage(sender: User, createMessageDto: CreateMessageDto): Promise<Message> {
    const { provider_id, content, tourist_id } = createMessageDto;

    const provider = await this.providerRepository.findOne({ where: { id: provider_id } });
    if (!provider) {
      throw new NotFoundException('Provedor não encontrado');
    }

    let isProviderSender = false;

    // Verificar se o sender é do tipo PROVIDER e se está associado a este provedor
    if (sender.user_type === UserType.PROVIDER) {
      // Verifica se é o dono ou se está na tabela provider_users
      if (provider.owner_user_id === sender.id) {
        isProviderSender = true;
      } else {
        const providerUser = await this.providerUserRepository.findOne({
          where: {
            user_id: sender.id,
            provider_id: provider_id,
            is_active: true
          }
        });
        
        if (providerUser) {
          isProviderSender = true;
        }
      }
    }

    let message: Message;
    
    // Check if sender is a provider user replying to Tourist
    if (isProviderSender) {
      if (!tourist_id) {
        throw new ForbiddenException('ID do turista é obrigatório para resposta do provedor');
      }

      // Verify if tourist exists
      const tourist = await this.userRepository.findOne({ where: { id: tourist_id } });
      if (!tourist) {
        throw new NotFoundException('Turista não encontrado');
      }

      message = this.messageRepository.create({
        content,
        sender_id: sender.id,
        tourist_id: tourist_id,
        provider_id,
        sender_type: 'provider',
      });

      await this.messageRepository.save(message);

      // Notify tourist
      if (tourist.email) {
        try {
          await this.emailService.sendReplyNotification(
            tourist.email,
            provider.company_name,
            content,
          );
        } catch (error) {
          console.error(`Erro ao enviar notificação de resposta para o turista: ${error.message}`);
        }
      }

    } else {
      // Tourist sending to Provider
      message = this.messageRepository.create({
        content,
        sender_id: sender.id,
        tourist_id: sender.id,
        provider_id,
        sender_type: 'tourist',
      });

      await this.messageRepository.save(message);

      // Notify provider owner
      if (provider.owner_user_id) {
        const owner = await this.userRepository.findOne({ where: { id: provider.owner_user_id } });
        if (owner && owner.email) {
          try {
            await this.emailService.sendNewMessageNotification(
              owner.email,
              provider.company_name,
              sender.name,
              content,
            );
          } catch (error) {
            console.error(`Erro ao enviar notificação de nova mensagem para o provedor: ${error.message}`);
          }
        }
      }
    }

    return message;
  }

  async getMessagesForTourist(touristId: number, providerId: number): Promise<Message[]> {
    const messages = await this.messageRepository.find({
      where: {
        tourist_id: touristId,
        provider_id: providerId,
      },
      order: {
        created_at: 'ASC',
      },
      relations: ['sender', 'provider'],
    });

    // Mark messages from provider as read
    const unreadMessages = messages.filter(
      (msg) => msg.sender_type === 'provider' && !msg.is_read,
    );
    if (unreadMessages.length > 0) {
      await this.messageRepository.update(
        unreadMessages.map((msg) => msg.id),
        { is_read: true },
      );
    }

    return messages;
  }

  async getTouristConversations(touristId: number): Promise<any[]> {
    const messages = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.provider', 'provider')
      .where('message.tourist_id = :touristId', { touristId })
      .orderBy('message.created_at', 'DESC')
      .getMany();

    // Calculate unread counts
    const unreadCounts = new Map<number, number>();
    for (const msg of messages) {
      if (msg.sender_type === 'provider' && !msg.is_read) {
        const count = unreadCounts.get(msg.provider_id) || 0;
        unreadCounts.set(msg.provider_id, count + 1);
      }
    }

    const conversations = new Map<number, any>();

    for (const msg of messages) {
      if (!conversations.has(msg.provider_id)) {
        conversations.set(msg.provider_id, {
          provider: msg.provider,
          last_message: msg,
          unread_count: unreadCounts.get(msg.provider_id) || 0,
        });
      }
    }

    return Array.from(conversations.values());
  }

  async getProviderConversations(userId: number): Promise<any[]> {
    const providerIds = await this.getProviderIdsForUser(userId);
    
    if (providerIds.length === 0) {
      return [];
    }

    // Get distinct tourists who messaged these providers
    const messages = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.tourist', 'tourist')
      .leftJoinAndSelect('message.provider', 'provider')
      .where('message.provider_id IN (:...providerIds)', { providerIds })
      .orderBy('message.created_at', 'DESC')
      .getMany();

    // Group by tourist and provider
    const conversations = new Map<string, any>();

    // Calculate unread counts
    const unreadCounts = new Map<string, number>();
    for (const msg of messages) {
      if (msg.sender_type === 'tourist' && !msg.is_read) {
        const key = `${msg.provider_id}-${msg.tourist_id}`;
        const count = unreadCounts.get(key) || 0;
        unreadCounts.set(key, count + 1);
      }
    }

    for (const msg of messages) {
      const key = `${msg.provider_id}-${msg.tourist_id}`;
      if (!conversations.has(key)) {
        conversations.set(key, {
          tourist: msg.tourist,
          provider: msg.provider,
          last_message: msg,
          unread_count: unreadCounts.get(key) || 0,
        });
      }
    }

    return Array.from(conversations.values());
  }

  async getMessagesForProvider(userId: number, touristId: number, providerId: number): Promise<Message[]> {
    // Verify permission
    const allowedProviderIds = await this.getProviderIdsForUser(userId);
    if (!allowedProviderIds.includes(providerId)) {
      throw new ForbiddenException('Você não tem permissão para ver mensagens deste provedor');
    }

    const messages = await this.messageRepository.find({
      where: {
        tourist_id: touristId,
        provider_id: providerId,
      },
      order: {
        created_at: 'ASC',
      },
      relations: ['sender', 'tourist'],
    });

    // Mark messages from tourist as read
    const unreadMessages = messages.filter(
      (msg) => msg.sender_type === 'tourist' && !msg.is_read,
    );
    if (unreadMessages.length > 0) {
      await this.messageRepository.update(
        unreadMessages.map((msg) => msg.id),
        { is_read: true },
      );
    }

    return messages;
  }

  private async getProviderIdsForUser(userId: number): Promise<number[]> {
    // 1. Providers owned by user
    const ownedProviders = await this.providerRepository.find({
      where: { owner_user_id: userId },
      select: ['id']
    });
    const ownedIds = ownedProviders.map(p => p.id);

    // 2. Providers where user is a member
    const memberProviders = await this.providerUserRepository.find({
      where: { user_id: userId, is_active: true },
      select: ['provider_id']
    });
    const memberIds = memberProviders.map(p => p.provider_id);

    // Combine and unique
    return [...new Set([...ownedIds, ...memberIds])];
  }
}
