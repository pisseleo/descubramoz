import { UserType } from '../../../entities/user.entity';

export interface JwtPayload {
  sub: number;
  email: string;
  user_type: UserType;
  roles: string[];
  provider?: {
    provider_id: number;
    company_name: string;
    is_verified: boolean;
  } | null;
}

