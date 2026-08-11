import { ProvidersService } from './providers.service';
import { UserType } from '../../entities/user.entity';
import { ProviderStatus } from '../../entities/provider.entity';
import { DocumentUtils } from './utils/document-utils';

describe('ProvidersService.create', () => {
  const makeService = () => {
    const providerRepository: any = {
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (data) => ({ id: 123, ...data })),
      update: jest.fn(async () => undefined),
      findOne: jest.fn(async () => ({ id: 123 })),
    };

    const providerUserRepository = {
      findOne: jest.fn(async () => null),
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async () => undefined),
    };

    const roleRepository = {
      findOne: jest.fn(async () => ({ id: 1, type: 'Owner' })),
      create: jest.fn((data) => ({ id: 1, ...data })),
      save: jest.fn(async (data) => data),
    };

    const produtosRepository = {};
    const reviewRepository = {};
    const bookingRepository = {};
    const favoriteRepository = {};

    const accountAccessRequestRepository = {
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async () => undefined),
    };

    const userRepository = {
      findOne: jest.fn(async () => null),
    };

    const providerRequestRepository = {};

    const service = new ProvidersService(
      providerRepository,
      providerUserRepository as any,
      roleRepository as any,
      produtosRepository as any,
      reviewRepository as any,
      bookingRepository as any,
      favoriteRepository as any,
      accountAccessRequestRepository as any,
      userRepository as any,
      providerRequestRepository as any,
    );

    return {
      service,
      providerRepository,
    };
  };

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('não salva base64 em license_copy no insert inicial', async () => {
    const { service, providerRepository } = makeService();

    const base64Pdf = `data:application/pdf;base64,${'A'.repeat(6000)}`;

    jest.spyOn(DocumentUtils, 'isBase64Document').mockImplementation((value: string) => value === base64Pdf);
    jest.spyOn(DocumentUtils, 'processLicenseCopy').mockResolvedValue('uploads/providers/documents/provider_123_license_copy_test.pdf' as any);

    providerRepository.findOne.mockResolvedValue({
      id: 123,
      status: ProviderStatus.PENDING,
      license_copy: 'uploads/providers/documents/provider_123_license_copy_test.pdf',
    });

    const dto: any = {
      company_name: 'Empresa X',
      license_copy: base64Pdf,
    };

    const user: any = {
      id: 10,
      user_type: UserType.TOURIST,
    };

    await service.create(dto, user);

    const createArg = providerRepository.create.mock.calls[0]?.[0];
    expect(createArg.license_copy).toBeUndefined();
  });
});
