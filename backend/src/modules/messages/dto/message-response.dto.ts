import { Message } from '../../../entities/message.entity';

export class MessageResponseDto {
  id: string;
  content: string;
  sender_id: number;
  tourist_id: number;
  provider_id: number;
  sender_type: 'tourist' | 'provider';
  created_at: Date;
  sender_name?: string;
  provider_name?: string;

  constructor(message: Message) {
    this.id = message.id;
    this.content = message.content;
    this.sender_id = message.sender_id;
    this.tourist_id = message.tourist_id;
    this.provider_id = message.provider_id;
    this.sender_type = message.sender_type;
    this.created_at = message.created_at;
    
    if (message.sender) {
      this.sender_name = message.sender.name;
    }
    
    if (message.provider) {
      this.provider_name = message.provider.company_name;
    }
  }
}
